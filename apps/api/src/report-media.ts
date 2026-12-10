import { createHash, timingSafeEqual } from "node:crypto";

import {
  MAX_REPORT_MEDIA_BYTES,
  REPORT_MEDIA_TYPES,
} from "@animal-helper/contracts";
import {
  capabilityAllowsMutation,
  hashCapability,
} from "@animal-helper/event-store";
import {
  del,
  get,
  getDownloadUrl,
  issueSignedToken,
  presignUrl,
  put,
} from "@vercel/blob";
import sharp from "sharp";
import type { Sql } from "postgres";

import { parseCapabilityHeader } from "./capability.js";
import type { ApiGateway } from "./gateway.js";
import type { ApiRequest } from "./handler.js";

const UPLOAD_LIFETIME = 5 * 60_000;
const STAGING_LIFETIME_HOURS = 24;
const MAX_STAGED_FILES = 12;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type MediaType = (typeof REPORT_MEDIA_TYPES)[number];
type MediaRow = {
  id: string;
  stream_id: string;
  content_type: MediaType;
  byte_size: number;
  confirmed_at: Date | null;
  created_at: Date;
};

const pathnameFor = (streamId: string, id: string) =>
  `reports/${streamId}/${id}`;

const previewPath = (pathname: string) => `${pathname}.preview.jpg`;

const credentials = (oidcToken: string | undefined) => {
  const { BLOB_STORE_ID: storeId, BLOB_READ_WRITE_TOKEN: token } = process.env;
  const abortSignal = AbortSignal.timeout(5_000);
  if (process.env.DATABASE_ENVIRONMENT === "staging" && token)
    return { token, abortSignal };
  if (storeId)
    return { storeId, abortSignal, ...(oidcToken ? { oidcToken } : {}) };
  if (token) return { token, abortSignal };
  return undefined;
};

type BlobCredentials = NonNullable<ReturnType<typeof credentials>>;

const signedReadUrl = async (pathname: string, auth: BlobCredentials) => {
  const token = await issueSignedToken({
    ...auth,
    pathname,
    operations: ["get"],
    validUntil: Date.now() + UPLOAD_LIFETIME,
  });
  const result = await presignUrl(token, {
    access: "private",
    pathname,
    operation: "get",
    useCache: false,
  });
  return result.presignedUrl;
};

function matchesSignature(bytes: Buffer, type: MediaType) {
  const ascii = (start: number, end: number) =>
    bytes.toString("ascii", start, end);
  switch (type) {
    case "image/jpeg":
      return bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
    case "image/png":
      return bytes
        .subarray(0, 8)
        .equals(Buffer.from("89504e470d0a1a0a", "hex"));
    case "image/webp":
      return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
    case "video/webm":
      return (
        bytes.subarray(0, 4).equals(Buffer.from("1a45dfa3", "hex")) &&
        bytes.includes("webm")
      );
    case "video/mp4":
      return ascii(4, 8) === "ftyp";
    case "video/quicktime":
      return ["ftyp", "moov", "mdat", "wide"].includes(ascii(4, 8));
  }
}

async function confirmBlob(row: MediaRow, auth: BlobCredentials) {
  const pathname = pathnameFor(row.stream_id, row.id);
  const object = await get(pathname, {
    ...auth,
    access: "private",
    useCache: false,
  });
  if (!object || object.statusCode !== 200) return undefined;
  if (
    object.blob.size !== row.byte_size ||
    object.blob.contentType !== row.content_type
  ) {
    await object.stream.cancel();
    return undefined;
  }
  const bytes = Buffer.alloc(row.byte_size);
  let length = 0;
  const reader = object.stream.getReader();
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (length + chunk.value.byteLength > bytes.length) {
        await reader.cancel();
        return undefined;
      }
      bytes.set(chunk.value, length);
      length += chunk.value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  if (
    length !== bytes.length ||
    !matchesSignature(bytes.subarray(0, 512), row.content_type)
  ) {
    return undefined;
  }

  if (row.content_type.startsWith("image/")) {
    let thumbnail: Buffer;
    try {
      thumbnail = await sharp(bytes, { limitInputPixels: 40_000_000 })
        .rotate()
        .resize({
          width: 640,
          height: 640,
          fit: "inside",
          withoutEnlargement: true,
        })
        .jpeg()
        .toBuffer();
    } catch {
      return undefined;
    }
    await put(previewPath(pathname), thumbnail, {
      ...auth,
      access: "private",
      contentType: "image/jpeg",
      allowOverwrite: true,
    });
  }

  return createHash("sha256").update(bytes).digest("hex");
}

export async function uploadReportMedia(
  request: ApiRequest,
  sql: Sql,
  gateway: ApiGateway,
  pepper: Buffer,
  now: Date,
) {
  const auth = credentials(request.vercelOidcToken);
  if (!auth || process.env.REPORT_MEDIA_UPLOAD_DISABLED === "1")
    return { status: 503 } as const;
  const parsed = parseCapabilityHeader(request.authorization);
  const input = request.body as Record<string, unknown> | undefined;
  if (
    !parsed.ok ||
    !input ||
    typeof input.id !== "string" ||
    !uuid.test(input.id)
  ) {
    return { status: 400 } as const;
  }
  const id = input.id;
  const hash = hashCapability(parsed.value, pepper);
  const capability = await gateway.lookupCapabilityByHash(hash);
  if (!capability || !capabilityAllowsMutation(capability, now)) {
    return { status: 404 } as const;
  }
  const streamId = capability.streamId;
  const pathname = pathnameFor(streamId, id);
  const contentType = REPORT_MEDIA_TYPES.find(
    (type) => type === input.contentType,
  );
  const byteSize = input.byteSize;
  const confirm = request.pathname === "/media/confirm";

  return sql.begin(async (transaction) => {
    const tx = transaction as unknown as Sql;
    await tx`select stream_id from ah.streams where stream_id = ${streamId} for update`;
    const [active] = await tx`
      select 1 from ah.capabilities
      where stream_id = ${streamId} and capability_hash = ${hash}
        and mutation_allowed and expires_at > ${now}
    `;
    if (!active) return { status: 404 } as const;
    const [existing] = await tx<MediaRow[]>`
      select * from ah.report_media where id = ${id} and stream_id = ${streamId}
        and created_at > now() - ${STAGING_LIFETIME_HOURS} * interval '1 hour'
    `;
    if (confirm) {
      if (!existing) return { status: 404 } as const;
      if (!existing.confirmed_at) {
        const sha256 = await confirmBlob(existing, auth);
        if (!sha256) return { status: 400 } as const;
        await tx`
          update ah.report_media set confirmed_at = now(), sha256 = ${sha256}
          where id = ${id}
        `;
      }
      return { status: 200, value: { confirmed: true } } as const;
    }

    if (
      !contentType ||
      typeof byteSize !== "number" ||
      !Number.isInteger(byteSize) ||
      byteSize < 1 ||
      byteSize > MAX_REPORT_MEDIA_BYTES
    ) {
      return { status: 400 } as const;
    }
    if (existing) {
      if (
        existing.content_type !== contentType ||
        existing.byte_size !== byteSize
      ) {
        return { status: 400 } as const;
      }
      if (existing.confirmed_at) {
        return { status: 200, value: { confirmed: true } } as const;
      }
    } else {
      const [count] = await tx<{ count: number }[]>`
        select count(*)::int as count from ah.report_media where stream_id = ${streamId}
      `;
      if ((count?.count ?? 0) >= MAX_STAGED_FILES)
        return { status: 429 } as const;
      const inserted = await tx`
        insert into ah.report_media (id, stream_id, content_type, byte_size)
        values (${id}, ${streamId}, ${contentType}, ${byteSize})
        on conflict do nothing returning id
      `;
      if (inserted.length === 0) return { status: 409 } as const;
    }
    const token = await issueSignedToken({
      ...auth,
      pathname,
      operations: ["put"],
      allowedContentTypes: [contentType],
      maximumSizeInBytes: byteSize,
      validUntil: Math.min(
        Date.now() + UPLOAD_LIFETIME,
        (existing?.created_at.getTime() ?? Date.now()) +
          STAGING_LIFETIME_HOURS * 3_600_000,
      ),
    });
    const { presignedUrl } = await presignUrl(token, {
      access: "private",
      operation: "put",
      pathname,
      addRandomSuffix: false,
      allowOverwrite: false,
    });
    return { status: 200, value: { uploadUrl: presignedUrl } } as const;
  });
}

export async function listReportMedia(sql: Sql, streamId: string) {
  if (!uuid.test(streamId)) return [];
  return sql<{ id: string; contentType: MediaType }[]>`
    select media.id, media.content_type as "contentType"
    from ah.current_report_media media
    join ah.case_queue_projection queue using (stream_id)
    where media.stream_id = ${streamId} and queue.workflow_state not in ('draft', 'expired')
    order by media.created_at, media.id
  `;
}

export async function viewReportMedia(
  sql: Sql,
  streamId: string,
  id: string,
  preview: boolean,
  oidcToken?: string,
) {
  const auth = credentials(oidcToken);
  if (!auth) return undefined;
  if (!uuid.test(streamId) || !uuid.test(id)) return undefined;
  const [file] = await sql<{ content_type: MediaType }[]>`
    select media.content_type from ah.current_report_media media
    join ah.case_queue_projection queue using (stream_id)
    where media.stream_id = ${streamId} and media.id = ${id}
      and queue.workflow_state not in ('draft', 'expired')
  `;
  if (!file || (preview && !file.content_type.startsWith("image/")))
    return undefined;
  const pathname = pathnameFor(streamId, id);
  const url = await signedReadUrl(
    preview ? previewPath(pathname) : pathname,
    auth,
  );
  return preview ? url : getDownloadUrl(url);
}

export async function cleanReportMedia(
  sql: Sql,
  authorization: string | undefined,
  oidcToken?: string,
) {
  const secret = process.env.CRON_SECRET;
  const auth = credentials(oidcToken);
  if (!secret || !auth || !authorization) return false;
  const actual = Buffer.from(authorization);
  const expected = Buffer.from(`Bearer ${secret}`);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    return false;

  await sql.begin(async (transaction) => {
    const tx = transaction as unknown as Sql;
    const streams = await tx<{ stream_id: string }[]>`
      select stream_id from ah.streams stream
      where exists (
        select 1 from ah.report_media candidate
        where candidate.stream_id = stream.stream_id
          and candidate.created_at < now() - ${STAGING_LIFETIME_HOURS} * interval '1 hour'
          and not exists (select 1 from ah.current_report_media current where current.id = candidate.id)
      )
      order by stream_id limit 50 for update skip locked
    `;
    if (streams.length === 0) return;
    const stale = await tx<MediaRow[]>`
      select * from ah.report_media candidate
      where stream_id in ${tx(streams.map((stream) => stream.stream_id))}
        and created_at < now() - ${STAGING_LIFETIME_HOURS} * interval '1 hour'
        and not exists (select 1 from ah.current_report_media current where current.id = candidate.id)
    `;
    if (stale.length === 0) return;
    await del(
      stale.flatMap((row) => {
        const path = pathnameFor(row.stream_id, row.id);
        return row.content_type.startsWith("image/")
          ? [path, previewPath(path)]
          : [path];
      }),
      auth,
    );
    await tx`delete from ah.report_media where id in ${tx(stale.map((row) => row.id))}`;
  });
  return true;
}

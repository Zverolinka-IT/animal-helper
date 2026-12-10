import {
  createCaseSession,
  createMemoryCaseStore,
} from "@animal-helper/client";
import {
  syntheticContactPayload,
  syntheticFormSnapshot,
  syntheticLocationPayload,
} from "@animal-helper/contracts";
import {
  assertStagingDatabaseConfig,
  createSqlOptions,
  parseCapabilityPepper,
  resolveMigrationUrl,
} from "@animal-helper/event-store";
import { del, list } from "@vercel/blob";
import postgres, { type Sql } from "postgres";

import { createPostgresGateway } from "./gateway.js";
import { createApiHandler } from "./handler.js";

const operation = process.argv[2];
if (
  operation !== "seed" &&
  (operation !== "reset" || !process.argv.includes("--confirm"))
) {
  throw new Error("Use pnpm staging:seed or pnpm staging:reset --confirm.");
}
assertStagingDatabaseConfig(process.env);
const pepper = parseCapabilityPepper(process.env.CAPABILITY_PEPPER ?? "");
const sql = postgres(
  resolveMigrationUrl(process.env),
  createSqlOptions(process.env, { max: 1 }),
);

try {
  if (operation === "reset") {
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    const storeId = process.env.STAGING_BLOB_STORE_ID;
    const tokenStoreId = /^vercel_blob_rw_([a-z0-9]+)_/iu.exec(
      token ?? "",
    )?.[1];
    if (!token || !storeId || storeId !== `store_${tokenStoreId ?? ""}`) {
      throw new Error(
        "Reset requires a read/write token for the dedicated staging Blob store.",
      );
    }

    const options = { token, prefix: "reports/", limit: 100 } as const;
    let page = await list(options);
    await sql.begin(async (transaction) => {
      const tx = transaction as unknown as Sql;
      await tx`truncate table ah.streams cascade`;
      await tx`delete from ah.audit_events where stream_id is not null`;
    });
    for (;;) {
      if (page.blobs.length)
        await del(
          page.blobs.map((blob) => blob.url),
          { token },
        );
      if (!page.hasMore) break;
      if (!page.blobs.length)
        throw new Error("The staging Blob store returned an empty page.");
      page = await list(options);
    }
  }

  const handle = createApiHandler({
    gateway: createPostgresGateway(sql),
    pepper,
    sql,
  });
  const session = createCaseSession({
    store: createMemoryCaseStore(),
    transport: {
      sendCommand: ({ authorization, command }) =>
        handle({
          method: "POST",
          pathname: "/commands",
          search: "",
          authorization,
          body: command,
          origin: undefined,
        }),
      getStatus: ({ authorization }) =>
        handle({
          method: "GET",
          pathname: "/status",
          search: "",
          authorization,
          body: undefined,
          origin: undefined,
        }),
    },
  });
  if (
    !(await session.openDraft()).ok ||
    !(await session.attachLocation(syntheticLocationPayload)).ok ||
    !(await session.submit(syntheticContactPayload, syntheticFormSnapshot)).ok
  ) {
    throw new Error("Could not submit the synthetic staging report.");
  }
  console.log("Created a synthetic injured-cat report in staging.");
} finally {
  await sql.end();
}

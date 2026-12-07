import {
  admitPublicStatsRequest,
  countSubmittedCases,
} from "@animal-helper/event-store";
import type { Sql } from "postgres";

export type PublicStatsCounts = Readonly<{
  injured: number;
  stray: number;
  maltreated: number;
}>;

export type PublicStatsAccess = Readonly<{
  clients: ReadonlySet<string>;
  since: Date;
  limitPerMinute: number;
  admit: (
    now: Date,
  ) => Promise<{ ok: true } | { ok: false; retryAfterSeconds: number }>;
  counts: () => Promise<PublicStatsCounts>;
}>;

const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/;

export const normalizeClientAddress = (
  value: string | undefined,
): string | undefined => {
  if (value === undefined) return undefined;
  let address = value.trim().toLowerCase();
  if (address.startsWith("[") && address.endsWith("]")) {
    address = address.slice(1, -1);
  }
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(address);
  if (mapped?.[1] !== undefined) address = mapped[1];
  const zone = address.indexOf("%");
  if (zone >= 0) address = address.slice(0, zone);
  if (address.length === 0 || address.length > 64) return undefined;
  return address;
};

export const clientAddressFromHeaders = (headers: {
  get(name: string): string | null;
}): string | undefined => {
  const forwarded = headers
    .get("x-vercel-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  const real = headers.get("x-real-ip")?.trim();
  const value = forwarded && forwarded.length > 0 ? forwarded : real;
  return value !== undefined && value.length > 0 ? value : undefined;
};

export const daysInService = (since: Date, now: Date): number => {
  const start = Date.UTC(
    since.getUTCFullYear(),
    since.getUTCMonth(),
    since.getUTCDate(),
  );
  const today = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  const days = Math.floor((today - start) / 86_400_000) + 1;
  return days > 0 ? days : 0;
};

export const loadPublicStatsConfig = (
  env: NodeJS.ProcessEnv,
):
  | Pick<PublicStatsAccess, "clients" | "since" | "limitPerMinute">
  | undefined => {
  const sinceRaw = env.PUBLIC_STATS_SINCE?.trim() ?? "";
  const clientsRaw = env.PUBLIC_STATS_CLIENTS?.trim() ?? "";
  if (sinceRaw.length === 0 || clientsRaw.length === 0) return undefined;

  const match = dateOnly.exec(sinceRaw);
  if (match === null) {
    throw new Error("PUBLIC_STATS_SINCE must be YYYY-MM-DD");
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const since = new Date(Date.UTC(year, month - 1, day));
  if (
    since.getUTCFullYear() !== year ||
    since.getUTCMonth() !== month - 1 ||
    since.getUTCDate() !== day
  ) {
    throw new Error("PUBLIC_STATS_SINCE must be a real calendar date");
  }

  const clients = new Set<string>();
  for (const item of clientsRaw.split(",")) {
    const address = normalizeClientAddress(item);
    if (address === undefined) {
      throw new Error(
        "PUBLIC_STATS_CLIENTS must be a comma-separated address list",
      );
    }
    clients.add(address);
  }

  const limitRaw = env.PUBLIC_STATS_LIMIT_PER_MINUTE?.trim() ?? "";
  const limitPerMinute = limitRaw.length === 0 ? 30 : Number(limitRaw);
  if (
    !Number.isInteger(limitPerMinute) ||
    limitPerMinute < 1 ||
    limitPerMinute > 120
  ) {
    throw new Error(
      "PUBLIC_STATS_LIMIT_PER_MINUTE must be an integer from 1 to 120",
    );
  }

  return { clients, since, limitPerMinute };
};

export const createPublicStatsAccess = (
  sql: Sql,
  config: Pick<PublicStatsAccess, "clients" | "since" | "limitPerMinute">,
): PublicStatsAccess => ({
  ...config,
  admit: (now) => admitPublicStatsRequest(sql, now, config.limitPerMinute),
  counts: async () => {
    const counts = await countSubmittedCases(sql);
    return {
      injured: counts.injured,
      stray: counts.stray,
      maltreated: counts.cruelty,
    };
  },
});

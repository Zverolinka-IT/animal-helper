import type { Queryable } from "./sql.js";

const readTotal = (value: unknown): number => {
  if (!Array.isArray(value) || value.length === 0) return 0;
  const row: unknown = value[0];
  if (typeof row !== "object" || row === null || !("total" in row)) return 0;
  return typeof row.total === "number" && Number.isInteger(row.total)
    ? row.total
    : 0;
};

export type SubmittedCaseCounts = Readonly<{
  injured: number;
  stray: number;
  cruelty: number;
}>;

type SituationGroup = Readonly<{
  situation_type: string | null;
  total: number;
}>;

export const countsFromGroups = (
  rows: readonly SituationGroup[],
): SubmittedCaseCounts => {
  let injured = 0;
  let stray = 0;
  let cruelty = 0;
  for (const row of rows) {
    const total = row.total;
    if (!Number.isInteger(total) || total <= 0) continue;
    if (row.situation_type === "injured") injured += total;
    if (row.situation_type === "stray") stray += total;
    if (row.situation_type === "cruelty") cruelty += total;
  }
  return { injured, stray, cruelty };
};

// Latest form snapshot of each submitted case. Drafts are excluded. Purged
// snapshots no longer name a situation and are not counted.
export const countSubmittedCases = async (
  sql: Queryable,
): Promise<SubmittedCaseCounts> => {
  const rows = await sql<{ situation_type: string | null; total: number }[]>`
    select snapshot.payload->>'situationType' as situation_type, count(*)::int as total
    from ah.case_status_projection status
    join lateral (
      select records.payload
      from ah.private_records records
      where records.stream_id = status.stream_id
        and records.kind = 'form_snapshot'
        and records.deleted_at is null
        and records.payload is not null
      order by records.created_at desc, records.private_record_id desc
      limit 1
    ) snapshot on true
    where status.public_state in ('received', 'closed')
    group by snapshot.payload->>'situationType'
  `;
  return countsFromGroups(rows);
};

export const admitPublicStatsRequest = async (
  sql: Queryable,
  now: Date,
  limitPerMinute: number,
): Promise<{ ok: true } | { ok: false; retryAfterSeconds: number }> =>
  sql.begin(async (transaction) => {
    const db = transaction as unknown as Queryable;
    await db`select pg_advisory_xact_lock(481726)`;
    await db`
      delete from ah.public_stats_access
      where requested_at < ${new Date(now.getTime() - 60 * 60 * 1000)}
    `;
    const selected: unknown = await db`
      select count(*)::int as total
      from ah.public_stats_access
      where requested_at > ${new Date(now.getTime() - 60 * 1000)}
    `;
    if (readTotal(selected) >= limitPerMinute) {
      return { ok: false as const, retryAfterSeconds: 60 };
    }
    await db`
      insert into ah.public_stats_access (requested_at)
      values (${now})
    `;
    return { ok: true as const };
  });

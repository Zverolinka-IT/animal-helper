-- Request times for the public stats limit. The table stores no address,
-- report, or token.
--
-- Compatibility: additive empty table in schema ah on PostgreSQL 15+.
-- Locking: a brief schema lock while the empty table and index are created.
-- Private data: none. Rows are request timestamps and are deleted after one hour.
-- Recovery: roll forward. Keep the table during an application rollback; the
-- older API ignores it. Drop it only in a later migration that removes the
-- endpoint.

create table ah.public_stats_access (
  requested_at timestamptz not null default now()
);

create index ah_public_stats_access_requested_at_idx
  on ah.public_stats_access (requested_at);

alter table ah.public_stats_access enable row level security;

-- Additive storage metadata only. File bytes live in the private Blob store.
-- Keep this table during rollback so pending objects can still be cleaned up.
create table ah.report_media (
  id uuid primary key,
  stream_id uuid not null references ah.streams(stream_id),
  content_type text not null,
  byte_size integer not null check (byte_size between 1 and 20971520),
  created_at timestamptz not null default now(),
  sha256 text check (sha256 ~ '^[a-f0-9]{64}$'),
  confirmed_at timestamptz
);

create index report_media_stream_idx on ah.report_media (stream_id);
alter table ah.report_media enable row level security;

-- A replacement form snapshot supersedes earlier attachment lists.
create view ah.current_report_media with (security_invoker = true) as
select media.*
from ah.report_media media
join ah.case_queue_projection queue using (stream_id)
join lateral (
  select records.payload
  from ah.private_records records
  left join ah.events event on event.stream_id = records.stream_id
    and event.payload->>'privateRecordId' = records.private_record_id::text
  where records.stream_id = media.stream_id
    and records.kind = 'form_snapshot' and records.deleted_at is null
  order by records.created_at desc, event.stream_version desc, records.private_record_id desc
  limit 1
) snapshot on snapshot.payload->'mediaRecordIds' ? media.id::text
where media.confirmed_at is not null
  and (queue.workflow_state not in ('draft', 'expired') or exists (
    select 1 from ah.capabilities capability
    where capability.stream_id = media.stream_id
      and capability.mutation_allowed and capability.expires_at > now()
  ));

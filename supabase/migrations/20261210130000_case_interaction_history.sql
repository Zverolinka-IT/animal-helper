alter table ah.private_records
  drop constraint private_records_kind_check,
  add constraint private_records_kind_check check (
    kind in ('contact', 'text', 'location', 'media_ref', 'form_snapshot', 'interaction_history')
  );

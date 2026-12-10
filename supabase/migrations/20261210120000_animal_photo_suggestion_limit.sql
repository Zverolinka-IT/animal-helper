-- Limit paid photo suggestions across API instances. The counter stores no
-- photo or model result and follows the case stream's lifetime.
alter table ah.streams
  add column animal_photo_suggestion_attempts smallint not null default 0
  check (animal_photo_suggestion_attempts >= 0);

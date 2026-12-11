alter table ah.report_media
  drop constraint report_media_byte_size_check,
  add constraint report_media_byte_size_check check (byte_size between 1 and 31457280);

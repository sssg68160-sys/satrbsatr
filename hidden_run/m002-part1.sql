-- Migration 002: content synchronization with src/data/content.ts.
-- ADDITIVE ONLY: this migration inserts/upserts content rows and deletes nothing.
-- IDEMPOTENT: safe to run more than once; re-running produces the same final state.
-- It brings the production database from the original seed (6 stories, 12 lines
-- without words/note, 4 pronunciation pairs, no vocabulary) up to the full
-- content library: 12 stories, 72 lines with words/note, 12 pairs, full vocabulary.

-- (a) Insert the 6 new stories (existing stories are untouched).
insert into public.stories (id, kind, title_en, title_ar, level, situation, minutes) values
('at-the-doctor','dialogue','At the Doctor','عند الطبيب','A1','الطبيب',4),
('my-family','story','My Family','عائلتي','A1',null,4),
('booking-a-hotel','dialogue','Booking a Hotel','حجز فندق','A2','السفر',5),
('the-new-job','story','The New Job','الوظيفة الجديدة','A2',null,5),
('at-the-bank','dialogue','At the Bank','في البنك','B1','البنك',5),
('the-old-house','story','The Old House','البيت القديم','B1',null,6)
on conflict (id) do nothing;

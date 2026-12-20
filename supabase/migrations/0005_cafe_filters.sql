-- Filters (price per person and "good to know" tags). Run this once in the Supabase SQL editor BEFORE the filters
-- go live on the main site. Safe to run twice. Existing cafes get no tags and no price until you edit them in /admin.
-- Existing security rules and grants already cover new columns on public.cafes (same as 0002 and 0003).
alter table public.cafes
  add column if not exists price_per_person integer,
  add column if not exists tags text[] not null default '{}';

alter table public.cafes drop constraint if exists cafes_price_per_person_check;
alter table public.cafes
  add constraint cafes_price_per_person_check check (price_per_person is null or (price_per_person >= 1 and price_per_person <= 100000));

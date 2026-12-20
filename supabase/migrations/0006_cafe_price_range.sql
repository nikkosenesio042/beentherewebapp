-- Price range per cafe: a lowest and a highest typical spend per person. Run this once in the Supabase SQL editor
-- BEFORE merging the price-range update to the main site. Safe to run twice. It only ADDS columns (it keeps
-- price_per_person from 0005, so the site that is live today keeps working), and copies any single price you
-- already saved into both new columns. Existing security rules and grants cover new columns (same as 0003 and 0005).
alter table public.cafes
  add column if not exists price_min integer,
  add column if not exists price_max integer;

update public.cafes
  set price_min = price_per_person, price_max = price_per_person
  where price_per_person is not null and price_min is null and price_max is null;

alter table public.cafes drop constraint if exists cafes_price_range_check;
alter table public.cafes
  add constraint cafes_price_range_check check (
    (price_min is null or (price_min >= 1 and price_min <= 100000))
    and (price_max is null or (price_max >= 1 and price_max <= 100000))
    and (price_min is null or price_max is null or price_min <= price_max)
  );

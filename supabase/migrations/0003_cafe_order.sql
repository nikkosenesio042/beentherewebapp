-- Lets the owners arrange the order of cafes on the site (admin: Cafes -> Arrange order).
-- null = never arranged: the cafe shows first (newest first). Existing security rules cover the new column.
alter table public.cafes add column if not exists sort_order integer check (sort_order is null or sort_order >= 0);

-- Reel links shown as "Watch it on Tiktok / Instagram" chips on a cafe's photos.
-- Optional per cafe. Only real https TikTok / Instagram addresses are accepted (no scripts, no look-alike domains).
-- Safe to run once on a project that already ran 0001_init.sql. Existing security rules cover the new columns.

alter table public.cafes
  add column if not exists tiktok_reel_url text,
  add column if not exists instagram_reel_url text;

alter table public.cafes
  add constraint cafes_tiktok_reel_url_check check (
    tiktok_reel_url is null
    or (length(tiktok_reel_url) <= 500 and tiktok_reel_url ~* '^https://([a-z0-9-]+\.)*tiktok\.com(/[^[:space:]]*)?$')
  ),
  add constraint cafes_instagram_reel_url_check check (
    instagram_reel_url is null
    or (length(instagram_reel_url) <= 500 and instagram_reel_url ~* '^https://([a-z0-9-]+\.)*(instagram\.com|instagr\.am)(/[^[:space:]]*)?$')
  );

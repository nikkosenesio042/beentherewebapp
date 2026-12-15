-- Been There: schema, security rules and photo storage.
-- Apply once in the Supabase dashboard (SQL Editor -> paste -> Run), or with `supabase db push`.
-- Design: visitors may only READ published cafes, their photos and APPROVED comments.
-- Every write goes through our server (service role, after bot check + rate limit) or the signed-in admin.

-- ---------- tables ----------
create table public.cafes (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name             text not null check (char_length(btrim(name)) > 0),
  address          text not null,
  city             text not null check (char_length(btrim(city)) > 0),
  lat              double precision not null check (lat between -90 and 90),
  lng              double precision not null check (lng between -180 and 180),
  opening_hours    text not null default '',
  instagram_handle text not null default '',
  description_html text not null default '',
  status           text not null default 'draft' check (status in ('draft', 'published')),
  published_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index cafes_status_published_idx on public.cafes (status, published_at desc);

create table public.cafe_images (
  id         uuid primary key default gen_random_uuid(),
  cafe_id    uuid not null references public.cafes (id) on delete cascade,
  path       text not null,            -- object path inside the `cafe-images` bucket
  position   integer not null check (position >= 0),
  width      integer check (width > 0),
  height     integer check (height > 0),
  is_cover   boolean not null default false,
  created_at timestamptz not null default now()
);
create index cafe_images_cafe_idx on public.cafe_images (cafe_id, position);
create unique index cafe_images_one_cover_idx on public.cafe_images (cafe_id) where is_cover;

create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  cafe_id    uuid not null references public.cafes (id) on delete cascade,
  nickname   text not null check (char_length(btrim(nickname)) between 2 and 20),
  body       text not null check (char_length(btrim(body)) between 1 and 500),
  status     text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  ip_hash    text,                      -- salted hash, never the raw address; used only for rate limiting
  created_at timestamptz not null default now()
);
create index comments_cafe_status_idx on public.comments (cafe_id, status, created_at desc);
create index comments_ip_recent_idx on public.comments (ip_hash, created_at desc);

create table public.admins (
  email text primary key check (email = lower(email))
);

-- ---------- helpers and triggers ----------
create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.admins a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  )
$$;

create function public.touch_cafe() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end $$;
create trigger cafes_touch before insert or update on public.cafes
  for each row execute function public.touch_cafe();

-- A comment always enters the moderation queue, whatever the caller asks for.
create function public.force_pending_comment() returns trigger language plpgsql as $$
begin
  new.status := 'pending';
  return new;
end $$;
create trigger comments_force_pending before insert on public.comments
  for each row execute function public.force_pending_comment();

-- ---------- privileges (defence in depth: row-level security below is the second lock) ----------
revoke all on public.cafes, public.cafe_images, public.comments, public.admins from anon, authenticated;
grant select on public.cafes, public.cafe_images, public.comments to anon, authenticated;
grant insert, update, delete on public.cafes, public.cafe_images to authenticated;
grant update, delete on public.comments to authenticated;
grant select on public.admins to authenticated;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- ---------- row-level security ----------
alter table public.cafes       enable row level security;
alter table public.cafe_images enable row level security;
alter table public.comments    enable row level security;
alter table public.admins      enable row level security;

create policy cafes_public_read on public.cafes
  for select using (status = 'published');
create policy cafes_admin_all on public.cafes
  for all using (public.is_admin()) with check (public.is_admin());

create policy images_public_read on public.cafe_images
  for select using (exists (select 1 from public.cafes c where c.id = cafe_id and c.status = 'published'));
create policy images_admin_all on public.cafe_images
  for all using (public.is_admin()) with check (public.is_admin());

create policy comments_public_read on public.comments
  for select using (
    status = 'approved'
    and exists (select 1 from public.cafes c where c.id = cafe_id and c.status = 'published')
  );
create policy comments_admin_read on public.comments
  for select using (public.is_admin());
create policy comments_admin_update on public.comments
  for update using (public.is_admin()) with check (public.is_admin());
create policy comments_admin_delete on public.comments
  for delete using (public.is_admin());
-- No insert policy on purpose: visitors post only through our server (service role).

create policy admins_admin_read on public.admins
  for select using (public.is_admin());
-- No write policy: admins are added by the owner in the SQL editor (see docs/DEPLOY.md).

-- ---------- photo storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cafe-images', 'cafe-images', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy cafe_images_storage_read on storage.objects
  for select using (bucket_id = 'cafe-images');
create policy cafe_images_storage_admin_write on storage.objects
  for all using (bucket_id = 'cafe-images' and public.is_admin())
  with check (bucket_id = 'cafe-images' and public.is_admin());

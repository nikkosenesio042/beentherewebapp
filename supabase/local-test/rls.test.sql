-- Security-rule tests. Run by scripts/test-db.sh against a throwaway database.
-- Each failed expectation raises an exception, which stops the run with a non-zero exit.
\set ON_ERROR_STOP on
begin;

-- Helper: run a statement and require it to fail with the given SQLSTATE.
create function pg_temp.expect_error(stmt text, expected text, label text) returns void language plpgsql as $$
begin
  execute stmt;
  raise exception 'EXPECTED FAILURE but it succeeded: %', label;
exception when others then
  if sqlstate <> expected then
    raise exception 'WRONG ERROR for % (wanted %, got % %)', label, expected, sqlstate, sqlerrm;
  end if;
end $$;
grant execute on function pg_temp.expect_error(text, text, text) to public;

-- Seed as the database owner (bypasses security).
insert into cafes (id, slug, name, address, city, lat, lng, status, published_at) values
  ('00000000-0000-0000-0000-00000000000a', 'live-cafe',  'Live Cafe',  '1 Main St', 'Makati', 14.55, 121.02, 'published', now()),
  ('00000000-0000-0000-0000-00000000000b', 'draft-cafe', 'Draft Cafe', '2 Main St', 'Manila', 14.60, 120.98, 'draft', null);
insert into cafe_images (cafe_id, path, position, width, height, is_cover) values
  ('00000000-0000-0000-0000-00000000000a', 'live/1.webp', 0, 900, 1600, true),
  ('00000000-0000-0000-0000-00000000000b', 'draft/1.webp', 0, 900, 1600, true);
-- The pending-only trigger is switched off just for seeding, so we can plant approved/rejected rows.
alter table comments disable trigger comments_force_pending;
insert into comments (cafe_id, nickname, body, status, ip_hash) values
  ('00000000-0000-0000-0000-00000000000a', 'Zoë',   'approved on live',  'approved', 'h1'),
  ('00000000-0000-0000-0000-00000000000a', 'Spam',  'pending on live',   'pending',  'h2'),
  ('00000000-0000-0000-0000-00000000000a', 'Rude',  'rejected on live',  'rejected', 'h3'),
  ('00000000-0000-0000-0000-00000000000b', 'Early', 'approved on draft', 'approved', 'h4');
alter table comments enable trigger comments_force_pending;
insert into admins (email) values ('nik@example.com');

-- ===== anonymous visitor =====
set local role anon;
do $$ begin
  assert (select count(*) from cafes) = 1 and (select slug from cafes) = 'live-cafe', 'anon sees only the published cafe';
  assert (select count(*) from cafe_images) = 1, 'anon sees only images of published cafes';
  assert (select count(*) from comments) = 1 and (select nickname from comments) = 'Zoë', 'anon sees only approved comments on published cafes';
  assert not public.is_admin(), 'anon is not an admin';
  perform pg_temp.expect_error('select * from admins', '42501', 'anon reads admins');
  perform pg_temp.expect_error($q$insert into comments (cafe_id, nickname, body) values ('00000000-0000-0000-0000-00000000000a','Direct','bypass')$q$, '42501', 'anon inserts a comment directly');
  perform pg_temp.expect_error($q$update comments set status = 'approved'$q$, '42501', 'anon approves a comment');
  perform pg_temp.expect_error($q$insert into cafes (slug, name, address, city, lat, lng) values ('x','x','x','x',0,0)$q$, '42501', 'anon inserts a cafe');
  perform pg_temp.expect_error($q$delete from cafes$q$, '42501', 'anon deletes cafes');
  perform pg_temp.expect_error($q$insert into storage.objects (bucket_id, name) values ('cafe-images','evil.webp')$q$, '42501', 'anon uploads a photo');
end $$;
reset role;

-- ===== signed-in stranger (not on the admin list) =====
set local role authenticated;
select set_config('request.jwt.claims', '{"email":"stranger@example.com"}', true);
do $$ begin
  assert not public.is_admin(), 'a stranger is not an admin';
  assert (select count(*) from cafes) = 1, 'stranger sees only the published cafe';
  assert (select count(*) from comments) = 1, 'stranger sees only approved comments';
  perform pg_temp.expect_error($q$insert into cafes (slug, name, address, city, lat, lng) values ('y','y','y','y',0,0)$q$, '42501', 'stranger inserts a cafe');
  perform pg_temp.expect_error($q$insert into storage.objects (bucket_id, name) values ('cafe-images','evil.webp')$q$, '42501', 'stranger uploads a photo');
end $$;
-- updates that match no visible row change nothing
do $$ declare n int; begin
  update comments set status = 'rejected' where true; get diagnostics n = row_count;
  assert n = 0, 'stranger cannot change comments';
end $$;
reset role;

-- ===== admin (email matched case-insensitively) =====
set local role authenticated;
select set_config('request.jwt.claims', '{"email":"NIK@Example.com"}', true);
do $$ declare n int; begin
  assert public.is_admin(), 'admin recognised';
  assert (select count(*) from cafes) = 2, 'admin sees drafts too';
  assert (select count(*) from comments) = 4, 'admin sees every comment';
  assert (select count(*) from admins) = 1, 'admin can read the admin list';
  update comments set status = 'approved' where nickname = 'Spam'; get diagnostics n = row_count;
  assert n = 1, 'admin approves a comment';
  insert into cafes (slug, name, address, city, lat, lng) values ('new-one', 'New One', 'a', 'Makati', 14.5, 121.0);
  insert into storage.objects (bucket_id, name) values ('cafe-images', 'ok.webp');
  perform pg_temp.expect_error($q$insert into admins (email) values ('mallory@example.com')$q$, '42501', 'admin edits the admin list from the app');
  delete from comments where nickname = 'Rude'; get diagnostics n = row_count;
  assert n = 1, 'admin deletes a comment';
end $$;
reset role;

-- ===== server (service role, after Turnstile and rate limiting) =====
set local role service_role;
do $$ declare s text; n int; begin
  -- what /api/comments does before saving: count this visitor's recent comments, then find the published cafe
  select count(*) into n from comments where ip_hash = 'x' and created_at > now() - interval '10 minutes';
  assert n = 0, 'server can count recent comments';
  assert (select count(*) from cafes where id = '00000000-0000-0000-0000-00000000000a' and status = 'published') >= 0, 'server can look up a published cafe';
  insert into comments (cafe_id, nickname, body, status) values ('00000000-0000-0000-0000-00000000000a', 'Maya', 'hi!', 'approved') returning status into s;
  assert s = 'pending', 'a new comment is always stored as pending, even if the caller says approved';
  perform pg_temp.expect_error($q$insert into comments (cafe_id, nickname, body) values ('00000000-0000-0000-0000-00000000000a','A','too short nickname')$q$, '23514', 'nickname under 2 characters');
  perform pg_temp.expect_error($q$insert into comments (cafe_id, nickname, body) values ('00000000-0000-0000-0000-00000000000a','Okay','   ')$q$, '23514', 'whitespace-only comment');
  perform pg_temp.expect_error($q$insert into comments (cafe_id, nickname, body) values ('00000000-0000-0000-0000-00000000000a','Okay',repeat('x',501))$q$, '23514', 'comment over 500 characters');
  insert into comments (cafe_id, nickname, body) values ('00000000-0000-0000-0000-00000000000a', 'Peña', 'Peña says ¡hola! 🙂');
  assert (select body from comments where nickname = 'Peña') = 'Peña says ¡hola! 🙂', 'accented and emoji text is stored intact';
end $$;
reset role;

-- ===== data rules =====
do $$ declare p timestamptz; begin
  select published_at into p from cafes where slug = 'draft-cafe';
  assert p is null, 'a draft has no publish date';
  update cafes set status = 'published' where slug = 'draft-cafe';
  select published_at into p from cafes where slug = 'draft-cafe';
  assert p is not null, 'publishing stamps published_at';
  perform pg_temp.expect_error($q$insert into cafes (slug, name, address, city, lat, lng) values ('live-cafe','Dup','a','b',0,0)$q$, '23505', 'duplicate slug');
  perform pg_temp.expect_error($q$insert into cafes (slug, name, address, city, lat, lng) values ('bad-lat','x','a','b',91,0)$q$, '23514', 'latitude out of range');
  perform pg_temp.expect_error($q$insert into cafe_images (cafe_id, path, position, is_cover) values ('00000000-0000-0000-0000-00000000000a','live/2.webp',1,true)$q$, '23505', 'two cover photos');
  assert (select public from storage.buckets where id = 'cafe-images'), 'photo bucket is public';
end $$;

-- ===== reel links (migration 0002) =====
do $$ begin
  update cafes set tiktok_reel_url = 'https://www.tiktok.com/@been.there.nz/video/1', instagram_reel_url = 'https://www.instagram.com/reel/abc/' where slug = 'live-cafe';
  perform pg_temp.expect_error($q$update cafes set tiktok_reel_url = 'javascript:alert(1)' where slug = 'live-cafe'$q$, '23514', 'script link in the TikTok field');
  perform pg_temp.expect_error($q$update cafes set tiktok_reel_url = 'https://tiktok.com.evil.com/x' where slug = 'live-cafe'$q$, '23514', 'look-alike TikTok address');
  perform pg_temp.expect_error($q$update cafes set instagram_reel_url = 'http://www.instagram.com/reel/abc/' where slug = 'live-cafe'$q$, '23514', 'plain-http Instagram link');
  perform pg_temp.expect_error($q$update cafes set instagram_reel_url = 'https://www.tiktok.com/@x' where slug = 'live-cafe'$q$, '23514', 'TikTok link in the Instagram field');
  update cafes set tiktok_reel_url = null, instagram_reel_url = null where slug = 'live-cafe';
  update cafes set tiktok_reel_url = 'https://vm.tiktok.com/ZSabc123/', instagram_reel_url = 'https://instagr.am/reel/abc/' where slug = 'live-cafe';
  -- cafe order (migration 0003)
  perform pg_temp.expect_error($q$update cafes set sort_order = -1 where slug = 'live-cafe'$q$, '23514', 'negative cafe position');
  update cafes set sort_order = 4 where slug = 'live-cafe';
end $$;
insert into cafes (slug, name, address, city, lat, lng, status, tiktok_reel_url) values ('reel-draft','Draft with link','a','b',1,1,'draft','https://www.tiktok.com/@x');
select set_config('request.jwt.claims', '', true); -- a real visitor carries no sign-in claim
set local role anon;
do $$ begin
  assert (select tiktok_reel_url from cafes where slug = 'live-cafe') = 'https://vm.tiktok.com/ZSabc123/', 'visitors can read a published cafe''s reel links';
  assert (select count(*) from cafes where slug = 'reel-draft') = 0, 'a draft cafe and its reel links stay hidden from visitors';
  assert (select sort_order from cafes where slug = 'live-cafe') = 4, 'visitors can read the arranged position';
  perform pg_temp.expect_error($q$update cafes set sort_order = 0 where slug = 'live-cafe'$q$, '42501', 'visitor rearranging the cafes');
end $$;
reset role;

rollback;
\echo 'ALL SECURITY TESTS PASSED'

-- 0004: let the server (service_role) read and write what the comment box needs.
-- Supabase does not hand new tables to service_role automatically, so without this the comment box fails
-- with "permission denied for table comments". Visitors and admins are unaffected: their grants are in 0001.
grant select, insert on public.comments to service_role;
grant select on public.cafes, public.cafe_images to service_role;

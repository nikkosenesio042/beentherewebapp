# Database (Supabase)

`migrations/0001_init.sql` creates everything the site needs: cafes, photos, comments, the admin list, the security rules and the public `cafe-images` photo bucket.

## Migrations
- `0001_init.sql` — the base (above).
- `0004_server_grants.sql` — lets the server save visitor comments (fixes "permission denied for table comments"). Run it the same way, **after** 0003, once per project.
- `0003_cafe_order.sql` — lets you arrange the order of cafes (admin → Cafes → Arrange order). Run it the same way, **after** 0002, once per project.
- `0002_reel_links.sql` — two optional link columns per cafe for the "Watch it on Tiktok / Instagram" chips. Run it the same way, **after** 0001, once per project.

## Apply a migration (once per Supabase project)
1. Open your project at supabase.com → **SQL Editor** → **New query**.
2. Paste the whole of the migration file (in order: 0001, 0002, 0003, 0004) and press **Run**. It should finish with "Success".
3. Add the first admin (replace with the real email, lower case) in a new query:
   `insert into public.admins (email) values ('you@example.com');`

## Security in one paragraph
Visitors can only **read** published cafes, their photos and approved comments. They cannot insert, update or delete anything. New comments are written by our server only, after the bot check and rate limit, and always arrive as *pending*. Only signed-in people listed in `admins` can manage cafes, photos and comments.

## Test the rules
- `npm run test:db` — runs the migration and 30-odd checks on a throwaway local Postgres (needs Postgres tools and a running server via the usual `PG*` variables). No Supabase account needed.
- `npm run test:integration` — the same promises against a real Supabase project (use a dev project). Skips itself if the keys are not set.

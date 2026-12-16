# Checkpoint — 2026-12-16 (Phase B complete, owner testing on Vercel)

Branch `claude/loving-euler-s1bz2q`. Last commit at this checkpoint: arrange-cafe-order (`c6014e3`). 279 unit tests, 28 browser tests, database security tests, type-check, lint and both production builds (with and without Supabase settings) all pass.

## Status at a glance
| Area | State |
|---|---|
| Phase A (front end on sample data) | Done and polished |
| Phase B (make it real) | **Done**: database, data layer, comments endpoint, real Google Map, admin sign-in, admin cafe management, comment moderation |
| Live site | Real Supabase connected on the branch deployment; owner has uploaded 9 real cafes |
| Phase C (launch) | Not started: Privacy Policy, icons, share preview, accessibility, deploy guide |

## What was built since the last record (2026-12-16)
**Admin sign-in (Task 8).** `lib/admin.ts` (`isAllowedAdmin`, `requireAdmin`), `proxy.ts` (Next 16's replacement for middleware) redirecting signed-out visitors, `/admin/login` with one generic error message, sign-out, noindex on all admin pages. Allow-list is the `ADMIN_EMAILS` setting (fails closed if empty). `requireAdmin` verifies the session with Supabase (`getUser`) and requires a confirmed email.

**Admin cafe management (Task 9).** Add / edit / delete / publish-draft. Rich-text description (bold, italic, lists, links), map pin picker with search and manual latitude/longitude fallback, photo manager (5–10 photos, resized to WebP in the browser, drag to reorder, cover choice), editable web address, **TikTok and Instagram reel link fields** (validated; only real https links). Server actions run as the signed-in admin so the database's own admin-only rules are a second lock. Slugs stay unique (`foam-coffee`, `foam-coffee-2`). `published_at` is stamped once by the database.

**Comment moderation (Task 10).** `/admin/comments` with Pending / Approved / Rejected tabs, Approve, Reject, Un-approve, Delete; comments shown as plain text; the cafe page refreshes on every change. (Messages inbox skipped: Contact Us is now social links only.)

**Arrange cafe order.** `/admin/cafes/order`: drag or ↑/↓, Save. New nullable column `sort_order` (**migration 0003**). Cafes not arranged yet appear first (newest first); arranged cafes follow in the owner's order. Pin colours still alternate by publish date.

**Reel chips.** Now read "Watch it on" + the platform logo on phone and web, centred, one row (they fit even on a 360px phone).

**Deploy fixes found by the first real Vercel build.** (1) A "use server" file may only export async functions — removed an exported class. (2) With zero published cafes the cafe page had no static paths, which Cache Components rejects — a placeholder path now yields a normal 404. Lesson recorded: run `npm run build` with and without Supabase settings before every push.

## Owner setup completed
- Supabase: migrations 0001 and 0002 run; admin user created; `beenthere.nz@gmail.com` in the `admins` table. Stray `your-email` row to delete if not yet done.
- Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ADMIN_EMAILS` set (key re-entered after an "Invalid API key" build error; `ADMIN_EMAILS` corrected after a wrong value blocked sign-in).
- Google: Maps key referrer list extended to the branch address so the admin map loads.

## Rulings made in this stretch
- `ADMIN_EMAILS` env var, no hard-coded email; fails closed.
- `middleware.ts` → `proxy.ts` (Next 16).
- One generic login error; non-admin accounts are signed out.
- Admin writes use the admin's own session (no service-role key needed for admin).
- `published_at` set by DB trigger only.
- Validation shared by form and server (`lib/cafeInput.ts`); server authoritative.
- Photo rows replaced delete+insert (not atomic); unused storage files removed best-effort.
- Place search uses Places API (New); pin click/drag and lat/lng boxes work without it.
- 5–10 photos required even for drafts (per brief).
- Messages inbox skipped (spec amendment).
- Cafe order: `sort_order`, never-arranged first.
- Static-params placeholder and server-action export fix (above).

## Pending steps
**Owner (small, do when convenient)**
1. Run `0003_cafe_order.sql` in Supabase (needed for Arrange order).
2. Delete the stray `your-email` row from `admins`.
3. Supabase → Authentication → URL Configuration: replace Site URL `http://localhost:3000` with the real address; turn off public sign-ups.
4. Google: enable "Places API (New)" for map search; add the final domain to the key's referrer list at launch (and remove any wildcard).
5. Confirm: TikTok handle `@been.there.nz`, 9:16 portrait ratio, Antipolo map glide, sheet drag feel, big-monitor pop-up.

**Phase C (next, in order)**
- **Task 11:** Privacy Policy **draft** (needs lawyer review under RA 10173), app/favicon icons, share-preview image (`app/opengraph-image.png`) and `metadataBase`, accessibility pass, sample-data seed script. Production must never show sample data (smoke test).
- **Task 12:** `docs/DEPLOY.md` and the live walk-through: Cloudflare Turnstile (create site, add keys), the Supabase secret key (`SUPABASE_SERVICE_ROLE_KEY`) and `IP_HASH_SALT` in Vercel (owner types them), then try a real comment end to end (post → approve → appears). Decide the final domain and whether `main` becomes production (today the Vercel production branch appears to be this branch).
- **Final:** whole-branch self-review (no subagent tool available), one fix pass, list all rulings and deferred minors, clean up the working notes, finish the branch (merge decision is the owner's).

## Known limits (unchanged)
Real Turnstile and real comment posting untested; Google Places search and the Antipolo glide verified only by tests/owner; back/directions icons are orange (spec says #AEAEAE); mascot art is a placeholder; `instant = false` on the cafe page keeps real 404s.

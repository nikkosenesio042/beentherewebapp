# Been There by Nik & Zel — project summary and record (2026-12-17)

Live site: https://beentherewebapp.vercel.app (production branch: `main`). Code: GitHub repo `Been-There-Web-App` (working branch `claude/loving-euler-s1bz2q`, same commit as `main` when this was written, plus this record).
Earlier records: `2026-12-15-phase-a-record.md`, `2026-12-15-phase-b-progress.md`, `2026-12-16-checkpoint.md`, `2026-12-16-launch-readiness.md`. Deploy and publish steps: `docs/DEPLOY.md`.

## What it is
A responsive web app where the audience of "Been There by Nik & Zel" (@been.there.nz) browses every cafe they have visited: a map with a pin per cafe, a list with search and city filters, and a pop-up per cafe with a photo carousel, description, hours, Instagram handle, optional "Watch it on TikTok / Instagram" reel chips, directions in Google Maps, and moderated comments. A private admin area lets the owners manage everything. Brand assets (colors, logo, favicon, share preview) are used exactly as supplied.

## Public features
- Map (Google Maps, restricted to the Philippines, owner's cloud map style, clustering, pins unchanged), starts showing all cafes; one shared map that glides to a cafe and back instead of rebuilding.
- Cafe list (newest first, or the owners' own arranged order), search, city filter chips, phone bottom drawer / desktop sidebar.
- Cafe pop-up: 9:16 photo carousel (arrow keys, swipe), details, reel chips only when links exist, directions, comments.
- Comments: optional nickname (Skip posts as Anonymous), Cloudflare Turnstile bot check (below Skip/Submit), rate limit (3 per 10 minutes per person), always pre-moderated, plain text only.
- Contact Us: a pop-up with links to Instagram and TikTok (no form, no messages feature).
- Privacy Policy page (RA 10173): collects only comment nickname/text/time, a salted one-way IP hash for spam limiting, admin email; no analytics; retention: approved comments until removal, pending/rejected comments and hashed IPs 30 days (manual monthly cleanup in `/admin/comments`).
- Subtle open/close animations (respect "reduce motion"), share preview image and icons for social links.

## Admin features (`/admin`, only the allow-listed email)
- Sign-in with email and password; generic error message; non-admins signed out.
- Cafes: add/edit with Google Places search, rich-text description (sanitized), up to 10 photos (resized in the browser), reel links optional, draft by default (a cafe needs at least 1 photo to publish), publish/unpublish up to 5 at once, delete, drag-to-arrange order.
- Comments: Pending / Approved / Rejected tabs, approve, reject, delete.

## Technology
Next.js 16 (App Router, Cache Components), React 19, TypeScript strict, Tailwind v4, Supabase (Postgres with row-level security, auth, storage), Google Maps JavaScript API (Map ID, Places API New), Cloudflare Turnstile, Vercel (Hobby plan), Vitest, Playwright, axe-core. Migrations 0001–0004 in `supabase/migrations` (all run).

## Quality record (end of project)
341 unit tests, 43 browser tests (dev server and production build), database security tests (`npm run test:db`), type-check, lint, both builds (with and without Supabase variables), package audit with 0 issues, accessibility scan with no serious issues except the known brand-orange contrast.

## Timeline
- 12-14: brainstorming, approved design, build plan.
- 12-15: Phase A (front end with sample data), many polish rounds from mockups.
- 12-15/16: Phase B (database, real data layer, real Google Map, admin sign-in, admin cafes, comment moderation), owner uploaded 9 real cafes, arrange-order, reel chips, animations, shared map fix.
- 12-16: Task 11 (privacy, icons, share image, seed script, accessibility, production safety net) and Task 12 (deploy guide, live walk-through: Turnstile, Vercel variables, Google key addresses), comment bug found and fixed (migration 0004: server role needed access to the comments table), Turnstile moved around per owner preference, final checks.
- 12-17: Cloudflare box placed below Skip/Submit, back button always returns to the map, Safari "frozen page" recovery after the Google Maps app (confirmed fixed by owner), privacy page finalised, Google budget alert created, `main` created and set as Vercel's production branch.

## Decisions and rulings worth remembering
- Production never shows sample data: if Supabase settings are missing on production, the site errors and comments return 503.
- Admin writes use the signed-in admin's session (second lock in the database); visitor comments go through the server only.
- The brand orange with white text (#FF6000) measures 3.03:1 contrast — kept as the owners' brand pairing; the privacy link uses orange-700 to pass.
- Touch targets: everything at least 24px; send button and reel chips have 44px hit areas; city chips stay 28px (scrolling row).
- First visit to a never-seen unknown cafe link after a deploy answers 200 with `noindex` (documented Next.js behaviour); later visits 404.
- Google daily map-load cap cannot be set on the free trial (Adjustable: No). The trial cannot bill the owners; revisit cost limits before pressing Upgrade.
- Sample/preview deployments show sample data and the map is blocked there (Google key lists only the production address).
- Back button always `router.push("/")` with a full-page-load fallback after 1.5 s; page reloads when Safari restores a frozen page.

## Known minor items (not blocking)
Back/directions icons are orange (spec says grey #AEAEAE); city chips 28px tall; mascot art is a placeholder; admin new-cafe page logs a harmless Date.now() message; brand-orange contrast above.

## Owner to-dos and routines
- Done: Supabase setup, Google key, Turnstile, Vercel variables, budget alert (`been-there-maps`, $10/month, alerts 50/90/100%), test comments deleted, `main` is production.
- Routine: check `/admin/comments` every day or two after sharing; monthly delete pending/rejected comments older than 30 days.
- Optional later: custom domain (add to Google key list, Turnstile hostnames, Supabase Site URL), second admin email (Supabase user + `admins` row + `ADMIN_EMAILS` + redeploy), a "suggest a feature" form, automatic comment cleanup.
- Rules: never paste keys in chat or GitHub; Vercel free plan is non-commercial; tell Claude before pressing Upgrade on Google; changes are built on the working branch first and merged to `main` only when the owner says so.

## How a change goes live
Work branch → tests → owner approves → merge to `main` → Vercel builds a Production deployment (~30 seconds) → check on the live address.

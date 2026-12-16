# Launch readiness record — 2026-12-16 (end of day)

## Status
Tasks 0–12 of the plan are complete. The site runs live on https://beentherewebapp.vercel.app with the real database, real map, working comments and admin. Final whole-branch check re-run at the end of the day: 336 unit tests, 43 browser tests (dev server and production build), database security tests, type-check, lint, both builds (with and without Supabase variables) and the package audit are all clean.

## What changed today
- **Task 11:** Privacy Policy page (`/privacy`, plain heading, orange "Back to the map" button with arrow icon, three `[TO CONFIRM]` retention lines left for the owners, hidden from search engines for now); favicon, Apple icon and share preview (brand files untouched); demo-data script (`npm run seed`, refuses anything but a local database); accessibility pass (axe scan, keyboard comment flow, bigger tap areas for send button and "Watch it on" chips, readable chip/pill contrast, keyboard-friendly photo carousel); the live site can never show sample cafes or pretend to accept comments if its settings are missing.
- **Task 12:** Deploy guide and publishing checklist (`docs/DEPLOY.md`). Live walk-through: Cloudflare Turnstile, Vercel variables, Google key address list (added `beentherewebapp.vercel.app`), end-to-end comment test.
- **Comment fix:** comments failed with "permission denied for table comments" because Supabase does not give the server role access to new tables. Fixed with migration `0004_server_grants.sql` (owner ran the two grant lines in the SQL Editor); the comments API now logs which step failed.
- **Bot check:** now runs quietly in the background; the nickname pop-up only appears once it has passed (owner request).
- **Owner decisions:** privacy page no longer mentions lawyer review (kept `[TO CONFIRM]` lines); owner will set the Google budget alert and daily cap.

## Still to do (owners)
1. Replace the three `[TO CONFIRM]` lines on `/privacy` (retention for comments, rejected comments, hashed IPs; cookies check), then ask Claude to remove the search-engine block on that page.
2. Google Cloud: budget alert (~$5) and daily map-load cap (~300) — owner is setting these.
3. Delete test comments in `/admin/comments`.
4. Decide launch: merge to `main`, make `main` Vercel's production branch, final smoke test, share link (checklist in `docs/DEPLOY.md`). Custom domain optional.

## Known minor items (not blocking)
- First visit to a never-seen unknown cafe link after a deploy returns 200 with `noindex` (Next.js behaviour), later visits 404.
- White text on brand orange (#FF6000) = 3.03:1 contrast (owner's brand colours); back/directions icons orange vs spec grey; city chips 28px tall; admin new-cafe page logs a harmless Date.now() message.

## Where to resume tomorrow
Pick up at "Still to do". Nothing is half-finished: all work is committed and pushed on `claude/loving-euler-s1bz2q`. Vercel currently deploys this branch to production, so every push goes live until `main` is made the production branch.

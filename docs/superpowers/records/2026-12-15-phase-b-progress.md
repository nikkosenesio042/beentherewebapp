# Phase B progress — paused 2026-12-15

## Done
- **Phase A** (front end on sample data): complete and polished. See `2026-12-15-phase-a-record.md`.
- **Task 1 — database:** `supabase/migrations/0001_init.sql` (cafes, cafe_images, comments, admins, security rules, photo storage). **Owner confirmed it has been run** in the Supabase dev project `lfhjssiknqkaryoyecou`.
- **Task 3 — data layer + comments:** cafes and approved comments read from Supabase (cached ~1 min, tagged for refresh); built-in sample cafes when Supabase settings are absent. `POST /api/comments`: validation → Turnstile → rate limit (3 per 10 min per salted IP hash) → published-cafe check → pending insert via service role. Turnstile widget in the nickname pop-up (only when the site key is set).
- Checks: 179 unit tests, 8 browser tests, type-check, lint and build all pass.

## Not yet verified against the real services
- Reads/writes against real Supabase (needs the secret key; owner chose to skip for now).
- Cloudflare Turnstile (no keys yet).

## Next (in order)
1. **Real Google Map** in `MapView` — needs a Maps API key + Map ID. Safeguards at key creation: referrer restriction to site addresses, daily cap (~300 map loads/day), budget alert (~$1). Directions stay a redirect to Google Maps.
2. Task 8 — admin sign-in (`proxy.ts`; ask which email is the admin).
3. Task 9 — admin cafe management (rich text, photo upload/resize/reorder/cover, draft/publish).
4. Task 10 — comment approval queue.
5. Phase C — Privacy Policy draft (lawyer review under RA 10173), icons/social image/metadata, accessibility, seed script, deployment guide.
6. Final self-review, then finish the branch.

## Deployment walk-throughs promised to the owner (do when Phase C is reached)
- **Cloudflare Turnstile:** create a free Cloudflare account → Turnstile → add the site (production domain + Vercel preview) → copy site key and secret key.
- **Vercel environment variables:** owner enters the values themselves in Vercel → Project → Settings → Environment Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (secret), `IP_HASH_SALT` (random, secret), `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` (secret), `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, `NEXT_PUBLIC_GOOGLE_MAP_ID`, `ADMIN_EMAILS`. Secrets are never pasted in chat or committed.
- **Deploy check:** production must not show sample data (smoke test).

## Still open from owner
TikTok handle (assumed `@been.there.nz`); 3:4 vs 4:5 portrait ratio; a few small pop-up styling confirmations.

## Update — real Google Map live
- Owner created the Maps key + Map ID and added both in Vercel (variables must exist for Production/Preview and need a rebuild without cache). Real map confirmed on the production link.
- Map now limited to the Philippines (bounds N21.5 S4 W116 E127, strict, min zoom 5) and fits all pins in view at the start (owner preferred this over focusing on the latest cafe; a single result is centred and offset to clear the sidebar/phone sheet). Search/city filters still fit the results.
- Verified read-only with the public key: Supabase tables exist, public reads work (empty so far), `admins` is not readable by the public — migration applied correctly.
- Still to do on the map: optional Google Cloud map style (brand colours, hide business pins) — console only, no code.

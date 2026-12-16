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

## Update — map customized, paused before Task 8
- **Map style:** owner created a Google Cloud map style (cream land, soft green parks, pale teal water, business pins hidden) and attached it to the `been-there` Map ID. Live on the site; no code involved and the photo pins are unchanged.
- **Map start view:** shows all pins (owner chose this over focusing on the latest cafe). Search/city filters refit the map; one result is centred clear of the sidebar/phone sheet. Map is limited to the Philippines.
- **Vercel:** Maps key and Map ID were missing at first (no variables existed); added for Production and Preview, then redeployed without build cache. Still NOT added in Vercel (deliberately, so the site stays in sample mode until deployment): Supabase URL/keys, `IP_HASH_SALT`, Turnstile keys, `ADMIN_EMAILS`.
- **Tests:** 183 unit tests pass, 8 browser tests pass; tests no longer depend on service keys present on the machine.

## Next session — Task 8 (admin sign-in)
Waiting on the owner for:
1. The admin email (one account or two).
2. In Supabase: Authentication → Users → Add user (auto-confirm, strong password kept private); turn off public sign-up; run `insert into public.admins (email) values ('…');` in the SQL Editor.
Then: login page, `isAllowedAdmin` / `requireAdmin`, `proxy.ts` (Next 16 replaces middleware) redirecting logged-out visitors, `ADMIN_EMAILS` in `.env.example`, tests. Real login to be tried by the owner once deployed.
After that: Task 9 (admin cafe management), Task 10 (comment approvals), Phase C (privacy policy draft, icons, accessibility, deploy guide with Cloudflare + Vercel walk-throughs), final self-review.

## Update 2026-12-16 — mobile polish round
- **Comment box:** on phones the cafe page hides the comment box (and its privacy note) until the details sheet is committed fully open, so photos stay clear. It stays hidden while the sheet is only part-way up.
- **Seamless drag:** both phone sheets (cafe list, cafe details) now follow the finger 1:1 (`components/ui/useSheetDrag.ts`), then glide open or closed on release: past halfway, or a quick flick (>0.5 px/ms over the last 100 ms), decides. An open sheet only drags down from the top of its scroll area, so its content still scrolls; page scrolling is blocked only while dragging. Handle tap/keyboard still toggles. Reduced-motion visitors get no glide animation.
- **Antipolo chip pop:** Google's `fitBounds` only glides for short moves and jumps for far ones (Antipolo). City/search changes now fly the camera ourselves (`lib/mapCamera.ts`): eased glide that pulls back mid-flight for far targets; the very first view still uses `fitBounds`. Reduced-motion: direct move. Verified by unit tests only (no Maps key on the build machine) — owner to confirm on the live site.
- Checks: 209 unit tests, 8 browser tests, type-check, lint; drag verified in real Chromium with emulated touch on a phone-size viewport.

## Update 2026-12-16 — text size and nickname pop-up
- Collapsed description preview on phones now uses the same Body text (14/16) as the open description, so it no longer looks like it resizes when the sheet opens (measured in the browser: identical).
- Nickname is optional. Pop-up buttons are **Skip** (posts as "Anonymous", ignoring anything typed) and **Submit** (blank nickname also becomes "Anonymous"; a typed nickname must still be 2–20 characters). A new **X** (top-right) closes the pop-up without posting and keeps the comment draft. New copy: "Want to add a nickname? You can skip and post as Anonymous." Placeholder: "Anonymous". The server applies the same rule, so skipped nicknames are stored as "Anonymous".
- Checks: 218 unit tests, 9 browser tests, type-check, lint.

## Update 2026-12-16 — "Watch it on Tiktok / Instagram" chips
- Overlay chips on the cafe photos open the cafe's reel on TikTok / Instagram in a new tab. Mobile: two equal-width chips 16px above the bottom sheet, riding with it and fading out while it opens. Desktop: bottom-left of the photo. 12px text, 26px high, white outline, see-through dark fill. A cafe with no link shows no chip (each chip independent).
- New optional database columns `tiktok_reel_url`, `instagram_reel_url` — **`supabase/migrations/0002_reel_links.sql` must be run once in Supabase (SQL Editor) before real cafe data can carry links.** Only real https TikTok/Instagram addresses pass (database check + `reelLink()` in the page).
- Admin form (Task 9) must include both link fields.
- Checks: 235 unit tests, 12 browser tests, database tests (incl. mutation checks), type-check, lint.

## Update 2026-12-16 — chip size and desktop pop-up size
- Phone reel chips: 14px Body text in 32px-high chips (was 12px/26px); one row across the 16px margins, stacking into two rows on narrower phones rather than cutting the text.
- Desktop chips: centred at the bottom of the photo (wrap to two rows if the photo is narrow).
- Desktop cafe pop-up: max 820px tall and ~920px wide, always centred; the photo is a fixed **9:16 portrait** (width = height × 9/16) with the 460px details panel beside it; on small windows the photo shrinks but the details panel stays ≥ 320px. The back/title/directions bar matches the pop-up width. (If the owners prefer another portrait ratio, change `--photo-w` in `CafeDetails.tsx`.)
- Checks: 236 unit tests, 19 browser tests (geometry checked at 1280×800, 1920×1200, 2560×1440, 1024×700, 800×1100), type-check, lint.

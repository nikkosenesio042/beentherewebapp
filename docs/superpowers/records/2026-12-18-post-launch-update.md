# Been There by Nik & Zel — post-launch update record (2026-12-18, covering the later additions: splash screen, Safari bar fix, drawer fix, cafe page entrance)

Live site: https://beentherewebapp.vercel.app (production branch `main`). Everything below is merged into `main` and confirmed working by the owner on the live site. Earlier record: `2026-12-17-project-summary.md`. Deploy and publish steps: `docs/DEPLOY.md`.

## Why
After the owner shared the site, visitors found it usable and were happy with it. The first round of improvements came from the owner's own observations and screen recordings: a polished arrival, and slow carousel photos for some visitors.

## What changed

### 1. Arrival animation (nav, drawer, pins)
- Top nav eases down into place, the cafe drawer eases up (phone: sheet rises from the bottom edge; desktop: sidebar rises a short way), map pins ease in. All fade from 0% to 100% opacity.
- Slower, gentler timing after the owner's first look: nav 0.9s, desktop drawer 1.1s, phone sheet 1.2s, pins 0.8s, using a smooth ease-in-out curve so the fade is clearly seen (the first curve finished its fade almost instantly).
- Animations hold their first frame only (fill `backwards`), so they never fight the phone sheet's drag/glide transform after they finish.
- Google pins play once: the entrance class is removed when the animation ends, so zooming or re-clustering never replays it.
- Visitors who prefer reduced motion see no animation.
- Files: `app/globals.css`, `components/landing/{LandingShell,CafeDrawer,PlaceholderMap,GoogleMap,pinElement}`.

### 2. The map stays still, and everything arrives together
- Problem (owner's recordings): after a reload the page went blank grey, the nav and cluster pins appeared over empty grey, then Google drew its base map zoomed out and settled into the final view (a flick).
- Fix, part 1: the Google map is created already framed on every pin (or on the open cafe), using `cameraForBounds`, instead of opening at a default view and then fitting/panning. Opening and closing a cafe, search and city chips still glide as before.
- Fix, part 2: the map, nav, drawer and pins stay out of sight (`invisible`) until the map reports it is ready (tiles loaded AND camera idle, once). Then they all appear in the same instant: the map without animation, the nav, drawer and pins easing in together (pins ripple by at most 0.2s). Pin animations are paused until the page is marked `data-ready`.
- Safety nets: the page shows anyway after 4 seconds, and straight away if the map fails to load. The placeholder map (no API key) is ready immediately.
- Owner confirmed this fixed the flick.

### 3. Faster carousel photos (no cost, no Pro plan)
- The first photo loads at high priority; the next one loads right behind it; the rest wait (`loading="lazy"`). The photo after the one being viewed starts loading when a visitor reaches it, and photos already seen stay loaded.
- A quiet dark placeholder shimmer sits behind each photo until it paints (still for reduced motion).
- New uploads: long edge 1440px (was 1600), WebP quality 75% (was 80%), and a one-year cache header (file names are unique and never change).
- Existing photos are unchanged (they keep the old size and the default one-hour cache). Re-uploading a cafe's photos in admin applies the new settings to them.
- Upload guidance given to the owner: portrait photos, 1080×1920 (9:16) or 1080×1440 (3:4). The photo panel is portrait, so a 1920×1440 landscape photo has its sides cropped and most of its pixels are never shown. Do not go below about 1440px on the long edge.

### 4. Splash screen (replaces the grey wait)
- Problem: the map, nav, drawer and pins were held back until Google's map finished drawing, which showed a plain grey screen for about a second.
- Now: a brand-green splash covers the page from the very first paint (it is drawn by the server too). Two steps: (1) the whole wordmark "been there BY NIK & ZEL" is written on as one, by a soft mask sweeping left to right; (2) the orange sun rises from the horizon behind it. Then the splash fades out (0.6s) at the same moment the map, nav, drawer and pins arrive together.
- Timing: the splash rests at least 1.8s (`SPLASH_MIN_MS`), the whole thing stays under 3s with the fade. If the map is slow the logo simply stays until the map has settled (the 4-second safety net still shows the page, and it shows at once if the map cannot load).
- Plays once per visit: a full page load or reload plays it; going to the Privacy page and back to the map does not (a flag on `window`, `lib/splash.ts`).
- Reduced motion: no writing, no rise, no fade; the finished logo shows for 0.5s, then the page.
- Screen readers: the splash is `aria-hidden`; the page stays out of the accessibility tree only until it is revealed.
- Logo: the owner's own SVG, saved untouched as `public/brand/splash-screen.svg`. Its five paths (sun, "been", "there", "NIK & ZEL", "BY") are copied path for path into `components/landing/splashLogoPaths.ts` and drawn inline as two layers (sun, wordmark), because the layers must animate separately. A test (`tests/components/splash.test.tsx`) reads the SVG file and fails if the inline copy ever differs. An earlier version used a cropped PNG; the SVG replaced it (sharp at any size).
- Order of the design, as the owner decided over four rounds: first the sun rose then words wrote on; then words first and sun after; finally the words appear as one and the sun after (two steps), shorter overall.
- The placeholder map's pins now also wait for the reveal (they used to animate unseen behind the splash). Google pins already did.
- Files: `components/landing/{Splash,splashLogoPaths,LandingShell,PlaceholderMap}`, `app/globals.css`, `lib/splash.ts`, `public/brand/splash-screen.svg`.
- Checks: 371 unit tests, 49 browser tests (including: splash colour and animation, nothing shows through while it plays, it leaves and the nav appears, nav/drawer/pins start within 120ms of each other, reduced motion), type-check, lint, both builds.
- A flaky browser test was fixed along the way: the "start together" test sampled a window under a second; it now watches every frame. (One commit was pushed while that test was failing; the failure was in the test, not the site, and was fixed in the next commit.)
- Limits: the letters are filled shapes, so "writing" is a smooth sweep, not a stroke-by-stroke drawing (that would need the logo drawn as strokes in the design file). Not yet seen on the live Google map or a real phone by me; the owner will check after the deployment.

### 5. Safari's bottom bar turned green after the splash (fixed)
- Problem (owner's iPhone screenshot): after the splash was added, iOS Safari's bottom toolbar stayed green after the splash had gone.
- Cause: iOS Safari colours its top and bottom bars from `position: fixed` elements at the screen edges. The splash was a fixed, full-screen green layer, so Safari picked up green and kept it.
- Fix: the splash is now `absolute inset-0` inside the page root (which already fills the screen) instead of `fixed`. A unit test and a browser check make sure it is never fixed again. Owner confirmed the bar is white again on the live site.
- If the bar ever stays tinted again, the fallback is an explicit white page background and white theme colour (not needed so far).

### 6. Drawer could slide completely out of reach (hardened)
- Problem (owner's report): sometimes after sliding the drawer down, it hid completely and the list could not be reopened. Not reproducible here (70 random gestures did not trigger it), and not seen on a real device by me.
- Likely cause found: the drawer works out its collapsed resting place by measuring the first cafe card. When the list had been scrolled, the card was measured scrolled away, so the measured "peek" was tiny or even negative and the sheet rested almost (or completely) below the screen. Unit tests reproduced this (a negative measure put the sheet 1284px down on a 700px sheet).
- Fix in `components/ui/useSheetDrag.ts`: the first card is measured as if the list were scrolled back to the top, and a collapsed sheet always keeps a minimum part showing (up to 160px: handle, search, city chips; a sheet with a smaller own peek, like the cafe details sheet at 120px, keeps its own). Four new tests, three failed before the fix.
- If it ever happens again, ask the owner what they did just before (scrolled the list, typed in search, tapped a city chip, which phone). That would point to another cause.

### 7. Cafe page entrance matches the home page
- The cafe's name, back and directions bar now eases down from the top like the home page's top nav (`animate-nav-in`, 0 to 100% opacity, 0.9s). The details sheet on phones and the whole card on desktop ease up from the bottom like the home drawer (`max-md:animate-sheet-in` / `md:animate-drawer-in`).
- These replace the old quicker pop and rise animations (their keyframes were removed). The dark backdrop behind a cafe still fades in quickly.
- When someone lands straight on a cafe link, the entrance waits until the splash has gone (a small `.await-ready` rule keeps the animation paused until the page root is marked `data-ready`). Opening a cafe from the list plays it at once.
- Reduced motion: nothing animates.
- Files: `components/cafe/CafeDetails.tsx`, `app/globals.css`. Tests updated in `tests/components/selectAnimation.test.tsx` and `e2e/animation.spec.ts` (including a new browser test: opening from the list plays the entrance straight away).

### 8. Opening a cafe again right after Back reloaded the site and replayed the splash (fixed)
- Problem (owner's stress-test recording): tapping Back and then quickly opening a cafe card again sometimes restarted the page and showed the splash screen.
- Cause: the Back button's safety net for Safari's frozen page (`goBack` in `components/cafe/CafeDetails.tsx`) started a 1.5 second timer that did a full page load of the map if the visitor was "still not on the map". When Back had worked and the visitor opened a cafe again within 1.5 seconds, the old timer fired anyway, saw a cafe page, and reloaded the whole site (a full load plays the splash).
- Fix: the timer is cancelled when the cafe page goes away, and it only acts if the visitor is still on the very same cafe page they pressed Back on. The frozen-page recovery still works (nothing moved, so the timer fires as before).
- Tests: two unit tests that failed before the fix (Back worked then a cafe opened again; the visitor moved to another page) and a browser stress test (open, Back and open again four times at 250ms gaps, then wait past the safety net: the page must be the same load, with no splash). The browser test failed against the old code.

### 9. Cafe cards ease in, and an orange outline on hover (web)
- Request (owner's recording): cards should animate before the visitor sees them as the list scrolls, and show an orange outline when hovered on the web. Then: the cards already on screen at the start should animate too, with the other parts after the splash.
- Scroll reveal (`components/ui/useScrollReveal.ts`, rules at the end of `app/globals.css`): a card below the fold starts at 0% opacity, 16px lower, and eases to 100% while rising (750ms) once half of it is on screen (waiting for the whole card left an empty gap below). Cards that appear together ripple 60ms apart (at most 5 steps). Each card animates once only.
- Cards on screen at the start (`data-reveal="intro"`) wait for the splash and map (`[data-ready]`, same idea as the cafe page), then fade and rise (800ms), 90ms apart, starting 400ms after the drawer begins so they follow it in.
- Reduced motion: no animation and every card visible. Browsers without `IntersectionObserver`: nothing is ever hidden. The press shrink on a card is unchanged (the reveal uses the separate `translate` property).
- Hover (`components/ui/CafeCard.tsx`): a 2px outline drawn inside the card (so the scrolling list cannot clip it), transparent until hovered or keyboard-focused, then orange 500, fading in over 150ms. Touch screens get no hover (Tailwind only applies `hover:` on devices that hover).
- Colour decision: the owner wrote `#FF6D24`, but the design system's Orange 500 is `#FF6000` (Colors.pdf and `tests/tokens.test.ts`; `#FF6D24` is only the sun in the splash SVG). The token was used so the card matches the Contact button. Changing it is one class in `CafeCard`.
- Tests: `tests/components/cardReveal.test.tsx` (9 unit tests: on-screen cards get intro delays, below-fold cards hidden and watched with the list as root, reveal once, ripple, reduced motion, no observer support, cleanup, stylesheet rules, hover classes) and `e2e/cards.spec.ts` (hover computes to `rgb(255, 96, 0)`; scrolling reveals the last card; reduced motion shows all).
- Follow-up: cards start easing in at half visible (not fully, which left an empty gap below). Collapsing the phone drawer used to send the list back to the first cafe, because collapsing hides every card but the first and the browser resets a hidden list to the top. `CafeDrawer` now remembers the scroll position while the list is shown and restores it when the drawer opens again; searching or changing city starts at the top. Tests: 2 unit (sheet.test.tsx) and 1 phone browser test.
- Second follow-up (owner's phone recording): after scrolling to the end of the list and collapsing the drawer, the one card left showing was the newest (Sanfo Kafe), but it should be the card where the visitor stopped (Tiger Coffee House). `CafeDrawer` now keeps the card at the matching spot in the list: newest if never scrolled, the last if at the bottom, about halfway if halfway (card number = scroll progress x last index). That card also marks the collapsed height. Tests: 4 unit tests (bottom, halfway, never scrolled, peek measured on that card) and the phone browser test checks the last card is the one showing.

### Closing check (owner approved all updates)
- Owner confirmed the card animation, hover outline, scroll position and collapsed-card behaviour are all good.
- Final test pass on `main`: 394 unit tests, 55 browser tests (run twice, both green), type-check, lint, and both builds clean.
- Extra exploratory phone-size run (not kept as a test): six rapid expand/collapse taps never lost the drawer; scrolling to the bottom, back to halfway, then collapsing left exactly one card showing and the sheet on screen; picking a city reset the list to the top and collapsing again still showed one card; no console errors.
- No bugs found. Not checked by me: the real Google map and iPhone feel on the live site (owner confirms).

### 10. Details drawer needed a double drag, and the reel buttons hid when pulling down (fixed, 19 Dec)
- Problem (owner's recording on the cafe page): the drawer with the description and comments only opened on the second drag; pulling the collapsed drawer down hid the "Watch it on" TikTok and Instagram buttons and un-clipped the description for as long as the finger was held.
- Cause 1: a slow drag only opened the drawer if it passed half of the sheet's travel (about 250 to 320px on a phone), so an ordinary 100 to 200px drag snapped back unless it was a quick flick. Cause 2: any touch on the collapsed sheet counted as "dragging", even a pull downwards that has nowhere to go; dragging mode shows the full content and fades the reel buttons.
- Fix (`components/ui/useSheetDrag.ts`, used by both the cafe list drawer and the details drawer): a drag opens or closes the sheet once it has travelled 100px (or a quarter of the travel, if that is shorter), at any speed; flicks still work. A collapsed sheet only starts dragging when pulled up; pulling it further down is ignored (reel buttons and clipped text stay, the page is not blocked). Pulling up then back down in one gesture still follows the finger.
- Tests: 7 unit tests (slow drags open and close both drawers, a small pull still snaps back, down-pull leaves reel buttons and clipping alone, no page blocking, up-then-down follows) and 3 phone browser tests with real touch events (`e2e/sheet-drag.spec.ts`); all three failed on the old code.
- Note for later debugging: on a cafe page the landing drawer is still mounted underneath, so `[data-sheet]` matches two elements. Target the section named "Cafe details".

### 11. Filters and price per person (20 Dec; first part live since commit 18f2033, later rounds merged after)
- What visitors get: price range per person (two handles, ₱150 to ₱4,000+, steps of ₱50 up to ₱1,000 then ₱250) and 14 tags in four groups (Work, Open, Comfort, Good for). Several tags mean the cafe must have all of them. Works together with search and city. A cafe with no price is never hidden by the price range.
- Phone: Filters button leads the city chips (green with an orange count when applied); panel is a bottom sheet with a draft, live "N cafes match", pinned footer (Clear Filters, Apply Filters (N)); applied state shows a pinned "Clear Filters (N)" at the bottom of the open list sheet. Web (768px and up): five chips on the map right of the sidebar (Price range, Work, Open, Comfort, Good for) that expand into small cards, apply at once, with per-group Clear, "N cafes match", click outside or Escape closes.
- Data: migration `supabase/migrations/0005_cafe_filters.sql` adds `cafes.price_per_person` (whole pesos, 1 to 100000) and `cafes.tags` (text list). Admin cafe form has the price field and tick boxes. Tag ids in `lib/filters.ts` are permanent; labels can change. Details page shows the price and tags (my addition, easy to remove).
- Switch: `NEXT_PUBLIC_FILTERS_ENABLED` (`lib/featureFlags.ts`). On the real site (Supabase connected) the filters, the Filters button, the map chips and the price/tags on cafe pages stay hidden until it is exactly `true` in Vercel (then redeploy). In sample mode (staging previews, local) they are always on. The admin price and tag fields are always there.
- Price range per cafe (20 Dec, after the owner asked): each cafe has a lowest and a highest typical spend per person (`cafes.price_min`, `cafes.price_max`, migration `0006_cafe_price_range.sql`, additive: it keeps `price_per_person` and copies any single price into both). One price alone counts as both. A cafe matches the visitor's range when the two ranges overlap (ends included); the top stop (₱4,000+) has no upper limit; cafes with no price are never hidden. Cafe page shows "₱300 – ₱500 per person". Admin form has two price boxes (highest must be at least the lowest). Run 0006 BEFORE merging this change (the code reads price_min/price_max). `cafe-info-template.xlsx` has the two price columns.
- Food and Payment groups (20 Dec, owner request; no SQL needed, tags are a free list): Comfort gained "Event place"; Food = Full meals, Pastries & desserts, Brunch, Vegetarian/vegan options, Specialty coffee, Tea + Juice; Payment = Cash, GCash, Maya, Credit/debit card. 25 tags in six groups. Web chips stay in ONE row; on a tight screen the row scrolls sideways with left/right arrows that appear only when there is more to see (like Google Maps), and chips cut off at an edge fade out there (32px); an arrow click goes a page at a time, or straight to the end when little is left (so "Clear all" is one click away). The arrows glide the row with our own frame-by-frame animation (ease-out, 280 to 600ms), not the browser's smooth scrolling, because Safari stalled that part-way and a catch-up jump looked like a flick; touch, wheel or a press stops the glide; reduced motion jumps. The open card sits outside the scrolling row, so it is never clipped, and is kept inside the window. Checks: 447 unit, 69 browser, builds green.
- Filter animations (20 Dec): on web the chip row arrives like the top nav (same `nav-in` motion, 120ms later); on the phone the filter panel eases up (`panel-in`, 380ms) over a fading backdrop. Reduced motion: none. Closing the panel is instant. 72 browser tests.
- Price slider look (20 Dec, owner design): handles are 22px white circles with a 3px orange stroke, the bar is 8px thick in orange, the amount is centred in its card. The two handles always stay at least one step apart so neither can get stuck on the other.
- Phone panel closes by sliding down (20 Dec, owner request): the X is gone. Pull the panel down from its top handle (or from the top of the list when scrolled to the top) by 100px or a quarter of its height, or flick it; it follows the finger, the backdrop fades as you pull, and a short pull springs back keeping your choices. Dragging a price handle never closes it. The handle bar is also a "Close filters" button, and Escape or a backdrop tap still close it (`components/filters/useDragToClose.ts`).
- Bug hunt before this merge (20 Dec): axe on the open and applied filters found low contrast on the orange "Clear" and "Clear all" text (now orange-700); keyboard users had to tab through every chip, so now opening a chip card moves focus into it and Escape returns focus to the chip; the slider stuck-handle case fixed; web chips peeked out from behind the cafe details, so they now step aside (hidden, not removed, so no replayed entrance) while a cafe is open; a filter that hides the open cafe on desktop was checked for page errors (none). Data: all 38 cafes loaded from the owner's sheet by SQL (`2026-12-20-cafe-filter-data.sql`), verified on a throwaway Postgres and in admin by the owner.
- Flags for the owner: white text on the brand orange is 3.03:1 (left as is, brand colour; excluded from axe as before); several cafes have both "Open 24 hours" and "Open late" ticked, as the sheet said; the filters switch `NEXT_PUBLIC_FILTERS_ENABLED=true` is set in Vercel, delete it and redeploy to hide the filters again.
- Final checks for this round: 451 unit tests, 86 browser tests, type-check, lint, both builds pass.
- Cafe page (20 Dec, owner request): the price line is hidden there (the price filter is unchanged). "Good to know" tags sit in a grey rounded frame with white-filled tags: six show first and the whole frame is tappable to show all (chevron, orange heading when open); six or fewer show with no toggle (`components/cafe/GoodToKnow.tsx`). Price slider spacing to the amount tightened. 453 unit, 86 browser tests, builds pass.
- Order for go-live: run 0005 in Supabase first, then merge to `main` (code reads fine without the columns, but saving a cafe in admin would fail until they exist).
- Checks: 446 unit tests, 62 browser tests (4 new in `e2e/filters.spec.ts`, including a 360x520 phone proving Clear and Apply stay on screen), type-check, lint, both builds pass.

## Not done yet (ideas for later)
- Small copies of each photo at upload (about 400px) for the list cards and map pins, which still download the full-size cover. Free, but needs a change to admin upload and a one-time re-save of existing photos (to be run by the owner only after telling them).
- Price: typed boxes and − / + buttons next to the slider (not in the owner's design); "Open now" needs structured opening hours.
- Existing photos re-uploaded for the new size and caching.
- Items carried over from the launch records: custom domain, a second admin email, automatic comment cleanup, "suggest a feature" form, Google daily cap if it becomes adjustable.
- Reminders for the owner: check `/admin/comments` every day or two; monthly delete pending/rejected comments older than 30 days (privacy promise); revisit Google cost limits before pressing Upgrade.

## 21 Dec: Supabase "cached egress" notice (5.5 GB against the 5 GB free quota; grace until 20 Jan 2027)
- Cause: list cards and map pins loaded every cafe's full-size cover. Fix built on the working branch (NOT yet on `main`): each new upload also saves a small copy (long edge 400px, WebP quality 0.7, named `<name>.thumb.webp` next to the photo) and cards and pins use it. Photos uploaded earlier have no small copy: the page tries it, gets a 404 and uses the full photo (once), so nothing breaks; re-saving or re-uploading a cafe's photos in admin creates the small copy. Removing a photo or cafe also removes its small copy. No SQL needed (`lib/images.ts` thumbPath, `components/ui/CoverImg.tsx`, `PhotoManager`).
- "Create small copies" button (admin, Cafes page, bottom): checks each cafe's cover, and for any without a small copy downloads the photo, makes the 400px copy in the browser and uploads it. Leaves photos untouched, skips finished ones, lists failures, has Stop, safe to press again (`lib/smallCopies.ts`, `components/admin/SmallCopiesTool.tsx`). Measured on two real covers: full 170 to 245 KB, small copy about 20 KB; the home page's cover downloads drop from about 9 MB to about 0.7 MB for 38 cafes. 467 unit, 86 browser tests.
- Root cause found after the first run (21 Dec): all 294 stored photos were 3 MB PNG files named .webp (851 MB in total, over 1 GB free storage is close) because Safari cannot encode WebP and quietly returns a PNG; the small copies came out as 250 KB PNGs. Fix: `resizeToWebp` now falls back to JPEG (quality 0.8) when the browser gives anything but WebP, uploads use the blob's real type, and the admin button now also (1) re-saves every photo over 600 KB light under the same name (upsert, so no data change) and (2) redoes small copies over 100 KB, replacing them. One run downloads the 851 MB once (counts toward this month's egress), then everyday page loads drop by about 10 times. 472 unit, 86 browser tests.
- Owner advice: upload portrait 9:16 photos about 1080x1920 (they are saved at most 1440px on the long edge anyway; a larger source gains nothing).
- Checks: 459 unit, 86 browser, builds pass.

## Where things stand (end of 20 Dec session)
- Everything above is on `main` and live (last commit `5470f4d`); the owner confirmed all updates are applied. Filters are on in production (`NEXT_PUBLIC_FILTERS_ENABLED=true` in Vercel); migrations 0001 to 0006 and the 38-cafe data SQL are run.
- Final counts: 453 unit tests, 86 browser tests, type-check, lint, both builds pass.
- Next time, ideas still open: owner's final desktop design for the filter chips; small cover copies for cards and pins; re-upload photos; custom domain; second admin email; comment auto-cleanup; typed price boxes; "Open now" (needs structured hours).

## Checks at the end of this round
401 unit tests, 58 browser tests (at the end of this round; 360 and 48 before the splash screen), type-check, lint, and both builds (with and without Supabase variables) all pass. New browser checks: the nav, drawer and pins start within 120ms of each other; the drawer still opens after the entrance; nothing moves for reduced motion. The real Google map behaviour could only be confirmed by the owner on the live site (this environment cannot reach it).

## Commits (newest last, all on `main`)
b01edaf entrance animation · bcf3c10 slower, gentler curve · 7ae04f9 map opens already framed · a383eff carousel loading and lighter uploads · bd2d93a map, nav, drawer, pins arrive together · then the splash screen commits (logo in PNG, then SVG, sequence changes, test fix), 925aaf7 · then be87577 splash no longer fixed (Safari bar), 635203c drawer can never slide out of reach, 8caaf7a cafe page entrance, 4a0690b Back-then-reopen fix, 49cbaf0 and 028d311 card scroll reveal, on-screen cards intro and orange hover outline.

## Working notes (unchanged rules)
- Merge to `main` only when the owner says so; SQL and key changes are done by the owner; never put keys in chat or git.
- Before every push run both builds (with and without Supabase variables), unit tests and e2e.

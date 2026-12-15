# Been There — Phase A (front end) record

Status as of 2026-12-15 · branch `claude/loving-euler-s1bz2q` · 137 unit tests + 8 end-to-end tests passing, `tsc` and lint clean.
Phase A = the whole public front end on **sample data**, previewed on Vercel. Nothing is connected to a database, map key or bot check yet (Phase B).

This file records what was built and every change the owners asked for after reviewing the Vercel preview. Where it differs from the design spec, **this file and the spec's 2026-12-15 amendment win**.

## 1. What exists
- **Landing:** full-screen map (placeholder map until a Google key exists) with cover-photo pins, city chips, search, newest-first list. Phone = bottom drawer, web = left sidebar.
- **Cafe page:** photo carousel, name pill, back and directions buttons, details drawer (description, address, hours, Instagram, comments), comment field with nickname pop-up and pre-moderation confirmation.
- **Contact Us:** pop-up that sends visitors to Instagram and TikTok.
- **Design system:** Outfit 400/600, orange 500 `#FF6000`, green scale (500 `#006445`), brand green `#036147`, type scale, 48px controls. Brand assets are used byte-for-byte unmodified.

## 2. Owner-requested changes applied after the first preview

### Landing page
| Change | Result |
|---|---|
| Top nav button | 48px high, 16px text, phone and web (nav bar itself 56px so the button keeps a 4px inset) |
| Thumbnails (map pins and cards) | Standard 3:4 portrait: card 80×107, pin 42×56 |
| Drawer | Swipe/drag from anywhere on the sheet, not just the handle; a scrolled list scrolls back up instead of closing the drawer. Same on the cafe page |
| Card row spacing | Title, location, hours, Instagram **8px** apart (first set to 12px, then changed to 8px) |
| Cafe name overlay on the photo | Removed, along with its dark gradient. Owners add the name inside the image. The top name pill stays |
| Icons | Owner-supplied 3D icons: wave (Contact Us button), location, clock, social (cards and cafe page rows). Resized to 128px WebP in `public/icons/` |
| Back and directions icons | 24px (frames stay 48px), orange |

### Cafe page typography and spacing
| Element | Now |
|---|---|
| Description | Body regular 14/16 |
| Address, hours, Instagram rows | Body regular 14/16 |
| "been there" icon | 32px |
| "been there by nik & zel" | H2 14/16 |
| Comment initials circle | 32px |
| Comment nickname | H2 14/16 |
| Comment text | Body regular 14/16 |
| Nickname to comment text spacing | 4px |
| Search, comment and nickname fields | Body regular 14/16 (were Semibold) |

### Pop-ups
- **"Before you post!":** title Green 500, centered; the prompt is centered; 4px between them.
- **Comment Received!** (rebuilt from the owners' screenshot): 80px supplied icon on top, title "Comment Received!" in Green 500, "Thanks! Your comment will be posted once reviewed.", full-width orange "Got It" button.
- **Contact Us** (redesigned): illustration, "We’d love to hear from you!" in Green 500, intro text, and two outlined 48px buttons with 20px orange Tabler icons: "Check us out on Instagram" and "Check us out on Tiktok". Closes with Escape or a tap outside.

### Motion
- **Contact illustration:** the owners' 3D render. The heads are cut out at the neck and nod about 1° with a ~1px bob (different speeds); three staggered steam wisps rise above each mug continuously; a very slow camera drift moves everything together.
- **Wave icon:** waves about five times, then rests, on a 3.6s loop, pivoting at the wrist.
- **Reduced motion:** every animation is `motion-safe` only. Visitors who set "reduce motion" get a still picture and one still wisp per mug.

### Bug fixed
- The Outfit font was lost when I edited `globals.css` for the animations. Restored, and a test now guards it.

## 3. Decisions that change the spec
1. **No contact form, no messages.** Contact Us is links only. Removed: the contact form, the `/api/messages` endpoint, message validation and types. Phase B skips the `messages` table, the admin messages inbox, and contact-message wording in the Privacy Policy. Turnstile and rate limiting apply to **comments only**. The spec and plan carry an amendment saying so.
2. **Comment confirmation copy** is now the shorter wording in section 2 (the owners' screenshot overrides the earlier longer text).
3. **Back and directions icons stay orange** (mockup) rather than the written spec's `#AEAEAE`.
4. **Brand-green exception:** the two pop-up titles use green 500 `#006445` as requested; headings and chips elsewhere keep brand green `#036147`.

## 4. Open items to confirm
- TikTok handle: assumed the same as Instagram, `@been.there.nz`.
- Portrait ratio: 3:4 assumed. 4:5 is a one-line change.
- "Comment Received !": the screenshot shows a space before the "!"; I wrote "Comment Received!".
- Contact buttons use Body regular text (the sample looks regular), not the semibold button style.
- Collapsed cafe-page preview line is still 12/14 and the row icons are still 16px.
- Placeholder map is stand-in artwork until the Google Maps key and Map ID arrive.
- Vercel preview currently serves the branch; the production branch and domain come in Phase C.


## 4b. Decided later (2026-12-16): directions stay a redirect
Owners discussed an in-app directions screen (start point by current location or typed place with suggestions, route drawn on our map, distance and time for car, motorcycle and walking, no "Start" button). **Decision: not now.** The directions button keeps opening Google Maps in a new tab, which uses no Google API, collects no location and needs no Privacy Policy change. If revisited: build it straight from the visitor's browser (key restricted to the site, daily request limit set in Google Cloud), confirm motorcycle routing works in the Philippines with a real key, and add a location line to the Privacy Policy.

### Map provider: staying on Google Maps (decided 2026-12-16)
Owners keep Google Maps. Free allowance is 10,000 map loads per month, resets monthly, no rollover (prices to be confirmed when the Google Cloud account is created). Safeguards to set at key creation: key restricted to the site's addresses, a daily map-load cap (about 300/day), and a budget alert (about $1). Open-source alternative considered and parked: MapLibre + OpenFreeMap (tiles) + Nominatim (admin search).

## 5. Phase B — what comes next, and what I'll need
Order: Supabase schema and security (Task 1) → real data layer, comment endpoint, Turnstile and rate limit (Task 3) → real Google map → admin sign-in (Task 8) → cafe management (Task 9) → comment approval queue (Task 10).
I will ask for these as **environment secrets, never in chat**: Supabase project URL and keys, Google Maps key and Map ID, Cloudflare Turnstile keys, and the admin's email address.
Phase C: Privacy Policy page (clearly DRAFT, needs a lawyer's review under RA 10173), share image and metadata, accessibility check, and the live Vercel walk-through.

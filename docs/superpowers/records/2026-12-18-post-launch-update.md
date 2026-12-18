# Been There by Nik & Zel — post-launch update record (2026-12-18)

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

## Not done yet (ideas for later)
- Small copies of each photo at upload (about 400px) for the list cards and map pins, which still download the full-size cover. Free, but needs a change to admin upload and a one-time re-save of existing photos (to be run by the owner only after telling them).
- Existing photos re-uploaded for the new size and caching.
- Items carried over from the launch records: custom domain, a second admin email, automatic comment cleanup, "suggest a feature" form, Google daily cap if it becomes adjustable.
- Reminders for the owner: check `/admin/comments` every day or two; monthly delete pending/rejected comments older than 30 days (privacy promise); revisit Google cost limits before pressing Upgrade.

## Checks at the end of this round
360 unit tests, 48 browser tests, type-check, lint, and both builds (with and without Supabase variables) all pass. New browser checks: the nav, drawer and pins start within 120ms of each other; the drawer still opens after the entrance; nothing moves for reduced motion. The real Google map behaviour could only be confirmed by the owner on the live site (this environment cannot reach it).

## Commits (newest last, all on `main`)
b01edaf entrance animation · bcf3c10 slower, gentler curve · 7ae04f9 map opens already framed · a383eff carousel loading and lighter uploads · bd2d93a map, nav, drawer, pins arrive together.

## Working notes (unchanged rules)
- Merge to `main` only when the owner says so; SQL and key changes are done by the owner; never put keys in chat or git.
- Before every push run both builds (with and without Supabase variables), unit tests and e2e.

# Been There Web App — Design

> **Amendment 2026-12-15 (owner decision — supersedes anything below about contact messages):** "Contact Us" no longer has a form. It is a pop-up with an illustration, the title "We’d love to hear from you!", a short intro, and two buttons linking to the owners' Instagram and TikTok (`@been.there.nz`). Consequently: no `messages` table, no `POST /api/messages`, no messages inbox in the admin, no contact data collected (the Privacy Policy no longer covers contact messages; Turnstile and rate limiting apply to comments only). Sections 5.4, 6 (messages inbox), 7 (messages table) and the contact items in section 10 are void.

Status: DRAFT, awaiting owner approval
Date: 2026-12-14
Owners: Nik & Zel (Been There, a Philippines-based creator duo; "nz" in the handle means Nik & Zel)
Source material: *Screen Flow and Guide – Landing Page* (PDF), *Colors* (PDF), *Typography* (PDF), *Components Guide* (PDF). Where this document and those mockups disagree, the mockups win unless this document says otherwise.

---

## 1. Intent and why

Nik & Zel post content about places they have visited, mostly coffee shops. Followers currently have to scroll back through Instagram/TikTok to find a place. This web app is a **map-first directory of every cafe they have visited**, so the audience can find a cafe, see how it looks, get there, and leave a comment.

Success, as understood from the owners: a follower can open the site on their phone, see where the duo has been, open a cafe, swipe through its photos, read the owners' description, tap for directions, and leave a (moderated) comment. The owners can add a new cafe themselves, in minutes, without a developer.

## 2. Goals, non-goals, anti-goals

**Goals**
- Responsive web app (mobile-first, with a web/desktop layout), matching the supplied screens and design system.
- Map landing page with photo-thumbnail pins, search, city filter chips, newest-first list.
- Cafe details page with a full-screen swipeable photo carousel, description, hours, Instagram handle, directions, and moderated anonymous comments.
- Contact Us form (invitations, recommendations, feedback).
- Private admin/CMS for Nik & Zel to manage cafes, photos, comments, and messages.
- Low running cost: effectively $0/month on free tiers (Vercel Hobby, Supabase free, Google Maps free usage), plus an optional custom domain (about $12–20/year). The owners confirmed this is a personal, non-commercial project for storing the places they have been.

**Non-goals (v1)**
- Native mobile apps.
- Hosting or playing video reels. (A reel link may be pasted into a cafe's description by the owners.)
- Places other than cafes; places outside the Philippines; a "type" field on places.
- Visitor accounts or logins; user profiles; likes; replies/threads on comments.
- Analytics or visitor-statistics reports.
- Multi-language support (English only).

**Anti-goals** (failure even if it technically works)
- Unmoderated public content appearing on the site.
- Collecting personal data beyond what is listed in section 8.
- An admin experience that needs a developer for routine tasks.
- A UI that drifts from the supplied design system.

## 3. Constraints

- Hosting on **Vercel**; source in GitHub (`nikkosenesio042/Been-There-Web-App`).
- Backend on **Supabase** (database, admin authentication, image storage).
- The Philippines **Data Privacy Act of 2012 (RA 10173)** applies; a Privacy Policy is required and is linked from the comment field.
- Budget target above; images only, no video storage.
- Designer-owned UI: implementation must follow the supplied screens and tokens, not reinterpret them.

## 4. Approaches considered

**Reels (decided):** (A) host re-uploaded reel files through a managed video service (~$5–15/mo, scaling with views); (B) plain MP4 files on cheap storage (~$0–5/mo, stalls on weak mobile data, more custom work); (C) self-managed VPS (~$6–15/mo, maintenance burden). **Chosen: none of these — the reel was replaced by a 5–10 image portrait carousel.** Images cost roughly $0–10/month, load fast on weak mobile data, and need no video pipeline.

**Stack (chosen):** Next.js on Vercel + Supabase + Google Maps. Alternative maps (MapLibre with an open tile provider) are cheaper but would not match the mockups' look; rejected for v1.

**Admin (chosen):** a private `/admin` section inside the same Next.js app, backed by Supabase Auth. Rejected: a third-party headless CMS (more services to pay for and learn, less control over the photo-ordering and comment-queue workflow).

**Contact (chosen):** an in-app form with a topic selector and a message, no required identity fields. Rejected: a links-only pop-up (cannot separate invitations from recommendations from feedback).

## 5. Visitor experience

### 5.1 Landing page (`/`)
- Full-screen Google Map fitted to all published cafe pins on load.
- Each pin is a small cover-photo thumbnail with a colored border (like Instagram location tags). The border color (orange or green) is purely decorative; it alternates in a stable pattern per cafe (for example by order of publication) so a pin never changes color between visits. Nearby pins group into a numbered cluster when zoomed out. Tapping a pin opens that cafe (`/cafe/[slug]`).
- Floating top nav (48px): "been there" logo left, orange "Contact Us" button right.
- **Mobile:** bottom drawer with drag handle. Collapsed: search field, city chips, and the latest-uploaded cafe card. Expanded: top nav remains visible; search and chips stay at the top of the drawer; the full scrollable list of cafe cards below.
- **Web:** the drawer becomes a left sidebar with the same content; map fills the rest.
- Cafe card: thumbnail, name, address, opening hours, Instagram handle (see Components).
- **Sorting:** newest upload first, everywhere (list, collapsed-drawer "latest" card). "Upload" date = the cafe's published date.
- **Filters:** one chip per city, generated from the cities present on published cafes (a new city entered in admin creates a new chip automatically). Selecting a chip filters both the list and the map pins. Chips are single-select with a way to clear; "All" behavior is the builder's call to match the mockup.
- **Search:** matches name, address, and city. Client-side over the full published list (expected at most a few hundred rows, fetched once), so results are instant.

### 5.2 Cafe details (`/cafe/[slug]`)
- Reached by tapping a map pin or a list card. Each cafe has a stable shareable link so the owners can paste it into posts and stories.
- **Mobile:** full-screen portrait photo carousel as the background (swipe left/right), with the "been there" branding, cafe name, and address overlaid. Floating top controls: back button (left), centered page-indicator pill showing the cafe name, get-directions button (right).
- **Bottom drawer:** collapsed shows the author line ("been there by nik & zel"), a description glimpse, the comment input, and the privacy note. Expanded shows author header (circular "been there" avatar), full description, address, opening hours, Instagram handle with icons, a divider, the approved comments list (avatar initials, nickname, text), and the fixed comment input at the bottom.
- **Web:** cafe details open over the dimmed map as a centered panel with the photo carousel and the details/comments side by side, matching the web mockup. Deep links to `/cafe/[slug]` open the same panel over the map.
- **Get directions:** opens Google Maps directions to the cafe's coordinates in a new tab/app.
- Carousel: swipe on touch, arrow keys and visible controls on web. Because the overlay text sits on arbitrary photos, add a subtle dark gradient behind the overlaid name/address to keep it readable (builder to tune; check contrast).
- Cafes with one photo show no carousel controls. Image position indicator (dots or "n/N") is an addition not in the mockups — see Calls.

### 5.3 Comments
1. Visitor types into the comment field; the send icon turns active (orange) once there is text.
2. Tapping send opens the **nickname pop-up** ("Before you post!", "Please enter your nickname before sharing your thoughts!", text input with placeholder like "Anonymous 7", outlined **Cancel**, orange **Submit**). A nickname is required.
3. On submit, the comment is stored as **pending** and a confirmation pop-up appears. **Copy change from the mockup (agreed):** instead of "Comment Posted Successfully! Thanks for sharing your thoughts!", use wording such as *"Thanks! Your comment is waiting for approval and will appear once Nik & Zel have reviewed it."* Exact copy is the designer's to finalize.
4. Pending and rejected comments are never shown publicly. Approved comments appear in the list, oldest-to-newest or newest-first per the mockup (builder to match).
5. Limits (calls, adjustable): nickname 2–20 characters, comment up to 500 characters, rate limit per IP, bot challenge on submit. Comment text is rendered as plain text, never HTML.
6. Empty state: "Be the first to comment." (call; designer may reword).

### 5.4 Contact Us
- Opened from the top-nav button as a modal/page. **No name or email fields.**
- Fields: **topic** (Invite us to your cafe / Recommend a cafe / Feedback on the site) and **message**. A helper line under the message: "Want a reply? Add your Instagram handle or email here (optional)."
- Same bot challenge and rate limiting as comments. Confirmation state after sending. Messages are stored and appear in the admin inbox; no public display.
- Final visual design of this form is deferred: the designer will refine it once built.

### 5.5 Privacy Policy (`/privacy`)
- Linked from the comment field note and the Contact Us form.
- To be **drafted by the builder as a clearly labeled DRAFT** once data collection is final, covering: what is collected (comment nickname/text/time; contact topic/message and anything volunteered; IP address for spam protection/rate limiting; admin accounts), why, how long it is kept, processors (Vercel, Supabase, Google Maps, the bot-challenge provider), visitor rights under RA 10173, how to contact Nik & Zel, and that the site uses no analytics. **Must be reviewed by a qualified lawyer before launch.** Also verify whether Google Maps or the bot challenge sets cookies that require a notice.

## 6. Admin / CMS (`/admin`, private)

- Login via Supabase Auth; one admin account for now, allow-listed by email (the owners will supply the email when it is needed; a second account can be added later). All admin routes and data writes are protected server-side and by database row-level security, not just hidden in the UI. Desktop browser use is required; mobile admin is nice-to-have.
- **Cafes list:** all cafes with status (draft/published), edit, delete.
- **Cafe form:**
  - Plain fields: name, address, city (used for filters), map location (a place search or draggable pin that stores latitude/longitude), opening hours (one text field, e.g. "Mon-Thurs: 1PM-10PM | Fri-Sun: 1PM-11:30PM"), Instagram handle.
  - Rich-text editor for the **description** only (basic formatting and links; output sanitized on render).
  - **Photos:** upload 5–10 portrait images; drag to reorder; pick the cover photo (used for the map pin and list thumbnail). Images are resized and compressed in the browser before upload (target: long edge about 1600px, WebP, roughly 200–400 KB each) and served from Supabase storage/CDN.
  - Draft/published toggle; the published timestamp drives newest-first sorting.
  - The slug is generated from the name and editable.
- **Comments queue:** pending comments with approve / delete; ability to un-approve or delete an approved comment.
- **Messages inbox:** contact messages filterable by topic, with read/handled state. Optional email alert on a new message (call; deferred unless cheap).

## 7. Technology (calls, not agreed with the owners unless noted)

- **Agreed:** Vercel for hosting, Supabase for data/auth/storage, cafes only, images (no video), pre-moderated comments, Google Maps.
- Next.js (App Router) + TypeScript; Tailwind or CSS variables driven by the design tokens below; Tabler Icons.
- Google Maps JavaScript API with custom photo markers and marker clustering. The API key is restricted by HTTP referrer. Billing must be enabled on the owners' Google Cloud account.
- Public data model (sketch): `cafes` (id, slug, name, address, city, lat, lng, opening_hours, instagram_handle, description_html, cover_image_id, status, published_at), `cafe_images` (id, cafe_id, path, position, width, height), `comments` (id, cafe_id, nickname, body, status pending/approved/rejected, created_at, ip_hash), `messages` (id, topic, body, created_at, status).
- Public reads expose only published cafes and approved comments. Anonymous inserts are allowed only for comments (status forced to pending) and messages, through server-side handlers with rate limiting and a bot challenge (Cloudflare Turnstile suggested: free, low-friction).
- Fonts: **Outfit** (Regular, Semibold), self-hosted or via the framework's font loader.
- Deployment: GitHub → Vercel auto-deploy; environment variables for Supabase and Google Maps keys; custom domain. The owners asked to be walked through publishing when the app is ready. Note: Vercel's free Hobby plan is for non-commercial use, which fits this personal project. If Been There later earns income from the site (sponsorships, ads, brand deals), move to the Pro plan (about $20/month).

## 8. Design system (from the supplied PDFs)

### 8.1 Colors
**Primary Orange:** 50 `#FFEEEE`, 100 `#FFE4E0`, 200 `#FFC5BA`, 300 `#FFA794`, 400 `#FF8767`, 500 `#FF6000`, 600 `#DF4600`, 700 `#A73300`, 800 `#722000`, 900 `#451000`, 950 `#2C0700`.

**Neutral:** 50 `#F4F4F4`, 100 `#E5E5E5`, 200 `#C9C9C9`, 300 `#AEAEAE`, 400 `#939393`, 500 `#797979`, 600 `#616161`, 700 `#474747`, 800 `#303030`, 900 `#1B1B1B`, 950 `#111111`.

**Secondary Green** (corrected values supplied by the owners): 50 `#8FFFDA`, 100 `#00FBB6`, 200 `#00D297`, 300 `#00AD7C`, 400 `#00885F`, 500 `#006445`, 600 `#005139`, 700 `#003E2A`, 800 `#002B1C`, 900 `#001B0F`, 950 `#001208`.

Note: the logo files and the Components Guide use **`#036147`** for the brand green and selected chips, which differs slightly from the scale's 500 (`#006445`). **Decision (owners): leave the supplied assets and the Components Guide as they are.** Selected chips, headings, and any brand-green usage taken from the guide or the logo keep `#036147`; the scale above is used for the other shades (hovers, borders, tints). Builder: define `#036147` as an explicit brand token rather than silently remapping it to `#006445`.

Semantic use (from the components): orange 500 for primary actions, active send icon and search icon; white button text on orange; neutral 800 for body text on light surfaces; neutral 500 for strokes and placeholder text; neutral 50 for field and card fills; neutral 300 for inactive icon frames; green 500 for selected chips and headings.

### 8.2 Typography (Outfit)
| Style | Weight | Mobile | Web | Line height |
|---|---|---|---|---|
| H1 | Semibold | 20px | 24px | 120% |
| H2 | Semibold | 14px | 16px | 120% |
| H3 | Semibold | 12px | 14px | 120% |
| body-regular | Regular | 14px | 16px | 150% |
| body-small | Regular | 12px | 14px | 150% |
| button-text | Semibold | 14px | 16px | 120% |
| field-text | Semibold | 14px | 16px | 120% |

No letter-spacing is specified.

### 8.3 Components
- **Primary Button:** fill `#FF6000`, text white (H2: 14px mobile / 16px web), fixed height 48px, 16px left/right margins, icons 16px.
- **Secondary Button:** fill white, 1px-style stroke `#797979`, text `#303030` (H2), height 48px, 16px side margins, icons 16px.
- **Selection Chip, default:** white fill, stroke `#797979`, text `#303030` (body-small: 12px mobile / 14px web), padding 12px left/right, 4px top/bottom. **Selected:** fill `#036147`, text white, same padding.
- **Top Nav:** fixed height 48px, inner button 32px high, logo 20px; contains the "been there" logo and the orange "Contact Us" button.
- **Search Field:** fill `#F4F4F4`, text H2 in `#797979`, height 48px, 16px side margins, Tabler search icon 16px in `#FF6000`.
- **Cafe Card:** fill `#F4F4F4`, title H1 (20px/24px), location/hours/social in body-small `#303030`, 16px icons, thumbnail at left.
- **Page Indicator (the name pill):** fixed height 48px, text H1.
- **Back Frame** and **Get Direction:** 48px frames, 16px icons in `#AEAEAE`.
- **Comment Field:** fill `#F4F4F4`, text H2, height 48px, 16px side margins. **Send icon default:** 32px frame `#AEAEAE`, icon 16px white, placeholder `#797979`. **Active:** frame `#FF6000`, typed text `#303030`.
- Radii, shadows, and drawer/modal styling are not specified in text; builder to read them from the screens and match the mockups.

### 8.4 Brand assets (to be supplied by the owners)
- **Logo ("been there" wordmark):** SVG, tight crop with no extra padding, transparent background. Used at 20px height in the top nav, so it must stay legible small. Supply a light-background version; a white/knockout version only if it is ever shown on photos.
- **Circular author avatar ("been there by nik & zel"):** square **512 x 512 px** PNG or WebP (SVG also fine). Do not pre-crop to a circle; keep the artwork centered with about 10% empty margin so the circular crop does not clip it. It displays at roughly 32-40px.
- **Favicon / app icon:** one square source, **512 x 512 px** PNG (or SVG), with the mark centered inside a safe zone (about 80% of the canvas). The builder generates the 32, 180 (Apple touch), 192, and 512 sizes from it.
- **Share preview image (optional, suggested):** **1200 x 630 px** JPG or PNG with the logo, used when a link to the site is pasted into Instagram, Messenger, or Viber. Individual cafe links will use the cafe's cover photo instead.

## 9. Accessibility and quality bar
- Readable overlaid text on photos (gradient/scrim), minimum touch target 44–48px, visible focus states, keyboard-operable carousel and modals, meaningful image alt text (generated from the cafe name and photo position), and color contrast checked against the palette (orange `#FF6000` on white is borderline for small text; button text is white on orange per the guide, so check large/semibold sizes).
- Works on current mobile Safari and Chrome (Philippine mobile usage is mostly Android Chrome) and modern desktop browsers; usable on slow mobile connections.

## 10. Calls made without owner sign-off (please check)
1. Stable per-cafe links (`/cafe/[slug]`).
2. Directions button opens Google Maps directions.
3. Map opens fitted to all pins, with clustering when zoomed out.
4. City chips generated from data, single-select.
5. Search is client-side over all published cafes.
6. Opening hours stored as a single free-text field (to match the grouped display in the mockups).
7. Draft/published toggle on cafes; published date drives sorting.
8. Photo resizing/compression in the browser at upload time; cover-photo picker; drag-to-reorder.
9. Comment limits (2–20 character nickname, 500 character comment), per-IP rate limiting, Cloudflare Turnstile bot challenge.
10. Carousel position indicator (dots or n/N) and arrow controls on web.
11. "Be the first to comment" empty state copy.
12. English only.
13. Contact helper line for an optional reply handle (suggested by Claude; owners approved the idea in conversation).
14. Optional email alert for new contact messages is deferred.
15. Pin border colors alternate orange/green in a stable per-cafe pattern.
16. All orange 500 usage unified to `#FF6000` (the Search and Send icons previously said `#FF6D24`). Brand green stays `#036147` as in the assets and Components Guide (owner decision).
17. A social-share preview image (see 8.4) so shared cafe links look good.

## 11. Open questions for the owners

Resolved: green scale (supplied), orange 500 (`#FF6000` everywhere), pin border color (decorative), Vercel plan (Hobby, personal project).

Still open:
1. ~~Brand assets~~ **Received and final; use as supplied, unmodified:** `horizontal.svg` (89 x 20 logo), `Favicon.svg` (512 x 512, background `#036147`), the circular author avatar (512 x 512 PNG), and the 1200 x 630 share preview image ("been there" wordmark on white). Copy them into the repo (for example `public/brand/`) without editing.
2. **Admin login email:** to be supplied by the owners when the admin is built (one account for now).

## 12. Left to the builder
Component implementation details and radii/shadows read from the screens; empty, loading, and error states beyond those listed; exact drawer snap points and animation; marker clustering visuals; image upload progress UI; the Privacy Policy draft wording; the admin UI layout; database indexes, migrations, and row-level-security policies; test strategy.

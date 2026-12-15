# Been There Web App Implementation Plan

> **Amendment 2026-12-15 (owner decision):** Contact Us is now a pop-up with links to Instagram and TikTok — no form and no messages feature. **Skip** the `messages` table (Task 1), `/api/messages` and its tests (Task 3), the messages inbox and `markMessage` (Task 10), and any contact-message wording in the Privacy page (Task 11). Task 7 is done in its new form. Comment moderation is unchanged. See the spec amendment.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Been There map-first cafe directory (public site plus private admin) exactly as specified in the approved design.

**Architecture:** One Next.js (App Router, TypeScript) app on Vercel. Supabase provides Postgres (with row-level security), admin login, and public image storage. Pure logic (sorting, filtering, validation, slugs, image sizing, sanitizing) lives in small tested modules under `lib/`; UI components consume it. Public pages fetch all published cafes once and filter/search client-side.

**Tech Stack:** Next.js 15, React 19, TypeScript, Tailwind CSS v4 (tokens in `@theme`), `@supabase/supabase-js` + `@supabase/ssr`, `@googlemaps/js-api-loader` + `@googlemaps/markerclusterer`, `@tabler/icons-react`, Tiptap (rich text), `sanitize-html`, `@dnd-kit/sortable`, Cloudflare Turnstile, Vitest + Testing Library (unit/component), Playwright (smoke e2e).

**Spec:** `docs/superpowers/specs/2026-12-14-been-there-web-app-design.md` (approved). Executors read it alongside this plan; where the supplied mockups and the spec disagree, the mockups win.

## Prerequisites the owners provide (the executor asks at the stated task)

| Needed | Needed at | Owner action |
|---|---|---|
| Supabase project (URL, anon key, service-role key) | Task 1 | Create a free project at supabase.com; share the three values through the environment's secret settings, never in chat or git. |
| Google Maps JavaScript API key (billing card required, restricted by HTTP referrer) | Task 5 | Create in Google Cloud Console. |
| Cloudflare Turnstile site key + secret | Task 3 | Free, from the Cloudflare dashboard. |
| Admin email (one account) | Task 8 | Tell the executor the email. |
| Vercel account connected to the GitHub repo | Task 12 | Walk-through with the owner. |

Network note: this cloud session only reaches allow-listed hosts. Supabase (`*.supabase.co`) and `challenges.cloudflare.com` may need to be allowed for integration tests; if they cannot be, run `npm run test:integration` on the owner's machine or skip it and say so in the report.

## Execution Order (owner-approved: front end first, Native)

**Phase A (front end, sample data, nothing needed from the owners):** Task 0 → Task 2 → Task 13 → Task 4 → Task 5 → Task 6 → Task 7 → visual checkpoint (screenshots at mobile and web widths beside the supplied designs; optional Vercel preview link).
**Phase B (make it real):** Task 1 → Task 3 (replaces Task 13's stub endpoints and fixture data layer; Prerequisites asked here) → real Google Map in `MapView` → Task 8 → Task 9 → Task 10.
**Phase C (launch):** Task 11 → Task 12.

Phase A rulings that deviate from a task's text: Task 5 uses `PlaceholderMap` when `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is unset (no owner action needed); Task 6 and Task 7 call the stub endpoints from Task 13, and render no Turnstile widget when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is unset.

## Global Constraints

- **Language/framework:** TypeScript strict; Next.js App Router; English only; responsive: web layout from `md` (768px) up, mobile below.
- **Font:** Outfit, weights 400 (Regular) and 600 (Semibold) only. No letter-spacing.
- **Type scale (mobile / web, line-height):** H1 20/24px 120%; H2 14/16px 120%; H3 12/14px 120%; body-regular 14/16px 150%; body-small 12/14px 150%; button-text 14/16px Semibold 120%; field-text 14/16px Semibold 120%.
- **Orange (Primary):** 50 `#FFEEEE`, 100 `#FFE4E0`, 200 `#FFC5BA`, 300 `#FFA794`, 400 `#FF8767`, 500 `#FF6000`, 600 `#DF4600`, 700 `#A73300`, 800 `#722000`, 900 `#451000`, 950 `#2C0700`.
- **Green (Secondary):** 50 `#8FFFDA`, 100 `#00FBB6`, 200 `#00D297`, 300 `#00AD7C`, 400 `#00885F`, 500 `#006445`, 600 `#005139`, 700 `#003E2A`, 800 `#002B1C`, 900 `#001B0F`, 950 `#001208`. **Brand green `#036147`** is a separate explicit token (selected chips, headings, logo green).
- **Neutral:** 50 `#F4F4F4`, 100 `#E5E5E5`, 200 `#C9C9C9`, 300 `#AEAEAE`, 400 `#939393`, 500 `#797979`, 600 `#616161`, 700 `#474747`, 800 `#303030`, 900 `#1B1B1B`, 950 `#111111`. White `#FFFFFF`.
- **Component sizes:** buttons, search field, comment field, page indicator, back/directions frames all 48px high; top nav 48px with 32px inner button and 20px logo; icons 16px (Tabler Icons); send-icon frame 32px; chip padding 12px horizontal / 4px vertical; page side margins 16px.
- **Orange everywhere is `#FF6000`** (never `#FF6D24`).
- **Brand assets** are used byte-for-byte as supplied; never edited or recolored.
- **Copy (verbatim):** nickname modal title "Before you post!", prompt "Please enter your nickname before sharing your thoughts!", buttons "Cancel" / "Submit"; privacy note "By commenting, I agree to been there's Privacy Policy."; comment confirmation "Thanks! Your comment is waiting for approval and will appear once Nik & Zel have reviewed it."; contact topics "Invite us to your cafe", "Recommend a cafe", "Feedback on the site"; contact helper "Want a reply? Add your Instagram handle or email here (optional)."; empty comments "Be the first to comment."
- **Privacy:** collect only what spec section 5.5 lists; no analytics; no name/email fields on any public form; comment text rendered as plain text, never HTML.
- **Secrets:** only in environment variables (`.env.local` git-ignored, `.env.example` committed with empty values). Service-role key is server-only.
- **Commits:** one per task minimum, small messages, following the session's attribution rules; never commit `.env*` secrets.

## Review Focus

1. Whitespace-only, emoji, or accented input (Filipino names like "Zoë", "Peña"): validation counts characters after trimming; whitespace-only is rejected; stored and shown intact. (Task 2, Task 3)
2. Leaks: draft cafes, pending/rejected comments, or messages must never be readable by an anonymous visitor, via the API, direct database queries, or a guessed `/cafe/[slug]`. (Task 1, Task 3, Task 6)
3. Empty and extreme data: zero cafes (map must not crash), a city filter or search with no results, a cafe with one photo, a cafe with no comments. (Task 2, Task 5, Task 6)
4. Two cafes with the same or near-same name (branches): slugs stay unique and stable. (Task 2, Task 9)
5. Google Maps fails to load (bad key, blocked, offline): the list, filters, search, and cafe pages must still work with a visible notice. (Task 5)

---

## File Structure

```
app/
  layout.tsx, globals.css                 fonts + Tailwind @theme tokens
  page.tsx                                landing (server: fetch cafes)
  cafe/[slug]/page.tsx                    details over landing shell
  privacy/page.tsx
  api/comments/route.ts, api/messages/route.ts
  admin/(auth)/login/page.tsx
  admin/(protected)/layout.tsx, cafes/…, comments/page.tsx, messages/page.tsx
components/ui/        Button, Chip, TopNav, SearchField, CafeCard, PageIndicator, RoundFrame, CommentField, Modal
components/landing/   LandingShell, MapView, CafeDrawer
components/cafe/      PhotoCarousel, CafeDetails, CommentList, NicknameModal, ContactModal
components/admin/     CafeForm, PhotoManager, RichTextEditor, PlacePicker
lib/                  types, tokens, cafes, validation, urls, sanitize, images, data, security, supabase/{browser,server,admin}
supabase/migrations/0001_init.sql
tests/                mirrors lib/ and components/
public/brand/         supplied assets
docs/DEPLOY.md
```

---

### Task 0: Project scaffold, design tokens, brand assets

**Files:**
- Create: Next.js app via `npx create-next-app@latest . --ts --app --tailwind --eslint --use-npm --import-alias "@/*"`, `vitest.config.ts`, `app/globals.css`, `lib/tokens.ts`, `public/brand/{logo-horizontal.svg,favicon.svg,avatar.png,share-preview.png}`, `.env.example`
- Test: `tests/tokens.test.ts`, `tests/brand-assets.test.ts`

**Interfaces:**
- Produces: `tokens` from `lib/tokens.ts`: `{ orange: Record<50|100|…|950,string>, green: …, neutral: …, brandGreen: string, white: string }`; Tailwind classes `bg-orange-500`, `bg-brand-green`, `text-neutral-800`, etc. via `@theme`; utility classes `text-h1`, `text-h2`, `text-h3`, `text-body`, `text-body-small`, `text-button`, `text-field` (mobile size, web size from `md`).

- [ ] **Step 1: Scaffold and add dev tooling.** Run create-next-app (accept defaults above), then `npm i -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @playwright/test` and `npm i @tabler/icons-react`. Add scripts `test` (vitest run), `test:integration`, `e2e`.
- [ ] **Step 2: Write failing token test** in `tests/tokens.test.ts`: `expect(tokens.orange[500]).toBe('#FF6000')`, `tokens.green[500]` is `'#006445'`, `tokens.brandGreen` is `'#036147'`, `tokens.neutral[800]` is `'#303030'`, and every scale has exactly 11 keys.
- [ ] **Step 3: Run** `npx vitest run tests/tokens.test.ts` → FAIL (module missing).
- [ ] **Step 4: Implement `lib/tokens.ts`** with the Global Constraints values verbatim, and mirror them in `app/globals.css` under `@theme` (`--color-orange-500`, …, `--color-brand-green`) plus the type utilities. Load Outfit 400/600 with `next/font/google` in `app/layout.tsx`.
- [ ] **Step 5: Copy assets unmodified** to `public/brand/` (sources: the owner's uploads `02ce1577-Favicon.svg` → `favicon.svg`, `d9286ed8-horizontal.svg` → `logo-horizontal.svg`; avatar and share-preview PNGs from the conversation images). Record each file's SHA-256 in `tests/brand-assets.test.ts`; test asserts the files exist, hashes match, `favicon.svg` contains `#036147`, `logo-horizontal.svg` has `viewBox="0 0 89 20"`, share-preview is 1200×630 (read PNG header).
- [ ] **Step 6: Run** `npx vitest run` → PASS; `npm run build` → success.
- [ ] **Step 7: Commit** (`scaffold app, tokens, brand assets`).

### Task 1: Database schema, security rules, storage

**Files:**
- Create: `supabase/migrations/0001_init.sql`, `lib/types.ts`, `lib/supabase/{browser,server,admin}.ts`, `tests/integration/rls.test.ts`
- Modify: `.env.example` (add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAILS`, `IP_HASH_SALT`)

**Interfaces:**
- Produces (`lib/types.ts`): `Cafe`, `CafeImage`, `Comment`, `ContactMessage`, `MessageTopic = 'invite'|'recommend'|'feedback'`, `CommentStatus = 'pending'|'approved'|'rejected'`.
  `Cafe = { id; slug; name; address; city; lat: number; lng: number; openingHours: string; instagramHandle: string; descriptionHtml: string; images: CafeImage[]; coverImageUrl: string; status: 'draft'|'published'; publishedAt: string|null }`; `CafeImage = { id; url; position: number; width: number; height: number; isCover: boolean }`; `Comment = { id; cafeId; nickname; body; createdAt }`.
- Produces: `createBrowserClient()`, `createServerClient()` (cookie-aware, anon key), `createAdminClient()` (service role, server-only) in `lib/supabase/*`.
- Tables per spec section 7: `cafes`, `cafe_images` (`is_cover boolean`), `comments` (`status`, `ip_hash`), `messages` (`topic`, `body`, `ip_hash`, `status 'new'|'handled'`), `admins(email)`; function `is_admin()`; public storage bucket `cafe-images`.

- [ ] **Step 1: Ask the owner for the Supabase values** (Prerequisites) and confirm they are in the environment, not git.
- [ ] **Step 2: Write `tests/integration/rls.test.ts`** (skipped when Supabase env is absent) using an **anonymous** client against a dev project seeded with one published and one draft cafe, one approved/pending/rejected comment, one message: expects anon `select` returns only the published cafe, only the approved comment, zero messages; anon `insert` into `comments` with `status:'approved'` ends stored as `pending` (trigger forces it); anon `insert` into `cafes` and anon `update` of a comment both error.
- [ ] **Step 2b: Run** `npm run test:integration` → FAIL (tables absent).
- [ ] **Step 3: Write `0001_init.sql`:** tables, indexes (`cafes(status, published_at desc)`, `comments(cafe_id, status)`), RLS on every table, `is_admin()` reading the `admins` table by `auth.jwt()->>'email'`, policies (public select published cafes/images and approved comments; admin all), a `before insert` trigger forcing comment `status='pending'` and message `status='new'`, and the `cafe-images` bucket (public read, admin-only write). Apply with `supabase db push` (or the dashboard SQL editor).
- [ ] **Step 4: Implement `lib/types.ts` and the three client factories.**
- [ ] **Step 5: Run** `npm run test:integration` → PASS.
- [ ] **Step 6: Commit** (`database schema, RLS, types, clients`).

### Task 2: Pure domain logic

**Files:**
- Create: `lib/cafes.ts`, `lib/validation.ts`, `lib/urls.ts`, `lib/sanitize.ts`, `lib/images.ts`
- Test: `tests/lib/{cafes,validation,urls,sanitize,images}.test.ts`

**Interfaces (all pure, no I/O):**
- `cafes.ts`: `slugify(name: string): string` (lowercase, strips diacritics, non-alphanumerics → `-`); `uniqueSlug(base: string, taken: string[]): string` (appends `-2`, `-3`…); `sortNewestFirst(cafes: Cafe[]): Cafe[]` (by `publishedAt` desc, non-mutating); `citiesOf(cafes: Cafe[]): string[]` (distinct, ordered by the newest cafe in each city); `filterCafes(cafes: Cafe[], q: { query: string; city: string | null }): Cafe[]` (case/diacritic-insensitive match on name, address, city); `pinBorders(cafes: Cafe[]): Record<string, 'orange'|'green'>` (by ascending publish order: even index orange, odd green).
- `validation.ts`: `validateComment(input: { nickname: string; body: string }): { ok: true; value: {nickname:string; body:string} } | { ok: false; errors: Record<'nickname'|'body', string> }` (trim; nickname 2–20 characters, body 1–500, counted in Unicode characters); `validateMessage(input: { topic: string; body: string })` (topic in the three values, body 1–1000 — executor's call, spec silent); `isRateLimited(recentCount: number, max = 3): boolean`.
- `urls.ts`: `directionsUrl(lat: number, lng: number): string` → `https://www.google.com/maps/dir/?api=1&destination=<lat>,<lng>`; `instagramUrl(handle: string): string` (strips leading `@`) → `https://www.instagram.com/<handle>/`.
- `sanitize.ts`: `sanitizeDescription(html: string): string` allowing `p, br, strong, em, ul, ol, li, a[href]` (only `http(s):` and `mailto:` links, forced `rel="noopener noreferrer" target="_blank"`).
- `images.ts`: `targetSize(w: number, h: number, maxEdge = 1600): { width: number; height: number }` (never upscales, keeps ratio); `reorder<T>(items: T[], from: number, to: number): T[]`.

- [ ] **Step 1: Write failing tests**, with these assertions at minimum: `slugify('Sanfo Café!')` is `'sanfo-cafe'`; `uniqueSlug('foam-coffee',['foam-coffee','foam-coffee-2'])` is `'foam-coffee-3'`; `validateComment({nickname:'  ',body:'hi'}).ok` is false; `validateComment({nickname:'Zoë',body:'🙂'}).ok` is true; a 21-character nickname fails; 500-char body passes and 501 fails; `filterCafes(list,{query:'penã',city:null})` matches "Peña" cafes; `citiesOf` order follows newest cafe; `pinBorders` alternates; `sanitizeDescription('<p onclick=x>a</p><script>1</script><a href="javascript:1">b</a>')` has no `onclick`, `script`, or `javascript:`; `targetSize(800,1200)` is unchanged, `targetSize(3000,4000)` is `{1200,1600}`; `reorder([1,2,3],0,2)` is `[2,3,1]`; `directionsUrl(14.6,121.0)` exact string.
- [ ] **Step 2: Run** `npx vitest run tests/lib` → FAIL.
- [ ] **Step 3: Implement each module** to the signatures above (`sanitize-html` for sanitizing; `Intl`/`normalize('NFD')` for diacritics; `Array.from(str).length` for character counts).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** (`domain logic with tests`).

### Task 3: Data access and submission endpoints

**Files:**
- Create: `lib/data.ts`, `lib/security.ts`, `app/api/comments/route.ts`, `app/api/messages/route.ts`
- Test: `tests/lib/security.test.ts`, `tests/api/comments.test.ts`, `tests/api/messages.test.ts`
- Modify: `.env.example` (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`)

**Interfaces:**
- Consumes: Task 1 clients/types; Task 2 `validateComment`, `validateMessage`, `isRateLimited`, `sortNewestFirst`.
- Produces: `getPublishedCafes(): Promise<Cafe[]>` (newest first, images ordered, cover resolved); `getCafeBySlug(slug: string): Promise<Cafe | null>` (published only); `getApprovedComments(cafeId: string): Promise<Comment[]>`.
- Produces (`security.ts`): `hashIp(ip: string): string` (SHA-256 of ip + `IP_HASH_SALT`); `verifyTurnstile(token: string, ip: string): Promise<boolean>`.
- Produces endpoints: `POST /api/comments` body `{ cafeId, nickname, body, turnstileToken }` → `201 { status: 'pending' }` | `400 { errors }` | `403` bad challenge | `429`; `POST /api/messages` body `{ topic, body, turnstileToken }` → same codes. Rate limit: more than 3 rows from the same `ip_hash` in the last 10 minutes → 429.

- [ ] **Step 1: Ask the owner for Turnstile keys.** (Test keys work for development.)
- [ ] **Step 2: Write failing tests** with a mocked admin client and mocked `verifyTurnstile`: valid comment → 201 and the inserted row has `status:'pending'`, `ip_hash` (not the raw IP); invalid nickname → 400 and no insert; failed challenge → 403 and no insert; fourth submission in 10 minutes → 429; a comment body containing `<script>` is stored verbatim as text (no stripping); messages mirror the same cases; `getCafeBySlug('draft-slug')` returns `null`.
- [ ] **Step 3: Run** → FAIL.
- [ ] **Step 4: Implement** `lib/data.ts` with the anon server client (RLS enforces publish rules), `lib/security.ts`, and both route handlers (service-role client for inserts; derive IP from `x-forwarded-for`).
- [ ] **Step 5: Run** unit tests → PASS; rerun `npm run test:integration` → still PASS.
- [ ] **Step 6: Commit** (`public data layer and submission endpoints`).

### Task 4: UI primitives from the Components Guide

**Files:**
- Create: `components/ui/{Button,Chip,TopNav,SearchField,CafeCard,PageIndicator,RoundFrame,CommentField,Modal}.tsx`
- Test: `tests/components/ui.test.tsx`

**Interfaces (props):**
- `Button({ variant: 'primary'|'secondary', icon?: ReactNode, ...button })`
- `Chip({ selected: boolean, children, onClick })`
- `TopNav({ onContact: () => void })` (logo from `/brand/logo-horizontal.svg`, orange "Contact Us" button)
- `SearchField({ value, onChange })` (Tabler `IconSearch`, orange 500 icon)
- `CafeCard({ cafe: Cafe, href: string })` (thumbnail, H1 name, address / hours / Instagram handle in body-small with 16px Tabler icons)
- `PageIndicator({ title })`, `RoundFrame({ kind: 'back'|'directions', href?, onClick? })` (48px, icon `#AEAEAE`; directions uses `directionsUrl`)
- `CommentField({ value, onChange, onSend })` (send frame 32px: `#AEAEAE` when empty, `#FF6000` when text present)
- `Modal({ open, onClose, title, children })` (focus trap, Escape closes, `role="dialog"`).

- [ ] **Step 1: Write failing tests:** Primary button has classes for `h-12` and `bg-orange-500` with white text; secondary has a neutral-500 border and `text-neutral-800`; selected chip has `bg-brand-green` and text white, default has white fill; `CommentField` send button has the active orange class only when `value` is non-empty and calls `onSend` on click; `Modal` closes on Escape and returns focus; `CafeCard` renders name, address, hours and `@handle`; `RoundFrame kind="directions"` links to the `directionsUrl`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** the components with Tailwind token classes; sizes from Global Constraints. **Step 4: Run** → PASS.
- [ ] **Step 5: Visual check:** render each component on a temporary `/dev/ui` page and compare with the Components Guide at mobile and web widths (screenshot with Playwright); delete the page afterwards.
- [ ] **Step 6: Commit** (`ui primitives`).

### Task 5: Landing page (map, drawer, filters, search)

**Files:**
- Create: `components/landing/{LandingShell,MapView,CafeDrawer}.tsx`, `tests/components/landing.test.tsx`, `e2e/landing.spec.ts`
- Modify: `app/page.tsx` (server component: `getPublishedCafes()` → `<LandingShell cafes=… />`), `.env.example` (`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, `NEXT_PUBLIC_GOOGLE_MAP_ID`)

**Interfaces:**
- Consumes: Tasks 2–4. 
- Produces: `LandingShell({ cafes: Cafe[]; selectedSlug?: string; children?: ReactNode })` (children render the details panel, Task 6); `MapView({ cafes: Cafe[]; borders: Record<string,'orange'|'green'>; onSelect: (slug: string) => void; onError: () => void })`.

- [ ] **Step 1: Ask the owner for the Google Maps key and Map ID** (Prerequisites).
- [ ] **Step 2: Write failing component tests** (Maps loader mocked): chips are exactly `citiesOf(cafes)`; clicking a city chip narrows the list; typing in search narrows the list; "no results" message shows for a filter with no matches; the cards are newest first and the collapsed mobile drawer shows only the first (latest) card; with `cafes=[]` the shell renders without throwing and `fitBounds` is not called; with N cafes `fitBounds` is called once covering all N; when the loader rejects, a notice "Map unavailable right now" shows and the list, chips and search still work (Review Focus 3, 5).
- [ ] **Step 3: Run** → FAIL.
- [ ] **Step 4: Implement:** `MapView` uses the Maps JS loader with `AdvancedMarkerElement` photo markers (cover thumbnail, orange/green border from `borders`) and `MarkerClusterer`; `CafeDrawer` is a bottom sheet with drag handle and collapsed/expanded states on mobile (CSS transform plus pointer drag), a left sidebar from `md`; filter/search state is local (`filterCafes`). Clicking a pin or card navigates to `/cafe/[slug]`.
- [ ] **Step 5: Run** tests → PASS. **Step 6: Playwright smoke** (`e2e/landing.spec.ts`, Maps stubbed): at 390px width the drawer expands and collapses and a card click reaches `/cafe/<slug>`; at 1280px the sidebar is visible.
- [ ] **Step 7: Commit** (`landing page`).

### Task 6: Cafe details and comments

**Files:**
- Create: `components/cafe/{PhotoCarousel,CafeDetails,CommentList,NicknameModal,ConfirmModal}.tsx`, `app/cafe/[slug]/page.tsx`, `tests/components/cafe.test.tsx`, `e2e/cafe.spec.ts`

**Interfaces:**
- Consumes: Tasks 2–5; `POST /api/comments`; Turnstile widget (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`).
- Produces: `PhotoCarousel({ images: CafeImage[]; cafeName: string })` (swipe, arrow keys, buttons on web, `n / N` indicator hidden when one image, alt text `"<cafeName> photo <n> of <N>"`, dark gradient behind overlay text); `CafeDetails({ cafe: Cafe; comments: Comment[] })`; `app/cafe/[slug]/page.tsx` renders `LandingShell` with the details panel and `notFound()` for unknown or draft slugs; `generateMetadata` uses the cafe name and cover photo for the share preview.

- [ ] **Step 1: Write failing tests:** carousel with one image shows no indicator or controls; ArrowRight advances; alt text format; `CommentList` renders a body of `<b>x</b><script>` as literal text and shows "Be the first to comment." when empty; send with text opens the nickname modal, "Submit" with an empty nickname shows an error and does not call the API, "Cancel" closes without posting; a successful submit (fetch mocked 201) opens the confirmation with the exact approved copy and clears the field; 429 shows a polite "please wait a bit" message; the privacy note links to `/privacy`; the directions frame links to `directionsUrl`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** to the mockups: mobile full-screen carousel with name pill, back and directions frames, and a drawer (collapsed/expanded); web centered panel over the dimmed map with carousel and details/comments side by side.
- [ ] **Step 4: Run** → PASS. **Step 5: e2e:** a draft or unknown slug returns 404; a published slug shows its name; the comment flow ends at the confirmation (API stubbed).
- [ ] **Step 6: Commit** (`cafe details and comments`).

### Task 7: Contact Us

**Files:**
- Create: `components/cafe/ContactModal.tsx`, `tests/components/contact.test.tsx`
- Modify: `components/landing/LandingShell.tsx` (TopNav `onContact` opens it)

**Interfaces:** Consumes `Modal`, `POST /api/messages`, Turnstile. Produces `ContactModal({ open, onClose })` with a topic selector (three verbatim labels mapped to `invite|recommend|feedback`), a message box with the verbatim helper line, Send, and a confirmation state; no name or email fields.

- [ ] **Step 1: Write failing tests:** exactly two inputs (topic, message) exist; an empty message is rejected client-side; a valid send posts `{ topic: 'recommend', body }` and shows confirmation; 429 shows the wait message.
- [ ] **Step 2–4: Run → implement → run** (PASS). **Step 5: Commit** (`contact us`). The owners will refine this UI later; keep styling on tokens only.

### Task 8: Admin authentication and protection

**Files:**
- Create: `app/admin/(auth)/login/page.tsx`, `app/admin/(protected)/layout.tsx`, `lib/admin.ts`, `middleware.ts`, `tests/lib/admin.test.ts`, `e2e/admin-auth.spec.ts`

**Interfaces:** Produces `isAllowedAdmin(email: string | null | undefined, allowList = process.env.ADMIN_EMAILS): boolean` (case-insensitive, comma-separated) and `requireAdmin(): Promise<{ id: string; email: string }>` (server helper; redirects to `/admin/login` when no session or not allowed). Email/password login via Supabase Auth; public sign-up disabled in the Supabase dashboard.

- [ ] **Step 1: Ask the owner for the admin email;** create that user in Supabase Auth and insert the email into `admins`.
- [ ] **Step 2: Write failing tests:** `isAllowedAdmin('A@X.com','a@x.com')` is true; `null`, empty, and other emails are false; e2e: visiting `/admin` or `/admin/cafes` logged out redirects to `/admin/login`; a valid login reaches `/admin/cafes`.
- [ ] **Step 3: Run** → FAIL. **Step 4: Implement** middleware (session refresh plus redirect), the protected layout calling `requireAdmin()`, and the login form. **Step 5: Run** → PASS. **Step 6: Commit** (`admin auth`).

### Task 9: Admin cafe management

**Files:**
- Create: `app/admin/(protected)/cafes/{page,new/page,[id]/page}.tsx`, `app/admin/(protected)/cafes/actions.ts`, `components/admin/{CafeForm,PhotoManager,RichTextEditor,PlacePicker}.tsx`, `lib/images-browser.ts`, `tests/lib/images-browser.test.ts`, `tests/admin/actions.test.ts`

**Interfaces:**
- Consumes: Tasks 1, 2, 8.
- Produces: `resizeToWebp(file: File, maxEdge = 1600, quality = 0.8): Promise<{ blob: Blob; width: number; height: number }>` (canvas, uses `targetSize`); server actions `saveCafe(input: CafeInput): Promise<{ id: string; slug: string }>`, `deleteCafe(id: string): Promise<void>`, `setPublished(id: string, published: boolean): Promise<void>`; each begins with `requireAdmin()`, calls `revalidatePath('/')` and the cafe path; `CafeInput = { id?: string; name; address; city; lat; lng; openingHours; instagramHandle; descriptionHtml; images: { path; width; height }[]; coverIndex: number }` (images already in the order shown).
- Behaviour: `saveCafe` sanitizes `descriptionHtml` (`sanitizeDescription`), builds a slug with `uniqueSlug` against existing slugs (editing keeps the existing slug unless changed), enforces 5–10 images and a valid cover, and sets `published_at` on first publish.

- [ ] **Step 1: Write failing tests:** every action rejects with a redirect/error when `requireAdmin` fails (no writes); `saveCafe` with `<script>` in the description stores the sanitized HTML; two cafes named "Foam Coffee" get `foam-coffee` and `foam-coffee-2`; fewer than 5 or more than 10 images is rejected; a blank name or out-of-range coordinates is rejected; first publish sets `published_at`, unpublish/republish keeps the original.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** Form fields per spec section 6: plain inputs, Tiptap editor for the description (bold, italic, lists, links), `PlacePicker` (Google Places search plus draggable pin storing lat/lng), `PhotoManager` (multi-file select → `resizeToWebp` → upload to the `cafe-images` bucket → drag-to-reorder via `@dnd-kit` using `reorder` → cover radio), draft/published toggle, slug field editable. List page shows status with edit/delete (confirm before delete).
- [ ] **Step 4: Run** → PASS. **Step 5: Manual check on the real Supabase project:** create a cafe with 5 photos, publish, see it on `/`, unpublish, see it vanish.
- [ ] **Step 6: Commit** (`admin cafe management`).

### Task 10: Admin comment queue and messages inbox

**Files:**
- Create: `app/admin/(protected)/{comments,messages}/page.tsx`, `app/admin/(protected)/comments/actions.ts`, `app/admin/(protected)/messages/actions.ts`, `tests/admin/moderation.test.ts`

**Interfaces:** Produces server actions `setCommentStatus(id: string, status: 'approved'|'rejected'): Promise<void>`, `deleteComment(id: string): Promise<void>`, `markMessage(id: string, status: 'new'|'handled'): Promise<void>` (all begin with `requireAdmin()`; comment actions `revalidatePath` the cafe page). Comments page: Pending (default), Approved, Rejected tabs, each row showing cafe, nickname, text (plain text), time. Messages page: filter by topic, handled toggle.

- [ ] **Step 1: Write failing tests:** non-admin calls do nothing and fail; approving makes the comment appear in `getApprovedComments`; un-approving (set `rejected`) removes it; message topic filter returns only that topic.
- [ ] **Step 2–4: Run → implement → run** (PASS). **Step 5: Commit** (`moderation and inbox`).

### Task 11: Privacy draft, icons, share preview, accessibility, seed data

**Files:**
- Create: `app/privacy/page.tsx`, `app/icon.svg` (copy of `public/brand/favicon.svg`, unmodified), `app/apple-icon.png`, `app/opengraph-image.png` (copy of the supplied 1200×630 share preview, unmodified), `scripts/seed.ts`, `tests/privacy.test.tsx`, `e2e/a11y.spec.ts`
- Modify: `app/layout.tsx` (metadata: title, description, `openGraph.images`)

**Interfaces:** `/privacy` is a static page headed "Privacy Policy (DRAFT — pending legal review)" covering exactly the items in spec section 5.5 (collected data, purposes, retention, processors Vercel/Supabase/Google Maps/Cloudflare Turnstile, no analytics, rights under RA 10173, how to contact Nik & Zel) with the retention periods written as clearly marked placeholders for the owners to confirm.

- [ ] **Step 1: Write failing tests:** privacy page contains the DRAFT heading and mentions each processor and "RA 10173"; the metadata exports the share preview image; the comment-field privacy link resolves to `/privacy`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** Generate the 180px Apple touch icon from `favicon.svg` (derived size only; the source asset stays untouched) and `scripts/seed.ts` that inserts three clearly fake cafes with placeholder photos for local demos (never run against production).
- [ ] **Step 4: Accessibility pass** with `@axe-core/playwright` on `/`, `/cafe/<slug>`, `/privacy`, `/admin/login`: zero serious violations; verify overlay text contrast over a very bright and a very dark photo; keyboard-only run through the comment flow; touch targets at least 44px.
- [ ] **Step 5: Run** all tests plus `npm run build` → PASS. **Step 6: Commit** (`privacy draft, icons, share image, a11y`).

### Task 12: Deployment guide and launch walk-through

**Files:** Create `docs/DEPLOY.md`.

- [ ] **Step 1: Write `docs/DEPLOY.md`** as a plain-language, click-by-click guide: connect the GitHub repo to Vercel; add every variable from `.env.example` in Vercel's project settings (Production and Preview); restrict the Google Maps key to the Vercel and custom domains; add the Vercel domain to Turnstile; run migrations on the production Supabase project and create the admin user and `admins` row; optional custom domain; redeploy after changing variables.
- [ ] **Step 2: Walk the owners through it live**, one step per message, confirming each result before the next. Do not do owner-only account steps on their behalf.
- [ ] **Step 3: Production smoke test:** home loads with real map; open a cafe; submit a comment and see it arrive in the admin queue (not publicly); approve it; send a contact message; log into `/admin`.
- [ ] **Step 4: Remind the owners to get the Privacy Policy reviewed by a lawyer before promoting the site.** Commit (`deploy guide`).

### Task 13: Sample data and stub endpoints (Phase A only)

**Files:**
- Create: `lib/fixtures.ts`, `scripts/make-sample-photos.mjs`, `public/sample/*.svg` (generated portrait placeholders, 900×1600), `app/api/comments/route.ts`, `app/api/messages/route.ts`, `lib/data.ts`
- Test: `tests/lib/fixtures.test.ts`, `tests/api/stubs.test.ts`

**Interfaces:**
- Consumes: Task 2 `validateComment`, `validateMessage`; Task 1's `Cafe`/`Comment` types are needed now, so create `lib/types.ts` here exactly as Task 1 specifies (Task 1 then only verifies it).
- Produces (same signatures Task 3 will keep): `getPublishedCafes(): Promise<Cafe[]>` (published only, newest first), `getCafeBySlug(slug: string): Promise<Cafe | null>` (published only), `getApprovedComments(cafeId: string): Promise<Comment[]>`; stub `POST /api/comments` and `POST /api/messages` returning `201 { status: 'pending' }` for valid input and `400 { errors }` otherwise, storing nothing.

- [ ] **Step 1: Write failing tests:** fixtures contain at least 4 published cafes spanning at least 3 cities plus one draft; every cafe has 5–10 images with exactly one cover; slugs are unique; `getPublishedCafes()` excludes the draft and is newest first; `getCafeBySlug('does-not-exist')` and the draft's slug are `null`; stub comments route returns 201 for `{cafeId, nickname:'Zoë', body:'Nice!'}` and 400 for a whitespace nickname; stub messages route returns 201 for topic `feedback` and 400 for topic `other`.
- [ ] **Step 2: Run** `npx vitest run tests/lib/fixtures.test.ts tests/api/stubs.test.ts` → FAIL.
- [ ] **Step 3: Implement.** Fixtures reuse the supplied mockup content (Sanfo Coffee, Coze Coffee, Foam Coffee, Roadrunner Coffee, Supernormal World; addresses, hours, handles as shown; approximate coordinates for Mandaluyong, Makati, San Juan, Antipolo, Quezon City), clearly commented as SAMPLE DATA; `scripts/make-sample-photos.mjs` writes brand-colored portrait SVGs with the cafe name; sample approved comments for two cafes (nicknames "Anonymous1", "Anonymous2").
- [ ] **Step 4: Run** → PASS. **Step 5: Commit** (`sample data and stub endpoints`).

---

## Self-Review Notes

- **Spec coverage:** landing (5.1 → T5), details (5.2 → T6), comments (5.3 → T3, T6), contact (5.4 → T3, T7), privacy (5.5 → T11), admin (6 → T8–T10), tech and data model (7 → T1, T3), design system and assets (8 → T0, T4, T11), accessibility (9 → T11), deployment (T12). Calls in spec section 10: shareable links (T6), directions (T2/T4), clustering and fit (T5), city chips (T2), client-side search (T2/T5), free-text hours (T1/T9), draft/published (T9), image resize (T2/T9), limits and Turnstile (T2/T3), carousel indicator (T6), empty-comment copy (T6), pin border alternation (T2/T5).
- **Plan calls beyond the spec (executor may adjust):** web layout breakpoint at 768px; contact message limit 1–1000 characters; rate limit 3 per IP hash per 10 minutes; Supabase-only rate limiting (no extra service); city chip order by newest cafe per city; Playwright with Maps stubbed.
- **Deferred per spec:** email alerts for new contact messages; mobile-optimized admin.

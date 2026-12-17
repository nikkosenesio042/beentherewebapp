# Launch guide — been there by nik & zel

Plain-language, click-by-click. Nobody pastes secrets into chat: you type them straight into Vercel.

## 0. What is already done
GitHub repo → Vercel project (deploys on every push) · Supabase project with migrations 0001–0003 · admin user + `admins` row · Google Maps key + Map ID · `ADMIN_EMAILS`.

## 1. Cloudflare Turnstile (stops bots from posting comments)
1. dash.cloudflare.com → sign up/in (free) → **Turnstile** → **Add widget**.
2. Name: `been-there`. Hostnames: your `.vercel.app` address (e.g. `beentherewebapp-xxxx.vercel.app`) and, later, your custom domain. Mode: **Managed**.
3. Copy the **Site key** (public) and **Secret key** (private).

## 2. Supabase secret key
Supabase → Project Settings → **API Keys** → the **secret** key (starts `sb_secret_`). Server-only; never shared or committed.

## 3. Vercel variables (Production **and** Preview)
Vercel → project → Settings → **Environment Variables**. Add or check:

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | already set |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | already set (publishable key) |
| `SUPABASE_SERVICE_ROLE_KEY` | the Supabase **secret** key |
| `IP_HASH_SALT` | any long random text (30+ characters); never change it later |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Turnstile site key |
| `TURNSTILE_SECRET_KEY` | Turnstile secret key |
| `ADMIN_EMAILS` | already set |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, `NEXT_PUBLIC_GOOGLE_MAP_ID` | already set |

Then **Deployments → ⋯ → Redeploy** (variables only apply to new deployments).

## 4. Google Maps cost safeguards
- Billing → **Budgets & alerts** → budget about $5, alerts at 50% and 100%.
- APIs & Services → Maps JavaScript API → **Quotas** → cap map loads per day (e.g. 300).
- Credentials → your key → **Website restrictions**: only your real addresses (remove any `*.vercel.app` wildcard once a final address is chosen).

## 5. Comment test (end to end)
1. Open a cafe on the live site, post a short comment (e.g. "nice ambiance").
2. Visitors must NOT see it yet. In `/admin/comments` → **Pending**, it appears. Approve it → it shows on the cafe page.
3. Delete the test comment afterwards (Approved tab → delete).

## 6. Choose which branch is "production"
Vercel → Settings → Git → **Production Branch**. Today it is the working branch, so every push goes live. At launch merge to `main` and set `main` as production (the owners decide when).

## 7. Optional custom domain
Vercel → Domains → add it; then add it to the Google key's website list, to Turnstile's hostnames, and set Supabase Auth → URL Configuration → Site URL to it. Redeploy.

## 8. Smoke test after every launch change
Home shows the real map and your real cafes (never "sample" cafes) · open a cafe · comment flow above · `/admin` login works · `/privacy` loads.

Safety net: if Supabase variables are missing on production the site shows an error rather than fake cafes, and the comment form refuses to post.

---

# Publishing checklist (when you decide to go public)

The site already works at your `vercel.app` address: anyone with the link can use it. "Publishing" just means making it official and sharing it. Do these in order.

**A. Tidy up (about 10 minutes)**
1. `/admin/comments` → delete any test comments.
2. `/admin/cafes` → make sure every cafe you want visible is **Published**, drafts stay hidden.
3. Privacy page: DONE (2026-12-17). It promises that pending/rejected comments and hashed IP addresses are deleted within 30 days. The site does not delete them automatically, so every month: `/admin/comments` → delete old pending/rejected comments (hashed IPs go with them).

**B. Protect your wallet (Google, one time)**
4. console.cloud.google.com → Billing → **Budgets & alerts** → budget about $5, alerts at 50% and 100%.
5. Daily map-load cap: on the free trial Google shows "Map loads per day: Unlimited, Adjustable: No", so it cannot be set (checked 2026-12-17). The trial can't bill you; before pressing **Upgrade**, revisit cost limits. Budget alert `been-there-maps` is already created ($10/month, alerts at 50/90/100%).
6. Credentials → your key → Website restrictions → keep only `https://beentherewebapp.vercel.app/*` (and your custom domain later). Remove the long branch address and any `*.vercel.app` wildcard.

**C. Make `main` the production branch (so test work never goes live by accident)**
7. DONE (2026-12-17): the `main` branch was created from the tested version. For later changes, Claude merges the working branch into `main` only when you say so.
8. Vercel → Settings → **Environments → Production** (or Git) → Production Branch = `main` → save.
9. Check Settings → Environment Variables: every name in the table above is ticked for **Production**.
10. Deployments → redeploy the latest `main` build, wait for **Ready**.

**D. Final check on the live address**
11. Home shows the real map and your real cafes (no "[DEMO]" or sample cafes).
12. Open a cafe, post a test comment, approve it in admin, delete it.
13. `/admin` signs you in; `/privacy` opens; share preview looks right when you paste the link into Instagram/TikTok bio or a message.

**E. Share it**
14. Put the link in your bio. Optional later: a custom domain (section 7 above).

**Good to know**
- Vercel's free "Hobby" plan is for personal, non-commercial use. If the site ever earns money (ads, sponsorships shown on it), move to a paid plan.
- Adding cafes in admin goes live immediately; no redeploy needed.
- If keys or variables are ever wrong, the site shows an error instead of fake cafes, and comments are refused: you won't mislead visitors.
- Never put keys in chat or in GitHub; only in Vercel's variable screen.

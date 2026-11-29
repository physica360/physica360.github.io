# KINETIX 3D — Production Setup & Launch Checklist

Follow these steps **in order** before launching KINETIX 3D to your production domain (`SITE_URL`). Every step explains where to click and why it matters.

---

## 1. Firebase Authentication & Service Account Setup
1. **Enable Google & Email/Password Sign-In**:
   - Path: **Firebase Console** (`https://console.firebase.google.com`) → Select project **`massive-option-vlk09`** → **Build** → **Authentication** → **Sign-in method**.
   - Enable **Google** (select a support email) and optionally **Email/Password**.
   - *Why it matters*: All user logins and `/api/me` now require real, email-verified Firebase ID tokens; passwordless/fake logins are disabled.
2. **Authorize Your Production Domain**:
   - Path: **Firebase Console** → **Authentication** → **Settings** → **Authorized domains** → **Add domain**.
   - Add your production domain (e.g. `kinetix3d.app` and `www.kinetix3d.app`) plus any staging domain.
   - *Why it matters*: Without this, Google Sign-In throws `auth/unauthorized-domain`.
3. **Generate Firebase Admin Service Account JSON**:
   - Path: **Firebase Console** → **Project Settings** (gear icon) → **Service accounts** → **Generate new private key** → **Generate key**.
   - Base64-encode the downloaded JSON file:
     - PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("serviceAccount.json"))`
     - macOS/Linux: `base64 -w 0 serviceAccount.json` (or `base64 -i serviceAccount.json | tr -d '\n'`)
   - *Why it matters*: `server.ts` initializes `firebase-admin` from `FIREBASE_SERVICE_ACCOUNT_JSON` and **refuses to boot in production** if missing. Never commit the raw JSON file.

---

## 2. Production Environment Variables (Your Hosting Provider)
Set these in your host's Environment Variables / Secrets dashboard (see `.env.example` for descriptions):

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | Yes | Set to `production` so Express serves `dist/` with per-route SEO injection and enforces `FIREBASE_SERVICE_ACCOUNT_JSON`. |
| `SITE_URL` | Yes | Canonical domain with no trailing slash, e.g. `https://kinetix3d.app`. |
| `VITE_SITE_URL` | Yes | Same canonical domain for client-side canonical/OG tags (set before `npm run build`). |
| `GEMINI_API_KEY` | Yes | Google AI Studio API key for AI 3D model synthesis. |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Yes | Base64-encoded Firebase Admin service account JSON. |
| `OWNER_EMAILS` | Yes | Comma-separated owner email(s), e.g. `jayshripatil5815@gmail.com`. Server-only; never exposed in client code. |
| `GOOGLE_SITE_VERIFICATION` | Recommended | Token from Google Search Console HTML tag method. |
| `BING_SITE_VERIFICATION` | Recommended | Token from Bing Webmaster Tools (`msvalidate.01`). |
| `BING_SITE_AUTH_USER` | Optional | Optional user value for `/BingSiteAuth.xml`. |
| `INDEXNOW_KEY` | Optional | Random 32-char hex string for instant Bing/Yandex indexing (`/{INDEXNOW_KEY}.txt`). |

---

## 3. Deploy Firestore Security Rules
1. Install/login to Firebase CLI if needed:
   ```bash
   npm install -g firebase-tools
   firebase login
   ```
2. Deploy `firestore.rules` (configured in `firebase.json` for database `ai-studio-kinetix3d-812ea136-1020-4cee-be10-40c38d7c59d9`):
   ```bash
   firebase deploy --only firestore:rules
   ```
   - *Why it matters*: Locks `users/{uid}` against client-side `plan`/`credits`/`role` tampering, restricts `siteModels`/`siteOffers` writes to the server Admin SDK, and blocks all client access to `simCache` and `auditLog`.

---

## 4. Migrate Existing Local Data (If Applicable)
If you have a local backup of `database.json` with custom models or offers:
1. Ensure `.env` has `FIREBASE_SERVICE_ACCOUNT_JSON` set.
2. Run:
   ```bash
   npm run migrate
   ```
   - *Why it matters*: Imports `adminModels` → `siteModels`, `offers` → `siteOffers`, and `cachedSimulations` → `simCache` in Firestore (excluding user emails). Delete the local `database.json` afterward.

---

## 5. Build & Start Production Server
```bash
npm run lint
npm run build
NODE_ENV=production node server.ts
```
*(Or via `npx tsx server.ts` if running TypeScript directly on your host.)*

---

## 6. Google Search Console Setup
1. Open **Google Search Console** (`https://search.google.com/search-console`) → **Add property** → **URL prefix** (`https://kinetix3d.app`).
2. Choose **HTML tag** verification, copy the `content="..."` token into `GOOGLE_SITE_VERIFICATION`, redeploy/restart, and click **Verify**.
3. **Submit Sitemap**:
   - Path: Left sidebar → **Sitemaps** → Enter `sitemap.xml` → **Submit**.
   - *Why it matters*: Registers `/`, `/library`, `/create`, `/studio`, and all `/model/:slug` pages (including Firestore owner models).
4. **URL Inspection**:
   - Paste `https://kinetix3d.app/` and a model URL like `https://kinetix3d.app/model/human-heart-anatomy` into the top **Inspect any URL** bar → **Test Live URL** → **Request Indexing**.

---

## 7. Bing Webmaster Tools & IndexNow
1. Open **Bing Webmaster Tools** (`https://www.bing.com/webmasters`) → **Import from Google Search Console** (fastest) or add site manually and copy the `msvalidate.01` token into `BING_SITE_VERIFICATION`.
2. Set `INDEXNOW_KEY` to any 32-character hex string in your host env vars.
3. Run once after launch to submit all URLs immediately:
   ```bash
   npm run indexnow
   ```
   *(New models published via the Owner Admin Panel also ping IndexNow automatically.)*

---

## 8. Post-Launch Verification Tests
- **Link Preview Testers**:
  - Facebook / Meta Sharing Debugger: `https://developers.facebook.com/tools/debug/` (check `1200×630` `og-default.jpg` and `/model/:slug` previews).
  - X / Twitter Card Validator & LinkedIn Post Inspector.
- **Google Rich Results Test**:
  - `https://search.google.com/test/rich-results` — test `/` (`WebApplication`, `Organization`, `WebSite`) and `/model/human-heart-anatomy` (`LearningResource`).
- **PageSpeed Insights**:
  - `https://pagespeed.web.dev/` — verify Core Web Vitals, caching headers, and mobile usability.

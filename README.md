# Physica360 — Science in 360

Interactive 3D physics, anatomy, and engineering studio built with React 19, Three.js (WebGL2 + UnrealBloom), GSAP, Firebase Auth/Firestore, and Gemini AI 3D synthesis.

## Run Locally

**Prerequisites:** Node.js 20+

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and configure `GEMINI_API_KEY`, `SITE_URL`, `OWNER_EMAILS`, and `FIREBASE_SERVICE_ACCOUNT_JSON`.
3. Generate favicons, app icons, and Open Graph image:
   ```bash
   npm run icons
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Build & lint for production:
   ```bash
   npm run lint
   npm run build
   ```

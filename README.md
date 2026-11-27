# OPENPATH: Youth Opportunity Desk

A nonpartisan, mobile-first, low-data PWA where young people in Ghana find credible opportunities, inspect a **Proof Card** showing how trustworthy each listing is, check whether they fit, apply via the official link, and see expired listings disappear automatically.

## Tech Stack
- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, Lucide icons, `vite-plugin-pwa`
- **Backend & Security**: Firebase Auth (roles: `public`, `member`, `editor`, `admin`), Firestore + Security Rules (`firestore.rules`), Cloud Functions v2 (`functions/src/`), Firebase App Check, Firebase Hosting
- **AI**: Gemini API (`@google/genai`) called **only** inside Cloud Functions (`intakeWithGemini`), never from the client. AI output is always `draft` and `Unconfirmed` until a human editor approves.

## Quick Start (Local Demo Mode)
```bash
npm install
npm run dev
```
Open the URL printed by Vite (typically `http://localhost:5173`). No Firebase keys are required to test the full hero flow locally; seed data (22 active/draft Ghana opportunities + 2 clearly labelled `[DEMO SCAM ALERT]` listings) loads automatically.

## Firebase Emulator / Production Setup
1. Install Functions dependencies:
   ```bash
   cd functions && npm install && npm run build && cd ..
   ```
2. Set the Gemini API key in Cloud Functions secrets (never in client `.env`):
   ```bash
   firebase functions:secrets:set GEMINI_API_KEY
   ```
3. Copy `.env.example` to `.env.local` and set `VITE_USE_FIREBASE_EMULATORS=true` (or your live Firebase config).
4. Start emulators and seed Firestore:
   ```bash
   npx firebase-tools emulators:start
   npm run seed:emulator
   ```

## Live Demo Script (2–3 Minutes)
1. **Browse & Search**: On `/`, toggle **Closing this week** or search `"MTN"` to find *MTN Ghana Foundation Bright Scholarship*.
2. **Proof Card**: Open the listing to show the 5-point Proof Card (`Official domain matches organisation`, `Source link live`, `Contact confirmed`, `Deadline confirmed`, `No application fee`), confidence badge (`Verified`), last-checked date, and editor name.
3. **Fit Checker**: Run the 4-question Fit Checker (e.g., `Tertiary`, `Greater Accra`, `22`, `Engineering`) to get `"You likely qualify"` with exact `sourceExcerpt` quotes (or `"Missing: ..."` if criteria don't match).
4. **AI Scam Detection**: Go to **Sign-In** -> select **Desk Editor** -> open **Editor Desk**. Click **Load Sample Scam Text (Demo)** and **Extract Draft & Check Scam Risk**. Show the high scam-risk score, extracted red flags (`application_fee`, `free_email`, `urgency`, `domain_mismatch`), and `Unconfirmed` draft status.
5. **Editor Rejects -> Scam Alerts**: Click **Reject as Scam / Invalid**, then open **Scam Alerts** in the top nav to show the public warning.
6. **Apply Action**: Return to an active listing and click **Open Official Application** (or **Add to Calendar (.ics)** / **Save Deadline**).
7. **Auto-Expiry**: In **Editor Desk** -> **Auto-Expiry Demo Control**, select that listing and click **Simulate Expiry Now**. Return to **Browse** and show the listing has vanished from active discovery (and appears in **Saved** notifications if saved).

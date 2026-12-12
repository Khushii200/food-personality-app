# Which Mess Personality Are You? 🍛

A playful, mascot-led quiz for **FLAME University** students. It's a small behavioural nudge that gets people
thinking about their portions *before* they reach the mess counter. Students scan a QR code on posters
**outside** the mess, answer 8 quick questions and meet one of five mascots. Each mascot comes with one
easy next-meal challenge. Anonymous quiz answers and a short reflection survey go to an Excel workbook for
analysis.

| | |
|---|---|
| **Stack** | React 19 + TypeScript + Vite · one serverless function (`api/submit.ts`) · no database |
| **Mascots** | Original SVG characters drawn in code (`src/mascots`), 5 characters × 5 poses |
| **Data** | `/api/submit` → Power Automate → Excel tables on OneDrive (setup: [docs/EXCEL_SETUP.md](docs/EXCEL_SETUP.md)) |
| **Hosting** | Vercel (static site + function). Free Hobby plan is enough |

---

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173
```

In development, submissions go to **mock mode**: they're appended to `dev-data/test-submissions.jsonl`
and a black **"Test mode: not real research data"** badge appears. Nothing goes to Excel.

| Command | What it does |
|---|---|
| `npm run dev` | Local site + local `/api/submit` (mock mode by default) |
| `npm test` | Scoring tests (all 65,536 answer combinations) + API validation/duplicate/failure tests |
| `npm run build` | Type-check + production build into `dist/` |
| `npm run workbook` | Regenerates the Excel workbooks in `excel/` from the question file |

Useful pages: `/` the quiz · `/qr` the poster QR generator · `/mascots` the mascot reference sheet.

---

## The experience

`Landing → Intro → 8 questions → "Calculating…" → Result reveal → Feedback → Thank you`

| Personality | Colour | Mascot | Next-meal challenge |
|---|---|---|---|
| The Optimist | Sunny yellow | Round ball with a flame tuft, arms flung wide, plate heaped sky-high | Start with what you're confident you can finish. Seconds exist! |
| The Food Collector | Coral | Wide pleated dumpling presenting a loaded thali, snacks orbiting | Pick the dishes you're most excited about, taste the rest |
| The Copycat | Sky blue | Droplet with a curl, side-eyeing a mirrored mini-twin holding the same plate | Pause and check what *you* feel like eating |
| The Overestimator | Lavender | Tall marshmallow in a knit beanie, hugging a rice mountain with a summit flag | Comfortable first serving, more later if needed |
| The Experimentalist | Fresh green | Lopsided sprout-blob leaning in to inspect a tasting spoon | Tasting portion first, then commit |

Poses per mascot: `main` (result reveal), `happy`, `curious`, `thinking`, `celebrate` (thank-you screen).

> **Mascot style reference:** `assets/mascot-style-reference.png` was **not in the project folder** when this
> was built, so the mascots follow the written brief (soft blob bodies, cream faces, tiny eyes, rosy cheeks,
> short limbs). If you add the image, the shared parts in `src/mascots/parts.tsx` (eyes, cheeks, limbs, outline
> weight) are the place to tune the family style. Every character updates at once.

---

## Project structure

```
api/
  submit.ts               ★ secure endpoint: validate → recalculate → scrub PII → dedupe → Power Automate
  submit.test.ts            tests: validation, duplicates, failure handling, test/live separation
src/
  quiz/
    personalities.ts      ★ all result copy: names, taglines, descriptions, challenges, colours
    questions.ts          ★ questions, answers AND the scoring configuration (points per answer)
    scoring.ts            ★ scoring engine + tie-breaking (pure functions, also used by the server)
    scoring.test.ts         checks every personality is reachable, tie-breaks, fairness
    feedback.ts             post-quiz survey questions/options
    useQuizEngine.ts        app state machine (screens, answers, back/next, retake)
  mascots/
    parts.tsx               shared "family DNA": eyes, mouths, cheeks, arms, feet, sparkles
    characters.tsx          the five characters: body silhouettes, props, pose definitions
    Mascot.tsx              renders any character in any pose (+ animations in mascot.css)
  components/               LandingPage, QuizIntro, QuizQuestion, ProgressBar, AnswerOption,
                            Calculating, ResultReveal, PersonalityCard, FeedbackForm,
                            ThankYouScreen, QRCodeGenerator, MascotGallery, FoodConfetti
  data/
    submission.ts         ★ browser side of the Excel integration (retries, offline queue)
    shareCard.ts            builds the shareable result image (canvas, no server)
  styles/global.css         design tokens: colours, type, buttons, cards
scripts/build-workbook.ts   generates the Excel workbooks + dashboard formulas
excel/                      LIVE + TEST workbooks (empty) and a SAMPLE-DEMO with simulated rows
docs/EXCEL_SETUP.md       ★ step-by-step Power Automate + OneDrive setup (needs your account)
```

---

## Scoring, in plain words

- Every answer adds points to one or more personalities (`points` in `questions.ts`).
  **2** = strong signal, **1** = weaker secondary signal.
- After 8 questions, the highest total wins. The result always comes from all eight answers.
- **Ties** are broken consistently: (1) the personality that was the *main* pick in more questions,
  then (2) the one the student leaned toward most recently (walking back from Q8).
  A final fixed-order fallback exists but can't be reached with the current questions (a test proves it).
- **Fairness check:** across all 65,536 possible answer combinations each personality wins 18–21% of the time,
  so no type is favoured by the question design. `npm test` prints this table.
- The server re-runs the same engine, so what's stored in Excel can't be edited from the browser.

To retune: edit the numbers in `questions.ts`, run `npm test` (it reports the new balance), then
`npm run workbook` if you changed any wording (the dashboard lists every answer).

---

## Data collection & research design

**What's stored per student** (anonymous random Response ID; nothing identifying):

| Sheet | Rows | Columns |
|---|---|---|
| Quiz Responses | 1 per completed quiz | Response ID, date, time (IST), completed, personality, 5 scores, feedback submitted, duration |
| Individual Answers | 8 per quiz | Response ID, question number, question text, selected answer, score mapping |
| Behavioural Feedback | 1 per feedback form | Response ID, reflection, intention, plan, date, *(+ personality, for cross-tabs)* |
| Dashboard | — | participants, completions, most common personality, per-personality counts, % reflected, % intending to change, plan themes, per-question answer distribution |

**Two submissions per student**, same Response ID: the quiz is recorded when the result appears
(so it counts even if they skip feedback); the feedback submission repeats the answers so the record
is complete even if the first call was lost.

**Reliability rules (all enforced in code):**
- Secrets live only in server environment variables. The browser never sees the flow URL.
- The thank-you screen appears **only after** the server confirms Power Automate stored the data.
- Network failures → automatic retry; failed quiz records wait in a small on-phone queue and are re-sent on
  the next visit or when the phone is back online. This queue is a delivery mechanism, **not** storage.
- Duplicates are ignored by the server (per instance) and by the flow (checks the workbook for the Response ID).
- If the server isn't configured, it says so (HTTP 503) instead of pretending.
- `DATA_MODE=test` writes to a **separate TEST workbook** and every page shows a test badge;
  mock mode is impossible on a deployed server.

**Privacy:** no names, emails, phone numbers or student IDs; no analytics, cookies or third-party requests
(fonts are self-hosted). A short notice sits above the feedback form. Emails, phone numbers and links typed
into the free-text box are replaced with `[removed]` before storage.

**Interpreting results honestly:** *Reflection* (Q1) measures awareness; *Intention* (Q2) measures intention.
Neither shows that waste actually dropped. For behaviour change, run a follow-up after students have eaten
another meal (e.g. a second QR poster asking "Did you try your challenge?").

---

## Deploying

### Current setup: GitHub Pages

**Live site:** https://khushii200.github.io/food-personality-app/ · **QR tool:** https://khushii200.github.io/food-personality-app/qr

**A4 poster:** print-ready PDF at [`poster/Mess-Personality-Poster-A4.pdf`](poster/Mess-Personality-Poster-A4.pdf), or open https://khushii200.github.io/food-personality-app/poster and print (A4, margins None, background graphics on).

- Every push to `main` runs `.github/workflows/deploy-pages.yml`: tests → build → deploy to Pages.
- One-time setting: repo **Settings → Pages → Source: GitHub Actions**.
- GitHub Pages hosts static files only, so `api/submit.ts` does not run there. Responses go straight
  from the browser to a free **Google Sheet** through `google-apps-script/Code.gs`.
  Setup: **[docs/GOOGLE_SHEETS_SETUP.md](docs/GOOGLE_SHEETS_SETUP.md)**. Until the repository variable
  `SUBMIT_URL` is set, submissions honestly show "Response collection isn't switched on yet".

### Option: Vercel (needed for the secure /api/submit → Excel route)

1. Push this folder to a GitHub repository (the `.gitignore` already excludes `.env` and dev data).
2. On **vercel.com** → *Add New Project* → import the repo. The framework (Vite) and `vercel.json` are detected
   automatically. Build command `npm run build`, output `dist`.
3. Add the environment variables from the table in [docs/EXCEL_SETUP.md §3](docs/EXCEL_SETUP.md).
   At minimum for production: `DATA_MODE=live`, `POWER_AUTOMATE_URL`, `FLOW_SHARED_SECRET`,
   `ALLOWED_ORIGIN`, `VITE_PUBLIC_URL`.
4. Deploy, then open `https://<your-domain>/` on your phone and run the checks in EXCEL_SETUP §4.
5. *(Optional)* add a custom domain in Vercel → Domains, then update `ALLOWED_ORIGIN` / `VITE_PUBLIC_URL` and redeploy.

Other hosts: the frontend is a static `dist/` folder that works anywhere. The API is a standard Node
`(req, res)` handler, so on Netlify/Render you'd wrap `api/submit.ts` in that platform's function format.

## QR code for posters

1. Deploy first. The QR must point at the **final public URL**.
2. Open `https://<your-domain>/qr` (pre-filled from `VITE_PUBLIC_URL`).
3. It refuses `localhost`, private IPs, tunnels (ngrok etc.) and Vercel `-git-` preview URLs.
4. Download the **3000 px PNG** (≈25 cm at 300 dpi) or the **SVG** (infinitely sharp) for print.
5. Scan the printed proof with a couple of phones. Keep the white border. Posters go **outside** the mess only.

---

## Testing checklist (what was verified)

- ✅ `npm test`: 24 tests, including all five personalities reachable, tie-breaking, 65,536-combination
  fairness, API validation, duplicate handling, failed-flow handling, no secret leakage, test/live separation.
- ✅ Full flow clicked through in a browser at 375 px: landing → intro → 8 questions (Next disabled until an
  answer is picked, Back keeps answers, progress bar updates) → calculating → result → feedback validation →
  submit → thank-you only after the server accepted → record written with the same Response ID and the
  email scrubbed.
- ✅ Responsive layouts checked at 320 px, 375 px, tablet and desktop widths.
- ✅ Dashboard formulas evaluated against 80 simulated rows with a formula engine: every number matched.
- ⏳ **Needs you:** the real Power Automate flow (licence + your account). Follow EXCEL_SETUP §4 to prove it.

## Accessibility

Real radio inputs (keyboard arrows + screen readers), visible focus rings, selected answers shown with a
tick + border + lift (not colour alone), focus moves to each new question heading, `aria-live` status
messages, 44–56 px tap targets, text contrast ≥ 4.5:1 on buttons, and every animation switches off under
*prefers-reduced-motion*.

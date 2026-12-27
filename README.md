<a href="https://briefready-mocha-tau.vercel.app/#cafe-film" aria-label="Watch A Table for Two"><picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/table/hdr.webp">
  <img width="100%" src="docs/table/hdr.gif" alt="BriefReady · From chat to clarity.">
</picture></a>

<div align="center">

**[▶ Watch A Table for Two · 90 seconds](https://briefready-mocha-tau.vercel.app/#cafe-film)　 · 　[Try BriefReady](https://briefready-mocha-tau.vercel.app)**

[Film file](frontend/public/cafe-story.mp4) · [English captions](frontend/public/cafe-story.vtt) · [Architecture](#architecture) · [Tests](#tests) · [Local setup](#run-it-locally)

</div>

**How much would you charge for a booking button?** Before he can answer, Kabir needs to know what happens after someone clicks it.

BriefReady helps freelancers and small teams turn a message into an editable project brief. Confirmed and unclear points show the original wording. Missing decisions become questions for the client.

## 01　A table for two

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/table/opening.webp">
  <img width="100%" src="docs/table/opening.gif" alt="Café owner Meera asks Kabir for a five-page website with table booking and no online payments. He imagines a request form and a live calendar.">
</picture>

A form takes a name and a phone number. A live calendar needs available time slots and a way to stop double bookings. Meera has asked for **“a way to book tables”**. Both ideas fit.

## 02　What did Meera actually say?

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/table/flow.webp">
  <img width="100%" src="docs/table/flow.gif" alt="The real desktop and mobile walkthrough moves from the message through privacy preview, evidence, Aura, the brief and a changed request.">
</picture>

Kabir pastes the message and checks the privacy preview. He selects **Booking method**. The original sentence lights up beside the decision.

**Five pages** are confirmed. **Online payments** are excluded. **How to book** is still open.

<details>
<summary>Open the desktop and mobile screenshots</summary>

[Desktop workspace](docs/aurora/home-desktop.webp) · [Evidence](docs/aurora/2-review-desktop.webp) · [Aura](docs/aurora/aura-desktop.webp) · [Change review](docs/aurora/4-reply-desktop.webp)

<p align="center">
<img src="docs/table/message.webp" width="31%" alt="Mobile request input">
<img src="docs/table/review.webp" width="31%" alt="Mobile review and readiness check">
<img src="docs/table/brief.webp" width="31%" alt="Mobile brief with PDF and Word exports">
</p>

[Mobile privacy preview](docs/table/preview.webp) · [Ask Aura on mobile](docs/aurora/aura-mobile.webp) · [Mobile change review](docs/table/reply.webp)

</details>

## 03　One question saves a calendar

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/table/ask.webp">
  <img width="100%" src="docs/table/ask.gif" alt="Kabir asks Aura for a draft. Meera says a form is enough and staff will call to confirm.">
</picture>

> **Kabir**　Should guests book instantly, or will your team call them back?
>
> **Meera**　Just a form, please. We'll call to confirm.

Kabir edits Aura's draft and sends it himself. One answer takes the live calendar off his estimate.

## 04　“Just one more change…”

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/table/twist.webp">
  <img width="100%" src="docs/table/twist.gif" alt="Meera asks for three pages and Stripe. BriefReady separates the page-count conflict from extra payment work.">
</picture>

“Ab teen pages karo. Stripe bhi add kar do.”

*Make it three pages now. Add Stripe too.*

**Five pages → three** changes a decision. **No payments → Stripe** brings extra work. Kabir compares both messages, checks the cost and asks before adding anything.

Meera chooses three pages. Payments can wait.

## 05　Finally, a confirmed booking

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/table/final.webp">
  <img width="100%" src="docs/table/final.gif" alt="Meera and Kabir share coffee. A table for two is confirmed.">
</picture>

Kabir saves a version and sends the updated brief for review. The café gets its booking form. The calendar stays off the list. And the two of them finally get a coffee.

---

### Try it in the workspace

For a software project, try the **Software** sample and check the stock dashboard, CSV export and excluded email alerts. For the café story, follow these steps.

1. Choose **Guided example**, check the masked text and select **Analyse Request**. Open **Booking method** to inspect the quote.
2. Select **Ask Aura → Find gaps → Draft questions**. Try “Client se kya poochu?” Edit the text before copying it.
3. To reproduce the change scene, start a fresh **हिन्दी** example. Analyse it and open **Add client reply → Try a conflicting reply with extra work → Check changes**. Review each proposal before applying it.
4. Open **Your brief**, save a version and download a PDF or Word file. A seven-day review link lets anyone with the link read that copy and respond once.

The characters and dialogue are fictional. The app captures use two built-in examples from the local build. The hosted site may differ. [Read the story without animation](docs/table/quiet.md) or [open the original illustrated version](docs/story/briefready.gif).

<details>
<summary>What stays local, what gets sent, and how Aura works</summary>

- The browser masks common emails, phone numbers and links. Remove names and confidential details yourself. The approved preview goes to FastAPI. English, Hindi and Hinglish rules cover common phrases. Check the original quotes and unassessed text.
- Projects and versions stay in this browser. A review link uploads the shared copy to the API. Revoke access when you are done.
- Local guidance works without a model key. In AI mode, Aura sends a masked question and current step for action selection. Project analysis separately sends the approved preview to the provider. Aura cannot send messages or approve work.
- The 3.5-second intro plays on each regular homepage load. Tap or press a key to skip it. Direct film links, client reviews, paused motion and reduced motion bypass it. Sound starts muted. Use the speaker to enable a quiet chime.

[Storage, setup and limitations](STUDIO.md) · [Round 3 examples](ROUND3.md)

</details>

## Architecture

The browser prepares a privacy preview. FastAPI checks the request against the client's words. The freelancer decides what enters the brief.

```mermaid
flowchart TD
  A["Next.js · privacy preview"] -->|Reviewed message| B["FastAPI · analysis"]
  B --> C["Language and scope rules"]
  B -. Optional .-> D["OpenAI-compatible provider"]
  C --> E["Evidence checks and decision engine"]
  D --> E
  E --> F["Review, questions and editable brief"]
  F -->|Save or export| G["Browser storage · PDF · Word"]
  F -->|Share one copy| H["Review API · SQLite"]
  H -->|Client feedback| I["Compare with earlier decisions"]
  F -->|Pasted reply| I
  I -->|User chooses changes| F
```

| What to test | Design choice | Implementation |
| --- | --- | --- |
| The client changes five pages to three | Show both statements and wait for a decision. | [Reply comparison](backend/reply_diff.py) · [Resolution](frontend/src/lib/changeReview.ts) |
| The client adds online payments | Flag extra work and affected decisions. The freelancer enters cost and timing. | [Change review](frontend/src/components/ChangeReview.tsx) |
| The client switches languages | Match common English, Hindi and Hinglish phrases and keep the original quotes visible. | [Language rules](backend/language_rules.py) |
| The AI service is unavailable | Fall back to rules. A matching quote still needs human interpretation. | [Evidence checks](backend/verification_gate.py) · [Aura](backend/scope_agent.py) |

**Storage.** A project stays in the browser where it was saved. Shared copies go into the review database only when a user creates a link. The API host needs persistent storage to keep links working across restarts. [Deployment notes](STUDIO.md#data-and-deployment)

<details>
<summary><strong>Round 1 commitments and the code behind them</strong></summary>


| Commitment | What it does | Code |
| --- | --- | --- |
| **Verified citations (No-Assumption Gate)** | Every quote must appear verbatim in the message. Conditional wording ("maybe", "later") can never be Confirmed. Explicit rejections ("no online payments") become Confirmed exclusions. AI suggestions with invented quotes are dropped. | [`backend/verification_gate.py`](backend/verification_gate.py) |
| **Client reply loop** | Paste a reply and get a Before / After table (Changed, Resolved, Still open). Earlier values and quotes are kept in each decision's history. A reply that reopens a settled decision is shown as Changed, never resolved silently. | [`backend/reply_diff.py`](backend/reply_diff.py), [`ReplyStep.tsx`](frontend/src/components/ReplyStep.tsx) |
| **Works without AI** | Rules-Only Mode covers a fixed checklist. Sentences no decision covers are listed as **Not assessed**, so nothing is silently ignored. If the AI provider fails, analysis falls back to rules and says so. | [`backend/rule_engine.py`](backend/rule_engine.py), [`decision_engine.py`](backend/decision_engine.py) |

Supporting features from the plan: Readiness Check, Decision Dependency Map, question ranking (critical blockers first, then topic impact × openness), browser-side masking with a preview, and manual overrides that are labelled as user notes.

---

</details>

<details>
<summary>Repository layout</summary>


```text
briefready/
├── backend/                      Python, FastAPI, Pydantic v2, dateparser
│   ├── main.py                   API routes, CORS, body-size limit, per-IP rate limit
│   ├── schemas.py                Strict Pydantic models (the API contract)
│   ├── rule_engine.py            Deterministic extraction rules
│   ├── verification_gate.py      No-Assumption Gate
│   ├── decision_engine.py        Merge, readiness, dependency map, questions, brief, not-assessed
│   ├── reviews.py                Seven-day SQLite review links
│   ├── scope_agent.py            Question ranking and Aura tool selection
│   ├── reply_diff.py             Client reply reconciliation
│   ├── llm_client.py             Optional OpenAI-compatible client (Hybrid Mode)
│   ├── eval/                     Labelled evaluation set + metrics script
│   └── tests/                    pytest suite
├── frontend/                     Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
│   ├── src/app/page.tsx          4-step workflow (optional local recovery)
│   ├── src/components/           Mask, Review, Brief, Reply steps and shared UI
│   ├── src/lib/                  API client, masking, brief formatting, types (+ Vitest tests)
│   └── e2e/                      Playwright end-to-end tests (desktop + mobile)
├── render.yaml                   Render Blueprint for the API
└── .github/workflows/ci.yml      Tests, evaluation, build and E2E on every push
```

---

</details>

## Run it locally

Use Python 3.12 and Node.js 22. Open two terminals in the project root. The default configuration runs without an AI key.

**Terminal 1 · Windows PowerShell**

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

<details>
<summary>macOS and Linux backend commands</summary>

```bash
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python -m uvicorn main:app --reload --port 8000
```

</details>

**Terminal 2 · Frontend**

```sh
cd frontend
npm ci
npm run dev
```

Open [BriefReady](http://localhost:3000) and choose **Guided example**. If analysis fails, check [API health](http://localhost:8000/health) and [API docs](http://localhost:8000/docs).

## Tests

Local release checks used synthetic requests and a mock provider for AI tests. See [verification steps](STUDIO.md#verification) for browser setup.

| Check | Command in the relevant folder | Result |
| --- | --- | --- |
| Backend | `python -m pytest -q` in the backend environment | 107 passed |
| Frontend | `npm test` | 30 passed |
| TypeScript and production build | `npm run typecheck` then `npm run build` | Passed |
| Desktop and mobile Chromium | `npm run test:e2e` with both services running | 33 passed, one desktop keyboard check skipped on mobile |

## Evaluation

The Round 1 plan set target metrics. [`backend/eval/run_eval.py`](backend/eval/run_eval.py) computes them by running labelled cases through the real API.

```bash
cd backend
python -m eval.run_eval            # rules-only
python -m eval.run_eval --compare  # rules-only vs hybrid (needs LLM_API_KEY)
python -m eval.run_eval --verbose  # list every mismatch
```

Current result on the **development set** (12 synthetic requests, 117 labelled decisions, 3 reply cases, rules-only):

| Metric | Result | Round 1 target |
| --- | --- | --- |
| Exact evidence quote validity | 100% | 100% |
| False Confirmation Rate | 0% (0 of 35) | below 5% |
| Missing-decision recall | 100% | above 85% |
| Macro F1 (Confirmed / Unclear / Missing) | 1.00 | at least 0.85 |
| Reply reconciliation accuracy | 100% | above 90% |
| Median analysis time | 0.01 s | below 10 s |

**Please read these numbers with care.** The cases are synthetic, written by the team, labelled by one person, and they are the *development* split: some rules were improved while these cases were being written. They show that the pipeline and the metrics work. They are **not** evidence of real-world accuracy. The team reports that independent user testing is complete. Feedback analysis is pending. User feedback is separate from these automated checks.

---

## Round 3 follow-up

Try **Photos hum denge** in a website request. In Review, search for **hum denge** to check the original words. A firm promise settles who supplies the photos. A conditional promise like **Agar time mila, photos hum denge** stays open. If the next reply asks **Photos aap source karo**, review the extra work before accepting it.

[Round 3 demo, test evidence, contributions and roadmap](ROUND3.md)

## Developer reference

<details>
<summary><strong>Environment variables, API routes and deployment</strong></summary>

## Environment variables

### Backend (`backend/.env.example`)

| Variable | Default | Description |
| --- | --- | --- |
| `LLM_API_KEY` | empty | Server-side key for Hybrid Mode. Empty means Rules-Only. |
| `LLM_BASE_URL` | `https://api.openai.com/v1` | Any OpenAI-compatible endpoint (OpenAI, Groq, OpenRouter, etc.). |
| `LLM_MODEL` | `gpt-4o-mini` | Model used to suggest candidate decisions. |
| `LLM_TIMEOUT_SECONDS` | `20` | After this, analysis falls back to Rules-Only. |
| `ALLOWED_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated CORS origins. |
| `MAX_PAYLOAD_CHARS` | `10000` | Maximum characters per message. |
| `MAX_BODY_BYTES` | `200000` | Raw request body cap, checked before JSON parsing. |
| `REVIEWS_DB` | `reviews.sqlite3` | Writable SQLite file on a persistent disk for review links. |
| `RATE_LIMIT_PER_MINUTE` | `30` | In-memory per-IP limit for `/api/*`. |

### Frontend (`frontend/.env.example`)

| Variable | Default | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Backend base URL, no trailing slash. |

---

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | `{ status, ai_configured, max_payload_chars, version }` |
| `POST` | `/api/guide` | Suggest a supported Aura action from a masked question and step |
| `POST` | `/api/reviews/{create,read,answer,revoke}` | Share a snapshot, collect one response or revoke access |
| `POST` | `/api/plan` | Goal, mode and up to seven topic descriptors → up to three indices and ranking source |
| `POST` | `/api/analyse` | `{ text, mode, project_type }` → verified decisions, readiness, dependency map, up to 7 questions, brief, `not_assessed` sentences |
| `POST` | `/api/reconcile` | `{ previous_decisions, original_text, reply_text, mode, project_type }` → updated decisions, `changes` (Changed / Resolved / Still open), recomputed outputs |
| `POST` | `/api/recompute` | `{ decisions, original_text, project_type }` → readiness, dependency map, questions and brief after a manual override (no AI call) |

Full schemas: `/docs` on a running backend.

---

## Deploy (Render + Vercel)

**Review links need persistent storage.** Configure REVIEWS_DB on a persistent disk. The free blueprint can lose shared reviews after a restart. See [deployment details](STUDIO.md).

**Backend on Render.** In Render choose **New → Blueprint** and select this repository; [`render.yaml`](render.yaml) configures everything. Then set `ALLOWED_ORIGINS` to your Vercel URL, and optionally `LLM_API_KEY`. If you'd rather create the Web Service by hand, use root directory `backend`, build command `pip install -r requirements.txt` and start command `uvicorn main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips="*"`. The proxy flags let the rate limiter see real client IPs.

**Frontend on Vercel.** Import the repository with root directory `frontend` (Next.js preset) and set `NEXT_PUBLIC_API_URL` to the Render URL. Fonts are bundled locally, so the build does not need to reach Google Fonts.

Render's free plan sleeps when idle, and the first request can take about 50 seconds. The frontend waits up to 70 seconds and shows a clear message if the API is still waking. Open `/health` once before a live demo.

---

</details>

## Security and privacy

- Optional local saving and seven-day SQLite review copies. See [data handling and deployment](STUDIO.md) before sharing.
- Analysis sends the approved preview to the API and, in Hybrid mode, the AI provider. If nothing is detected this can be identical to the input. Recompute and reconciliation also send decisions, including user notes, to the API. Masking covers emails, phone numbers and URLs only: names, prices, addresses and business details can remain, and the UI says so.
- The API key stays on the server. Request bodies are size-limited before parsing, `/api/*` is rate-limited per IP, and CORS is restricted to configured origins.
- Client text is wrapped in `<UNTRUSTED_CLIENT_MESSAGE>` delimiters for the AI. The model can only return candidate decisions in a fixed schema; it cannot set flags or send anything, and every candidate passes the gate.
- These steps reduce risk; they do not remove it. Drafts need human review before they are sent.
- The frontend pins PostCSS for Next.js via an npm override. Run npm audit with the committed lockfile before deployment.

## Accessibility

The interface includes text status labels, a keyboard skip link, reduced motion support and a dismissible Aura dialog. Sound is optional. A full accessibility audit is still pending.

---

<details>
<summary><strong>Round 2 development notes and fixes</strong></summary>


Fixes from a full review of the Round 1 codebase:

**False confirmations and misclassifications (rule engine and gate)**
- A historical year ("our cafe opened in 2019") was confirmed as the launch date. Launch dates are now confirmed only for an explicit, future, unconditional date with a deadline cue. Past dates, dates without a year, month-only dates and relative timing ("next Friday") stay Unclear.
- "No figma yet" was confirmed as a design reference; "like [URL_1]" never matched because of a regex word-boundary bug.
- Any quote containing "no" could turn a deadline, budget or owner into a "Confirmed exclusion". Exclusions are now limited to scope features.
- "Our recipe book" was read as a booking request; "We need booking." was missed.
- "Please don't add a blog" was read as a blog request; "We'll provide all the text" did not confirm the text owner; "real-time room availability" was missed.
- A conditional exclusion showed the summary "Excluded: …" on an Unclear item.
- "can take" counted as conditional wording everywhere.

**Reply loop:** decision IDs could repeat across several reply rounds; a reply reopening a confirmed exclusion showed as "Still open" instead of "Changed".

**Overrides:** editing a decision did not re-rank the questions or update the dependency map. A user could confirm an item with no evidence, or upgrade an Unclear item using the client's original vague quote. User notes were shown in the brief as if they were client quotes.

**Privacy:** Indian-format phone numbers (`+91 98765 43210`, `9876543210`), including the one in the app's own masking sample, were not masked and would have been sent to the API.

**Robustness:** the 413 constant name breaks on some Starlette versions; there was no body-size check before parsing; malformed AI JSON could cause a 500; AI error messages included raw provider details; the rate limiter's memory grew without bound.

**Build and UI:** the production build failed without access to Google Fonts. The sticky "Original request" card covered the panel below it. The page scrolled itself down after analysis, hiding the Readiness Check. The mobile header covered a quarter of the screen. Small grey text failed contrast. Copying failed silently when the clipboard API was blocked.

**Added:** hosting & domain and revision-rounds decisions, the Not assessed list, `/api/recompute`, the evaluation script and dataset, regression tests, mocked Hybrid Mode tests, Vitest and Playwright suites, CI, and the Render Blueprint.

---

</details>

## AI assistance disclosure

Amal Bajpayee recorded the English narration. The animated short uses original programmatic characters, local app captures and an instrumental score generated with OpenAI Sound. Codex assisted with the animation, script and README. The night landscape was generated with AI and the confirmation chime was created with OpenAI Sound. The original project disclosed AI debugging assistance. OpenAI Codex assisted with the project, including frontend implementation, agent logic, state handling, tests, documentation and the animated illustrations. The optional Hybrid Mode calls an external model chosen by whoever deploys it; no model is trained or fine-tuned. The team is responsible for reviewing every change and for the final submission.

Main open-source dependencies: FastAPI, Pydantic, Uvicorn, dateparser, httpx, Next.js, React, Tailwind CSS, lucide-react, pdfmake, docx and Fontsource (Instrument Serif, Inter, Plus Jakarta Sans and JetBrains Mono, all under the SIL Open Font License). Check each project's licence before redistribution.

The café illustrations use lettering from Space Grotesk, DM Sans and Fraunces. A [still edition](docs/table/quiet.md) is available for readers who prefer less motion.

# BriefReady 2.0 · Aurora

**A café owner asks for “a way to book tables”. Would you quote for a form or a live reservation system?**

BriefReady helps freelancers and small teams turn a client message into an editable project brief. Check the exact words, ask about the gaps and agree on extra work before adding it to the estimate.

[Run locally](#run-it-locally) · [Windows setup](STUDIO.md#run-locally-on-windows) · [Hosted site](https://briefready-mocha-tau.vercel.app) · [Tests](#tests) · [Deployment](#deploy-render--vercel)

![A guided café project moves from message and privacy preview to evidence, Aura and the editable brief](docs/aurora/tour.gif)

[Still image](docs/aurora/home-desktop.webp) · [Mobile view](docs/aurora/aura-mobile.webp) · [Original illustrated story](docs/story/briefready.gif)

The walkthrough uses fictional data on the local build. The hosted site may run an earlier version until both services are updated.

## One café, two possible quotes

> We need a modern five-page website for our cafe with a menu and a way to book tables. No online payments.

**1 · Start with the message.** Choose **Guided example** or paste a request in English, Hindi or Hinglish. Check the privacy preview. Common emails, phone numbers and links are masked in the browser. Remove names and confidential details yourself before choosing **Analyse Request**.

**2 · Check the evidence.** Open **Booking method** to see the words behind the decision. Five pages are confirmed. Online payments are excluded. The booking method still needs an answer.

![Review with booking evidence highlighted next to the decisions](docs/aurora/2-review-desktop.webp)

**3 · Ask one useful question.** Open **Ask Aura** in the bottom right. Choose **Find gaps**, then **Draft questions**, or type “Client se kya poochu?” Edit the draft before copying it.

> Should the form send a request to your staff, or should customers see available slots and book instantly?

![Aura drafting a follow-up for the café](docs/aurora/aura-desktop.webp)

**4 · Save the agreement.** Open **Your brief**, check the deliverables and edit the questions. Save a project on this device and keep a version before sharing. Download PDF or Word, or create a seven-day review link. Anyone with that link can read the shared copy and respond once. You decide which changes to apply.

## What if the client changes the plan?

Start a new example with **हिन्दी**, analyse the preview and open **Add client reply**. Choose **Try a conflicting reply with extra work** and **Check changes**.

![Hindi and Hinglish quotes compared side by side for payments and page count](docs/aurora/4-reply-desktop.webp)

| Change | What to check |
| --- | --- |
| Five pages become “Ab teen pages karo” | Compare both quotes. Keep the earlier count or use the revised one after confirmation. |
| The client now wants Stripe | Check the payment exclusion and agree on cost and delivery impact before accepting extra work. |
| A dashboard appears in the reply | Ask the client for approval. Pending work stays out of confirmed deliverables. |

The brief uses English labels and keeps the original evidence. Rules cover common phrases. Verify unusual wording and any text marked **Not assessed**.

## Aura, motion and sound

- **Guide** · Get the next step, summarise scope, check conflicts or prepare a follow-up. Saving and PDF export require a click. Aura cannot send messages or approve work.
- **Optional AI** · Local commands work without a key. In AI mode the guide sends a masked question and current step for action selection. Project analysis separately sends the approved preview to the configured provider.
- **Aurora** · Skip the intro, pause the lights or use reduced motion. The speaker enables a soft confirmation sound. It starts muted and remembers your choice in this browser.

[Full walkthrough, privacy limits and storage setup](STUDIO.md) · [Round 3 examples](ROUND3.md)

## How it works

```mermaid
flowchart TD
    A["Preview in the browser"] --> B["FastAPI analysis"]
    B --> C["Rules"]
    B -->|Opt in| D["AI proposals"]
    C --> E["Check evidence"]
    D --> E
    E --> F["Review decisions and edit brief"]
    F --> G["Prioritise open questions"]
    G --> H["Review and copy manually"]
    H -->|Paste a reply| I["Compare decisions and keep history"]
    I --> F
```

- [Verification](backend/verification_gate.py) checks quotes against the message. A matching quote still needs human interpretation.
- [Scope agent](backend/scope_agent.py) ranks existing topics. In AI mode the ranking request contains topic categories, critical flags and the goal. The separate extraction step can send approved text to the provider. Invalid rankings fall back to rules.
- [Reply comparison](backend/reply_diff.py) records earlier decisions. The [browser merge](frontend/src/lib/merge.ts) retains local edits where the underlying evidence and generated wording are unchanged.
- [Review notes](REVIEW.md) cover the demo, limitations, testing plan and rollout. Use **Save project** for local recovery.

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
| Backend | `python -m pytest -q` in the backend environment | 83 passed |
| Frontend | `npm test` | 29 passed |
| TypeScript and production build | `npm run typecheck` then `npm run build` | Passed |
| Desktop and mobile Chromium | `npm run test:e2e` with both services running | 25 passed, one desktop keyboard check skipped on mobile |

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

**Please read these numbers with care.** The cases are synthetic, written by the team, labelled by one person, and they are the *development* split: some rules were improved while these cases were being written. They show that the pipeline and the metrics work. They are **not** evidence of real-world accuracy. Independent evaluation and a first-time user study are still needed.

---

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

The night landscape was generated with AI and the confirmation chime was created with OpenAI Sound. The original project disclosed AI debugging assistance. OpenAI Codex assisted with the project, including frontend implementation, agent logic, state handling, tests, documentation and the animated illustrations. The optional Hybrid Mode calls an external model chosen by whoever deploys it; no model is trained or fine-tuned. The team is responsible for reviewing every change and for the final submission.

Main open-source dependencies: FastAPI, Pydantic, Uvicorn, dateparser, httpx, Next.js, React, Tailwind CSS, lucide-react, pdfmake, docx and Fontsource (Instrument Serif, Inter, Plus Jakarta Sans and JetBrains Mono, all under the SIL Open Font License). Check each project's licence before redistribution.

The café illustrations use lettering from Space Grotesk, DM Sans and Fraunces. The main story stays readable with reduced motion enabled.

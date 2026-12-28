# BriefReady 2.0 · From first message to client review

## Aurora interface

Start with the client message. Select Website or Software, type or paste the request, then choose Check privacy. You can also choose the play icon for a guided example. Paste reads the clipboard only when pressed. If clipboard access is denied, paste directly in the field.

Use the priority shortcut in Review to see open decisions that can change a quote. Search by decision name, summary or words from the client. Changing filters clears the search. Use Needs answers in Review to focus on unclear or missing details. Settled includes confirmed exclusions. Use All to return to the complete list. The pause button stops the moving lights and saves your preference in this browser. System reduced motion is respected. The 3.5-second introduction plays on the first regular visit when browser storage is available. Tap anywhere or press a key to skip. Pausing motion or enabling reduced motion bypasses it. Client review links and direct film links open without waiting.

The night landscape is original AI-generated artwork, bundled as a local WebP. Light particles are rendered in a decorative canvas. Instrument Serif is bundled via Fontsource under the SIL Open Font License. No new service or API key is needed for the interface.

## Run locally on Windows

Extract the ZIP and open two PowerShell windows in the folder containing backend and frontend. Python 3.12 and Node.js 22 or 24 are recommended.

**Backend**

~~~powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
~~~

**Frontend**

~~~powershell
cd frontend
npm ci
npm run dev
~~~

Open http://localhost:3000. The default backend listens on http://localhost:8000. The application works without an AI key.

## Try a software project

Choose **Software** under the message box to see a stock tracking example. Check how the dashboard, login and CSV export appear alongside the excluded email alerts. A vague launch date still needs an answer. If you already typed a request, edited its privacy preview or entered a reply, you can cancel before a sample replaces it.

## Give a two-minute demo

1. Choose **Guided example** for a walkthrough or **हिन्दी** to try the five-page café. Check the privacy preview and click **Analyse Request**.
2. Under **Review**, select a row to check the quote. Confirm uncertain details only with evidence. Expand **Why these answers matter** to see how the choices affect the work.
3. Choose **Open Editable Brief**. Rename the project and click **Save project**. This enables local autosave. Use **Save version** to keep a milestone. Reload, open **Projects** and resume or restore a version.
4. Open **Add client reply**. Paste “Add two more pages and a dashboard.” Choose **Check changes**. Keep seven pages only if the client approved the extra work. Choose **Ask client** for the dashboard. Apply both decisions.
5. In **Your brief**, open **Change report, costs & client approval**. Enter an additional cost and delivery impact. Check the copy carefully. Download the PDF, Word file or a separate PDF showing the proposed and applied changes.
6. To test sharing with fictional details, tick the confirmation and create a review link. Open the full link in a separate browser profile. Request changes and add a note. In the original browser click **Check response** and **Review client message**. The reply goes through the same review process. A response never silently changes a draft.
7. Editing the brief labels the previous shared version **Earlier copy**. Revoke it to remove server access. A localhost link works only where your local frontend and API can be reached.

## Data and deployment

- This is a single-user workspace. Requests go to FastAPI after the privacy preview. The mask covers common phone numbers, emails and URLs. Remove names and business secrets yourself. Optional AI mode sends the masked message to an OpenAI-compatible provider. Configure LLM_API_KEY, LLM_BASE_URL and LLM_MODEL on the server only. The mode selector appears when the backend reports a configured key. Provider failures fall back to rules. AI-only suggestions require manual confirmation.
- The rules use a limited vocabulary. Recheck mixed clauses, prices, dates, uncommon spellings, implied requirements and very long sentences. Where a price has no currency, confirm it separately. The language indicator is a hint. A matched quote does not prove the interpretation. The example evaluation is synthetic.
- Saving stores the approved source preview, reviewed replies, terms, manual edits and up to 12 manual versions per project in localStorage. Unsaved drafts and unsubmitted changes can disappear on refresh. The original masking lookup is excluded. The browser profile is the trust boundary. Storage is not encrypted by the app. Export before clearing site data or switching devices. Use one editing tab at a time.
- PDF and Word exports run in the browser using pdfmake, Noto Sans, Noto Sans Devanagari and docx. The client copy omits raw evidence and includes editable labels, outstanding questions, decisions and terms. Check each document for personal data.
- Creating a link explicitly uploads the preview to SQLite on the API host. Access uses separate random viewer and manager secrets. The viewer secret is in the URL fragment and sent to the API in a POST body. The server stores token hashes and readable content. Anyone with the link can read the copy and submit one response. This records feedback, not identity or a legal signature. Limit sharing to the intended recipient. Revoke before clearing browser data. Expired reviews are denied after 7 days and purged on subsequent review requests. Responses already saved locally remain until removed.
- Deploy both services. Set NEXT_PUBLIC_API_URL on the frontend before building and ALLOWED_ORIGINS on the backend to the exact frontend origin. Use HTTPS. Set REVIEWS_DB to a writable, persistent file on a single API host, for example /data/reviews.sqlite3. The included free Render blueprint has ephemeral storage. Without a persistent volume, a restart or redeploy can lose reviews before expiry. Set up backups, access controls and abuse monitoring before using confidential client data. Multi-instance deployments need a shared database and rate limiter.
- No billing, accounts, cross-device sync or collaborative editing. Project costs and delivery impact are user estimates. Client approval is a separate versioned response. It does not issue an invoice or authorise work automatically.

## Verification

Run backend tests with python -m pytest -q and python -m eval.run_eval --verbose from backend. In frontend, run npm run typecheck, npm test and npm run build. For browser tests start the backend with RATE_LIMIT_PER_MINUTE set to 500 locally, start the production frontend with npm start, then run npx playwright install chromium and npm run test:e2e. The tests use synthetic project details. Production should retain a suitable lower rate limit.

AI assistance was used to implement and test this release and write the guide. The original BriefReady application and its existing artwork were reused. New browser exports use open-source packages listed in the lockfile. Font attribution and licence are in frontend/public/type/LICENSE.txt. No real customer study or live AI-provider benchmark is claimed.

## Ask Aura and sound

Use the sparkle button in the bottom right. Try Start guided example, then open Aura and choose Analyse preview. In Review, choose Find gaps or ask “Client se kya poochu?” Edit the suggested follow-up before copying it. You can also check conflicts, save a version locally or export a PDF. Aura cannot send a message or approve a change for you.

The local guide recognises common commands and works without an AI key. When Use AI is selected, the guide can send the masked question and current step to /api/guide for tool selection. The model can suggest only a supported action. The project itself is not attached to this call. Remove names and confidential information from questions yourself. The separate project analysis still follows the selected analysis mode. Configure LLM_API_KEY, LLM_BASE_URL and LLM_MODEL on the backend for model access. Unsupported or unavailable model responses fall back to local guidance.

The speaker button enables a quiet confirmation chime. Sound starts off. The browser stores your preference locally. The short glass sound was generated with OpenAI Sound and is bundled with the frontend. AI assistance was also used for code, tests and documentation.

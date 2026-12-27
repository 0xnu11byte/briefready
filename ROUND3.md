> Round 3 release notes. See [BriefReady 2.0](STUDIO.md) for the current workflow, storage policy and deployment instructions.

# BriefReady · Review a change before agreeing to it

A café owner asks for five pages and rules out online payments. Later they ask for three pages, Stripe and an admin dashboard. What should the freelancer actually build?

## Try the example

1. Choose **हिन्दी उदाहरण** in the first step and click **Analyse Request**. Check the English decisions against the Hindi wording. The initial review is a starting point. Verify it with the client before treating it as agreed scope.
2. Open **Add client reply**, choose **Try a conflicting reply with extra work** and click **Check changes**.
3. Compare the current and proposed quotes. The smaller page count conflicts with the first request. Stripe reverses an exclusion. The dashboard adds work.
4. Choose **Keep current** for pages and **Ask client** for Stripe. For this fictional demo, assume the client has agreed to the dashboard cost and timeline. Choose **Client approved** for Dashboard.
5. Click **Apply decisions**. Check the pending question and decision log. In **Your brief**, the brief should still have five pages, include the dashboard and keep the payment exclusion. To try an increase, send another reply saying “Add two more pages.” Review the proposed seven pages.

## Run locally on Windows

Extract the ZIP. Open two PowerShell windows in the folder containing backend and frontend. Use Python 3.12 and Node.js 22 with npm.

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

Open http://localhost:3000. The default API is http://localhost:8000. No API key is required for the example. For deployment, update both services. Set NEXT_PUBLIC_API_URL to the deployed backend before building the frontend and include the frontend origin in ALLOWED_ORIGINS on the backend.

## How the review works

- The FastAPI rules use a limited English, Hindi and Roman Hindi vocabulary for project decisions. A temporary English interpretation helps the existing rules detect pages, dates, content ownership, payments and common features. The evidence comes from the input after any privacy masking. Check the quote before accepting a decision.
- The stateless /api/reconcile endpoint returns a proposal. The web app compares that proposal with the current decisions and shows the first review for context. It flags changes to settled decisions, recognised additions, exclusion reversals and increases in page or revision counts. The impact notes are suggestions, not estimates.
- The app sends selected decisions to /api/recompute. Keeping or deferring a change preserves the previous value. A failed update leaves the review open for retry. Other API clients must implement their own approval step.
- **Ask client** prepares a question to copy. It does not send a message. **Client approved** records the user's judgement. It does not authenticate the client. The log and pending questions last only in the current session.

## Checks and limits

In backend, run `.\.venv\Scripts\python.exe -m pytest -q` and `.\.venv\Scripts\python.exe -m eval.run_eval --verbose`. In frontend, run `npm run typecheck`, `npm test` and `npm run build`. With both services running, run `npx playwright install chromium` then `npm run test:e2e`. For local repeated browser tests, start the backend with a higher local RATE_LIMIT_PER_MINUTE.

The rules matched all 117 labelled decisions across 12 synthetic development cases. All three development replies matched. This set does not measure general Hindi accuracy or real user satisfaction.

Write one decision per sentence. Unusual spellings, long mixed clauses, implicit changes and unfamiliar features may be missed. For relative page increases, use a standalone English sentence and verify the previous total. Review unrecognised text manually. Optional external AI mode was not tested with a live provider. AI assistance was used for implementation, tests and documentation.

## Release checks

The local production build, TypeScript check, 107 backend tests, 30 frontend tests and 33 Chromium checks passed. The desktop keyboard check is skipped on the mobile profile. Mobile checks use browser emulation. The web tests use the actual local API in rules-only mode.

| Synthetic example | Behaviour checked |
| --- | --- |
| Bakery, five pages, no payments, launch date and “Photos hum denge” | The client supplies photos. The question list no longer asks who supplies them. |
| “Photos hum denge, agar time mila” | Keep the conditional offer open even across a comma. |
| “फोटो हम देंगे। कंटेंट आप लिखेंगे।” | Keep photo and copy responsibilities separate. |
| Portfolio with two different prices | Leave the budget open until the client confirms it. |
| Coaching website with a possible future blog | Keep the blog out of confirmed work. |
| Stock tracking, dashboard and no login | Track both features and the explicit exclusion separately. |
| Client changes photo sourcing to the developer | Keep earlier evidence and flag additional work for approval. |

[API cases](backend/tests/test_content_promises.py) · [Change review tests](frontend/src/lib/__tests__/changeReview.test.ts) · [Desktop and mobile flows](frontend/e2e/round3.spec.ts)

## Independent testing and next steps

The team reports independent user testing is complete. Feedback analysis is pending. No participant count, quotes, satisfaction score or measured time savings are claimed here.

1. Review consented feedback. Group issues by task, record the observed problem, link each fix and repeat that task without prompting. Do not publish personal details or raw client chats.
2. Ask another reviewer to label previously unseen English, Hindi and Hinglish requests. Keep them separate from development examples and report false confirmations by language.
3. Test keyboard and screen reader access across editing, review and export. Verify focus order, status announcements and recovery after validation errors.
4. Before wider deployment, use persistent storage, test restore after restart and confirm that revoked and expired review links stay closed.

## Team contributions

- Amal Bajpayee led research, testing and documentation, worked on the scope agent, interface and reply handling, and recorded the film narration.
- Aman Patidar worked on AI extraction and evaluation.
- Ayush Kumar built the backend, checked client quotes and handled deployment.
- Gaurav Pratap built the frontend and editing controls and worked on accessibility.

This release builds on the team's existing BriefReady code. OpenAI Codex assisted with code, regression tests, release documentation and the Round 3 report. See the README for artwork, film, audio and optional model disclosures.

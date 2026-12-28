# BriefReady 4.0 · A walkthrough for the café project

A client asks for a website. The first request says five pages and no payments. The next reply says three pages and asks about Stripe. Which version should the builder quote?

## Try it without a client

Open **Explore in 60 seconds** or use [the demo link](https://briefready-mocha-tau.vercel.app/#demo) after deployment. The example uses fictional messages and the real rules API. Follow the questions and try both payment outcomes. Back and Next let you move at your own pace. The timed route takes about a minute plus network delays. A simulated approval applies only to the example.

Use **Take over from the original message** to start an editable guided project from the opening request. Your choices in the demo are separate. To work with a real client, exit and paste the message yourself.

## Try it with your own words

1. **Message** · Type a short request. Live clues run in the browser. They are simple pattern matches and can misunderstand conditions or mixed language. Open **Try a sample** to test another request. Use **Check privacy** to inspect the masked text before sending it. The network is needed for full analysis.
2. **Review** · Select **Explore scope map**. Open a decision to see its quote. For a booking request, check which implementation choices depend on the answer. Use **Inspect decision** to reach the editable row. On a phone, switch between Conversation, Decisions and Overview. Unassessed passages need manual review.
3. **Your brief** · Edit the wording, save a version and copy the questions. Select **Design proposal & preview A4** to add a cover. Choose Aurora, Executive or Minimal. Use **Preview PDF** and then **Save preview PDF** to keep the rendered file. If the browser lacks an embedded PDF viewer, download it. Changing the content clears the preview. Word uses the same information but line breaks may vary.
4. **Reply** · Paste the follow-up. Compare the original and proposed work. Open **Estimate extra work** and enter your own task names, hours and rate. Enter the original quote and duration for a before-and-after comparison. The switch changes only the scenario. Additional days are rounded up and added in sequence. No calendar, taxes or parallel tasks are assumed. Apply an addition only after real approval.
5. **Replay** · Open **Project time machine** and move the slider. The conversation, map, copy, recorded review state and proposed terms move together. **Why did this change?** compares adjacent checkpoints. The slider never edits your project. **Undo last decision** restores the previous in-memory draft after confirmation. For older work, restore a saved version from Projects.
6. **Client review** · Check the exact copy under **Change report, costs & client approval** before creating a link. The recipient can respond once. Click **Check response** to refresh. An approved copy turns the workspace gold while it matches the active copy. A change to its terms or text separates it from that feedback. Anyone with the link can respond. This is not a verified signature.

## What the interface remembers

- The first regular visit plays the intro when motion is allowed. Press a key or tap to skip. Subsequent visits in the same browser skip it when storage works. Sound starts off. Ctrl K or Cmd K opens workflow navigation and the reading theme. Focus mode hides the background.
- Projects use the existing browser storage key. The new optional history records up to 12 checkpoints before a decision, applied reply or transferred estimate. It also shows up to 12 saved versions and the current draft. Manual changes to cost or timing are captured when you save a version or reach a checkpoint. Old projects have no invented past states. A restore starts from the snapshots available to that version.
- Replay includes approved preview text, replies and notes. Those may still contain private information. Save only on a trusted device. The separate optional recovery checkbox stores the unmasked input. Storage is limited. Download a copy if the browser reports a save error.
- Export cover details, including an optional local PNG or JPEG up to 2 MB, are temporary. They are excluded from the share link and local project record. The review status refers to the shared scope text. A logo or version label does not establish client consent.
- The API contract, review database and optional AI configuration remain compatible with 3.0. No new model, hosted asset service or package is required. Deploy the API and frontend from the same release and keep the review database on persistent storage.

## Verify the release

Use the [setup and test commands](README.md#run-it-locally). The Playwright suite uses local services, Chromium desktop and Pixel 7 emulation. It includes [4.0 scenarios](frontend/e2e/clarity.spec.ts), a simulated legacy record with the optional fields removed and a local client response. The test fixture is fictional. The screenshots in this guide were captured locally. The scope and price detail views omit floating controls and temporary messages for readability.

[Open the map](docs/clarity/map-desktop.png) · [Compare the estimate](docs/clarity/price-desktop.png) · [See the mobile editor](docs/clarity/start-mobile.png)

The current checks do not certify real phones, other browser engines, production cold starts or a live paid AI provider. Run a smoke test on the deployed preview before merging. Synthetic evaluation is separate from user testing.

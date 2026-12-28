# BriefReady 3.0 · From a chat to a price

Meera asks for a café website. She will supply the photos and wants five pages. She later asks for three pages and Stripe payments. How should Kabir respond?

1. **Start in the workspace.** Choose **Start with your message** to focus the editor. The original film and guided example remain available.
2. **Try both outcomes.** Choose **Explore in 60 seconds**. The eight scenes use a fictional request and the real rules API. At the decision, keep payments out or simulate approval. Go back to compare. Take over to start from the original message, with confirmation before replacing your work. Playback takes about a minute plus API time.
3. **Check the wording.** Type “Photos hum denge. Need a modern website ASAP.” Local clues suggest asking for a design reference and a date. They use simple patterns and can miss context. Check the privacy preview before analysis.
4. **Read scope health.** Confirmed work and exclusions count as settled. Divide settled decisions by all decisions, then round to a percentage. Unassessed passages need a separate manual check. A high score cannot establish client approval.
5. **Ask Aura why.** Select a decision in Review and use Explain in Aura. This reads the current evidence and any matching question locally.
6. **Follow a change.** Add the reply and compare the earlier wording with the proposal. Keep the current scope, apply a confirmed change or ask the client. The project report records those choices by reply. Under Projects, compare a saved version with the latest before restoring. Comparison shows unique lines and ignores reordering.
7. **Price extra work.** Enter your own tasks and hours. At ₹800 per hour, 24 hours comes to ₹19,200. At eight hours a day that is three working days. Edit the generated message before copying. The calculator is temporary. In the brief, use the estimate to update proposed terms after confirmation. Save the project to keep the terms.
8. **Check the report.** Download the internal text report for unresolved decisions, unassessed passages, terms and change history. Review it for sensitive details. PDF and DOCX remain available for handoff.
9. **Collect one response.** Review the copy and create a link. A client can approve, comment, ask a question or request a change for individual included items. Questions and changes block overall approval. Check the response and review it before changing the brief. Anyone with the link can respond once. This is not identity verification.
10. **Keep the interface quiet.** Focus mode in the footer hides the landscape. Pause motion or use reduced motion for manual demo navigation. On small screens the demo controls stay near the bottom.

## Recovery and rollout

- Draft recovery is off by default. Enabling it writes the **unmasked** input to local storage. Avoid shared devices. Use Forget draft after returning to the empty editor, or untick recovery while enabled. The saved copy persists across reloads until removed or overwritten. Saving projects is separate.
- A health probe times out after ten seconds. Analysis can wait up to 70 seconds. If the service wakes slowly, keep the tab open and retry the same preview. Network access is required for full analysis and sharing.
- Deploy the backend first. The optional items array on POST /api/reviews/answer carries zero-based indices into the frozen Included work list. The server validates selections and stores a readable response in the existing note column. The original whole-copy response still works. No database migration is required. Keep REVIEWS_DB on persistent storage.
- Up to 50 item responses per copy, 350 characters per item comment, 1,200 for the overall note and 10,000 for the combined response including labels. Only standard bullet lists under Included work support item selection.
- See the [test commands](README.md#tests). Browser coverage uses local services and Chromium emulation. Real devices, production hosting and a live paid model need separate checks.

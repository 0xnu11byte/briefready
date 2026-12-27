import { test, expect, vi } from "vitest";
import { route } from "../aura";
import { postJson } from "../api";
vi.mock("../api", () => ({ postJson: vi.fn() }));
test("sends only a masked question when AI is enabled", async () => {
  vi.mocked(postJson).mockResolvedValueOnce({ intent: "launch" });
  expect(await route("Ask me at test@example.com", "review", true)).toEqual({
    intent: "launch",
    ai: true,
  });
  expect(postJson).toHaveBeenCalledWith("/api/guide", {
    prompt: "Ask me at [EMAIL_1]",
    stage: "review",
    mode: "hybrid",
  });
});
test("unknown provider actions fall back to local matching", async () => {
  vi.mocked(postJson).mockResolvedValueOnce({ intent: "autoApprove" });
  expect(await route("kya baaki hai?", "review", true)).toEqual({
    intent: "missing",
    ai: false,
  });
  expect(await route("सवाल बनाओ", "brief", false)).toEqual({
    intent: "estimate",
    ai: false,
  });
});

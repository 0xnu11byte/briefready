import { test, expect } from "vitest";
import { health, estimate, listed, hints } from "../studio";
import type { Decision } from "../types";
test("estimate uses supplied numbers only", () => {
  expect(estimate(800, [8, 12, 4], 8)).toEqual({
    hours: 24,
    cost: 19200,
    days: 3,
  });
  expect(estimate(500, [2.5], 8)?.days).toBe(1);
  for (const invalid of [NaN, Infinity, 0, -1])
    expect(estimate(800, [invalid], 8)).toBeNull();
});
test("coverage includes exclusions, leaves gaps open", () => {
  const d = health(
    ["Confirmed", "Confirmed exclusion", "Missing", "Unclear"].map(
      (status) => ({ status }) as Decision,
    ),
  );
  expect(d.score).toBe(50);
  expect(health([]).score).toBe(0);
});
test("review only includes listed work", () =>
  expect(
    listed(
      "Cafe\n\nIncluded work\n• Home\n• Contact\n\nOutside scope\n• Stripe",
    ),
  ).toEqual(["Home", "Contact"]));
test("preview never treats payment mentions as approval", () =>
  expect(hints("No online payments.")[0].label).toContain("Verify"));
test("clues distinguish an unconditional photo promise from a conditional one", () => {
  expect(
    hints("Photos hum denge.").some((x) => x.label.includes("Likely client")),
  ).toBe(true);
  expect(
    hints("Agar time mila, photos hum denge.").some((x) =>
      x.label.includes("Likely client"),
    ),
  ).toBe(false);
});
test("Hindi page clues retain the complete source phrase", () => {
  expect(hints("पाँच पेज चाहिए")[0].quote).toBe("पाँच पेज");
});

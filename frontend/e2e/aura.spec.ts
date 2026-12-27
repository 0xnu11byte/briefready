import { test, expect } from "@playwright/test";
test("Aura guides, respects privacy, drafts a follow-up and saves only on request", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const seen: string[] = [];
  page.on("request", (r) => seen.push(r.url()));
  await page.goto("/");
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(btn("Sound effects")).toHaveAttribute("aria-pressed", "false");
  expect(seen.some((s) => s.includes("droplet"))).toBeFalsy();
  const tone = page.waitForResponse("**/droplet.wav");
  await btn("Sound effects").click();
  expect((await tone).ok()).toBeTruthy();
  await page.reload();
  await expect(btn("Sound effects")).toHaveAttribute("aria-pressed", "true");
  await btn("Sound effects").click();
  await btn("Ask Aura").click();
  await btn("Start guided example").click();
  await btn("Ask Aura").click();
  await btn("Analyse preview").click();
  await expect(page.getByText("Clarification needed")).toBeVisible();
  await btn("Ask Aura").click();
  const dialog = page.getByRole("dialog", { name: "Aura" });
  await btn("Find gaps").click();
  await expect(dialog).toContainText("Booking method");
  const input = page.getByLabel("Ask about this project");
  await input.fill("Client se kya poochu?");
  await btn("Ask").click();
  await expect(page.getByLabel("Aura follow-up")).toHaveValue(/1\. /);
  expect(seen.some((s) => s.endsWith("/api/guide"))).toBeFalsy();
  expect(seen.some((s) => s.endsWith("/api/reviews/create"))).toBeFalsy();
  if (process.env.E2E_SCREENSHOTS)
    await page.screenshot({
      path: process.env.E2E_SCREENSHOTS + "/aura-" + info.project.name + ".png",
    });
  await btn("Save a version").click();
  await btn("Save locally").click();
  await expect(dialog).toContainText("Version saved");
  await page.keyboard.press("Escape");
  await expect(btn("Projects (1)")).toBeVisible();
  await page.reload();
  await expect(btn("Sound effects")).toHaveAttribute("aria-pressed", "false");
});

import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
});
test("local recovery and isolated interactive demo", async ({ page }) => {
  const raw = page.locator("#raw-client-message"),
    text = "Need a modern website ASAP.";
  await raw.fill(text);
  await expect(page.getByText(/Live clues/)).toBeVisible();
  await page.getByLabel(/Save unmasked text/).check();
  await page.reload();
  await page.getByText("Recover draft").click();
  await expect(raw).toHaveValue(text);
  await page.getByRole("button", { name: /Explore in 60/ }).click();
  const dialog = page.getByRole("dialog");
  for (let i = 0; i < 7; i++)
    await dialog
      .getByRole("button", { name: "Next", exact: true })
      .click({ timeout: 10000 });
  await expect(dialog).toContainText(/three pages/i);
  await dialog.getByText("Exit demo").click();
  await expect(raw).toHaveValue(text);
});
test("estimate proposed extras", async ({ page }) => {
  await page.getByText("Try a sample",{exact:true}).click();
  await page.getByRole("button", { name: "हिन्दी उदाहरण" }).click();
  await page.getByRole("button", { name: "Analyse Request" }).click();
  await page
    .getByRole("button", { name: /Add client reply/ })
    .first()
    .click();
  await page.getByText("Try a conflicting reply with extra work").click();
  await page.getByRole("button", { name: "Check changes" }).click();
  await page.getByText(/Estimate extra work/).click();
  await page.getByLabel("₹ per hour").fill("800");
  await page.getByLabel("Hours 1").fill("8");
  await page.getByLabel("Hours 2").fill("16");
  await expect(page.getByText(/19,200/)).toBeVisible();
});
test("retry a failed analysis with the same preview", async ({ page }) => {
  await page.getByText("Try a sample",{exact:true}).click();
  await page.getByRole("button", { name: "Cafe sample" }).click();
  await page.route("**/api/analyse", (r) => r.abort(), { times: 1 });
  await page.getByRole("button", { name: "Analyse Request" }).click();
  await page
    .getByRole("button", { name: "Retry analysis" })
    .click({ timeout: 8000 });
  await expect(
    page.getByRole("button", { name: "Open Editable Brief" }),
  ).toBeVisible();
});

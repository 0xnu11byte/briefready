import { expect, test } from "@playwright/test";

test("intro plays for 3.5 seconds and returns on reload", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const intro = page.getByTestId("brand-intro");
  await expect(intro).toBeVisible();
  await expect(intro).toHaveCSS("animation-duration", "3.5s");
  await expect(intro).toBeHidden({ timeout: 5500 });
  await page.locator("#raw-client-message").fill("A cafe site");
  await expect(page.locator("#raw-client-message")).toHaveValue("A cafe site");
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(intro).toBeVisible();
  await intro.click();
  await expect(intro).toHaveCount(0);
  await page.getByRole("button", { name: "Pause motion" }).click();
  await page.reload();
  await expect(intro).toHaveCount(0);
});

test("motion preference bypasses the intro", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByTestId("brand-intro")).toBeHidden();
});

test("opening the film or a client review skips the intro", async ({ page }) => {
  await page.goto("/#cafe-film");
  await expect(page.getByRole("dialog", { name: "A Table for Two" })).toBeVisible();
  await expect(page.getByTestId("brand-intro")).toHaveCount(0);
  await page.goto("/review");
  await expect(page.getByTestId("brand-intro")).toHaveCount(0);
});

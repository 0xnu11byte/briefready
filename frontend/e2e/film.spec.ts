import { test, expect } from "@playwright/test";

test("film loads on request, respects drafts and opens from the README", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const requests: string[] = [];
  page.on("request", req => requests.push(req.url()));
  await page.goto("/");
  const play = page.getByRole("button", { name: /Watch the café story/ });
  await expect(play).toBeVisible();
  expect(requests.some(url => url.includes("cafe-story.mp4"))).toBeFalsy();
  const draft = page.locator("#raw-client-message");
  await draft.fill("Keep my draft.");
  await play.click();
  await expect(page.locator("video")).toBeVisible();
  await expect(page.locator("video track")).toHaveAttribute("src", "/cafe-story.vtt");
  await expect(page.getByText("Try the café example")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.locator("video")).toHaveCount(0);
  await expect(draft).toHaveValue("Keep my draft.");
  await draft.fill("");
  // A same-page link can arrive before the native close event is dispatched.
  await play.click();
  await page.getByRole("button", { name: "Close film" }).evaluate((button) => {
    (button as HTMLButtonElement).click();
    location.hash = "cafe-film";
  });
  await expect(page.locator("video")).toBeVisible();
  await expect(page).toHaveURL(/#cafe-film$/);

  // A README visitor also needs to be able to open the film on a fresh load.
  await page.reload();
  await expect(page.locator("video")).toBeVisible();
  await page.getByText("Try the café example").click();
  await expect(page.locator("#approved-masked-text")).toBeVisible();
});

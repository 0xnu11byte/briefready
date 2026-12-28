import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
const btn = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function sample(p: Page) {
  await btn(p, "Guided example").click();
  await btn(p, "Analyse Request").click();
  await expect(btn(p, "Open Editable Brief")).toBeVisible();
}
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
});
test("map, decision inspector, workflow shortcuts and reading mode", async ({
  page,
}, info) => {
  await sample(page);
  await page.getByText(/Explore scope map/).click();
  const map = page.locator(".tree4:visible").first();
  await map
    .getByRole("button", { name: "Booking method", exact: true })
    .click();
  await expect(map.locator("article")).toContainText("Unclear");
  if (process.env.SHOTS)
    await map.screenshot({
      style:
        ".aura-launch,.route,.fixed{visibility:hidden!important}.limbs4 button:not([aria-pressed=true]){background:#17414a;color:white}",
      path: process.env.SHOTS + "/map-" + info.project.name + ".png",
    });
  await map.getByText("Inspect decision →").click();
  await expect(page.locator("table.decisions")).toBeVisible();
  if (info.project.name === "mobile") {
    await btn(page, "Overview").click();
    await expect(page.getByText(/SCOPE HEALTH/)).toBeVisible();
    await btn(page, "Conversation").click();
    await expect(
      page.getByText("Original request", { exact: true }),
    ).toBeVisible();
  }
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Commands" });
  await dialog.getByText("Dark reading panels").click();
  await expect(page.locator(".ink4")).toHaveCount(1);
  await dialog.getByText("Your brief").click();
  await expect(page.getByLabel("Project brief title")).toBeVisible();
});
test("sealed PDF preview, custom cover, Word and old project recovery", async ({
  page,
}) => {
  await sample(page);
  await btn(page, "Open Editable Brief").click();
  await page.getByText(/Design proposal/).click();
  await btn(page, "Executive").click();
  await page.getByLabel("Prepared by").fill("Kabir");
  await page.getByLabel("Client name").fill("Meera");
  await btn(page, "Preview PDF").click();
  const link = page.getByText("Save preview PDF");
  await expect(link).toBeVisible({ timeout: 12000 });
  const file = page.waitForEvent("download");
  await link.click();
  const bytes = await readFile(await (await file).path());
  expect(bytes.subarray(0, 4).toString()).toBe("%PDF");
  await page.getByLabel("Client name").fill("Changed");
  await expect(link).toHaveCount(0);
  const word = page.waitForEvent("download");
  await btn(page, "Download DOCX").click();
  expect((await word).suggestedFilename()).toMatch(/docx$/);
  await btn(page, "Save project").click();
  await expect(btn(page, "Save version")).toBeVisible();
  await page.evaluate(() => {
    const key = "briefready.workspace.2",
      list = JSON.parse(localStorage.getItem(key)!);
    for (const p of list)
      for (const v of [p.latest, ...p.versions]) {
        delete v.draft.history;
        delete v.draft.atSave;
      }
    localStorage.setItem(key, JSON.stringify(list));
  });
  await page.reload();
  await btn(page, "Projects (1)").click();
  await btn(page, "Resume project").click();
  await expect(page.getByLabel("Project brief title")).toBeVisible();
});
test("simulate changes then replay the original state and undo", async ({
  page,
}, info) => {
  await sample(page);
  await btn(page, "End guide").click();
  await btn(page, "Add client reply").click();
  await page
    .locator("#client-reply-input")
    .fill(
      "Ab teen pages karo. Add Stripe payments. Admin dashboard bhi add karo.",
    );
  await btn(page, "Check changes").click();
  await page.getByText(/Estimate extra work/).click();
  await page.getByLabel("₹ per hour").fill("800");
  await page.getByLabel("Hours 1").fill("8");
  await page.getByLabel("Hours 2").fill("16");
  await page.getByLabel("Original ₹").fill("30000");
  await page.getByLabel("Original days").fill("10");
  const chart = page.locator(".compare4");
  await expect(chart).toContainText("49,200");
  await expect(chart).toContainText("13 days");
  if (process.env.SHOTS)
    await chart.screenshot({
      style: ".aura-launch,.route,.fixed,.sticky{visibility:hidden!important}",
      path: process.env.SHOTS + "/price-" + info.project.name + ".png",
    });
  await page.getByLabel("Simulate including").uncheck();
  await expect(chart).not.toContainText("49,200");
  for (const item of await page.getByTestId("proposal").all())
    await item
      .getByText(/Use reply|Ask client/)
      .first()
      .click();
  await btn(page, "Apply decisions").click();
  await page.getByText(/Project time machine/).click();
  await expect(page.locator(".replay4")).toContainText("Ab teen");
  await page.getByText("← Earlier").click();
  await expect(page.locator(".replay4")).not.toContainText("Ab teen");
  await btn(page, "Latest").click();
  await expect(page.locator(".replay4")).toContainText("Ab teen");
  page.once("dialog", (d) => d.accept());
  await page.getByText(/Undo last decision/).click();
  await expect(page.getByLabel("Project brief title")).toBeVisible();
  await expect(page.getByText(/Undo last decision/)).toHaveCount(0);
});
test("story question and alternate ending", async ({ page }, info) => {
  if (process.env.SHOTS)
    await page.screenshot({
      path: process.env.SHOTS + "/start-" + info.project.name + ".png",
    });
  await page.getByRole("button", { name: /Explore in 60/ }).click();
  const modal = page.getByRole("dialog");
  const advance = () =>
    modal.getByText("Next", { exact: true }).click({ timeout: 10000 });
  for (let i = 0; i < 3; i++) await advance();
  await modal.getByRole("button", { name: /Which colour/ }).click();
  await expect(modal).toContainText("availability");
  await modal.getByRole("button", { name: /Form or instant/ }).click();
  await expect(modal).toContainText("call back");
  for (let i = 3; i < 6; i++) await advance();
  await modal.getByText(/Assume she/).click();
  await advance();
  await expect(
    modal
      .locator(".vline")
      .filter({ hasText: /Stripe|payments/i })
      .first(),
  ).toBeVisible();
});
test("local quick clues, privacy and the first page fit the viewport", async ({
  page,
}, info) => {
  const seen: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST") seen.push(request.url());
  });
  await btn(page, "Start with your message").click();
  const input = page.locator("#raw-client-message");
  await expect(input).toBeFocused();
  await input.fill(
    "Hume 5 pages chahiye. Modern design ASAP. Photos hum denge.",
  );
  await expect(page.locator(".clues4").getByText(/Likely client-supplied/)).toBeVisible();
  expect(seen).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  if (process.env.SHOTS)
    await page.screenshot({
      path: process.env.SHOTS + "/live-" + info.project.name + ".png",
    });
  await btn(page, "Check privacy").click();
  await expect(page.locator("#approved-masked-text")).toHaveValue(
    /Photos hum denge/,
  );
});
test("a reviewed version stays distinct from edited terms", async ({
  page,
  browser,
}) => {
  await sample(page);
  await btn(page, "Open Editable Brief").click();
  await page.getByText("Change report, costs & client approval").click();
  await page.getByRole("checkbox", { name: /I checked this copy/ }).check();
  await btn(page, "Create review link").click();
  const client = await browser.newPage();
  await client.goto(await page.getByLabel("Private review link").inputValue());
  client.once("dialog", (d) => d.accept());
  await btn(client, "Approve listed work").click();
  await expect(client.getByText(/Response recorded/)).toBeVisible();
  await btn(page, "Check response").click();
  await expect(page.locator(".studio")).toHaveAttribute("data-sky", "gold");
  await page.getByLabel("Additional cost").fill("₹900");
  await expect(page.locator(".studio")).toHaveAttribute("data-sky", "dawn");
  await page.getByText(/Project time machine/).click();
  await page.getByText("← Earlier").click();
  await expect(page.locator(".machine4")).toContainText("Approved");
  await client.close();
});

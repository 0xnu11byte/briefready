import { test, expect } from "@playwright/test";

test("Hindi request, Hinglish correction, selective approval and deferred work", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Try a sample",{exact:true}).click();
  await page.getByRole("button", { name: "हिन्दी उदाहरण" }).click();
  await page.getByRole("button", { name: "Analyse Request" }).click();
  await page
    .getByRole("button", { name: /Add client reply/ })
    .first()
    .click();
  await page.getByText("Try a conflicting reply with extra work").click();
  await page.getByRole("button", { name: "Check changes" }).click();
  const proposals = page.getByTestId("proposal");
  await expect(proposals).toHaveCount(3);
  const pages = proposals.filter({ hasText: "Page count" });
  await expect(pages).toContainText("पाँच");
  await expect(pages).toContainText("Ab teen pages karo");
  await expect(pages).toContainText("Conflict");
  const apply = page.getByRole("button", { name: "Apply decisions" });
  await expect(apply).toBeDisabled();
  await pages.getByText("Keep current").click();
  await proposals.filter({ hasText: "Stripe" }).getByText("Ask client").click();
  await proposals
    .filter({ hasText: "Dashboard" })
    .getByText("Client approved")
    .click();
  await apply.click();
  await expect(page.getByLabel("Pending client questions")).toHaveValue(
    /payments/,
  );
  await page.getByRole("button", { name: /Your brief/ }).click();
  const labels = await page
    .getByLabel("Confirmed Deliverables item")
    .evaluateAll((nodes) =>
      nodes.map((n) => (n as HTMLTextAreaElement).value).join(" "),
    );
  expect(labels).toMatch(/Five pages/);
  expect(labels).toMatch(/Dashboard/);
  expect(labels).not.toMatch(/Stripe|Three pages/);
});

test("find a Hinglish quote, review priorities and recover from empty search", async ({page}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator("#raw-client-message").fill(
    "Bakery website chahiye. Photos hum denge. Need a way to book tables. No online payments."
  );
  await page.getByRole("button", {name: "Check privacy"}).click();
  await page.getByRole("button", {name: "Analyse Request"}).click();
  await page.getByRole("button", {name: /Start with .* priority/}).click();
  await expect(page.locator("#review-list")).toBeFocused();
  await page.getByRole("button", {name: /^All ·/}).click();
  const search = page.getByRole("searchbox", {name: "Search decisions and quotes"});
  await search.fill("hum denge");
  const table = page.locator("table.decisions");
  await expect(table).toContainText("Client will provide the photos");
  await expect(table.locator("tbody tr")).toHaveCount(1);
  await search.fill("zzz");
  await page.getByRole("button", {name: "Show all decisions"}).click();
  await expect(table).toContainText("Online payments");
});

import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("save and restore a version, export documents and collect a private response", async ({
  page,
  browser,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await btn("Guided example").click();
  await expect(
    page.getByText("Guided café example", { exact: false }),
  ).toBeVisible();
  await btn("Analyse Request").click();
  await btn("Open Editable Brief").click();
  const title = page.getByLabel("Project brief title");
  const report = page.waitForEvent("download");
  await btn("Download internal report").click();
  expect(await readFile(await (await report).path(), "utf8")).toContain(
    "decisions settled",
  );
  await title.fill("Café · मेन्यू");
  await btn("Save project").click();
  await title.fill("Revised café");
  await expect(btn("Save version")).toBeVisible();
  await page.reload();
  await btn("Projects (1)").click();
  await btn("Resume project").click();
  await expect(title).toHaveValue("Revised café");
  await expect(btn("Save version")).toBeVisible();
  await btn("Projects (1)").click();
  await page.getByText(/Version history/).click();
  page.once("dialog", (d) => d.accept());
  await btn("Restore version").first().click();
  await expect(title).toHaveValue("Café · मेन्यू");
  await page.getByText("Change report, costs & client approval").click();
  await page.getByLabel("Additional cost").fill("₹5,000");
  await page.getByLabel("Delivery impact").fill("2 days");
  for (const ext of ["PDF", "DOCX"]) {
    const wait = page.waitForEvent("download", { timeout: 15000 });
    await btn("Download " + ext).click();
    const file = await wait;
    const bytes = await readFile(await file.path());
    expect(bytes.length).toBeGreaterThan(2000);
    expect(bytes.subarray(0, 2).toString()).toBe(ext === "PDF" ? "%P" : "PK");
    if (process.env.EXPORT_DIR)
      await file.saveAs(
        process.env.EXPORT_DIR +
          "/" +
          info.project.name +
          "." +
          ext.toLowerCase(),
      );
  }
  await expect(btn("Create review link")).toBeDisabled();
  await page.getByRole("checkbox", { name: /I checked this copy/ }).check();
  await btn("Create review link").click();
  const url = await page.getByLabel("Private review link").inputValue();
  const client = await browser.newPage({ reducedMotion: "reduce" });
  await client.goto(url);
  await expect(client.getByRole("article")).toContainText("₹5,000");
  await client.getByText(/Review individual items/).click();
  await client.getByRole("combobox").first().selectOption("Question");
  await expect(client.getByText("Approve listed work")).toBeDisabled();
  await client
    .getByLabel(/Comment for/)
    .first()
    .fill("What is included?");
  await client
    .getByLabel(/Questions or requested changes/)
    .fill("Please add a dashboard.");
  client.once("dialog", (d) => d.accept());
  await client.getByRole("button", { name: "Request changes" }).click();
  await expect(
    client.getByRole("status").filter({ hasText: "Response recorded" }),
  ).toBeVisible();
  await btn("Check response").click();
  await expect(btn("Review client message")).toBeVisible();
  await title.fill("Different version");
  await expect(
    page.getByText("Changes requested · Earlier copy"),
  ).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await btn("Revoke").click();
  await expect(page.getByLabel("Private review link")).toHaveCount(0);
  await client.reload();
  await expect(client.getByText(/expired, was revoked/)).toBeVisible();
  await client.close();
});

test("first visit shows input and separates extra pages from an added feature", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const input = page.locator("#raw-client-message");
  await expect(input).toBeInViewport();
  await expect(page.getByText("Use AI", { exact: true })).toHaveCount(0);
  if (process.env.E2E_SCREENSHOTS)
    await page.screenshot({
      path: process.env.E2E_SCREENSHOTS + "/home-" + info.project.name + ".png",
    });
  await input.fill("Hume paanch pages ki website chahiye.");
  await expect(page.getByText(/Detected · Hinglish/)).toBeVisible();
  await page.getByRole("button", { name: "Check privacy" }).click();
  await page.getByRole("button", { name: "Analyse Request" }).click();
  await page.getByRole("button", { name: /Add client reply/ }).click();
  await page
    .locator("#client-reply-input")
    .fill("Add two more pages and a dashboard.");
  await page.getByRole("button", { name: "Check changes" }).click();
  const changes = page.getByTestId("proposal");
  await expect(changes).toHaveCount(2);
  await changes
    .filter({ hasText: "Seven pages" })
    .getByText("Client approved")
    .click();
  await changes
    .filter({ hasText: "Dashboard", hasNotText: "Seven pages" })
    .getByText("Ask client")
    .click();
  await page.getByRole("button", { name: "Apply decisions" }).click();
  await expect(page.getByLabel("Pending client questions")).toHaveValue(
    /dashboard/,
  );
  await page.getByRole("button", { name: /Your brief/ }).click();
  await page.getByText("Change report, costs & client approval").click();
  await expect(
    page.getByRole("article").filter({ hasText: "Seven pages" }).first(),
  ).toContainText("approve the change to dashboard");
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download change report" }).click();
  expect((await file).suggestedFilename()).toBe("BriefReady-Changes.pdf");
});

test("examples respect typed drafts and cover software projects", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const input = page.locator("#raw-client-message");
  await input.fill("Keep my own request");
  await button("Check privacy").click();
  const preview = page.locator("#approved-masked-text");
  await preview.fill("My edited preview");
  page.once("dialog", (dialog) => dialog.dismiss());
  await button("Guided example").click();
  await expect(input).toHaveValue("Keep my own request");
  await expect(preview).toHaveValue("My edited preview");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByText("Try a sample",{exact:true}).click();
  await button("Software sample").click();
  await expect(page.getByLabel("Project type")).toHaveValue("small_software");
  await expect(preview).toHaveValue(/stock tracking/);
  await button("Analyse Request").click();
  await expect(page.locator("table.decisions")).toContainText("Dashboard");
  await button("Add client reply").click();
  const reply = page.locator("#client-reply-input");
  await reply.fill("Please keep my reply.");
  page.once("dialog", (dialog) => dialog.dismiss());
  await button("Load Sample Reply").click();
  await expect(reply).toHaveValue("Please keep my reply.");
});

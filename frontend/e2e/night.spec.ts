import { expect, test } from "@playwright/test";

test("motion preference, project type and review filters", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pause motion" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Play motion" })).toBeVisible();
  await page.getByLabel("Project type").selectOption("small_software");
  await expect(page.getByLabel("Project type")).toHaveValue("small_software");
  await page.getByText("Try a sample",{exact:true}).click();
  await page.getByRole("button", { name: "Cafe sample" }).click();
  await page.getByRole("button", { name: "Analyse Request" }).click();
  const filter = page.getByRole("group", { name: "Filter decisions" });
  const table = page.locator("table.decisions");
  await filter.getByRole("button", { name: /Needs answers/ }).click();
  await expect(
    table.getByText("Booking method", { exact: false }).first(),
  ).toBeVisible();
  await expect(table.getByText("Five pages", { exact: false })).toHaveCount(0);
  await filter.getByRole("button", { name: /Settled/ }).click();
  await expect(
    table.getByText("Five pages", { exact: false }).first(),
  ).toBeVisible();
  await expect(table.getByText("Missing", { exact: true })).toHaveCount(0);
});

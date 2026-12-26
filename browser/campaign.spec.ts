import { test, expect } from "@playwright/test";
test("manage a campaign, restore it and observe", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const hit = async (name: string) =>
    page.getByRole("button", { name, exact: false }).first().click();
  const snap = async (name: string) =>
    page.screenshot({ path: info.outputPath(name + ".png") });
  await expect(page.locator(".county")).toHaveCount(85);
  await snap("setup");
  await hit("Valley Federation");
  await hit("Begin Campaign");
  await hit("Terrain");
  await hit("Political");
  await hit("Zoom in");
  await page.waitForTimeout(300);
  await hit("Reset map");
  await page.waitForTimeout(350);
  await snap("government");
  const county = page.locator('[data-id="32007"]');
  if (info.project.name === "tablet") await county.tap();
  else await county.click();
  await expect(page.locator("aside")).toContainText("Elko County");
  await hit("Government");
  await hit("Manage Fresno");
  await hit("Agricultural Cooperative");
  await hit("Recruit Valley Volunteers");
  await hit("Hire");
  await snap("county");
  await expect(page.locator("aside")).toContainText("Lv 1");
  await hit("End Turn");
  await expect(page.getByRole("dialog")).toContainText("Sacramento Congress");
  await snap("event");
  await hit("Send a delegation");
  await hit("End Turn");
  await hit("Save Game");
  await page
    .locator("aside")
    .getByRole("button", { name: "Save campaign" })
    .click();
  await page.reload();
  await hit("Load Game");
  await hit("Restore campaign");
  await expect(page.locator(".turn")).toContainText("March 2000");
  await hit("Manage Fresno");
  await expect(page.locator("aside")).toContainText("Lv 1");
  await hit("Menu");
  await hit("Main Menu");
  await hit("New campaign");
  await hit("Observer Mode");
  await hit("Start Observation");
  await page.getByLabel("Speed").selectOption("8");
  await expect(page.locator(".turn")).not.toContainText(
    /January|February|March/,
  );
  await hit("Pause");
  expect(errors).toEqual([]);
});
test("assign staff, sign a pact and review accounts", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Seed").fill("42");
  const click = async (text: string) =>
    page.getByRole("button", { name: text, exact: true }).click();
  await click("Begin Campaign");
  await expect(page.locator("aside")).toContainText("42");
  await click("Personnel");
  await page.getByLabel("Assigned province").selectOption("06001");
  await expect(page.locator("aside")).toContainText("Inspect Alameda");
  await click("Diplomacy");
  await page
    .getByRole("button", { name: "Trade", exact: true })
    .first()
    .click();
  await expect(page.locator("aside")).toContainText("24 mo");
  await click("Economy");
  await expect(page.locator("aside")).toContainText("+14");
  await click("Military");
  await expect(page.locator("aside")).toContainText("Pacific Vanguard");
  await click("Minimize");
  await expect(page.locator(".scroll")).toBeHidden();
  await click("Expand");
  await click("History");
  await expect(page.locator("aside")).toContainText("Trade pact");
});

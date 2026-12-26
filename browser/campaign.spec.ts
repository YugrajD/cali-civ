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
  const bulletin = page.getByRole("dialog");
  if (await bulletin.isVisible())
    await bulletin.getByRole("button").first().click();
  await hit("Save Game");
  await page
    .locator("aside")
    .getByRole("button", { name: "Save campaign" })
    .click();
  await page.reload();
  await hit("Load Game");
  await hit("Restore campaign");
  await expect(page.locator(".turn")).toContainText("February 25, 2027");
  await hit("Manage Fresno");
  await expect(page.locator("aside")).toContainText("Lv 1");
  await hit("Menu");
  await hit("Main Menu");
  await hit("New campaign");
  await hit("Observer Mode");
  await hit("Start Observation");
  await page.getByLabel("Speed").selectOption("8");
  await expect(page.locator(".turn")).not.toContainText(
    /December 25, 2026|January 25, 2027|February 25, 2027/,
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

test("inspect the founding leader and complete a national focus", async ({
  page,
}, info) => {
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const panel = page.locator("aside");
  await expect(panel).toContainText("December 25, 2026");
  await expect(
    panel.getByRole("button", { name: /Pacific Republic Nancy Pelosi/ }),
  ).toBeVisible();
  await button("Begin Campaign").click();
  await expect(page.locator(".turn")).toContainText("December 25, 2026");
  await expect(panel).toContainText("Democratic Party");
  const photo = panel.getByRole("img", { name: "Nancy Pelosi" });
  await expect(photo).toBeVisible();
  await expect
    .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await page.screenshot({ path: info.outputPath("leader.png") });
  await button("National Focus").click();
  await expect(
    panel.getByRole("button", { name: /Silicon Renaissance/ }),
  ).toContainText("Locked");
  await button("Begin focus").click();
  await expect(panel).toContainText("February 25, 2027 completion");
  await page.screenshot({ path: info.outputPath("focus.png") });
  await button("End Turn").click();
  await expect(page.getByRole("dialog")).toContainText("January 25, 2027");
  await page.getByRole("button", { name: /Send a delegation/ }).click();
  await button("End Turn").click();
  await expect(
    panel.getByRole("button", { name: /Restore Regional Institutions/ }),
  ).toContainText("Complete");
  await expect(
    panel.getByRole("button", { name: /Silicon Renaissance/ }),
  ).toContainText("Available");
  await button("Save Game").click();
  await button("Save campaign").click();
  await page.reload();
  await button("Load Game").click();
  await button("Restore campaign").click();
  await button("National Focus").click();
  await expect(
    panel.getByRole("button", { name: /Restore Regional Institutions/ }),
  ).toContainText("Complete");
  const bulletin = page.getByRole("dialog");
  for (let turn = 3; turn <= 12; turn++) {
    await button("End Turn").click();
    if (turn === 12) {
      await expect(bulletin).toContainText("Election results");
      await expect(bulletin.locator("img")).toHaveAttribute("src", /fiction-/);
      await page.screenshot({ path: info.outputPath("election.png") });
    }
    if (await bulletin.isVisible())
      await bulletin.getByRole("button").first().click();
  }
  await button("Personnel").click();
  await page.getByLabel("Character").selectOption("P000197");
  await expect(panel).toContainText("Retired from the executive office");
});

test("preserve the legacy save and explain the version difference", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem("westnet-campaign-01", '{"turn":6}'),
  );
  await page.getByRole("button", { name: "Load Game" }).click();
  await expect(page.locator("aside")).toContainText(
    "The v0.1 save is preserved",
  );
  await expect(
    page.getByRole("button", { name: "Restore campaign" }),
  ).toBeDisabled();
  expect(
    await page.evaluate(() => localStorage.getItem("westnet-campaign-01")),
  ).toBe('{"turn":6}');
});

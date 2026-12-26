import { test, expect } from "@playwright/test";
test("explore the living map and restore a pre-settlement campaign", async ({
  page,
}, info) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const snap = async (name: string) =>
    page.screenshot({ path: info.outputPath(name + ".png") });
  await button("Begin Campaign").click();
  const dialog = page.getByRole("dialog");
  await expect
    .poll(() =>
      dialog
        .locator(".eventImage img")
        .evaluate((i: HTMLImageElement) => i.naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.waitForTimeout(250);
  await snap("illustrated");
  await dialog.getByRole("button").first().click();
  await button("Minimize").click();
  const canvas = page.locator(".motionMap");
  await expect(canvas).toHaveAttribute("data-detail", "Strategic");
  await snap("strategic");
  for (let i = 0; i < 2; i++) {
    await button("Zoom in").click();
    await page.waitForTimeout(310);
  }
  await expect(canvas).toHaveAttribute("data-detail", "Regional");
  const paints = await page.evaluate(async () => {
    const ctx = document
      .querySelector<HTMLCanvasElement>(".motionMap")!
      .getContext("2d")!;
    const original = ctx.clearRect.bind(ctx);
    let count = 0;
    ctx.clearRect = (...args) => {
      count++;
      original(...args);
    };
    await new Promise((resolve) => setTimeout(resolve, 1200));
    ctx.clearRect = original;
    return count;
  });
  expect(paints).toBeGreaterThan(1);
  console.log(info.project.name, "regional frames in 1.2s", paints);
  await snap("regional");
  await page
    .getByLabel("Locate settlement")
    .selectOption({ label: "Fresno · Fresno" });
  await expect(canvas).toHaveAttribute("data-detail", "Local");
  await page.waitForTimeout(440);
  await expect(page.locator("aside")).toContainText("Population history");
  await snap("city");
  await button("Night view").click();
  await expect(canvas).toHaveAttribute("data-sky", "night");
  await page.waitForTimeout(210);
  await snap("night");
  await button("Display & sound").click();
  await button("Enable sound").click();
  await page.getByLabel("music", { exact: true }).fill("12");
  await page.getByLabel("Graphics quality").selectOption("low");
  await page.getByLabel("Animate map and windows").uncheck();
  await button("Mute sound").click();
  await button("Save Game").click();
  await button("Save campaign").click();
  await page.evaluate(() => {
    const key = "westnet-campaign-03",
      g = JSON.parse(localStorage.getItem(key)!);
    delete g.towns;
    localStorage.setItem(key, JSON.stringify(g));
  });
  await page.reload();
  await button("Load Game").click();
  await button("Restore campaign").click();
  await button("Display & sound").click();
  await expect(page.getByLabel("music", { exact: true })).toHaveValue("12");
  await expect(page.getByLabel("Graphics quality")).toHaveValue("low");
  await expect(button("Enable sound")).toBeVisible();
  await button("Minimize").click();
  await button("Inspect Fresno settlement").click();
  await expect(page.locator(".cityHead")).toContainText("Fresno");
  await expect(page.locator(".graph")).toContainText("2026");
  if (info.project.name === "tablet") {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page
      .getByLabel("Locate settlement")
      .selectOption({ label: "Truckee · Nevada" });
    await page.waitForTimeout(300);
    await snap("portrait");
    await expect(button("End Turn")).toBeInViewport();
  }
  expect(errors).toEqual([]);
});

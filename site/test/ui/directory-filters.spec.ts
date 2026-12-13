import { test, expect } from "@playwright/test";

test("existing single-source Z-Wave links still work", async ({ page }) => {
  await page.goto("/devices/?source=zwave-js");
  await expect(page.locator("#source summary")).toHaveText("1 selected");
  await expect(page.locator("#results .meta").first()).toContainText(/Z-Wave JS/i);
  await expect(page).toHaveURL(/\/devices\/\?source=zwave-js$/);
});

test("multi-select facets compose, restore, and retain Wanted results", async ({ page }) => {
  const record = (model: string, category: string, status: string, sources: string[], install?: string, cloud?: string) => ({
    id: `example/${model.toLowerCase()}`, vendor: "Example", model, aliases: [], category, status, sources,
    identifiers: {}, claims: 0, verified: false, install, cloud,
  });
  await page.route("**/api/index.json", (route) => route.fulfill({ json: [
    record("Alpha", "drone", "controllable", ["curated", "zwave-js"], "easy", "none"),
    record("Beta", "camera", "open-firmware", ["zwave-js"], "hard", "setup-only"),
    record("Gamma", "drone", "unknown", ["curated"]),
    record("Delta", "camera", "open-firmware", ["curated"], "hard", "required"),
  ] }));
  await page.route("**/api/wanted.json", (route) => route.fulfill({ json: [{
    id: "example/wanted", vendor: "Example", model: "Wanted", category: "camera",
    votes: 3, identifiers: [], opened: "2026-12-01", url: "https://github.com/opendevicedb/opendevicedb/issues/13",
  }] }));
  await page.goto("/devices/?source=zwave-js&source=curated&source=zwave-js&category=drone&category=camera&status=controllable&status=open-firmware&install=any&cloud=setup-only");
  const names = page.locator("#results .name");
  await expect(names).toHaveText(["Example Alpha", "Example Beta"]);
  for (const key of ["category", "status", "source"]) {
    await expect(page.locator(`#${key} summary`)).toHaveText("2 selected");
    expect(new URL(page.url()).searchParams.getAll(key)).toHaveLength(2);
  }
  await page.reload();
  await expect(names).toHaveText(["Example Alpha", "Example Beta"]);
  await expect(page.locator('#source input[value="zwave-js"]')).toBeChecked();
  await page.getByRole("searchbox").fill("beta");
  await expect(names).toHaveText(["Example Beta"]);
  const summary = page.locator("#source summary");
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#source")).toHaveAttribute("open", "");
  await page.locator('#source input[value="zwave-js"]').uncheck();
  await expect(page.locator("#count")).toContainText("0 results");
  await page.keyboard.press("Escape");
  await expect(summary).toBeFocused();
  await expect(page.locator("#source")).not.toHaveAttribute("open");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.goto("/devices/?q=wanted");
  await expect(page.locator("#results")).toContainText("3 want it");
});

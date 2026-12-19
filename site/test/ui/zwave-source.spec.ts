import { test, expect } from "@playwright/test";

test.use({ javaScriptEnabled: false });

test("Z-Wave JS source links work without JavaScript", async ({ page, request }) => {
  const sourcesResponse = await request.get("/api/sources.json");
  expect(sourcesResponse.ok()).toBe(true);
  const { sources } = await sourcesResponse.json();
  const snapshot = sources.find((source: { source: string }) => source.source === "zwave-js");

  await page.goto("/sources/");
  await page.getByRole("link", { name: "Browse Z-Wave JS device examples" }).click();
  await expect(page.getByRole("heading", { name: "Z-Wave JS", exact: true })).toBeVisible();
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", "https://opendevicedb.org/sources/zwave-js/");
  await expect(page.locator("[data-source-count]")).toHaveAttribute("data-source-count", String(snapshot.records));
  await expect(page.locator("dt").filter({ hasText: "Source license" }).locator("+ dd")).toHaveText(snapshot.license);
  await expect(page.locator("time")).toHaveAttribute("datetime", snapshot.fetched_at);
  await expect(page.getByRole("link", { name: "Z-Wave JS device database" })).toHaveAttribute("href", snapshot.url);
  await expect(page.getByRole("link", { name: "Open the full filtered device directory" })).toHaveAttribute("href", "/devices/?source=zwave-js");

  const examples = page.getByRole("region", { name: "Example devices" }).getByRole("link");
  await expect(examples).toHaveCount(3);
  const urls = await examples.evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
  const indexResponse = await request.get("/api/index.json");
  expect(indexResponse.ok()).toBe(true);
  const index = await indexResponse.json();
  for (const url of urls) {
    const id = url.slice("/devices/".length, -1);
    expect(index.find((record: { id: string }) => record.id === id)?.sources).toContain("zwave-js");
    expect((await request.get(url)).ok()).toBe(true);
  }
  await examples.filter({ hasText: /ZEN72/i }).click();
  await expect(page).toHaveURL(/\/devices\/zooz\/zen72\/$/);
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  expect(await sitemap.text()).toContain("<loc>https://opendevicedb.org/sources/zwave-js/</loc>");
});

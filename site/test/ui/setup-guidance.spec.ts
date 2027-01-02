import { expect, test } from "@playwright/test";

test("host software setup does not show flashing precautions", async ({ page }) => {
  await page.goto("/devices/sensirion/scd41/");
  const setup = page.getByRole("region", { name: "Get started" });
  await expect(setup.getByText("Install the software on a compatible computer or phone", { exact: false })).toBeVisible();
  await expect(setup.getByText(/stock firmware|stable power supply|void the warranty/i)).toHaveCount(0);
  await expect(setup.getByRole("link", { name: "Follow the official guide" })).toBeVisible();
});

test("firmware installation keeps flashing and mains precautions", async ({ page }) => {
  await page.goto("/devices/sonoff/s60tpf/");
  const setup = page.getByRole("region", { name: "Get started" });
  const route = setup.locator("article").filter({ hasText: "Mains voltage." });
  await expect(route.getByRole("note")).toContainText("never open it while it is plugged in");
  await expect(route.getByText("Before flashing")).toBeVisible();
  await expect(route.getByText(/stock firmware/i)).toBeVisible();
  await expect(route.getByText(/stable power supply/i)).toBeVisible();
  await expect(route.getByText(/void the warranty/i)).toBeVisible();
  await expect(route.getByRole("link", { name: "Official guide", exact: true })).toBeVisible();
  await expect(route.getByRole("link", { name: "Open the official installer" })).toHaveCount(0);
});

test("mixed routes show firmware precautions only on the firmware card", async ({ page }) => {
  await page.goto("/devices/nikon/dsc-d300/");
  const setup = page.getByRole("region", { name: "Get started" });
  const host = setup.locator("article").filter({ hasText: /Use libgphoto2/ });
  const firmware = setup.locator("article").filter({ hasText: /Install Nikon-Patch from an SD card/ });
  await expect(host.getByText(/compatible computer or phone/)).toBeVisible();
  await expect(host.getByText(/Before flashing|void the warranty/i)).toHaveCount(0);
  await expect(firmware.getByText("Before flashing")).toBeVisible();
  await expect(firmware.getByText(/void the warranty/i)).toBeVisible();
});

for (const model of ["pinephone", "pinephone-pro"]) {
  test(`older Ubuntu Touch release remains listed without a current setup route: ${model}`, async ({ page, request }) => {
    await page.goto(`/devices/pine64/${model}/`);
    await expect(page.getByRole("link", { name: /Ubuntu Touch.*older release only/ })).toHaveAttribute("href", new RegExp(`/device/${model}/release/focal$`));
    const setup = page.getByRole("region", { name: "Get started" });
    await expect(setup.getByRole("heading", { name: /Install Ubuntu Touch/ })).toHaveCount(0);
    await expect(setup.getByRole("heading", { name: /Nura\/postmarketOS/ })).toBeVisible();
    const response = await request.get(`/api/devices/pine64/${model}.json`);
    expect(response.ok()).toBe(true);
    const record = await response.json();
    expect(record.id).toBe(`pine64/${model}`);
    expect(record.projects.some((p: { name: string }) => p.name.includes("older release only"))).toBe(true);
    expect(record.install.some((r: { project: string }) => r.project === "Ubuntu Touch")).toBe(false);
    expect(record.install.some((r: { project: string }) => r.project === "Nura/postmarketOS")).toBe(true);
  });
}

test("current Ubuntu Touch installer is still listed without inferring physical opening", async ({ page }) => {
  await page.goto("/devices/fairphone/5/");
  const route = page.getByRole("region", { name: "Get started" }).locator("article").filter({ has: page.getByRole("heading", { name: "Install Ubuntu Touch" }) });
  await expect(route.getByText("Advanced setup; follow the device-specific guide")).toBeVisible();
  await expect(route.getByText("Opening, soldering or a programmer")).toHaveCount(0);
  await expect(route.getByRole("link", { name: "Open the official installer" })).toBeVisible();
});

test("hard SD-card setup is not physical opening and retains firmware precautions", async ({ page, request }) => {
  await page.goto("/devices/nikon/z8/");
  const setup = page.getByRole("region", { name: "Get started" });
  const firmware = setup.locator("article").filter({ hasText: /Install NikonFirmwarePatch from an SD card/ });
  const host = setup.locator("article").filter({ hasText: /Use libgphoto2/ });
  await expect(firmware.getByText("Advanced SD-card setup; the device stays closed")).toBeVisible();
  await expect(firmware.getByText("Opening, soldering or a programmer")).toHaveCount(0);
  await expect(firmware.getByText("Before flashing")).toBeVisible();
  await expect(firmware.getByText(/void the warranty/i)).toBeVisible();
  await expect(firmware.getByText("Partly", { exact: true })).toBeVisible();
  await expect(firmware.getByText(/Recovery is not guaranteed/)).toBeVisible();
  await expect(firmware.getByText(/C 3\.12 is not supported/)).toBeVisible();
  await expect(firmware.getByText(/withdrawn C 3\.11|accepts a downgrade/)).toHaveCount(0);
  await expect(host.getByText("Yes", { exact: true })).toBeVisible();
  const response = await request.get("/api/devices/nikon/z8.json");
  expect(response.ok()).toBe(true);
  const record = await response.json();
  const route = record.install.find((r: { project: string }) => r.project === "NikonFirmwarePatch");
  expect(route).toMatchObject({ firmware_constraints: "Stock firmware C 3.11 exactly.", brick_risk: "high", reversible: "partial", opens_device: false });
  expect(route.notes).toContain("Recovery is not guaranteed");
  await expect(host.getByText(/Before flashing|void the warranty/i)).toHaveCount(0);
});

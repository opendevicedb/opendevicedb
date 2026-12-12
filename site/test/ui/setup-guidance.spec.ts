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

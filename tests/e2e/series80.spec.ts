import { expect, test } from "@playwright/test";

test("walk from a working differential to the Birfield and reassemble", async ({ page }, info) => {
  test.skip(info.project.name === "mobile", "Desktop inspector");
  test.setTimeout(240_000);
  await page.goto("/?assembly=frontAxle&trace=front-left");
  const mode = page.getByLabel("Operating mode", { exact: true });
  // The select is present in the initial page before React attaches its
  // handler. Wait for the live animation layer, including on a cold dev build.
  const trace = page.locator("canvas[data-route]");
  const ready = (id: string) =>
    expect(trace).toHaveAttribute("data-route", id, { timeout: 80_000 });
  await ready("front-left");
  await expect(mode).toHaveValue("front-left");
  await mode.selectOption("front-locked");
  await ready("front-locked");
  await expect(mode).toHaveValue("front-locked");
  await expect(page).toHaveURL(/trace=front-locked/);
  await page.getByRole("button", { name: "Close trace", exact: true }).click();
  await expect(trace).toHaveCount(0);
  const study = page.getByRole("region", { name: "Service study" });
  const press = (name: string) => study.getByRole("button", { name, exact: true }).click();
  await study.getByRole("button", { name: /Service study/ }).click();
  await press("Reassemble");
  await press("Separate next group");
  await expect(page.locator('canvas[data-study="1"]')).toHaveCount(1);
  await study.getByLabel("Study component").selectOption("ring");
  await expect(page).toHaveURL(/component=ring/);
  await expect(study).toContainText("SA-42");
  await press("Refit previous group");
  await press("Reassemble");
  await expect(page.locator('canvas[data-study="0"]')).toHaveCount(1);
  await study.getByText("Follow the front axle").click();
  await press("Birfield");
  await expect(page).toHaveURL(/assembly=knuckle&component=race/);
  await page.getByRole("button", { name: "Animate operation", exact: true }).click();
  await ready("steer-drive");
  await expect(mode).toHaveValue("steer-drive");
});

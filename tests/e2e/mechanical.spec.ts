import { test, expect, type Page } from "@playwright/test";
function controls(page: Page) {
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const btn = (name: RegExp) => map.getByRole("button", { name });
  return {
    btn,
    group: map.getByRole("combobox", { name: "Inspect together" }),
    map,
  };
}
test.beforeEach(async ({ page }) => {
  test.setTimeout(130000);
  page.on("pageerror", (err) => {
    throw err;
  });
});
test("isolates a piston and follows the right valves and injection pipe", async ({
  page,
}) => {
  const { btn, map } = controls(page);
  await page.goto("/?assembly=engine&component=pistons");
  await expect(map.locator("canvas").first()).toBeVisible({ timeout: 35000 });
  await btn(/^Explore Engine bottom end$/).click();
  await btn(/Isolate cylinder 3/).click();
  await expect(btn(/\d+ No. 2 piston/)).toHaveCount(0);
  await btn(/\d+ No. 3 piston/).click();
  await expect(btn(/Same cylinder as.*Cylinder 3 pipe/)).toBeVisible();
  await btn(/Admits via.*No. 3 intake valve/).click();
  await expect(page).toHaveURL(/assembly=valvetrain.*cylinder=3/);
  await btn(/Back to No. 3 piston/).click();
  await btn(/Carries.*First compression rings/).click();
  await btn(/Ring groove and end gaps.*EM-98/).click();
  await expect(
    page.getByRole("dialog").getByText(/EM-99 · PDF 110/),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await btn(/All six cylinders/).click();
  await btn(/\d+ Main bearing cap/).click();
  await btn(/Main bearing clearance.*EM-91/).click();
  await expect(
    page.getByRole("dialog").getByText(/Sign in to your private garage/),
  ).toBeVisible();
});
test("traces oil pump drive gears, rotor checks and the pressure warning", async ({
  page,
}) => {
  const { btn, group } = controls(page);
  await page.goto("/?assembly=timing&focus=gears&component=pumpDrive");
  await expect(group).toHaveValue("gears");
  await expect(btn(/\d+ Toothed timing belt/)).toHaveCount(0);
  await btn(/Meshes with.*Oil pump gear/).click();
  await btn(/Turns.*Drive rotor/).click();
  await expect(page).toHaveURL(/assembly=oil&component=drive/);
  await group.selectOption("pump");
  await btn(/Oil pump rotor clearances.*LU-11/).click();
  await expect(
    page.getByRole("dialog").getByText(/RM172E · LU-11 · PDF 258/),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await group.selectOption("jets");
  await btn(/\d+ Oil pressure sender/).click();
  await btn(/Engine oil pressure.*LU-5/).click();
  await expect(
    page.getByRole("dialog").getByText(/Stop the engine immediately/),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/focus=jets/);
  await page.reload();
  await expect(group).toHaveValue("jets");
  await expect(btn(/\d+ Drive rotor/)).toHaveCount(0);
});
test("follows axle drive and distinguishes swivel and hub drag", async ({
  page,
}) => {
  const { btn, group } = controls(page);
  await page.goto("/?assembly=frontAxle&component=right");
  await btn(/Splined to.*Birfield inner race/).click();
  await group.selectOption("birfield");
  await btn(/Drives.*Six Birfield balls/).click();
  await btn(/Birfield joint wear.*SA-27/).click();
  const dialog = page.getByRole("dialog", { name: "Front axle diagnostics" });
  await expect(dialog.getByText(/RM184E · SA-27 · PDF 277/)).toBeVisible();
  await page.keyboard.press("Escape");
  await group.selectOption("pivots");
  await btn(/\d+ Upper adjusting shims/).click();
  await btn(/Steering knuckle preload.*SA-30/).click();
  await expect(dialog.getByText(/RM184E · SA-30 · PDF 280/)).toBeVisible();
  await page.keyboard.press("Escape");
  await group.selectOption("spindle");
  await btn(/\d+ Knuckle spindle/).click();
  await btn(/Carries.*Outer bearing cone/).click();
  await btn(/Wheel bearing starting force.*SA-20/).click();
  await expect(dialog.getByText(/RM184E · SA-20 · PDF 270/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
  ).resolves.toBe(true);
});
test("compares drive couplings independently of differential lock", async ({
  page,
}) => {
  const { btn, group } = controls(page);
  await page.goto("/?assembly=hub&focus=coupling&component=clutch");
  await btn(/^Variants/).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Front hub type")
    .selectOption({ label: "Fixed drive flange" });
  await dialog
    .getByLabel("Front differential")
    .selectOption({ label: "Four-pinion locking" });
  await dialog.getByRole("button", { name: "Return to the model" }).click();
  await expect(group).toHaveValue("coupling");
  await expect(btn(/\d+ Free-wheel selector/)).toHaveCount(0);
  await expect(btn(/\d+ Fixed drive flange/)).toBeVisible();
  await expect(page).not.toHaveURL(/component=clutch/);
  await btn(/\d+ Fixed drive flange/).click();
  await btn(/Fixed flange retention.*SA-21/).click();
  await expect(dialog.getByText(/RM184E · SA-21 · PDF 271/)).toBeVisible();
});

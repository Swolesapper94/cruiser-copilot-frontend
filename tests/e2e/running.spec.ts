import { test, expect, type Page } from "@playwright/test";

async function explore(page: Page, path: string) {
  test.setTimeout(150_000);
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.goto("/?assembly=" + path);
  const map = page.getByRole("region", { name: "Live vehicle map" });
  await expect(map.locator("canvas").first()).toBeVisible({ timeout: 45000 });
  const btn = (name: RegExp) => map.getByRole("button", { name });
  const dialog = page.getByRole("dialog");
  return {
    btn,
    dialog,
    focus: map.getByRole("combobox", { name: "Inspect together" }),
  };
}
test("follows the leading arm and withholds both caster rows on a lift", async ({
  page,
}) => {
  const { btn, dialog, focus } = await explore(
    page,
    "frontRide&focus=leading&component=axleEyes",
  );
  await expect(focus).toHaveValue("leading");
  await btn(/Pressed into.*Leading arm/).click();
  await btn(/Caster for listed tyre sizes.*SA-4/).click();
  await expect(
    dialog.getByText(/in Variants to compare the private values/),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await btn(/^Variants/).click();
  await dialog.getByLabel("Suspension height").selectOption("1");
  await dialog.getByRole("button", { name: "Return to the model" }).click();
  await expect(btn(/Caster for.*SA-4/)).toHaveCount(0);
  await focus.selectOption("bar");
  await btn(/^Removed$/).click();
  await expect(focus).toHaveValue("");
  await expect(btn(/\d+ Front stabilizer bar/)).toHaveCount(0);
});
test("links the rear spring saddle to the brake load valve", async ({
  page,
}) => {
  const { btn, dialog } = await explore(page, "rearRide&component=seat");
  await btn(/Moves with.*Axle shackle bracket/).click();
  await expect(page).toHaveURL(/assembly=bias&component=axle/);
  await btn(/Load spring and shackle travel.*BR-66/).click();
  await expect(dialog.getByText(/RM184E · BR-66 · PDF 474/)).toBeVisible();
});
test("compares the hydraulic pump and progressive assist control circuit", async ({
  page,
}) => {
  const { btn, dialog, focus } = await explore(
    page,
    "steerPump&focus=vane&component=cam",
  );
  await btn(/Guides.*Vane plates/).click();
  await btn(/HDJ steering supply pressure.*SR-35/).click();
  await expect(
    dialog.getByText(/in Variants to compare the private values/),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await btn(/Explore Steering gear/).click();
  await btn(/^PPS$/).click();
  await focus.selectOption("pps");
  await btn(/\d+ PPS control solenoid/).click();
  await expect(btn(/PPS coil and speed signal/)).toBeVisible();
  await btn(/Commanded by.*PPS controller/).click();
  await btn(/^Standard$/).click();
  await expect(focus).toHaveValue("");
  await expect(btn(/\d+ PPS control solenoid/)).toHaveCount(0);
  await expect(page).not.toHaveURL(/component=ecu/);
});
test("reaches the tandem booster through the vacuum hose", async ({ page }) => {
  const { btn, dialog } = await explore(page, "vacuum&component=check");
  await btn(/Draws from.*Vacuum hose/).click();
  await btn(/Evacuates.*Booster valve body/).click();
  await expect(page).toHaveURL(/assembly=pedal&component=valve/);
  await btn(/Booster operation and retention/).click();
  await expect(dialog.getByText(/Brake specialist only/)).toBeVisible();
});
test("links a front piston to the correct pad market", async ({ page }) => {
  const { btn, dialog } = await explore(
    page,
    "frontBrake&focus=pistons&component=in1",
  );
  await btn(/Applies.*Inboard pad/).click();
  await btn(/^Australia$/).click();
  await expect(btn(/Other-market front pad limit/)).toHaveCount(0);
  await btn(/Australian front pad limit/).click();
  await expect(
    dialog.getByText(/in Variants to compare the private values/),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await btn(/^Other markets$/).click();
  await expect(btn(/Other-market front pad limit/)).toBeVisible();
  await expect(btn(/Australian front pad limit/)).toHaveCount(0);
  await expect(
    page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
  ).resolves.toBe(true);
});
test("separates parking shoes from the hydraulic service drum", async ({
  page,
}) => {
  const { btn, focus } = await explore(
    page,
    "rearDisc&focus=park&component=shoes",
  );
  await expect(btn(/Parking drum and shoe inspection/)).toBeVisible();
  await btn(/Grip.*Parking drum inside rotor/).click();
  await btn(/^Drum$/).click();
  await expect(page).toHaveURL(/assembly=rearDrum/);
  await focus.selectOption("cylinder");
  await btn(/\d+ Piston cups/).click();
  await btn(/Seal.*Wheel cylinder pistons/).click();
  await expect(btn(/Drum wheel cylinder integrity/)).toBeVisible();
  await expect(btn(/Parking drum and shoe inspection/)).toHaveCount(0);
  await btn(/^Disc$/).click();
  await expect(page).toHaveURL(/assembly=rearDisc/);
  await expect(focus).toHaveValue("");
});

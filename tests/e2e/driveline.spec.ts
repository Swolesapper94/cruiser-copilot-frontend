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
test("traces first gear and requires the correct manual before comparing the ring gap", async ({
  page,
}) => {
  const { btn, dialog, focus } = await explore(
    page,
    "manual&focus=synchro&component=first",
  );
  await expect(focus).toHaveValue("synchro");
  await btn(/Seats.*First synchro set/).click();
  await btn(/H151F synchro braking and gap.*MT-33/).click();
  await expect(dialog.getByText(/RM184E · MT-33 · PDF 77/)).toBeVisible();
  await expect(
    dialog.getByText(/in Variants to compare the private values/),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await btn(/^Variants/).click();
  await dialog.getByLabel("Manual gearbox code").selectOption("1");
  await dialog.getByRole("button", { name: "Return to the model" }).click();
  await expect(btn(/H151F synchro braking and gap/)).toHaveCount(0);
  await btn(/Located by.*No. 1 clutch hub/).click();
  await btn(/Splined to.*Mainshaft/).click();
  await btn(/Drives.*Transfer input shaft/).click();
  await expect(page).toHaveURL(/assembly=transfer&component=input/);
  await expect(btn(/Receives manual drive/)).toBeVisible();
  await expect(btn(/Receives automatic drive/)).toHaveCount(0);
});
test("separates converter lock-up from the automatic forward clutch", async ({
  page,
}) => {
  const { btn, dialog, focus } = await explore(
    page,
    "automatic&focus=converter&component=lockup",
  );
  await expect(btn(/Clamps to.*Converter cover/)).toBeVisible();
  await btn(/Couples to.*Turbine input shaft/).click();
  await btn(/Turns.*Overdrive planets/).click();
  await focus.selectOption("overdrive");
  await btn(/Drive.*O\/D annulus/).click();
  await btn(/Feeds.*Front clutch/).click();
  await btn(/^Variants/).click();
  await dialog.getByLabel("Automatic gearbox version").selectOption("0");
  await dialog.getByRole("button", { name: "Return to the model" }).click();
  await btn(/Drive and reverse time lag.*AT-15/).click();
  await expect(dialog.getByText(/RM184E · AT-15 · PDF 115/)).toBeVisible();
  await expect(
    dialog.getByText(/Sign in to your private garage/),
  ).toBeVisible();
});
test("switches between the two transfer layouts and follows centre motor feedback", async ({
  page,
}) => {
  const { btn, dialog, focus } = await explore(
    page,
    "transfer&focus=split&component=centre",
  );
  await btn(/^HF1A$/).click();
  await expect(btn(/\d+ HF2A · Centre lock sleeve/)).toHaveCount(0);
  await expect(btn(/\d+ HF1A · 2WD/)).toBeVisible();
  await expect(page).not.toHaveURL(/component=centre/);
  await btn(/^HF2A$/).click();
  await expect(focus).toHaveValue("split");
  await expect(btn(/\d+ HF1A · 2WD/)).toHaveCount(0);
  await btn(/\d+ HF2A · Centre lock sleeve/).click();
  await btn(/Moved by.*No. 2 fork/).click();
  await btn(/Moved by.*Transfer motor actuator/).click();
  await btn(/Centre lock relay and motor.*TF-89/).click();
  await expect(dialog.getByText(/RM184E · TF-91 · PDF 240/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
  ).resolves.toBe(true);
});
test("isolates rear carrier alternatives and traces the sleeve to switch feedback", async ({
  page,
}) => {
  const { btn, dialog, focus } = await explore(page, "rearDiff&component=ring");
  await btn(/^LSD$/).click();
  await expect(btn(/\d+ Threaded adjusters/)).toBeVisible();
  await expect(btn(/\d+ Locker plate washers/)).toHaveCount(0);
  await focus.selectOption("lsd");
  await btn(/\d+ LSD · Clutch plates/).click();
  await btn(/LSD friction and spring stack.*SA-129/).click();
  await expect(dialog.getByText(/RM184E · SA-131 · PDF 381/)).toBeVisible();
  await page.keyboard.press("Escape");
  await btn(/^Locker$/).click();
  await expect(focus).toHaveValue("");
  await expect(btn(/\d+ Threaded adjusters/)).toHaveCount(0);
  await expect(btn(/\d+ Locker plate washers/)).toBeVisible();
  await btn(/\d+ Locker · Dog sleeve/).click();
  await btn(/Shifted by.*Shift fork/).click();
  await btn(/Indicated by.*Rear indicator switch/).click();
  await expect(page).toHaveURL(/assembly=locks&component=rearSwitch/);
  await btn(/Rear actuator and fork travel.*SA-121/).click();
  await expect(dialog.getByText(/RM184E · SA-141 · PDF 391/)).toBeVisible();
});

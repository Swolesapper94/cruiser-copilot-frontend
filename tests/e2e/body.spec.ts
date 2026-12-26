import { test, expect, type Page } from "@playwright/test";
test.use({ actionTimeout: 20_000 });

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
test("follows stop and tail paths to a shared return and switches circuits", async ({
  page,
}) => {
  const { btn } = await explore(page, "bodyLamps&component=stop");
  const trace = page.getByRole("combobox", { name: "Trace a circuit" });
  await trace.selectOption({ label: "Brake lights" });
  const compare = page.getByRole("combobox", { name: "Compare shared parts" });
  await compare.selectOption({ label: "Tail lights" });
  await btn(/^Shared part · Rear lighting return/).click();
  await expect(page).toHaveURL(/assembly=earth&component=rear/);
  await btn(/^Follow Tail lights/).click();
  await expect(trace).toHaveValue("Tail lights");
  await btn(/^Previous connection · Rear lamp connector/).click();
  await expect(page).toHaveURL(/assembly=bodyLamps&component=plug/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBeTruthy();
});
test("keeps beam switching independent of headlamp shape", async ({ page }) => {
  const { btn } = await explore(page, "headlamp&component=aero");
  await btn(/^Quad$/).click();
  await expect(btn(/\d+ Aero lens/)).toHaveCount(0);
  await btn(/\d+ Inboard high beam unit/).click();
  await btn(/^Explore Combination switch and relays/).click();
  await btn(/^Relay$/).click();
  const trace = page.getByRole("combobox", { name: "Trace a circuit" });
  await expect(
    trace.locator("option", { hasText: "Headlights · direct selection" }),
  ).toHaveCount(0);
  await trace.selectOption({ label: "Headlights · dimmer relay" });
  await btn(/^Step 4 · Headlamp socket/).click();
  await expect(page).toHaveURL(/assembly=headlamp&component=plug/);
  await expect(btn(/^Quad$/)).toHaveAttribute("aria-pressed", "true");
});
test("gates diesel speed pickup and drops the non-fitted dial", async ({
  page,
}) => {
  const { btn, dialog } = await explore(page, "meters&component=pickup");
  await btn(/Diesel speed pickup resistance.*BE-56/).click();
  await expect(dialog.getByText(/RM184E · BE-56 · PDF 609/)).toBeVisible();
  await expect(
    dialog.getByText(/in Variants to compare the private values/),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await btn(/^No tach$/).click();
  await expect(btn(/\d+ Diesel speed pickup/)).toHaveCount(0);
  await expect(btn(/\d+ Non-tachometer insert/)).toBeVisible();
});
test("switches rear door and park logic independently of the front sweep", async ({
  page,
}) => {
  const { btn } = await explore(page, "wash&component=rear");
  await btn(/^Swing$/).click();
  await expect(btn(/\d+ Lift-up rear motor/)).toHaveCount(0);
  await btn(/\d+ Swing door right motor/).click();
  await expect(btn(/Swing-door motor sequence.*BE-39/)).toBeVisible();
  await expect(btn(/Lift-up rear interval relay/)).toHaveCount(0);
});
test("separates dual cooling from rear heat and removes its inspection subset", async ({
  page,
}) => {
  const { btn, focus, dialog } = await explore(
    page,
    "cooler&focus=back&component=rear",
  );
  await expect(focus).toHaveValue("back");
  await btn(/^Single$/).click();
  await expect(focus).toHaveValue("");
  await expect(btn(/\d+ Rear evaporator/)).toHaveCount(0);
  await btn(/^Variants/).click();
  await dialog
    .getByRole("combobox", { name: /Rear heating/ })
    .selectOption("1");
  await dialog.getByRole("button", { name: "Return to the model" }).click();
  const trace = page.getByRole("combobox", { name: "Trace a circuit" });
  await expect(
    trace.locator("option", { hasText: "Rear refrigerant branch" }),
  ).toHaveCount(0);
  await trace.selectOption({ label: "Rear heater" });
  await btn(/^Step 2 · Rear heater matrix/).click();
  await expect(page).toHaveURL(/assembly=heater&component=rear/);
});
test("reaches the protected room sensor reference and alternative lever layout", async ({
  page,
}) => {
  const { btn, dialog, focus } = await explore(
    page,
    "climate&focus=temp&component=room",
  );
  await btn(/Room sensor resistance.*AC-75/).click();
  await expect(dialog.getByText(/RM184E · AC-75 · PDF 946/)).toBeVisible();
  await page.keyboard.press("Escape");
  await btn(/^Lever$/).click();
  await expect(focus).toHaveValue("");
  await expect(btn(/\d+ Room temperature sensor/)).toHaveCount(0);
  await expect(btn(/\d+ Bowden cables/)).toBeVisible();
});
test("separates glass heating from the door drive", async ({ page }) => {
  const { btn, dialog } = await explore(page, "accessory&component=grid");
  await btn(/Defogger timer interval.*BE-71/).click();
  await expect(dialog.getByText(/RM184E · BE-72 · PDF 625/)).toBeVisible();
  await page.keyboard.press("Escape");
  await btn(/^Explore Power door equipment/).click();
  await btn(/^Manual$/).click();
  await expect(btn(/\d+ Window motor/)).toHaveCount(0);
  await expect(btn(/\d+ Mirror actuator/)).toBeVisible();
});

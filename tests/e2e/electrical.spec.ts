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
test("follows the changeover circuit and clears it on a conventional starter", async ({
  page,
}) => {
  const { btn } = await explore(page, "startControl&component=neutral");
  await btn(/^24 V switch$/).click();
  const trace = page.getByRole("combobox", { name: "Trace a circuit" });
  await trace.selectOption({ label: "Changeover command" });
  await expect(page).toHaveURL(/assembly=distribution&component=gauge/);
  await btn(/^Next connection · Timer harness connector/).click();
  await expect(page).toHaveURL(/assembly=changeover&component=socket/);
  await btn(/^Next connection · Voltage converter timer/).click();
  await expect(btn(/Switchover timer signals.*ST-28/)).toBeVisible();
  await btn(/^12 V$/).click();
  await expect(
    trace.locator("option", { hasText: "Changeover command" }),
  ).toHaveCount(0);
});
test("selects the correct starter bench reference and follows the reduction train", async ({
  page,
}) => {
  const { btn, dialog } = await explore(
    page,
    "starter&focus=armature&component=armature",
  );
  await btn(/^24 V switch$/).click();
  await expect(btn(/12 V starter no-load/)).toHaveCount(0);
  await btn(/24 V starter no-load current.*ST-25/).click();
  await expect(dialog.getByText(/RM172E · ST-25 · PDF 293/)).toBeVisible();
  await page.keyboard.press("Escape");
  await btn(/Drives.*Idler gear/).click();
  await expect(page).toHaveURL(/component=idler/);
});
test("compares alternator brush holders independently from starter voltage", async ({
  page,
}) => {
  const { btn, dialog } = await explore(
    page,
    "alternator&focus=brush&component=brushA",
  );
  await btn(/^Type B$/).click();
  await expect(btn(/\d+ Type A brush cartridge/)).toHaveCount(0);
  await btn(/\d+ Type B carbon brushes/).click();
  await btn(/Alternator brush projection.*CH-13/).click();
  await expect(dialog.getByText(/RM172E · CH-13 · PDF 311/)).toBeVisible();
  await page.keyboard.press("Escape");
  await btn(/^Variants/).click();
  await dialog.getByLabel("Starting circuit").selectOption("1");
  await dialog.getByLabel("Alternator voltage").selectOption("0");
  await dialog.getByRole("button", { name: "Return to the model" }).click();
  await btn(/\d+ IC regulator/).click();
  await expect(btn(/12 V regulated output/)).toBeVisible();
  await expect(btn(/24 V regulated output/)).toHaveCount(0);
});
test("removes the Super Glow branch on a fixed-delay timer", async ({
  page,
}) => {
  const { btn, dialog, focus } = await explore(
    page,
    "preheat&focus=super&component=sensor",
  );
  await btn(/^Fixed delay$/).click();
  await expect(focus).toHaveValue("");
  await btn(/\d+ Fixed-delay timer/).click();
  await btn(/Fixed-delay lamp and heater intervals.*ST-9/).click();
  await expect(dialog.getByText(/RM172E · ST-9 · PDF 277/)).toBeVisible();
});
test("keeps cylinder identity from the glow bank to the injection pipes", async ({
  page,
}) => {
  const { btn } = await explore(page, "glow&focus=bank&component=plug4");
  await btn(/Same cylinder as.*Cylinder 4 pipe/).click();
  await expect(page).toHaveURL(/assembly=pipes&component=line4/);
});
test("opens terminal retention and traces the mating half of the connector", async ({
  page,
}) => {
  const { btn, dialog } = await explore(
    page,
    "harness&focus=connector&component=terminal",
  );
  await btn(/Connector face and terminal retention.*BE-2/).click();
  await expect(dialog.getByText(/RM184E · BE-2/)).toBeVisible();
  await page.keyboard.press("Escape");
  await btn(/Receive.*Mating connector and pins/).click();
  await expect(page).toHaveURL(/component=mate/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBeTruthy();
});

test("traces a regulator terminal into its existing exploded component", async ({page}) => {
  const {btn,dialog} = await explore(page,"alternator&component=lamp");
  await btn(/^Wiring diagrams$/).click();
  await dialog.getByLabel("Wiring branch").selectOption("lamp");
  await dialog.getByText(/Terminals & checks/).click();
  await dialog.getByLabel("Terminal reference").selectOption("regulator");
  await dialog.getByRole("button",{name:/S Battery sense/}).click();
  await expect(dialog.getByText("S sense terminal · S",{exact:true})).toBeVisible();
  await dialog.getByRole("button",{name:/Locate in 3D/}).click();
  await expect(page).toHaveURL(/assembly=alternator&component=sense/);
});

import { test, expect, type Page } from "@playwright/test";
async function setup(page: Page) {
  test.setTimeout(200000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (
      /api\/(garage\/(files|reference|library)|sessions)/.test(r.url()) ||
      (/api\/garage/.test(r.url()) && r.method() === "POST")
    )
      errors.push("Unexpected private request or case write");
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const dialog = page.getByRole("dialog", { name: "Virtual multimeter" });
  const btn = (name: string) =>
    dialog.getByRole("button", { name, exact: true });
  const read = dialog.getByRole("status", { name: "Meter reading" });
  const choose = dialog.getByLabel("Test station");
  const pin = (n: string) => btn("Terminal " + n).click();
  return { dialog, btn, read, choose, pin, errors };
}

test("3D leads distinguish a failed coil, stuck contacts and contacts that cannot close", async ({
  page,
}) => {
  const { dialog, btn, read, choose, pin, errors } = await setup(page);
  await page.goto("/?assembly=startControl&component=plug12&view=meter");
  await expect(choose).toHaveValue("starter12", { timeout: 90000 });
  await btn("Diagram").click();
  const diagram = page.getByRole("dialog", { name: "Wiring diagrams" });
  await expect(diagram.getByLabel("Wiring branch")).toHaveValue("relay");
  await diagram.getByRole("button", { name: "Test on bench" }).click();
  await expect(choose).toHaveValue("starter12");
  await btn("Blind fault").click();
  await expect(choose).toBeDisabled();
  await expect(dialog.getByText("Expected on a healthy part")).toHaveCount(0);
  await expect(btn("Check diagnosis")).toBeDisabled();
  await pin("ST");
  await pin("E");
  const open = (await read.innerText()).includes("Open");
  await btn("Log").click();
  await btn("Coil on").click();
  await expect(read).toContainText("blocked");
  await pin("B");
  await pin("MG");
  const failed = (await read.innerText()).includes("Open");
  await btn("Coil off").click();
  const stuck = (await read.innerText()).includes("Continuity");
  expect(stuck).toEqual(!failed);
  const index = open ? 0 : failed ? 1 : 2;
  const guess = dialog.getByLabel("Electrical diagnosis");
  await guess.selectOption(String((index + 1) % 3));
  await btn("Check diagnosis").click();
  await expect(dialog).toContainText("Try another test");
  await guess.selectOption(String(index));
  await btn("Check diagnosis").click();
  await expect(dialog).toContainText("Correct diagnosis");
  await btn("Test & ontology").click();
  const orbit = page.getByRole("dialog", { name: "Component ontology" });
  await expect(orbit).toContainText("Conventional starter relay");
  await orbit.getByRole("button", { name: "Close ontology" }).click();
  await expect(dialog).toContainText("Correct diagnosis");
  await btn("Next fault").click();
  await expect(dialog).not.toContainText("Bench log");
  await btn("Reveal").click();
  await btn("End case").click();
  await expect(read).toContainText("Place the black lead");
  expect(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(
    true,
  );
  expect(errors).toEqual([]);
});
test("practice menu opens rotor checks and timer feed readings are switch and pin specific", async ({
  page,
}) => {
  const { dialog, btn, read, choose, pin, errors } = await setup(page);
  await page.goto("/garage");
  await page.getByRole("button", { name: "Practice", exact: true }).click();
  await page
    .getByRole("link", { name: "Virtual multimeter", exact: true })
    .click();
  await expect(choose).toHaveValue("rotor12", { timeout: 90000 });
  await pin("Ring A");
  await pin("Ring B");
  await expect(read).toContainText("Continuity");
  await btn("Rotate part left").click();
  await pin("Rotor");
  await expect(read).toContainText("Open");
  await choose.selectOption("superTimer");
  await pin("Ground");
  await pin("4");
  await expect(read).toContainText("No voltage");
  await btn("Key on").click();
  await expect(read).toContainText("Battery voltage");
  await btn("Start").click();
  await expect(read).toContainText("No documented check");
  await btn("Red lead").click();
  await pin("11");
  await expect(read).toContainText("Battery voltage");
  await btn("Ω").click();
  await expect(read).toContainText("blocked");
  await choose.selectOption("delayTimer");
  await expect(btn("Terminal 11")).toHaveCount(0);
  await expect(read).toContainText("Place the black lead");
  await choose.selectOption("resistor");
  await btn("Diagram").click();
  const diagram = page.getByRole("dialog", { name: "Wiring diagrams" });
  await expect(diagram.getByLabel("Wiring branch")).toHaveValue(
    "super-resistor",
  );
  await diagram.getByRole("button", { name: "Test on bench" }).click();
  await expect(choose).toHaveValue("resistor");
  await btn("Close multimeter").click();
  await expect(dialog).toHaveCount(0);
  await expect(page).not.toHaveURL(/view=meter/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});

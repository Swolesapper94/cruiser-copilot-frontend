import { expect, test } from "@playwright/test";

test("opens a two-stage section, follows the spring to its test, and distinguishes the capsule shim", async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error" && /shader|WebGL|three\./i.test(e.text()))
      errors.push(e.text());
  });
  await page.goto("/?assembly=injectors&view=cutaway");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const button = (name: string | RegExp) =>
    map.getByRole("button", { name, exact: typeof name === "string" });
  const heading = (name: string) =>
    map.getByRole("heading", { name, exact: true });
  const dialog = page.getByRole("dialog", { name: "Fuel system diagnostics" });
  await expect(map.locator("canvas").first()).toBeVisible({ timeout: 30000 });
  await expect(button("Cutaway")).toHaveAttribute("aria-pressed", "true");
  await map.getByText(/Parts catalogue · 22-01/).click();
  const photo = map.getByRole("link", { name: /PartSouq · 23600-17010/ });
  await expect(photo).toHaveAttribute(
    "href",
    "https://partsouq.com/en/search/all?q=2360017010",
  );
  await expect(photo).toHaveAttribute("rel", "noreferrer");
  await button(/07 No. 1 pressure spring/).click();
  await expect(page).toHaveURL(/view=cutaway/);
  await button(/Preloaded by.*Spring shim/).click();
  await expect(heading("Spring shim")).toBeVisible();
  await button(/No. 1 opening pressure.*FU-/).click();
  await expect(
    dialog.getByRole("heading", { name: "No. 1 opening pressure" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await button(/Seats against.*Capsule subassembly/).click();
  await button(/Positioned by.*Capsule shim/).click();
  await expect(heading("Capsule shim")).toBeVisible();
  await button(/Needle pre-lift.*FU-/).click();
  await expect(
    dialog.getByRole("heading", { name: "Needle pre-lift" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await button("Inspect Capsule shim").click();
  await button("Back to assembly").click();
  await expect(button("Cutaway")).toHaveAttribute("aria-pressed", "true");
  await button("Explode components").click();
  await expect(map.getByLabel("Assembly separation")).toHaveValue("100");
  await button("Assemble components").click();
  await expect(page).toHaveURL(/view=assembled/);
  await button("Cutaway").click();
  await expect(page).toHaveURL(/view=cutaway/);
  await button(/Variants/).click();
  await dialog
    .getByLabel("Japanese model code")
    .selectOption({ label: "HDJ81V-RNPEX" });
  await dialog.getByLabel("Production month").fill("1992-08");
  await expect(dialog.getByText("23661-17030")).toBeVisible();
  await dialog.getByLabel("Production month").fill("1992-10");
  await expect(dialog.getByText("23661-17031")).toBeVisible();
  await dialog.getByLabel("Nozzle history").selectOption("2");
  await expect(dialog.getByText("23661-17031")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Return to the model" }).click();
  await expect(map.getByText(/two-stage injector is unverified/)).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});

test("walks from the filter casing to the element, through pipe supports, and from the door to the mirror", async ({
  page,
}) => {
  test.setTimeout(115000);
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const click = (name: RegExp) => map.getByRole("button", { name }).click();
  await page.goto("/?assembly=filter&component=can");
  await click(/Contains.*Filter media/);
  await expect(page).toHaveURL(/component=media/);
  await click(/Element seating and restriction.*FU-/);
  await expect(
    page
      .getByRole("dialog")
      .getByRole("heading", { name: "Element seating and restriction" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.goto("/?assembly=pipes&component=line3");
  await click(/Supported by.*Injection pipe clamps/);
  await click(/Support.*Cylinder 4 pipe/);
  await expect(page).toHaveURL(/component=line4/);
  await page.goto("/?assembly=cabin&component=frontDoors");
  await click(/Carry.*Mirrors/);
  await expect(page).toHaveURL(/component=mirrors/);
  await map.getByText(/Parts catalogue · 87-01/).click();
  await expect(
    map.getByRole("link", { name: /ToyoDIY group 87-01/ }),
  ).toHaveAttribute("href", /RNPEX_8701.html$/);
  await click(/Back to Front door panels/);
  await expect(page).toHaveURL(/component=frontDoors/);
});

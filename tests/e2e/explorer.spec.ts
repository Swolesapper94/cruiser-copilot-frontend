import { expect, test } from "@playwright/test";
test("explores the truck, isolates a pump and carries the observed symptom into diagnosis", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  await expect(map.locator("canvas")).toBeVisible({ timeout: 15000 });
  await page.getByLabel("Assemble truck").click();
  await expect(page.getByLabel("Assembly separation")).toHaveValue("0");
  await map.locator("canvas").click();
  await expect(
    page.getByRole("button", { name: "Isolate assembly" }),
  ).toBeVisible();
  await page.getByLabel("Explode truck").click();
  await page.getByLabel("Search assemblies").fill("pump");
  await page
    .getByRole("button", { name: "Injection pump", exact: true })
    .click();
  await page.getByRole("button", { name: "Isolate assembly" }).click();
  await page.getByLabel("Explode components").click();
  await expect(page.getByLabel("Assembly separation")).toHaveValue("100");
  await page.getByLabel("Vehicle model").selectOption("HDJ80");
  await page.getByLabel("Observed symptom").selectOption("Hard to start");
  await page.getByRole("button", { name: /Diagnose HDJ80/ }).click();
  await expect(
    page
      .getByRole("region", { name: "Current question" })
      .getByRole("heading", { name: /crank at normal speed/ }),
  ).toBeVisible({ timeout: 15000 });
  await expect(
    page.getByRole("button", { name: "Injection pump", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("follows pump mechanism links, reads FU locators and checks the HDJ81V production break", async ({
  page,
}) => {
  test.setTimeout(75000);
  await page.goto("/?assembly=pump");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  await expect(map.locator("canvas")).toBeVisible({ timeout: 15000 });
  await map.getByRole("button", { name: /04 Roller ring/ }).click();
  await expect(map.getByText(/Four rollers support/)).toBeVisible();
  await map.getByText(/RM172E · FU-51/).click();
  await expect(map.getByText("FU-51 · PDF page 190")).toBeVisible();
  await map
    .getByRole("button", { name: /Positioned by.*Hydraulic timer/ })
    .click();
  await expect(
    map.getByRole("heading", { name: "Hydraulic timer" }),
  ).toBeVisible();
  await map.getByRole("button", { name: /07 Distributive head/ }).click();
  await map.getByRole("button", { name: /Inspect Distributive head/ }).click();
  for (const letter of "ABCDEF")
    await expect(map.getByText(letter, { exact: true })).toBeVisible();
  await map.getByRole("button", { name: "Back to pump" }).click();
  await map.getByText("HDJ81V pump lookup").click();
  await map.getByLabel("Model code").selectOption("HDJ81V-RNPEX");
  await map.getByLabel("Build month").fill("1992-07");
  await expect(map.getByText(/1990-01 to 1992-07/)).toBeVisible();
  await map.getByLabel("Build month").fill("1992-08");
  await expect(map.getByText(/1992-08 to 1994-12/)).toBeVisible();
  await expect(map.getByRole("link", { name: /ToyoDIY/ })).toHaveAttribute(
    "href",
    /RNPEX_2202\.3\.html$/,
  );
  await map.getByLabel("Build month").fill("1995-01");
  await expect(map.getByText(/No supported entry/)).toBeVisible();
  await expect(map.getByLabel("Vehicle model")).toHaveValue("");
  await map.getByLabel("Vehicle model").selectOption("HDJ81V");
  await map.getByLabel("Observed symptom").selectOption("Will not start");
  await map.getByRole("button", { name: /Diagnose HDJ81V/ }).click();
  await expect(page.getByText(/80 Series · 1HD-T HDJ81V/)).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Viewed component: Distributive head/ }),
  ).toBeVisible();
});

test("keeps the pump explorable without metadata", async ({ page }) => {
  await page.route("**/api/assemblies/1hd-t/injection-pump", (route) =>
    route.abort(),
  );
  await page.goto("/?assembly=pump");
  await expect(
    page.getByText(/Manual links and catalogue unavailable/),
  ).toBeVisible();
  await page.getByRole("button", { name: /06 Plunger/ }).click();
  await expect(
    page.getByRole("heading", { name: "Plunger & spill ring" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Show whole truck" }).click();
  await expect(page.getByLabel("Search assemblies")).toBeVisible();
});

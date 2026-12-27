import { expect, test, type Page } from "@playwright/test";
async function review(page: Page) {
  test.setTimeout(150000);
  const issues: string[] = [];
  page.on("pageerror", () => issues.push("Page error"));
  page.on("request", (request) => {
    if (
      request.url().includes("/api/") &&
      !["GET", "HEAD", "OPTIONS"].includes(request.method())
    )
      issues.push("Unexpected write");
  });
  await page.goto("/?assembly=injectors&component=holder");
  await page.getByRole("button", { name: "Review service work" }).click();
  const desk = page.getByRole("dialog", { name: "Service plan" });
  const btn = (name: string) => desk.getByRole("button", { name, exact: true });
  const panel = desk.getByRole("region", { name: "Parts sourcing" });
  const check = async () => {
    expect(issues).toEqual([]);
    expect(
      await desk.evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
    ).toBeTruthy();
    expect(
      await page.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
    ).not.toContain("SyntheticSupply");
  };
  return { desk, panel, btn, check };
}
test("combined job is reversible and the fictional calculator cannot enter the truck draft", async ({
  page,
}) => {
  const { desk, panel, btn, check } = await review(page);
  await btn("C2").click();
  await btn("Fuel filter").click();
  await desk.getByLabel("Transfer warning switch").selectOption("yes");
  await btn("Parts").click();
  const initial = await panel.innerText();
  await expect(panel.getByText("On hold", { exact: true })).toBeVisible();
  await btn("Scope").click();
  await btn("C5").click();
  await btn("Parts").click();
  await expect(panel.getByText("Holder set · required · 2")).toBeVisible();
  await expect(panel.getByText("Hollow bolt · unresolved · 6")).toBeVisible();
  await expect(panel.getByText("Return gasket · required · 12")).toBeVisible();
  await btn("Try seal example").click();
  await expect(panel.getByText(/Example landed cost · \$66.00/)).toBeVisible();
  await expect(panel.getByText(/25% margin · 33.33% markup/)).toBeVisible();
  await panel.getByLabel("Example kit").selectOption("0");
  await expect(panel.getByText(/Example landed cost · \$42.00/)).toBeVisible();
  await expect(panel.getByText("On hold", { exact: true })).toBeVisible();
  await btn("Hide example").click();
  await btn("Scope").click();
  await btn("C5").click();
  await btn("Parts").click();
  expect(await panel.innerText()).toBe(initial);
  await btn("Scope").click();
  await btn("All holders").click();
  await btn("Parts").click();
  await expect(panel.getByText("Holder set · required · 6")).toBeVisible();
  await btn("Scope").click();
  await btn("Clear plan").click();
  await btn("Parts").click();
  await expect(panel).toHaveCount(0);
  await check();
});
test("document a filter application and compare dated private manual offers without saving or inferring stock", async ({
  page,
}) => {
  const { desk, panel, btn, check } = await review(page);
  await btn("Fuel filter").click();
  await desk.getByLabel("Filter head comparison").selectOption("standard");
  await desk.getByLabel("Transfer warning switch").selectOption("no");
  await btn("Parts").click();
  const label = (name: string) => panel.getByLabel(name, { exact: true });
  await label("Pricing date").fill("2026-01-14");
  await btn("Add fitment").click();
  await panel
    .getByRole("combobox", { name: "Replacement site", exact: true })
    .selectOption("filter.can@filter head");
  for (const [name, value] of Object.entries({
    Manufacturer: "Test maker",
    "Part revision": "Demo",
    "Original part number": "SIM-101",
    "Applicable from": "1991-01",
    "Through month": "1993-01",
    "Document and locator": "Fictional bulletin",
    "Equipment inspection reference": "Synthetic comparison",
  }))
    await label(name).fill(value);
  await btn("Apply evidence").click();
  await btn("Add offer").click();
  await panel
    .getByRole("combobox", { name: "Matched part", exact: true })
    .selectOption({ index: 1 });
  for (const [name, value] of Object.entries({
    Supplier: "SyntheticSupply",
    SKU: "Example",
    "Listing or quote reference": "Synthetic offer",
    Observed: "2026-01-01",
    "Valid through": "2026-01-31",
    "Price per pack": "9",
    "Units per pack": "3",
    "Minimum packs": "1",
    "Shipment reference": "Box",
    Freight: "6",
    Tax: "0",
    Fees: "0",
  }))
    await label(name).fill(value);
  await btn("Save offer in draft").click();
  await expect(panel.getByText("On hold", { exact: true })).toBeVisible();
  await panel
    .getByRole("combobox", { name: "Selected offer for SIM-101", exact: true })
    .selectOption({ index: 1 });
  await expect(panel.getByText("$15.00", { exact: true })).toBeVisible();
  await expect(
    panel.getByText(/Stock unknown.*Lead time unknown/),
  ).toBeVisible();
  await label("Pricing date").fill("2026-02-01");
  await expect(panel.getByText("On hold", { exact: true })).toBeVisible();
  await expect(
    panel.getByText("Stale offer", { exact: true }).last(),
  ).toBeVisible();
  await label("Sourcing packet").setInputFiles({
    name: "test.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":"bad"}'),
  });
  await expect(panel.getByText(/Invalid sourcing packet/)).toBeVisible();
  await check();
  await btn("Clear sourcing").click();
  await expect(panel.getByText(/SIM-101/)).toHaveCount(0);
});

test("a sourced kit covers only matching positions and removing C5 restores the original offer and allocations", async ({
  page,
}) => {
  const { desk, panel, btn, check } = await review(page);
  for (const n of ["C2", "Fuel filter"]) await btn(n).click();
  await btn("Parts").click();
  const source = "Synthetic fixture";
  const packet = {
    version: "cruiser.sourcing.1",
    parts: ["holder", "kit"].map((id) => ({
      id,
      number: "DEMO-" + id,
      brand: "Example only",
      revision: "A",
      source,
    })),
    applications: [
      {
        target: "injectors.holder",
        places: ["C2", "C5"],
        part: "holder",
        model: "HDJ81V-RNPEX",
        engine: "1HD-T",
        market: "JP",
        transmission: "automatic",
        catalog: "791140",
        equipment: "holder",
        from: "1991-03",
        to: "1992-01",
        inspection: source,
        source,
        authority: "manufacturer",
      },
    ],
    kits: [
      {
        part: "kit",
        authority: "manufacturer",
        source,
        contents: [{ part: "holder", quantity: 1 }],
      },
    ],
    offers: [
      {
        id: "kit-offer",
        part: "kit",
        supplier: "SyntheticSupply",
        sku: "KIT",
        source,
        observed: "2026-01-01",
        validThrough: "2026-01-31",
        currency: "USD",
        unitMinor: 4200,
        pack: 1,
        minimumPacks: 1,
        available: 0,
        stock: "backordered",
        leadDays: 10,
        shipment: "Demo",
        freight: null,
        tax: null,
        fees: null,
      },
    ],
  };
  await panel.getByLabel("Pricing date").fill("2026-01-10");
  await panel
    .getByLabel("Sourcing packet")
    .setInputFiles({
      name: "fixture.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(packet)),
    });
  await panel
    .getByRole("spinbutton", { name: /DEMO-kit.*kit count/ })
    .fill("1");
  const listing = panel.getByRole("combobox", {
    name: "Selected offer for DEMO-kit",
  });
  await listing.selectOption("kit-offer");
  await expect(
    panel.getByText("1 required · 1 included · 0 loose needed"),
  ).toBeVisible();
  await expect(panel.getByText(/Backordered.*0 units.*10 days/)).toBeVisible();
  await expect(panel.getByText("On hold", { exact: true })).toBeVisible();
  const initial = await panel.innerText();
  await btn("Scope").click();
  await btn("C5").click();
  await btn("Parts").click();
  await expect(
    panel.getByText("2 required · 1 included · 1 loose needed"),
  ).toBeVisible();
  await expect(panel.getByText(/Known subtotal.*USD.*42.00/)).toBeVisible();
  await btn("Scope").click();
  await btn("C5").click();
  await btn("Parts").click();
  await expect(listing).toHaveValue("kit-offer");
  expect(await panel.innerText()).toBe(initial);
  await panel.getByText("Positions · 1", { exact: true }).first().click();
  await panel
    .getByRole("button", { name: "Step · Holder at C2", exact: true })
    .click();
  await expect(desk.getByLabel("Review dependencies")).toHaveValue(
    "injectors.holder@2",
  );
  await check();
});

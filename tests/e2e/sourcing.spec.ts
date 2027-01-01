import { switchWithDraft } from "./vehicle-switch";
import { expect, test, type Page } from "@playwright/test";
async function review(page: Page, expectedVehicle?: string) {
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
  if (expectedVehicle) {
    await page.getByRole("button", { name: "Review service work" }).waitFor();
    await expect(
      page.getByRole("button", { name: "Open vehicle records" }),
    ).toContainText(expectedVehicle);
  }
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
  await page.clock.setFixedTime(new Date("2026-01-14T12:00:00Z"));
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
  // A historical pricing date must not revive an expired offer on issue.
  await label("Pricing date").fill("2026-01-14");
  await expect(panel.getByText("$15.00", { exact: true })).toBeVisible();
  await page.clock.setFixedTime(new Date("2026-02-01T12:00:00Z"));
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(label("Pricing date")).toHaveValue("2026-01-14");
  await expect(panel.getByText("On hold", { exact: true })).toBeVisible();
  await expect(panel.getByText("$15.00", { exact: true })).toHaveCount(0);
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
  await page.clock.setFixedTime(new Date("2026-01-14T12:00:00Z"));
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
  packet.offers.push({
    ...packet.offers[0],
    id: "loose",
    part: "holder",
    sku: "LOOSE",
  });
  await panel.getByLabel("Pricing date").fill("2026-01-10");
  await panel.getByLabel("Sourcing packet").setInputFiles({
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
  const c2 = "injectors.holder@C2";
  const c5 = "injectors.holder@C5";
  await sharedOffer(page, listing, "kit-offer", [c2], true);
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
  const loose = panel.getByRole("combobox", {
    name: "Selected offer for DEMO-holder",
  });
  await sharedOffer(page, loose, "loose", [c5], true);
  await sharedOffer(page, loose, "", [c5], true);
  await sharedOffer(page, listing, "", [c2], true);
  const count = panel.getByRole("spinbutton", { name: /DEMO-kit.*kit count/ });
  await count.fill("2");
  await expect(loose).toHaveCount(0);
  await sharedOffer(page, listing, "kit-offer", [c2, c5], false);
  await sharedOffer(page, listing, "kit-offer", [c2, c5], true);
  await count.fill("1");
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

async function loadSites(
  panel: import("@playwright/test").Locator,
  sites: [string, string[], string][],
  alternative = false,
) {
  const input = (name: string) => panel.getByLabel(name, { exact: true });
  const source = "Synthetic exercise",
    observed = "2026-01-14",
    validThrough = "2026-01-31";
  const packet = {
    version: "cruiser.sourcing.1",
    kits: [],
    parts: sites.map(([id]) => ({
      id,
      brand: "Fixture",
      number: "TEST-" + id,
      revision: "A",
      source,
    })),
    applications: sites.map(([target, places, equipment]) => ({
      target,
      part: target,
      places,
      equipment,
      model: "HDJ81V-RNPEX",
      market: "JP",
      engine: "1HD-T",
      transmission: "automatic",
      catalog: "791140",
      from: "1992-01",
      to: "1992-01",
      authority: "manufacturer",
      source,
      inspection: source,
    })),
    offers: sites.map(([id]) => ({
      id,
      part: id,
      sku: id,
      source,
      supplier: "SyntheticSupply",
      observed,
      validThrough,
      currency: "USD",
      pack: 1,
      minimumPacks: 1,
      unitMinor: 100,
      stock: "available",
      available: 99,
      leadDays: 1,
      shipment: "Box",
      freight: 600,
      tax: 0,
      fees: 0,
    })),
  };
  if (alternative)
    packet.offers.push({
      ...packet.offers[0],
      id: "second",
      sku: "second",
      unitMinor: 170,
    });
  await input("Pricing date").fill(observed);
  await input("Sourcing packet").setInputFiles({
    name: "test.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(packet)),
  });
  return { source, observed, validThrough };
}

async function sharedOffer(
  page: Page,
  listing: import("@playwright/test").Locator,
  value: string,
  sites: string[],
  accept: boolean,
) {
  const before = await listing.inputValue();
  const messages: string[] = [];
  const handler = async (dialog: import("@playwright/test").Dialog) => {
    messages.push(dialog.message());
    if (
      accept &&
      dialog.type() === "confirm" &&
      dialog.message() ===
        "Change the shared offer for " + sites.join(", ") + "?"
    )
      await dialog.accept();
    else await dialog.dismiss();
  };
  page.on("dialog", handler);
  try {
    await listing.selectOption(value);
  } finally {
    page.off("dialog", handler);
  }
  expect(messages).toEqual(
    sites.length > 1 && value !== before
      ? ["Change the shared offer for " + sites.join(", ") + "?"]
      : [],
  );
  await expect(listing).toHaveValue(accept ? value : before);
}

test("first shared offer, revision and clearing name both physical sites before any change", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-01-14T12:00:00Z"));
  const { desk, panel, btn, check } = await review(page);
  for (const n of ["C2", "C5", "Fuel filter"]) await btn(n).click();
  await desk.getByLabel("Intake pipe comparison").selectOption("original");
  await desk.getByLabel("Filter head comparison").selectOption("standard");
  await desk.getByLabel("Transfer warning switch").selectOption("yes");
  await btn("Parts").click();
  await loadSites(panel, [["injectors.holder", ["C2", "C5"], "holder"]], true);
  const listing = panel.getByRole("combobox", {
    name: "Selected offer for TEST-injectors.holder",
    exact: true,
  });
  const sites = ["injectors.holder@C2", "injectors.holder@C5"];
  await expect(listing).toHaveValue("");
  for (const value of ["injectors.holder", "second", ""]) {
    const snapshot = await panel.innerText();
    await sharedOffer(page, listing, value, sites, false);
    expect(await panel.innerText()).toBe(snapshot);
    await sharedOffer(page, listing, value, sites, true);
    await sharedOffer(page, listing, value, sites, true);
  }

  // The same two sites are protected by an inline confirmation when
  // previewing the offer through the comparison panel instead.
  await btn("Compare replacement parts").click();
  const comparison = desk.getByRole("region", { name: "Part comparison" });
  await comparison.getByLabel("Comparison position").selectOption(sites[1]);
  await comparison.getByText("Supplier offers (2)").click();
  await btn("Preview offer · second").click();
  await expect(comparison).toContainText("Holder set · C5");
  const consent = comparison.getByRole("checkbox", {
    name: "Change the shared offer also at " + sites[0],
  });
  const apply = btn("Apply to plan · on hold");
  await expect(consent).not.toBeChecked();
  await expect(apply).toBeDisabled();
  await expect(listing).toHaveValue("");
  await consent.check();
  await apply.click();
  await expect(listing).toHaveValue("second");
  await check();
});

test("price, revise and reopen a combined visit without authorizing work or writing records", async ({
  page,
}) => {
  test.setTimeout(240000);
  page.setDefaultTimeout(25000);
  await page.clock.setFixedTime(new Date("2026-01-14T12:00:00Z"));
  const { desk, panel, btn, check } = await review(page);
  for (const n of ["C2", "C5", "Fuel filter"]) await btn(n).click();
  await desk.getByLabel("Intake pipe comparison").selectOption("original");
  await desk.getByLabel("Filter head comparison").selectOption("standard");
  await desk.getByLabel("Transfer warning switch").selectOption("yes");
  await btn("Parts").click();
  const input = (label: string) => panel.getByLabel(label, { exact: true });
  const select = (name: string) =>
    panel.getByRole("combobox", { name, exact: true });
  const see = (value: string) =>
    expect(panel.getByText(value, { exact: true }).first()).toBeVisible();
  const pairs = ["C2", "C5"];
  const six = Array.from({ length: 6 }, (_, i) => "C" + (i + 1));
  const sites: [string, string[], string][] = [
    ...["holder", "seat", "seal"].map((key): [string, string[], string] => [
      "injectors." + key,
      pairs,
      "holder",
    ]),
    [
      "pipes.washers",
      six.flatMap((c) => [c + " · upper", c + " · lower"]),
      "holder",
    ],
    ["filter.can", ["filter head"], "standard"],
    ["filter.ring", ["warning switch"], "standard"],
  ];
  const { source, observed, validThrough } = await loadSites(panel, sites);
  for (const [id, places] of sites)
    await sharedOffer(
      page,
      select("Selected offer for TEST-" + id),
      id,
      places.map((place) => id + "@" + place),
      true,
    );
  await see("20 / 20");
  await see("Known subtotal · SyntheticSupply · USD $20.00");
  await see("Shipment total · $26.00");
  await see("On hold");
  await panel.getByText("Mechanic decisions · 16 of 16 open").click();
  const position = select("Review position");
  const pick = (id: string) => position.selectOption(id);
  const hardware = select("Hardware decision");
  async function record(id: string, peers: string[] = [], refit = false) {
    await pick(id);
    if (!refit)
      await select("Applicable renewal rule").selectOption("permitted");
    await select(
      refit ? "Refit original intake pipe?" : "Hardware decision",
    ).selectOption(refit ? "yes" : "reuse");
    await input(
      refit ? "Applicability evidence" : "Renewal criteria and source",
    ).fill("Synthetic exercise §1");
    await input("Inspection reference").fill("Fixture sheet 2");
    await input("Reviewer").fill("Test reviewer");
    await input("Review date").fill(observed);
    await input("Decision rationale").fill(
      "Fixture inspected at the listed sites",
    );
    for (const title of peers)
      await panel.getByRole("checkbox", { name: title, exact: true }).check();
    if (peers.length)
      await btn("Apply to " + peers.length + " selected").click();
  }
  await record(
    "pipes.bolts@C1",
    six.slice(1).map((c) => "Hollow bolt · " + c),
  );
  await record("turbo.intake@pipe bolt 1", [
    "Intake pipe bolt · pipe bolt 2",
    "Intake pipe bolt · pipe bolt 3",
  ]);
  for (const [item, label] of [
    ["clamp", "Clamp"],
    ["bolt", "Clamp bolt"],
    ["washer", "Clamp washer"],
  ])
    await record("injectors." + item + "@C2", [label + " · C5"]);
  await see("Mechanic decisions · 1 of 16 open");
  await record("turbo.intake@pipe flange", [], true);
  await see("20 / 21");
  await see("On hold");
  async function add(id: string, number: string) {
    await btn("Add fitment").click();
    await select("Replacement site").selectOption(id);
    for (const [key, val] of Object.entries({
      Manufacturer: "Fixture",
      "Original part number": number,
      "Part revision": "A",
      "Applicable from": "1992-01",
      "Through month": "1992-01",
      "Document and locator": source,
      "Equipment inspection reference": source,
    }))
      await input(key).fill(val);
    await btn("Apply evidence").click();
    await see("On hold");
    await btn("Add offer").click();
    await select("Matched part").selectOption({
      label: "Fixture · " + number + " · rev A",
    });
    for (const [key, val] of Object.entries({
      Supplier: "SyntheticSupply",
      SKU: number,
      "Listing or quote reference": source,
      Observed: observed,
      "Valid through": validThrough,
      "Price per pack": "1",
      "Units per pack": "1",
      "Minimum packs": "1",
      "Shipment reference": "Box",
      Freight: "6",
      Tax: "0",
      Fees: "0",
      "Available units": "99",
      "Lead time in days": "1",
    }))
      await input(key).fill(val);
    await select("Stock state").selectOption("available");
    await btn("Save offer in draft").click();
    await select("Selected offer for " + number).selectOption({ index: 1 });
  }
  await add("turbo.intake@pipe flange", "TEST-GASKET");
  await see("21 / 21");
  await see("$27.00");
  await btn("Labor").click();
  await btn("Try labor example").click();
  const labor = desk.getByRole("region", { name: "Labor planning" });
  for (const price of ["$240.00", "$27.00"])
    await expect(labor.getByText(price, { exact: true })).toBeVisible();
  await btn("Try C5 at $150/h").click();
  await expect(labor.getByText("$247.50", { exact: true })).toBeVisible();
  await btn("Parts").click();
  await see("$27.00");
  await pick("injectors.bolt@C2");
  await hardware.selectOption("replace");
  await see("21 / 22");
  await see("On hold");
  await add("injectors.bolt@C2", "TEST-BOLT");
  await see("22 / 22");
  await see("$28.00");
  await hardware.selectOption("reuse");
  await see("$27.00");
  await btn("Scope").click();
  await btn("C5").click();
  await btn("Parts").click();
  await see("$24.00");
  await expect(
    desk.getByText("One return pipe · 6 hollow bolts · 12 return gaskets"),
  ).toBeVisible();
  await input("Inspection reference").fill("");
  await see("On hold");
  await see("Known subtotal · SyntheticSupply · USD $18.00");
  await input("Inspection reference").fill("Fixture sheet 2");
  await see("$24.00");
  await hardware.selectOption("inspect");
  await see("On hold");
  await check();
  await btn("Clear sourcing").click();
  await see("Mechanic decisions · 13 of 13 open");
  await expect(input("Inspection reference")).toHaveValue("");
  await input("Inspection reference").fill("Transient marker");
  await page.reload();
  await page.getByRole("button", { name: "Review service work" }).click();
  await btn("C2").click();
  await btn("Parts").click();
  await expect(input("Inspection reference")).toHaveValue("");
  await check();
});

test("clearing a plan or changing vehicles cannot transfer inspection evidence", async ({
  page,
}) => {
  const trucks = ["alpha", "beta"].map((id) => ({
    id,
    name: id,
    version: "cruiser.record.1",
    family: "HDJ81",
    entries: [],
  }));
  await page.addInitScript(
    (trucks) =>
      localStorage.getItem("cruiser-copilot:garage:v1") ||
      localStorage.setItem(
        "cruiser-copilot:garage:v1",
        JSON.stringify({ active: "alpha", trucks, cases: {} }),
      ),
    trucks,
  );
  const { desk, panel, btn, check } = await review(page, "alpha");
  const editor = panel.getByLabel("Inspection reference", { exact: true });
  const open = async () => {
    await expect(desk).toBeVisible();
    await expect(btn("Scope")).toHaveAttribute("aria-pressed", "true");
    await expect(btn("C2")).toBeVisible();
    await btn("C2").click();
    await expect(btn("C2")).toHaveAttribute("aria-pressed", "true");
    await btn("Parts").click();
    await panel.getByText(/Mechanic decisions/).click();
    await expect(editor).toHaveValue("");
    await expect(btn("Clear sourcing")).toHaveCount(0);
    await loadSites(panel, [["injectors.holder", ["C2"], "holder"]]);
    await expect(
      panel.getByRole("combobox", {
        name: "Selected offer for TEST-injectors.holder",
      }),
    ).toBeVisible();
    await editor.fill("SyntheticSupply – transient review");
    await btn("Labor").click();
    const lab = desk.getByRole("region", { name: "Labor planning" });
    await lab.getByText("Enter time, rates or shared work").click();
    await expect(lab.getByLabel("Hourly charge")).toHaveValue("");
    await expect(btn("Clear labor")).toHaveCount(0);
    await lab.getByLabel("Hourly charge").fill("987");
    await lab.getByLabel("Rate currency").selectOption("USD");
    await lab.getByLabel("Labor source type").selectOption("shop");
    for (const [key, value] of Object.entries({
      "Effective from": "2025-01-01",
      "Effective through": "2099-01-01",
      "Source and locator": "SyntheticSupply rate",
      "Evidence revision": "A",
      "Reviewed by": "Fixture",
      "Reviewed on": "2025-01-01",
      "Basis or change reason": "Synthetic only",
    }))
      await lab.getByLabel(key, { exact: true }).fill(value);
    await btn("Apply labor evidence").click();
    await expect(btn("Clear labor")).toBeVisible();
    await lab
      .getByLabel("Evidence for")
      .selectOption("time:injectors.holder@2");
    await expect(lab.getByLabel("Source and locator")).toHaveValue("");
    await lab.getByLabel("Source and locator").fill("SyntheticSupply override");
    await btn("Estimate").click();
    const estimate = desk.getByRole("region", { name: "Visit estimate" });
    await expect(btn("Restore A")).toHaveCount(0);
    await expect(desk.locator("iframe")).toHaveCount(0);
    await estimate.getByText("Pricing and charges · private policy").click();
    const basis = estimate.getByLabel("Policy and tax basis");
    await expect(basis).toHaveValue("");
    await basis.fill("SyntheticSupply policy");
    const holder = estimate
      .locator("details")
      .filter({ hasText: "TEST-injectors.holder" })
      .last();
    await holder.locator("summary").click();
    const treatment = holder.getByLabel("Customer treatment");
    await expect(treatment).toHaveValue("");
    await treatment.selectOption("sell");
    await holder.getByLabel("Price per selling unit").fill("987.65");
    await btn("Pin as A").click();
    await btn("Preview B").click();
    await expect(desk.locator("iframe")).toBeVisible();
    await expect(btn("Save PDF")).toHaveCount(0);
    await btn("Parts").click();
  };
  await open();
  await btn("Scope").click();
  await btn("Clear plan").click();
  await open();
  for (const vehicle of ["beta", "alpha", "reload"]) {
    if (vehicle === "reload") {
      await page.reload();
      // Initial HTML has no active Garage. Wait for the hydrated planner,
      // then assert the actual binding before the first click.
      await page.getByRole("button", { name: "Review service work" }).waitFor();
    } else {
      await btn("Close service plan").click();
      await page.getByRole("button", { name: "Open vehicle records" }).click();
      const records = page.getByRole("dialog", { name: "Vehicle records" });
      await switchWithDraft(page, records, vehicle, true);
      await records
        .getByRole("button", { name: "Close vehicle records" })
        .click();
    }
    await expect(
      page.getByRole("button", { name: "Open vehicle records" }),
    ).toContainText(vehicle === "reload" ? "alpha" : vehicle);
    await page.getByRole("button", { name: "Review service work" }).click();
    await open();
    await expect(desk.getByText(/1 holders/)).toBeVisible();
    await check();
  }
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("cruiser-copilot:garage:v1")!).trucks,
    ),
  ).toEqual(trucks);
});
test("labor uses supported times and rates and separates the continuous holder example", async ({
  page,
}) => {
  const { desk, btn, check } = await review(page);
  const lab = desk.getByRole("region", { name: "Labor planning" });
  const select = (name: string) => lab.getByLabel(name, { exact: true });
  const verify = async (...labels: string[]) => {
    for (const text of labels)
      await expect(lab.getByText(text, { exact: true }).first()).toBeVisible();
  };
  await btn("Labor").click();
  await expect(desk.getByText(/Select work in Scope/)).toBeVisible();
  await btn("Scope").click();
  await btn("C2").click();
  await btn("Fuel filter").click();
  await desk.getByLabel("Intake pipe comparison").selectOption("original");
  await desk.getByLabel("Filter head comparison").selectOption("standard");
  await desk.getByLabel("Transfer warning switch").selectOption("yes");
  await btn("Labor").click();
  await btn("Try labor example").click();
  await verify("105 min", "$210.00", "On hold");
  await btn("Scope").click();
  await btn("C5").click();
  await btn("Labor").click();
  await verify("120 min", "$240.00");
  await expect(lab.getByText(/Separate · 180 min · \$360.00/)).toBeVisible();
  await expect(
    lab.getByText(/Saved together · 60 min · \$120.00/),
  ).toBeVisible();
  await lab.getByText("C5 · add 15 min · $30.00").click();
  await expect(lab.getByText(/Alone · 75 min · \$150.00/).last()).toBeVisible();
  await expect(
    lab.getByText(/Already covered · Intake access/).last(),
  ).toBeVisible();
  await btn("Try C5 at $150/h").click();
  await verify("120 min", "$247.50");
  await btn("Restore C5 rate").click();
  await lab
    .locator("summary")
    .filter({ hasText: /^\d+\. Holder at C5/ })
    .click();
  await btn("Step · Holder at C5").click();
  await expect(desk.getByLabel("Review dependencies")).toHaveValue(
    "injectors.holder@5",
  );
  await btn("Evidence").click();
  await btn("Parts").click();
  await btn("Labor").click();
  await verify("120 min", "$240.00");
  await btn("Scope").click();
  await btn("C5").click();
  await btn("Labor").click();
  await verify("105 min", "$210.00");
  await btn("Scope").click();
  await btn("All holders").click();
  await btn("Labor").click();
  await verify("180 min", "$360.00");
  await btn("Return to private labor").click();
  await btn("Scope").click();
  await btn("No holders").click();
  await btn("Labor").click();
  await lab.getByText("Enter time, rates or shared work").click();
  const proof = async () => {
    await lab
      .getByRole("combobox", { name: "Labor source type", exact: true })
      .selectOption("shop");
    for (const [key, value] of Object.entries({
      "Source and locator": "SyntheticSupply training",
      "Evidence revision": "Demo 1",
      "Reviewed by": "Fixture",
      "Reviewed on": "2025-01-01",
      "Basis or change reason": "Testing only",
    }))
      await select(key).fill(value);
    await btn("Apply labor evidence").click();
    await expect(lab.getByRole("status")).toHaveText(/Evidence applied/);
  };
  await lab
    .getByRole("combobox", { name: "Evidence for", exact: true })
    .selectOption("time:filter-review");
  for (const [key, value] of Object.entries({
    "Active minutes per technician": "10",
    Technicians: "2",
    "Waiting minutes": "5",
    "Required skill": "Test skill",
    "Additional tools or resources": "Example tools",
  }))
    await select(key).fill(value);
  await lab
    .getByRole("combobox", { name: "Bill active effort", exact: true })
    .selectOption("yes");
  await lab.getByText("Other steps included in this time").click();
  for (const box of await lab.locator('input[name="covers"]').all())
    await box.check();
  await proof();
  await verify("20 min", "On hold");
  await lab
    .getByRole("combobox", { name: "Evidence for", exact: true })
    .selectOption("shop");
  await select("Hourly charge").fill("120");
  await lab
    .getByRole("combobox", { name: "Rate currency", exact: true })
    .selectOption("USD");
  await select("Effective from").fill("2025-01-01");
  await select("Effective through").fill("2099-01-01");
  await proof();
  await verify("20 min", "$40.00");
  await expect(lab.getByText(/verify 2 × Test skill/).first()).toBeVisible();
  await select("Hourly charge").fill("150");
  await btn("Apply labor evidence").click();
  await verify("20 min", "$50.00");
  await btn("Clear labor").click();
  await expect(lab.getByText("$50.00", { exact: true })).toHaveCount(0);
  await check();
});

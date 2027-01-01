import { switchWithDraft } from "./vehicle-switch";
import { exampleKit } from "../../src/components/explorer/estimateExample";
import {
  topSku,
  itemSite,
  position,
  equipmentFor,
} from "../../src/components/explorer/intercooler";
import {
  emptyPacket,
  sealExercise,
  packetSchema,
} from "../../src/components/explorer/sourcing";

import { expect, test, type Page, type Locator } from "@playwright/test";

async function start(page: Page, webGL = true) {
  const issues: string[] = [];
  page.on("pageerror", (e) => issues.push(e.name));
  page.on("request", (r) => {
    if (
      r.url().includes("/api/") &&
      !["GET", "OPTIONS", "HEAD"].includes(r.method())
    )
      issues.push("write");
    if (/DEMO-OEM|PRIVATE-CHECK|DEMO-DROP-IN/.test(r.url()))
      issues.push("leak");
  });
  if (!webGL)
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
        value: function (type: string, ...args: unknown[]) {
          return type === "webgl2"
            ? null
            : Reflect.apply(original, this, [type, ...args]);
        },
      });
    });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const click = (name: string) => button(name).click();
  const panel = page.getByRole("region", { name: "Part comparison" });
  const live = page.getByRole("region", { name: "Current visit" });
  const desk = page.getByRole("dialog", { name: "Service plan" });
  const total = live.getByLabel("Current draft total");
  await page.goto("/");
  await click("Work");
  await expect(total).toHaveText("Empty");
  const check = async () => {
    expect(issues).toEqual([]);
    expect(
      await page.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
    ).not.toMatch(/DEMO-OEM|PRIVATE-CHECK|DEMO-DROP-IN|fictional application/i);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
  };
  return { button, click, panel, live, total, desk, check };
}
test("compare in the bay, preview separately, apply once and undo with A intact", async ({
  page,
}) => {
  test.setTimeout(150000);
  const { button, click, panel, total, desk, check } = await start(page);
  await page.getByText("Practice examples", { exact: true }).click();
  await click("Try parts comparison");
  await click("Pin as A");
  await click("Close service plan");
  await expect(total).toHaveText("$246.00");
  await click("Open hood");
  await click("Find Fuel filter");
  await click("Compare replacement parts");
  await expect(button("Explore")).toBeInViewport();
  const products = panel.getByRole("article");
  await expect(products).toHaveCount(4);
  const oem = products.filter({ hasText: "Genuine Toyota" });
  await expect(oem).toContainText("Supplier offers (2)");
  await expect(oem).toContainText("+$6.00");
  await click("Preview · DEMO-DROP-IN");
  await expect(panel).toContainText("$258.00");
  await expect(panel).toContainText("Labor $210.00 · 105 min");
  await expect(panel.getByLabel("Performance comparison")).toHaveCount(0);
  await expect(button("Work")).toBeInViewport();
  await expect(panel).toContainText("+$12.00");
  await expect(total).toHaveText("$246.00");
  await click("Cancel");
  await click("Inspect hold · DEMO-PROPOSAL");
  await expect(panel).toContainText("Adapter contents");
  await expect(button("Apply to plan")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(products).toHaveCount(4);
  await click("Preview · DEMO-OEM");
  await expect(panel).toContainText("$252.00");
  await expect(panel).toContainText("Labor $210.00 · 105 min");
  await expect(panel).toContainText("Backordered");
  await expect(panel).not.toContainText("$6.00 freight");
  await expect(total).toHaveText("$246.00");
  await click("Explore");
  await click("Work");
  await expect(panel).toHaveCount(0);
  await expect(total).toHaveText("$246.00");
  await click("Compare replacement parts for Fuel filter service");
  await click("Preview · DEMO-OEM");
  await button("Apply to plan").dblclick();
  await expect(total).toHaveText("$252.00");
  await expect(desk).not.toBeVisible();
  await expect(panel).not.toBeVisible();
  await click("Review estimate");
  await click("Parts");
  await desk
    .getByText("Element with gasket · required · 1", { exact: true })
    .click();
  await expect(
    desk.getByRole("combobox", {
      name: "Replacement at filter head",
      exact: true,
    }),
  ).toHaveValue("oem");
  await desk
    .getByRole("button", { name: "Compare replacement parts", exact: true })
    .click();
  await panel
    .getByLabel("Comparison position")
    .selectOption("filter.can@filter head");
  await expect(panel.locator('[data-current="true"]')).toContainText(
    "Genuine Toyota",
  );
  await click("Back");
  await click("Close service plan");
  await click("Undo");
  await expect(total).toHaveText("$246.00");
  await click("Review estimate");
  const row = desk
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: "Customer total" }) })
    .getByRole("cell");
  await expect(row).toHaveText(["$246.00", "$246.00", "$0.00"]);
  await click("Close service plan");
  await expect(
    page.getByRole("region", { name: "Live vehicle map" }),
  ).toHaveAttribute("data-hood", "open");
  await check();
});

test("list fallback distinguishes C5 and C2 and leaves the proposed intake unpriced", async ({
  page,
}) => {
  test.setTimeout(90000);
  const { click, panel, total, check } = await start(page, false);
  await page.getByText("Practice examples", { exact: true }).click();
  await click("Try parts comparison");
  await click("Close service plan");
  await click("Compare replacement parts for Fuel filter service");
  await panel
    .getByRole("button", { name: /Review current · TRAINING-/ })
    .click();
  await click("Remove choice · keep work on hold");
  await expect(total).toHaveText("On hold");
  await click("Undo");
  await expect(total).toHaveText("$246.00");
  await click("Find Injectors");
  await page
    .getByRole("group", { name: "Holder position" })
    .getByRole("button", { name: "C5" })
    .click();
  await click("Compare replacement parts");
  await expect(panel).toContainText("Holder set · C5");
  await expect(panel).toContainText("$282.00");
  await expect(panel).toContainText("+15 min");
  await click("Preview · DEMO-OE-HOLDER");
  await expect(panel).toContainText("Clamp · C5");
  await expect(panel).not.toContainText("Clamp · C2");
  await click("Cancel");
  await panel.getByRole("button", { name: /Preview · TRAINING-/ }).click();
  await expect(panel).toContainText("60 min shared");
  await click("Add Injector holder C5 and apply");
  await expect(total).toHaveText("$282.00");
  await click("Compare replacement parts for Injector holder C5");
  await click("Preview · DEMO-OE-HOLDER");
  await click("Apply to plan · on hold");
  await expect(total).toHaveText("On hold");
  await click("Compare replacement parts for Injector holder C2");
  await expect(panel.locator('[data-current="true"]')).toContainText(
    "TRAINING-",
  );
  await click("Back");
  await click("Undo");
  await expect(total).toHaveText("$282.00");
  await click("Remove Injector holder C5");
  await expect(total).toHaveText("$246.00");
  await click("Find Truck");
  await click("Intake & upgrade");
  await click("Compare replacement parts");
  await expect(panel).toContainText("exact kit revision");
  await expect(panel).toContainText("signal routing");
  await expect(total).toHaveText("$246.00");
  await check();
});

test("ordinary packet, one application and two products, expired preview cannot apply", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.clock.install({ time: new Date("2026-01-14T10:00:00Z") });
  const { click, panel, total, desk, check } = await start(page, false);
  await click("Find Fuel filter");
  await click("Compare replacement parts");
  await expect(panel).toContainText("No verified options");
  await expect(total).toHaveText("Empty");
  await click("Check equipment in Scope");
  await click("Parts");
  await expect(
    desk.getByRole("region", { name: "Parts sourcing" }),
  ).toHaveCount(0);
  await expect(desk.getByLabel("Sourcing packet")).toBeAttached();
  await click("Choose work");
  await desk.getByRole("button", { name: "Fuel filter", exact: true }).click();
  await desk.getByLabel("Filter head comparison").selectOption("standard");
  await desk.getByLabel("Transfer warning switch").selectOption("no");
  await click("Parts");
  const proof = { authority: "catalog", source: "PRIVATE-CHECK" };
  const data = {
    version: "cruiser.sourcing.1",
    parts: ["base", "option"].map((id) => ({
      id,
      brand: "Simulated",
      number: "TEST-" + id,
      revision: "rev1",
      source: proof.source,
    })),
    applications: [
      {
        ...proof,
        part: "base",
        target: "filter.can",
        places: ["filter head"],
        equipment: "standard",
        engine: "1HD-T",
        transmission: "automatic",
        catalog: "791140",
        model: "HDJ81V-RNPEX",
        market: "JP",
        from: "1992-01",
        to: "1992-01",
        inspection: proof.source,
        links: [{ ...proof, kind: "alternative", from: "base", to: "option" }],
        installations: [{ ...proof, part: "option", kind: "same" }],
      },
    ],
    kits: [],
    offers: [
      {
        id: "alternate",
        part: "option",
        supplier: "Test only",
        sku: "ONE",
        source: proof.source,
        observed: "2026-01-14",
        validThrough: "2026-01-14",
        currency: "USD",
        unitMinor: 100,
        pack: 1,
        minimumPacks: 1,
        stock: "available",
        available: 1,
        leadDays: 4,
        shipment: "sample",
        freight: 0,
        tax: 0,
        fees: 0,
      },
    ],
  };
  await desk.getByLabel("Sourcing packet").setInputFiles({
    name: "test.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(
    desk.getByText("Draft updated. Review supplier choices."),
  ).toBeVisible();
  await click("Close service plan");
  await click("Compare replacement parts");
  await expect(panel.getByRole("article")).toHaveCount(2);
  await expect(panel).toContainText("Origin unknown");
  await panel.getByText("Supplier offers (1)").click();
  await click("Preview offer · ONE");
  await expect(panel).toContainText("4 days");
  await page.clock.setFixedTime(new Date("2026-01-15T10:00:00Z"));
  await click("Apply to plan · on hold");
  await expect(panel.getByRole("alert")).toContainText("preview again");
  await click("Cancel");
  await click("Back");
  await click("Review estimate");
  await click("Parts");
  await desk
    .getByText("Element with gasket · required · 1", { exact: true })
    .click();
  await expect(
    desk.getByRole("combobox", {
      name: "Replacement at filter head",
      exact: true,
    }),
  ).toHaveValue("");
  await check();
});

test("top and front mount previews keep the live truck and B intact, then commit and undo the route", async ({
  page,
}) => {
  test.setTimeout(150000);
  const { click, button, panel, total, desk, check } = await start(page);
  const map = page.getByRole("region", { name: "Live vehicle map" });
  await page.getByText("Practice examples", { exact: true }).click();
  await click("Try parts comparison");
  await click("Pin as A");
  await click("Close service plan");
  await click("Open hood");
  await click("Intake & upgrade");
  await click("Compare replacement parts");
  await expect(button("Add proposal to plan")).toBeDisabled();
  await button("Top mount").press("Enter");
  const performance = panel.getByLabel("Performance comparison");
  for (const value of ["+6 hp", "+14 N·m", "+4 g/s", "Fictional bench"])
    await expect(performance).toContainText(value);
  await expect(map.locator('[data-mount="top"]')).toBeVisible();
  await expect(map).toHaveAttribute("data-hood", "open");
  await expect(panel).toContainText("exact kit revision");
  await expect(panel).toContainText("signal routing");
  const table = panel.getByRole("table");
  for (const [i, v] of ["$36.00", "$210.00", "105 min", "$246.00"].entries())
    await expect(table.locator("tbody tr").nth(i).getByRole("cell")).toHaveText(
      [v, "On hold"],
    );
  await expect(total).toHaveText("$246.00");
  await click("Front mount");
  await expect(map.locator('[data-mount="front"]')).toBeVisible();
  await expect(performance.getByText("Unknown", { exact: true })).toHaveCount(
    3,
  );
  await expect(performance).not.toContainText(
    /hp.*126|299|94 g|\+6 hp|\+14|\+4|Demo T1|3,000/,
  );
  await expect(panel).toContainText("grille, condenser and radiator");
  await click("Cancel");
  await expect(map.locator("[data-mount]")).toHaveCount(0);
  await expect(total).toHaveText("$246.00");
  await click("Compare replacement parts");
  await click("Top mount");
  await button("Add proposal to plan").dblclick();
  await expect(total).toHaveText("On hold");
  await expect(map.locator("[data-mount]")).toHaveCount(0);
  await click("Review estimate");
  await click("Scope");
  await expect(desk.getByLabel("Proposed intercooler location")).toHaveValue(
    "top",
  );
  await click("Estimate");
  await click("Preview B");
  const doc = desk
    .frameLocator('iframe[title="Customer draft"]')
    .locator("body");
  await expect(doc).toContainText(/Incomplete|On hold/i);
  expect(await doc.innerHTML()).not.toMatch(/bench|Demo T1|hp|N·m|g\/s/i);
  await expect(button("Print draft")).toHaveCount(0);
  await click("Close preview");
  await click("Close service plan");
  await click("Undo");
  await expect(total).toHaveText("$246.00");
  await click("Review estimate");
  await expect(
    desk
      .getByRole("table", { name: "Visit totals" })
      .getByRole("row")
      .filter({ hasText: "Customer total" })
      .getByRole("cell"),
  ).toHaveText(["$246.00", "$246.00", "$0.00"]);
  await click("End estimate example");
  await click("Close service plan");
  await expect(total).toHaveText("Empty");
  await click("Compare replacement parts");
  await click("Top mount");
  await expect(performance.getByText("Unknown", { exact: true })).toHaveCount(
    3,
  );
  await expect(panel).not.toContainText(
    /Fictional bench|Demo T1|\+6 hp|3,000|246\.00/,
  );
  expect(
    await page.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
  ).not.toMatch(/bench|Demo T1|Fictional|chargeRoute/i);
  await check();
});

test("without WebGL, keyboard and navigation discard a proposal and scope undo keeps unrelated edits", async ({
  page,
}) => {
  test.setTimeout(90000);
  const { click, button, panel, total, desk, check } = await start(page, false);
  await click("Intake & upgrade");
  await click("Compare replacement parts");
  await button("Front mount").press("Space");
  await expect(panel).toContainText("grille, condenser and radiator");
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await click("Compare replacement parts");
  await click("Top mount");
  await click("Explore");
  await click("Work");
  await expect(panel).toHaveCount(0);
  await expect(total).toHaveText("Empty");
  await click("Compare replacement parts");
  await click("Front mount");
  await click("Find Fuel filter");
  await expect(panel).toHaveCount(0);
  await click("Review service work");
  await click("Intercooler proposal");
  const select = desk.getByLabel("Proposed intercooler location");
  await select.selectOption("top");
  await click("Close service plan");
  await click("Compare replacement parts for Intercooler proposal");
  await expect(button("Top mount")).toHaveAttribute("aria-pressed", "true");
  await click("Front mount");
  await click("Update proposed route");
  await click("Review estimate");
  await click("Scope");
  await expect(select).toHaveValue("front");
  await desk.getByText("Injector holder work",{exact:true}).click();
  await click("C5");
  await click("Close service plan");
  await click("Undo");
  await click("Review estimate");
  await click("Scope");
  await expect(select).toHaveValue("top");
  await expect(button("C5")).toHaveAttribute("aria-pressed", "true");
  await check();
});

// Exercise both sequences with real picks. Each starts on a fresh truck so
// the front-route checks don't depend on a previous hood animation.
async function openPhysicalKit(page: Page) {
  test.setTimeout(160000);
  const { click, button, total, panel, check } = await start(page);
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const canvas = map.locator("canvas[data-kit]");
  await click("Open hood");
  await click("Intake & upgrade");
  await click("Compare replacement parts");
  await click("Top mount");
  await click("Close-up");
  await expect(canvas).toHaveAttribute("data-kit", "IK-801HZ-T");
  await expect(panel).toContainText("280 × 300 × 76 mm");
  await expect(
    panel
      .getByLabel("Performance comparison")
      .getByText("Unknown", { exact: true }),
  ).toHaveCount(3);
  const pick = async (id: string) => {
    // The renderer intentionally unpublishes its projected target in motion.
    await map.locator("canvas[data-kit]:not([data-moving])").waitFor();
    await expect(canvas).toHaveAttribute("data-kit-focus", /.+,/);
    const p = await canvas.evaluate((c) => {
      const [x, y] = c.getAttribute("data-kit-focus")!.split(",").map(Number);
      return { x: c.clientWidth * x, y: c.clientHeight * y };
    });
    if (await page.evaluate(() => navigator.maxTouchPoints > 0))
      await canvas.tap({ position: p });
    else await canvas.click({ position: p });
    await expect(button(id)).toHaveAttribute("aria-pressed", "true");
  };
  return { click, button, total, panel, check, map, canvas, pick };
}

test("physical kit picks follow the hood hinge without leaving stale targets", async ({
  page,
}) => {
  const { click, total, panel, check, map, canvas, pick } = await openPhysicalKit(page);
  await pick("Thermo fan");
  await click("Checks");
  await panel.getByRole("button", { name: /Hood & movement/ }).click();
  await expect(map.locator("[data-mount]")).toContainText("Check gap");
  const track = await canvas.evaluateHandle((c) => {
    const sample = { stale: false };
    const observer = new MutationObserver(() => {
      if (c.hasAttribute("data-moving") && c.hasAttribute("data-kit-focus"))
        sample.stale = true;
    });
    observer.observe(c, { attributeFilter: ["data-moving", "data-kit-focus"] });
    return { sample, observer };
  });
  await click("Close hood");
  await expect(map).toHaveAttribute("data-hood", "closed");
  await map.locator("canvas[data-kit]:not([data-moving])").waitFor();
  expect(await track.evaluate(({sample, observer}) => {
    observer.disconnect();
    return sample.stale;
  })).toBe(false);
  await pick("Bonnet scoop");
  await expect(panel).toContainText("450 × 470 × 60");
  await click("Open hood");
  await expect(map).toHaveAttribute("data-hood", "open");
  await pick("Thermo fan");
  await expect(total).toHaveText("Empty");
  await check();
});

test("physical kit picks switch routes and clear on reference and cancel", async ({
  page,
}) => {
  const { click, button, total, panel, check, canvas, pick } = await openPhysicalKit(page);
  await click("Front mount");
  await expect(canvas).toHaveAttribute("data-kit", "IK-801HZ-S2F");
  await expect(panel).toContainText("automatic cooler");
  await pick("Front core");
  await click("Components");
  await expect(button("Thermo fan")).toHaveCount(0);
  await expect(button("Front core")).toBeVisible();
  await click("Factory reference");
  await expect(canvas).toHaveCount(0);
  await click("Top mount");
  await click("Cancel");
  await expect(canvas).toHaveCount(0);
  await expect(total).toHaveText("Empty");
  await check();
});
test("catalog-only geometry stays proposed until clear", async ({ page }) => {
  test.setTimeout(90000);
  const { click, total, check } = await start(page);
  const canvas = page
    .getByRole("region", { name: "Live vehicle map" })
    .locator("canvas[data-kit]");
  await click("Open hood");
  await click("Intake & upgrade");
  await click("Compare replacement parts");
  await click("Top mount");
  await click("Add proposal to plan");
  await expect(total).toHaveText("Awaiting quote");
  await expect(canvas).toHaveCount(1);
  await click("Review estimate");
  await click("Scope");
  await expect(
    page.getByText(/Proposed · IK-801HZ-T · Revision/),
  ).toBeVisible();
  await click("Clear plan");
  await click("Close service plan");
  await expect(canvas).toHaveCount(0);
  await expect(total).toHaveText("Empty");
  await check();
});
test("documented training package shares exactly two operations and never reprices pinned A", async ({
  page,
}) => {
  test.setTimeout(150000);
  const { click, button, total, panel, desk, check } = await start(page, false);
  await page.getByText("Practice examples", { exact: true }).click();
  await click("Try parts comparison");
  await click("Pin as A");
  await click("Close service plan");
  await click("Open hood");
  await click("Intake & upgrade");
  await click("Compare replacement parts");
  await click("Top mount");
  await button("Fictional kit").press("Enter");
  const table = panel.getByRole("table");
  const after = table.locator("tbody tr td:last-child");
  await expect(after).toHaveText(["$966.00", "On hold", "On hold", "On hold"]);
  await click("Components");
  await click("Clamps");
  await expect(panel).toContainText("Qty 4");
  await click("Separate access");
  await expect(after).toHaveText([
    "$966.00",
    "$570.00",
    "285 min",
    "$1,536.00",
  ]);
  await expect(panel).toContainText("+$1,290.00");
  await click("Shared access");
  await expect(after).toHaveText([
    "$966.00",
    "$530.00",
    "265 min",
    "$1,496.00",
  ]);
  await expect(panel).toContainText("+$1,250.00");
  await expect(total).toHaveText("$246.00");
  await click("HPD IK-801HZ-T");
  await expect(after).toHaveText(["On hold", "On hold", "On hold", "On hold"]);
  await expect(panel).not.toContainText(/1,496|EXERCISE-TM|\+6 hp/);
  await click("Cancel");
  await expect(total).toHaveText("$246.00");
  await click("Compare replacement parts");
  await click("Top mount");
  await click("Fictional kit");
  await click("Shared access");
  await button("Add proposal to plan").dblclick();
  await expect(total).toHaveText("$1,496.00");
  await click("Review estimate");
  const totals = desk
    .getByRole("table", { name: "Visit totals" })
    .getByRole("row")
    .filter({ hasText: "Customer total" })
    .getByRole("cell");
  await expect(totals).toHaveText(["$246.00", "$1,496.00", "+$1,250.00"]);
  await click("Preview B");
  const doc = desk
    .frameLocator('iframe[title="Customer draft"]')
    .locator("body");
  await expect(doc).toContainText("Customer totalUSD 1496.00");
  expect(await doc.innerHTML()).not.toMatch(
    /EXERCISE-TM|Demo T1|EX-1|Fictional 4D|bench|g\/s|turbo.intake|61000/,
  );
  await click("Close preview");
  await click("Scope");
  await expect(desk.getByText(/Proposed · EXERCISE-TM · EX-1/)).toBeVisible();
  await click("Close service plan");
  await click("Undo");
  await expect(total).toHaveText("$246.00");
  await click("Review estimate");
  await expect(totals).toHaveText(["$246.00", "$246.00", "$0.00"]);
  await click("End estimate example");
  await click("Close service plan");
  await expect(total).toHaveText("Empty");
  await expect(page.locator("body")).not.toContainText("EXERCISE-TM");
  expect(
    await page.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
  ).not.toMatch(/EXERCISE-TM|Training rig|chargeKit/);
  await page.reload();
  await click("Work");
  await expect(total).toHaveText("Empty");
  await check();
});

test("proposal revisions, removed scope and vehicle boundaries never inherit a preview", async ({
  page,
}) => {
  test.setTimeout(90000);
  const trucks = ["alpha", "beta"].map((id) => ({
    id,
    name: id,
    version: "cruiser.record.1",
    family: "HDJ81",
    entries: [],
  }));
  await page.addInitScript(
    (trucks) =>
      localStorage.setItem(
        "cruiser-copilot:garage:v1",
        JSON.stringify({ active: "alpha", trucks, cases: {} }),
      ),
    trucks,
  );
  await page.clock.install({ time: new Date("2026-01-14T10:00:00Z") });
  const { click, button, panel, total, check } = await start(page, false);
  await expect(button("Open vehicle records")).toContainText("alpha");
  await click("Intake & upgrade");
  const propose = async () => {
    await click("Compare replacement parts");
    await click("Top mount");
    await click("Add proposal to plan");
  };
  await click("Compare replacement parts");
  await click("Top mount");
  await page.clock.setFixedTime(new Date("2026-01-15T10:00:00Z"));
  await click("Add proposal to plan");
  await expect(total).toHaveText("Empty");
  await propose();
  await expect(total).toHaveText("Awaiting quote");
  await click("Remove Intercooler proposal");
  await expect(total).toHaveText("Empty");
  await click("Undo");
  await expect(total).toHaveText("Awaiting quote");
  await click("Compare replacement parts for Intercooler proposal");
  await expect(button("HPD IK-801HZ-T")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  for (const id of ["beta", "alpha"]) {
    await click("Open vehicle records");
    const records = page.getByRole("dialog", { name: "Vehicle records" });
    if (id === "beta") {
      await switchWithDraft(page, records, id, false);
      await records.getByRole("button", { name: "Close vehicle records" }).click();
      await expect(button("Open vehicle records")).toContainText("alpha");
      await expect(total).toHaveText("Awaiting quote");
      await expect(panel).toHaveCount(1);
      await click("Open vehicle records");
      await switchWithDraft(page, records, id, true);
    } else {
      await records.getByLabel("Active vehicle").selectOption(id);
    }
    await records
      .getByRole("button", { name: "Close vehicle records" })
      .click();
    await expect(button("Open vehicle records")).toContainText(id);
    await expect(panel).toHaveCount(0);
    await expect(total).toHaveText("Empty");
    await expect(button("Undo")).toHaveCount(0);
    await expect(page.locator("[data-mount]")).toHaveCount(0);
  }
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("cruiser-copilot:garage:v1")!).trucks,
    ),
  ).toEqual(trucks);
  await check();
});

for (const via of ["truck", "planner"]) {
  test("standalone pipe decision from " + via, async ({ page }) => {
    const { click, desk, check } = await start(page, false);
    if (via === "truck") {
      for (const label of [
        "Open hood",
        "Intake & upgrade",
        "Compare replacement parts",
        "Top mount",
        "HPD IK-801HZ-T",
        "Add proposal to plan",
        "Review estimate",
        "Scope",
      ])
        await click(label);
    } else {
      await click("Review service work");
      await click("Intercooler proposal");
      await desk
        .getByLabel("Proposed intercooler location")
        .selectOption("top");
    }
    await expect(desk).toContainText("0 holders");
    await expect(desk.getByLabel("Intake pipe comparison")).toHaveValue(
      "unknown",
    );
    await check();
  });
}

// Only test data crosses the ordinary file input. Never select exercise mode.
function standalonePacket(date: string) {
  const packet = emptyPacket(),
    source = "TEST ONLY · no real application or offer",
    revision = "TEST-ONLY";
  const template = sealExercise().packet;
  const before = {
    kind: "observed" as const,
    configuration: "Test rig",
    date,
    through: date,
    source,
    method: "fixture",
    rpm: 2000,
    load: "fixed",
    conditions: "test",
    readings: { power: { unit: "hp", value: 1, point: "fixture" } },
  };
  const study = (packet.chargeStudy = {
    ...exampleKit("separate").study!,
    sku: topSku,
    reviewed: date,
    expires: date,
    configuration: before.configuration,
    revision,
    measurements: {
      before: { ...before, route: "baseline", kitRevision: "" },
      after: { ...before, route: "top", kitRevision: revision },
    },
  });
  const contents = study.items
    .filter((i) => i.included)
    .map(({ part, quantity }) => ({ part, quantity }));
  packet.kits.push({
    part: study.bundle,
    contents,
    source,
    authority: "manufacturer",
  });
  packet.parts.push({
    id: study.bundle,
    number: topSku,
    brand: "HPD",
    revision,
    source,
  });
  for (const i of study.items) {
    packet.parts.push({
      id: i.part,
      number: i.part,
      brand: "TEST ONLY",
      source,
      revision,
    });
    packet.applications.push({
      ...template.applications[0],
      part: i.part,
      target: itemSite(topSku, i.id),
      source,
      inspection: study.inspection,
      equipment: equipmentFor(study),
      places: Array.from({ length: i.quantity }, (_, n) =>
        position(i.id, n + 1),
      ),
    });
  }
  for (const id of [
    study.bundle,
    ...study.items.filter((i) => !i.included).map((i) => i.part),
  ]) {
    packet.offers.push({
      ...template.offers[0],
      id,
      part: id,
      sku: id,
      source,
      pack: 1,
      unitMinor: 100,
      observed: date,
      validThrough: date,
      stock: "available",
      available: 10,
      leadDays: 1,
    });
  }
  return packetSchema.parse(packet);
}
test("ordinary standalone study • no holders, priced through the evidence editors", async ({
  page,
}) => {
  test.setTimeout(150000);
  const day = "2026-01-14";
  await page.clock.setFixedTime(new Date(day + "T13:00:00Z"));
  const { click, button, total, desk, panel, check } = await start(page, false);
  const packet = standalonePacket(day);
  await click("Review service work");
  await click("Parts");
  await desk
    .getByLabel("Sourcing packet")
    .setInputFiles({
      name: "synthetic.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(packet)),
    });
  await expect(desk.getByText(/Draft updated/)).toBeVisible();
  await click("Close service plan");
  await click("Open hood");
  await click("Intake & upgrade");
  for (const action of ["cancel", "add"]) {
    await click("Compare replacement parts");
    await click("Top mount");
    await click("HPD IK-801HZ-T");
    await expect(panel).toContainText("TEST-ONLY");
    await expect(total).toHaveText("Empty");
    if (action === "cancel") await click("Cancel");
    else await button("Add proposal to plan").dblclick();
  }
  await expect(total).toHaveText("Awaiting quote");
  await expect(button("Remove Intercooler proposal")).toHaveCount(1);
  await click("Remove Intercooler proposal");
  await expect(total).toHaveText("Empty");
  await click("Undo");
  await click("Review estimate");
  await click("Scope");
  const pipe = desk.getByLabel("Intake pipe comparison");
  await expect(pipe).toHaveValue("unknown");
  await expect(desk).toContainText("0 holders");
  await pipe.selectOption("original");
  await click("Parts");
  const parts = desk.getByRole("region", { name: "Parts sourcing" });
  await parts.getByLabel(/kit count/).fill("1");
  const dialog = page.waitForEvent("dialog").then(async (d) => {
    const message = d.message();
    await d.accept();
    expect(message).toContain("Change the shared offer");
    expect(message).toContain("Above engine");
  });
  await parts
    .getByLabel("Selected offer for " + topSku)
    .selectOption(packet.chargeStudy!.bundle);
  await dialog;
  for (const extra of ["hardware", "wiring"]) {
    await parts
      .getByLabel("Selected offer for exercise-" + extra)
      .selectOption("exercise-" + extra);
  }
  await click("Labor");
  const labor = desk.getByRole("region", { name: "Labor planning" });
  await labor.getByText("Enter time, rates or shared work").click();
  await expect(labor.locator('option[value="review:intake"]')).toHaveCount(0);
  const input = (key: string) => labor.locator('[name="' + key + '"]');
  for (const [id, minutes] of Object.entries({
    shop: 0,
    "air-baseline": 10,
    "charge-measure": 15,
    "charge-route": 15,
    "charge-open": 25,
    proposal: 85,
    "charge-close": 30,
  })) {
    await labor
      .getByLabel("Evidence for")
      .selectOption(minutes ? "time:" + id : "shop");
    if (minutes) {
      await input("billing").selectOption("yes");
      await input("qualified").check();
      await input("equipped").check();
    } else await input("currency").selectOption("USD");
    const fields: Record<string, string> = minutes
      ? {
          minutes: String(minutes),
          crew: "1",
          waiting: "0",
          skill: "Test technician",
          resources: "Test tools",
        }
      : { amount: "120", effective: day, expires: day };
    await input("kind").selectOption("shop");
    for (const [k, v] of Object.entries({
      ...fields,
      source: "Test source",
      revision: "TEST",
      reviewer: "Fixture",
      reviewed: day,
      reason: "Test only",
    }))
      await input(k).fill(v);
    await click("Apply labor evidence");
    await expect(labor).toContainText("Evidence applied");
  }
  await click("Estimate");
  const estimate = desk.getByRole("region", { name: "Visit estimate" });
  const proof = async (scope: Locator) => {
    await scope
      .getByRole("combobox", { name: "Currency", exact: true })
      .selectOption("USD");
    for (const [name, value] of Object.entries({
      Source: "Test only",
      "Source revision": "TEST",
      Reviewer: "Test",
      Effective: day,
      Expires: day,
    }))
      await scope.getByLabel(name, { exact: true }).fill(value);
  };
  const policy = estimate
    .locator("details")
    .filter({ hasText: "Pricing and charges" })
    .last();
  await policy.locator("summary").click();
  await proof(policy);
  await policy
    .getByLabel("Policy and tax basis")
    .fill("Fictional zero charges");
  await policy.getByLabel("Shipment freight").selectOption("absorb");
  for (const title of ["Fee", "Discount", "Tax"]) {
    await policy.getByLabel(title + " treatment").selectOption("amount");
    await policy
      .getByLabel(title === "Tax" ? "Tax in basis points" : title + " amount")
      .fill("0");
  }
  for (const id of [topSku, "exercise-hardware", "exercise-wiring"]) {
    const row = estimate
      .locator("details")
      .filter({ hasText: id + " · rev TEST-ONLY" })
      .last();
    await row.locator("summary").click();
    await proof(row);
    await row.getByLabel("Customer treatment").selectOption("sell");
    await row
      .getByRole("combobox", { name: "Selling unit" })
      .selectOption("each");
    await row
      .getByLabel("Price per selling unit")
      .fill(id === topSku ? "900" : "15");
  }
  const table = estimate.getByRole("table", { name: "Visit totals" });
  await expect(desk).toContainText("0 holders");
  for (const [name, value] of Object.entries({
    "Customer parts": "$930.00",
    "Tech min": "180",
    Labor: "$360.00",
    "Customer total": "$1,290.00",
  }))
    await expect(
      table.getByRole("row").filter({ hasText: name }).getByRole("cell"),
    ).toHaveText(value);
  await click("Close service plan");
  await expect(total).toHaveText("$1,290.00");
  await click("Compare replacement parts for Intercooler proposal");
  await expect(panel).toContainText("Reviewed pair");
  await click("Cancel");
  for (const choice of ["changed", "unknown"]) {
    await click("Review estimate");
    await click("Scope");
    await pipe.selectOption(choice);
    await expect(desk).toContainText("0 holders");
    await click("Estimate");
    await expect(table.locator("tfoot")).toContainText("On hold");
    await click("Close service plan");
    await expect(total).toHaveText("Awaiting quote");
    await click("Compare replacement parts for Intercooler proposal");
    await expect(
      panel
        .getByLabel("Performance comparison")
        .getByText("Unknown", { exact: true }),
    ).toHaveCount(3);
    await click("Cancel");
  }
  await check();
});

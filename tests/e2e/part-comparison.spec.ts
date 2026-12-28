import { expect, test, type Page } from "@playwright/test";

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
  await click("Plan work");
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
  await click("Try parts comparison");
  await click("Pin as A");
  await click("Close service plan");
  await expect(total).toHaveText("$246.00");
  await click("Open hood");
  await click("Find Fuel filter");
  await click("Compare parts");
  await expect(button("Explore")).toBeInViewport();
  const products = panel.getByRole("article");
  await expect(products).toHaveCount(4);
  const oem = products.filter({ hasText: "Genuine Toyota" });
  await expect(oem).toContainText("Supplier offers (2)");
  await expect(oem).toContainText("+$6.00");
  await click("Preview · DEMO-DROP-IN");
  await expect(panel).toContainText("$258.00");
  await expect(button("Plan work")).toBeInViewport();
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
  await expect(panel).toContainText("Backordered");
  await expect(panel).not.toContainText("$6.00 freight");
  await expect(total).toHaveText("$246.00");
  await click("Explore");
  await click("Plan work");
  await expect(panel).toHaveCount(0);
  await expect(total).toHaveText("$246.00");
  await click("Compare parts for Fuel filter service");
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
    .getByRole("button", { name: "Compare parts", exact: true })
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
  await click("Try parts comparison");
  await click("Close service plan");
  await click("Compare parts for Fuel filter service");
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
  await click("Compare parts");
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
  await click("Compare parts for Injector holder C5");
  await click("Preview · DEMO-OE-HOLDER");
  await click("Apply to plan · on hold");
  await expect(total).toHaveText("On hold");
  await click("Compare parts for Injector holder C2");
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
  await click("Compare parts");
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
  await click("Compare parts");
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
  await click("Compare parts");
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

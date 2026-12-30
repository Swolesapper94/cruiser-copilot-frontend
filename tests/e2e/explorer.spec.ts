import { expect, test } from "@playwright/test";
import { openTroubleshooting } from "./workspace-controls";

// These journeys hydrate the same map. Allow a cold software renderer to
// start, then keep the shorter assertions for actual interactions.
const mapStartup = 80_000;

test("explores the truck, isolates a pump and carries the observed symptom into diagnosis", async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.goto("/");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  await expect(map.locator("canvas")).toBeVisible({ timeout: mapStartup });
  await page.getByLabel("Assemble truck").click();
  await expect(page.getByLabel("Assembly separation")).toHaveValue("0");
  // On the assembled shell the exposed surface owns the hit. Assembly
  // isolation is available after selecting a system in the exploded truck.
  await map.locator("canvas").click();
  await expect(map.getByRole("region", { name: "Panel details" })).toBeVisible();
  await expect(map.getByRole("button", { name: /^Explode (LH|RH) · / })).toBeVisible();
  await map.getByRole("button", { name: "Back to 3D" }).click();
  await page.getByLabel("Explode truck").click();
  await page.getByLabel("Search assemblies").fill("pump");
  await page
    .getByRole("button", { name: "Injection pump", exact: true })
    .click();
  await page.getByRole("button", { name: "Isolate assembly" }).click();
  await page.getByLabel("Explode components").click();
  await expect(page.getByLabel("Assembly separation")).toHaveValue("100");
  await openTroubleshooting(page);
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
  test.setTimeout(180000);
  await page.goto("/?assembly=pump");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  await expect(map.locator("canvas")).toBeVisible({ timeout: mapStartup });
  await map.getByRole("button", { name: /04 Roller ring/ }).click();
  await expect(map.getByText(/Four rollers support/).filter({ visible: true })).toBeVisible();
  await map.getByText(/RM172E · FU-51/).filter({ visible: true }).click();
  await expect(map.getByText("FU-51 · PDF page 190")).toBeVisible();
  await map
    .getByRole("button", { name: /Positioned by.*Hydraulic timer/ })
    .click();
  await expect(
    map.getByRole("heading", { name: "Hydraulic timer" }),
  ).toBeVisible();
  await map.getByRole("button", { name: /07 Distributive head/ }).click();
  await map.getByRole("button", { name: /Inspect Distributive head/ }).click();
  // The port letters stay hidden while the camera turns. Wait for the
  // actual transition, then keep the same assertions for all six outlets.
  await expect(map.locator("canvas")).not.toHaveAttribute("data-moving", "true", {
    timeout: 15000,
  });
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
  await openTroubleshooting(page);
  await expect(map.getByLabel("Vehicle model")).toHaveValue("");
  await map.getByLabel("Vehicle model").selectOption("HDJ81V");
  await map.getByLabel("Observed symptom").selectOption("Will not start");
  await map.getByRole("button", { name: /Diagnose HDJ81V/ }).click();
  // Navigation can finish while the case still says "Loading session".
  // Check the route and the first usable question within the same window.
  const handoff = { timeout: 15000 };
  await Promise.all([
    expect(page).toHaveURL(/\/diagnose\/[^/?#]+\?assembly=pump(?:&|$)/, handoff),
    expect(
      page
        .getByRole("region", { name: "Current question" })
        .getByRole("heading", { name: /crank at normal speed/ }),
    ).toBeVisible(handoff),
  ]);
  await expect(page.getByText(/80 Series · 1HD-T HDJ81V/)).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Viewed component: Distributive head/ }),
  ).toBeVisible();
});

test("keeps the pump explorable without metadata", async ({ page }) => {
  test.setTimeout(120000);
  await page.route("**/api/assemblies/1hd-t/injection-pump", (route) =>
    route.abort(),
  );
  await page.goto("/?assembly=pump");
  await expect(
    page.getByText(/Manual links and catalogue unavailable/),
  ).toBeVisible({ timeout: mapStartup });
  await page.getByRole("button", { name: /06 Plunger/ }).click();
  await expect(
    page.getByRole("heading", { name: "Plunger & spill ring" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Show whole truck" }).click();
  await expect(page.getByLabel("Search assemblies")).toBeVisible();
});

test("navigates from part to check and back, keeping reference data local", async ({
  page,
}) => {
  test.setTimeout(75000);
  await page.goto("/?assembly=pump");
  await page.getByRole("button", { name: /09 Hydraulic timer/ }).click();
  await page.getByRole("button", { name: "Failure modes & specs" }).click();
  const d = page.getByRole("dialog", { name: "Pump diagnostics" });
  await expect(d.getByLabel("Pump group")).toHaveValue("timer");
  await d.getByRole("button", { name: "Tests & specs" }).click();
  await d.getByLabel("Search pump diagnostics").fill("FU-78");
  await expect(
    d.getByRole("heading", { name: "Automatic advance curve" }),
  ).toBeVisible();
  await expect(d.getByText(/procedure and appendix disagree/)).toBeVisible();
  await expect(d.getByText("FU-78 · PDF 217").first()).toBeVisible();
  await d
    .getByText("Validate the stand configuration", { exact: true })
    .click();
  await expect(d.getByText(/Record test nozzle/)).toBeVisible();
  const local = d.getByLabel("Local reference JSON");
  const file = {
    name: "fixture.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  };
  await local.setInputFiles(file);
  await expect(d.getByRole("status")).toContainText("File rejected");
  const fixture = {
    status: "reference-only",
    version: "rm172e.pump.1",
    vehicleMatched: false,
    source: { publication: "RM172E", engine: "1HD-T" },
    facts: [
      {
        id: "fixture",
        check: "advance",
        quantity: "Synthetic row",
        unit: "mm",
        kind: "nominal",
        values: [98765],
        scope: "Fixture",
        condition: "",
        sources: ["FU-78"],
      },
    ],
  };
  const sent: string[] = [];
  page.on("request", (r) => {
    if (r.postData()?.includes("Synthetic row")) sent.push(r.url());
  });
  await local.setInputFiles({
    ...file,
    buffer: Buffer.from(JSON.stringify(fixture)),
  });
  await expect(d.getByText("98765 mm")).toBeVisible();
  await d.getByRole("button", { name: "Clear local data" }).click();
  await expect(d.getByText("98765 mm")).toHaveCount(0);
  await d
    .getByRole("button", { name: /Hydraulic timer ·/ })
    .first()
    .click();
  await expect(d.getByText("Direct check").first()).toBeVisible();
  await d.getByRole("button", { name: /Show in 3D/ }).click();
  await expect(d).toBeHidden();
  expect(sent).toEqual([]);
  await page.getByRole("button", { name: "Failure modes & specs" }).click();
  await d.getByRole("button", { name: "Reset filters" }).click();
  await d.getByLabel("Pump symptom").selectOption("stop");
  await expect(
    d.getByRole("heading", { name: /Fuel delivery persists/ }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(d).toBeHidden();
});

test("follows the fuel path between assemblies, focuses a shim and returns to the previous node", async ({
  page,
}) => {
  test.setTimeout(85000);
  await page.goto("/?assembly=pump&component=delivery");
  const view = page.getByRole("region", { name: "Live vehicle map" });
  await expect(
    view.getByRole("heading", { name: "Delivery valves" }),
  ).toBeVisible();
  await view.getByRole("button", { name: /Feeds.*Nozzle holder/ }).click();
  await expect(
    view.getByRole("heading", { name: "Nozzle holder" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/assembly=injectors&component=holder/);
  await view.getByRole("button", { name: "Back to Delivery valves" }).click();
  await expect(
    view.getByRole("heading", { name: "Delivery valves" }),
  ).toBeVisible();
  await view.getByRole("button", { name: "Show whole truck" }).click();
  await view.getByLabel("Search assemblies").fill("capsule shim");
  await view.getByRole("button", { name: "Capsule shim", exact: true }).click();
  await view.getByText(/RM172E · FU-18/).click();
  await expect(view.getByText("FU-18 · PDF page 157")).toBeVisible();
  await view.getByRole("button", { name: "Inspect Capsule shim" }).click();
  await view.getByRole("button", { name: "Back to assembly" }).click();
  await view.getByRole("button", { name: "View options", exact: true }).click();
  await view.getByRole("button", { name: "Toggle part markers" }).click();
  await expect(view.getByRole("button", { name: /^Locate / })).toHaveCount(17);
  await view
    .getByRole("button", { name: "Locate Needle", exact: true })
    .click();
  await expect(
    view.getByRole("heading", { name: "Needle", exact: true }),
  ).toBeVisible();
  await view.getByRole("button", { name: "Expand view" }).click();
  await page.keyboard.press("Escape");
  await expect(view.getByRole("button", { name: "Expand view" })).toBeVisible();
  if (test.info().project.name === "chromium") {
    await view.getByRole("button", { name: "View options", exact: true }).click();
    const download = page.waitForEvent("download");
    await view
      .getByRole("button", { name: "Save high-resolution PNG" })
      .click();
    const file = await download;
    expect(file.suggestedFilename()).toBe("lc80-injectors-needle.png");
    const { readFile } = await import("node:fs/promises");
    const png = await readFile(await file.path());
    expect(
      Math.max(png.readUInt32BE(16), png.readUInt32BE(20)),
    ).toBeGreaterThan(3000);
  }
});

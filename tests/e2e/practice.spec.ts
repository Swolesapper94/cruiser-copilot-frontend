import { test, expect, type Page } from "@playwright/test";

async function bench(page: Page, url: string) {
  test.setTimeout(240_000);
  const issues: string[] = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("request", (r) => {
    if (r.method() !== "GET" && /api\/(sessions|garage)/.test(r.url()))
      issues.push("Unexpected write");
  });
  page.on("console", (m) => {
    if (/Shader Error|VALIDATE_STATUS/.test(m.text())) issues.push(m.text());
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?" + url);
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const btn = (name: string) => map.getByRole("button", { name, exact: true });
  const dialog = page.getByRole("dialog", { name: "Component map" });
  const check = async () => {
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(issues).toEqual([]);
  };
  return { map, btn, dialog, check };
}

test("blind practice can be solved from the engine traces without changing the truck", async ({
  page,
}) => {
  const { map, btn, dialog, check } = await bench(
    page,
    "assembly=bottom&trace=running",
  );
  const layer = map.locator("canvas[data-route]");
  await expect(layer).toHaveAttribute("data-route", "running", {
    timeout: 90000,
  });
  await btn("Blind practice").click();
  const scope = map.getByRole("group", { name: "Virtual instruments" });
  const exercise = map.getByRole("group", { name: "Diagnostic practice" });
  await expect(exercise).toContainText("Unknown fault");
  await expect(map.getByLabel("Simulated fault")).toHaveCount(0);
  await expect(map.getByLabel("Affected cylinder")).toHaveCount(0);
  await expect(btn("Fault & tests")).toHaveCount(0);
  await expect(btn("Check diagnosis")).toBeDisabled();
  await scope.getByRole("button", { name: "Needle", exact: true }).click();
  await btn("Inspect needle on cylinder 4").click();
  await expect(layer).toHaveAttribute("data-route", "needle", {
    timeout: 30000,
  });
  await expect
    .poll(async () =>
      Number(await map.getByLabel("Mechanism position").inputValue()),
    )
    .toBeGreaterThan(0.8);
  await expect(exercise).toContainText("Unknown fault");
  await expect(
    map.getByText(/Stuck closed|Gate stuck open|Shaft stopped/, {
      exact: true,
    }),
  ).toHaveCount(0);
  await btn("Compression check").click();
  await expect(
    dialog.getByText("Compression as an alternative").first(),
  ).toBeVisible();
  await btn("Close component map").click();
  // Diagnose using only the public traces and gauges at the default
  // warm high-load point. No answer key in the URL, DOM or test harness.
  const missingNeedle = (channel = "needle") =>
    scope
      .locator(
        "button[aria-label^='Inspect " + channel + "'] svg:first-of-type",
      )
      .evaluateAll(
        (rows) =>
          rows.findIndex(
            (row) =>
              !row.children[1].getAttribute("d")?.match(/ (?!22\.00)\d+\.\d+/),
          ) + 1,
      );
  const stuck = await missingNeedle();
  await scope.getByRole("button", { name: "Burn", exact: true }).click();
  const missed = await missingNeedle("burn");
  await scope.getByRole("button", { name: "Needle", exact: true }).click();
  const values = await scope
    .getByRole("meter")
    .evaluateAll((nodes) =>
      Object.fromEntries(
        nodes.map((n) => [
          n.getAttribute("aria-label"),
          Number(n.getAttribute("value")),
        ]),
      ),
    );
  const [speed, , bypass] = await map
    .getByLabel("Relative turbo response")
    .locator("span")
    .evaluateAll((nodes) =>
      nodes.map((n) =>
        parseFloat((n as HTMLElement).style.getPropertyValue("--gauge")),
      ),
    );
  const fault = missed
    ? stuck
      ? "drag"
      : "cylinder"
    : speed === 0
      ? "rotor-contact"
      : bypass === 100
        ? "boost-control"
        : values["Cold stop"] > 0
          ? "cold-advance"
          : values["Diaphragm pressure"] === 0
            ? "membrane-leak"
            : values["Housing pressure"] < 0.3
              ? "regulator-drift"
              : values["Timer travel"] === 0
                ? "timer-drag"
                : values["Governor request"] === 0
                  ? "speed-control"
                  : "spill-binding";
  const position = await map.getByLabel("Mechanism position").inputValue();
  const guess = map.getByLabel("Your diagnosis");
  await guess.selectOption(
    fault === "boost-control" ? "rotor-contact" : "boost-control",
  );
  await btn("Check diagnosis").click();
  await expect(exercise).toContainText("Try again");
  await guess.selectOption(fault);
  if (missed)
    await map.getByLabel("Your cylinder").selectOption(String(missed));
  await btn("Check diagnosis").click();
  await expect(exercise).toContainText("Correct diagnosis");
  await btn("Compare healthy").click();
  await expect(map.getByLabel("Mechanism position")).toHaveValue(position);
  expect(await missingNeedle()).toBe(0);
  expect(
    await scope
      .locator("button[aria-label^='Inspect needle'] svg:first-of-type")
      .evaluateAll((rows) =>
        rows.every(
          (r) =>
            r.children[0].getAttribute("d") === r.children[1].getAttribute("d"),
        ),
      ),
  ).toBe(true);
  await btn("Show fault").click();
  expect(await missingNeedle()).toBe(stuck);
  await btn("Fault & tests").click();
  await expect(dialog).toBeVisible();
  await btn("Close component map").click();
  await btn("Next case").click();
  await expect(exercise).toContainText("Unknown fault");
  await expect(guess).toHaveValue("");
  await btn("Reveal").click();
  await expect(exercise).toContainText("Answer revealed");
  await btn("End practice").click();
  await expect(map.getByLabel("Simulated fault")).toHaveValue("");
  await check();
});

test("circuit path traces stop at a simulated break and link to the source parts", async ({
  page,
}) => {
  const { btn, dialog, check } = await bench(
    page,
    "assembly=alternator&component=lamp",
  );
  await expect(btn("Wiring diagrams")).toBeEnabled({ timeout: 90000 });
  await btn("Wiring diagrams").click();
  const diagram = page.getByRole("dialog", { name: "Wiring diagrams" });
  const branch = diagram.getByLabel("Wiring branch");
  const field = diagram.getByRole("group", { name: "Documented circuit path" });
  const pick = (key: string) =>
    field
      .locator('[data-model="' + key + '"]')
      .locator("..")
      .click();
  await expect(branch).toHaveValue("lamp");
  await expect(diagram.getByRole("link")).toHaveCount(0);
  await expect(diagram).toContainText("CH-3");
  await expect(field.locator("canvas")).toBeVisible();
  await expect(field).toHaveAttribute("data-moving", "false");
  await btn("Play circuit trace").click();
  await expect(field).toHaveAttribute("data-moving", "true");
  await btn("Pause circuit trace").click();
  await pick("distribution.chg");
  await btn("Simulate open").click();
  await expect(field.locator("[data-beyond=true]")).toHaveCount(1);
  await expect(diagram).toContainText("Downstream voltage is unknown");
  await diagram.getByRole("button", { name: "View component map" }).click();
  await expect(dialog).toContainText("CHG");
  await btn("Close component map").click();
  await btn("Restore path").click();
  await expect(field.locator("[data-beyond=true]")).toHaveCount(0);
  await branch.selectOption("fuel-cut");
  await expect(diagram).toContainText("W/G 4");
  await expect(field).toContainText("IG4 · 10");
  await pick("pump.solenoid");
  await expect(diagram).toContainText("F11 · 3 → 2");
  expect(await diagram.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(
    true,
  );
  await btn("Open in 3D").click();
  await expect(diagram).toHaveCount(0);
  await expect(page).toHaveURL(/assembly=pump.*component=solenoid/);
  await check();
});

test("manual references use the owner endpoint, and diagrams never fetch the private PDFs", async ({
  page,
}) => {
  await page.route("**/api/garage", (r) =>
    r.fulfill({
      json: {
        signedIn: true,
        history: [],
        until: Date.now() + 600000,
        version: "demo",
        fleet: { active: "", trucks: [], cases: {} },
      },
    }),
  );
  await page.route("**/api/garage/library", (r) =>
    r.fulfill({ json: { photos: { vehicle: "fixture" } } }),
  );
  const reads: string[] = [];
  await page.route("**/api/garage/files/**", (r) => {
    reads.push(r.request().url());
    return r.abort();
  });
  const { btn, check } = await bench(
    page,
    "assembly=alternator&component=lamp",
  );
  await expect(btn("Wiring diagrams")).toBeEnabled({ timeout: 90000 });
  await btn("Wiring diagrams").click();
  const diagram = page.getByRole("dialog", { name: "Wiring diagrams" });
  const branch = diagram.getByLabel("Wiring branch");
  await expect(diagram.getByRole("link", { name: /CH-3/ })).toHaveAttribute(
    "href",
    "/api/garage/files/engine#page=301",
  );
  const ids = await branch
    .locator("option")
    .evaluateAll((o) => o.map((n) => (n as HTMLOptionElement).value));
  expect([...ids].sort()).toEqual(
    [
      "lamp",
      "sense",
      "run",
      "output",
      "fuel-cut",
      "auto",
      "manual",
      "relay",
      "changeover",
      "timer",
      "super",
      "super-resistor",
      "super-feedback",
      "super-control",
      "fixed",
      "fixed-control",
      "tach-signal",
      "oil-gauge",
      "coolant-gauge",
      "volt-gauge",
      "relay-return",
    ].sort(),
  );
  for (const id of ids) {
    await branch.selectOption(id);
    await expect(diagram.locator("canvas")).toBeVisible();
    expect(await diagram.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(
      true,
    );
  }
  await branch.selectOption("coolant-gauge");
  await expect(diagram.getByRole("link", { name: /BE-60/ })).toHaveAttribute(
    "href",
    "/api/garage/files/chassis#page=613",
  );
  await branch.selectOption("relay-return");
  await expect(diagram.getByRole("link", { name: /ST-14/ })).toHaveAttribute(
    "href",
    "/api/garage/files/engine#page=282",
  );
  await branch.selectOption("super-resistor");
  await diagram
    .locator('[data-model="preheat.resistor"]')
    .locator("..")
    .click();
  await expect(
    diagram.getByRole("heading", { name: "Glow plug resistor" }),
  ).toBeVisible();
  await expect(diagram.getByRole("link", { name: /ST-7/ })).toHaveAttribute(
    "href",
    "/api/garage/files/engine#page=275",
  );
  await branch.selectOption("fixed-control");
  await expect(diagram).toContainText("IG1");
  await expect(diagram.locator('[data-model="preheat.resistor"]')).toHaveCount(
    0,
  );
  await branch.selectOption("fuel-cut");
  await expect(diagram.getByRole("link", { name: /W\/G 4/ })).toHaveAttribute(
    "href",
    "/api/garage/files/chassis#page=1001",
  );
  await page.keyboard.press("Escape");
  await expect(diagram).toHaveCount(0);
  expect(reads).toEqual([]);
  await check();
});

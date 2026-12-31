import { expect, test } from "@playwright/test";
import { GET } from "../../src/app/api/catalog/v1/registry/route";
import registry from "../../src/components/explorer/configurationRegistry.json";

test("factory references switch in one viewer and accept compatible backend additions", async ({
  page,
}) => {
  test.setTimeout(200000);
  const manual = registry.profiles.find((p) => p.id === "hdj80-1hdt-manual")!;
  const extra = { ...manual, id: "example-new", trim: "Example" };
  await page.route("**/api/catalog/v1/registry", (route) =>
    route.fulfill({
      json: { ...registry, profiles: [...registry.profiles, extra] },
    }),
  );
  await page.goto("/");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const select = map.getByLabel("Factory reference", { exact: true });
  const canvas = map.locator("canvas").first();
  await expect(canvas).toBeVisible({ timeout: 60000 });
  const original = await canvas.elementHandle();
  await select.focus();
  await expect(select.locator('option[value="example-new"]')).toHaveCount(1, {
    timeout: 25000,
  });
  await select.selectOption(extra.id);
  await expect(map).toHaveAttribute("data-configuration", extra.id);
  await expect(map).toHaveAttribute("data-transmission", "0");
  const body = map.getByRole("combobox", { name: "Body reference" });
  await expect(body).toHaveValue("uk92");
  await expect(map.getByText(/1HD-T automatic · Japan/)).toHaveCount(0);
  await expect(page).toHaveURL(/configuration=example-new/);
  await select.selectOption("hdj81-jp-199201-vx-at");
  await expect(map).toHaveAttribute("data-transmission", "1");
  await expect(body).toHaveValue("jp91spare");
  await expect(
    map.getByText(/HDJ81 · VX · JP · 1992-01 · Automatic · 1HD-T/),
  ).toBeVisible();
  await select.selectOption("");
  await expect(page).not.toHaveURL(/configuration=/);
  expect(await original!.evaluate((el) => el.isConnected)).toBe(true);
});

test("a linked fuel position survives navigation from valve to pipe to injector and back", async ({
  page,
}) => {
  test.setTimeout(200000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(
    "/?assembly=pump&component=delivery&cylinder=2&configuration=hdj80-1hdt-manual",
  );
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const path = map.getByRole("group", { name: "Fuel delivery path" });
  const pick = (name: string) =>
    path.getByRole("button", { name, exact: true }).click({ timeout: 30000 });
  // The server-rendered selection precedes both Garage hydration and WebGL.
  await expect(map.locator("canvas[data-separation]")).toBeVisible({
    timeout: 60000,
  });
  await expect(path).toBeVisible({ timeout: 30000 });
  await expect(map).toHaveAttribute("data-delivery", "2");
  await expect(map).toHaveAttribute("data-configuration", "hdj80-1hdt-manual", {
    timeout: 25000,
  });
  await pick("5");
  await expect(page).toHaveURL(/cylinder=5/);
  await pick("Pipe 5");
  await expect(page).toHaveURL(/component=line5/);
  await pick("Injector 5");
  await expect(map).toHaveAttribute("data-holder", "5");
  await pick("Valve");
  await expect(map).toHaveAttribute("data-delivery", "5");
  await expect(page).toHaveURL(/configuration=hdj80-1hdt-manual/);
  await pick("All");
  await expect(page).not.toHaveURL(/cylinder=/);
});

test("an unrecognized configuration stays unselected when the registry is unavailable", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.route("**/api/catalog/v1/registry", (r) =>
    r.fulfill({ status: 503 }),
  );
  await page.goto("/?configuration=missing");
  await expect(
    page.getByText("Reference unavailable. Showing all options."),
  ).toBeVisible({ timeout: 60000 });
  await expect(
    page.getByLabel("Factory reference", { exact: true }),
  ).toHaveValue("");
  await expect(page).not.toHaveURL(/configuration=/);
});

test("compare factory drawings without edits, then follow a specific component across references", async ({
  page,
}) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("request", (req) => {
    if (
      req.url().includes("/api/") &&
      !["GET", "HEAD", "OPTIONS"].includes(req.method())
    )
      errors.push("Unexpected write");
  });
  await page.goto("/");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const trigger = map.getByRole("button", { name: "Compare factory drawings" });
  const picker = map.getByLabel("Factory reference", { exact: true });
  const modal = page.getByRole("dialog", { name: "Compare factory drawings" });
  const left = modal.getByLabel("Left variant");
  const right = modal.getByLabel("Right variant");
  const query = modal.getByRole("searchbox");
  const manual = "hdj80-1hdt-manual",
    auto = "hdj81-jp-199201-vx-at";
  await expect(trigger).toBeVisible({ timeout: 60000 });
  await trigger.click();
  await expect(left).toHaveValue(manual);
  await expect(right).toHaveValue(auto);
  await expect(
    modal.getByRole("button", { name: /88\s*Differences/ }),
  ).toBeVisible();
  await expect(modal.getByText("RM184E MT-3", { exact: true })).toBeVisible();
  await expect(modal.getByText("RM184E AT-3", { exact: true })).toBeVisible();
  expect(await modal.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await modal.getByRole("button", { name: /1039\s*Shared/ }).click();
  await query.fill("injectors.holder");
  await expect(
    modal.getByRole("button", { name: /Open Nozzle holder/ }),
  ).toHaveCount(2);
  await query.clear();
  await modal.getByRole("button", { name: /376\s*Unresolved/ }).click();
  await query.fill("pump.acsd");
  await expect(modal.getByText("Check", { exact: true })).toHaveCount(2);
  await expect(
    modal.getByRole("button", { name: /Open Cold start/ }),
  ).toHaveCount(0);
  await query.clear();
  await modal.getByRole("button", { name: "Swap variants" }).click();
  await expect(right).toHaveValue(manual);
  await right.selectOption("hdj80-1hdt");
  await modal.getByRole("button", { name: /Unresolved/ }).click();
  await query.fill("manual.case");
  await expect(modal.getByText("Excluded", { exact: true })).toBeVisible();
  await expect(modal.getByText("Check", { exact: true })).toBeVisible();
  await modal.getByRole("button", { name: "Close comparison" }).focus();
  await page.keyboard.press("Escape");
  await expect(modal).toHaveCount(0);
  await expect(picker).toHaveValue("");
  await expect(page).not.toHaveURL(/configuration=|assembly=/);

  await picker.selectOption(auto);
  await expect(map).toHaveAttribute("data-transmission", "1");
  await trigger.click();
  await expect(left).toHaveValue(auto);
  await query.fill("flywheel");
  await expect(
    modal.getByRole("button", { name: /Open Flywheel.*HDJ81/ }),
  ).toHaveCount(0);
  await modal.getByRole("button", { name: /Open Flywheel.*HDJ80/ }).click();
  await expect(modal).toHaveCount(0);
  await expect(map).toHaveAttribute("data-configuration", manual);
  await expect(page).toHaveURL(/assembly=bottom/);
  await expect(page).toHaveURL(/component=flywheel/);
  await page.reload();
  await expect(map).toHaveAttribute("data-configuration", manual, {
    timeout: 60000,
  });
  await expect(page).toHaveURL(/component=flywheel/);
  expect(errors).toEqual([]);
});

test("included drawings work offline with no WebGL and keep the automatic converter distinct", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.route("**/api/catalog/v1/registry", (r) =>
    r.fulfill({ status: 503 }),
  );
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (kind: string, ...rest: unknown[]) {
        return kind.includes("webgl")
          ? null
          : Reflect.apply(get, this, [kind, ...rest]);
      },
    });
  });
  await page.goto("/?configuration=hdj80-1hdt-manual");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  await expect(map.getByText("Using included references")).toBeVisible({
    timeout: 60000,
  });
  await map.getByRole("button", { name: "Compare factory drawings" }).click();
  const modal = page.getByRole("dialog", { name: "Compare factory drawings" });
  await modal.getByRole("button", { name: /Unresolved/ }).click();
  await modal.getByRole("button", { name: "Review equipment" }).click();
  await modal.getByRole("button", { name: "Inspection checklist" }).click();
  await expect(
    modal.getByRole("button", { name: /^Inspect HDJ80/ }),
  ).toContainText("376 unresolved");
  await modal.getByRole("button", { name: "Equipment preview" }).click();
  await modal.getByLabel("Equipment check").selectOption("heater");
  await modal.getByRole("combobox", { name: /^Left · / }).selectOption("0");
  await modal.getByRole("combobox", { name: /^Right · / }).selectOption("0");
  await expect(modal.getByRole("status")).toContainText("372 of 376");
  const offline = modal.getByRole("region", { name: "Trial assembly" });
  await expect(offline).toContainText("3D needs WebGL");
  await expect(offline.locator("canvas")).toHaveCount(0);
  await modal.getByLabel("Equipment check").selectOption("chassis");
  await expect(
    modal.getByText("HDJ80 · Reference", { exact: true }),
  ).toBeVisible();
  await expect(
    modal.getByRole("combobox", { name: /^Right · / }).locator("option"),
  ).toHaveCount(2);
  await modal.getByRole("button", { name: "Back to drawings" }).click();
  await modal.getByRole("button", { name: /88\s*Differences/ }).click();
  await modal
    .getByRole("region", { name: "A442F automatic", exact: true })
    .locator("summary")
    .click();
  await modal
    .getByRole("button", {
      name: /Open Converter cover and impeller for HDJ81/,
    })
    .click();
  await expect(map).toHaveAttribute("data-transmission", "1");
  await expect(page).toHaveURL(/assembly=automatic/);
  await expect(page).toHaveURL(/component=converter/);
});

test("standalone preview serves only the published registry and defers to a configured API", async () => {
  const prior = process.env;
  try {
    process.env = { ...prior, VERCEL: "1", VERCEL_ENV: "preview" };
    delete process.env.CRUISER_API_ORIGIN;
    const response = GET();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(response.headers.get("X-Cruiser-Catalog")).toBe("paired-export");
    expect(await response.json()).toEqual(registry);
    process.env.CRUISER_API_ORIGIN = "https://api.example.invalid";
    expect(GET().status).toBe(404);
    delete process.env.CRUISER_API_ORIGIN;
    process.env.VERCEL_ENV = "production";
    expect(GET().status).toBe(404);
    delete process.env.VERCEL;
    delete process.env.VERCEL_ENV;
    expect(GET().status).toBe(404);
  } finally {
    process.env = prior;
  }
});

test("the paired API owns the registry URL when the proxy is configured", async ({
  request,
}) => {
  const response = await request.get("/api/catalog/v1/registry");
  expect(response.status()).toBe(200);
  expect(response.headers()["x-cruiser-catalog"]).toBeUndefined();
  expect(await response.json()).toEqual(registry);
});

test("equipment trials follow their reference without writing to the truck", async ({
  page,
}) => {
  test.setTimeout(130000);
  const writes: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("request", (r) => {
    if (
      r.url().includes("/api/") &&
      !["GET", "HEAD", "OPTIONS"].includes(r.method())
    )
      writes.push(r.method());
  });
  await page.goto("/");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const trigger = map.getByRole("button", { name: "Compare factory drawings" });
  await expect(trigger).toBeVisible({ timeout: 60000 });
  const store = () =>
    page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
  const url = page.url();
  const initial = await store();
  const registryResponse = page.waitForResponse((r) =>
    r.url().endsWith("/api/catalog/v1/registry"),
  );
  await trigger.click();
  await registryResponse;
  const dialog = page.getByRole("dialog", { name: "Compare factory drawings" });
  const click = (name: string | RegExp) =>
    dialog.getByRole("button", { name }).click();
  const check = dialog.getByLabel("Equipment check", { exact: true });
  const left = dialog.getByRole("combobox", { name: /^Left · / });
  const right = dialog.getByRole("combobox", { name: /^Right · / });
  const pending = dialog.getByRole("status");
  await click(/376\s*Unresolved/);
  await dialog.getByRole("searchbox").fill("pump.acsd");
  const acsd = dialog.getByRole("button", { name: /Check Cold start.*HDJ80/ });
  await acsd.focus();
  await page.keyboard.press("Enter");
  await expect(check).toBeFocused();
  await expect(check).toHaveValue("acsd");
  await expect(check.locator("option")).toHaveCount(45);
  await left.selectOption("0");
  await expect(pending).toContainText("376 of 376");
  await right.selectOption("1");
  await expect(pending).toContainText("375 of 376");
  await expect(pending).toContainText("89 differences");
  await expect(
    dialog.getByRole("button", { name: /Open Cold start/ }),
  ).toHaveCount(0);
  await click("Swap variants");
  await expect(left).toHaveValue("1");
  await expect(right).toHaveValue("0");
  await click(/Reset/);
  await expect(pending).toContainText("376 of 376");
  await click("Back to drawings");
  await expect(dialog.getByRole("searchbox")).toHaveValue("pump.acsd");
  await expect(acsd).toBeVisible();
  await click("Review equipment");
  await expect(check).toHaveValue("rearbrake");
  await left.selectOption("0");
  await right.selectOption("1");
  await expect(pending).toContainText("330 of 376");
  await expect(pending).toContainText("19 of 65 unresolved");
  await dialog
    .getByRole("button", { name: "Rear axle design" })
    .first()
    .click();
  await expect(check).toHaveValue("rearend");
  await left.selectOption("0");
  await right.selectOption("1");
  await expect(pending).toContainText("278 of 376");
  await check.selectOption("rearbrake");
  await expect(right).toHaveValue("1");
  await expect(
    dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).resolves.toBe(true);
  await dialog.getByLabel("Right variant").selectOption("hdj80-1hdt");
  await expect(check).toHaveCount(0);
  await click(/Unresolved/);
  await click("Review equipment");
  await check.selectOption("rearbrake");
  await expect(left).toHaveValue("");
  await expect(right).toHaveValue("");
  await left.selectOption("0");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await trigger.click();
  await click(/376\s*Unresolved/);
  await click("Review equipment");
  await expect(left).toHaveValue("");
  await expect(right).toHaveValue("");
  await click("Close comparison");
  await expect(
    map.getByLabel("Factory reference", { exact: true }),
  ).toHaveValue("");
  expect(page.url()).toBe(url);
  expect(await store()).toBe(initial);
  expect(writes).toEqual([]);
  expect(errors).toEqual([]);
});

test("inspection priorities and predicted drawing outcomes follow each reference, never the Garage", async ({
  page,
}) => {
  test.setTimeout(120000);
  const writes: string[] = [];
  page.on("request", (r) => {
    if (
      r.url().includes("/api/") &&
      !["GET", "HEAD", "OPTIONS"].includes(r.method())
    )
      writes.push(r.method());
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Compare factory drawings" });
  await expect(trigger).toBeVisible({ timeout: 60000 });
  const store = () =>
    page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
  const state = await store();
  const url = page.url();
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Compare factory drawings" });
  const button = (name: RegExp | string) =>
    dialog.getByRole("button", { name });
  const list = dialog.getByRole("region", { name: "Inspection checklist" });
  const rows = list.locator("summary");
  const right = button(/^Inspect HDJ81/);
  const open = button("Inspection checklist");
  await button(/376\s*Unresolved/).click();
  await open.focus();
  await page.keyboard.press("Enter");
  await expect(rows).toHaveCount(44);
  await right.click();
  await expect(rows).toHaveCount(45);
  await expect(rows.first()).toContainText("Steering assist");
  await expect(rows.first()).toContainText("48 of 48");
  const find = list.getByRole("searchbox");
  await find.fill("service drum");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("46 of 65");
  await rows.focus();
  await page.keyboard.press("Enter");
  await expect(
    list.getByText(/Photograph the rear service brake/),
  ).toBeVisible();
  await expect(
    list.getByText(/May also need · Rear axle design/),
  ).toBeVisible();
  await expect(
    list
      .locator("details[open]")
      .filter({ hasText: "Rear service brake" })
      .getByText("Preview on HDJ81 · Right"),
  ).toBeVisible();
  const drum = button("Try Service drum on right");
  await expect(drum).toContainText("21 shown · 25 excluded · 19 pending");
  await expect(
    dialog.evaluate((e) => e.scrollWidth <= e.clientWidth),
  ).resolves.toBe(true);
  await drum.click();
  const field = dialog.getByLabel("Equipment check", { exact: true });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("rearbrake");
  const leftChoice = dialog.getByRole("combobox", { name: /^Left · / });
  const rightChoice = dialog.getByRole("combobox", { name: /^Right · / });
  await expect(rightChoice).toHaveValue("1");
  await expect(leftChoice).toHaveValue("");
  await expect(dialog.getByText("330 unresolved on right")).toBeVisible();
  await expect(dialog.getByText("376 unresolved on left")).toBeVisible();
  await expect(dialog.getByRole("status")).toContainText("376 of 376");
  await open.click();
  await expect(right).toContainText("330 unresolved");
  await expect(rows.first()).toContainText("Rear axle design");
  await expect(rows.first()).toContainText("52 of 52");
  await button("Swap variants").click();
  await expect(right).toHaveAttribute("aria-pressed", "true");
  await expect(right).toContainText("Left");
  await rows.first().click();
  await expect(
    list
      .locator("details[open]")
      .filter({ hasText: "Rear axle design" })
      .getByText("Preview on HDJ81 · Left"),
  ).toBeVisible();
  await button("Try Semi-floating on left").click();
  await expect(leftChoice).toHaveValue("1");
  await expect(rightChoice).toHaveValue("");
  await open.click();
  await expect(right).toContainText("278 unresolved");
  await expect(button(/^Inspect HDJ80/)).toContainText("376 unresolved");
  await button(/Reset all/).click();
  await expect(right).toContainText("376 unresolved");
  await find.fill("cold start");
  await rows.click();
  await button("View drawings without choosing").click();
  await expect(field).toHaveValue("acsd");
  await expect(button(/Reset all/)).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  expect(page.url()).toBe(url);
  expect(await store()).toBe(state);
  expect(writes).toEqual([]);
  expect(errors).toEqual([]);
});

test("trial assemblies borrow the truck canvas, follow each side and return it without edits", async ({
  page,
}) => {
  test.setTimeout(120000);
  const writes: string[] = [],
    errors: string[] = [];
  page.on("request", (r) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(r.method()))
      writes.push(r.method());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const canvas = map.locator("canvas[data-separation]");
  await expect(canvas).toBeVisible({ timeout: 60000 });
  const original = await canvas.elementHandle();
  const store = () =>
    page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
  const prior = await store(),
    url = page.url();
  await map.getByRole("button", { name: "Compare factory drawings" }).click();
  const dialog = page.getByRole("dialog", { name: "Compare factory drawings" });
  const click = (name: string | RegExp) =>
    dialog.getByRole("button", { name }).click();
  await click(/376\s*Unresolved/);
  await click("Inspection checklist");
  await click(/^Inspect HDJ81/);
  await dialog
    .locator("summary")
    .filter({ hasText: "Rear service brake" })
    .click();
  await click("Try Service drum on right");
  const view = dialog.getByRole("region", { name: "Trial assembly" });
  const model = view.locator("canvas");
  await expect(model).toHaveAttribute("data-models", "rearDrum");
  expect(await model.evaluate((el, initial) => el === initial, original)).toBe(
    true,
  );
  const part = view.getByLabel("Highlight trial part");
  await dialog
    .getByRole("region", { name: "Rear drum brake", exact: true })
    .locator("summary")
    .click();
  await click("Preview Rear service drum in 3D on right");
  await expect(part).toHaveValue("drum");
  await expect(view).toBeFocused();
  await click("Recenter 3D view");
  await expect(part).toHaveValue("");
  const spread = view.getByRole("slider", { name: "Explode trial assembly" });
  await spread.press("End");
  await expect(model).toHaveAttribute("data-trial-spread", "100");
  const orbit = view.getByRole("group", { name: "Rotate trial assembly" });
  await orbit.press("ArrowRight");
  await expect(orbit).toHaveAttribute("data-yaw", /^[1-9]/);
  const check = dialog.getByLabel("Equipment check", { exact: true });
  const left = dialog.getByRole("combobox", { name: /^Left · / });
  const right = dialog.getByRole("combobox", { name: /^Right · / });
  await left.selectOption("0");
  await expect(model).toHaveAttribute("data-models", "rearDisc");
  await click("Preview right HDJ81");
  await expect(model).toHaveAttribute("data-models", "rearDrum");
  await click("Swap variants");
  await expect(model).toHaveAttribute("data-models", "rearDrum");
  await expect(
    view.getByRole("button", { name: "Preview left HDJ81" }),
  ).toHaveAttribute("aria-pressed", "true");
  await left.selectOption("2");
  await expect(model).toHaveCount(0);
  await expect(view).toContainText(/excluded/i);
  await check.selectOption("rearend");
  await left.selectOption("1");
  await expect(model).toHaveCount(0);
  await expect(view).toContainText(/excluded/i);
  await check.selectOption("rearbrake");
  await left.selectOption("1");
  await view.getByLabel("Affected assembly").selectOption("rearSemi");
  await expect(model).toHaveAttribute("data-models", "rearSemi");
  await check.selectOption("acsd");
  await right.selectOption("0");
  await expect(model).toHaveAttribute("data-models", "pump");
  await expect(model).toHaveAttribute("data-trial-parts", /\bacsd\b/);
  await expect(part).toHaveValue("acsd");
  await right.selectOption("1");
  await expect(model).toHaveAttribute("data-models", "pump");
  await expect(model).not.toHaveAttribute("data-trial-parts", /\bacsd\b/);
  await click(/Reset all/);
  await expect(view).toHaveCount(0);
  await expect(canvas).not.toHaveAttribute("data-models", /.+/);
  await left.selectOption("0");
  await expect(model).toHaveAttribute("data-models", "pump");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(canvas).toBeVisible();
  expect(await canvas.evaluate((el, initial) => el === initial, original)).toBe(
    true,
  );
  await expect(
    map.getByLabel("Factory reference", { exact: true }),
  ).toHaveValue("");
  expect(page.url()).toBe(url);
  expect(await store()).toBe(prior);
  expect(writes).toEqual([]);
  expect(errors).toEqual([]);
});

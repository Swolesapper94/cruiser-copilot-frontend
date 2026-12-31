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
  const trigger = map.getByRole("button", { name: "Compare variants" });
  const picker = map.getByLabel("Factory reference", { exact: true });
  const modal = page.getByRole("dialog", { name: "Compare variants" });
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
  await map.getByRole("button", { name: "Compare variants" }).click();
  const modal = page.getByRole("dialog", { name: "Compare variants" });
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

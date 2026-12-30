import { test, expect, type Page } from "@playwright/test";

function truck(id: string, name: string, engine?: string) {
  return {
    version: "cruiser.record.1",
    id,
    name,
    engine,
    family: "HDJ81",
    model: "HDJ81V-RNPEX",
    month: "1992-01",
    market: "Japan",
    entries:
      id === "one"
        ? [
            {
              id: "tag",
              kind: "fitted",
              targets: ["pump"],
              date: "2025-02-01",
              title: "Installed pump tag",
              source: "Private shop reference",
              part: "DEMO-123",
            },
            {
              id: "check",
              kind: "service",
              targets: ["filter.head"],
              date: "2025-04-01",
              title: "Replaced filter element",
              source: "Private document",
              note: "Private note",
            },
          ]
        : [],
  };
}

// Simulate only the owner boundary. The local scripted API still creates,
// patches, evaluates, answers and resumes actual cases. No owner login or files.
async function account(page: Page) {
  const fleet = {
    active: "one",
    trucks: [
      truck("one", "Demo wagon", "1HD-T"),
      truck("two", "Second wagon"),
      truck("three", "Other engine", "1HZ"),
    ],
    cases: { old: "one", earlier: "one", different: "two" } as Record<
      string,
      string
    >,
  };
  const state = {
    fleet,
    version: 1,
    refuse: false,
    starts: 0,
    writes: 0,
    caseBodies: [] as string[],
  };
  const until = Date.now() + 900000;
  const history = [
    {
      id: "a",
      vehicleId: "old",
      complaint: "Previous hard start",
      vehicle: "HDJ81",
      updatedAt: "2025-04-02",
      stage: "open",
    },
    {
      id: "c",
      vehicleId: "earlier",
      complaint: "Earlier smoke check",
      vehicle: "HDJ81",
      updatedAt: "2025-01-05",
      stage: "open",
    },
    {
      id: "b",
      vehicleId: "different",
      complaint: "Other truck issue",
      vehicle: "HDJ81",
      updatedAt: "2025-04-03",
      stage: "open",
    },
  ];
  await page.route("**/api/garage", (route) =>
    route.fulfill({
      json: {
        signedIn: true,
        version: String(state.version),
        until,
        history,
        fleet: state.fleet,
      },
    }),
  );
  await page.route("**/api/garage/library", (route) =>
    route.fulfill({ json: { photos: { vehicle: "fixture" } } }),
  );
  await page.route("**/api/garage/fleet", (route) => {
    state.writes++;
    if (state.refuse) return route.fulfill({ status: 409 });
    expect(route.request().postDataJSON().version).toBe(String(state.version));
    state.fleet = route.request().postDataJSON().fleet;
    return route.fulfill({ json: { version: String(++state.version) } });
  });
  const tokens = new Map<string, string>();
  await page.route(/\/api\/sessions(?:$|\/)/, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname !== "127.0.0.1") return route.abort();
    const headers = request.headers();
    expect(headers["x-cruiser-garage"]).toBe("1");
    expect(headers.authorization).toBeUndefined();
    delete headers["x-cruiser-garage"];
    const token = tokens.get(url.pathname.split("/")[3]);
    if (token) headers.authorization = "Bearer " + token;
    if (request.postData()) state.caseBodies.push(request.postData()!);
    const res = await route.fetch({ headers });
    const json = await res.json();
    if (json.sessionAccessToken) {
      state.starts++;
      tokens.set(json.session.id, json.sessionAccessToken);
      delete json.sessionAccessToken;
      json.accountCase = true;
    }
    return route.fulfill({ response: res, json });
  });
  return state;
}

test("signed Garage opens Work and starts one linked case with recorded equipment only", async ({
  page,
}, info) => {
  test.setTimeout(150000);
  const state = await account(page);
  const before = structuredClone(state.fleet.trucks);
  await page.goto("/garage");
  const saved = page
    .locator("section.panel")
    .filter({ has: page.getByRole("heading", { name: "Demo wagon · HDJ81" }) });
  await expect(saved).toContainText("2 cases");
  await expect(saved).toContainText("Previous hard start");
  await expect(saved).toContainText("Earlier smoke check");
  await expect(saved).not.toContainText("Other truck issue");
  const go = page.getByRole("link", { name: "Troubleshoot a symptom" });
  await expect(go).toHaveAttribute("href", "/#diagnosis");
  await go.click();
  await expect(
    page.getByRole("region", { name: "Active Garage vehicle" }),
  ).toContainText("Demo wagon", { timeout: 30000 });
  await expect(page.getByLabel(/Confirm 1HD-T/)).toHaveCount(0);
  await page
    .getByLabel("Observed symptom")
    .selectOption("Cranks normally but won’t start");
  if (process.env.GARAGE_CAPTURE) {
    await page
      .locator("canvas[data-separation]:not([data-moving])")
      .first()
      .waitFor({ timeout: 60000 });
    await page
      .getByRole("region", { name: "Active Garage vehicle" })
      .scrollIntoViewIfNeeded();
    await page.screenshot({
      path:
        process.env.GARAGE_CAPTURE + "/" + info.project.name + "-vehicle.png",
      scale: "css",
    });
  }
  await page.getByText("Case details", { exact: true }).click();
  await expect(page.getByText("Installed pump · DEMO-123")).toBeVisible();
  await page.getByText("Case details", { exact: true }).click();
  await page.getByText(/Recent history · Demo wagon/).click();
  await expect(
    page.getByText(/2025-04-01 Replaced filter element/),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Previous hard start/ }),
  ).toBeVisible();
  await expect(page.getByText(/Other truck issue/)).toHaveCount(0);
  await page.getByText(/Recent history · Demo wagon/).click();
  expect([state.starts, state.writes]).toEqual([0, 0]);
  const start = page.getByRole("button", { name: "Start visual diagnosis" });
  await start.scrollIntoViewIfNeeded();
  if (process.env.GARAGE_CAPTURE) {
    await page
      .locator("canvas[data-separation]:not([data-moving])")
      .first()
      .waitFor({ timeout: 60000 });
    await page.screenshot({
      path: process.env.GARAGE_CAPTURE + "/" + info.project.name + ".png",
      scale: "css",
    });
  }
  if (info.project.name === "mobile") await start.tap();
  else await start.click();
  await expect(
    page.getByRole("region", { name: "Visual diagnosis" }),
  ).toBeVisible({ timeout: 40000 });
  expect(state.starts).toEqual(1);
  expect(state.writes).toEqual(1);
  expect(state.fleet.trucks).toEqual(before);
  expect(
    Object.values(state.fleet.cases).filter((id) => id === "one"),
  ).toHaveLength(3);
  const patch = state.caseBodies
    .map((s) => JSON.parse(s))
    .find((p) => p.engineCode);
  expect(patch).toMatchObject({
    frameFamily: "HDJ81",
    modelCode: "HDJ81V-RNPEX",
    engineCode: "1HD-T",
    productionYear: 1992,
    market: "Japan",
    pumpModel: "DEMO-123",
  });
  expect(patch).not.toHaveProperty("acsdConfiguration");
  expect(patch).not.toHaveProperty("productionDate");
  expect(state.caseBodies.join(" ")).not.toMatch(
    /Private|Demo wagon|Previous hard start|element|Other truck/,
  );
  await page.reload();
  await expect(page.getByText(/Recent history · Demo wagon/)).toBeVisible({
    timeout: 30000,
  });
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toMatch(
    /Demo wagon|DEMO-123|Private|Previous hard start/,
  );
});

test("signed identification, vehicle switch, unknown engine and explicit other truck stay separate", async ({
  page,
}) => {
  test.setTimeout(110000);
  const state = await account(page);
  await page.goto("/identify");
  await expect(
    page.getByRole("combobox", { name: "Change vehicle", exact: true }),
  ).toHaveValue("one", { timeout: 30000 });
  await page.getByLabel("Observed symptom").selectOption("Hard to start");
  await page
    .getByLabel("Observations", { exact: true })
    .fill("First wagon only");
  await page
    .getByRole("combobox", { name: "Change vehicle", exact: true })
    .selectOption("two");
  await expect(page.getByLabel("Observed symptom")).toHaveValue("");
  await expect(page.getByLabel("Observations", { exact: true })).toHaveValue(
    "",
  );
  await expect(page.getByLabel(/Confirm 1HD-T/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Diagnose HDJ81/ }),
  ).toBeDisabled();
  await expect(page.getByText(/Recent history · Demo wagon/)).toHaveCount(0);
  await page
    .getByRole("combobox", { name: "Change vehicle", exact: true })
    .selectOption("three");
  await expect(page.getByText(/Fuel diagnosis requires/)).toBeVisible();
  await page.getByRole("link", { name: "Identify another vehicle" }).click();
  await expect(
    page.getByRole("heading", { name: "What are we working on?" }),
  ).toBeVisible();
  expect(state.starts).toBe(0);
});

test("a failed link never reports a successful saved case", async ({
  page,
}) => {
  test.setTimeout(85000);
  const state = await account(page);
  state.refuse = true;
  await page.goto("/?work=1");
  await expect(
    page.getByRole("region", { name: "Active Garage vehicle" }),
  ).toContainText("Demo wagon", { timeout: 30000 });
  await page.getByLabel("Observed symptom").selectOption("Hard to start");
  await page.getByRole("button", { name: /Diagnose HDJ81/ }).click();
  await expect(page.getByText(/Case link not confirmed/)).toBeVisible({
    timeout: 25000,
  });
  await expect(page).not.toHaveURL(/\/diagnose\//);
  expect(state.starts).toBe(1);
  expect(state.fleet.cases).toEqual({
    old: "one",
    earlier: "one",
    different: "two",
  });
});

test("Garage waits for sign-in and rejects a stale selection before creating a case", async ({
  page,
}) => {
  test.setTimeout(100000);
  const state = await account(page);
  let release!: () => void;
  const ready = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    "**/api/garage",
    async (route) => {
      await ready;
      await route.fallback();
    },
    { times: 1 },
  );
  await page.goto("/garage", { waitUntil: "domcontentloaded" });
  try {
    await expect(
      page.getByRole("button", { name: "Loading Garage…" }),
    ).toBeDisabled();
    await expect(
      page.getByRole("link", { name: "Troubleshoot a symptom" }),
    ).toHaveCount(0);
  } finally {
    release();
  }
  await page.getByRole("link", { name: "Troubleshoot a symptom" }).click();
  const vehicle = page.getByRole("combobox", { name: "Change vehicle" });
  await expect(vehicle).toHaveValue("one", { timeout: 30000 });
  await page.getByLabel("Observed symptom").selectOption("Hard to start");
  await page
    .getByLabel("Observations", { exact: true })
    .fill("First wagon only");
  state.fleet = { ...state.fleet, active: "two" };
  state.version++;
  await page.getByRole("button", { name: /Diagnose HDJ81/ }).click();
  await expect(vehicle).toHaveValue("two", { timeout: 15000 });
  await expect(page.getByLabel("Observations", { exact: true })).toHaveValue(
    "",
  );
  await expect(page.getByLabel(/Confirm 1HD-T/)).toBeVisible();
  expect([state.starts, state.writes]).toEqual([0, 0]);

  // An explicit engine confirmation belongs to the new case only.
  await page.getByLabel(/Confirm 1HD-T/).check();
  await page.getByLabel("Observed symptom").selectOption("Hard to start");
  await page.getByRole("button", { name: /Diagnose HDJ81/ }).click();
  await expect(
    page.getByRole("region", { name: "Current question" }),
  ).toBeVisible({ timeout: 30000 });
  expect([state.starts, state.writes]).toEqual([1, 1]);
  expect(state.fleet.trucks[1].engine).toBeUndefined();
  expect(
    Object.values(state.fleet.cases).filter((id) => id === "two"),
  ).toHaveLength(2);
  expect(state.caseBodies.join(" ")).not.toMatch(/First wagon|DEMO-123/);
});

test("one saved truck enters from Work and a later case reads fresh Garage equipment", async ({
  page,
}) => {
  test.setTimeout(160000);
  const state = await account(page);
  state.fleet = { active: "one", trucks: [state.fleet.trucks[0]], cases: {} };
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: /Private garage/i }),
  ).toBeVisible({ timeout: 30000 });
  await page.getByRole("button", { name: "Work", exact: true }).click();
  const truckCard = page.getByRole("region", { name: "Active Garage vehicle" });
  await expect(truckCard).toContainText("Demo wagon", { timeout: 30000 });
  await expect(truckCard.getByRole("combobox")).toHaveCount(0);
  await page.getByLabel("Observed symptom").selectOption("Hard to start");
  await page.getByRole("button", { name: /Diagnose HDJ81/ }).click();
  // Recent history is also available on the pre-submit form.
  await expect(page).toHaveURL(/\/diagnose\//, { timeout: 30000 });
  await expect(
    page.getByRole("region", { name: "Current question" }),
  ).toBeVisible({ timeout: 30000 });
  const history = page.getByText(/Recent history · Demo wagon/);
  await expect(history).toBeVisible({ timeout: 30000 });
  const oldCase = page.url();
  const original = state.fleet.trucks[0];
  original.entries.push({
    ...original.entries[0],
    date: "2025-10-10",
    id: "new-tag",
    part: "DEMO-456",
  });
  state.version++;
  await page.reload();
  await history.click();
  await page.getByRole("button", { name: "View workshop timeline" }).click();
  await expect(
    page.getByRole("region", { name: "Workshop timeline" }),
  ).toContainText("Replaced filter element");
  await page.getByText("New case for this vehicle").click();
  await page.getByLabel("New complaint").fill("Second diagnostic visit");
  await page.getByRole("button", { name: "Start new case" }).click();
  await expect(
    page.getByRole("heading", { name: "Second diagnostic visit" }),
  ).toBeVisible({ timeout: 30000 });
  await expect(page).not.toHaveURL(oldCase);
  expect([state.starts, state.writes]).toEqual([2, 2]);
  expect(
    state.caseBodies
      .map((s) => JSON.parse(s))
      .filter((p) => p.engineCode)
      .map((p) => p.pumpModel),
  ).toEqual(["DEMO-123", "DEMO-456"]);
  expect(Object.values(state.fleet.cases)).toEqual(["one", "one"]);
  expect(state.fleet.trucks).toEqual([original]);
  const oldId = new URL(oldCase).pathname.split("/").at(-1);
  const reopened = page.waitForResponse(
    (response) =>
      response.request().method() === "GET" &&
      new URL(response.url()).pathname === "/api/sessions/" + oldId,
  );
  await page.goto(oldCase);
  expect((await (await reopened).json()).session.vehicle.pumpModel).toBe(
    "DEMO-123",
  );
});

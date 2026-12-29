import {
  expect,
  test,
  type Page,
  type Locator,
  type APIRequestContext,
} from "@playwright/test";

const button = (el: Page | Locator, name: string) =>
  el.getByRole("button", { name, exact: true });
async function fits(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
}
function observe(page: Page) {
  test.setTimeout(230000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (/\/api\/garage\/(atlas|reference|files)/.test(r.url()))
      errors.push("Unexpected private file request");
  });
  return errors;
}

test("workspace retains the selected pump, explosion and controls through ontology and exit", async ({
  page,
}) => {
  const errors = observe(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(
    "/?assembly=pump&component=plunger&view=assembled&workspace=1",
  );
  const dock = page.getByRole("navigation", { name: "3D workspace" });
  await expect(dock).toBeVisible();
  await expect(page.locator("canvas").first()).toBeVisible({ timeout: 80000 });
  const gap = page.getByLabel("Assembly separation");
  await expect(gap).toHaveValue("0");
  await button(page, "Explode components").click();
  await button(dock, "Controls").click();
  await expect(button(page, "Wiring diagrams")).toBeVisible();
  await button(dock, "Parts").click();
  await expect(button(page, "Show whole truck")).toBeVisible();
  await button(dock, "Component map").click();
  const graph = page.getByRole("dialog", { name: "Component map" });
  await expect(graph).toContainText(/Plunger/i);
  await page.keyboard.press("Escape");
  await expect(graph).toHaveCount(0);
  await expect(dock).toBeVisible();
  await expect(gap).toHaveValue("100");
  await fits(page);
  await button(dock, "Exit").click();
  await expect(dock).toHaveCount(0);
  await expect(page).not.toHaveURL(/workspace=1/);
  await expect(page).toHaveURL(/component=plunger/);
  await expect(button(page, "Expand view")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Cruiser Copilot home" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("read-only guide previews steps, locates a part and returns from a linked test without writes", async ({
  page,
}) => {
  const errors = observe(page);
  page.on("request", (r) => {
    if (/\/api\/sessions/.test(r.url())) errors.push("Unexpected case access");
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/repair/proc-injection-pump-timing");
  const region = page.getByRole("region", { name: "Guided procedure" });
  await expect(page.getByText("Read-only guide")).toBeVisible();
  await button(region, "Preview next").click();
  await expect(region.getByText("Specification locked")).toBeVisible();
  await region.getByRole("button", { name: /View Plunger.* in 3D/ }).click();
  const study = page.getByRole("region", { name: "Repair · Step 2" });
  await expect(study.locator("canvas").first()).toBeVisible({ timeout: 80000 });
  await expect(study.locator('[data-target="pump.plunger"]')).toHaveCount(1);
  await button(study, "Linked test").click();
  const graph = page.getByRole("dialog", { name: "Component map" });
  await expect(graph).toContainText("Installed pump timing");
  await button(graph, "Close component map").click();
  await button(study, "Exit full screen").click();
  await expect(region.getByText(/Preview · 2 of 8/)).toBeVisible();
  await expect(
    region.getByRole("button", { name: /Complete step/ }),
  ).toHaveCount(0);
  await fits(page);
  expect(errors).toEqual([]);
});

// Keep written test cases on the local fixture server.
async function seed(page: Page, request: APIRequestContext, noStart = false) {
  const endpoint = process.env.TEST_LOCAL_API ?? "http://127.0.0.1:4000";
  if (new URL(endpoint).hostname !== "127.0.0.1")
    throw new Error("Local fixtures only");
  const url = endpoint + "/api/sessions";
  const { session, sessionAccessToken } = await (
    await request.post(url, { data: { complaint: "Cold starting test" } })
  ).json();
  const root = url + "/" + session.id;
  async function send(path: string, data: object, method = "POST") {
    const response = await request.fetch(root + path, {
      headers: { authorization: "Bearer " + sessionAccessToken },
      data,
      method,
    });
    expect(response.ok()).toBe(true);
  }
  await send(
    "/vehicle",
    {
      series: "80",
      engineCode: "1HD-T",
      manufacturer: "Toyota",
      modelName: "Land Cruiser",
      modelCode: "HDJ80",
      productionYear: 1992,
      market: "Japan",
      pumpModel: "fixture",
      acsdConfiguration: "present",
    },
    "PATCH",
  );
  const answers = noStart
    ? [
        ["complaint-category", "wont-start"],
        ["cranking-speed", "normal"],
        ["does-it-start", "never-starts"],
      ]
    : [
        ["complaint-category", "hard-start"],
        ["cranking-speed", "normal"],
        ["does-it-start", "starts-after-long-crank"],
        ["smoke-color", "white"],
      ];
  for (const [questionId, value] of answers)
    await send("/answers", { questionId, value });
  await page.addInitScript(
    ([key, token]) =>
      localStorage.setItem("cruiser-copilot:session:" + key, token),
    [session.id, sessionAccessToken],
  );
  return session.id;
}
test("case results separate interview evidence and checks, repair resumes on the first locked step", async ({
  page,
  request,
  baseURL,
}) => {
  test.skip(!baseURL?.startsWith("http://127.0.0.1:"));
  const errors = observe(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const id = await seed(page, request);
  await page.goto("/diagnose/" + id + "?tab=results");
  const map = page.getByRole("region", { name: "Visual results" });
  await expect(map.locator("canvas").first()).toBeVisible({ timeout: 80000 });
  await button(map, "Full screen map").click();
  await expect(map.locator("g line").first()).toHaveAttribute("x2", /%/, {
    timeout: 60000,
  });
  await button(map, "Locate Incorrect injection-pump timing").click();
  await expect(
    map.getByRole("heading", { name: "Incorrect injection-pump timing" }),
  ).toBeVisible();
  await expect(
    map.getByText("Supports", { exact: true }).first(),
  ).toBeVisible();
  await button(map, "Exploded").click();
  await expect(map.locator('[data-target="pump.shaft"]')).toHaveCount(1);
  await button(map, "View component map").click();
  const graph = page.getByRole("dialog", { name: "Component map" });
  await expect(graph).toContainText("Drive shaft");
  await button(graph, "Close component map").click();
  await button(map, "Checks · 4").click();
  await expect(
    map.getByText("To check", { exact: true }).first(),
  ).toBeVisible();
  await button(map, "Exit full screen").click();
  await fits(page);
  await page
    .getByRole("link", { name: /Browse procedure|Open guided procedure/ })
    .first()
    .click();
  await button(page, "Complete step 1").click();
  await expect(button(page, "Complete step 2")).toBeDisabled();
  await expect(page.getByText("Step saved")).toBeVisible();
  await page.reload();
  await expect(button(page, "Complete step 2")).toBeDisabled();
  await button(page, "Preview next").click();
  await expect(button(page, "Complete step 3")).toHaveCount(0);
  await button(page, "Resume step 2").click();
  await button(page, "Previous").click();
  await button(page, "Reopen step 1").click();
  await expect(button(page, "Complete step 1")).toBeEnabled();
  await fits(page);
  expect(errors).toEqual([]);
});
test("full-screen diagnosis records an observation and the result map follows the active delivery branch", async ({
  page,
  request,
  baseURL,
}) => {
  test.skip(!baseURL?.startsWith("http://127.0.0.1:"));
  const errors = observe(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const id = await seed(page, request, true);
  await page.goto("/diagnose/" + id);
  const pane = page.getByRole("region", { name: "Visual diagnosis" });
  await button(pane, "Full screen diagnosis").click();
  await button(pane, "No delivery").click();
  await expect(pane.getByRole("heading", { name: "Fuel shutoff" })).toBeVisible(
    { timeout: 60000 },
  );
  await button(pane, "Exit full screen").click();
  await button(page, "Results").click();
  const map = page.getByRole("region", { name: "Visual results" });
  await expect(map.getByText("Flagged", { exact: true }).first()).toBeVisible();
  await expect(map.getByText(/No delivery/).first()).toBeVisible();
  await expect(button(map, "Checks · 3")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(map.getByText("Cold advance")).toHaveCount(0);
  await fits(page);
  expect(errors).toEqual([]);
});

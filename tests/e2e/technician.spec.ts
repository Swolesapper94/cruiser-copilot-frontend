import { test, expect, type Page, type Locator } from "@playwright/test";
import { voice } from "./voice-fixture";

const button = (root: Page | Locator, name: string) =>
  root.getByRole("button", { name, exact: true });
async function startCheck(
  page: Page,
  modelCode = "HDJ81V",
  branch = "Nozzle pressure",
) {
  const endpoint = process.env.TEST_LOCAL_API ?? "http://127.0.0.1:4000";
  if (new URL(endpoint).hostname !== "127.0.0.1")
    throw Error("Local fixtures only");
  const url = endpoint + "/api/sessions";
  const { session, sessionAccessToken } = await (
    await page.request.post(url, { data: { complaint: "Synthetic no-start" } })
  ).json();
  const headers = { authorization: "Bearer " + sessionAccessToken };
  async function send(path: string, data: object, method = "POST") {
    const response = await page.request.fetch(url + "/" + session.id + path, {
      method,
      data,
      headers,
    });
    expect(response.ok()).toBeTruthy();
    return response.json();
  }
  await send(
    "/vehicle",
    {
      series: "80",
      engineCode: "1HD-T",
      manufacturer: "Toyota",
      modelName: "Land Cruiser",
      modelCode,
    },
    "PATCH",
  );
  for (const [questionId, value] of [
    ["complaint-category", "wont-start"],
    ["cranking-speed", "normal"],
    ["does-it-start", "never-starts"],
  ])
    await send("/answers", { questionId, value });
  const checks =
    branch === "Pump supply"
      ? [
          ["nozzleSupply", "injectors.holder", "concern"],
          ["shutoff", "pump.solenoid", "clear"],
        ]
      : [
          ["nozzleSupply", "injectors.holder", "clear"],
          ["pipe", "pipes.unions", "clear"],
          ["railTest", "glow.rail", "clear"],
          ["plugTest", "glow.element", "clear"],
        ];
  if (branch === "Nozzle pressure")
    checks.push(["timing", "pump.shaft", "clear"]);
  for (const [check, target, state] of checks)
    await send("/actions", {
      target,
      id: crypto.randomUUID(),
      kind: "Inspection",
      note: "Test only",
      occurredAt: new Date().toISOString(),
      inspection: { flow: "lc80.1hdt.no-start", check, state },
    });
  await page.addInitScript(
    ([id, token]) =>
      localStorage.setItem("cruiser-copilot:session:" + id, token),
    [session.id, sessionAccessToken],
  );
  await page.goto("/diagnose/" + session.id);
  const pane = page.getByRole("region", { name: "Visual diagnosis" });
  await expect(
    pane.getByRole("heading", { name: branch, exact: true }),
  ).toBeVisible({ timeout: 30000 });
  return pane;
}

test("carry a structured finding once, review stages and return to the same held case", async ({
  page,
}) => {
  test.setTimeout(210000);
  const speak = await voice(page);
  const errors: string[] = [];
  const posts: string[] = [];
  page.on("pageerror", (e) => errors.push(e.name));
  page.on("request", (r) => {
    if (
      r.url().includes("/api/") &&
      !["GET", "HEAD", "OPTIONS"].includes(r.method())
    )
      posts.push(new URL(r.url()).pathname.split("/").at(-1)!);
  });
  const pane = await startCheck(page);
  await button(pane, "C5").click();
  await button(pane, "C2").click();
  await pane
    .getByLabel("Workshop observation")
    .fill("Synthetic reference. C3 mentioned but not selected.");
  await saveInspection(pane, "Issue found");
  await button(pane, "Compare C2 + C5 holders").click();
  const d = page.getByRole("dialog", { name: "Service plan" });
  const click = (name: string) => button(d, name).click();
  const stages = d.getByRole("region", { name: "Technician workflow" });
  await expect(stages).toBeVisible();
  await expect(d.getByText(/One visit · 2 holders · 0 filter/)).toBeVisible();
  await expect(
    d.getByText(/Service, calibration and ordering locked/),
  ).toBeVisible();
  await click("Add separate filter service");
  await expect(d.getByText(/One visit · 2 holders · 1 filter/)).toBeVisible();
  await click("Remove filter service");
  await expect(d.getByText(/One visit · 2 holders · 0 filter/)).toBeVisible();
  await click("Glove mode");
  await click("Voice navigation");
  await click("Start listening");
  await speak("next stage");
  await expect(d.getByLabel("Work stage")).toHaveValue("1");
  await speak("complete step");
  await expect(d.getByLabel("Work stage")).toHaveValue("1");
  await click("Stop listening");
  await stages.getByText(/Positions and exceptions/).click();
  await click("Flag Clamp bolt · C2");
  await expect(button(d, "Flag Clamp bolt · C5")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await d.getByLabel("Find position").selectOption("injectors.bolt@C2");
  await expect(button(d, "Flag Clamp bolt · C5")).not.toBeVisible();
  await click("Review Clamp bolt · C2");
  await expect(d.getByLabel("Review position")).toHaveValue(
    "injectors.bolt@C2",
  );
  await expect(d.getByLabel("Hardware decision")).toHaveValue("inspect");
  await d
    .getByLabel("Inspection reference", { exact: true })
    .fill("Local exception marker");
  await click("Back to stage");
  await expect(d.getByLabel("Work stage")).toHaveValue("1");
  await click("Scope");
  await expect(button(d, "C3")).toHaveAttribute("aria-pressed", "false");
  await click("Fuel filter");
  await d.getByLabel("Filter head comparison").selectOption("standard");
  await d.getByLabel("Transfer warning switch").selectOption("yes");
  await d.getByLabel("Intake pipe comparison").selectOption("original");
  await click("Labor");
  await click("Try labor example");
  await click("Technician");
  await expect(d.getByText("$240.00", { exact: true })).toBeVisible();
  await expect(stages.getByText(/Visit follow-ups · 1/)).toBeVisible();
  expect(await d.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(
    true,
  );
  await click("Close service plan");
  await button(pane, "Resume service plan").click();
  await expect(d.getByLabel("Work stage")).toHaveValue("1");
  await click("Scope");
  await click("C2");
  await click("C2");
  await click("Technician");
  await expect(stages.getByText(/Visit follow-ups/)).toHaveCount(0);
  await click("Parts");
  await expect(
    d.getByLabel("Inspection reference", { exact: true }),
  ).toHaveValue("");
  await click("Close service plan");
  await page.reload();
  await button(pane, "Compare C2 + C5 holders").click();
  await expect(d.getByText("$240.00", { exact: true })).toHaveCount(0);
  await click("Close service plan");
  await saveInspection(pane, "Reopen");
  await expect(
    pane.getByRole("button", { name: /Compare .*holders|Resume service plan/ }),
  ).toHaveCount(0);
  expect(posts).toEqual(["actions", "actions"]);
  expect(errors).toEqual([]);
});

test("unstructured text cannot select cylinders or override a different vehicle application", async ({
  page,
}) => {
  const pane = await startCheck(page, "HDJ80");
  await pane.getByLabel("Workshop observation").fill("C2 + C5");
  await saveInspection(pane, "Issue found");
  await button(pane, "Compare holder service").click();
  const d = page.getByRole("dialog", { name: "Service plan" });
  await expect(d.getByText(/Application withheld/)).toBeVisible();
  await expect(d.getByText(/One visit · 0 holders/)).toBeVisible();
  await expect(button(d, "C2")).toHaveAttribute("aria-pressed", "false");
});

test("pump supply stays a filter comparison, including after locating the head in 3D", async ({
  page,
}) => {
  const pane = await startCheck(page, "HDJ81V", "Pump supply");
  await saveInspection(pane, "Issue found");
  await button(pane, "Compare filter service").click();
  const d = page.getByRole("dialog", { name: "Service plan" });
  await expect(d.getByText(/One visit · 0 holders · 1 filter/)).toBeVisible();
  await d.getByText("Locate in 3D").click();
  await button(d, "Filter head").click();
  await expect(
    pane.getByRole("button", { name: /Viewing Filter head/ }),
  ).toBeVisible();
  await expect(
    pane.locator('[data-view="detail"] [data-target="filter.head"]'),
  ).toBeVisible();
  await button(pane, "Resume service plan").click();
  await expect(d.getByLabel("Work stage")).toHaveValue("0");
  await button(d, "Scope").click();
  await expect(d.getByLabel("Transfer warning switch")).toHaveValue("unknown");
  await expect(d.getByLabel("Injection pump work")).toHaveValue("off");
});
test("timing comparison is inspection only and never preselects pump replacement", async ({
  page,
}) => {
  const pane = await startCheck(page, "HDJ81V", "Injection timing");
  // The guide heading precedes the first WebGL frame. Observe both the
  // projected timing pin and its saved state before checking the guidance.
  const timing = 'g[data-anchor="timing"][data-selected="true"]';
  await pane.locator(timing + " line[x2]").waitFor({ state: "attached" });
  await saveInspection(pane, "Unsure");
  await pane
    .locator(timing + '[data-tone="uncertain"]')
    .waitFor({ state: "attached" });
  await expect(pane.getByText(/Result unknown/)).toBeVisible();
  await expect(button(pane, "Review pump inspection")).toHaveCount(0);
  await saveInspection(pane, "Issue found");
  await button(pane, "Review pump inspection").click();
  const d = page.getByRole("dialog", { name: "Service plan" });
  await expect(button(d, "Pump identity and application")).toBeVisible();
  await button(d, "Next stage").click();
  await expect(button(d, "Inspection of existing pump")).toBeVisible();
  await button(d, "Scope").click();
  await expect(d.getByLabel("Injection pump work")).toHaveValue("inspect");
  await expect(button(d, "Fuel filter")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

// The guide changes only after the paired API confirms this session's action.
// Check the save before starting the assertions on the updated controls.
async function saveInspection(
  pane: Locator,
  choice: "Unsure" | "Issue found" | "Reopen",
) {
  const page = pane.page();
  const id = new URL(page.url()).pathname.split("/").at(-1);
  const [response] = await Promise.all([
    page.waitForResponse(
      (r) =>
        r.request().method() === "POST" &&
        new URL(r.url()).pathname === `/api/sessions/${id}/actions`,
    ),
    button(pane, choice).click(),
  ]);
  expect(response.ok()).toBe(true);
  expect(await response.finished()).toBeNull();
}

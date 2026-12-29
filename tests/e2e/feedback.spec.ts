import { test, expect } from "@playwright/test";

test("transfer the running pump to the crank, compare pressure and timing, then follow the same cylinder", async ({
  page,
}) => {
  test.setTimeout(230000);
  const issues: string[] = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("request", (r) => {
    if (
      (r.url().includes("/api/") && !["GET", "OPTIONS"].includes(r.method())) ||
      /\/api\/(sessions|garage\/(files|reference|atlas))/.test(r.url())
    )
      issues.push("Private data request or write");
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?assembly=pump&component=timer&view=running&workspace=1");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const pump = page.getByRole("region", { name: "Running injection pump" });
  const btn = (name: string) => map.getByRole("button", { name, exact: true });
  await expect(pump.locator("canvas")).toBeVisible({ timeout: 80000 });
  await pump.getByRole("button", { name: "Under load" }).click();
  await pump.getByRole("slider", { name: "Engine RPM" }).fill("2550");
  await pump
    .getByRole("slider", { name: "Shaft position within lift" })
    .fill("418");
  await pump.getByRole("button", { name: "Connect to engine" }).click();
  const layer = map.locator("canvas[data-route]");
  await expect(layer).toHaveAttribute("data-route", "running", {
    timeout: 50000,
  });
  const phase = map.getByRole("slider", { name: "Mechanism position" });
  await expect(phase).toHaveValue("0.1");
  await expect(map.getByRole("slider", { name: "Engine RPM" })).toHaveValue(
    "2550",
  );
  await expect(map.getByText("Pump 1275 rpm")).toBeVisible();
  await expect(map.getByText(/Throttle 82%/)).toBeVisible();
  await btn("Follow pump").click();
  await expect(layer).toHaveAttribute("data-route", "cam", { timeout: 40000 });
  await expect(phase).toHaveValue("0.1");
  await btn("Instruments").click();
  await btn("Virtual pump bench").click();
  await expect(
    page.getByRole("dialog", { name: "Component map" }),
  ).toContainText("Open private reference");
  await btn("Close component map").click();
  const fault = map.getByLabel("Simulated fault");
  const meter = (name: string) => map.getByRole("meter", { name, exact: true });
  const pressure = await meter("Housing pressure").getAttribute("value");
  await fault.selectOption("timer-drag");
  await expect(meter("Timer travel")).toHaveAttribute("value", "0");
  await expect(meter("Housing pressure")).toHaveAttribute("value", pressure!);
  await fault.selectOption("regulator-drift");
  await expect(meter("Timer travel")).toHaveAttribute("value", "0");
  await expect(meter("Housing pressure")).not.toHaveAttribute(
    "value",
    pressure!,
  );
  await fault.selectOption("membrane-leak");
  await expect(meter("Diaphragm pressure")).toHaveAttribute("value", "0");
  await expect(meter("Intake signal")).not.toHaveAttribute("value", "0");
  await btn("Fault & tests").click();
  const graph = page.getByRole("dialog", { name: "Component map" });
  await expect(graph.getByText(/boost pressure decays/i).first()).toBeVisible();
  await btn("Close component map").click();
  await btn("Restore healthy engine").click();
  await btn("Inspect delivery on cylinder 5").click();
  await expect
    .poll(async () => Number(await phase.inputValue()))
    .toBeGreaterThan(4.6);
  const event = await phase.inputValue();
  expect(+event).toBeGreaterThan(4.6);
  await btn("Follow needle").click();
  await expect(layer).toHaveAttribute("data-route", "needle");
  await expect(map.getByLabel("Injector cylinder")).toHaveValue("5");
  await expect(phase).toHaveValue(event);
  await btn("View running engine").click();
  await expect(layer).toHaveAttribute("data-route", "running");
  await expect(phase).toHaveValue(event);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await fault.selectOption("cylinder");
  await map.getByLabel("Affected cylinder").selectOption("4");
  await expect(map.locator("[data-stroke]").nth(3)).toContainText("Miss");
  await btn("Follow needle").click();
  await expect(map.getByText("No. 4 · Main lift")).toBeVisible();
  await btn("Fault & tests").click();
  await expect(
    graph.getByText(/low cylinder sealing pressure/i).first(),
  ).toBeVisible();
  await expect(
    graph.getByText("Compression as an alternative").first(),
  ).toBeVisible();
  await btn("Close component map").click();
  await fault.selectOption("drag");
  await expect(map.getByText("No. 4 · Stuck closed")).toBeVisible();
  expect(issues).toEqual([]);
});

test("a direct practice link opens a fresh local case and hides the answer until reveal", async ({
  page,
}) => {
  test.setTimeout(140000);
  const issues: string[] = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("request", (r) => {
    if (
      (r.url().includes("/api/") && !["GET", "OPTIONS"].includes(r.method())) ||
      /\/api\/(sessions|garage\/(files|reference|atlas))/.test(r.url())
    )
      issues.push("Unexpected private record access");
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?assembly=bottom&trace=running&workspace=1&practice=1");
  const panel = page.getByRole("group", { name: "Diagnostic practice" });
  await expect(panel).toContainText("Unknown fault", { timeout: 65000 });
  await expect(panel.getByRole("button", { name: "Reveal" })).toBeInViewport();
  await expect(page.getByLabel("Your diagnosis")).toHaveValue("");
  await expect(page.getByLabel("Simulated fault")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Fault & tests" })).toHaveCount(
    0,
  );
  await expect(page).not.toHaveURL(/fault=|cylinder=|practice=/);
  await expect(page.getByRole("group", { name: "Pump signals" })).toBeVisible();
  await panel.getByRole("button", { name: "Reveal" }).click();
  await expect(panel).toContainText("Answer revealed");
  await panel.getByRole("button", { name: "Compare healthy" }).click();
  await expect(panel.getByRole("button", { name: "Show fault" })).toBeVisible();
  await panel.getByRole("button", { name: "Next case" }).click();
  await expect(panel).toContainText("Unknown fault");
  await panel.getByRole("button", { name: "End practice" }).click();
  await expect(page.getByLabel("Simulated fault")).toHaveValue("");
  expect(issues).toEqual([]);
});

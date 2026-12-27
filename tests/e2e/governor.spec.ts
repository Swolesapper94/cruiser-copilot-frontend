import { expect, test, type Page, type Locator } from "@playwright/test";

const dock = (page: Page) =>
  page.getByRole("navigation", { name: "3D workspace" });
const button = (el: Page | Locator, name: string) =>
  el.getByRole("button", { name, exact: true });
const openGraph = (page: Page) =>
  page.getByRole("dialog", { name: "Component ontology" });
function observe(page: Page) {
  test.setTimeout(160000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (
      /\/api\/(sessions|garage\/(atlas|files|reference))/.test(r.url()) ||
      (r.url().includes("/api/") && !["GET", "OPTIONS"].includes(r.method()))
    )
      errors.push("Unexpected case, file or write request");
  });
  return errors;
}

const direct = "/?assembly=pump&component=governor&view=governor&workspace=1";
test("compare governor response at fixed lift and carry it into the spill port", async ({
  page,
}) => {
  const errors = observe(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(direct);
  const graph = openGraph(page);
  const study = graph.getByRole("region", { name: "Fuel delivery study" });
  const speed = study.getByRole("slider", { name: "Engine speed" });
  const throttle = study.getByRole("slider", { name: "Throttle" });
  const phase = study.getByRole("slider", { name: "Position within stroke" });
  await expect(study.locator("canvas")).toBeVisible({ timeout: 70000 });
  await button(study, "Light pedal").click();
  await expect(study).toHaveAttribute("data-phase", "spill");
  await expect(speed).toHaveValue("29");
  await button(study, "Add throttle").click();
  await expect(study).toHaveAttribute("data-phase", "deliver");
  await expect(speed).toHaveValue("29");
  await expect(throttle).toHaveValue("89");
  await expect(phase).toHaveValue("0.25");
  await button(study, "Speed rises").click();
  await expect(study).toHaveAttribute("data-phase", "spill");
  await expect(throttle).toHaveValue("89");
  await expect(phase).toHaveValue("0.25");
  await button(study, "Weights").click();
  await button(study, "Sleeve").click();
  await button(study, "Separate").click();
  await expect(study).toHaveAttribute("data-spread", "true");
  await button(study, "Assemble").click();
  await button(study, "Spill port").click();
  await expect(study).toHaveAttribute("data-phase", "spill");
  await button(study, "Back to governor").click();
  await expect(speed).toHaveValue("94");
  await speed.press("Home");
  await expect(study).toHaveAttribute("data-phase", "deliver");
  await throttle.press("Home");
  await expect(study).toHaveAttribute("data-phase", "spill");
  await button(study, "Glove mode").click();
  await page.setViewportSize({ width: 340, height: 635 });
  expect(
    await graph.evaluate((e) => e.scrollWidth - e.clientWidth),
  ).toBeLessThanOrEqual(1);
  await button(study, "Follow spill ring").click();
  await button(study, "Open exploded pump").click();
  await expect(page).toHaveURL(/component=plunger/);
  await expect(page.getByLabel("Assembly separation")).toHaveValue("100");
  expect(errors).toEqual([]);
});

test("follow the holder inspection back into the rotating assembly", async ({
  page,
}) => {
  const errors = observe(page);
  await page.goto("/?assembly=pump&component=governor&workspace=1");
  await button(dock(page), "Controls").click();
  await button(page, "Governor & flyweights").click();
  const graph = openGraph(page);
  await expect(graph.locator("canvas")).toBeVisible({ timeout: 70000 });
  await button(graph, "Speed rises").click();
  await expect(graph.getByRole("slider", { name: "Engine speed" })).toHaveValue(
    "94",
  );
  await button(graph, "Weights").click();
  await button(graph, "Flyweight holder clearance").click();
  await expect(graph).toContainText("Governor holder end float incorrect");
  await graph.getByRole("button", { name: /^Tests/ }).click();
  await button(graph, "List").click();
  await graph
    .getByRole("group", { name: "Connection list" })
    .getByRole("button", { name: /Flyweight holder end float/ })
    .click();
  await expect(graph).toContainText("FU-58");
  await graph.getByRole("button", { name: /Animate governor/ }).click();
  await expect(graph.getByRole("slider", { name: "Engine speed" })).toHaveValue(
    "94",
  );
  await expect(button(graph, "Weights")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const phase = graph.getByRole("slider", { name: "Position within stroke" });
  await expect(phase).toHaveValue("0.25");
  await button(graph, "Play").click();
  await expect(phase).not.toHaveValue("0.25");
  await button(graph, "Pause").click();
  await button(graph, "Linkage").click();
  await button(graph, "Follow spring").click();
  await button(graph, "View ontology").click();
  await expect(graph).toContainText("Governor");
  await graph.getByRole("button", { name: /Animate governor/ }).click();
  await expect(button(graph, "Spring")).toHaveAttribute("aria-pressed", "true");
  await button(graph, "Open exploded pump").click();
  await expect(page).toHaveURL(/component=governor/);
  await expect(page).not.toHaveURL(/view=governor/);
  await expect(page.getByLabel("Assembly separation")).toHaveValue("100");
  expect(errors).toEqual([]);
});

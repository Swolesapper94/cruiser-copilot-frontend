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

test("compare the spill port at identical lift, inspect six outlets and open the exploded head", async ({
  page,
}) => {
  const errors = observe(page);
  page.on("console", (m) => {
    if (/Shader Error|VALIDATE_STATUS/.test(m.text()))
      errors.push(m.text().slice(0, 150));
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(
    "/?assembly=pump&component=plunger&view=metering&workspace=1",
  );
  const graph = openGraph(page);
  const study = graph.getByRole("region", { name: "Fuel delivery study" });
  const slider = study.getByRole("slider", { name: "Position within stroke" });
  const demand = study.getByRole("slider", { name: "Fuel request" });
  await expect(study.locator("canvas")).toBeVisible({ timeout: 70000 });
  await expect(slider).toHaveValue("0");
  await button(study, "Spill port").click();
  await button(study, "Compare at mid-lift").click();
  await expect(study).toHaveAttribute("data-phase", "deliver");
  await expect(slider).toHaveValue("0.25");
  await button(study, "Stuck low").click();
  await expect(slider).toHaveValue("0.25");
  await expect(study).toHaveAttribute("data-phase", "spill");
  await demand.press("Home");
  await demand.press("End");
  await expect(study).toHaveAttribute("data-phase", "spill");
  await button(study, "Normal").click();
  await expect(study).toHaveAttribute("data-phase", "deliver");
  await demand.press("Home");
  await expect(study).toHaveAttribute("data-phase", "spill");
  await button(study, "Compare at mid-lift").click();
  await button(study, "Outlets").click();
  await expect(button(study, "Delivery valves")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(study, "Cutaway").click();
  await expect(study.locator('[data-anchor="ring"] circle')).toHaveAttribute(
    "cx",
    /\d+%/,
  );
  await button(study, "Separate").click();
  await expect(study).toHaveAttribute("data-spread", "true");
  await button(study, "Assemble").click();
  await button(study, "Play").click();
  await expect(slider).not.toHaveValue("0.25");
  await button(study, "Pause").click();
  await button(study, "Head").click();
  await button(study, "Open exploded pump").click();
  await expect(page).toHaveURL(/component=head/);
  await expect(page).not.toHaveURL(/view=metering/);
  await expect(page.getByLabel("Assembly separation")).toHaveValue("100");
  await expect(dock(page)).toBeVisible();
  expect(errors).toEqual([]);
});

test("follow spill-binding into both RM172E checks and back to the paused distributor drive", async ({
  page,
}) => {
  const errors = observe(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?assembly=pump&component=plunger&workspace=1");
  await button(dock(page), "Controls").click();
  await button(page, "Fuel delivery").click();
  const graph = openGraph(page);
  await expect(graph.locator("canvas")).toBeVisible({ timeout: 70000 });
  await button(graph, "Compare at mid-lift").click();
  await button(graph, "Stuck low").click();
  await button(graph, "Spill ring fault & checks").click();
  await expect(graph).toContainText("Spill ring sticks or has lost motion");
  await graph.getByRole("button", { name: /^Tests/ }).click();
  await button(graph, "List").click();
  const list = graph.getByRole("group", { name: "Connection list" });
  await expect(list).toContainText("Plunger sliding fit");
  await list
    .getByRole("button", { name: /Governor ball pin and spill ring/ })
    .click();
  await expect(graph).toContainText("FU-47");
  await graph.getByRole("button", { name: /Animate fuel delivery/ }).click();
  await expect(button(graph, "Stuck low")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    graph.getByRole("slider", { name: "Position within stroke" }),
  ).toHaveValue("0.25");
  await button(graph, "See camplate drive").click();
  await expect(
    graph.getByRole("slider", { name: "Pump rotation" }),
  ).toHaveValue("15");
  await button(graph, "See fuel delivery").click();
  await expect(button(graph, "Stuck low")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(graph, "Glove mode").click();
  await page.setViewportSize({ width: 340, height: 635 });
  expect(
    await graph.evaluate((e) => e.scrollWidth - e.clientWidth),
  ).toBeLessThanOrEqual(1);
  await button(graph, "Spill ring").click();
  await button(graph, "Open exploded pump").click();
  await expect(page).toHaveURL(/component=plunger/);
  expect(errors).toEqual([]);
});

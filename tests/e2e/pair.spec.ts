import { expect, test, type Page, type Locator } from "@playwright/test";

const dock = (page: Page) =>
  page.getByRole("navigation", { name: "3D workspace" });
const button = (el: Page | Locator, name: string) =>
  el.getByRole("button", { name, exact: true });
const openGraph = (page: Page) =>
  page.getByRole("dialog", { name: "Component map" });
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
test("1HD-T drive scrubs, picks the real mesh, follows ontology and returns to the exploded plunger", async ({
  page,
}) => {
  const errors = observe(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?assembly=pump&component=cam&view=drive&workspace=1");
  const graph = openGraph(page);
  const study = graph.getByRole("region", {
    name: "Camplate and plunger drive",
  });
  const angle = study.getByRole("slider", { name: "Pump rotation" });
  const field = study.locator('[aria-label="3D pump drive"]');
  await expect(field.locator("canvas")).toBeVisible({ timeout: 70000 });
  await expect(angle).toHaveValue("0");
  await expect(study).toHaveAttribute("data-mode", "pair");
  await button(study, "Play").click();
  await expect(angle).not.toHaveValue("0");
  await button(study, "Pause").click();
  await angle.press("Home");
  await button(study, "Step forward").click();
  await expect(angle).toHaveValue("15");
  await button(study, "Step forward").click();
  await expect(angle).toHaveValue("30");
  await expect(study).toContainText("Peak lift");
  await button(study, "Side").click();
  // The end of the spindle is on the centre line in the side projection.
  const bounds = (await field.boundingBox())!;
  await expect(async () => {
    await field.click({
      position: { x: bounds.width * 0.75, y: bounds.height * 0.5 },
    });
    await expect(button(study, "Plunger")).toHaveAttribute(
      "aria-pressed",
      "true",
      { timeout: 1000 },
    );
  }).toPass({ timeout: 10000 });
  await button(study, "With rollers").click();
  await expect(study).toHaveAttribute("data-mode", "rollers");
  await button(study, "Separate").click();
  await expect(study).toHaveAttribute("data-spread", "true");
  await button(study, "Ghost pump").click();
  await expect(study).toHaveAttribute("data-mode", "pump");
  await button(study, "Assemble").click();
  await expect(study).toHaveAttribute("data-spread", "false");
  await button(study, "With rollers").click();
  await button(study, "View component map").click();
  await expect(
    graph.getByRole("heading", { name: "Plunger & spill ring" }).first(),
  ).toBeVisible();
  await graph.getByRole("button", { name: /Animate relationship/ }).click();
  await expect(angle).toHaveValue("30");
  await expect(button(study, "Side")).toHaveAttribute("aria-pressed", "true");
  await expect(study).toHaveAttribute("data-mode", "rollers");
  await expect(button(study, "Plunger")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(study, "Open exploded pump").click();
  await expect(graph).toHaveCount(0);
  await expect(page).toHaveURL(/component=plunger/);
  await expect(page).not.toHaveURL(/view=drive/);
  await expect(page.getByLabel("Assembly separation")).toHaveValue("100");
  await expect(dock(page)).toBeVisible();
  await expect(page.locator("canvas").first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("pump controls, gloved inspection and the inverse Driven by link share one connection", async ({
  page,
}) => {
  const errors = observe(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(
    "/?assembly=pump&component=plunger&view=assembled&workspace=1",
  );
  await button(dock(page), "Controls").click();
  await button(page, "Camplate → Plunger").click();
  const graph = openGraph(page);
  await expect(graph.locator("canvas")).toBeVisible({ timeout: 70000 });
  await button(graph, "Pause").click();
  await button(graph, "Glove mode").click();
  await page.setViewportSize({ width: 340, height: 650 });
  await expect
    .poll(() => graph.evaluate((e) => e.scrollWidth - e.clientWidth))
    .toBeLessThanOrEqual(1);
  const angle = graph.getByRole("slider", { name: "Pump rotation" });
  await angle.press("End");
  await expect(angle).toHaveValue("360");
  await button(graph, "Step back").click();
  await expect(angle).toHaveValue("345");
  await button(graph, "Back to connections").click();
  await expect(graph).toContainText("Plunger & spill ring");
  await button(graph, "List").click();
  await graph
    .getByRole("group", { name: "Connection list" })
    .getByRole("button", { name: /Face camplate/ })
    .click();
  await expect(graph).toContainText(/driven by/i);
  await graph.getByRole("button", { name: /Animate relationship/ }).click();
  await expect(button(graph, "Camplate")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(button(graph, "Play")).toBeVisible();
  await expect(angle).toHaveValue("345");
  await button(graph, "Close component map").click();
  await expect(graph).toHaveCount(0);
  await expect(page.getByLabel("Assembly separation")).toHaveValue("0");
  await expect(page).toHaveURL(/component=plunger/);
  expect(errors).toEqual([]);
});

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

const direct = "/?assembly=pump&component=boost&view=boost&workspace=1";
test("boost only raises the full-load limit and a lost signal leaves intake boost available", async ({
  page,
}) => {
  const errors = observe(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(direct);
  const graph = openGraph(page);
  const study = graph.getByRole("region", { name: "Fuel delivery study" });
  const boost = study.getByRole("slider", { name: "Intake boost" });
  const phase = study.getByRole("slider", { name: "Position within stroke" });
  const throttle = study.getByRole("slider", { name: "Throttle" });
  await expect(study.locator("canvas")).toBeVisible({ timeout: 70000 });
  await expect(boost).toHaveValue("0");
  await button(study, "Off boost").click();
  await expect(study).toHaveAttribute("data-phase", "spill");
  const withheld = study.getByLabel("Delivery limited by boost");
  await expect(withheld).toBeVisible();
  await button(study, "On boost").click();
  await expect(withheld).toHaveCount(0);
  await expect(study).toHaveAttribute("data-phase", "deliver");
  await expect(phase).toHaveValue("0.25");
  await button(
    study.getByRole("group", { name: "Visible components" }),
    "Close-up",
  ).click();
  await expect(study).toHaveAttribute("data-metering", "diaphragm");
  await button(study, "Lost signal").click();
  await expect(study).toHaveAttribute("data-phase", "spill");
  await expect(study).toContainText("No signal at diaphragm");
  await expect(withheld).toBeVisible();
  await expect(boost).toHaveValue("100");
  await expect(throttle).toHaveValue("89");
  await expect(study.getByRole("slider", { name: "Engine speed" })).toHaveValue(
    "38",
  );
  await expect(phase).toHaveValue("0.25");
  await button(study, "Separate").click();
  await expect(study).toHaveAttribute("data-spread", "true");
  await button(study, "Assemble").click();
  await button(study, "Spill port").click();
  await expect(study).toHaveAttribute("data-phase", "spill");
  await button(study, "Back to boost control").click();
  await expect(study).toContainText("No signal at diaphragm");
  await button(study, "On boost").click();
  await throttle.press("Home");
  await expect(study).toHaveAttribute("data-phase", "spill");
  await button(study, "Off boost").click();
  await expect(study).toContainText("Governor in control");
  await expect(withheld).toHaveCount(0);
  await button(study, "Glove mode").click();
  await page.setViewportSize({ width: 340, height: 635 });
  expect(
    await graph.evaluate((e) => e.scrollWidth - e.clientWidth),
  ).toBeLessThanOrEqual(1);
  // The mobile action row must not override the nested three-column picker.
  const positions = await study
    .getByRole("button", { name: /^Follow / })
    .evaluateAll((buttons) =>
      buttons.map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      }),
    );
  expect(positions.length).toBeGreaterThan(3);
  for (const [i, r] of positions.entries()) {
    for (const other of positions.slice(i + 1)) {
      expect(
        r.right <= other.left ||
          other.right <= r.left ||
          r.bottom <= other.top ||
          other.bottom <= r.top,
      ).toBeTruthy();
    }
  }
  await button(study, "Follow governor link").click();
  await button(study, "Open exploded pump").click();
  await expect(page).toHaveURL(/component=governor/);
  await expect(page.getByLabel("Assembly separation")).toHaveValue("100");
  expect(errors).toEqual([]);
});

test("follow boost control through the leak test, turbo and exploded compensator", async ({
  page,
}) => {
  const errors = observe(page);
  await page.goto("/?assembly=pump&component=boost&workspace=1");
  await button(dock(page), "Controls").click();
  await button(page, "Boost compensator").click();
  const graph = openGraph(page);
  await expect(graph.locator("canvas")).toBeVisible({ timeout: 70000 });
  const slider = graph.getByRole("slider", { name: "Intake boost" });
  if (
    await page.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    )
  ) {
    // Reduced motion starts at rest. Select the same endpoint explicitly.
    await expect(slider).toHaveValue("0");
    await button(graph, "On boost").click();
  }
  await expect(slider).toHaveValue("100", { timeout: 35000 });
  await button(graph, "Lost signal").click();
  await expect(graph).toContainText("No signal at diaphragm");
  await button(graph, "Diaphragm leak").click();
  await expect(graph).toContainText("Boost pressure decays too quickly");
  await graph.getByRole("button", { name: /^Tests/ }).click();
  await button(graph, "List").click();
  await graph
    .getByRole("group", { name: "Connection list" })
    .getByRole("button", { name: /Diaphragm pressure retention/ })
    .click();
  await expect(graph).toContainText("FU-38");
  const animate = graph.getByRole("button", { name: /Animate boost/ });
  await animate.click();
  await expect(graph).toContainText("No signal at diaphragm");
  await expect(slider).toHaveValue("100");
  await button(graph, "Trace intake pressure").click();
  await animate.click();
  await expect(button(graph, "Pressure line")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(graph, "Follow push rod").click();
  await button(graph, "View ontology").click();
  await animate.click();
  await expect(button(graph, "Follow push rod")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(graph, "Open exploded pump").click();
  await expect(page).toHaveURL(/component=boost/);
  await expect(page).not.toHaveURL(/view=boost/);
  await expect(page.getByLabel("Assembly separation")).toHaveValue("100");
  expect(errors).toEqual([]);
});

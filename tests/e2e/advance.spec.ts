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

const direct = "/?assembly=pump&component=timer&view=timer&workspace=1";
const timing = (page: Page) =>
  openGraph(page).getByRole("region", { name: "Automatic timing advance" });

test("shaft reference, hydraulic pressure and timing travel stay distinct across speed and faults", async ({
  page,
}) => {
  const errors = observe(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(direct);
  const study = timing(page);
  const controls = study.getByRole("group", { name: "Visible components" });
  const rpm = study.getByRole("slider", { name: "Engine RPM" });
  const phase = study.getByRole("slider", { name: "Position in cam lift" });
  const pressure = study.getByRole("meter", { name: "Housing pressure" });
  const travel = study.getByRole("meter", { name: "Timer travel" });
  const curve = study.locator('path[stroke="#ffb458"]');
  await expect(study.locator("canvas")).toBeVisible({ timeout: 70000 });
  await expect(rpm).toHaveValue("900");
  await button(study, "Low RPM").click();
  await expect(pressure).toHaveAttribute("aria-valuenow", "18");
  await expect(travel).toHaveAttribute("aria-valuenow", "0");
  await expect(phase).toHaveValue("0.2");
  const base = await curve.getAttribute("d");
  expect(base).toBeTruthy();
  await button(study, "High RPM").click();
  await expect(phase).toHaveValue("0.2");
  await expect(rpm).toHaveValue("3600");
  await expect(study).toContainText("Pump 1800 rpm");
  await expect(pressure).toHaveAttribute("aria-valuenow", "100");
  await expect(travel).toHaveAttribute("aria-valuenow", "100");
  await expect(curve).not.toHaveAttribute("d", base!);
  await button(controls, "Cam lift").click();
  await expect(study).toHaveAttribute("data-timer", "lift");
  await button(study, "Low pressure").click();
  await expect(pressure).toHaveAttribute("aria-valuenow", "20");
  await expect(travel).toHaveAttribute("aria-valuenow", "0");
  await expect(curve).toHaveAttribute("d", base!);
  await button(study, "Stuck piston").click();
  await expect(pressure).toHaveAttribute("aria-valuenow", "100");
  await expect(travel).toHaveAttribute("aria-valuenow", "0");
  await expect(curve).toHaveAttribute("d", base!);
  await expect(phase).toHaveValue("0.2");
  await button(study, "High RPM").click();
  await rpm.press("Home");
  await expect(travel).toHaveAttribute("aria-valuenow", "0");
  await button(controls, "Piston").click();
  await button(study, "Separate").click();
  await expect(study).toHaveAttribute("data-spread", "true");
  // Pick the actual separated sub-piston at the projected leader endpoint.
  const dot = study.locator('[data-anchor="journal"] circle');
  await expect(async () => {
    const bounds = (await dot.boundingBox())!;
    await page.mouse.click(
      bounds.x + bounds.width / 2,
      bounds.y + bounds.height / 2,
    );
    await expect(button(study, "Follow sub-piston")).toHaveAttribute(
      "aria-pressed",
      "true",
      { timeout: 1000 },
    );
  }).toPass({ timeout: 15000 });
  await button(study, "Assemble").click();
  await expect(study).toHaveAttribute("data-timer", "piston");
  await button(study, "Glove mode").click();
  await page.setViewportSize({ width: 340, height: 635 });
  expect(
    await openGraph(page).evaluate((e) => e.scrollWidth - e.clientWidth),
  ).toBeLessThanOrEqual(1);
  await button(study, "Follow slide pin").click();
  await button(study, "Open exploded pump").click();
  await expect(page).toHaveURL(/component=rollers/);
  await expect(page).not.toHaveURL(/view=timer/);
  await expect(page.getByLabel("Assembly separation")).toHaveValue("100");
  expect(errors).toEqual([]);
});

test("run the automatic advance sweep and trace binding through the manual to the feed pump", async ({
  page,
}) => {
  const errors = observe(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/?assembly=pump&component=timer&workspace=1");
  await button(dock(page), "Controls").click();
  await button(page, "Automatic advance").click();
  const graph = openGraph(page);
  const study = timing(page);
  await expect(study.locator("canvas")).toBeVisible({ timeout: 70000 });
  await expect(button(study, "High RPM")).toHaveAttribute(
    "aria-pressed",
    "true",
    { timeout: 45000 },
  );
  await button(study, "Stuck piston").click();
  await expect(button(study, "Stuck piston")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    study.getByRole("meter", { name: "Timer travel" }),
  ).toHaveAttribute("aria-valuenow", "0");
  await button(study, "Piston binding").click();
  await expect(graph).toContainText("Automatic advance sticking");
  await graph.getByRole("button", { name: /^Tests/ }).click();
  await button(graph, "List").click();
  await graph
    .getByRole("group", { name: "Connection list" })
    .getByRole("button", { name: /Automatic advance curve/ })
    .click();
  await expect(graph).toContainText("FU-78");
  const animate = graph.getByRole("button", { name: /Animate timing advance/ });
  await animate.click();
  await expect(button(study, "Stuck piston")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(study, "Follow feed pump").click();
  await expect(study).toHaveAttribute("data-timer", "drive");
  await button(study, "View ontology").click();
  await animate.click();
  await expect(button(study, "Follow feed pump")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(study, "Open exploded pump").click();
  await expect(page).toHaveURL(/component=feed/);
  await expect(page.getByLabel("Assembly separation")).toHaveValue("100");
  expect(errors).toEqual([]);
});

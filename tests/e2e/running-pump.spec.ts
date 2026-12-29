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

const running = (page: Page) =>
  openGraph(page).getByRole("region", { name: "Running injection pump" });
test("1HD-T cold lever releases advance and idle-up, linked to the ACSD checks and exploded hardware", async ({
  page,
}) => {
  const errors = observe(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?assembly=pump&component=acsd&view=cold&workspace=1");
  const graph = openGraph(page),
    study = running(page);
  await expect(study.locator("canvas")).toBeVisible({ timeout: 70000 });
  await expect(study).toHaveAttribute("data-running", "cold");
  await expect(study).toContainText("Fitment unknown");
  const temp = study.getByRole("slider", { name: "Fuel temp" });
  const travel = study.getByRole("meter", { name: "Timer travel" });
  const stop = study.getByRole("meter", { name: "Idle stop" });
  const pressure = study.getByRole("meter", { name: "Housing pressure" });
  await expect(temp).toHaveValue("0");
  await expect(travel).toHaveAttribute("value", "0.48");
  await expect(stop).toHaveAttribute("value", "0.145");
  await expect(pressure).toHaveAttribute("value", "0.18");
  await button(study, "Warm up").click();
  await expect(temp).toHaveValue("100");
  await expect(travel).toHaveAttribute("value", "0");
  await expect(stop).toHaveAttribute("value", "0");
  await expect(pressure).toHaveAttribute("value", "0.18");
  await button(study, "Cold idle").click();
  await button(study, "Separate").click();
  await expect(study).toHaveAttribute("data-spread", "true");
  await button(study, "Assemble").click();
  const dot = study.locator('[data-anchor="waxBody"] circle');
  await expect(async () => {
    const b = (await dot.boundingBox())!;
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await expect(button(study, "Thermo-wax")).toHaveAttribute(
      "aria-pressed",
      "true",
      { timeout: 1000 },
    );
  }).toPass({ timeout: 15000 });
  await button(study, "Cold advance and fast idle").click();
  await expect(graph).toContainText("FU-91");
  await graph.getByRole("button", { name: /Animate cold start/ }).click();
  await expect(temp).toHaveValue("0");
  await button(study, "Follow idle-up lever").click();
  await button(study, "View component map").click();
  await graph.getByRole("button", { name: /Run injection pump/ }).click();
  await expect(button(study, "Follow idle-up lever")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button(study, "Open exploded pump").click();
  await expect(page).toHaveURL(/component=acsd/);
  await expect(page).not.toHaveURL(/view=cold/);
  await expect(page.getByLabel("Assembly separation")).toHaveValue("100");
  expect(errors).toEqual([]);
});
test("one running pump keeps shaft position, governor and fuel controls through every view", async ({
  page,
}) => {
  const errors = observe(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/?assembly=pump&component=timer&workspace=1");
  await button(dock(page), "Controls").click();
  await button(page, "Running pump").click();
  const study = running(page);
  await expect(study.locator("canvas")).toBeVisible({ timeout: 70000 });
  const rpm = study.getByRole("slider", { name: "Engine RPM" });
  const pos = study.getByRole("slider", { name: "Shaft position within lift" });
  const temp = study.getByRole("slider", { name: "Fuel temp" });
  const boost = study.getByRole("slider", { name: "Boost" });
  const request = study.getByRole("meter", { name: "Fuel request" });
  const first = await pos.inputValue();
  await expect(pos).not.toHaveValue(first);
  await button(study, "Cold start").click();
  await button(study, "Cold idle").click();
  await button(study, "Warm up").click();
  await expect(temp).not.toHaveValue("0");
  await button(study, "Pause").click();
  await button(study, "Under load").click();
  const position = await pos.inputValue();
  await expect(rpm).toHaveValue("2200");
  await expect(study).toContainText("Pump 1100 rpm");
  await button(study, "Governor").click();
  await expect(boost).toHaveValue("85");
  const full = await request.getAttribute("value");
  await boost.press("Home");
  await expect(request).not.toHaveAttribute("value", full!);
  await expect(study).toContainText("Boost limits delivery");
  await button(study, "Delivery").click();
  await expect(pos).toHaveValue(position);
  await expect(boost).toHaveValue("0");
  await button(study, "Pump").click();
  await expect(study).toHaveAttribute("data-running", "whole");
  await button(study, "Glove mode").click();
  await page.setViewportSize({ width: 340, height: 635 });
  expect(
    await study.evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(1);
  await button(study, "Follow spill ring").click();
  await button(study, "View component map").click();
  await openGraph(page)
    .getByRole("button", { name: /Run injection pump/ })
    .click();
  await expect(rpm).toHaveValue("2200");
  await expect(pos).toHaveValue(position);
  await button(study, "Open exploded pump").click();
  await expect(page).toHaveURL(/component=plunger/);
  expect(errors).toEqual([]);
});

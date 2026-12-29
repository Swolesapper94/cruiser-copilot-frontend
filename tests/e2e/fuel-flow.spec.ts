import { expect, test } from "@playwright/test";

test("the public fuel tour selects a physical line and opens its ontology", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (/api\/garage\/(files|library|atlas)|drive\.google/.test(r.url()))
      errors.push("private request");
  });
  await page.goto("/?view=fuel-flow");
  const pane = page.getByRole("region", { name: "Fuel flow" });
  const button = (name: string) =>
    pane.getByRole("button", { name, exact: true });
  const pause = button("Pause trace"),
    play = button("Play trace");
  if (
    await page.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    )
  ) {
    await expect(play).toBeEnabled({ timeout: 60000 });
    await expect(pane.getByRole("slider")).toHaveValue("0");
    await play.click();
  }
  await expect(pause).toBeEnabled({ timeout: 60000 });
  const slider = pane.getByRole("slider");
  // The trace advances on its second animation frame. A loaded WebGL
  // model can still be compiling shaders when the controls become active.
  await expect.poll(async () => Number(await slider.inputValue()), {
    timeout: 30000,
  }).toBeGreaterThan(0);
  await pause.click();
  for (const [i, n] of [1, 4, 2, 6, 3, 5].entries()) {
    await slider.fill(String((542 + i * 124) / 100));
    await expect(button("Follow cylinder " + n)).toHaveAttribute(
      "data-lit",
      "true",
    );
  }
  await slider.fill("1.05");
  await expect(slider).toHaveValue("1.05");
  await button("Follow cylinder 4").click();
  await expect(button("Trace Injector 4")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(button("Cylinder 4 pipe")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(slider).toHaveValue("4.98");
  await button("View component map").click();
  const modal = page.getByRole("dialog", { name: "Component map" });
  await expect(
    modal.getByRole("heading", { level: 2, name: "Cylinder 4 pipe" }),
  ).toBeVisible();
  await expect(modal.locator("canvas[data-models]")).toHaveAttribute(
    "data-models",
    /pipes.line4/,
    { timeout: 45000 },
  );
  await modal.getByRole("button", { name: "Close component map" }).click();
  await button("All six").click();
  await button("Trace Filter").click();
  await expect(pane.getByRole("heading", { name: "Filter" })).toBeVisible();
  await expect(
    page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).resolves.toBe(true);
  expect(errors).toEqual([]);
});

test("fuel trace follows the no-start fork and withholds pulses on a leak", async ({
  page,
}) => {
  test.setTimeout(195000);
  await page.goto("/?symptom=no-start");
  await page.getByRole("button", { name: "Start visual diagnosis" }).click();
  const pane = page.getByRole("region", { name: "Visual diagnosis" });
  const button = (name: string) =>
    pane.getByRole("button", { name, exact: true });
  const tone = (name: string, t: string) =>
    expect(button(name)).toHaveAttribute("data-tone", t, { timeout: 30000 });
  await button("Fuel flow").click();
  await tone("Trace Injectors", "next");
  await button("No delivery").click();
  await tone("Trace Injectors", "concern");
  await tone("Trace Pump", "next");
  await expect(pane.getByText(/Pulses withheld/)).toBeVisible();
  await button("Looks OK").click();
  await tone("Trace Pump", "clear");
  await tone("Trace Filter", "next");
  await pane
    .getByRole("navigation", { name: "Manual checks" })
    .getByRole("button", { name: /Fuel delivery/ })
    .click();
  await button("Fuel present").click();
  await tone("Trace Injectors", "clear");
  await tone("Trace Pump", "waiting");
  await tone("Follow cylinder 3", "next");
  await button("Leak suspected").click();
  await tone("Follow cylinder 3", "concern");
  await expect(button("Play trace")).toBeDisabled();
  await expect(pane.getByRole("slider")).toBeDisabled();
  await button("Reopen").click();
  await tone("Follow cylinder 3", "next");
  await expect(pane.getByRole("slider")).toBeEnabled();
  await button("No leaks").click();
  await tone("Follow cylinder 6", "clear");
  await expect(
    page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).resolves.toBe(true);
  await button("Truck").click();
  await expect(
    pane.locator("g[data-anchor=nozzleSupply] line"),
  ).toHaveAttribute("x2", /%/);
});

import { expect, test } from "@playwright/test";
import { openTroubleshooting } from "./workspace-controls";

test("explore the clamp, a failure and a check, then follow a mechanical link into 3D", async ({
  page,
}) => {
  test.setTimeout(100000);
  await page.goto("/?assembly=injectors&component=bolt");
  await page.getByRole("button", { name: "View component map" }).click();
  const dlg = page.getByRole("dialog", { name: "Component map" });
  await expect(
    dlg.getByRole("heading", { level: 2, name: "Clamp bolt" }),
  ).toBeVisible();
  // The map is a native dialog, outside the visual stacking of the truck.
  // It still uses the same type and charcoal header, including on mobile.
  const presentation = await dlg.evaluate(async (el) => {
    await document.fonts.ready;
    const heading = el.querySelector("h2")!;
    const header = heading.closest("header")!;
    return {
      font: getComputedStyle(heading).fontFamily,
      matchesBody: getComputedStyle(heading).fontFamily === getComputedStyle(document.body).fontFamily,
      matchesDash: getComputedStyle(header).backgroundColor === getComputedStyle(document.body).backgroundColor,
      fits: el.scrollWidth <= el.clientWidth + 1,
    };
  });
  expect(presentation.font).toContain("Archivo");
  expect(presentation).toMatchObject({ matchesBody: true, matchesDash: true, fits: true });
  const models = dlg.locator("canvas[data-models]");
  await expect(models).toHaveAttribute(
    "data-models",
    /injectors.bolt.*engine.head.*injectors.washer/,
    { timeout: 40000 },
  );
  await dlg.getByRole("button", { name: "Enlarge part" }).click();
  await expect(models).toHaveAttribute("data-models", "injectors.bolt");
  await dlg.getByRole("button", { name: "Rotate right" }).click();
  await dlg.getByRole("button", { name: "Back to connections" }).click();
  await dlg.getByRole("button", { name: /Faults \d+/ }).click();
  await dlg
    .getByRole("button", { name: /Nozzle seat or clamp distress/ })
    .click();
  await dlg.getByRole("button", { name: /Tests [1-9]/ }).click();
  await dlg
    .getByRole("button", { name: /Seat, clamp and outer seal/ })
    .first()
    .click();
  await expect(
    dlg.getByRole("heading", { level: 2, name: /Seat, clamp and outer seal/ }),
  ).toBeVisible();
  await dlg.getByRole("button", { name: "Return to starting node" }).click();
  await dlg.getByRole("button", { name: /Clamp washer/ }).click();
  await dlg.getByRole("button", { name: "Open in 3D" }).click();
  await expect(page).toHaveURL(/component=washer/);
  await expect(
    page
      .getByRole("region", { name: "Live vehicle map" })
      .locator("canvas")
      .first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "View component map" }).click();
  await expect(models).toHaveAttribute("data-models", /^injectors.washer /);
  await page.keyboard.press("Escape");
  await expect(dlg).toHaveCount(0);
});

test("record and reopen observations, then move to diesel checks on confirmed normal cranking", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.goto("/?assembly=starter");
  // Wait for Garage to settle before changing the server-rendered form.
  await openTroubleshooting(page);
  const start = page.getByRole("button", { name: /Diagnose .*1HD-T/ });
  await expect(start).toBeEnabled({ timeout: 30000 });
  const symptom = page.getByLabel("Observed symptom");
  await symptom.selectOption("Will not start");
  await expect(symptom).toHaveValue("Will not start");
  await start.click();
  await expect(page).toHaveURL(/\/diagnose\//, { timeout: 30000 });
  const interview = page.getByRole("region", { name: "Current question" });
  await expect(interview.getByRole("heading")).toContainText(
    /crank at normal speed/,
    { timeout: 25000 },
  );
  await interview.getByRole("button", { name: "It does not crank" }).click();
  const path = page.getByRole("region", { name: "Guided checks" });
  const mark = (name: string) =>
    path.getByRole("button", { name, exact: true });
  await expect(path.getByText("No crank · starting circuit")).toBeVisible();
  await expect(path.getByText("Fuel supply")).toHaveCount(0);
  await path.getByLabel("Observation").fill("Read battery label");
  await mark("Issue found").click();
  await expect(path.getByText(/1 \/ 5 recorded/)).toBeVisible();
  await page.reload();
  await expect(mark("Issue found")).toHaveAttribute("aria-pressed", "true");
  await mark("Reopen").click();
  await expect(path.getByText(/0 \/ 5 recorded/)).toBeVisible();
  await mark("Looks OK").click();
  await expect(path.getByText(/1 \/ 5 recorded/)).toBeVisible();
  await path.getByText("Has cranking returned to normal?").click();
  await mark("Confirm normal cranking and continue").click();
  await expect(
    path.getByText("Cranks normally · diesel starting"),
  ).toBeVisible();
  await expect(path.getByText(/0 \/ 4 recorded/)).toBeVisible();
  await path.getByRole("button", { name: /Inspect / }).click();
  await page.getByText("Mark part", { exact: true }).click();
  await page
    .locator("details")
    .filter({ hasText: "Mark part" })
    .getByRole("button", { name: "Unsure", exact: true })
    .click();
  await expect(page.getByText("Mark part · Unsure")).toBeVisible();
  await page.getByRole("button", { name: "View component map" }).click();
  const dlg = page.getByRole("dialog", { name: "Component map" });
  await dlg.getByText("Mark part · Unsure").click();
  await dlg.getByRole("button", { name: "Issue found", exact: true }).click();
  await expect(dlg.getByText("Case observation · Issue found")).toBeVisible();
  await dlg.getByRole("button", { name: "Close component map" }).click();
  await expect(page.getByText("Mark part · Issue found")).toBeVisible();
});

test("the component guide is accessible by keyboard and touch without private specifications", async ({
  page,
}) => {
  test.setTimeout(80000);
  await page.goto("/?assembly=injectors&component=bolt");
  await page.getByText(/Part guide ·/).click();
  await expect(
    page
      .getByText("Anchors the clamp in the cylinder head.", { exact: true })
      .first(),
  ).toBeVisible();
  await expect(page.getByText(/Study 1HD-T reference/)).toHaveCount(0);
  await expect(page.locator("canvas").first()).toBeVisible({ timeout: 30000 });
  await page.getByRole("button", { name: "View options", exact: true }).click();
  await page.getByRole("button", { name: "Toggle part markers" }).click();
  const pin = page.getByRole("button", {
    name: "Locate Clamp bolt",
    exact: true,
  });
  await pin.focus();
  const tip = page.getByRole("tooltip");
  await expect(tip).toContainText("Clamp bolt");
  await expect(tip).toContainText("RM172E");
  await expect(tip).not.toContainText("N·m");
});

test("a connection between assemblies keeps both physical endpoints available on hover", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.goto("/?assembly=pump&view=ontology");
  const dlg = page.getByRole("dialog", { name: "Component map" });
  const canvas = dlg.locator("canvas[data-models]");
  await expect(canvas).toHaveAttribute("data-models", /^pump /, {
    timeout: 45000,
  });
  await dlg
    .getByRole("button", { name: /Combination meter.*Diesel speed pickup/i })
    .click();
  const endpoints = dlg.getByRole("group", { name: "Connected components" });
  await dlg.getByRole("button", { name: /Injection pump.*via/i }).hover();
  await expect(
    endpoints.getByRole("button", { name: "Pump body" }),
  ).toBeVisible();
  await endpoints.getByRole("button", { name: "Diesel speed pickup" }).click();
  await expect(canvas).toHaveAttribute("data-models", /^meters\.pickup /, {
    timeout: 30000,
  });
  await dlg.getByRole("button", { name: "Return to starting node" }).click();
  await expect(canvas).toHaveAttribute("data-models", /^pump /, {
    timeout: 30000,
  });
});

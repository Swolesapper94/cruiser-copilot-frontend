import { test, expect, type Page } from "@playwright/test";

// Leave time to exercise the controls after the 60s canvas and 45s panel
// readiness checks. The default 30s test budget could expire during setup.
test.describe.configure({ timeout: 150_000 });

async function workspace(page: Page, assembly: string) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (
      r.url().includes("/api/") &&
      (!["GET", "OPTIONS"].includes(r.method()) ||
        /garage\/(files|atlas|reference)/.test(r.url()))
    )
      errors.push("unexpected data request");
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?assembly=" + assembly);
  const map = page.getByRole("region", { name: "Live vehicle map" });
  await expect(map.locator("canvas").first()).toBeVisible({ timeout: 60000 });
  return {
    map,
    errors,
    button: (name: string) => map.getByRole("button", { name, exact: true }),
  };
}
test("range select and the pressure trace keep mechanical reaction separate", async ({
  page,
}) => {
  const { map, errors, button } = await workspace(
    page,
    "automatic&component=valve&focus=bodyStack",
  );
  await button("Trace valve body").click();
  const panel = map.getByRole("region", {
    name: "Early A442F hydraulic reference",
  });
  await expect(panel).toBeVisible();
  await expect(map.locator("canvas[data-route]")).toHaveAttribute(
    "data-route",
    "apply-D-1",
  );
  await button("Gear OD").click();
  await expect(button("Range D")).toHaveAttribute("aria-pressed", "true");
  await expect(
    panel.getByRole("button", { name: /B0 .*operating/ }),
  ).toBeVisible();
  await expect(
    panel.getByRole("button", { name: /F0 .*inactive/ }),
  ).toBeVisible();
  await button("Range L").click();
  await expect(
    panel.getByRole("button", { name: /B3 .*operating/ }),
  ).toBeVisible();
  await expect(
    panel.getByRole("button", { name: /F2 .*operating/ }),
  ).toBeVisible();
  await panel.getByRole("button", { name: "View component map" }).click();
  await expect(
    page.getByRole("dialog", { name: "Component map" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close component map" }).click();
  await button("Inspect manual selector valve").click();
  await expect(page).toHaveURL(/component=manualValve/);
  await expect(map.locator("canvas[data-route]")).toHaveAttribute(
    "data-route",
    "apply-L-1",
  );
  expect(errors).toEqual([]);
});

async function engineCluster(page: Page) {
  const { map, errors, button } = await workspace(
    page,
    "meters&component=tach",
  );
  await button("Run cluster with 1HD-T").click();
  const panel = map.getByRole("region", { name: "Engine-linked cluster" });
  await expect(panel).toBeVisible({ timeout: 45000 });
  await map.getByRole("slider", { name: "Engine RPM" }).fill("2850");
  await expect(
    panel.getByRole("button", { name: "Inspect tachometer" }),
  ).toContainText("2850");
  return { panel, errors, choose: panel.getByLabel("Cluster exercise") };
}

// Exercise the transition after restoring coolant as well as the oil branch
// from a fresh cluster. A previous sender selection cannot mask a bad default.
test("running engine drives the reference face and sender checks hand off to the exact diagram", async ({
  page,
}) => {
  const { panel, choose, errors } = await engineCluster(page);
  await choose.selectOption("lamp");
  await expect(panel).toContainText("Charge lamp · On");
  await choose.selectOption("cool-open");
  await expect(panel).toContainText("Temp · Cool");
  await panel.getByRole("button", { name: "Trace" }).click();
  const coolant = page.getByRole("dialog", { name: "Wiring diagrams" });
  await expect(coolant.getByLabel("Wiring branch")).toHaveValue(
    "coolant-gauge",
  );
  await expect(coolant).toContainText("Simulated break at Coolant sender");
  await coolant.getByRole("button", { name: "Restore path" }).click();
  await coolant.getByRole("button", { name: "Close wiring diagrams" }).click();
  await expect(choose).toHaveValue("run");
  await choose.selectOption("oil-load");
  await expect(choose).toHaveValue("oil-load");
  await expect(panel).toContainText("Oil · Toward high");
  expect(errors).toEqual([]);
});

test("oil receiver load survives wiring inspection and links to the pressure gauge", async ({
  page,
}) => {
  const { panel, choose, errors } = await engineCluster(page);
  await choose.selectOption("oil-load");
  await expect(panel).toContainText("Oil · Toward high");
  await panel.getByRole("button", { name: "Trace" }).click();
  const dialog = page.getByRole("dialog", { name: "Wiring diagrams" });
  await expect(dialog.getByLabel("Wiring branch")).toHaveValue("oil-gauge");
  await expect(dialog).toContainText("BE-62");
  await dialog.getByText("Japan · HDJ81V wiring evidence").click();
  await expect(dialog).toContainText("67379");
  await dialog.getByRole("button", { name: "Simulate open" }).click();
  await expect(dialog).toContainText("Simulated break");
  await dialog.getByRole("button", { name: "Close wiring diagrams" }).click();
  await expect(choose).toHaveValue("oil-load");
  await panel.getByRole("button", { name: "Links" }).click();
  await expect(
    page.getByRole("dialog", { name: "Component map" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close component map" }).click();
  await panel.getByRole("button", { name: "Part" }).click();
  await expect(page).toHaveURL(/assembly=meters&component=pressure/);
  expect(errors).toEqual([]);
});

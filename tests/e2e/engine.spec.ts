import { test, expect } from "@playwright/test";

test("tracks a valve pair to the correct cylinder pipe and back", async ({
  page,
}) => {
  test.setTimeout(120000);
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const btn = (name: string | RegExp) =>
    map.getByRole("button", { name, exact: typeof name === "string" });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?assembly=engine&component=head");
  await expect(map.locator("canvas").first()).toBeVisible({ timeout: 30000 });
  await btn("Explore head & valves").click();
  await btn("Isolate cylinder 3").click();
  await expect(page).toHaveURL(/cylinder=3/);
  await expect(btn(/No. 2 intake valve/)).toHaveCount(0);
  await btn(/\d+ No. 3 intake valve/).click();
  await btn(/Cold valve clearance.*EM-19/).click();
  const dialog = page.getByRole("dialog", {
    name: "Engine & systems diagnostics",
  });
  await expect(
    dialog.getByRole("heading", { name: "Cold valve clearance" }),
  ).toBeVisible();
  await expect(
    dialog.getByText(/Sign in to your private garage/),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await btn(/Same cylinder as.*Cylinder 3 pipe/).click();
  await expect(page).toHaveURL(/assembly=pipes&component=line3/);
  await btn(/Back to No. 3 intake valve/).click();
  await expect(btn("Isolate cylinder 3")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await btn("All six cylinders").click();
  await expect(page).not.toHaveURL(/cylinder=/);
  await expect(btn(/\d+ No. 6 exhaust valve/)).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});

test("separates wastegate response from boost and cap relief from cooling pressure", async ({
  page,
}) => {
  test.setTimeout(120000);
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const btn = (name: RegExp) => map.getByRole("button", { name });
  const dialog = page.getByRole("dialog", {
    name: "Engine & systems diagnostics",
  });
  await page.goto("/?assembly=turbo&component=actuator");
  await btn(/Moves.*Wastegate & lever/).click();
  await btn(/Wastegate actuator travel.*TC-3/).click();
  await expect(dialog.getByText(/never connect unregulated/i)).toBeVisible();
  await page.keyboard.press("Escape");
  await btn(/Boost pressure comparison.*TC-8/).click();
  await expect(dialog.getByText(/Set the gearbox/)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.goto("/?assembly=radiator&component=cap");
  await btn(/Radiator cap relief.*CO-3/).click();
  await expect(dialog.getByText(/relief opening independently/)).toBeVisible();
  await page.keyboard.press("Escape");
  await btn(/Exchanges coolant with.*Recovery reservoir/).click();
  await btn(/Cooling system pressure retention.*CO-4/).click();
  await expect(dialog.getByText(/pressure drop alone/i)).toBeVisible();
});

test("shows owner-only page links and drops reference rows on mismatch", async ({
  page,
}) => {
  test.setTimeout(85000);
  await page.route("**/api/garage", (route) =>
    route.fulfill({
      json: {
        signedIn: true,
        history: [],
        until: Date.now() + 600000,
        version: "demo",
        fleet: { active: "", trucks: [], cases: {} },
      },
    }),
  );
  await page.route("**/api/garage/library", (route) =>
    route.fulfill({ json: { photos: { vehicle: "fixture" } } }),
  );
  await page.route("**/api/garage/reference/lash", (route) =>
    route.fulfill({
      json: {
        rows: [
          {
            check: "lash",
            kind: "range",
            id: "demo",
            values: [1, 2],
            quantity: "Synthetic gap",
            unit: "test",
            sources: ["EM-19"],
            condition: "Synthetic condition",
          },
        ],
      },
    }),
  );
  const map = page.getByRole("region", { name: "Live vehicle map" });
  // Loading the truck can beat the signed-in account and the reference fetch.
  // Listen before clicking so even a cached, immediate fixture response counts.
  async function openPrivateCheck(path: string, button: RegExp, id: string) {
    await page.goto(path);
    await expect(page.getByRole("button", { name: /^Private garage/ }))
      .toBeEnabled({ timeout: 15000 });
    const [reply] = await Promise.all([
      page.waitForResponse(
        (response) => new URL(response.url()).pathname === "/api/garage/reference/" + id,
        { timeout: 20000 },
      ),
      map.getByRole("button", { name: button }).click(),
    ]);
    expect(reply.ok()).toBeTruthy();
  }
  await openPrivateCheck(
    "/?assembly=valvetrain&component=shims&cylinder=4",
    /Cold valve clearance.*EM-19/,
    "lash",
  );
  const dialog = page.getByRole("dialog", {
    name: "Engine & systems diagnostics",
  });
  await expect(dialog.getByText("Synthetic gap")).toBeVisible({ timeout: 15000 });
  await expect(dialog.getByRole("link", { name: /EM-19/ })).toHaveAttribute(
    "href",
    "/api/garage/files/engine#page=30",
  );
  await dialog.getByRole("button", { name: "Variants" }).click();
  await dialog
    .getByRole("combobox", { name: "Engine", exact: true })
    .selectOption("1");
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(dialog.getByText("Synthetic gap")).toHaveCount(0);
  await expect(dialog.getByText(/Values withheld/)).toBeVisible();

  // Drive the other private manual through the same simulated account.
  await page.route("**/api/garage/reference/hubDrag", (route) =>
    route.fulfill({
      json: {
        rows: [
          {
            check: "hubDrag",
            kind: "range",
            id: "demo-drag",
            values: [1, 2],
            quantity: "Synthetic bearing drag",
            unit: "test",
            sources: ["SA-20"],
            condition: "Synthetic baseline",
          },
        ],
      },
    }),
  );
  await openPrivateCheck(
    "/?assembly=hub&component=adjust",
    /Wheel bearing starting force.*SA-20/,
    "hubDrag",
  );
  const axle = page.getByRole("dialog", { name: "Front axle diagnostics" });
  await expect(axle.getByText("Synthetic bearing drag")).toBeVisible({
    timeout: 15000,
  });
  await expect(axle.getByRole("link", { name: /SA-20/ })).toHaveAttribute(
    "href",
    "/api/garage/files/chassis#page=270",
  );
  await axle.getByRole("button", { name: "Variants" }).click();
  await axle
    .getByRole("combobox", { name: "Chassis", exact: true })
    .selectOption("2");
  await axle.getByRole("button", { name: "Done" }).click();
  await expect(axle.getByText("Synthetic bearing drag")).toHaveCount(0);
  await expect(axle.getByText(/Values withheld/)).toBeVisible();
});

import { expect, test } from "@playwright/test";
import { openTroubleshooting } from "./workspace-controls";

test("no-start map follows delivery, holds a leak and restores the actual nozzle check", async ({
  page,
}) => {
  test.setTimeout(220000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (r) => {
    if (/api\/garage\/(files|library|atlas)|drive\.google/.test(r.url()))
      errors.push("unexpected private request");
  });
  await page.goto("/?symptom=no-start");
  await page.getByRole("button", { name: "Start visual diagnosis" }).click();
  const pane = page.getByRole("region", { name: "Visual diagnosis" });
  const click = (name: string) =>
    pane.getByRole("button", { name, exact: true }).click();
  const title = (name: string) =>
    expect(pane.getByRole("heading", { name, exact: true })).toBeVisible({
      timeout: 40000,
    });
  await title("Fuel delivery");
  await expect(
    pane.locator('g[data-anchor="nozzleSupply"] line'),
  ).toHaveAttribute("x2", /%/, { timeout: 60000 });
  await expect(pane.locator('a[href*="/api/garage/files"]')).toHaveCount(0);
  await expect(pane.getByText("RM172E · EM-6")).toBeVisible();
  await expect(
    pane.getByRole("button", { name: "Locate Cold advance" }),
  ).toHaveCount(0);
  await click("Engine bay");
  await click("Locate Injection pipes");
  await title("Injection pipes");
  await expect(pane.getByText("Leak suspected", { exact: true })).toHaveCount(
    0,
  );
  await click("Return to current check");
  await click("View linked test");
  const dlg = page.getByRole("dialog", { name: "Component map" });
  await expect(
    dlg.getByRole("heading", { name: "Fuel delivery at the nozzle", level: 2 }),
  ).toBeVisible({ timeout: 30000 });
  await expect(dlg.locator("canvas[data-models]")).toHaveAttribute(
    "data-models",
    /injectors.holder/,
    { timeout: 45000 },
  );
  await dlg.getByRole("button", { name: "Return to starting node" }).click();
  await dlg.getByRole("button", { name: "Open in 3D" }).click();
  await expect(
    pane.locator('[data-view="detail"] [data-target="injectors.holder"]'),
  ).toBeVisible();
  await click("No delivery");
  await title("Fuel shutoff");
  await expect(pane.locator('[data-anchor="nozzleSupply"]')).toHaveAttribute(
    "data-tone",
    "concern",
  );
  await expect(
    pane.getByRole("button", { name: "Locate Injection pipes" }),
  ).toHaveCount(0);
  await click("Looks OK");
  await title("Pump supply");
  await click("Locate Fuel delivery");
  await click("Fuel present");
  await title("Injection pipes");
  await expect(
    pane.getByRole("button", { name: "Locate Fuel shutoff" }),
  ).toHaveCount(0);
  await pane.getByLabel("Workshop observation").fill("Workshop report pending");
  await click("Leak suspected");
  await expect(pane.getByText(/Do not crank or drive/)).toBeVisible({
    timeout: 20000,
  });
  await page.reload();
  await expect(pane.getByText(/Do not crank or drive/)).toBeVisible({
    timeout: 30000,
  });
  await expect(pane.getByText(/Workshop report pending/)).toBeVisible();
  await click("Reopen");
  await click("No leaks");
  await title("Preheat supply");
  await expect(
    page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).resolves.toBe(true);
  expect(errors).toEqual([]);
});

test("start through the interview and use check 8 only for a confirmed fitted device", async ({
  page,
}) => {
  test.setTimeout(110000);
  await page.goto("/");
  await openTroubleshooting(page);
  await page.getByLabel("Observed symptom").selectOption("Will not start");
  await page.getByRole("button", { name: /Diagnose .*1HD-T/ }).click();
  const interview = page.getByRole("region", { name: "Current question" });
  await interview.getByRole("button", { name: "Normal speed" }).click();
  await expect(
    page.getByRole("region", { name: "Visual diagnosis" }),
  ).toHaveCount(0);
  await interview.getByRole("button", { name: "No", exact: true }).click();
  const pane = page.getByRole("region", { name: "Visual diagnosis" });
  await pane.getByText(/Test equipment · ACSD/).click();
  const device = pane.getByLabel("ACSD on this vehicle");
  // Equipment and observations are saved asynchronously. Assert the paired
  // API response before checking the resulting guide, including on slow GPUs.
  const save = async (
    kind: "vehicle" | "actions",
    action: () => Promise<unknown>,
  ) => {
    const [response] = await Promise.all([
      page.waitForResponse(
        (r) =>
          r.request().method() === (kind === "vehicle" ? "PATCH" : "POST") &&
          new URL(r.url()).pathname.endsWith("/" + kind),
      ),
      action(),
    ]);
    expect(response.ok()).toBe(true);
    expect(await response.finished()).toBeNull();
  };
  await save("vehicle", () => device.selectOption("present"));
  const list = pane.getByRole("navigation", { name: "Manual checks" });
  await list.getByRole("button", { name: /Cold advance/ }).click();
  await expect(pane.getByText("RM172E · EM-7")).toBeVisible();
  await save("vehicle", () => device.selectOption("absent"));
  await expect(list.getByRole("button", { name: /Cold advance/ })).toHaveCount(
    0,
  );
  await save("actions", () =>
    pane.getByRole("button", { name: "Unsure", exact: true }).click(),
  );
  await expect(pane.getByText(/Result unknown/)).toBeVisible();
});

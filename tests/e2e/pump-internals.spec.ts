import { expect, test } from "@playwright/test";
test("isolates a physical delivery stack and follows the head without losing the pump", async ({
  page,
}) => {
  await page.goto("/?assembly=pump&component=delivery");
  const launch = page.getByRole("button", { name: "Inspect pump internals" });
  await launch.click();
  const panel = page.getByRole("dialog", { name: "Pump internals" });
  await expect(panel.getByText(/Drag to orbit/)).toBeVisible({
    timeout: 20000,
  });
  await panel.getByLabel("Physical outlet").selectOption("B");
  await panel
    .getByRole("button", { name: "Delivery valves", exact: true })
    .click();
  await panel.getByRole("button", { name: "Isolate", exact: true }).click();
  await expect(panel.getByText(/Outlet B/)).toBeVisible();
  await panel
    .getByRole("button", { name: /Follow .*Distributive head/ })
    .click();
  await expect(panel.getByLabel("Pump section", { exact: true })).toHaveValue(
    "head",
  );
  await expect(panel.getByLabel("Physical outlet")).toHaveCount(0);
  await panel.getByLabel("Pump section", { exact: true }).selectOption("timer");
  await panel.getByRole("button", { name: "Sub-piston", exact: true }).click();
  await panel
    .getByRole("button", { name: "moves → Slide pin & retainer" })
    .click();
  await expect(
    panel.getByRole("heading", { name: "Slide pin & retainer" }),
  ).toBeVisible();
  await panel.getByLabel("Pump section", { exact: true }).selectOption("timer");
  await panel.getByRole("button", { name: "Sub-piston", exact: true }).click();
  await panel.getByRole("button", { name: /Follow .*Roller ring/ }).click();
  await expect(panel.getByLabel("Pump section", { exact: true })).toHaveValue(
    "rollers",
  );
  await panel.getByRole("button", { name: "Open assembly & checks" }).click();
  await expect(panel).toBeHidden();
  await expect(
    page.getByRole("heading", { name: "Roller ring", exact: true }).first(),
  ).toBeVisible();
});

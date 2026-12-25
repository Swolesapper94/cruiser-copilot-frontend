import { test, expect } from "@playwright/test";
test("traces cylinder supply, opens the isolated capsule test and rejects a mismatched book", async ({
  page,
}) => {
  test.setTimeout(95000);
  await page.goto("/?assembly=pipes&component=line3");
  await expect(
    page.getByRole("heading", { name: "Cylinder 3 pipe" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Fuel tests & specs" }).click();
  const d = page.getByRole("dialog", { name: "Fuel system diagnostics" });
  await expect(
    d.getByRole("heading", { name: "Cylinder 3 pipe or union leak" }),
  ).toBeVisible();
  await d
    .getByRole("button", { name: /Individual high-pressure pipe/ })
    .click();
  await expect(d.getByText("RM172E · FU-94 · PDF 233")).toBeVisible();
  await d
    .getByLabel("Local fuel JSON")
    .setInputFiles({
      name: "invalid.json",
      mimeType: "application/json",
      buffer: Buffer.from('{"vehicleMatched":true}'),
    });
  await expect(d.getByRole("status")).toContainText("File rejected");
  await d.getByRole("button", { name: "Show all" }).click();
  await d.getByLabel("Search fuel diagnostics").fill("FU-23");
  await d.getByLabel("Search fuel diagnostics").fill("No. 2 capsule");
  await expect(
    d.getByRole("heading", { name: "No. 2 capsule inspection" }),
  ).toBeVisible();
  await expect(d.getByText(/special zero-pre-lift/)).toBeVisible();
  await d
    .getByRole("button", { name: /Capsule inspection pressure out of range/ })
    .click();
  await d.getByRole("button", { name: "Capsule plug screw" }).click();
  await expect(page).toHaveURL(/assembly=injectors&component=plug/);
  await expect(
    page.getByRole("heading", { name: "Capsule plug screw" }),
  ).toBeVisible();
});
test("changes comparison equipment and follows fuel paths without assuming fitment", async ({
  page,
}) => {
  test.setTimeout(95000);
  await page.goto("/?assembly=tank&component=subSender");
  const d = page.getByRole("dialog", { name: "Fuel system diagnostics" });
  await page.getByRole("button", { name: /Variants/ }).click();
  await d.getByLabel("Tank layout").selectOption({ label: "Main only" });
  await d.getByLabel("Chassis").selectOption({ label: "HDJ81V" });
  await d.getByLabel("Filter heater").selectOption({ label: "Heater fitted" });
  await d.getByRole("button", { name: "Return to the model" }).click();
  await expect(page).not.toHaveURL(/component=/);
  await expect(
    page.getByRole("button", { name: /Sub-tank sender/ }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Fuel paths" }).click();
  await d.getByRole("button", { name: "Filter canister" }).click();
  await expect(
    page.getByRole("heading", { name: "Filter canister" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Fuel heater relay/ }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: /\d+ Fuel heater/ }).click();
  await page.getByRole("button", { name: "Fuel tests & specs" }).click();
  await d.getByRole("button", { name: /Heater element resistance/ }).click();
  await expect(d.getByText("RM172E · FU-7 · PDF 146")).toBeVisible();
  await expect(d.getByText(/Relay coil and contacts/)).toHaveCount(0);
});

import { expect, test } from "@playwright/test";
test("explores the truck, isolates a pump and carries the observed symptom into diagnosis", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  await expect(map.locator("canvas")).toBeVisible({ timeout: 15000 });
  await page.getByLabel("Assemble truck").click();
  await expect(page.getByLabel("Assembly separation")).toHaveValue("0");
  await map.locator("canvas").click();
  await expect(page.getByRole("button", {name:"Isolate assembly"})).toBeVisible();
  await page.getByLabel("Explode truck").click();
  await page.getByLabel("Search assemblies").fill("pump");
  await page
    .getByRole("button", { name: "Injection pump", exact: true })
    .click();
  await page.getByRole("button", { name: "Isolate assembly" }).click();
  await page.getByLabel("Explode components").click();
  await expect(page.getByLabel("Assembly separation")).toHaveValue("100");
  await page.getByLabel("Observed symptom").selectOption("Hard to start");
  await page.getByRole("button", { name: /Diagnose HDJ80/ }).click();
  await expect(
    page
      .getByRole("region", { name: "Current question" })
      .getByRole("heading", { name: /crank at normal speed/ }),
  ).toBeVisible({ timeout: 15000 });
  await expect(
    page.getByRole("button", { name: "Injection pump", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

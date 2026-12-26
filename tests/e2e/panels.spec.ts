import { test, expect } from "@playwright/test";
test("panel selection follows the correct body side into the exploded component", async ({
  page,
}) => {
  test.setTimeout(270000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?panel=quarter&side=rh");
  const stage = page.getByRole("region", { name: "Live vehicle map" });
  const button = (name: string) =>
    stage.getByRole("button", { name, exact: true });
  const choice = stage.getByRole("combobox", { name: "Exterior panel" });
  await expect(stage.locator("canvas").first()).toBeVisible({ timeout: 80000 });
  await expect(choice).toHaveValue("quarter");
  await expect(button("RH")).toHaveAttribute("aria-pressed", "true");
  await button("Separate").click();
  await expect(button("Refit")).toHaveAttribute("aria-pressed", "true");
  await button("Refit").click();
  await button("Explode RH · Rear quarter panel").click();
  await expect(page).toHaveURL(/assembly=panels&component=quarter/);
  await button("Show whole truck").click();
  await expect(choice).toHaveValue("quarter");
  await button("LH").click();
  await choice.selectOption("rearSkin");
  await expect(page).toHaveURL(/panel=rearSkin/);
  await expect(page).not.toHaveURL(/side=rh/);
  await button("Touring").click();
  await stage.getByLabel("Rear spare and carrier").uncheck();
  await button("Explode LH · Rear door skin").click();
  await expect(page).toHaveURL(/assembly=rearDoor&component=skin/);
  await button("Show whole truck").click();
  await expect(stage.getByLabel("Rear spare and carrier")).not.toBeChecked();
  await button("Back to 3D").click();
  await expect(button("Explode truck")).toBeVisible();
  await expect(page).not.toHaveURL(/panel=/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBeTruthy();
  expect(errors).toEqual([]);
});

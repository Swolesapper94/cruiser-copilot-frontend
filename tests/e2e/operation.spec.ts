import { expect, test } from "@playwright/test";

test("animated operation uses the exploded mesh, keeps the slider and reopens the selected part", async ({
  page,
}) => {
  test.setTimeout(220000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?assembly=alternator&trace=charge");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const layer = map.locator("canvas[data-route]");
  const btn = (name: string) => map.getByRole("button", { name, exact: true });
  await expect(layer).toHaveAttribute("data-parts", "6", { timeout: 80000 });
  await expect(layer).toHaveAttribute("data-step", "0");
  await btn("Next stage").click();
  await btn("Next stage").click();
  await btn("Claw pole rotor").click();
  await btn("View ontology").click();
  const dlg = page.getByRole("dialog", { name: "Component ontology" });
  await expect(dlg.locator("canvas[data-models]")).toHaveAttribute(
    "data-models",
    /alternator.rotor/,
    { timeout: 55000 },
  );
  await dlg.getByRole("button", { name: "Close ontology" }).click();
  await btn("Assemble components").click();
  await expect(
    map.getByRole("slider", { name: "Assembly separation" }),
  ).toHaveValue("0");
  await btn("Explode components").click();
  await expect(
    map.getByRole("slider", { name: "Assembly separation" }),
  ).toHaveValue("100");
  await btn("Play operation").click();
  await expect(layer).not.toHaveAttribute("data-step", "2", { timeout: 30000 });
  await btn("Pause operation").click();
  await btn("Close trace").click();
  await expect(layer).toHaveCount(0);
  await expect(map.locator("canvas").first()).toBeVisible();
  await expect(btn("Animate operation")).toBeVisible();
  await expect(
    page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).resolves.toBe(true);
});

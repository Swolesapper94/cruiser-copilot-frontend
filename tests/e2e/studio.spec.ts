import { test, expect } from "@playwright/test";

test("assembled pump deep link, separation, selectable groups and exterior stay usable", async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (event) => {
    if (
      event.type() === "error" &&
      /WebGL|GLSL|Shader Error|THREE\./i.test(event.text())
    )
      errors.push(event.text());
  });
  await page.goto("/?assembly=pump&view=assembled");
  const stage = page.getByRole("region", { name: "Live vehicle map" });
  const find = (name: string | RegExp) =>
    stage.getByRole("button", { name, exact: typeof name === "string" });
  const canvas = stage.locator("canvas").first();
  await expect(canvas).toBeVisible({ timeout: 25000 });
  await expect(stage.getByLabel("Assembly separation")).toHaveValue("0");
  await expect(find("Assemble components")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await find("Explode components").click();
  await expect(stage.getByLabel("Assembly separation")).toHaveValue("100");
  await expect(page).not.toHaveURL(/view=assembled/);
  await find(/07 Distributive head/).click();
  await find("Inspect Distributive head").click();
  await stage.locator("canvas[data-separation]:not([data-moving])").waitFor();
  for (const letter of "ABCDEF")
    await expect(stage.getByText(letter, { exact: true })).toBeVisible();
  await find("Back to pump").click();
  await find("Assemble components").click();
  await expect(page).toHaveURL(/view=assembled/);
  await find("Show whole truck").click();
  await find("Assemble truck").click();
  await expect(find("Touring")).toHaveCount(0);
  await find("View options").click();
  await find("Sand").click();
  await expect(find("Sand")).toHaveAttribute("aria-pressed", "true");
  await find("Close view options").click();
  // During a transition the fast pass deliberately uses a smaller buffer.
  // Compare the full-resolution view on both sides of the drag.
  await stage.locator("canvas[data-separation]:not([data-moving])").waitFor();
  const before = await canvas.evaluate((el: HTMLCanvasElement) => el.width);
  const bounds = await canvas.boundingBox();
  if (!bounds) throw Error("Vehicle canvas missing");
  const { x, y, width, height } = bounds;
  await page.mouse.move(x + width * 0.52, y + height * 0.45);
  await page.mouse.down();
  await page.mouse.move(x + width * 0.6, y + height * 0.45);
  await page.mouse.up();
  await canvas.evaluate(() => new Promise(requestAnimationFrame));
  await expect
    .poll(() => canvas.evaluate((el: HTMLCanvasElement) => el.width), {
      timeout: 15000,
    })
    .toBe(before);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
  expect(errors).toEqual([]);
});

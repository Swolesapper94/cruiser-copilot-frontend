import { test, expect } from "@playwright/test";

test("inspect a stock body and return to the 3D truck with paint preserved", async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?shell=uk90&elevation=side");
  const stage = page.getByRole("region", { name: "Live vehicle map" });
  const btn = (name: string) =>
    stage.getByRole("button", { name, exact: true });
  const picker = stage.getByRole("combobox", { name: "Body reference" });
  const info = stage.getByRole("region", { name: "Body dimensions" });
  await expect(stage.locator("canvas")).toHaveCount(2, { timeout: 65000 });
  await expect(btn("Side")).toHaveAttribute("aria-pressed", "true");
  await expect(picker).toHaveValue("uk90");
  await expect(info).toContainText("1140");
  await expect(info).toContainText("1575 / 1580");
  await expect(info.getByRole("link").first()).toHaveAttribute(
    "href",
    /toyota.co.uk/,
  );
  await picker.selectOption("jp91spare");
  await expect(info).toContainText("4970");
  await expect(info).toContainText("Model angles from vertical");
  await expect(info).toContainText("Windscreen ≈ 39°");
  await expect(info).toContainText("Rear glass ≈ 18°");
  await expect(info).toContainText("≈ 1330");
  await btn("Rear").click();
  await expect(page).toHaveURL(/shell=jp91spare&elevation=rear/);
  await picker.selectOption("jp95");
  await expect(info).toContainText("1HD-FT");
  await expect(info).toContainText("1595 / 1600");
  await btn("Front").click();
  await expect(btn("Front")).toHaveAttribute("aria-pressed", "true");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBeTruthy();
  await btn("Back to 3D").click();
  await expect(stage.locator("canvas")).toHaveCount(1);
  await expect(page).not.toHaveURL(/elevation/);
  await expect(picker).toHaveValue("jp95");
  await btn("View options").click();
  await btn("Forest").click();
  await btn("Dimensions").click();
  await expect(btn("Touring")).toHaveCount(0);
  await expect(page).toHaveURL(/shell=jp95&elevation=side/);
  await btn("Back to 3D").click();
  await btn("View options").click();
  await expect(btn("Forest")).toHaveAttribute("aria-pressed", "true");
  await btn("Close view options").click();
  await expect(btn("Explode truck")).toBeEnabled();
  expect(errors).toEqual([]);
});

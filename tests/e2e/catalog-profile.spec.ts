import { expect, test } from "@playwright/test";
import registry from "../../src/components/explorer/configurationRegistry.json";

test("factory references switch in one viewer and accept compatible backend additions", async ({
  page,
}) => {
  test.setTimeout(200000);
  const manual = registry.profiles.find((p) => p.id === "hdj80-1hdt-manual")!;
  const extra = { ...manual, id: "example-new", trim: "Example" };
  await page.route("**/api/catalog/v1/registry", (route) =>
    route.fulfill({
      json: { ...registry, profiles: [...registry.profiles, extra] },
    }),
  );
  await page.goto("/");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const select = map.getByLabel("Factory reference", { exact: true });
  const canvas = map.locator("canvas").first();
  await expect(canvas).toBeVisible({ timeout: 60000 });
  const original = await canvas.elementHandle();
  await select.focus();
  await expect(select.locator('option[value="example-new"]')).toHaveCount(1, {
    timeout: 25000,
  });
  await select.selectOption(extra.id);
  await expect(map).toHaveAttribute("data-configuration", extra.id);
  await expect(map).toHaveAttribute("data-transmission", "0");
  const body = map.getByRole("combobox", { name: "Body reference" });
  await expect(body).toHaveValue("uk92");
  await expect(map.getByText(/1HD-T automatic · Japan/)).toHaveCount(0);
  await expect(page).toHaveURL(/configuration=example-new/);
  await select.selectOption("hdj81-jp-199201-vx-at");
  await expect(map).toHaveAttribute("data-transmission", "1");
  await expect(body).toHaveValue("jp91spare");
  await expect(
    map.getByText(/HDJ81 · VX · JP · 1992-01 · Automatic · 1HD-T/),
  ).toBeVisible();
  await select.selectOption("");
  await expect(page).not.toHaveURL(/configuration=/);
  expect(await original!.evaluate((el) => el.isConnected)).toBe(true);
});

test("a linked fuel position survives navigation from valve to pipe to injector and back", async ({
  page,
}) => {
  test.setTimeout(200000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(
    "/?assembly=pump&component=delivery&cylinder=2&configuration=hdj80-1hdt-manual",
  );
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const path = map.getByRole("group", { name: "Fuel delivery path" });
  const pick = (name: string) =>
    path.getByRole("button", { name, exact: true }).click({ timeout: 30000 });
  // The server-rendered selection precedes both Garage hydration and WebGL.
  await expect(map.locator("canvas[data-separation]")).toBeVisible({
    timeout: 60000,
  });
  await expect(path).toBeVisible({ timeout: 30000 });
  await expect(map).toHaveAttribute("data-delivery", "2");
  await expect(map).toHaveAttribute("data-configuration", "hdj80-1hdt-manual", {
    timeout: 25000,
  });
  await pick("5");
  await expect(page).toHaveURL(/cylinder=5/);
  await pick("Pipe 5");
  await expect(page).toHaveURL(/component=line5/);
  await pick("Injector 5");
  await expect(map).toHaveAttribute("data-holder", "5");
  await pick("Valve");
  await expect(map).toHaveAttribute("data-delivery", "5");
  await expect(page).toHaveURL(/configuration=hdj80-1hdt-manual/);
  await pick("All");
  await expect(page).not.toHaveURL(/cylinder=/);
});

test("an unrecognized configuration stays unselected when the registry is unavailable", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.route("**/api/catalog/v1/registry", (r) =>
    r.fulfill({ status: 503 }),
  );
  await page.goto("/?configuration=missing");
  await expect(
    page.getByText("Reference unavailable. Showing all options."),
  ).toBeVisible({ timeout: 60000 });
  await expect(
    page.getByLabel("Factory reference", { exact: true }),
  ).toHaveValue("");
  await expect(page).not.toHaveURL(/configuration=/);
});

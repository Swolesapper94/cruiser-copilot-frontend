import { expect, test, type Page } from "@playwright/test";
import { filterHold } from "../../src/components/garage/filterSelection";
import { referenceMismatch } from "../../src/components/garage/serviceReview";

const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
const part = (page: Page, name: RegExp) =>
  page.getByRole("region", { name: "Live vehicle map" }).getByRole("button", { name });

async function start(page: Page, piece: string) {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("request", r => {
    if (/yoshiparts\.com/.test(r.url()) ||
        (r.url().includes("/api/") && !["GET", "HEAD", "OPTIONS"].includes(r.method())))
      errors.push(r.url());
  });
  // Keep fallback navigation under test independently of the rendered model.
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (type: string, ...args: unknown[]) {
        return type === "webgl2" ? null : Reflect.apply(get, this, [type, ...args]);
      },
    });
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async (text: string) => {
        document.documentElement.dataset.copied = text;
      } },
    });
  });
  await page.goto("/?assembly=filter&component=" + piece);
  await expect(page.getByText(/3D needs WebGL/)).toBeVisible({ timeout: 25000 });
  return errors;
}

test("the two filter seals never default to the element in an empty visit", async ({page}) => {
  test.setTimeout(95000);
  const errors = await start(page, "drainRing");
  const panel = page.getByRole("region", { name: "Part comparison" });
  await click(page, "Work");
  const total = page.getByLabel("Current draft total");
  await expect(total).toHaveText("Empty");
  for (const [piece, label] of [
    [/^17 Drain plug O-ring/, "Inspect only"],
    [/^15 Switch O-ring/, "Will the existing switch be transferred?"],
    [/^09 Filter gasket/, "Included in the filter element"],
    [/^06 Filter head/, "Verify the filter head"],
  ] as const) {
    await part(page, piece).click();
    await click(page, "Compare replacement parts");
    await expect(panel).toContainText(label);
    await expect(panel).not.toContainText("Element with gasket");
    await expect(panel.getByRole("article")).toHaveCount(0);
    await expect(page.getByRole("link", { name: /YoshiParts/ })).toHaveCount(0);
    await panel.getByRole("button", { name: "Back" }).click();
    await expect(total).toHaveText("Empty");
  }
  await part(page, /^08 Filter canister/).click();
  await click(page, "Compare replacement parts");
  await expect(panel).toContainText("Element with gasket");
  await expect(panel).toContainText("No verified options");
  await expect(total).toHaveText("Empty");
  expect(errors).toEqual([]);
});

test("declining switch transfer in Scope keeps the switch seal out of the order", async ({page}) => {
  test.setTimeout(95000);
  const errors = await start(page, "ring");
  await click(page, "Work");
  const desk = page.getByRole("dialog", { name: "Service plan" });
  const panel = page.getByRole("region", { name: "Part comparison" });
  await part(page, /^15 Switch O-ring/).click();
  await click(page, "Compare replacement parts");
  await click(page, "Check equipment in Scope");
  await desk.getByRole("button", { name: "Fuel filter", exact: true }).click();
  await desk.getByLabel("Filter head comparison").selectOption("standard");
  await desk.getByLabel("Transfer warning switch").selectOption("no");
  await click(page, "Close service plan");
  await part(page, /^15 Switch O-ring/).click();
  await click(page, "Compare replacement parts");
  await expect(panel).toContainText("No switch transfer");
  await expect(panel).not.toContainText("Element with gasket");
  await expect(panel.getByRole("article")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("switch transfer and a job-level comparison stay separate", async ({page}) => {
  test.setTimeout(95000);
  const errors = await start(page, "ring");
  await click(page, "Work");
  const panel = page.getByRole("region", {name:"Part comparison"});
  await page.getByText("Practice examples", { exact: true }).click();
  await click(page, "Try parts comparison");
  await click(page, "Close service plan");
  const total = page.getByLabel("Current draft total");
  await expect(total).toHaveText("$246.00");
  await part(page, /^15 Switch O-ring/).click();
  await click(page, "Compare replacement parts");
  await expect(panel).toContainText(/Switch O-ring\s*·\s*warning switch/);
  await expect(panel).not.toContainText("DEMO-OEM");
  await panel.getByRole("button", { name: "Back" }).click();
  await part(page, /^17 Drain plug O-ring/).click();
  await click(page, "Compare replacement parts");
  await expect(panel).toContainText("Inspect only");
  await expect(panel.getByRole("article")).toHaveCount(0);
  await panel.getByRole("button", { name: "Back" }).click();
  await click(page, "Compare replacement parts for Fuel filter service");
  await expect(panel).toContainText("Element with gasket");
  await expect(panel.getByRole("article")).toHaveCount(4);
  await expect(total).toHaveText("$246.00");
  expect(errors).toEqual([]);
});

test("parts requests are explicit, stay on the exact piece and contain only public references", async ({page}) => {
  test.setTimeout(95000);
  const errors = await start(page, "can");
  const counter = page.getByRole("region", {name:"Parts counter"});
  const link = counter.getByRole("link");
  await expect(link).toHaveAttribute("href", "https://yoshiparts.com/parts/toyota-2330364010");
  await expect(link).toHaveAttribute("referrerpolicy", "no-referrer");
  await expect(page.locator("html")).not.toHaveAttribute("data-copied");
  for (const [key, expected, forbidden, linkCount] of [
    [/^08 Filter canister/, /23303-64010/, /23322A|23338/, 1],
    [/^15 Switch O-ring/, /23338/, /23303-64010|23322A/, 0],
    [/^17 Drain plug O-ring/, /23322A/, /23303-64010|23338/, 0],
  ] as const) {
    await part(page,key).click();
    await expect(link).toHaveCount(linkCount);
    await counter.getByText("Find a replacement · Check fit with a supplier").click();
    await counter.getByRole("button", {name:"Copy parts request"}).click();
    await expect(counter.getByRole("status")).toHaveText(/Copied/);
    const copy = await page.locator("html").getAttribute("data-copied");
    expect(copy).toMatch(expected);
    expect(copy).not.toMatch(forbidden);
    expect(copy).not.toMatch(/DEMO-|TRAINING-|https?:|@|PRIVATE-CHECK/);
    await expect(counter).toContainText(copy!);
  }
  expect(errors).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
});

test("holds and reference gates for incompatible equipment", () => {
  expect(filterHold("ring", {transfer:"no"},0).title).toBe("No switch transfer");
  expect(filterHold("can", {head:"modified"},0).title).toMatch(/head/);
  expect(filterHold("can", {},2).title).toMatch(/exact position/);
  for (const profile of [{engine:"1"}, {month:"1992-08"}, {model:"0"},
    {chassis:"2"}, {market:"0"}, {transmission:"0"}]) {
    expect(referenceMismatch(profile)).toBeTruthy();
  }
  expect(referenceMismatch({})).toBeFalsy();
});

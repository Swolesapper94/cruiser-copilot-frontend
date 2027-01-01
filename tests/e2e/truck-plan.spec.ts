import { expect, test, type Page } from "@playwright/test";
import { ids } from "../../src/components/explorer/parts";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const plan = (page: Page) =>
  page.getByRole("region", { name: "Current visit" });
const total = (page: Page) => plan(page).getByLabel("Current draft total");
const preview = (page: Page) =>
  page.getByRole("region", { name: "Work preview" });

async function start(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.name));
  page.on("request", (r) => {
    if (
      r.url().includes("/api/") &&
      !["GET", "HEAD", "OPTIONS"].includes(r.method())
    )
      errors.push("Unexpected write");
  });
  await page.goto("/");
  await button(page, "Work").click();
  await expect(total(page)).toHaveText("Empty");
  return async () => {
    expect(errors).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBeTruthy();
    expect(
      await page.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
    ).not.toMatch(/TRAINING-|Fictional price|holder@5|28200|Synthetic example/);
  };
}

test("hidden targets, touch cancellation, empty space and six installed holders never add work", async ({
  page,
}) => {
  test.setTimeout(150000);
  const check = await start(page);
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const canvas = map.locator("canvas").first();
  const click = (name: string) => button(page, name).click();
  const anchor = (site: string) =>
    map.locator(site).evaluate((el) => ({
      x: parseFloat((el as HTMLElement).style.left),
      y: parseFloat((el as HTMLElement).style.top),
    }));
  await button(page, "Locate Hood in 3D").waitFor();
  const hood = await anchor('[data-site="bonnet"]');
  await expect(map.locator("[data-cylinder] button:visible")).toHaveCount(0);
  await canvas.click({ position: { x: 3, y: 3 } });
  const bounds = (await canvas.boundingBox())!;
  // Cancel a primary touch before its up event. The down point is the
  // visible hood, so a stray activation would be observable.
  const touch = await page.context().newCDPSession(page);
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: bounds.x + hood.x, y: bounds.y + hood.y }],
  });
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchCancel",
    touchPoints: [],
  });
  await touch.detach();
  await expect(map).toHaveAttribute("data-hood", "closed");
  await canvas.click({ position: hood });
  await expect(map).toHaveAttribute("data-hood", "open");
  await click("Close hood");
  await expect(map).toHaveAttribute("data-hood", "closed");
  await click("Open hood");
  await click("Locate Injectors in 3D");
  // Projection pins are hidden during camera motion. Check all six at rest.
  await map.locator("canvas[data-separation]:not([data-moving])").waitFor();
  await expect(map.locator("[data-cylinder] button:visible")).toHaveCount(6);
  // The crossover spans C3 and C4. Hit the visible metal beneath the C4
  // pin, independently of the label button and without looking through it.
  await canvas.click({ position: await anchor('[data-cylinder="4"]') });
  await expect(map).toHaveAttribute("data-holder", "4");
  await expect(total(page)).toHaveText("Empty");
  for (let n = 1; n <= 6; n++) {
    await click("Select holder C" + n);
    await expect(map).toHaveAttribute("data-holder", String(n));
    await expect(button(page, "Select holder C" + n)).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(map.locator("[data-cylinder] button:visible")).toHaveCount(6);
    await expect(total(page)).toHaveText("Empty");
  }
  await check();
});

// Budget the software WebGL orbit and the full estimate round trip
// independently. Both start with a real, pinned visit and preview C5.
async function pinnedVisit(page: Page) {
  test.setTimeout(180000);
  const check = await start(page);
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const click = (name: string) => button(page, name).click();
  const desk = page.getByRole("dialog", { name: "Service plan" });
  await page.getByText("Practice examples", { exact: true }).click();
  await click("Try estimate example");
  await click("Pin as A");
  await click("Close service plan");
  await expect(total(page)).toHaveText("$246.00");
  return { check, map, click, desk };
}

const action = "Preview replacement · Injector holder C5";
async function previewC5(page: Page) {
  await button(page, action).click();
  for (const value of [
    "+$6.00",
    "+$30.00",
    "+15 min",
    "+$36.00",
    "$282.00",
    "60 min shared",
  ])
    await expect(preview(page)).toContainText(value);
  await expect(total(page)).toHaveText("$246.00");
}

test("projected hood and C5 · pick after orbit, inspect and preview the pinned visit", async ({
  page,
}) => {
  const { check, map, click } = await pinnedVisit(page);
  const canvas = map.locator("canvas").first();
  const anchor = (site: string) =>
    map.locator(site).evaluate((el) => ({
      x: parseFloat((el as HTMLElement).style.left),
      y: parseFloat((el as HTMLElement).style.top),
    }));
  await button(page, "Locate Hood in 3D").waitFor();
  const bounds = (await canvas.boundingBox())!;
  await canvas.click({ position: await anchor('[data-site="bonnet"]') });
  await expect(map).toHaveAttribute("data-hood", "open");
  await click("Locate Injectors in 3D");
  await click("Select holder C6");
  await expect(total(page)).toHaveText("$246.00");
  await button(page, "Select holder C5").waitFor();
  const target = '[data-cylinder="5"]';
  const before = await anchor(target);
  await page.mouse.move(bounds.x + before.x, bounds.y + before.y);
  await page.mouse.down();
  await page.mouse.move(bounds.x + before.x + 6, bounds.y + before.y);
  await page.mouse.up();
  await expect(map).toHaveAttribute("data-holder", "6");
  await click("Zoom in");
  await button(page, "Select holder C5").waitFor();
  await expect.poll(() => anchor(target)).not.toEqual(before);
  const point = await anchor(target);
  await canvas.click({ position: point });
  await expect(map).toHaveAttribute("data-holder", "5");
  await click("Explore");
  await click("Inspect holder in 3D");
  await expect(page).toHaveURL(/cylinder=5/);
  await click("Explode components");
  await click("Work");
  await expect(page.getByLabel("Assembly separation")).toHaveValue("100");
  await expect(map).toHaveAttribute("data-holder", "5");
  await click("Back to engine bay");
  await expect(map).toHaveAttribute("data-hood", "open");
  await expect(map).toHaveAttribute("data-holder", "5");
  await map.locator("canvas[data-separation]:not([data-moving])").waitFor();
  await expect(button(page, "Select holder C5")).toBeVisible();
  await expect.poll(() => anchor(target)).toEqual(point);
  await previewC5(page);
  await page.keyboard.press("Escape");
  await expect(preview(page)).toHaveCount(0);
  await expect(total(page)).toHaveText("$246.00");
  await check();
});

test("C5 estimate · commit once, locate, compare, undo and remove", async ({ page }) => {
  const { check, map, click, desk } = await pinnedVisit(page);
  await click("Open hood");
  await click("Locate Injectors in 3D");
  await click("Select holder C5");
  await expect(map).toHaveAttribute("data-holder", "5");
  await previewC5(page);
  await click("Cancel");
  await click(action);
  await button(page, "Add to plan").dblclick();
  await expect(total(page)).toHaveText("$282.00");
  await expect(desk).not.toBeVisible();
  await expect(
    page.getByRole("region", { name: "Part comparison" }),
  ).not.toBeVisible();
  await expect(button(page, action)).toHaveCount(0);
  await expect(button(page, "Locate Injector holder C5")).toHaveCount(1);
  await click("Find Fuel filter");
  await click("Find Radiator");
  await expect(total(page)).toHaveText("$282.00");
  await click("Preview work · Radiator replacement");
  await expect(preview(page)).toContainText("On hold");
  await expect(total(page)).toHaveText("$282.00");
  await click("Cancel");
  await click("Locate Injector holder C5");
  await expect(map).toHaveAttribute("data-holder", "5");
  await click("Review estimate");
  const row = desk
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader", { name: "Customer total" }) })
    .getByRole("cell");
  await expect(row).toHaveText(["$246.00", "$282.00", "+$36.00"]);
  await click("Close service plan");
  await click("Undo");
  await expect(total(page)).toHaveText("$246.00");
  await click(action);
  await click("Add to plan");
  await click("Remove Injector holder C5");
  await expect(total(page)).toHaveText("$246.00");
  await click("Review estimate");
  await expect(row).toHaveText(["$246.00", "$246.00", "$0.00"]);
  await check();
});

test("no WebGL · use the same visit, preserve holds and separate inspection, replacement and proposal", async ({
  page,
}) => {
  test.setTimeout(90000);
  await withoutWebGL(page);
  const check = await start(page);
  const click = (name: string) => button(page, name).click();
  await expect(page.getByText(/3D needs WebGL/)).toBeVisible();
  await click("Explore");
  await click("Find Radiator");
  await click("Review service work");
  await expect(
    page
      .getByRole("dialog", { name: "Service plan" })
      .getByRole("button", { name: "Radiator", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
  await click("Close service plan");
  await click("Work");
  await expect(total(page)).toHaveText("Empty");
  await click("Find Injectors");
  await expect(plan(page).getByText(/Preview replacement/)).toHaveCount(0);
  await page
    .getByRole("group", { name: "Holder position" })
    .getByRole("button", { name: "C5" })
    .press("Enter");
  await click("Preview replacement · Injector holder C5");
  await expect(preview(page)).toContainText("Awaiting quote");
  await click("Find Fuel filter");
  await expect(preview(page)).toHaveCount(0);
  await expect(total(page)).toHaveText("Empty");
  await click("Preview work · Fuel filter service");
  await click("Add to plan");
  await expect(total(page)).toHaveText("Awaiting quote");
  await click("Find Pump");
  await click("Preview work · Pump inspection and timing check");
  await click("Add to plan");
  await click("Preview work · Pump replacement and final timing check");
  await click("Add to plan");
  await click("Remove Pump inspection and timing check");
  await expect(
    button(page, "Locate Pump replacement and final timing check"),
  ).toBeVisible();
  await click("Find Truck");
  await click("Intake & upgrade");
  await click("Preview work · Intercooler proposal");
  await expect(preview(page)).toContainText("Awaiting quote");
  await click("Cancel");
  await click("Review estimate");
  const desk = page.getByRole("dialog", { name: "Service plan" });
  await click("Scope");
  await expect(desk.getByLabel("Injection pump work")).toHaveValue("replace");
  await expect(
    desk.getByRole("button", { name: "Fuel filter", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await click("Clear plan");
  await click("Close service plan");
  await expect(total(page)).toHaveText("Empty");
  await expect(button(page, "Undo")).toHaveCount(0);
  await check();
});

test("truck drawers browse systems and work locations without changing the visit", async ({
  page,
}) => {
  test.setTimeout(150000);
  const check = await start(page);
  const click = (name: string) => button(page, name).click();
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const list = page.getByLabel("Parts browser", { exact: true });
  const drawer = page.getByLabel("Part inspector", { exact: true });
  const work = list.getByRole("group", { name: "Work locations" });
  const systems = list.getByRole("group", { name: "Vehicle systems" });
  const mobile = await page.evaluate(
    () => matchMedia("(max-width:850px)").matches,
  );
  await button(page, "Locate Hood in 3D").waitFor();
  const canvas = map.locator("canvas").first();
  const scene = await canvas.elementHandle();
  const initial = (await canvas.boundingBox())!;
  await click("Explore");
  if (mobile) await click("Systems");
  await expect(work).toHaveCount(0);
  await expect(systems.getByRole("button")).toHaveCount(6);
  await systems.getByRole("button", { name: "Cooling" }).click();
  await expect(
    list.getByRole("button", { name: "Radiator & cooling", exact: true }),
  ).toBeVisible();
  await expect(map).toHaveAttribute("data-hood", "closed");
  if (mobile) {
    await page.keyboard.press("Escape");
    await expect(systems).toBeHidden();
    await click("Expand inspector");
    await expect(drawer.getByLabel("Body reference")).toBeInViewport();
    await click("Reduce inspector");
  } else {
    await click("Collapse systems");
    await expect(systems).toBeHidden();
    await expect(drawer.getByLabel("Body reference")).toBeVisible();
  }
  await click("Collapse inspector");
  await expect(drawer.getByLabel("Body reference")).toBeHidden();
  const large = (await canvas.boundingBox())!;
  expect(mobile ? large.height : large.width).toBeGreaterThan(
    mobile ? initial.height : initial.width,
  );
  await click("Show inspector");
  if (!mobile) await click("Show systems");
  await click("Work");
  if (mobile) await click("Systems");
  await expect(work.getByRole("button")).toHaveCount(5);
  await click("View Injector holder location");
  await expect(total(page)).toHaveText("Empty");
  await map.locator("canvas[data-separation]:not([data-moving])").waitFor();
  await expect(button(page, "Select holder C5")).toBeVisible();
  await click("Select holder C5");
  await click("Preview replacement · Injector holder C5");
  await click("Add to plan");
  await expect(total(page)).toHaveText("Awaiting quote");
  const c5 = () =>
    map
      .locator('[data-cylinder="5"]')
      .evaluate((pin) => [
        (pin as HTMLElement).style.left,
        (pin as HTMLElement).style.top,
      ]);
  const original = await c5();
  await click("Zoom out");
  await expect.poll(c5).not.toEqual(original);
  const zoomed = await c5();
  await click("Collapse plan");
  await expect.poll(c5).not.toEqual(zoomed);
  await click("Show plan");
  await expect.poll(c5).toEqual(zoomed);
  await click("Explore");
  await expect(map).toHaveAttribute("data-holder", "5");
  await expect(button(page, "Inspect holder in 3D")).toBeVisible();
  await click("Work");
  await expect(button(page, "Locate Injector holder C5")).toHaveCount(1);
  await expect(total(page)).toHaveText("Awaiting quote");
  await expect(button(page, "Explore")).toBeInViewport();
  expect(await scene.evaluate((el) => el.isConnected)).toBe(true);
  await check();
});

async function withoutWebGL(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (type: string, ...args: unknown[]) {
        return type === "webgl2"
          ? null
          : Reflect.apply(original, this, [type, ...args]);
      },
    });
  });
}

test("quick locations keep Truck pinned and navigate every system without editing work", async ({
  page,
}) => {
  await withoutWebGL(page);
  const check = await start(page);
  const click = (name: string) => button(page, name).click();
  await page.getByText("Practice examples", { exact: true }).click();
  await click("Try estimate example");
  await click("Close service plan");
  const home = button(page, "Find Truck");
  const x = (await home.boundingBox())!.x;
  const rail = page.getByRole("group", { name: "Assemblies", exact: true });
  const cards = rail.locator("[data-location]");
  expect(
    (
      await cards.evaluateAll((all) =>
        all.map((el) => el.getAttribute("data-location")),
      )
    ).sort(),
  ).toEqual([...ids].sort());
  const left = () => rail.evaluate((el) => el.scrollLeft);
  await rail.hover();
  await page.mouse.wheel(0, 180);
  await expect.poll(left).toBeGreaterThan(50);
  await click("Previous assemblies");
  await expect.poll(left).toBe(0);
  await click("Next assemblies");
  await expect.poll(left).toBeGreaterThan(50);
  await expect(home).toBeInViewport();
  expect((await home.boundingBox())!.x).toBe(x);
  await expect(home).toHaveAttribute("aria-pressed", "true");
  await cards.first().press("End");
  await expect(cards.last()).toBeFocused();
  await expect(cards.last()).toBeInViewport();
  await expect(home).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("ArrowLeft");
  await expect(cards.nth(-2)).toBeFocused();
  await page.keyboard.press("Home");
  await expect(cards.first()).toBeFocused();
  for (const id of ["valvetrain", "meters", "rearDoor", "steerBox", "manual"]) {
    const card = rail.locator('[data-location="' + id + '"]');
    await card.click();
    await expect(card).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(new RegExp("assembly=" + id + "(&|$)"));
    expect((await home.boundingBox())!.x).toBe(x);
  }
  await click("Find Truck");
  await expect(home).toHaveAttribute("aria-pressed", "true");
  await expect(cards.first()).toBeInViewport();
  await expect(total(page)).toHaveText("$246.00");
  await check();
});

test("the charge pipe is pickable over the rocker cover and leads to turbo.intake without adding work", async ({page}, info) => {
  // Same cold-start and software GL budget as the six-holder bay test.
  test.setTimeout(150000);
  const check = await start(page);
  const map = page.getByRole("region", {name:"Live vehicle map"});
  const canvas = map.locator("canvas[data-separation]").first();
  await button(page, "Locate Hood in 3D").waitFor();
  await expect(canvas).not.toHaveAttribute("data-crossover-focus");
  await button(page,"Open hood").click();
  await expect(canvas).toHaveAttribute("data-crossover-focus", /,/, {timeout:30000});
  const initial = await canvas.getAttribute("data-crossover-focus");
  for (let i=0; i<3; i++) await button(page,"Zoom in").click();
  await expect(canvas).not.toHaveAttribute("data-crossover-focus",initial!);
  const [x,y] = (await canvas.getAttribute("data-crossover-focus"))!.split(",").map(Number);
  const area = (await canvas.boundingBox())!;
  const position = {x:x*area.width,y:y*area.height};
  async function capture(state: string) {
    if(process.env.SYNTHETIC_AXLE) await page.screenshot({
      path:process.env.SYNTHETIC_AXLE+"/"+info.project.name+"-"+state+".png",scale:"css"
    });
  }
  await capture("crossover");
  if(info.project.name==="mobile") await canvas.tap({position});
  else await canvas.click({position});
  const inspector = page.getByLabel("Part inspector", {exact:true});
  await expect(inspector.getByText("Turbo crossover pipe", {exact:true})).toBeVisible();
  await expect(map.getByText(/Compressed air flows from the turbo outlet/)).toBeVisible();
  await expect(total(page)).toHaveText("Empty");
  await map.locator("canvas[data-separation]:not([data-moving])").waitFor();
  await capture("pipe-pick");
  await button(page,"Assembled 0%").click();
  await expect(page).toHaveURL(/assembly=turbo&view=assembled&component=intake/);
  await expect(canvas).not.toHaveAttribute("data-crossover-focus");
  await expect(total(page)).toHaveText("Empty");
  await check();
});

test("find a turbo crossover without WebGL or a plan change", async ({page}) => {
  await withoutWebGL(page);
  const check = await start(page);
  await expect(page.getByText(/3D needs WebGL/)).toBeVisible();
  const browser = page.getByLabel("Parts browser", {exact:true});
  const search = browser.getByRole("searchbox", {name:"Search assemblies"});
  const pipe = browser.getByRole("button", {name:/Intake pipe · Turbo crossover pipe · 17113/});
  await search.fill("17113");
  await expect(pipe).toHaveCount(1);
  await search.fill("turbo crossover");
  await pipe.press("Enter");
  await expect(page).toHaveURL(/assembly=turbo&component=intake/);
  await expect(total(page)).toHaveText("Empty");
  await check();
});

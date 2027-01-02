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
  await expect(map.getByLabel("Assembly separation")).toHaveValue("0");
  await btn("Show trace").click();
  await expect(btn("Hide trace")).toHaveAttribute("aria-pressed", "true");
  await btn("Hide trace").click();
  await btn("Next stage").click();
  await btn("Next stage").click();
  await btn("Claw pole rotor").click();
  await btn("View component map").click();
  const dlg = page.getByRole("dialog", { name: "Component map" });
  await expect(dlg.locator("canvas[data-models]")).toHaveAttribute(
    "data-models",
    /alternator.rotor/,
    { timeout: 55000 },
  );
  await dlg.getByRole("button", { name: "Close component map" }).click();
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

test("a complete crank cycle remains inspectable with reduced motion", async ({
  page,
}) => {
  test.setTimeout(160000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?assembly=bottom&trace=cycle");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const layer = map.locator('canvas[data-route="cycle"]');
  await expect(layer).toHaveAttribute("data-step", "0", { timeout: 80000 });
  const stages = map.getByRole("group", { name: "Operation stages" });
  await expect(stages.getByRole("button")).toHaveText([
    "1",
    "4",
    "2",
    "6",
    "3",
    "5",
  ]);
  const scrub = map.getByRole("slider", { name: "Mechanism position" });
  await scrub.fill("3");
  await expect(layer).toHaveAttribute("data-step", "3");
  await expect(map.getByText("360° / 720°")).toBeVisible();
  await expect(
    map.getByRole("button", { name: "Play operation" }),
  ).toBeVisible();
  const covers = map.getByRole("button", { name: "Show housings" });
  await covers.click();
  await map.getByRole("button", { name: "Expose drive" }).click();
  await expect(scrub).toHaveValue("3");
  await stages.getByRole("button").nth(1).click();
  await expect(map.getByText("120° / 720°")).toBeVisible();
  await expect(
    map.getByRole("slider", { name: "Assembly separation" }),
  ).toHaveValue("0");
  await expect(
    page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).resolves.toBe(true);
});

test("the running engine keeps one crank position through all six detail views and the ontology", async ({
  page,
}) => {
  test.setTimeout(270000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (
      /api\/garage\/(files|library|atlas)|drive\.google/.test(r.url()) ||
      (r.method() === "POST" && r.url().includes("/api/sessions"))
    )
      errors.push("Unexpected record access");
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?assembly=bottom&trace=running");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const layer = map.locator("canvas[data-route]");
  const btn = (name: string) => map.getByRole("button", { name, exact: true });
  const select = map.getByRole("combobox", { name: "Operating mode" });
  const scrub = map.getByRole("slider", { name: "Mechanism position" });
  await expect(layer).toHaveAttribute("data-route", "running", {
    timeout: 90000,
  });
  await scrub.fill("2");
  await expect(map.getByText("240° / 720°")).toBeVisible();
  await expect(map.locator("[data-stroke]")).toHaveCount(6);
  await expect(map.locator("[data-stroke]").nth(1)).toContainText("Power");
  for (const id of [
    "valves",
    "synchronize",
    "cam",
    "boost",
    "cycle",
    "needle",
  ]) {
    await select.selectOption(id);
    await expect(layer).toHaveAttribute("data-route", id, { timeout: 30000 });
    await expect(scrub).toHaveValue("2");
  }
  await map
    .getByRole("combobox", { name: "Injector cylinder" })
    .selectOption("4");
  await btn("Pre-lift").click();
  await expect(map.getByText("No. 4 · Pre-lift")).toBeVisible();
  await btn("Main lift").click();
  await expect(map.getByText("No. 4 · Main lift")).toBeVisible();
  await btn("Reseat").click();
  await expect(map.getByText("No. 4 · Seated")).toBeVisible();
  await btn("Needle").click();
  await btn("View component map").click();
  const dlg = page.getByRole("dialog", { name: "Component map" });
  await expect(dlg.locator("canvas[data-models]")).toHaveAttribute(
    "data-models",
    /injectors.needle/,
    { timeout: 60000 },
  );
  await dlg.getByRole("button", { name: "Close component map" }).click();
  const phase = await scrub.inputValue();
  await btn("View running engine").click();
  await expect(layer).toHaveAttribute("data-route", "running");
  await expect(scrub).toHaveValue(phase);
  await btn("Explode components").click();
  await expect(map.getByLabel("Assembly separation")).toHaveValue("100");
  await expect(scrub).toHaveValue(phase);
  await btn("Assemble components").click();
  await expect(
    page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).resolves.toBe(true);
  expect(errors).toEqual([]);
});

test("Open in 3D follows the camshaft to the timing pulley without resetting the crank", async ({
  page,
}) => {
  test.setTimeout(170000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?assembly=valvetrain&trace=valves&component=cam");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const scrub = map.getByRole("slider", { name: "Mechanism position" });
  const layer = map.locator("canvas[data-route]");
  await expect(layer).toHaveAttribute("data-route", "valves", {
    timeout: 75000,
  });
  await scrub.fill("2.75");
  await map.getByRole("button", { name: "View component map", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Component map" });
  const pulley = dialog.locator('[data-model="timing.upper"]');
  for (let i = 0; i < 4 && !(await pulley.count()); i++) {
    const next = dialog.getByRole("button", { name: "Next connections" });
    if (!(await next.count()) || !(await next.isEnabled())) break;
    await next.click();
  }
  await pulley.locator("..").click();
  await dialog.getByRole("button", { name: "Open in 3D" }).click();
  await expect(layer).toHaveAttribute("data-route", "synchronize");
  await expect(page).toHaveURL(/component=upper/);
  await expect(scrub).toHaveValue("2.75");
  await map
    .getByRole("button", { name: "Back to Camshaft", exact: true })
    .click();
  await expect(layer).toHaveAttribute("data-route", "valves");
  await expect(scrub).toHaveValue("2.75");
});

test("turbo load and failure training keep the crank, linked checks and garage independent", async ({
  page,
}) => {
  test.setTimeout(255000);
  const issues: string[] = [];
  page.on("pageerror", (e) => issues.push(e.message));
  page.on("request", (r) => {
    if (r.method() === "POST" && /api\/(sessions|garage)/.test(r.url()))
      issues.push("Unexpected write");
  });
  page.on("console", (m) => {
    if (/Shader Error|VALIDATE_STATUS/.test(m.text())) issues.push(m.text());
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?assembly=turbo&trace=boost");
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const btn = (name: string) => map.getByRole("button", { name, exact: true });
  const choose = map.getByLabel("Simulated fault");
  const mode = map.getByLabel("Operating mode");
  const crank = map.getByLabel("Mechanism position");
  const layer = map.locator("canvas[data-route]");
  await expect(layer).toHaveAttribute("data-route", "boost", {
    timeout: 90000,
  });
  await expect(map.getByLabel("Assembly separation")).toHaveValue("0");
  await btn("High").click();
  await expect(map.getByText("Bypass open")).toBeVisible();
  await btn("Light").click();
  await expect(map.getByText("Gate closed")).toBeVisible();
  await choose.selectOption("boost-control");
  await expect(map.getByText("Gate stuck open", { exact: true })).toBeVisible();
  await btn("Fault & tests").click();
  const dialog = page.getByRole("dialog", { name: "Component map" });
  await expect(dialog.getByText("Wastegate actuator travel")).toBeVisible();
  await btn("Close component map").click();
  await choose.selectOption("rotor-contact");
  await crank.fill("2.5");
  await expect(map.getByText("Shaft stopped")).toBeVisible();
  await mode.selectOption("running");
  await expect(crank).toHaveValue("2.5");
  await expect(choose).toHaveValue("rotor-contact");
  await choose.selectOption("drag");
  await map.getByLabel("Affected cylinder").selectOption("4");
  await expect(map.locator("[data-stroke]").nth(3)).toContainText("Miss");
  await expect(map.locator("[data-missed=true]")).toHaveCount(1);
  await btn("Inspect injector 4").click();
  await expect(map.getByText("No. 4 · Stuck closed")).toBeVisible();
  await btn("Fault & tests").click();
  await dialog.getByRole("button", { name: /Needle free return/ }).click();
  await expect(dialog.getByText(/gravity return/i)).toBeVisible();
  await btn("Close component map").click();
  await btn("Restore healthy engine").click();
  await expect(map.getByText("No. 4 · Main lift")).toBeVisible();
  await btn("View running engine").click();
  await expect(crank).toHaveValue("1.025");
  await expect(map.locator("[data-stroke]").nth(3)).toContainText("Power");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(issues).toEqual([]);
});

test("manual reverse follows No. 4 through the free idler to the output", async ({page})=>{
  await page.goto("/?assembly=manual&trace=reverse-manual");
  const map=page.getByRole("region",{name:"Live vehicle map"});
  const canvas=map.locator('canvas[data-route="reverse-manual"]');
  await expect(canvas).toHaveAttribute("data-parts","6",{timeout:80000});
  const stages=map.getByRole("group",{name:"Operation stages"});
  await stages.getByRole("button").nth(4).click();
  await expect(map.getByRole("button",{name:"Reverse idler and shaft",exact:true})).toBeVisible();
  await expect(canvas).toHaveAttribute("data-step","4");
  await stages.getByRole("button").nth(5).click();
  await expect(map.getByRole("button",{name:"Mainshaft",exact:true})).toBeVisible();
});

test("How it works reopens Running 1HD-T after switching mechanisms, closing and leaving the viewer", async ({
  page,
}) => {
  test.setTimeout(210000);
  const map = page.getByRole("region", { name: "Live vehicle map" });
  const layer = map.locator("canvas[data-route]");
  const selector = map.getByRole("combobox", { name: "Operating mode" });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  async function openEngine() {
    await button("How it works").click();
    await page.getByRole("link", { name: "Running 1HD-T", exact: true }).click();
    await expect(layer).toHaveAttribute("data-route", "running", { timeout: 60000 });
    await expect(selector).toHaveValue("running");
    await expect(map.locator("[data-stroke]")).toHaveCount(6);
    await expect(map.getByLabel("Assembly separation")).toHaveValue("0");
    await expect(button("Explore")).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/assembly=bottom.*trace=running/);
  }

  await page.goto("/?assembly=bottom&trace=running");
  await expect(layer).toHaveAttribute("data-route", "running", { timeout: 60000 });
  const canvas = await map.locator("canvas[data-separation]").elementHandle();
  await selector.selectOption("needle");
  await expect(layer).toHaveAttribute("data-route", "needle", { timeout: 30000 });
  await openEngine();
  await button("Explode components").click();
  await expect(map.getByLabel("Assembly separation")).toHaveValue("100");
  await openEngine();
  await button("Close trace").click();
  await expect(layer).toHaveCount(0);
  await button("Build").click();
  await expect(button("Build")).toHaveAttribute("aria-pressed", "true");
  await openEngine();
  expect(await canvas?.evaluate((node) => node.isConnected)).toBe(true);

  await page.getByRole("link", { name: /Garage · Saved sessions/ }).click();
  await expect(page).toHaveURL(/\/garage/);
  await openEngine();
});

import { test, expect, type Page } from "@playwright/test";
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
  const separation = stage.getByRole("slider", { name: "Panel separation" });
  await expect(separation).toHaveValue("0");
  await separation.press("ArrowRight");
  await expect(stage.locator("canvas[data-separation]")).toHaveAttribute("data-panel-separation", "1");
  await button("Separate").click();
  await expect(separation).toHaveValue("100");
  await expect(button("Separate")).toHaveAttribute("aria-pressed", "true");
  await button("Refit").click();
  await button("Explode RH · Rear quarter panel").click();
  await expect(page).toHaveURL(/assembly=panels&component=quarter/);
  await button("Show whole truck").click();
  await expect(choice).toHaveValue("quarter");
  await button("LH").click();
  await choice.selectOption("rearSkin");
  await expect(page).toHaveURL(/panel=rearSkin/);
  await expect(page).not.toHaveURL(/side=rh/);
  await expect(button("Touring")).toHaveCount(0);
  await expect(separation).toHaveValue("0");
  await button("Explode LH · Rear door skin").click();
  await expect(page).toHaveURL(/assembly=rearDoor&component=skin/);
  await button("Show whole truck").click();
  await expect(choice).toHaveValue("rearSkin");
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

// Keep the camera/paint checks and the stock carrier sequence independently
// runnable. Both exercise the real canvas, including on software WebGL.
async function openTruck(page: Page) {
  test.setTimeout(270000);
  const errors:string[]=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("request",r=>{if(!["GET","HEAD","OPTIONS"].includes(r.method()))errors.push(r.method())});
  await page.goto("/");
  const canvas=page.locator("canvas[data-separation]");
  await expect(canvas).toBeVisible({timeout:80000});
  const original=await canvas.elementHandle();
  const btn=(name:string)=>page.getByRole("button",{name,exact:true});
  const click=(name:string)=>btn(name).click();
  const settled=()=>page.locator("canvas[data-separation]:not([data-moving])").waitFor();
  return { errors, canvas, original, btn, click, settled };
}

test("one truck, paint, camera and open panels survive Explore, Build and Work",async ({page})=>{
  const { errors, canvas, original, btn, click, settled } = await openTruck(page);
  const projection=()=>page.locator('[data-site="bonnet"]').evaluate(el=>{
    const {left,top}=el.getBoundingClientRect();
    return [left,top];
  });
  const body=page.getByLabel("Body reference",{exact:true});
  await expect(body).toHaveValue("jp91spare");
  await body.selectOption("jp91vx");
  await expect(body).toHaveValue("jp91vx");
  await body.selectOption("jp91spare");
  await click("Zoom in");
  await click("View options");
  await click("Forest");
  await click("US · in");
  await click("Close view options");
  await settled();
  const start=await projection();
  for(const mode of ["Build","Work","Explore"]){
    await click(mode);
    if(mode==="Build"){
      // The drawer is lazy-loaded independently of the persistent scene.
      const studio=page.getByRole("region",{name:"Build studio"});
      await studio.waitFor();
      if ((page.viewportSize()?.width ?? 1000) <= 850) {
        await expect(btn("Parts")).toHaveAttribute("aria-pressed", "true");
        await expect(btn("Add Deluxe front bumper")).toBeVisible();
        await click("Body");
      }
      await expect(studio.getByLabel("Front bumper",{exact:true})).toBeVisible();
    }
    await expect(btn(mode)).toHaveAttribute("aria-pressed","true");
    await expect(page.locator("canvas")).toHaveCount(1);
    expect(await canvas.evaluate((el,first)=>el===first,original)).toBe(true);
    await expect.poll(projection).toEqual(start);
    await click("View options");
    await expect(btn("Forest")).toHaveAttribute("aria-pressed","true");
    await expect(btn("US · in")).toHaveAttribute("aria-pressed","true");
    await click("Close view options");
  }
  const before=await canvas.boundingBox();
  await click("Panels");
  await settled();
  const frames=await canvas.evaluateHandle(el=>{
    const sample={count:0};
    const observer=new MutationObserver(()=>{
      if(el.dataset.moving) sample.count++;
    });
    observer.observe(el,{attributeFilter:["data-separation"]});
    return {sample,observer};
  });
  await click("Open door");
  await settled();
  const progress=await frames.evaluate(({sample,observer})=>{
    observer.disconnect();
    return {count:sample.count,quiet:matchMedia("(prefers-reduced-motion: reduce)").matches};
  });
  if(progress.quiet)expect(progress.count).toBe(0);
  else expect(progress.count).toBeGreaterThan(5);
  expect(await canvas.boundingBox()).toEqual(before);
  const panel=page.locator("[data-panel]");
  await click("View options");
  await expect(panel).toContainText(/≈ .* in/);
  await expect(panel).toContainText("unverified");
  await click("Close view options");
  await click("Build");
  await expect(btn("Close door")).toBeVisible();
  await click("Work");
  await click("Close door");
  await settled();
  await expect(btn("Open door")).toBeVisible();
  expect(errors).toEqual([]);
});

test("right-side doors, tailgate carrier and hood follow Work and Build", async ({ page }) => {
  const { errors, canvas, original, btn, click, settled } = await openTruck(page);
  await click("Work");
  await click("View options");
  await click("US · in");
  await click("Close view options");
  await click("Panels");
  await settled();
  const panel = page.locator("[data-panel]");
  await click("View options");
  await expect(panel).toContainText(/≈ .* in/);
  await click("Close view options");
  await click("RH");
  await expect(btn("Close door")).toBeVisible();
  await page.getByLabel("Exterior panel").selectOption("rearSkin");
  await expect(page.locator("[data-opening=rear]")).toBeVisible();
  await page.getByLabel("Exterior panel").selectOption("upper");
  await expect(page.locator("[data-opening=gate]")).toBeVisible();
  await click("View options");
  await expect(panel).toContainText("Illustrative carrier swing");
  await click("Close view options");
  await click("Close tailgate");
  await click("View options");
  await click("Metric · mm");
  await expect(panel).toContainText(/≈ .* mm/);
  await page.keyboard.press("Escape");
  await expect(btn("View options")).toBeFocused();
  await expect(btn("Open tailgate")).toBeEnabled();
  await expect(btn("Classic")).toHaveCount(0);
  await expect(btn("Touring")).toHaveCount(0);
  await click("Back to 3D");
  await click("Open hood");
  await click("Build");
  await expect(btn("Close hood")).toBeVisible();
  await click("Close hood");
  await settled();
  await expect(btn("Open hood")).toBeVisible();
  expect(await canvas.evaluate((el, first) => el === first, original)).toBe(true);
  expect(errors).toEqual([]);
});

test("quarter glass stays separate from the rear door's fixed pane", async ({ page }) => {
  const { errors, btn, click, settled } = await openTruck(page);
  await click("Panels");
  await click("RH");
  const select = page.getByLabel("Exterior panel", { exact: true });
  await select.selectOption("quarterGlass");
  await settled();
  await expect(page.locator("[data-panel=quarterGlass]")).toBeVisible();
  await expect(btn("Open door")).toHaveCount(0);
  await expect(btn("Close door")).toHaveCount(0);
  await expect(btn("Explode RH · Quarter window")).toBeVisible();
  await click("Separate");
  await expect(btn("Separate")).toHaveAttribute("aria-pressed", "true");
  await click("Refit");
  for (const id of ["rearFixed", "division"]) {
    await select.selectOption(id);
    await settled();
    await expect(page.locator("[data-panel=" + id + "]")).toHaveAttribute("data-hinged", "rear");
    await expect(btn("Close door")).toBeVisible();
  }
  await click("Close door");
  await settled();
  await expect(btn("Open door")).toBeVisible();
  await expect(btn("RH")).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});

test("cockpit layout and interior views follow the open door on one truck", async ({ page }, info) => {
  const { errors, canvas, original, btn, click, settled } = await openTruck(page);
  // Optional offline capture from this empty guest context only.
  async function capture(label: string) {
    const path = process.env.SYNTHETIC_CABIN;
    if (!path) return;
    await settled();
    await page.screenshot({ path: `${path}/${info.project.name}-${label}.png` });
  }
  await expect(canvas).toHaveAttribute("data-cabin", "RHD");
  await expect(canvas).toHaveAttribute("data-exterior", "classic");
  await capture("truck");
  await click("Panels");
  await click("RH");
  await settled();
  await capture("door");
  await btn("View options").press("Enter");
  await expect(page.getByRole("group", { name: "View settings" })).toContainText("unverified");
  await capture("settings");
  await page.keyboard.press("Escape");
  await expect(btn("View options")).toBeFocused();
  await click("Look inside");
  await expect(canvas).toHaveAttribute("data-inside", "front");
  await settled();
  await expect(btn("RHD")).toHaveAttribute("aria-pressed", "true");
  const wheelView = await canvas.boundingBox();
  const bar = await page.getByRole("group", { name: "3D view controls" }).boundingBox();
  const picker = await page.getByLabel("Exterior panel", { exact: true }).boundingBox();
  expect(wheelView && bar && picker).toBeTruthy();
  expect(picker!.y + picker!.height).toBeLessThanOrEqual(wheelView!.y);
  expect(wheelView!.y + wheelView!.height).toBeLessThanOrEqual(bar!.y);
  const outside = await btn("Back outside").boundingBox();
  expect(outside!.y + outside!.height <= wheelView!.y ||
    outside!.y >= wheelView!.y + wheelView!.height).toBe(true);
  await expect(page.getByRole("slider", { name: "Panel separation" })).toBeVisible();
  await expect(page.getByLabel("Assemblies", { exact: true })).toBeVisible();
  await capture("rhd");
  await btn("LHD").press("Enter");
  await expect(canvas).toHaveAttribute("data-cabin", "LHD");
  await expect(canvas).toHaveAttribute("data-inside", "front");
  await expect(btn("RH")).toHaveAttribute("aria-pressed", "true");
  await capture("lhd");
  await click("Work");
  await expect(btn("LHD")).toHaveAttribute("aria-pressed", "true");
  await expect(btn("Back outside")).toBeVisible();
  await click("Back outside");
  await settled();
  await expect(btn("Close door")).toBeVisible();
  const panel = page.getByLabel("Exterior panel", { exact: true });
  await panel.selectOption("rearSkin");
  await click("Look inside");
  await expect(canvas).toHaveAttribute("data-inside", "rear");
  await capture("bench");
  await panel.selectOption("upper");
  await expect(canvas).not.toHaveAttribute("data-inside");
  await capture("tailgate");
  await click("Look inside");
  await expect(canvas).toHaveAttribute("data-inside", "gate");
  await capture("cargo");
  await click("Close tailgate");
  await settled();
  await expect(canvas).not.toHaveAttribute("data-inside");
  await click("Back to 3D");
  await click("View options");
  await expect(btn("LHD")).toHaveAttribute("aria-pressed", "true");
  await click("RHD");
  await expect(canvas).toHaveAttribute("data-cabin", "RHD");
  expect(await canvas.evaluate((el, first) => el === first, original)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  expect(errors).toEqual([]);
});

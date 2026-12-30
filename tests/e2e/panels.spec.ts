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
  await click("Paint and units");
  await click("Forest");
  await click("US · in");
  await click("Close paint and units");
  await settled();
  const start=await projection();
  for(const mode of ["Build","Work","Explore"]){
    await click(mode);
    if(mode==="Build"){
      // The drawer is lazy-loaded independently of the persistent scene.
      const studio=page.getByRole("region",{name:"Build studio"});
      await studio.waitFor();
      await expect(studio.getByLabel("Front bumper",{exact:true})).toBeVisible();
    }
    await expect(btn(mode)).toHaveAttribute("aria-pressed","true");
    await expect(page.locator("canvas")).toHaveCount(1);
    expect(await canvas.evaluate((el,first)=>el===first,original)).toBe(true);
    await expect.poll(projection).toEqual(start);
    await click("Paint and units");
    await expect(btn("Forest")).toHaveAttribute("aria-pressed","true");
    await expect(btn("US · in")).toHaveAttribute("aria-pressed","true");
    await click("Close paint and units");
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
  await expect(panel).toContainText(/≈ .* in/);
  await expect(panel).toContainText("unverified");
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
  await click("Paint and units");
  await click("US · in");
  await click("Close paint and units");
  await click("Panels");
  await settled();
  const panel = page.locator("[data-panel]");
  await expect(panel).toContainText(/≈ .* in/);
  await click("RH");
  await expect(btn("Close door")).toBeVisible();
  await page.getByLabel("Exterior panel").selectOption("rearSkin");
  await expect(page.locator("[data-opening=rear]")).toBeVisible();
  await page.getByLabel("Exterior panel").selectOption("upper");
  await expect(page.locator("[data-opening=gate]")).toBeVisible();
  await expect(panel).toContainText("Illustrative carrier swing");
  await click("Close tailgate");
  await click("Paint and units");
  await click("Metric · mm");
  await click("Close paint and units");
  await expect(panel).toContainText(/≈ .* mm/);
  await click("Touring");
  await expect(btn("Open tailgate")).toHaveCount(0);
  await click("Classic");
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
  await expect(btn("Refit")).toHaveAttribute("aria-pressed", "true");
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

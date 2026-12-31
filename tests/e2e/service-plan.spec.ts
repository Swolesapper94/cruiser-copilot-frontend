import { expect, test } from "@playwright/test";

test("reviews two holders, filter and pump as one read-only visit", async ({page}) => {
  test.setTimeout(150_000);
  page.on("pageerror", (error) => { throw error; });
  await page.goto("/?assembly=injectors&component=holder");
  const start = page.getByRole("button", {name:"Review service work"});
  await expect(start).toBeVisible({timeout:60_000});
  await start.click();
  const desk = page.getByRole("dialog", {name:"Service plan"});
  const button = (name: string) => desk.getByRole("button", {name, exact:true});
  await button("C2").click();
  await button("C5").click();
  await button("Fuel filter").click();
  await desk.getByLabel("Transfer warning switch").selectOption("yes");
  await expect(desk.getByText(/2 holders · 1 filter/)).toBeVisible();
  await expect(desk.getByText(/6 hollow bolts · 12 return gaskets/)).toBeVisible();
  await desk.getByLabel("Injection pump work").selectOption("replace");
  await expect(desk.getByText(/6 shared nozzle ends/)).toBeVisible();
  await button("Evidence").click();
  await expect(desk.getByText("Heated head comparison · 23301A")).toBeVisible();
  await expect(desk.getByText("Standard head comparison · 23301A")).toBeVisible();
  await button("Scope").click();
  await desk.getByLabel("Filter head comparison").selectOption("heated");
  await button("Evidence").click();
  await expect(desk.getByText("Heated head comparison · 23301A")).toBeVisible();
  await expect(desk.getByText("Standard head comparison · 23301A")).toHaveCount(0);
  await button("Parts").click();
  await expect(desk.getByText(/1 × Switch O-ring · Renew/)).toBeVisible();
  await expect(desk.getByText(/1 × Drain seal · Inspect only/)).toBeVisible();
  await button("Steps").click();
  await desk.getByLabel("Review dependencies").selectOption("timing-after");
  await expect(desk.getByText(/FU-94 §2/)).toBeVisible();
  await button("Drive, flange and stay joints").click();
  await expect(desk.getByRole("heading",{name:"Drive, flange and stay joints"})).toBeVisible();
  await button("Scope").click();
  await desk.getByLabel("Filter head comparison").selectOption("modified");
  await expect(desk.getByText(/2 holders · 0 filter/)).toBeVisible();
  await button("Intercooler proposal").click();
  await button("Evidence").click();
  await expect(desk.getByText(/Intercooler · proposed only/)).toBeVisible();
  expect(await desk.evaluate((el)=>el.scrollWidth<=el.clientWidth+1)).toBeTruthy();
  await button("Close service plan").click();
  await expect(desk).toBeHidden();
});

test("reviews cooling and proposed charge routes without asserting a kit or opening private files", async ({page}) => {
  test.setTimeout(120_000);
  const requests: string[] = [];
  page.on("request", (r)=>{
    if (/\/api\/garage\/(files|atlas|reference)/.test(r.url()) ||
        (r.url().includes("/api/") && !["GET","OPTIONS"].includes(r.method()))) requests.push(r.method());
  });
  await page.goto("/?assembly=radiator&component=core");
  await page.getByRole("button",{name:"Review service work"}).click();
  const desk=page.getByRole("dialog",{name:"Service plan"});
  const button=(name:string)=>desk.getByRole("button",{name,exact:true});
  await expect(button("Radiator")).toHaveAttribute("aria-pressed","false");
  await button("Radiator").click();
  await expect(button("Radiator")).toHaveAttribute("aria-pressed","true");
  await desk.getByLabel("Transmission cooler comparison").selectOption("external");
  await expect(desk.getByText(/tank is bypassed/)).toBeVisible();
  await button("Intercooler proposal").click();
  await desk.getByLabel("Proposed intercooler location").selectOption("front");
  await expect(desk.getByText(/shared front access/)).toBeVisible();
  await button("Parts").click();
  await expect(desk.getByText(/No hardware established/)).toBeVisible();
  await expect(desk.getByText("Radiator cap tester",{exact:true})).toHaveCount(1);
  await button("Steps").click();
  await desk.getByLabel("Review dependencies").selectOption("retention");
  await expect(desk.getByText("CO-12 §2",{exact:true})).toBeVisible();
  await desk.getByLabel("Review dependencies").selectOption("charge-route");
  await expect(button("Grille surround")).toBeVisible();
  await button("Evidence").click();
  await expect(desk.getByText(/source p\./)).toHaveCount(7);
  await expect(desk.getByText(/3514-0002 · source p. 64/)).toBeVisible();
  await expect(desk.getByRole("button",{name:/Open drawing/})).toHaveCount(0);
  await button("Scope").click();
  await desk.getByLabel("Proposed intercooler location").selectOption("top");
  await expect(desk.getByText(/shared front access/)).toHaveCount(0);
  await desk.getByText("Injector holder work",{exact:true}).click();
  await button("C2").click();
  await button("C5").click();
  await desk.getByLabel("Intake pipe comparison").selectOption("original");
  await button("Parts").click();
  await expect(desk.getByText(/3 × Intake pipe bolt/)).toBeVisible();
  await expect(desk.getByText(/1 × Intake pipe gasket/)).toBeVisible();
  await button("Scope").click();
  await desk.getByLabel("Intake pipe comparison").selectOption("changed");
  await button("Parts").click();
  await expect(desk.getByText(/Intake pipe bolt/)).toHaveCount(0);
  await button("Steps").click();
  await desk.getByLabel("Review dependencies").selectOption("charge-route");
  await expect(button("Bonnet panel")).toBeVisible();
  await expect(button("Grille surround")).toHaveCount(0);
  expect(await desk.evaluate((d)=>d.scrollWidth<=d.clientWidth+1)).toBe(true);
  await button("Bonnet panel").click();
  await expect(page).toHaveURL(/assembly=bonnet&component=panel/);
  expect(requests).toEqual([]);
});

test("assembly links, browsing and reload only focus parts, even without WebGL", async ({ page }) => {
  test.setTimeout(120_000);
  const writes: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/") && !["GET", "OPTIONS", "HEAD"].includes(r.method())) writes.push(r.method());
  });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (type: string, ...args: unknown[]) {
        return type === "webgl2" ? null : Reflect.apply(original, this, [type, ...args]);
      },
    });
  });
  const desk = page.getByRole("dialog", { name: "Service plan" });
  const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
  for (const link of [
    "radiator&component=core", "filter&component=can", "pump", "turbo",
    "turbo&component=intake", "pipes&component=line5", "injectors&component=holder&cylinder=5",
  ]) {
    await page.goto("/?assembly=" + link);
    await click("Review service work");
    await expect(desk.getByText(/One visit · 0 holders · 0 filter/)).toBeVisible();
    if(!link.startsWith("injectors")){
      await expect(desk.getByRole("button",{name:"C5",exact:true})).toBeHidden();
      await desk.getByText("Injector holder work",{exact:true}).click();
    }
    for (const name of ["Radiator", "Fuel filter", "Intercooler proposal", "C5"])
      await expect(desk.getByRole("button", { name, exact: true })).toHaveAttribute("aria-pressed", "false");
    await expect(desk.getByLabel("Injection pump work")).toHaveValue("off");
    await click("Close service plan");
    await click("Work");
    await expect(page.getByLabel("Current draft total")).toHaveText("Empty");
  }
  await click("Review service work");
  await desk.getByRole("button", { name: "C2", exact: true }).click();
  await click("Close service plan");
  await click("Find Radiator");
  await click("Explore");
  await click("Resume service plan");
  await expect(desk.getByRole("button", { name: "C2", exact: true })).toHaveAttribute("aria-pressed","true");
  await expect(desk.getByRole("button", { name: "Radiator", exact: true })).toHaveAttribute("aria-pressed","false");
  await click("Close service plan");
  await click("Assembled 0%");
  await expect(page).toHaveURL(/assembly=radiator/);
  await page.reload();
  await click("Review service work");
  await expect(desk.getByText(/One visit · 0 holders · 0 filter/)).toBeVisible();
  await expect(desk.getByRole("button", { name: "Radiator", exact: true })).toHaveAttribute("aria-pressed","false");
  expect(writes).toEqual([]);
});

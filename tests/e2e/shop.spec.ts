import { test, expect } from "@playwright/test";
import { products, emptyTruck, totals, reference, observed } from "../../src/components/explorer/shopQuote";
import { empty, addRepair, modify, review, importRequest, saveVisual, restoreVisual, vehicleChange,
  removeRepair, textRequest } from "../../src/components/explorer/shopDraft";
import { buildSites } from "../../src/components/explorer/buildChoices";
import { destination } from "../../src/components/explorer/graph";

test("catalogue costs stay provisional, scoped to the vehicle and safe to export",()=>{
  const [front,snorkel,,,rack]=products;
  for(const p of products){
    for(const t of buildSites[p.slot].targets) expect(destination(t).name).toBeTruthy();
    expect(reference(p,"2027-02-01")).toBeNull();
  }
  let d=modify(modify(empty,"front",2,front),"snorkel",1,snorkel);
  expect(totals(review(d,observed).estimate!).parts).toBe(189990);
  expect(totals(review(d,"2027-01-29").estimate!).parts).toBe(0);
  d={...d,costs:{...d.costs,rate:"140",hours:{front:"2.25",snorkel:"2"},fees:"0",tax:"0",shared:"0.25"}};
  expect(totals(review(d,observed).estimate!).total).toBeNull();
  d.costs.freight="150";
  expect(totals(review(d,observed).estimate!).total).toBe(260990);
  const before=review(d,observed).request!;
  expect(importRequest(before,observed)?.picks).toEqual(d.picks);
  expect(importRequest({...before,vin:"private"},observed)).toBeNull();
  expect(importRequest({...before,vehicle:{...emptyTruck,airbags:"yes"}},observed)).toBeNull();
  expect(importRequest({...before,lines:[before.lines[0],before.lines[0]]},observed)).toBeNull();
  expect(importRequest({...before,estimate:{...before.estimate,shared:500}},observed)).toBeNull();
  expect(importRequest({...before,estimate:{...before.estimate,items:[]}},observed)).toBeNull();
  expect(modify(d,"front",1).picks.front).toBeUndefined();
  expect(restoreVisual(saveVisual(d))?.picks).toEqual(d.picks);
  d=addRepair(modify(d,"roof",2,rack),"rearFull.rightInner");
  expect(d.costs.freight).toBe("");
  expect(d.costs.tax).toBe("");
  expect(d.picks.front).toBe(front.id);
  expect(addRepair(d,"rearFull.rightInner").repairs).toHaveLength(1);
  expect(removeRepair(d,"rearFull.rightInner").repairs).toHaveLength(0);
  const after=review(d,observed).request!;
  expect(totals(after.estimate).total).toBeNull();
  expect(textRequest(after)).toContain("RH inner bearing");
  expect(textRequest(after)).toContain("assembly=rearFull&component=rightInner");
  expect(saveVisual({...d,zip:"12345",truck:{...emptyTruck,modified:"Customer data"}})).not.toMatch(/12345|Customer data|rightInner/);
  const blocked=vehicleChange(d,{...emptyTruck,airbags:"yes"});
  expect(blocked.build.choices.front).toBe(0);
  expect(blocked.picks.front).toBeUndefined();
  expect(blocked.picks.snorkel).toBe(snorkel.id);
  expect(modify(blocked,"front",2,front)).toBe(blocked);
});

test("Build, Work and Explore stay in the current truck and keep an inspection and unsaved parts",async({page})=>{
  test.setTimeout(100000);
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype,"getContext",{value:function(this:HTMLCanvasElement,type:string,...args:unknown[]){
      return type.startsWith("webgl")?null:Reflect.apply(get,this,[type,...args]);
    }});
  });
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  await page.goto("/?assembly=rearFull&component=rightInner");
  await button("Request inspection").click();
  const ui=page.getByRole("region",{name:"Build studio"});
  await expect(ui).toBeVisible({timeout:30000});
  await expect(ui.getByText(/Inspect · .*RH inner bearing/)).toBeVisible();
  await ui.getByLabel("Symptom").fill("Rough on turns");
  const small=(page.viewportSize()?.width??1000)<=850;
  if(small)await button("Parts").click();
  await button("Add Deluxe front bumper").click();
  await button("Add RSPEC snorkel").click();
  await button("Add Roof rack").click();
  await expect(ui.getByRole("img",{name:"Illustrative catalog combination"})).toBeVisible();
  await button("Work").click();
  await expect(button("Work")).toHaveAttribute("aria-pressed","true");
  await expect(ui).toBeHidden();
  await button("Explore").click();
  await expect(page).toHaveURL(/assembly=rearFull.*component=rightInner/);
  await button("Build").click();
  await button("Cost").click();
  await expect(ui.getByLabel("Symptom")).toHaveValue("Rough on turns");
  await button("Review request").click();
  const summary=ui.locator("pre").first();
  for(const word of ["3411050","SS82R","Roof rack","RH inner bearing","Rough on turns","Installed estimate · Pending"])
    await expect(summary).toContainText(word);
  await button("My truck").click();
  await ui.getByLabel("Airbags").selectOption("yes");
  await button("Body").click();
  await expect(ui.getByLabel("Front bumper",{exact:true})).toHaveValue("0");
  await expect(ui.getByLabel("Roof rack",{exact:true})).toHaveValue("2");
  await button("Explore").click();
  await expect(page).toHaveURL(/assembly=rearFull.*component=rightInner/);
});

test("old diagnosis links open Work and keep the observation through a mode switch", async ({page}) => {
  test.setTimeout(95000);
  const button = (name: string) => page.getByRole("button", {name, exact: true});
  await page.goto("/#diagnosis");
  await expect(button("Work")).toHaveAttribute("aria-pressed", "true", {timeout: 30000});
  await expect(page.getByRole("navigation", {name: "Main navigation"})
    .getByRole("link", {name: "Diagnose"})).toHaveCount(0);
  await expect(button("Try estimate example")).toBeHidden();
  const symptom = page.getByLabel("Observed symptom");
  await symptom.selectOption("Noise or vibration");
  await expect(button("Record symptom · 1HD-T")).toBeVisible();
  await symptom.selectOption("Hard to start");
  await button("Troubleshoot a symptom").click();
  await expect(symptom).toBeHidden();
  await button("Explore").click();
  await expect(button("Troubleshoot a symptom")).toBeHidden();
  await button("Build").click();
  await button("Work").click();
  await button("Troubleshoot a symptom").click();
  await expect(symptom).toHaveValue("Hard to start");
});

test("Garage links directly to Build and Work", async ({page}) => {
  test.setTimeout(95000);
  const nav = page.getByRole("navigation", {name: "Main navigation"});
  for (const name of ["Build", "Work"]) {
    await page.goto("/garage");
    await nav.getByRole("link", {name, exact: true}).click();
    await expect(page.getByRole("button", {name, exact: true}))
      .toHaveAttribute("aria-pressed", "true", {timeout: 30000});
    if (name === "Build") {
      await expect(page.getByRole("region", {name: "Build studio"})).toBeVisible({timeout: 30000});
    } else {
      await expect(page.getByRole("button", {name: "Troubleshoot a symptom"})).toBeVisible();
    }
    await page.getByRole("button", {name: "Explore", exact: true}).click();
    await expect(page).not.toHaveURL(/[?&](work|build)=1/);
  }
});

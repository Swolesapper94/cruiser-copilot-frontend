import { commands, transact, type Storage } from "../../src/visits/store";
import { test, expect } from "@playwright/test";
import { products, emptyTruck, totals, reference, observed } from "../../src/components/explorer/shopQuote";
import { empty, addRepair, modify, review, importRequest, saveVisual, restoreVisual, vehicleChange,
  removeRepair, textRequest } from "../../src/components/explorer/shopDraft";
import { requestOptions } from "../../src/components/explorer/serviceRequest";
import { quickResults } from "../../src/components/explorer/buildChoices";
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
  await button("Add inspection to project").click();
  await page.getByLabel("Your observation").fill("Rough on turns");
  await button("Add inspection to My Project").click();
  await button("Customize in Build").click();
  const ui=page.getByRole("region",{name:"Build studio"});
  await expect(ui).toBeVisible({timeout:30000});
  await button("Estimate").click();
  await expect(ui.getByText(/Inspect · .*RH inner bearing/)).toBeVisible();
  await expect(ui.getByLabel("Symptom")).toHaveValue("Rough on turns");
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
  await button("Estimate").click();
  await expect(ui.getByLabel("Symptom")).toHaveValue("Rough on turns");
  await button("Review shop request").click();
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

test("rear bearing aliases keep both axle options and side",()=>{
  for(const term of ["rear wheel bearing","rear hub bearing","LH rear bearing","bearings rear right"]){
    const options=quickResults(term).parts;
    expect(options.map(r=>r[1])).toEqual(["rearFull","rearSemi"]);
    expect(options.every(r=>r[2]===(term.includes("right")?"right":"left"))).toBe(true);
  }
});
test("the public request groups repeated targets and carries no private values",()=>{
  const options=requestOptions("filter,filter,inspect,replace,injectors.holder@1,injectors.holder@5,private-data");
  expect(options.map(item=>item.target)).toEqual(["filter.can","pump.body","injectors.holder"]);
  expect(options[2].symptom).toContain("C1, C5");
  expect(JSON.stringify(options)).not.toContain("private-data");
  expect(review({...empty,repairs:options},observed).request?.lines).toHaveLength(3);
});

test("body comparison does not own the unsaved visual build",async({page})=>{
  test.setTimeout(120000);
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  await page.goto("/?build=1");
  if((page.viewportSize()?.width??1000)<=850)await button("Parts").click();
  await button("Add Deluxe front bumper").click();
  for(const body of ["uk92","jp91spare"]){
    await button("Explore").click();
    await page.getByRole("combobox",{name:"Body reference"}).selectOption(body);
    await button("Build").click();
    await button("Estimate").click();
    await expect(page.getByRole("button",{name:/Remove ARB · Deluxe front bumper/})).toBeVisible();
  }
});

test("unsupported inspection and proposed service share one opt-in request",async({page})=>{
  test.setTimeout(100000);
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  await page.goto("/?assembly=rearFull&component=leftInner");
  await button("Work").click();
  await expect(page.getByRole("link",{name:/Repair guide preview/})).toHaveCount(0);
  await expect(button("Review service work")).toHaveCount(0);
  await button("Request inspection · LH inner bearing").click();
  await page.getByLabel("Your observation").fill("Noise on turns");
  await button("Add inspection to My Project").click();
  await button("Close visit").click();
  await expect(button("Work")).toHaveAttribute("aria-pressed","true");
  await expect(button("Review My Project · 1")).toBeVisible();
  await button("Find Fuel filter").click();
  await button("Preview work · Fuel filter service").click();
  const pending=page.getByRole("region",{name:"Work preview"});
  await expect(pending).toContainText("Awaiting quote");
  await expect(pending).not.toContainText("On hold");
  await button("Add to plan").click();
  await button("Review My Project · 2").click();
  await button("Review sharing options").click();
  const summary=page.getByRole("dialog",{name:"Visit preview"}).locator("pre").first();
  await expect(summary).toContainText("Noise on turns");
  await expect(summary).toContainText("Proposed work: Fuel filter service");
  await expect(summary).not.toContainText("Shop only");
  await button("Close visit").click();
  // Preserve the older, manually curated export from Build as well.
  await button("Build").click();
  await button("Estimate").click();
  const ui=page.getByRole("region",{name:"Build studio"});
  await expect(ui.getByText(/From Work · 1 not included/)).toBeVisible();
  await ui.getByRole("button",{name:/Add to shop request · Filter canister/}).click();
  await expect(ui.getByText(/From Work · 0 not included/)).toBeVisible();
  await button("Review shop request").click();
  const preview=ui.locator("pre").first();
  await expect(preview).toContainText("Noise on turns");
  await expect(preview).toContainText("Proposed work: Fuel filter service");
  await expect(preview).not.toContainText("Shop only");
  expect((await preview.innerText()).match(/LH inner bearing/g)).toHaveLength(1);
});

test("a symptom stays with the original area through a map detour",async({page})=>{
  test.setTimeout(120000);
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  await page.goto("/?work=1");
  await button("Find Fuel filter").click();
  await button("Troubleshoot a symptom").click();
  await page.getByLabel("Observed symptom").selectOption("Noise or vibration");
  await page.getByLabel("Observations",{exact:true}).fill("Noise at filter");
  await button("Explore").click();
  await button("Find Radiator").click();
  await button("Work").click();
  const pin=page.getByRole("group",{name:"Case location"});
  await expect(pin).toContainText("Related location · Fuel filter",{timeout:15000});
  await pin.getByRole("button",{name:/Use Radiator/}).click();
  await expect(pin).toContainText("Related location · Radiator");
  await button("Use whole truck").click();
  await expect(pin).toContainText("Related location · Whole truck");
});

test("supplier to custom changes can be undone before review",async({page})=>{
  test.setTimeout(120000);
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  await page.goto("/?build=1");
  const ui=page.getByRole("region",{name:"Build studio"});
  if((page.viewportSize()?.width??1000)<=850)
    await expect(button("Parts")).toHaveAttribute("aria-pressed","true",{timeout:30000});
  await button("Add Deluxe front bumper").click();
  await button("Estimate").click();
  await ui.getByLabel("Hours · 1",{exact:true}).fill("3");
  await button("Body").click();
  const front=ui.getByLabel("Front bumper",{exact:true});
  const option=await front.inputValue();
  await front.selectOption(option==="1"?"2":"1");
  await expect(ui.getByText("Custom concept",{exact:true})).toBeVisible();
  await ui.getByRole("button",{name:"Undo",exact:true}).click();
  await expect(front).toHaveValue(option);
  await button("Estimate").click();
  await expect(ui.getByLabel("Hours · 1",{exact:true})).toHaveValue("3");
  await expect(ui.getByText(/Supplier part · ARB · Deluxe/)).toBeVisible();
  await expect(button("Review shop request")).toHaveCount(1);
});
test("open both assembly views and return from a full truck comparison",async({page})=>{
  test.setTimeout(120000);
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  await page.goto("/");
  await button("Find Fuel filter").click();
  const separation=page.getByLabel("Assembly separation",{exact:true});
  await button("Assembled 0%").click();
  await expect(separation).toHaveValue("0");
  await button("Back to engine bay").click();
  await button("Exploded 100%").click();
  await expect(separation).toHaveValue("100");
  await button("Build").click();
  const studio=page.getByRole("region",{name:"Build studio"});
  await button("Compare on truck").click();
  await expect(studio.getByText("Stock",{exact:true})).toBeVisible();
  await studio.getByRole("button",{name:"Back to Fuel filter",exact:true}).click();
  await expect(button("Compare on truck")).toHaveAttribute("aria-pressed","false");
  await expect(studio.getByRole("button",{name:/Estimate · 0/})).toBeVisible();
  await button("Explore").click();
  await expect(separation).toHaveValue("100");
  await expect(page).toHaveURL(/assembly=filter/);
});

async function simulateDesk(page:import("@playwright/test").Page){
  const db=new Map<string,NonNullable<Awaited<ReturnType<Storage["read"]>>>>();
  let version=0;
  const storage:Storage={
    async read(key){return structuredClone(db.get(key))},
    async write(key,value,etag){expect(db.get(key)?.etag).toBe(etag);db.set(key,structuredClone({data:value,etag:String(++version)}))},
  };
  await page.route("**/visits/sync",async route=>{
    const json=await transact(commands.parse(route.request().postDataJSON()),storage);
    await route.fulfill({json});
  });
}

test("the shop can start a visit without owner intake and see the customer's selected subtotal",async({page})=>{
  test.setTimeout(240000);
  await simulateDesk(page);
  await page.goto("/workshop");
  const click=(name:string|RegExp)=>page.getByRole("button",{name,exact:typeof name==="string"}).click();
  // Wait for the matching mutation, not a periodic desk refresh. Publication
  // and confirmation both rebuild the 3D viewer on software-rendered runners.
  async function submit(op:string,name:string){
    const response=page.waitForResponse(r=>r.url().endsWith("/visits/sync")&&r.request().postDataJSON().op===op,{timeout:30000});
    await click(name);
    expect((await response).ok()).toBe(true);
  }
  await click("Sample visit");
  await click("Create estimate draft");
  await click(/Upgrade · .*bumper/i);
  await page.locator('[data-open="true"]').getByLabel("Selling price each").fill("1499.95");
  await click("Done editing");
  await expect(page.getByText("$2,257.41",{exact:true}).first()).toBeVisible({timeout:20000});
  await page.getByRole("checkbox",{name:/I reviewed fitment/}).check();
  await submit("publish","Publish estimate");
  await expect(page.getByText("Published revision 1",{exact:true})).toBeVisible({timeout:30000});
  const shopProject=page.url();
  const link=page.getByRole("link",{name:/View customer estimate/});
  await expect(link).toBeVisible({timeout:20000});
  await page.goto((await link.getAttribute("href"))!);
  await click("Select requested only");
  await click("Review my choices");
  await page.getByRole("checkbox",{name:/Confirm 2 selected/}).check();
  await submit("decide","Confirm in demo · $258.71");
  await expect(page.getByText(/Decision recorded/)).toBeVisible({timeout:30000});
  await expect(page.getByText("Deferred",{exact:true}).first()).toBeVisible({timeout:20000});
  await page.goto(shopProject);
  await submit("start","Start selected work · Demo");
  for(const name of [/Inspect · Left rear/,/Replace · Fuel filter/]){
    const row=page.getByRole("row",{name});
    await row.getByRole("button",{name:"Mark complete"}).click({timeout:25000});
    await expect(row).toContainText("Completed",{timeout:20000});
  }
  await page.getByLabel("Visit summary for customer").fill("Ready for pickup");
  await submit("close","Close demo visit");
  await expect(page.getByText("Ready for pickup",{exact:true})).toBeVisible({timeout:25000});
  // Playwright dismisses unexpected dialogs, so a spurious unsaved warning
  // would leave the editor open and the History assertion below would fail.
  await click("History");
  await expect(page.getByRole("row",{name:/Alex Rivera.*Closed/})).toContainText("2 completed · 1 deferred",{timeout:15000});
  await expect(page).toHaveURL(/workshop#history$/);
});

test("owner quick additions synchronize with Work and Build in both directions",async({page})=>{
  test.setTimeout(120000);
  await page.goto("/?visit=project");
  const click=(name:string)=>page.getByRole("button",{name,exact:true}).click();
  await expect(page.getByRole("region",{name:"Quick additions from Work and Build"})).toBeVisible({timeout:55000});
  await click("Left rear bearing inspection");
  await page.getByLabel("Your observation").fill("Grinding on turns");
  await click("Add inspection to My Project");
  await click("Add fuel filter service");
  await click("Add ARB Deluxe bumper");
  const dialog=page.getByRole("dialog",{name:"Visit preview"});
  await expect(dialog.getByText("3 items",{exact:true})).toBeVisible();
  await click("Close visit");
  await click("Work");
  await expect(page.getByRole("button",{name:"Locate Fuel filter service"})).toBeVisible();
  await click("Review My Project · 3");
  await dialog.getByRole("button",{name:"Remove Fuel filter",exact:true}).click();
  await expect(dialog.getByText("2 items",{exact:true})).toBeVisible();
  await click("Close visit");
  await expect(page.getByRole("button",{name:"Locate Fuel filter service"})).toHaveCount(0);
  await click("Build");
  await click("Estimate");
  const studio=page.getByRole("region",{name:"Build studio"});
  await expect(studio.getByLabel("Symptom",{exact:true})).toHaveValue("Grinding on turns");
  await expect(studio.getByRole("button",{name:/Remove ARB · Deluxe front bumper/})).toBeVisible();
});

test("the interactive review saves a rating and note without including private visit links",async({page})=>{
  await page.goto("/visit-guide");
  await expect(page.getByText("Saved in this browser")).toBeVisible();
  const first=page.getByRole("article").first();
  await expect(first.getByRole("link")).toHaveAttribute("href","/?ask=locate");
  await first.getByRole("combobox").selectOption("Fail");
  await first.getByRole("textbox").fill("Verify the thermostat");
  await page.reload();
  await expect(first.getByRole("textbox")).toHaveValue("Verify the thermostat");
  await expect(first.getByRole("combobox")).toHaveValue("Fail");
  await expect(page.getByText(/0 passed · 1 failed/)).toBeVisible();
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Save notes"}).click();
  const {readFile}=await import("node:fs/promises");
  const report=await readFile(await (await download).path(),"utf-8");
  expect(report).toContain("[Fail]\nVerify the thermostat");
  expect(report).not.toContain("/customer/estimate#");
  await first.getByRole("combobox").selectOption("Not run");
  await expect(page.getByText(/0 of \d+ reviewed/)).toBeVisible();
});

test("the visit checklist starts at 18 and preserves earlier retest notes",async({page})=>{
  await page.goto("/visit-guide?retest=1");
  await expect(page.getByRole("article")).toHaveCount(21);
  await expect(page.getByText("Saved in this browser")).toBeVisible();
  const first=page.getByRole("article").first().getByRole("textbox");
  await first.fill("keep earlier review");
  await page.getByRole("link",{name:"Start at #18"}).click();
  await expect(page.getByRole("article")).toHaveCount(12);
  await expect(page.getByText("Saved in this browser")).toBeVisible();
  await expect(page.getByRole("link",{name:/See what the customer sees/})).toHaveAttribute("href","#test-send");
  await expect(page.locator("#test-advisor [data-role]")).toHaveText(["Customer","Shop","Customer"]);
  await page.getByRole("article").first().getByRole("combobox").selectOption("Pass");
  await page.getByRole("link",{name:"All 21 retests"}).click();
  await expect(page.getByRole("article")).toHaveCount(21);
  await expect(first).toHaveValue("keep earlier review");
  await expect(page.getByRole("combobox",{name:/Take a list/})).toHaveValue("Pass");
});

test("a Jess part highlight can be dismissed and shown again",async({page},info)=>{
  test.setTimeout(120000);
  await page.goto("/?ask=locate");
  const dialog=page.getByRole("dialog",{name:"Ask Jess"});
  await expect(dialog.getByRole("textbox")).toHaveValue("Where is the thermostat?",{timeout:65000});
  await dialog.getByRole("button",{name:"Send question"}).click();
  const show=dialog.getByRole("button",{name:"Show in 3D"});
  const clear=page.getByRole("button",{name:"Clear highlight"});
  await show.click({timeout:30000});
  await clear.click();
  await expect(clear).toHaveCount(0);
  if (info.project.name==="mobile") return; // Keyboard shortcut on desktop.
  await page.getByRole("button",{name:"Ask Jess",exact:true}).click();
  await show.click();
  await expect(clear).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(clear).toHaveCount(0);
});

test("a guided question waits for the requested vehicle configuration",async({page})=>{
  test.setTimeout(95000);
  await page.goto("/?configuration=hdj80-1hdt-manual&ask=conflict");
  const dialog=page.getByRole("dialog",{name:"Ask Jess"});
  await expect(dialog.getByRole("textbox")).toHaveValue("Show me the automatic transmission.",{timeout:65000});
  await expect(dialog).toContainText("HDJ80");
  await dialog.getByRole("button",{name:"Send question"}).click();
  await expect(dialog).toContainText("excluded by the selected configuration");
});

test("an owner request reaches Inbox before chat and the shop sees only the reviewed message",async({page})=>{
  test.setTimeout(200000);
  await simulateDesk(page);
  const click=(name:string|RegExp)=>page.getByRole("button",{name,exact:typeof name==="string"}).click();
  await page.goto("/?visit=project");
  await click("Load sample list");
  await click("Request a quote");
  await click("Send to Goode’s Offroad");
  const receipt=page.getByRole("heading",{name:/Request #[A-F0-9]{6} received/});
  await expect(receipt).toBeVisible({timeout:25000});
  const id=(await receipt.innerText()).split(" ")[1];
  const guide=await page.context().newPage();
  await guide.goto("/visit-guide?retest=visit");
  await expect(guide.getByRole("article")).toHaveCount(12);
  await expect(guide.getByText(id,{exact:true})).toBeVisible();
  const shopUrl=await page.getByRole("link",{name:/Open request as shop/}).getAttribute("href");
  const customerUrl=await page.getByRole("link",{name:/Track my visit/}).getAttribute("href");
  await expect(guide.getByRole("link",{name:/Override an estimate/})).toHaveAttribute("href",shopUrl!);
  await expect(guide.getByRole("link",{name:/See what the customer/})).toHaveAttribute("href",new URL(customerUrl!).pathname+new URL(customerUrl!).hash);
  await guide.close();
  const inbox=await page.getByRole("link",{name:/Open shop Inbox/}).getAttribute("href");
  expect(inbox).toBe("/workshop#inbox");
  await page.goto(inbox!);
  const row=page.getByRole("row").filter({hasText:id});
  await expect(row).toHaveCount(1,{timeout:20000});
  await expect(row).toContainText("Request received");
  await row.getByRole("button",{name:/Alex Rivera/}).click();
  await click(/Upgrade · .*bumper/i);
  await page.locator('[data-open="true"]').getByLabel("Selling price each").fill("1499.95");
  await click("Done editing");
  await page.getByRole("checkbox",{name:/I reviewed fitment/}).check();
  await click("Publish estimate");
  const customer=await page.getByRole("link",{name:/View customer estimate/}).getAttribute("href",{timeout:30000});
  await page.goto(customer!);
  await click("Ask Jess");
  const dialog=page.getByRole("dialog",{name:"Ask Jess"});
  const question="Will the inspection fee count toward a repair?";
  await dialog.getByRole("textbox").fill(question);
  await click("Send question");
  await expect(dialog).toContainText("Only the shop can confirm",{timeout:30000});
  await expect(dialog).not.toContainText(/GPT-6|Luna|Terra|instructions/i);
  await click(/Review question for the shop/);
  const field=page.getByLabel(/Question for the shop/);
  await expect(field).toHaveValue(question);
  await expect(page.getByText("0 messages",{exact:true})).toBeVisible();
  const reviewed="Can you apply my fee to the bearing repair?";
  await field.fill(reviewed);
  await click("Send question to shop");
  await expect(page.getByText(/Question sent to Goode/)).toBeVisible({timeout:20000});
  await page.goto(inbox!);
  await expect(row).toContainText("Reply needed",{timeout:20000});
  await expect(row).not.toContainText(question);
  await row.getByRole("button",{name:/Alex Rivera/}).click();
  await page.getByLabel("Reply to customer").fill("We will confirm the fee.");
  await click("Send reply");
  await expect(page.getByText("Reply sent to the customer.")).toBeVisible({timeout:20000});
  await page.goto(customer!);
  await expect(page.getByText("We will confirm the fee.",{exact:true})).toBeVisible({timeout:30000});
  await expect(page.getByText(reviewed,{exact:true})).toBeVisible();
  await expect(page.getByText(question,{exact:true})).toHaveCount(0);
});

test("counter sheet shows the proposed vehicle and a picture for each request",async({page:guide},info)=>{
  test.skip(info.project.name!=="chromium","Desktop print workflow");
  test.setTimeout(160000);
  await guide.goto("/visit-guide?retest=visit");
  await expect(guide.getByRole("article")).toHaveCount(12);
  const owner=guide.context().waitForEvent("page");
  await guide.getByRole("link",{name:/Take a list to the counter/}).click();
  const page=await owner;
  const actions=page.getByRole("region",{name:"Project actions"});
  await expect(actions).toBeInViewport({timeout:55000});
  await actions.getByRole("button",{name:"Load sample list"}).click();
  await expect(actions.getByRole("button",{name:"Request a quote"})).toBeEnabled();
  const opened=page.context().waitForEvent("page",{timeout:45000});
  await page.getByRole("button",{name:"Print / Save PDF"}).click();
  const sheet=await opened;
  await expect(sheet.getByRole("button",{name:"Print / Save PDF"})).toBeEnabled({timeout:60000});
  await expect(sheet.getByRole("img",{name:"Proposed vehicle"})).toBeVisible();
  await expect(sheet.getByRole("img",{name:"Assembly reference"})).toHaveCount(3);
  const images=await sheet.locator("img").evaluateAll(nodes=>nodes.map(node=>{
    const img=node as HTMLImageElement;
    const c=document.createElement("canvas");
    c.width=128;c.height=72;
    const ctx=c.getContext("2d")!;
    ctx.drawImage(img,0,0,c.width,c.height);
    const rgba=ctx.getImageData(0,0,c.width,c.height).data;
    let visible=0;
    for(let i=3;i<rgba.length;i+=4) if(rgba[i]>100)visible++;
    return {modeled:img.src.startsWith("data:image/"),visible};
  }));
  for(const img of images) {
    expect(img.modeled).toBe(true);
    expect(img.visible).toBeGreaterThan(30);
  }
  await sheet.close();
  await guide.bringToFront();
  await guide.getByRole("link",{name:/Request a demo quote/}).click();
  expect(guide.context().pages()).toHaveLength(2);
  await expect(page.getByLabel("Project name")).toHaveValue("Alex Rivera");
});

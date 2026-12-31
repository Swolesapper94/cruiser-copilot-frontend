import {test,expect,type Page} from "@playwright/test";
import {catalogueReference} from "../../src/components/explorer/catalogue";
import {blank,choose,decode,quickResults,slots,buildSites} from "../../src/components/explorer/buildChoices";
import {accessories,wheelKit} from "../../src/components/explorer/buildGeometry";
import {bodies,defaultBody} from "../../src/components/explorer/dimensions";
import {available} from "../../src/components/explorer/fuelBook";

test("specific catalogue routes and equipment conflicts",()=>{
  expect(catalogueReference("axles","prop").label).toBe("37-01");
  expect(catalogueReference("rearDiff","axle").label).toBe("41-02");
  expect(catalogueReference("frontAxle","ring").label).toBe("43-01");
  expect(catalogueReference("rearDiff","pinion").label).toBe("41-01");
  expect(catalogueReference("knuckle","top").label).toBe("48-02");
  expect(available({rearend:"0"},"rearSemi")).toBe(false);
  expect(available({rearbrake:"0"},"rearSemi")).toBe(false);
  expect(available({transmission:"0"},"atCooler")).toBe(false);
  expect(quickResults("prop shaft").parts.map(r=>r[1])).toEqual(["frontProp","rearProp"]);
  expect(quickResults("CV joint").parts[0][2]).toBe("birfield");
  expect(quickResults("rock sliders").builds).toContain("side");
});
test("every option builds finite geometry, enforces dependencies and round-trips",()=>{
  const body=bodies[defaultBody];
  for(const key of slots)for(const i of buildSites[key].options.keys()){
    const draft=choose(blank,key,i);
    expect(decode(JSON.stringify(draft))).toEqual(draft);
    const kit=accessories(draft.choices,body),wheels=wheelKit(draft.choices,body);
    if(i && !["lift","offset","side"].includes(key))expect(kit.length+wheels.length,key).toBeGreaterThan(0);
    for(const p of [...kit,...wheels]){
      const box=p.mesh.geometry.boundingBox!;
      expect([...box.min.toArray(),...box.max.toArray(),...p.travel.toArray()].every(Number.isFinite)).toBeTruthy();
      p.mesh.geometry.dispose();p.mesh.material.dispose();
    }
  }
  expect(decode('{"choices":{"front":999}}')).toBeNull();
  expect(choose(choose(blank,"winch",1),"front",0).choices.winch).toBe(0);
  expect(choose(choose(blank,"tent",1),"roof",0).choices.tent).toBe(0);
  expect(choose({choices:blank.choices,prices:{front:"500"}},"front",1).prices.front).toBeUndefined();
});

const button=(p:Page,name:string)=>p.getByRole("button",{name,exact:true});
test("build, compare, save locally and return to an inspection node",async({page})=>{
  test.setTimeout(180_000);
  const errors:string[]=[];
  page.on("pageerror",err=>errors.push(err.message));
  await page.goto("/");
  const enter=button(page,"Build");
  await enter.click();
  const dlg=page.getByRole("region",{name:"Build studio"});
  await expect(dlg).toBeVisible({timeout:45000});
  await expect(page.getByRole("region",{name:"Live vehicle map"}).locator("canvas")).toBeVisible();
  await button(page,"Body").click();
  await dlg.getByLabel("Front bumper",{exact:true}).selectOption("2");
  await dlg.getByLabel("Rear bumper",{exact:true}).selectOption("3");
  await dlg.getByLabel("Sill protection",{exact:true}).selectOption("1");
  await dlg.getByLabel("Roof rack",{exact:true}).selectOption("3");
  await button(page,"Stance").click();
  await dlg.getByLabel("Suspension lift").selectOption("2");
  await dlg.getByLabel("Tyre diameter").selectOption("2");
  await dlg.getByLabel("Wheel design").selectOption("3");
  await dlg.getByLabel("Front RH travel").press("ArrowRight");
  await button(page,"Equipment").click();
  await dlg.getByLabel("Snorkel",{exact:true}).selectOption("1");
  await button(page,"Rear").click();
  await button(page,"Stock vs build").click();
  await expect(dlg.getByText("Stock",{exact:true})).toBeVisible();
  await dlg.getByLabel("Explode build").press("End");
  await expect(dlg.getByText("100%")).toBeVisible();
  await button(page,"Estimate").click();
  await dlg.getByLabel("Parts $ · 1",{exact:true}).fill("450.25");
  await expect(dlg.getByText(/Entered subtotal/)).toContainText("$450.25");
  await button(page,"Save visual build").click();
  await button(page,"Close build").click();
  await enter.click();
  await expect(dlg.getByLabel("Front bumper",{exact:true})).toHaveValue("2",{timeout:30000});
  await dlg.getByRole("button",{name:"Front fascia · Bumper",exact:true}).click();
  await expect(page).toHaveURL(/assembly=grille.*component=bumper/);
  expect(errors).toEqual([]);
});

test("deep wheel-end selections retain side, focus, and carrier navigation",async({page})=>{
  test.setTimeout(100_000);
  await page.goto("/?assembly=axles&component=diff");
  const map=page.getByRole("region",{name:"Live vehicle map"});
  const links=map.getByRole("group",{name:"Direct inspections"});
  await links.getByRole("button",{name:/Full-floating rear wheel end/}).click();
  const focus=map.getByLabel("Inspect together");
  await expect(focus).toHaveValue("left");
  await focus.selectOption("rightBearing");
  await expect(page).toHaveURL(/focus=rightBearing/);
  await page.reload();
  await expect(focus).toHaveValue("rightBearing",{timeout:30000});
  await map.getByText(/Parts catalogue · 41-02/).first().click();
  await expect(map.getByRole("link",{name:/ToyoDIY group 41-02/}).first()).toBeVisible();
});

test("aliases, back navigation and axle variants remain usable without WebGL",async({page})=>{
  test.setTimeout(90_000);
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype,"getContext",{
      value:function(kind:string,...args:unknown[]){
        return kind==="webgl2"?null:Reflect.apply(original,this,[kind,...args]);
      },
    });
  });
  await page.goto("/?assembly=chassis");
  const map=page.getByRole("region",{name:"Live vehicle map"});
  await expect(map.getByText(/3D needs WebGL/).first()).toBeVisible({timeout:30000});
  await map.getByRole("group",{name:"Direct inspections"}).getByRole("button",{name:"Front differential"}).click();
  await expect(page).toHaveURL(/assembly=frontAxle.*focus=differential/);
  await map.getByRole("button",{name:/Back to Frame/}).click();
  await expect(page).toHaveURL(/assembly=chassis/);
  await map.getByRole("group",{name:"Direct inspections"}).getByRole("button",{name:/Full-floating/}).click();
  await button(page,"Semi float").click();
  await expect(page).toHaveURL(/assembly=rearSemi/);
  await button(page,"Full float").click();
  await expect(page).toHaveURL(/assembly=rearFull/);
  await page.goto("/");
  const search=map.getByLabel("Search assemblies");
  await search.fill("roof rack");
  await button(page,"Preview roof rack").click();
  const dlg=page.getByRole("region",{name:"Build studio"});
  await expect(dlg.getByText(/3D requires WebGL/)).toBeVisible({timeout:20000});
  await dlg.getByLabel("Roof rack",{exact:true}).selectOption("3");
  await dlg.getByLabel("Front bumper",{exact:true}).selectOption("1");
  await expect(dlg.getByLabel("Roof rack",{exact:true})).toHaveValue("3");
  page.once("dialog",dialog=>dialog.accept());
  await button(page,"Reset").click();
  await expect(dlg.getByLabel("Roof rack",{exact:true})).toHaveValue("0");
  await page.keyboard.press("Escape");
  await search.fill("CV joint");
  await button(page,"Birfield joint").click();
  await expect(page).toHaveURL(/assembly=knuckle.*focus=birfield/);
  expect(errors).toEqual([]);
});

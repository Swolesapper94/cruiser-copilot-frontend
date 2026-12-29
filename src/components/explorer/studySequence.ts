import { systems } from "./graph";
import type { Part } from "./parts";
import { available, checks, restriction, type Profile } from "./fuelBook";
import fuel from "./fuel.json";
import { subassemblies } from "./subassemblies";

// A viewing order, never a repair procedure. Keep the casing or primary
// support on screen while the working pieces are moved away from it.
const stack: Partial<Record<Part,string>> = {
  frontAxle:"left right innerSeals beam actuator flangeNut flange deflector seal slinger fork sleeve dog adjustLock caps adjusters bearings ringBolts ring case pinShaft spiderCross pinWashers extra spiders leftGear rightGear sides sideWashers nose spacer tail depthWasher pinion carrier",
  hub:"cap dial snap cone flange clutch lock tab adjust washer outer barrel seal inner inCup outCup studs disc",
  knuckle:"shield spindle bush bell clips cage balls race retainer felt wiper cap arm topShim lowShim top bottom body ball",
  rearDiff:"fork sleeve nut flange seal axle caps adjust plates cups cones bolts ring case shaft cross extra spiders washers left right lsdSpider clutches springs shims front spacer pinion rear depth housing",
  frontRide:"links mounts bar pins lateralAxle lateralFrame lateral top foot rod shock coil seat stop axleEyes frameEye arm tower",
  rearRide:"links mounts bar pins lateralEyes lateral top foot rod shock coil pad seat stop upperEyes lowerEyes upper lower tower",
  frontBrake:"pipe bleed wire pins spring shim wear inner outer in1 in2 out1 out2 boots seal body hat disc",
  damper:"bush foot reservoir guide seal nut valves piston shaft base barrel",
};
export type Slice = {scope:string; example:Profile; at:number; active:string|null; separated:ReadonlySet<string>};
export function studyOrder(assembly:Part,profile:Profile,subset?:string[]){
  const groups = subassemblies[assembly] ?? [];
  const all = systems[assembly].parts;
  const keys = new Set([...(stack[assembly]?.split(" ") ?? []),...groups.flatMap(g=>g.parts),...all.map(t=>t.id)]);
  const byId = new Map(all.map(p=>[p.id,p]));
  return [...keys].flatMap(id=>{
    const p=byId.get(id);
    return p && (!subset || subset.includes(id)) && available(profile,assembly+"."+id)?[p]:[];
  });
}
export function studySlice(scope:string,ids:string[],index:number,example:Profile):Slice {
  const at=Math.max(0,Math.min(ids.length,Math.round(index)));
  return {scope,example,at,active:ids[at-1]??null,separated:new Set(ids.slice(0,at))};
}
export function linkedChecks(assembly:Part,part:string,profile:Profile) {
  const key=assembly+"."+part;
  const ids=new Set(fuel.modes.filter(m=>m.parts.includes(key)).flatMap(m=>m.direct));
  return [...ids].flatMap(id=>{
    const c=checks[id];
    if(!c)return [];
    const gate=restriction(profile,c.requires);
    return gate.conflict ? [] : [{...c,id,gate}];
  });
}

// Original descriptions keyed to the printed pages, separate from the
// general assembly citations. PDF page numbers include the RM184E front matter.
const pages: Partial<Record<Part,[string,number,string][]>> = {
  frontAxle:[
    ["flangeNut flange seal slinger",45,"Flange and pinion seal"],
    ["deflector",49,"Companion flange deflector"],
    ["pinion depthWasher tail spacer nose",47,"Pinion and bearing stack"],
    ["ring adjusters bearings adjustLock caps",42,"Runout, backlash and pinion drag"],
    ["sides leftGear rightGear sideWashers pinWashers pinShaft spiders",62,"Two-pinion case and thrust faces"],
    ["extra spiderCross",64,"Four-pinion differential case"],
    ["fork sleeve dog",59,"Shift fork and sleeve"],
    ["actuator",60,"Actuator and position switch"],
    ["innerSeals",29,"Shaft oil seal"],
  ],
  hub:[
    ["adjust outer washer",20,"Hub bearing preload"],
    ["tab lock",21,"Lock washer and locknut"],
    ["seal inner inCup outCup",18,"Bearing and race inspection"],
    ["disc barrel",17,"Hub and disc"],
    ["dial clutch",6,"Free-wheeling hub"],
  ],
  knuckle:[
    ["spindle bush shield",26,"Spindle inspection"],
    ["bell race cage balls clips",27,"Shaft and constant-velocity joint"],
    ["top bottom topShim lowShim cap arm",30,"Steering knuckle bearing preload"],
    ["retainer felt wiper",31,"Swivel seal retainer"],
  ],
};
export function locator(a:Part,id:string,p:Profile) {
  if(a==="frontAxle" && p.carrier!=="0" && ["sides","leftGear","rightGear","sideWashers","pinWashers","pinShaft","spiders"].includes(id))
    return p.carrier==="1" ? "SA-64 · Four-pinion case" : "SA-62 / 64 · Identify carrier";
  const ref=pages[a]?.find(([keys])=>keys.split(" ").includes(id));
  return ref?"SA-"+ref[1]+" · "+ref[2]:"";
}
export const axleChain:[Part,string,string][]=[
  ["frontProp","fixedFlange","Prop shaft"],["frontAxle","pinion","Pinion"],
  ["frontAxle","ring","Ring gear"],["frontAxle","spiders","Pinions"],
  ["frontAxle","left","LH shaft"],["frontAxle","right","RH shaft"],
  ["knuckle","race","Birfield"],["hub","barrel","Hub"],["frontBrake","disc","Disc"],
  ["frontRide","coil","Spring"],["damper","piston","Damper"],["steerBox","pitman","Steering"],
];

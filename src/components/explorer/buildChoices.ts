import data from "./vehicle.json";
import type {Part} from "./parts";

export const buildSites=data.buildSites;
export type Slot = keyof typeof buildSites;
export const slots = Object.keys(buildSites) as Slot[];
export type Build = Record<Slot,number>;
export type Prices = Partial<Record<Slot,string>>;
export type Draft = {choices:Build; prices:Prices};
export const stock = Object.fromEntries(slots.map(key=>[key,0])) as Build;
export const blank: Draft = {choices:stock, prices:{}};
export const tabs: Record<string,Slot[]> = {
  Body:["front","rear","side","roof"],
  Stance:["lift","wheels","finish","rim","offset","tyre","width","tread"],
  Equipment:["winch","protection","recovery","snorkel","lights","awning","tent"],
};
export const money = new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});
export const pricePattern = /^\d{0,6}(?:\.\d{0,2})?$/;
// Apply only dependencies of this illustration, never write a vehicle profile.
export function choose(draft:Draft,key:Slot,index:number):Draft {
  if(!Number.isInteger(index)||!buildSites[key].options[index])return draft;
  const b = {...draft.choices,[key]:index};
  if(key==="winch" && index && !b.front)b.front=1;
  if(!b.front)b.winch=0;
  if(key==="tent" && index && b.roof!==2)b.roof=2;
  if(key==="awning" && index && !b.roof)b.roof=1;
  if(b.roof!==2)b.tent=0;
  if(!b.roof)b.awning=0;
  if((key==="finish" || key==="rim") && index && !b.wheels)b.wheels=1;
  if(!b.wheels)b.finish=b.rim=0;
  const prices={...draft.prices};
  for(const k of slots) if(b[k]!==draft.choices[k])delete prices[k];
  return {choices:b,prices};
}
export function decode(raw:string|null):Draft|null{
  try{
    if(!raw)return null;
    const parsed=JSON.parse(raw);
    let out=blank;
    for(const k of slots){
      const n=parsed.choices[k];
      if(!Number.isInteger(n)||!buildSites[k].options[n])return null;
      out=choose(out,k,n);
    }
    const prices:Prices={};
    for(const k of slots){
      if(out.choices[k]!==parsed.choices[k])return null;
      const value=parsed.prices?.[k];
      if(out.choices[k]&&typeof value==="string"&&pricePattern.test(value))prices[k]=value;
    }
    return {...out,prices};
  }catch{return null;}
}

type Inspection = [label:string, assembly:Part, focus:string, aliases:string];
export const inspections:Inspection[]=[
  ["Front differential","frontAxle","differential","front diff front differential front locker crown wheel"],
  ["Rear differential","rearDiff","gears","rear diff rear differential spider gears"],
  ["Birfield joint","knuckle","birfield","cv joint cv axle birfield joint front axle internals"],
  ["Front hub bearings","hub","bearings","front hub wheel bearing"],
  ["Front suspension","frontRide","coil","front suspension front springs front coils"],
  ["Rear suspension","rearRide","links","rear suspension trailing arms rear links"],
  ["Front U-joint","frontProp","slip","prop shaft driveshaft drive shaft front prop shaft front driveshaft front drive shaft u joint universal joint"],
  ["Rear U-joint","rearProp","slip","prop shaft driveshaft drive shaft rear prop shaft rear driveshaft rear drive shaft u joint universal joint"],
  ["Full-floating rear wheel end","rearFull","left","rear axle internals full float rear hub wheel bearing half shaft"],
  ["Semi-floating rear wheel end","rearSemi","left","rear axle internals semi float rear shaft wheel bearing half shaft rear hub"],
];
const buildTerms:Partial<Record<Slot,string>>={
  front:"front bumper bull bar bullbar winch bumper",
  rear:"rear bumper swing out spare carrier",
  side:"running boards side step side steps rock sliders side skirts",
  roof:"roof rack roof rails crossbars platform basket",
  lift:"suspension lift lift kit articulation",
  snorkel:"snorkel raised intake", wheels:"wheel offset alloys wheels rims",
  tyre:"tires tyres tire size",tent:"roof top tent rooftop tent",awning:"awning",
  lights:"driving lights light bar",winch:"winch", protection:"skid plates bash plate",recovery:"recovery points",
};
export const normalized=(s:string)=>s.toLowerCase().replace(/[-_\s]+/g," ").trim();
// Keep compound identifiers searchable while allowing shop terms in any order.
export function partWords(value:string){
  return normalized(value).replace(/\b(left|l h)\b/g,"lh").replace(/\b(right|r h)\b/g,"rh")
    .replace(/\bbearings\b/g,"bearing").replace(/\bhubs\b/g,"hub").split(/\s+/).filter(Boolean);
}
export function matchesPart(label:string, words:string[]){
  const haystack=normalized(label);
  return words.every(word=>haystack.includes(word));
}
export function quickResults(query:string){
  const term=normalized(query),words=partWords(term);
  const right=words.includes("rh");
  const found:Inspection[]=[];
  if(term.length>=2 && words.length){
    for(const [name,id,focus,aliases] of inspections){
      const rear=id==="rearFull"||id==="rearSemi";
      if(!matchesPart(aliases+" "+name+(rear?" lh rh":""),words))continue;
      const side=rear && (right||words.includes("lh"));
      found.push([side?(right?"RH ":"LH ")+name:name,id,rear&&right?"right":focus,aliases]);
    }
  }
  return {
    parts:found,
    builds:term.length<2||!words.length ? [] : slots.filter(k=>matchesPart(buildTerms[k]??"",words)),
  };
}

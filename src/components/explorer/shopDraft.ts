import { z } from "zod";
import { buildSites, slots, choose, blank, decode, money, type Draft, type Slot } from "./buildChoices";
import { destination, systems } from "./graph";
import { minor } from "./sourcing";
import { emptyTruck, findProduct, keyOf, products, proposal, reference, today, totals, validProposal,
  type Inspection, type Line, type Pricing, type Product, type Proposal, type TruckSpec } from "./shopQuote";

export type DraftCosts = {
  parts:Record<string,string>; hours:Record<string,string>;
  rate:string; freight:string; tax:string; fees:string; shared:string;
};
export const emptyCosts:DraftCosts={parts:{},hours:{},rate:"",freight:"",tax:"",fees:"",shared:""};
export type ShopDraft={
  build:Draft; picks:Partial<Record<Slot,string>>; repairs:Inspection[];
  truck:TruckSpec; costs:DraftCosts; zip:string;
};
export const empty:ShopDraft={build:blank,picks:{},repairs:[],truck:emptyTruck,costs:emptyCosts,zip:""};
export const usd=(amount:number|null)=>amount===null?"Pending":money.format(amount/100);
export const decimal=(amount:number|null)=>amount===null?"":(amount/100).toFixed(2);
// A partial subtotal needs at least one actual price. A confirmed zero still counts.
export function knownParts(q?:Pricing){
  if(!q)return null;
  const t=totals(q);
  return t.pendingParts===q.items.length?null:t.parts;
}
export const hoursText=(hours:number|null)=>hours===null?"Hours pending":decimal(hours)+" h";
export const candidate=(s:ShopDraft,k:Slot)=>findProduct(s.picks[k]);
export const supported=(truck:TruckSpec,p:Product)=>!(truck.airbags==="yes"&&p.id==="arb-3411050");
export const resetCharges=(c:DraftCosts)=>({...c,freight:"",tax:"",shared:""});
export const pattern=/^\d{0,6}(?:\.\d{0,2})?$/;

export function modify(d:ShopDraft,k:Slot,n:number,p?:Product):ShopDraft{
  if(p&&(p.slot!==k || p.variant!==n || !supported(d.truck,p)))return d;
  const build=choose(d.build,k,n);
  const picks={...d.picks},parts={...d.costs.parts},hours={...d.costs.hours};
  for(const id of slots){
    if(build.choices[id]!==d.build.choices[id] || (id===k&&p?.id!==picks[k])){
      delete picks[id];delete parts[id];delete hours[id];delete build.prices[id];
    }
  }
  if(p)picks[k]=p.id;
  return {...d,build,picks,costs:{...resetCharges(d.costs),parts,hours}};
}

export function vehicleChange(d:ShopDraft,truck:TruckSpec):ShopDraft{
  const selected=candidate(d,"front");
  const next=selected&&!supported(truck,selected)?modify(d,"front",0):d;
  return {...next,truck,costs:{...emptyCosts,rate:d.costs.rate},build:{...next.build,prices:{}}};
}
export function addRepair(d:ShopDraft,target:string):ShopDraft{
  if(d.repairs.some(i=>i.target===target)||d.repairs.length>=12||!isTarget(target))return d;
  return {...d,repairs:[{target,symptom:"",equipment:""},...d.repairs],costs:resetCharges(d.costs)};
}
export function removeRepair(d:ShopDraft,target:string):ShopDraft{
  const parts={...d.costs.parts},hours={...d.costs.hours};
  delete parts[target];delete hours[target];
  return {...d,repairs:d.repairs.filter(r=>r.target!==target),costs:{...resetCharges(d.costs),parts,hours}};
}
function isTarget(target:string){
  const [group,id]=target.split(".");
  return Object.hasOwn(systems,group)&&systems[group as keyof typeof systems].parts.some(p=>p.id===id);
}
export function linesFor(d:ShopDraft):Line[]{
  const lines:Line[]=slots.filter(k=>d.build.choices[k]).map(k=>({
    kind:"build",slot:k,option:d.build.choices[k],product:d.picks[k]
  }));
  return [...lines,...d.repairs.map(r=>({...r,kind:"inspection" as const}))];
}
function amount(value:string,limit=99999999){
  if(!value)return null;
  if(!pattern.test(value)||value===".")throw Error("Enter a valid decimal amount.");
  const n=minor(value.replace(/^\./,"0.").replace(/\.$/,""),"USD");
  if(n!==null&&n>limit)throw Error("Amount exceeds the field limit.");
  return n;
}
export function calculate(lines:Line[],fields:DraftCosts,asOf:string,shop=false):Pricing{
  const items=lines.map(l=>{
    const id=keyOf(l);
    const entered=amount(fields.parts[id]);
    const fallback=!shop&&l.kind==="build"?reference(findProduct(l.product),asOf):null;
    const parts=entered??fallback;
    return {parts,hours:amount(fields.hours[id],99999),
      source:entered!==null?"entered" as const:parts===null?"pending" as const:"reference" as const};
  });
  return {items,rate:amount(fields.rate),shared:amount(fields.shared,99999)??0,
    freight:amount(fields.freight),fees:amount(fields.fees),tax:amount(fields.tax)};
}
export function review(d:ShopDraft,asOf=today()){
  const lines=linesFor(d);
  try{
    const estimate=calculate(lines,d.costs,asOf);
    if(!lines.length)return {estimate,issue:"Choose a part or request an inspection first."};
    if(totals(estimate).invalid)return {estimate,issue:"Complete labor hours and check the shared time deduction."};
    const parsed=proposal.safeParse({version:1,lines,estimate,asOf,vehicle:d.truck,zip:d.zip});
    if(!parsed.success||!validProposal(parsed.data,buildSites,isTarget)){
      return {estimate,issue:"Check the vehicle year, ZIP and selected equipment."};
    }
    return {estimate,request:parsed.data};
  }catch{return {issue:"Check prices and hours. Use up to two decimal places and at most 999.99 hours."};}
}
export function costFields(p:Proposal,pricing:Pricing,shop=false){
  const parts:Record<string,string>={},hours:Record<string,string>={};
  p.lines.forEach((l,i)=>{
    const item=pricing.items[i];
    if(item.source==="entered"||shop)parts[keyOf(l)]=decimal(item.parts);
    hours[keyOf(l)]=decimal(item.hours);
  });
  return {parts,hours,rate:decimal(pricing.rate),freight:decimal(pricing.freight),
    fees:decimal(pricing.fees),tax:decimal(pricing.tax),shared:decimal(pricing.shared)};
}
export function label(l:Line){
  if(l.kind==="inspection"){
    const t=destination(l.target);
    return systems[t.assembly].name+" · "+t.name;
  }
  const p=findProduct(l.product),site=buildSites[l.slot as Slot];
  return p?[p.brand,p.name,p.sku].filter(Boolean).join(" · "):site.label+" · "+site.options[l.option];
}
export function partURL(target:string){
  const [group,id]=target.split(".");
  return "https://cruiser-copilot.vercel.app/?assembly="+encodeURIComponent(group)+"&component="+encodeURIComponent(id);
}
export function textRequest(p:Proposal,q=p.estimate){
  const t=totals(q),v=p.vehicle;
  return [
    "80 Series · Request for shop review · "+p.asOf,
    [v.year,v.chassis,v.engine,v.market].filter(Boolean).join(" ")||"Vehicle details pending",
    "Airbags · "+v.airbags+(v.modified?"\nModifications · "+v.modified:"")+(p.zip?"\nDelivery ZIP · "+p.zip:""),
    "Please confirm fit, stock and installation. Inspection only for repair items. No work authorized.",
    ...p.lines.flatMap((l,i)=>{
      const a=q.items[i],product=l.kind==="build"?findProduct(l.product):undefined;
      return ["", (i+1)+". "+(l.kind==="inspection"?"Inspect ":"")+label(l),
        l.kind==="inspection"?[l.equipment,l.symptom,partURL(l.target)].filter(Boolean).join(" · "):
          product?product.availability+" · "+product.check+"\n"+product.url:"Custom option · confirm specification",
        (a.parts===null?"Price pending":usd(a.parts)+(a.source==="reference"?" (supplier reference)":" (entered)"))+" · "+hoursText(a.hours)];
    }),
    "", "Parts · "+usd(knownParts(q))+(t.pendingParts&&t.pendingParts<q.items.length?" · "+t.pendingParts+" unpriced":""),
    "Shop rate · "+(q.rate===null?"Pending":usd(q.rate)+"/h")+(q.shared?" · Shared time deducted "+hoursText(q.shared):""),
    "Labor · "+usd(t.labor),
    "Freight "+usd(q.freight)+" · Fees "+usd(q.fees)+" · Tax "+usd(q.tax),
    "Installed estimate · "+usd(t.total)+(t.total===null?"":" USD"),
    "Illustrative preview. Reference prices require supplier confirmation."
  ].join("\n");
}
// A saved local build deliberately excludes the truck, symptoms, ZIP and correspondence.
export function saveVisual(d:ShopDraft){
  const prices={...d.build.prices};
  for(const k of slots)if(d.costs.parts[k])prices[k]=d.costs.parts[k];
  return JSON.stringify({choices:d.build.choices,prices,picks:d.picks});
}
export function restoreVisual(raw:string|null):ShopDraft|null{
  const build=decode(raw);
  if(!build||!raw)return null;
  const picks=z.record(z.string(),z.string()).safeParse(JSON.parse(raw).picks??{});
  if(!picks.success||!Object.entries(picks.data).every(([k,id])=>
    products.some(p=>p.id===id&&p.slot===k&&build.choices[p.slot]===p.variant)))return null;
  return {...empty,build:{...build,prices:{}},picks:picks.data,costs:{...emptyCosts,parts:{...build.prices}}};
}
export function importRequest(value:unknown,asOf=today()):ShopDraft|null{
  const p=proposal.safeParse(value);
  if(!p.success||!validProposal(p.data,buildSites,isTarget)||p.data.asOf>asOf)return null;
  let d={...empty,truck:p.data.vehicle,zip:p.data.zip};
  for(const l of p.data.lines){
    if(l.kind==="inspection")d={...d,repairs:[...d.repairs,{target:l.target,symptom:l.symptom,equipment:l.equipment}]};
    else d=modify(d,l.slot as Slot,l.option,findProduct(l.product));
  }
  const costs=costFields(p.data,p.data.estimate);
  return {...d,costs:p.data.asOf===asOf?costs:resetCharges(costs)};
}

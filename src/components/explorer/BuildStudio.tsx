"use client";
import Link from "next/link";
import {useEffect, useLayoutEffect, useRef, useState, type RefObject} from "react";
import {ArrowUpRight, Check, Columns2, Plus, Save, RotateCcw, X, Maximize2, Minimize2, Package, ChevronRight, CarFront} from "lucide-react";
import {bodies, distanceLabel, type BodyKey} from "./dimensions";
import type {scene} from "./scene";
import {Clearances} from "./Clearances";
import {buildSites, slots, tabs, type Slot} from "./buildChoices";
import {destination, systems} from "./graph";
import {Delivery, PricingFields, Tracking} from "./QuotePanels";
import {requestOptions} from "./serviceRequest";
import {products, reference, observed, today, totals, type Product, type Proposal, type TruckSpec} from "./shopQuote";
import {addRepair, empty, importRequest, knownParts, linesFor, modify, removeRepair, restoreVisual,
  review, saveVisual, supported, usd, vehicleChange, type ShopDraft} from "./shopDraft";
import type {TruckRecord} from "../records/record";
import styles from "./buildStudio.module.css";
import s from "./shop.module.css";

const cameras:Record<string,number[]> = {
  Front:[-1,.33,.726],Side:[0,.13,1],Rear:[1,.37,.678],Roof:[-.16,1,.083],Below:[-.76,-.32,1],
};
const corners=["Front RH","Front LH","Rear RH","Rear LH"];
const categoryFor=(key:Slot)=>Object.keys(tabs).find(tab=>tabs[tab].includes(key))??"Body";
export type Visit={active:boolean;slot?:Slot;request?:string;estimate?:boolean};

function Still({rear,mask,alt}:{rear:boolean;mask:number;alt:string}){
  const pos=mask%8;
  return <div className={styles.still}><div role="img" aria-label={alt} style={{
    backgroundImage:"url(/build/"+(rear?"rear":"front")+Math.floor(mask/8)+".webp)",
    backgroundPosition:(pos%2)*100+"% "+Math.floor(pos/2)*100/3+"%"
  }}/></div>;
}

export default function BuildStudio({visit,reportCount,workJobs,body,record,close,inspect,stage,status,visible,showPreview,whole,truckView,imperial}:{
  reportCount:(count:number)=>void;workJobs:string;
  visit:Visit;body:BodyKey;stage:RefObject<ReturnType<typeof scene>|null>;
  imperial:boolean;status:string;visible:boolean;showPreview:(value:boolean)=>void;whole:()=>void;truckView:boolean;
  record?:TruckRecord;close:()=>void;inspect:(id:string)=>void;
}){
  const scroll=useRef<HTMLDivElement>(null);

  // Pin the save destination when the editor opens. A later shell change is
  // a visual comparison only and must not redirect a save to a different key.
  const [storageKey]=useState(()=>"cruiser.visual-build.v1."+body);
  const [draft,setDraft]=useState<ShopDraft>(()=>{
    let d=empty;
    try{d=restoreVisual(localStorage.getItem(storageKey))??empty}catch{/* optional storage */}
    return visit.request?addRepair(d,visit.request):d;
  });
  const [oldBuild]=useState(()=>{
    if(body!=="jp91spare")return false;
    try{return !!restoreVisual(localStorage.getItem("cruiser.visual-build.v1.jp92"))}
    catch{return false}
  });
  const [last,remember]=useState(visit);
  const [notice,announce]=useState("");
  const [compare,compareWithStock]=useState(false);
  const [slot,select]=useState<Slot>(visit.slot??"front");
  const [tab,show]=useState(visit.request||visit.estimate?"Cost":categoryFor(slot));
  const [picked,identify]=useState("");
  const [sep,separate]=useState(0);
  const [travel,move]=useState([0,0,0,0]);
  const offline=status.includes("WebGL");
  const [rear,turn]=useState(false);
  const [expanded,expand]=useState(false);
  const [photo,setPhoto]=useState("");
  const [receipt,setReceipt]=useState(""),[request,setRequest]=useState<Proposal>();
  const [asOf,setDay]=useState(today);
  const {choices}=draft.build;
  const extras=slots.filter(k=>choices[k]!==0);
  const site=buildSites[slot],lines=linesFor(draft);
  const proposed=requestOptions(workJobs);
  const omitted=proposed.filter(item=>!draft.repairs.some(r=>r.target===item.target &&
    r.symptom===item.symptom && r.equipment===item.equipment));
  useEffect(()=>{reportCount(lines.length)},[reportCount,lines.length]);
  const result=review(draft,asOf);
  const estimate=result.estimate,summary=estimate&&totals(estimate);
  const parts=knownParts(estimate);
  const entered=estimate?.items.filter(item=>item.source==="entered");
  const mask=(choices.front===2?1:0)+(choices.snorkel?2:0)+(choices.rear===1?4:0)+
    (choices.side===1?8:0)+(choices.roof===2?16:0);
  if(last!==visit){
    remember(visit);
    if(visit.active){
      setDay(today());announce("");
      if(visit.request){
        setRequest(undefined);
        if(draft.repairs.length>=12&&!draft.repairs.some(r=>r.target===visit.request))announce("Limit of 12 inspections reached.");
        setDraft(addRepair(draft,visit.request));show("Cost");
      }else if(visit.estimate){setRequest(undefined);show("Cost")}
      else if(visit.slot)chooseSlot(visit.slot);
    }
  }
  useEffect(()=>{
    if(!visit.active)return;
    function escape(event:KeyboardEvent){
      if(event.key==="Escape"&&!event.defaultPrevented)close();
    }
    window.addEventListener("keydown",escape);
    return ()=>window.removeEventListener("keydown",escape);
  },[close,visit.active]);
  const modified=!!(extras.length||sep||travel.some(Boolean));
  useEffect(()=>{
    if(visit.active)showPreview(modified && !offline);
  },[modified,offline,showPreview,visit.active]);
  useEffect(()=>{
    const current=stage.current;
    if(!current || status)return;
    const render=visit.active || (visible && modified);
    current.build(render ? {
      build:choices,compare:visit.active && compare && truckView,
      separation:sep/100,travel:travel.map(v=>v/1000)
    }:undefined,visit.active?(key,label)=>{
      show(categoryFor(key));select(key);identify(label);
    }:undefined);
  },[stage,status,choices,compare,sep,travel,visit.active,visible,modified,truckView,body]);
  useLayoutEffect(()=>{scroll.current?.scrollTo({top:0})},[tab,request,visit]);
  useEffect(()=>()=>{if(photo)URL.revokeObjectURL(photo)},[photo]);
  useEffect(()=>{
    const refresh=()=>setDay(today());
    const clock=setInterval(refresh,60000);
    window.addEventListener("focus",refresh);
    return ()=>{clearInterval(clock);window.removeEventListener("focus",refresh)};
  },[]);
  function chooseSlot(key:Slot){
    identify("");select(key);show(categoryFor(key));announce("");
  }
  function edit(k:Slot,n:number,p?:Product){
    chooseSlot(k);
    setRequest(undefined);
    const updated=modify(draft,k,n,p);
    const linked=slots.filter(id=>id!==k&&choices[id]!==updated.build.choices[id]);
    setDraft(updated);
    if(linked.length)announce("Also changed "+linked.map(id=>buildSites[id].options[updated.build.choices[id]]).join(", ")+".");
    if(tab==="Parts")show("Parts");
    if(p){
      turn(k==="rear");
      if(k==="rear"||k==="front"||k==="side"||k==="roof"||k==="snorkel")
        stage.current?.orient(k==="rear"?cameras.Rear:k==="side"?cameras.Side:k==="roof"?[-.6,1,.26]:cameras.Front);
    }
  }
  function save(){
    try{localStorage.setItem(storageKey,saveVisual(draft));announce("Saved visual options and parts prices on this device.")}
    catch{announce("Local saving unavailable. Export your request instead.")}
  }
  function reset(){
    if(lines.length&&!window.confirm("Clear visual changes, inspections and estimate? Your saved build will stay on this device."))return;
    setDraft({...empty,truck:draft.truck});identify("");separate(0);move([0,0,0,0]);setRequest(undefined);
    announce("Cleared this draft. Save to replace the stored build.");
  }
  function cost(){
    setRequest(undefined);show("Cost");announce("");scroll.current?.scrollTo({top:0});
  }
  function updateTruck(truck:TruckSpec){
    setRequest(undefined);
    const next=vehicleChange(draft,truck);
    setDraft(next);
    if(draft.picks.front&&!next.picks.front)announce("ARB bumper removed. Incompatible with airbags.");
    else if(lines.length)announce("Vehicle changed. Recheck pricing and installation.");
  }
  async function readProposal(file:File){
    try{
      if(file.size>64000)throw Error();
      const next=importRequest(JSON.parse(await file.text()));
      if(!next)throw Error();
      if(!window.confirm("Replace this draft with the imported request? Review vehicle details and costs before sharing."))return;
      setPhoto("");setDraft(next);cost();announce("Request imported. Recheck amounts and fitment.");
    }catch{announce("Invalid or incompatible Cruiser request. Nothing changed.")}
  }
  const storefront=<div className={styles.storefront}>
    <h3><Package/> Shop parts</h3>
    <p>80 Series · US catalog</p>
    {products.map(p=>{
      const active=draft.picks[p.slot]===p.id,allowed=supported(draft.truck,p);
      return <div className={styles.card} key={p.id} data-picked={active}>
        <button aria-pressed={active} aria-label={(active?"Remove ":"Add ")+p.name} disabled={!allowed}
          onClick={()=>active?edit(p.slot,0):edit(p.slot,p.variant,p)}>
          <span><small>{p.brand}</small><strong>{p.name}</strong>
            <span>{!allowed?"Excluded · airbags":reference(p,asOf)!==null?usd(reference(p,asOf)):"Ask shop"}</span>
          </span>{active?<Check/>:<Plus/>}
        </button>
        <div><span>{p.sku||p.availability}</span><a href={p.url} target="_blank" rel="noreferrer">Listing <ArrowUpRight/></a></div>
      </div>;
    })}
    <p>Prices checked {observed}. Stock and fit require shop review. Models illustrate each option.</p>
  </div>;
  const p=products.find(p=>p.slot===slot);
  const costs=draft.costs;
  const truck=draft.truck;
  const picture=photo&&<div role="img" aria-label="Local vehicle photo" className={styles.photo} style={{backgroundImage:"url("+photo+")"}}/>;
  return <section className={styles.studio} aria-label="Build studio" data-studio={visit.active?"active":"idle"} data-expanded={expanded}
    aria-hidden={!visit.active} inert={!visit.active} onKeyDown={e=>{if(e.key==="Escape"){e.stopPropagation();close()}}}>
    <aside className={styles.catalog} aria-label="Supplier catalog">{storefront}</aside>
    <div className={styles.viewport}>
      <div className={styles.frame} data-compare={compare && (truckView||offline)}>
        {compare&&(truckView||offline)&&<span className={styles.before}>Stock</span>}
        {compare&&(truckView||offline)&&<span className={styles.after}>{extras.length?"Your build":"Reference"} · {extras.length} {extras.length===1?"change":"changes"}</span>}

        {offline&&<div className={styles.stills} data-compare={compare && (truckView||offline)}>
          {compare&&<Still rear={rear} mask={0} alt="Stock reference"/>}
          <Still rear={rear} mask={mask} alt="Illustrative catalog combination"/>
        </div>}
        {photo&&tab!=="My truck"&&!compare&&<button className={styles.thumbnail} onClick={()=>show("My truck")}>{picture}My truck</button>}
      </div>
      {offline&&<span className={styles.fallback}>1992 reference · Five catalog shapes only · 3D requires WebGL 2</span>}
    </div>
    <div className={styles.bar}>
      <button className={styles.truck} onClick={()=>show("My truck")}><CarFront/>My truck</button>
      <button className={styles.quote} onClick={cost}><span>Estimate · {lines.length}</span>
        <strong>{summary?.total!=null?usd(summary.total):parts!==null?usd(parts)+" parts":lines.length?"Pending":"Review"}</strong><ChevronRight/></button>
    </div>
    <aside className={styles.editor}>
      <header className={styles.header}>
        <div><strong>Build</strong></div>
        <button aria-pressed={compare} onClick={()=>compareWithStock(!compare)}><Columns2/>Compare</button>
        <button onClick={save} className={styles.save} aria-label="Save build"><Save/><span>Save build</span></button>
        <button aria-label="Close build" onClick={()=>{chooseSlot("front");close()}}><X/></button>
      </header>

      <nav aria-label="Build categories">{["Parts",...Object.keys(tabs),"Cost"].map(t=>
        <button key={t} data-parts={t==="Parts"} aria-pressed={tab===t} onClick={()=>{
          if(tabs[t])chooseSlot(tabs[t][0]);else if(t==="Cost")cost();else show(t)
        }}>{t}</button>
      )}<button className={styles.resize} aria-label={expanded?"Reduce controls":"Expand controls"}
        aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?<Minimize2/>:<Maximize2/>}</button></nav>
      <div className={styles.scroll} ref={scroll}>
        {!truckView&&!offline&&<button className={styles.returnTruck} onClick={whole}>View build on whole truck</button>}

        {tab==="Parts"?storefront:tab==="My truck"?<div className={s.form}>
          <h3>My truck</h3>
          {oldBuild&&<Link className={s.secondary} href="/?shell=jp92&build=1" target="_blank" rel="noopener">Open saved August 1992 VX in a new tab</Link>}
          <p>Use your own vehicle details for fitment review. The illustration keeps its reference dimensions.</p>
          {lines.length>0&&<p>Changing vehicle details clears entered costs and hours. Your shop rate stays in place.</p>}
          {record&&<button className={s.secondary} onClick={()=>updateTruck({...truck,chassis:record.family,
            engine:record.engine??"",market:record.market??"",year:String(record.year??record.month?.slice(0,4)??""),
            airbags:"unknown",modified:""})}>Use Garage vehicle · {record.family}</button>}
          {(["chassis","year","engine","market","modified"] as const).map((k,i)=>
            <label key={k}>{["Chassis family","Year","Engine","Market","Existing modifications"][i]}
              <input maxLength={[16,4,32,40,120][i]} value={truck[k]} placeholder={["HDJ81","1992","1HD-T","Japan","Optional"][i]}
                onChange={e=>updateTruck({...truck,[k]:e.target.value})}/></label>)}
          <label>Airbags<select aria-label="Airbags" value={truck.airbags} onChange={e=>updateTruck({...truck,airbags:e.target.value as TruckSpec["airbags"]})}>
            <option value="unknown">Unknown</option><option value="yes">Fitted</option><option value="no">None</option>
          </select></label>
          <label>Local reference photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{
            const file=e.target.files?.[0];e.currentTarget.value="";
            if(!file)return;
            if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>8000000){announce("Use a JPEG, PNG or WebP under 8 MB.");return}
            setPhoto(URL.createObjectURL(file));announce("Photo stays in this tab.");
          }}/></label>
          {picture}{photo&&<button className={s.secondary} onClick={()=>setPhoto("")}>Remove photo</button>}
          <p>Side-by-side reference only. Photos stay in this tab and are excluded from requests.</p>
          <label>Import request<input type="file" accept=".json,application/json" onChange={e=>{
            const file=e.target.files?.[0];e.currentTarget.value="";if(file)void readProposal(file)
          }}/></label>
        </div>:tab==="Cost"?request&&request.asOf===asOf?
          <>
            {omitted.length>0 && <p role="status">{omitted.length} Work {omitted.length===1?"proposal is":"proposals are"} outside this request. Edit estimate to include work.</p>}
            <Delivery active={visit.active} request={request} close={()=>setRequest(undefined)} remember={setReceipt}/>
          </>:
          <div className={s.form}>
            <h3>Shop estimate</h3>
            {proposed.length>0 && <section aria-label="Service plan proposals" className={s.summary}>
              <b>From Work · {omitted.length} not included</b>
              <p>Choose what to ask the shop to assess. Only these descriptions transfer. No private rates, practice data or authorization.</p>
              {proposed.map(item=>{
                const existing=draft.repairs.find(r=>r.target===item.target);
                return <div className={s.line} key={item.target}>
                  <b>{item.symptom}</b>
                  <p>{item.equipment}</p>
                  {!omitted.includes(item)?<span>In your shop request</span>:existing?
                    <p role="status">An inspection already covers this location. Review its notes below before changing scope. No duplicate added.</p>:
                    <button className={s.secondary} disabled={draft.repairs.length>=12} onClick={()=>{
                      const next=addRepair(draft,item.target);
                      if(next===draft){announce("Cannot add this location. Review the current inspections.");return;}
                      setDraft({...next,repairs:next.repairs.map(r=>r.target===item.target?item:r)});
                      announce("Added for shop assessment only.");
                    }}>Add to shop request · {destination(item.target).name}</button>}
                </div>;
              })}
              {draft.repairs.length>=12 && <p>Limit of 12 inspections reached.</p>}
            </section>}
            <p>Review and share a draft, or request a quote with a shop invitation. <button className={styles.changeTruck} onClick={()=>show("My truck")}>Check vehicle details</button></p>
            <button className={s.primary} disabled={!result.request} onClick={()=>{if(result.request)setRequest(result.request)}}>Review request <ChevronRight/></button>
            {result.issue&&<p role="status">{result.issue}</p>}
            <Tracking code={receipt} setCode={setReceipt}/>
            <label>Delivery ZIP · optional<input value={draft.zip} maxLength={10}
              onChange={e=>setDraft({...draft,zip:e.target.value,costs:{...costs,freight:"",tax:""}})}/></label>
            <PricingFields estimate={estimate} lines={lines} costs={costs} change={v=>setDraft({...draft,costs:v})}
              inspection={(target,field,value)=>setDraft({...draft,repairs:draft.repairs.map(r=>r.target===target?{...r,[field]:value}:r)})}
              remove={l=>setDraft(l.kind==="inspection"?removeRepair(draft,l.target):modify(draft,l.slot as Slot,0))}/>
            {!!entered?.length&&<p>Entered subtotal · {usd(entered.reduce((a,v)=>a+(v.parts??0),0))}</p>}
            <button className={s.primary} disabled={!result.request} onClick={()=>setRequest(result.request)}>Review and share</button>
          </div>:<>
          <div className={styles.rows}>
            {tabs[tab].map(k=><label key={k} data-active={slot===k}>
              {buildSites[k].label}
              <select aria-label={buildSites[k].label} value={choices[k]} onFocus={()=>chooseSlot(k)} onChange={e=>edit(k,+e.target.value)}>
                {buildSites[k].options.map((o,i)=><option key={o} value={i}>{o}</option>)}
              </select>
            </label>)}
          </div>
          {p&&<section className={styles.product}>
            <strong>{p.brand} · {p.sku??p.name}</strong><p>{p.check}</p>
            <button disabled={!supported(truck,p)} onClick={()=>draft.picks[p.slot]?edit(p.slot,0):edit(p.slot,p.variant,p)}>
              {!supported(truck,p)?"Excluded · airbags":draft.picks[p.slot]?"Remove from estimate":"Add supplier part"}
            </button>
          </section>}
          {tab==="Stance" && <section className={styles.flex}>
            <h3>Axle articulation</h3>
            {corners.map((c,i)=><label key={c}>{c}
              <input type="range" aria-label={c+" travel"} min="-85" max="85" step="5" value={travel[i]} disabled={offline}
                onChange={e=>{move(travel.map((v,j)=>j===i?+e.target.value:v));chooseSlot("lift")}}/>
              <output>{distanceLabel(travel[i],imperial)} {imperial?"in":"mm"}</output>
            </label>)}
            <button onClick={()=>move([0,0,0,0])}>Level axles</button>
          </section>}
          <Clearances build={choices} body={bodies[body]} travel={travel}/>
          <section className={styles.links}>
            <h3>{picked||site.label}</h3>
            <p>Inspect linked assemblies</p>
            {site.targets.map(t=>{
              const item=destination(t);
              return <button key={t} onClick={()=>inspect(t)}><span>{systems[item.assembly].name} · {item.name}</span><ArrowUpRight/></button>
            })}
          </section>
          <p className={styles.note}>Illustrative geometry. Confirm fit, clearances and loads with a shop. Saving stores only the visual build and parts prices on this device.</p>
        </>}
        <div className={styles.buildView}>
          <strong>View · {extras.length} {extras.length===1?"change":"changes"}</strong>
          <small>{bodies[body].label} · reference</small>
      <div className={styles.tools}>
        <div>{Object.entries(cameras).map(([label,d])=>
          <button key={label} disabled={offline&&label!=="Front"&&label!=="Rear"}
            onClick={()=>{turn(label==="Rear");stage.current?.orient(d)}}>{label}</button>)}</div>
        <label>Explode <input aria-label="Explode build" type="range" value={sep} disabled={offline}
          onChange={e=>separate(+e.target.value)}/><output>{sep}%</output></label>
      </div>
        </div>
      </div>
      <footer><button onClick={reset}><RotateCcw/>Reset</button>
        <span role="status">{notice || (draft.repairs.length?draft.repairs.length+(draft.repairs.length===1?" inspection":" inspections"):"Preview only")}</span>
      </footer>
    </aside>
  </section>;
}

"use client";
import {useEffect, useRef, useState} from "react";
import {ArrowUpRight, Columns2, Save, RotateCcw, X} from "lucide-react";
import {createPortal} from "react-dom";
import {bodies, type BodyKey} from "./dimensions";
import {buildStage} from "./buildStage";
import {blank, buildSites, choose, decode, money, pricePattern, slots, tabs, type Draft, type Slot} from "./buildChoices";
import {destination, systems} from "./graph";
import styles from "./buildStudio.module.css";

const cameras:Record<string,number[]> = {
  Front:[-1,.33,.726],Side:[0,.13,1],Rear:[1,.37,.678],Roof:[-.16,1,.083],Below:[-.76,-.32,1],
};
const corners=["Front RH","Front LH","Rear RH","Rear LH"];
const categoryFor=(key:Slot)=>Object.keys(tabs).find(tab=>tabs[tab].includes(key))??"Body";

export default function BuildStudio({initial,body,close,inspect}:{
  initial:Slot;body:BodyKey;close:()=>void;inspect:(id:string)=>void;
}){
  const dialog=useRef<HTMLDialogElement>(null),canvas=useRef<HTMLCanvasElement>(null);
  const stage=useRef<ReturnType<typeof buildStage>|null>(null);
  const storageKey="cruiser.visual-build.v1."+body;
  const [draft,setDraft]=useState<Draft>(()=>{
    try{return decode(localStorage.getItem(storageKey))??blank}catch{return blank}
  });
  const [notice,announce]=useState("");
  const [compare,compareWithStock]=useState(false);
  const [slot,select]=useState(initial);
  const [tab,show]=useState(categoryFor(initial));
  const [picked,identify]=useState("");
  const [sep,separate]=useState(0);
  const [travel,move]=useState([0,0,0,0]);
  const [offline,unavailable]=useState(false);
  const {choices,prices}=draft;
  const extras=slots.filter(k=>choices[k]!==0);
  const priced=extras.filter(k=>prices[k] && prices[k]!==".");
  const total=priced.reduce((sum,k)=>sum+Number(prices[k]),0);
  const site=buildSites[slot];
  useEffect(()=>{
    const el=dialog.current!;
    const previous=document.body.style.overflow;
    document.body.style.overflow="hidden";
    el.showModal();
    const target=canvas.current!;
    function lost(){unavailable(true)}
    target.addEventListener("webglcontextlost",lost);
    try{
      stage.current=buildStage(target,body,(key,label)=>{
        show(categoryFor(key));select(key);identify(label);
      });
    }catch{queueMicrotask(lost)}
    return ()=>{
      target.removeEventListener("webglcontextlost",lost);
      stage.current?.dispose();stage.current=null;
      el.close();document.body.style.overflow=previous;
    };
  },[body]);
  useEffect(()=>{
    stage.current?.update({build:choices,compare,separation:sep/100,travel:travel.map(v=>v/1000)});
  },[choices,compare,sep,travel]);
  function chooseSlot(key:Slot){
    identify("");select(key);show(categoryFor(key));announce("");
  }
  function edit(k:Slot,n:number){
    chooseSlot(k);
    const updated=choose(draft,k,n);
    const linked=slots.filter(id=>id!==k&&choices[id]!==updated.choices[id]);
    setDraft(updated);
    if(linked.length)announce("Also changed "+linked.map(id=>buildSites[id].options[updated.choices[id]]).join(", ")+".");
  }
  function save(){
    try{localStorage.setItem(storageKey,JSON.stringify(draft));announce("Saved on this device for this body.")}
    catch{announce("Local storage is unavailable. Keep this window open to retain changes.")}
  }
  function reset(){
    setDraft(blank);identify("");separate(0);move([0,0,0,0]);
    announce("Reset preview. Save to replace the stored build.");
  }
  return createPortal(
    <dialog className={styles.studio} ref={dialog} aria-label="Build studio"
      onCancel={e=>{e.preventDefault();close()}}>
      <header className={styles.header}>
        <div><strong>Build</strong><span>{bodies[body].label}</span></div>
        <button aria-pressed={compare} onClick={()=>compareWithStock(!compare)}><Columns2/>Compare</button>
        <button onClick={save} className={styles.save}><Save/>Save build</button>
        <button aria-label="Close build" onClick={close}><X/></button>
      </header>
      <div className={styles.workspace}>
        <div className={styles.viewport}>
          <div className={styles.frame} data-compare={compare}>
            {compare&&<span className={styles.before}>Stock</span>}
            <span className={styles.after}>{extras.length ? "Your build" : "Reference"} · {extras.length} changes</span>
            <canvas ref={canvas} aria-label="Interactive build preview"/>
            {offline && <p className={styles.fallback}>3D preview needs WebGL 2. You can still configure, save and inspect components.</p>}
          </div>
          <div className={styles.tools}>
            <div>{Object.entries(cameras).map(([label,d])=>
              <button key={label} onClick={()=>stage.current?.orient(d)}>{label}</button>)}</div>
            <label>Explode <input aria-label="Explode build" type="range" value={sep}
              onChange={e=>separate(+e.target.value)}/><output>{sep}%</output></label>
          </div>
        </div>
        <aside className={styles.editor}>
          <nav aria-label="Build categories">{[...Object.keys(tabs),"Cost"].map(t=>
            <button key={t} aria-pressed={tab===t} onClick={()=>{if(tabs[t])chooseSlot(tabs[t][0]);else show(t)}}>{t}</button>
          )}</nav>
          <div className={styles.scroll} key={tab}>
            {tab==="Cost" ? <>
              <h3>My estimate · USD</h3>
              <p>Enter your own amounts per change. Leave unknown costs blank.</p>
              {!extras.length&&<p>No changes yet. Choose a body, stance or equipment option.</p>}
              {extras.map(k=><label className={styles.cost} key={k}>
                <span>{buildSites[k].label}<small>{buildSites[k].options[choices[k]]}</small></span>
                <input inputMode="decimal" type="text" placeholder="—" maxLength={9} value={prices[k]??""}
                  onChange={e=>{
                    const value=e.target.value;
                    if(pricePattern.test(value)){
                      setDraft({...draft,prices:{...prices,[k]:value}});announce("");
                    }
                  }}/>
              </label>)}
              <h3>Entered subtotal · {money.format(total)}</h3>
              <p>{priced.length} of {extras.length} changes priced. Taxes, labor and shipping are excluded unless entered.</p>
            </> : <>
              <div className={styles.rows}>
                {tabs[tab].map(k=><label key={k} data-active={slot===k}>
                  {buildSites[k].label}
                  <select value={choices[k]} onFocus={()=>chooseSlot(k)} onChange={e=>edit(k,+e.target.value)}>
                    {buildSites[k].options.map((o,i)=><option key={o} value={i}>{o}</option>)}
                  </select>
                </label>)}
              </div>
              {tab==="Stance" && <section className={styles.flex}>
                <h3>Axle articulation</h3>
                {corners.map((c,i)=><label key={c}>{c}
                  <input type="range" aria-label={c+" travel"} min="-85" max="85" step="5" value={travel[i]}
                    onChange={e=>{move(travel.map((v,j)=>j===i?+e.target.value:v));chooseSlot("lift")}}/>
                  <output>{travel[i]} mm</output>
                </label>)}
                <button onClick={()=>move([0,0,0,0])}>Level axles</button>
              </section>}
              <section className={styles.links}>
                <h3>{picked||site.label}</h3>
                <p>Inspect linked assemblies</p>
                {site.targets.map(t=>{
                  const item=destination(t);
                  return <button key={t} onClick={()=>inspect(t)}><span>{systems[item.assembly].name} · {item.name}</span><ArrowUpRight/></button>
                })}
              </section>
            </>}
            <p className={styles.note}>Visual study only. Verify fit, axle travel, clearances and load limits separately. Saved choices stay on this device, separate from your garage and work plan.</p>
          </div>
          <footer><button onClick={reset}><RotateCcw/>Reset</button>
            <span role="status">{notice || (priced.length?money.format(total)+" entered":"Preview only")}</span>
          </footer>
        </aside>
      </div>
    </dialog>,document.body);
}

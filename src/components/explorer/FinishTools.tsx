import { useEffect, useRef, useState } from "react";
import { Check, Palette, X } from "lucide-react";
import styles from "./finish.module.css";

const finishes = [
  ["Burgundy", "#771b29"], ["Forest", "#224c42"], ["Slate blue", "#375979"],
  ["Graphite", "#30363a"], ["Pewter", "#959995"], ["Sand", "#c6ad85"],
  ["Ivory", "#ede9dd"], ["White", "#f8f9f6"],
] as const;

export function FinishTools({ paint, paintTruck, imperial, setImperial, offline, steering }: {
  steering?: React.ReactNode;
  paint: string; paintTruck: (color: string) => void;
  imperial: boolean; setImperial: (value: boolean) => void; offline: boolean;
}) {
  const [open,setOpen]=useState(false);
  const root=useRef<HTMLDivElement>(null);
  const toggle=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!open)return;
    function outside(e:Event){
      if(!root.current?.contains(e.target as Node))setOpen(false);
    }
    document.addEventListener("pointerdown",outside);
    document.addEventListener("focusin",outside);
    return ()=>{
      document.removeEventListener("pointerdown",outside);
      document.removeEventListener("focusin",outside);
    };
  },[open]);
  function close(){setOpen(false);toggle.current?.focus()}
  return <div ref={root} className={styles.wrap} onKeyDown={e=>{
    if(open && e.key==="Escape"){e.preventDefault();e.stopPropagation();close()}
  }}>
    <button ref={toggle} aria-label="Paint and units" aria-expanded={open}
      title="Paint and units" onClick={()=>setOpen(!open)}>
      <Palette style={{color:paint}}/><span style={{background:paint}}/>
    </button>
    {open&&<div className={styles.menu} role="group" aria-label="Paint and units">
      <header>Paint preview<button aria-label="Close paint and units" onClick={close}><X/></button></header>
      {offline?<small>Live paint needs WebGL 2</small>:<>
        <div className={styles.colors}>{finishes.map(([name,hex])=>
          <button aria-label={name} title={name} key={hex} aria-pressed={paint===hex}
            style={{background:hex}} onClick={()=>paintTruck(hex)}>{paint===hex&&<Check/>}</button>)}</div>
        <label>Custom color<input type="color" value={paint} onChange={e=>paintTruck(e.target.value)}/></label>
      </>}
      <div className={styles.units}>{["Metric · mm","US · in"].map((name,i)=>
        <button key={name} aria-pressed={imperial===!!i} onClick={()=>setImperial(!!i)}>{name}</button>)}</div>
      {steering}
      <small>Preview only. No changes to Garage.</small>
    </div>}
  </div>;
}

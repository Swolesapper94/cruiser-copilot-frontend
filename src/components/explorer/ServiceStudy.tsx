import { BookOpen, ChevronLeft, ChevronRight, Play } from "lucide-react";
import { useRef, useState } from "react";
import { closedProfile } from "./assemblyExample";
import { catalogueReference } from "./catalogue";
import { axleChain, linkedChecks, locator, studyOrder, type Slice } from "./studySequence";
import { systems } from "./graph";
import { available, restriction, type Profile } from "./fuelBook";
import type { Part } from "./parts";
import s from "./serviceStudy.module.css";

type Props={
  assembly:Part; subset?:string[]; active:string|null; profile:Profile; step?:Slice; hubSample?:Profile;
  move:(ids:string[],at:number,sample:Profile)=>void; follow:(a:Part,k:string)=>void;
  run?:()=>void; ready:boolean;
};
export function ServiceStudy({assembly,subset,active,profile,step,hubSample,move,follow,run,ready}:Props){
  const [expanded,open]=useState(false);
  // Keep the example stable as the highlighted part moves from an optional
  // item to a shared part. Only the model uses this profile, never the checks.
  const sample=step?.example ?? hubSample ?? closedProfile(assembly,profile,active,subset);
  const assumed=Object.entries(sample).filter(([k])=>!(k in profile) || !profile[k as keyof Profile])
    .filter(([,v])=>v).map(([k,v])=>k+":"+v);
  const items=studyOrder(assembly,sample,subset);

  const keys=items.map(i=>i.id);
  const i=active?keys.indexOf(active):-1;
  const item=items[i];
  const count=step?.at??0;
  const ref=systems[assembly].sources;
  const links=item?linkedChecks(assembly,item.id,profile):[];
  const call=catalogueReference(assembly,item?.id??null);
  const leaf=item && locator(assembly,item.id,profile);
  const onAxle = axleChain.some(([g])=>g===assembly);
  const heading = useRef<HTMLButtonElement>(null);
  const path = useRef<HTMLDetailsElement>(null);
  // The phone inspector scrolls independently of the 3D view. Return the
  // controls to the top of that sheet when following a different assembly.
  function showSteps() {
    if (!onAxle || !window.matchMedia("(max-width:850px)").matches) return;
    requestAnimationFrame(() => {
      const button = heading.current;
      const sheet = button?.closest("aside");
      if (!button || !sheet) return;
      const padding = parseFloat(getComputedStyle(sheet).scrollPaddingTop) || 0;
      sheet.scrollTop += button.getBoundingClientRect().top - sheet.getBoundingClientRect().top - padding;
      window.scrollTo({top:0});
    });
  }
  function visit(group: Part, key: string) {
    if (path.current) path.current.open = false;
    follow(group, key);
    heading.current?.focus({preventScroll:true});
    showSteps();
  }
  const navigate=(to:number)=>move(keys,to,sample);
  if(!items.length)return null;
  return <section className={s.study} data-axle-study={onAxle && expanded || undefined} aria-label="Service study">
    <button ref={heading} aria-expanded={expanded} onClick={()=>{open(!expanded); if(!expanded) showSteps()}}>
      <BookOpen size={16}/>Service study <small>{step && !expanded ? step.at+"/"+items.length+" separated" : items.length+" groups"}</small>
    </button>
    {expanded && <div className={s.body}>
      <div className={s.line} aria-live="polite"><b>{ref[0]?.manual??"Catalog"}</b>
        <span>{leaf || (ref.length ? ref.map(v=>v.printedPage).join(" · ") : call.label)}</span>
      </div>
      {assumed.length>0 && <p>Example · {restriction(profile,assumed).label}. Change in Variants.</p>}
      <select aria-label="Study component" value={step?.active??""} onChange={e=>navigate(keys.indexOf(e.target.value)+1)}>
        <option value="">{step?"Assembled":"Choose a group"}</option>
        {items.map((v,i)=><option key={v.id} value={v.id}>{i+1}. {v.name}</option>)}
      </select>
      {!step && item && <button onClick={()=>navigate(i+1)}>Separate through {item.name}</button>}
      <div className={s.controls}>
        <button aria-label="Refit previous group" disabled={count===0} onClick={()=>navigate(count-1)}><ChevronLeft size={15}/>Refit</button>
        <output aria-label="Separated groups">{count}/{items.length}</output>
        <button aria-label="Separate next group" disabled={count===items.length} onClick={()=>navigate(count+1)}>Next<ChevronRight size={15}/></button>
      </div>
      <input aria-label="Groups separated" type="range" min="0" max={items.length} step="1" value={count} onChange={e=>navigate(e.target.valueAsNumber)}/>
      <div className={s.controls}>
        <button onClick={()=>navigate(0)}>Reassemble</button>
        <button onClick={()=>navigate(items.length)}>Separate all</button>
      </div>
      {onAxle && <details ref={path} className={s.path}>
        <summary>Follow the front axle</summary>
        <div className={s.chain}>{axleChain.filter(([a,k])=>available(profile,a)&&available(profile,a+"."+k)).map(([a,k,title])=>
          <button key={a+k} aria-pressed={assembly===a && active===k} onClick={()=>visit(a,k)}>{title}</button>)}</div>
      </details>}
      <p>{ready?"Viewing sequence only. Follow the applicable manual for service.":"Reference image only. Enable WebGL 2 for movement."}</p>
      {item && <>
        <p><strong>{item.name}</strong> · {item.role}</p>
        <p>Drawing {call.label}{call.code && " · Callout "+call.code}</p>
        {links.map(c=><details key={c.id}>
          <summary>{c.name}</summary>
          {c.gate.pending && <p>Check variant · {c.gate.label}</p>}
          <p>{c.tool}</p><p>{c.observe}</p>
          {c.caution && <p>{c.caution}</p>}
          <small>{c.sources.map(r=>r.manual+" "+r.printedPage+" (PDF "+r.pdfPage+")").join(" · ")}</small>
        </details>)}
      </>}
      {run && <button className={s.run} onClick={run}><Play size={14}/>See how it works</button>}
    </div>}
  </section>
}

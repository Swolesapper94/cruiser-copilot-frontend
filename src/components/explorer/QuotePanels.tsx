"use client";

import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, Mail, Printer, Download, X } from "lucide-react";
import {
  findProduct, keyOf, reference, today, totals, validReply,
  type Line, type Pricing, type Proposal, type RequestRecord
} from "./shopQuote";
import { calculate, costFields, decimal, hoursText, knownParts, label, partURL, pattern, textRequest, usd, type DraftCosts } from "./shopDraft";
import s from "./shop.module.css";

export async function shopAPI<T>(path:string,body?:object):Promise<T>{
  const response=await fetch("/api/garage/"+path,{
    ...(body?{method:"POST",body:JSON.stringify(body)}:{}),
    headers:{"X-Cruiser-Garage":"1","Content-Type":"application/json"},
    credentials:"same-origin",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(18000)
  });
  if(!response.ok){
    if(response.status===409)throw Error("This request changed. Refresh the inbox or check your receipt before retrying.");
    if(response.status===404)throw Error("Code unavailable, used or expired. Check the code with your shop.");
    if(response.status===422)throw Error("Check your entries and the code before continuing.");
    if(response.status===401)throw Error("Sign in to your Garage again.");
    throw Error("The inbox is unavailable. Check delivery before retrying or use the email draft.");
  }
  return response.status===204?undefined as T:response.json();
}
function failure(error:unknown){
  return error instanceof Error && error.constructor===Error?error.message:"Could not confirm delivery. Check the receipt or try again.";
}
function Field({title,value,onChange,hint,units="",hours=false}:{
  title:string;value:string;onChange:(v:string)=>void;hint?:string;units?:string;hours?:boolean
}){
  return <label className={s.field}><span>{title}</span>
    <input inputMode="decimal" placeholder={hint??"Pending"} maxLength={hours?6:9} value={value}
      onChange={e=>{const v=e.target.value;if(pattern.test(v)&&(!hours||!(Number(v)>999.99)))onChange(v)}}/>
    {units&&<small>{units}</small>}</label>;
}

export function PricingFields({lines,costs,change,estimate,shop=false,remove,inspection}:{
  lines:Line[];costs:DraftCosts;change:(value:DraftCosts)=>void;estimate?:Pricing;shop?:boolean;
  remove?:(l:Line)=>void;inspection?:(target:string,field:"equipment"|"symptom",value:string)=>void
}){
  const t=estimate&&totals(estimate);
  const changeLine=(type:"parts"|"hours",id:string,v:string)=>{
    change({...costs,[type]:{...costs[type],[id]:v},tax:"",...(type==="hours"?{shared:""}:{})});
  };
  return <div className={s.form}>
    <div className={s.summary}>
      <span>Installed estimate · USD</span>
      <strong>{usd(t?.total??null)}</strong>
      <div>Parts {usd(knownParts(estimate))} · Labor {usd(t?.labor??null)}</div>
      {t&&t.pendingParts>0&&<div>{t.pendingParts} missing {t.pendingParts===1?"price":"prices"}</div>}
    </div>
    <p>Leave unknown costs blank. Enter 0 for a confirmed no-charge item. Check freight and tax after edits.</p>
    {lines.map((l,i)=>{
      const id=keyOf(l);
      const p=l.kind==="build"&&findProduct(l.product);
      const suggested=!shop&&p?reference(p):null;
      return <section key={id} className={s.line}>
        <div className={s.lineTitle}><strong>{l.kind==="inspection"?"Inspect · ":p?"Supplier part · ":"Custom concept · "}{label(l)}</strong>
          {remove&&<button aria-label={"Remove "+label(l)} onClick={()=>remove(l)}><X size={15}/></button>}</div>
        {p&&<p>{p.availability} · {p.check} <a href={p.url} target="_blank" rel="noreferrer">Listing ↗</a></p>}
        {l.kind==="inspection"&&<>
          <a href={partURL(l.target)} target="_blank" rel="noreferrer">View component <ArrowUpRight size={14}/></a>
          {inspection?<><label>Symptom<input maxLength={160} placeholder="What did you notice?" value={l.symptom}
            onChange={e=>inspection(id,"symptom",e.target.value)}/></label>
            <label>Equipment or position<input maxLength={64} placeholder="Optional" value={l.equipment}
              onChange={e=>inspection(id,"equipment",e.target.value)}/></label></>:
            <p>{[l.equipment,l.symptom].filter(Boolean).join(" · ")||"Inspection only"}</p>}
        </>}
        <div className={s.fields}>
          <Field title={"Parts $ · "+(i+1)} value={costs.parts[id]??""} hint={suggested!==null?decimal(suggested):"Pending"}
            onChange={v=>changeLine("parts",id,v)}/>
          <Field title={"Hours · "+(i+1)} hours value={costs.hours[id]??""} onChange={v=>changeLine("hours",id,v)}/>
        </div>
        {estimate?.items[i]?.source==="reference"&&<small>Using {usd(suggested)} supplier reference</small>}
      </section>;
    })}
    {lines.length>0&&<>
      <div className={s.fields}>
        <Field title="Shop rate $/h" value={costs.rate} onChange={v=>change({...costs,rate:v,tax:""})}/>
        <Field title="Shared hours" hours hint="0" value={costs.shared} onChange={v=>change({...costs,shared:v,tax:""})}/>
        <Field title="Freight $" value={costs.freight} onChange={v=>change({...costs,freight:v,tax:""})}/>
        <Field title="Fees $" value={costs.fees} onChange={v=>change({...costs,fees:v,tax:""})}/>
        <Field title="Tax $" value={costs.tax} onChange={v=>change({...costs,tax:v})}/>
      </div>
      <p>Shared hours subtract overlapping work once. Total stays pending until all required costs are filled in.</p>
      {t?.invalid&&<p role="alert">Check shared hours against complete line hours.</p>}
    </>}
  </div>;
}
function ReceiptResult({record:r}:{record:RequestRecord}){
  const p=r.proposal;
  if(!p)return null;
  const price=r.reply?.prices;
  const itemText=(q:Pricing,i:number)=>usd(q.items[i].parts)+" / "+hoursText(q.items[i].hours);
  return <div className={s.result}>
    <strong>{r.shop} · {r.reply?(r.reply.verified?"Reviewed quote":"Needs review"):"Delivered"}</strong>
    <p>{r.submitted?.slice(0,10)} · {r.revision?"Revision "+r.revision:"Waiting for the shop"}</p>
    {price&&<>
      <p>{r.reply?.note}</p>
      <b>Requested → Shop</b>
      {p.lines.map((l,i)=><div key={i}>{label(l)}<br/>{itemText(p.estimate,i)} → {itemText(price,i)}</div>)}
      {(["rate","freight","fees","tax","shared"] as const).map(k=>{
        const f=k==="shared"?decimal:usd;
        return <div key={k}>{k==="shared"?"Shared hours":k} · {f(p.estimate[k])} → {f(price[k])}</div>;
      })}
      <strong>Installed · {usd(totals(p.estimate).total)} → {usd(totals(price).total)}</strong>
    </>}
    <details><summary>Original request</summary><pre>{textRequest(p)}</pre></details>
  </div>;
}
export function Tracking({code,setCode}:{code:string;setCode:(v:string)=>void}){
  const [result,setResult]=useState<RequestRecord>();
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  return <details className={s.form}><summary>Track a request</summary>
    <label>Private receipt<input type="text" value={code} autoComplete="off" maxLength={32} onChange={e=>{
      setCode(e.target.value.trim());setResult(undefined);setError("");
    }} disabled={busy}/></label>
    <button className={s.secondary} disabled={busy||!/^[a-f0-9]{32}$/.test(code)} onClick={async()=>{
      setBusy(true);setError("");
      try{setResult(await shopAPI<RequestRecord>("quotes/track",{receipt:code}));}
      catch(err){setResult(undefined);setError(failure(err))}finally{setBusy(false)}
    }}>Check status</button>
    {result&&<div aria-live="polite"><ReceiptResult record={result}/></div>}
    {error&&<p role="alert">{error}</p>}
  </details>;
}

export function Delivery({request,close,remember,active,onExport}:{onExport:()=>void;active:boolean;request:Proposal;close:()=>void;remember:(code:string)=>void}){
  const [invite,setInvite]=useState(""), [recipient,setRecipient]=useState<{shop:string;id:string}>();
  const [confirmed,confirm]=useState(false),[pending,wait]=useState(false),[error,setError]=useState("");
  const [receipt,setReceipt]=useState(""),[delivered,show]=useState<RequestRecord>();
  const summary=textRequest(request);
  async function send(){
    if(!recipient||!confirmed||pending||delivered)return;
    wait(true);setError("");
    try{
      const token=receipt||crypto.randomUUID().replaceAll("-","");
      setReceipt(token);remember(token);
      show(await shopAPI<RequestRecord>("quotes/submit",{invite,receipt:token,recipient:recipient.id,consent:true,proposal:request}));
    }catch(err){setError(failure(err))}finally{wait(false)}
  }
  function download(){
    const url=URL.createObjectURL(new Blob([JSON.stringify(request,null,2)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="Cruiser-request-"+today()+".json";
    a.click();onExport();setTimeout(()=>URL.revokeObjectURL(url),5000);
  }
  const mail="mailto:?subject=80%20Series%20shop%20estimate&body="+encodeURIComponent(summary);
  return <div className={s.form}>
    <button className={s.secondary} disabled={pending} onClick={close}>← Edit estimate</button>
    <h3>Review shop request</h3>
    <p>Preview only. Export creates a private JSON file you can import from Estimate.</p>
    {request.lines.map(l=>l.kind==="build"?<p key={l.slot}>{l.product?"Supplier part":"Custom concept"} · {label(l)}</p>:null)}
    <p>Only the details below are shared. Remove personal information before sending. Photos and Garage records stay private.</p>
    <pre>{summary}</pre>
    {active&&createPortal(<article className={s.paper}><h1>Cruiser Copilot</h1><pre>{summary}</pre></article>,document.body)}
    <div className={s.actions}>
      {mail.length<1900?<a href={mail}><Mail size={15}/> Email draft</a>:<button onClick={async()=>{
        try{await navigator.clipboard.writeText(summary);setError("Copied for email.")}catch{setError("Select the request text to copy.")}
      }}>Copy for email</button>}
      <button onClick={()=>window.print()}><Printer size={15}/> Print / PDF</button>
      <button onClick={download}><Download size={15}/> Export shop request</button>
    </div>
    <details open={!!delivered || !!receipt}><summary>Have a shop invitation?</summary>
    {delivered?<ReceiptResult record={delivered}/>:<>
      <p>Only use a code provided by your shop. Check the recipient before sharing. You can also print or email the request to any mechanic.</p>
      <label>Shop invitation<input value={invite} autoComplete="off" disabled={pending||!!receipt} maxLength={32}
        onChange={e=>{setInvite(e.target.value.trim());setRecipient(undefined);confirm(false);setError("")}}/></label>
      {!recipient?<button className={s.secondary} disabled={pending||!/^[a-f0-9]{32}$/.test(invite)} onClick={async()=>{
        wait(true);setError("");
        try{setRecipient(await shopAPI<{shop:string;id:string}>("quotes/check",{invite}))}
        catch(err){setError(failure(err))}finally{wait(false)}
      }}>Check recipient</button>:<>
        <label className={s.consent}><input type="checkbox" checked={confirmed} onChange={e=>confirm(e.target.checked)} disabled={pending}/>
          Share this request with {recipient.shop}.</label>
        <button className={s.primary} disabled={!confirmed||pending} onClick={send}>{pending?"Sending…":"Send request"}</button>
      </>}
    </>}
    </details>
    {error&&<p role="alert">{error}</p>}
    {receipt&&<div className={s.result}><strong>Save this private receipt</strong>
      <code>{receipt}</code><button className={s.secondary} onClick={async()=>{
        try{await navigator.clipboard.writeText(receipt);setError("Receipt copied.")}catch{setError("Select your receipt to copy it.")}
      }}>Copy receipt</button><p>Use Track a request in Estimate for up to 30 days. Anyone with the receipt can view the request.</p></div>}
  </div>;
}

function EditReply({record,commit}:{record:RequestRecord;commit:(reply:object)=>Promise<void>}){
  const p=record.proposal!;
  const [costs,setCosts]=useState(()=>costFields(p,record.reply?.prices??p.estimate,true));
  const [note,write]=useState(record.reply?.note??""),[verified,verify]=useState(false);
  const [busy,wait]=useState(false);
  let prices:Pricing|undefined;
  try{prices=calculate(p.lines,costs,today(),true)}catch{/* incomplete field */}
  const valid=prices&&validReply(p,{prices,note:note.trim(),verified});
  const change=(v:DraftCosts)=>{setCosts(v);verify(false)};
  return <div className={s.form}>
    <h3>Shop revision</h3>
    <p>Confirm or replace all customer amounts. Check freight and reenter tax after editing costs.</p>
    <PricingFields shop costs={costs} estimate={prices} lines={p.lines} change={change}/>
    <label>Customer note<input value={note} onChange={e=>write(e.target.value)} maxLength={320}/></label>
    <label className={s.consent}><input type="checkbox" checked={verified} onChange={e=>verify(e.target.checked)}/>
      I checked fitment, availability, rates, labor and all charges.</label>
    <p>{verified?"A reviewed quote requires a complete total.":"Include a note to request clarification or return a provisional estimate."}</p>
    <button className={s.primary} disabled={!valid||busy} onClick={async()=>{
      wait(true);try{await commit({prices,note,verified})}finally{wait(false)}
    }}>{verified?"Publish reviewed quote":"Share preliminary review"}</button>
  </div>;
}
export function ShopInbox(){
  const [rows,setRows]=useState<RequestRecord[]>(),[shop,name]=useState("");
  const [error,setError]=useState(""),[invite,setInvite]=useState(""),[busy,wait]=useState(false);
  async function action(fn:()=>Promise<void>){
    if(busy)return;
    setError("");wait(true);try{await fn()}catch(err){setError(failure(err))}finally{wait(false)}
  }
  async function refresh(){setRows(await shopAPI<RequestRecord[]>("shop"))}
  function panel(r:RequestRecord):ReactNode{
    return <details key={r.id+"-"+r.revision} className={s.line}>
      <summary>{r.shop} · {r.submitted?(r.revision?"Revision "+r.revision:"New request"):"Invitation"} · {r.issued.slice(0,10)} · {r.id.slice(-5)}</summary>
      {r.proposal&&<><ReceiptResult record={r}/><EditReply record={r} commit={reply=>action(async()=>{
        const updated=await shopAPI<RequestRecord>("shop/review",{id:r.id,revision:r.revision,reply});
        setRows(old=>old?.map(item=>item.id===r.id?updated:item));
      })}/></>}
      <button className={s.secondary} disabled={busy} onClick={()=>{
        if(window.confirm("Remove this invitation and any associated request? The receipt will stop working."))void action(async()=>{
          await shopAPI("shop/remove",{id:r.id,revision:r.revision,submitted:!!r.submitted});setInvite("");await refresh();
        });
      }}>{r.submitted?"Remove request":"Revoke invitation"}</button>
    </details>;
  }
  return <details className={s.inbox}>
    <summary>Shop inbox</summary>
    <div className={s.form}>
      <p>Invite one owner per code. Invitations expire after 7 days and requests expire after 30 days. Respond here for the owner to track with a private receipt.</p>
      <button className={s.secondary} disabled={busy} onClick={()=>action(refresh)}>Refresh inbox</button>
      <label>Shop name<input value={shop} maxLength={64} onChange={e=>name(e.target.value)}/></label>
      <button className={s.primary} disabled={busy||shop.trim().length<2} onClick={()=>action(async()=>{
        const next=await shopAPI<{invite:string}>("shop/invite",{shop});setInvite(next.invite);await refresh();
      })}>Create invitation</button>
      {invite&&<div className={s.result}>Copy now and share privately. This code is shown once.<code>{invite}</code>
        <button onClick={()=>setInvite("")}>Hide code</button></div>}
      {rows&&rows.length===0&&<p>No requests yet.</p>}
      {rows?.map(panel)}
      {error&&<p role="alert">{error}</p>}
    </div>
  </details>;
}

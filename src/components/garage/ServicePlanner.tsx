"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { RepairProgress } from "@/types";
import { Box, ClipboardList, X } from "lucide-react";
import { destination } from "../explorer/graph";
import { checks, linkedEquipment, type FuelBook, type Profile } from "../explorer/fuelBook";
import { serviceOperations, type ServiceInput, type ServiceChoice } from "../explorer/servicePlan";
import type { TruckRecord } from "../records/record";
import { reviewScope, serviceSheet } from "./serviceReview";
import { exampleWork } from "../explorer/estimateExample";
import type { MapDesk } from "./workActions";
import { Sourcing } from "./Sourcing";
import { useAccount } from "../../lib/client/account";
import { baseline } from "./fitmentReview";
import { holderJob } from "./holderJob";
import { cylinders, nozzleSheet } from "./injectorReview";
import { reconcile, type Sheet, type Edition } from "./catalogReview";
import type { PickSite } from "./fuelSites";
import s from "./catalog.module.css";

export type Finding = {
  family: "filter" | "pump" | "holder";
  title: string;
  source: string;
  label: string;
  positions: number[];
  note: string;
  sessionId: string;
  vehicleId: string;
  mismatch: boolean;
  repair?: RepairProgress;
};

type Context = {
  desk?: MapDesk;
  finding?: Finding;
  profile: Profile;
  truck?: TruckRecord | null;
  cloud?: boolean;
  book?: FuelBook;
};

// Only a reviewed diagnostic finding can bring work into an empty visit.
function findingWork(finding: Finding): ServiceInput {
  switch (finding.family) {
    case "pump": return { pump: "inspect" };
    case "filter": return { filter: true };
    case "holder": return { holders: [...finding.positions] };
  }
}

export function ServicePlanner({target, follow, disabled, map, ...context}: Context & {
  map?: Omit<MapDesk,"open">;
  target: string;
  disabled?: boolean;
  follow: (id: string) => void;
}) {
  const { finding } = context;
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpen] = useState(false);
  const [selection, set] = useState<ServiceInput>();
  const active = ["injectors","pipes","filter","pump","radiator","turbo"].includes(target.split(".")[0]);
  if (!map && !active && !selection) return null;
  function launch() {
    set(current => current ?? (finding ? findingWork(finding) : {}));
    setOpen(true);
    dialog.current?.showModal();
  }
  function link(key: string) {
    const name = destination(key).name;
    return <button key={key} disabled={!linkedEquipment(context.profile,key)}
      onClick={() => { dialog.current?.close(); follow(key); }}>
      <Box size={16} /> {name}
    </button>;
  }
  const desk = <dialog ref={dialog} aria-label="Service plan" className={s.desk}
    data-service-desk="" onClose={e => { if (e.target === e.currentTarget) setOpen(false); }}>
    <div className={s.head}>
      <div><small>Workshop · read only</small><h2>Service plan</h2></div>
      <button aria-label="Close service plan" onClick={() => dialog.current?.close()}><X size={18}/></button>
    </div>
    <div className={s.view}>
      {(selection || map) && <ServiceReview {...context} desk={map && {...map,open:launch}} opened={opened} selection={selection ?? {}} set={set} link={link} />}
    </div>
  </dialog>;
  return <>
    {!map?.planning && (!map || !map.site.part || active || selection) && <button disabled={disabled} className={s.launch} onClick={launch}>
      <ClipboardList size={17} /> {selection ? "Resume service plan" : finding?.label ?? "Review service work"}
    </button>}
    {finding && typeof document !== "undefined" ? createPortal(desk, document.body) : desk}
  </>;
}

type Props = Context & {
  opened?: boolean;
  selection: ServiceInput;
  set: (value: ServiceInput) => void;
  link: (id: string) => ReactNode;
  candidate?: string;
  sheets?: Sheet[];
  edition?: Edition;
  go?: (site: PickSite) => void;
  openSheet?: (id: string) => void;
  modified?: boolean;
  inspection?: (id: string) => void;
};

export function ServiceReview(props: Props) {
  const owner = useAccount();
  const scope = JSON.stringify([props.truck?.id, props.finding?.vehicleId, props.cloud, owner.phase, owner.until]);
  return <BoundReview key={scope} {...props} />;
}

function BoundReview(props: Props) {
  const [comparison, compare] = useState(false);
  const [exercise, setExercise] = useState<ServiceInput>();
  const [generation, reset] = useState(0);
  function clear() {
    props.set({});
    setExercise(undefined);
    reset(generation+1);
  }
  // Keep the real visit mounted. No real record, links or evidence enter the example.
  return <>
    <div hidden={!!exercise}>
      <ReviewVisit key={generation} {...props} desk={exercise?undefined:props.desk} clear={clear} opened={!exercise && (props.opened ?? true)}
        startExample={(parts=false) => { compare(parts); setExercise(structuredClone(exampleWork)); }} />
    </div>
    {exercise && <ReviewVisit partsExample={comparison} profile={{}} selection={exercise} set={setExercise} desk={props.desk}
      opened={props.opened} link={() => null} clear={clear} exitExample={() => setExercise(undefined)} />}
  </>;
}

function ReviewVisit({ desk, clear, partsExample, startExample, exitExample, profile, truck, book, cloud, selection, set, finding, opened = true,
  candidate, sheets, edition, go, openSheet, modified, link, inspection }: Props & { clear:()=>void; partsExample?:boolean; startExample?:(parts?:boolean)=>void; exitExample?:()=>void }) {
  const input: ServiceInput = {
    ...selection,
    head: modified ? "modified" : (selection.head ??
      (profile.heater === "0" ? "heated" : profile.heater === "1" ? "standard" : "unknown")),
    acsd: selection.acsd ?? (profile.acsd === "0" ? "yes" : profile.acsd === "1" ? "no" : "unknown"),
  };
  const update = (part: ServiceInput) => set({...selection,...part});
  const owner = useAccount();
  const pack = edition ?? (owner.preview && truck && cloud && owner.library?.photos.vehicle === truck.id ? owner.edition : undefined);
  const base = truck && pack ? baseline(pack,truck,profile) : undefined;
  const reviewed = useMemo(() => sheets ?? (pack && reconcile(pack)), [sheets,pack]);
  const scopeFor = (work:ServiceInput) => reviewScope(work, profile, truck ?? undefined, base ? base.holder : candidate, reviewed, finding?.mismatch);
  const {plan, positions, groups, mismatch, filterLines, sourcing, purchases} = scopeFor(input);
  const {selected, tasks, slots, holds} = plan;
  const [view, tab] = useState(exitExample ? "Estimate" : finding && tasks.length ? "Technician" : "Scope");
  const [step, pick] = useState("");
  const task = tasks.find((t) => t.id === step) ?? tasks[0];
  const overlap = slots.filter((r) => r.owners.length > 1);
  const count = (target: string) => slots.filter((r) => r.target === target).length;
  const taskTitle = (id: string) => tasks.find((t) => t.id === id)?.title;
  const group = reviewed?.find((d) => d.id === nozzleSheet);
  const evidence = selected.length && group && truck && !mismatch
    ? holderJob(group, truck, selected[0], false, candidate, book).evidence.filter((j) => j.inScope)
    : [];
  function drawing(ref: PickSite) {
    if (mismatch || !go || !sheets?.some((d) => d.id === ref.id && !d.archived &&
      d.rows.some((r) => r.code === ref.code && r.boxes.length > ref.box))) return null;
    return <button onClick={() => go(ref)}>Drawing · {ref.code}</button>;
  }
  function show(id: string) { pick(id); tab("Steps"); }
  return <div className={s.stack}>
    <section className={s.card}>
      {exitExample && <div className={s.warn}>
        <strong>Synthetic example · fictional inputs · January 14, 2026</strong>
        <p>No shop or truck data. End the example to resume the private plan.</p>
        <button onClick={exitExample}>End estimate example</button>
      </div>}
      {finding && <details>
        <summary>{finding.title} · {finding.source}</summary>
        <p>{finding.note}</p>
        <small>Specialist review required. This comparison cannot confirm a cause or authorize replacement.</small>
      </details>}
      {view !== "Technician" && <small>Factory reference · {plan.baseline}</small>}
      {mismatch && <p className={s.warn}>Vehicle or comparison settings differ from this baseline. Application withheld.</p>}
      <strong>One visit · {selected.length} holders · {count("filter.can")} filter elements</strong>
      {view==="Technician" && !!selected.length && !!finding?.positions.length && <button
        aria-pressed={!!input.filter} onClick={()=>update({filter:!input.filter})}>
        {input.filter ? "Remove filter service" : "Add separate filter service"}
      </button>}
      {view !== "Technician" && selected.length > 0 && <p>One return pipe · {count("pipes.bolts")} hollow bolts · {count("pipes.washers")} return gaskets</p>}
      {!!overlap.length && <p className={s.warn}>{overlap.length} shared nozzle ends · confirm one continuous opening. Pump ends remain separate.</p>}
      {view !== "Technician" && <small>Comparison only. No changes to installed equipment. Service and ordering locked.</small>}
      <div className={s.bar} role="group" aria-label="Service review sections">
        {["Scope","Technician","Parts","Labor","Estimate","Steps","Evidence"].map((v) =>
          <button key={v} aria-pressed={view===v} onClick={() => tab(v)}>{v}</button>)}
      </div>
    </section>
    {view === "Scope" && <section className={s.card}>
      <details open={!desk || desk.site.part==="injectors" || !!selected.length}>
      <summary>Injector holder work</summary>
      <h3>Which holders need work?</h3>
      <div role="group" aria-label="Service cylinders" className={s.bar+" "+s.numbers}>
        {cylinders.map((c) => <button key={c} aria-pressed={selected.includes(c)}
          onClick={() => update({holders:selected.includes(c) ? selected.filter((v)=>v!==c) : [...selected,c]})}>C{c}</button>)}
      </div>
      <div className={s.bar}>
        <button onClick={() => update({holders:[...cylinders]})}>All holders</button>
        <button onClick={() => update({holders:[]})}>No holders</button>
      </div>
      </details>
      <h3>Service jobs</h3>
      <div className={s.bar}>
        <button aria-pressed={!!input.filter} onClick={() => update({filter:!input.filter})}>Fuel filter</button>
        <button aria-pressed={!!input.radiator} onClick={() => update({radiator:!input.radiator})}>Radiator</button>
        <button aria-pressed={!!input.intercooler} onClick={() => update({intercooler:!input.intercooler,chargeKit:undefined})}>Intercooler proposal</button>
      </div>
      {input.filter && <div className={s.grid}>
        <label>Filter head comparison
          <select value={input.head} disabled={modified} onChange={(e)=>update({head:e.target.value as ServiceInput["head"]})}>
            <option value="unknown">Unknown</option><option value="standard">Standard</option>
            <option value="heated">Heated</option><option value="modified">Modified</option>
          </select>
        </label>
        {input.head!=="modified" && <label>Transfer warning switch
          <select value={input.transfer ?? "unknown"} onChange={(e)=>update({transfer:e.target.value as ServiceChoice})}>
            <option value="unknown">Unknown</option><option value="yes">Yes</option><option value="no">No</option>
          </select>
        </label>}
      </div>}
      {(selected.length > 0 || input.intercooler) && <label>Intake pipe comparison
        <select value={input.intakePipe ?? "unknown"} onChange={(e)=>update({intakePipe:e.target.value as ServiceInput["intakePipe"]})}>
          <option value="unknown">Unknown · withhold hardware</option>
          <option value="original">Original 1HD-T pipe</option>
          <option value="changed">Changed intake</option>
        </select>
      </label>}
      {input.intercooler && !selected.length && <small>{holds["intake-layout"]?.reason ?? "Verify original pipe retention against the kit instructions. No holder work is included."}</small>}
      {input.radiator && <label>Transmission cooler comparison
        <select value={input.coolerRoute ?? "unknown"} onChange={(e)=>update({coolerRoute:e.target.value as ServiceInput["coolerRoute"]})}>
          <option value="unknown">Trace lines first</option>
          <option value="radiator">Through radiator</option>
          <option value="external">External only</option>
          <option value="changed">Changed plumbing</option>
        </select>
      </label>}
      {input.intercooler && <label>Proposed intercooler location
        <select value={input.chargeRoute ?? "unknown"} onChange={(e)=>update({chargeKit:undefined,chargeRoute:e.target.value as ServiceInput["chargeRoute"]})}>
          <option value="unknown">Compare routes</option>
          <option value="front">Front mount</option>
          <option value="top">Top mount</option>
        </select>
      </label>}
      {input.intercooler && input.chargeKit && <p>Proposed · {input.chargeKit.sku} · {input.chargeKit.revision ?? "Revision unverified"}. Fitment open.</p>}
      <label>Injection pump work
        <select value={input.pump ?? "off"} onChange={(e)=>update({pump:e.target.value as ServiceInput["pump"]})}>
          <option value="off">None</option><option value="inspect">Inspect timing</option>
          <option value="replace">Replace pump</option><option value="both">Inspect, then replace</option>
        </select>
      </label>
      {input.pump && input.pump!=="off" && <label>Cold advance comparison
        <select value={input.acsd} onChange={(e)=>update({acsd:e.target.value as ServiceChoice})}>
          <option value="unknown">Unknown</option><option value="yes">With ACSD</option><option value="no">Without ACSD</option>
        </select>
      </label>}
      <div className={s.bar}>
        <button className={s.primary} disabled={!tasks.length} onClick={() => tab("Parts")}>Review parts and tools</button>
        <button onClick={clear}>Clear plan</button>
      </div>
    </section>}
    <div hidden={view!=="Estimate" && view!=="Parts" && (!tasks.length || (view!=="Labor"&&view!=="Technician"))}>
      <Sourcing desk={desk} partsActive={view==="Parts"} scopeFor={w=>scopeFor(w).sourcing} labor={view==="Labor"} technician={view==="Technician"} opened={opened}
        work={input} applyScope={edited=>{
          // Scope edits should not turn a profile default into an equipment assertion.
          const next={...edited};
          if(selection.head===undefined) delete next.head;
          if(selection.acsd===undefined) delete next.acsd;
          set(next);
        }} restoreWork={set} estimate={view==="Estimate"} plan={plan}
        training={!!exitExample} partsExample={partsExample} startExample={startExample ? ()=>startExample() : undefined} startComparison={startExample ? ()=>startExample(true) : undefined}
        context={finding && !truck ? {...sourcing,vehicle:finding.vehicleId} : sourcing} show={show}
        tab={tab} link={link} finding={finding} />

    </div>
    {view==="Labor" && !tasks.length && <p>Select work in Scope to review labor.</p>}
    {view==="Parts" && <>
      {!!purchases.length && <section className={s.card}>
        <h3>Earlier purchases</h3>
        <small>Part history only. The sites below describe this visit. Previous purchases establish neither installation nor stock.</small>
        {purchases.map(row => <details key={row.ref}>
          <summary>{row.title} · {row.history.length} supplier {row.history.length===1?"record":"records"}</summary>
          <p>{row.places.join(", ")} · {row.ref}</p>
          <small>January candidate · {row.number ?? "Unresolved"}</small>
          {row.history.map(({entry,matches})=><div key={entry.id} className={s.line}>
            <strong>{entry.date} · {entry.kind} · {entry.part}</strong>
            <p>{entry.title} · {entry.source}</p>
            {matches!==undefined && <p className={matches ? undefined : s.warn}>
              {matches ? "Number matches the catalog candidate. Verify actual equipment." :
                "Different number. Check the installed equipment and a directional manufacturer supersession."}
            </p>}
            <div className={s.bar}>{entry.links?.map(l=><a key={l.url} href={l.url} target="_blank" rel="noreferrer">{l.label}</a>)}</div>
          </div>)}
        </details>)}
      </section>}
      <section className={s.card}>
        <h3>Parts and interfaces</h3>
        <p>Counts show what the job touches. Verify kit contents and each renewal decision.</p>
        {!groups.length && <p>No hardware established for this selection.</p>}
        {groups.map((rows) => {
          const item = rows[0];
          return <details key={item.id}>
            <summary>{rows.length} × {item.title} · {item.rule}</summary>
            <p>{rows.map((r)=>r.place).join(", ")}</p>
            <small>{item.refs.join(" · ")}</small>
            <div className={s.bar}>{link(item.target)}
              {[...new Set(rows.flatMap((r)=>r.owners))].map((id) =>
                <button key={id} onClick={()=>show(id)}>{taskTitle(id)}</button>)}
            </div>
          </details>;
        })}
      </section>
      <section className={s.card}>
        <h3>Tools and consumables</h3>
        <small>Documented items only. Confirm the complete tool list before work.</small>
        {[...plan.tools, ...plan.materials].map((r) =>
          <div key={r.name}><strong>{r.name}</strong><small>{r.owners.map(taskTitle).join(" · ")}</small></div>)}
      </section>
    </>}
    {view==="Steps" && task && <section className={s.card}>
      <label>Review dependencies
        <select value={task.id} onChange={(e)=>pick(e.target.value)}>
          {tasks.map((t)=><option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
      </label>
      <small>{serviceOperations[task.family].name} · {serviceOperations[task.family].intent}</small>
      <h3>{task.title}</h3>
      {task.family==="radiator" && <p className={s.warn}>Inspection and planning only. No verified radiator removal sequence. Never open a hot cooling system.</p>}
      {task.family==="intercooler" && <p className={s.warn}>Proposed work only. The manual describes the original intake. Kit instructions are still required.</p>}
      <p>{task.sources.join(" · ")}</p>
      {!!task.parents.length && <><strong>Requires</strong>
        <div className={s.bar}>{task.parents.map((id)=><button key={id} onClick={()=>show(id)}>{taskTitle(id)}</button>)}</div></>}
      <strong>Find on the truck</strong><div className={s.bar}>{task.targets.map(link)}</div>
      {!!task.tools.length && <p>Tools · {task.tools.join(" · ")}</p>}
      {!!task.materials.length && <p>Materials · {task.materials.join(" · ")}</p>}
      {serviceOperations[task.family].checks.map((id) => {
        const check = checks[id];
        return check && <details key={id}><summary>{check.name}</summary>
          <p>{check.observe} {check.caution}</p>
          <div className={s.bar}>{check.sources.map((p) => {
            const label = p.manual+" · "+p.printedPage;
            return cloud && p.manual==="RM172E" ?
              <a key={label} target="_blank" rel="noreferrer" href={"/api/garage/files/engine#page="+p.pdfPage}>{label}</a> :
              <small key={label}>{label}</small>;
          })}</div>
        </details>;
      })}
      {task.family==="pump" && <a href="/repair/proc-injection-pump-timing?demo=timing" target="_blank" rel="noreferrer">Timing inspection demo</a>}
    </section>}
    {view==="Evidence" && <section className={s.card}>
      <h3>Factory, installed and proposed</h3>
      {!positions.length && <p>Installed parts remain unverified in this comparison.</p>}
      {positions.map((p) => <div key={p.site} className={s.line}>
        <strong>{p.site}</strong>
        <p>Factory · {p.candidate ?? p.catalog}</p>
        <p>Installed · {p.installed.status} {p.installed.last?.original}</p>
        <p>Proposed · {p.proposed.map((a)=>a.original).join(", ") || "None recorded"}</p>
        <small>{p.blocker}</small>
      </div>)}
      {input.intercooler && <p>Intercooler · proposed only. Existing intake shown for context.</p>}
      {!!selected.length && <div className={s.bar}>
        {drawing({id:nozzleSheet, code:"23600", box:1})}
        {inspection && <button onClick={()=>inspection("A3")}>Holder inspection · A3</button>}
      </div>}
      {evidence.map((j) => <p key={j.key}>{j.title} · {j.locator} · {j.located ? "Reference located" : "Value withheld"} · locked</p>)}
      {inspection && input.filter && <button onClick={()=>inspection("A4")}>Filter inspection · A4</button>}
      {inspection && selected.length>0 && <button onClick={()=>inspection("B4")}>Intake inspection · B4</button>}
      {inspection && input.radiator && <button onClick={()=>inspection("B4")}>Cooling inspection · B4</button>}
      {filterLines.map((l)=><details key={l.site.code+"-"+l.site.box}><summary>{l.label} · {l.site.code}</summary>
        <p>{l.review}</p>{drawing(l.site)}
      </details>)}
      {input.pump && input.pump!=="off" && <div className={s.bar}>
        {drawing({id:"2202-0002", code:"22100", box:0})}
        {inspection && <button onClick={()=>inspection("A2")}>Pump inspection · A2</button>}
      </div>}
      {plan.drawings.length > 0 && <>
        <h3>Original catalog drawings</h3>
        <p>Illustrated parts pages for factory context. No kit or installed part is confirmed.</p>
        {plan.drawings.map((ref) => {
          const sheet = serviceSheet(ref, sheets, mismatch);
          return <div className={s.line} key={ref.id}>
            <strong>{ref.title}</strong>
            <p>{ref.id} · source p. {ref.page}</p>
            {sheet && openSheet
              ? <button onClick={()=>openSheet(sheet.id)}>Open drawing · {sheet.id}</button>
              : <small>{mismatch ? "Application withheld" : "Matching private drawing required"}</small>}
          </div>;
        })}
      </>}
      {!sheets && <small>Use the private factory atlas for drawing positions and joint evidence.</small>}
    </section>}
    {view!=="Scope" && !tasks.length && <p>Select work under Scope to start a comparison.</p>}
    {!!tasks.length && <section className={s.card}>
      <h3>Open checks · {Object.keys(holds).length}</h3>
      {Object.entries(holds).map(([id,h]) => <div className={s.line} key={id}>
        <small>{serviceOperations[h.family].name} · {h.needs}</small><p>{h.reason}</p>
      </div>)}
    </section>}
  </div>;
}

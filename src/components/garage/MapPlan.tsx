import { SiteInspector } from "../records/SiteInspector";
import type { Draft } from "../explorer/sourcing";
import type { ItemId } from "../explorer/intercooler";
import { useEffect, useImperativeHandle, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  Check,
  ChevronRight,
  FlaskConical,
  GitCompareArrows,
  MapPin,
  Undo2,
  X,
} from "lucide-react";
import {
  compareVisit,
  estimateVisit,
  jobName,
  pinVisit,
  type Estimate,
  type Visit,
} from "../explorer/estimate";
import { serviceOperations, type ServiceInput } from "../explorer/servicePlan";
import { destination } from "../explorer/graph";
import { HolderSelector } from "../explorer/TruckTools";
import { amount } from "./EstimatePanel";
import { actionsFor, editJob, locationFor, type MapDesk } from "./workActions";
import { guardPlanChange, PartCompare, type ComparisonControls } from "./PartCompare";
import { UpgradeCompare } from "./UpgradeCompare";
import s from "./mapPlan.module.css";

type Change = { job: string; add: boolean };
type Props = {
  desk: MapDesk;
  draft: Draft;
  input: Visit;
  value: Estimate;
  asOf: string;
  bench: boolean;
  issueDay: () => string;
  candidate: (work: ServiceInput) => Visit;
  apply: (work: ServiceInput) => void;
  review: (name: string) => void;
  opened: boolean;
  example?: () => void;
  partsExample?: () => void;
  controls: ComparisonControls;
};

export function MapPlan(props: Props) {
  const { desk, input, value: b, apply, opened, review, example } = props;
  const [compare, open] = useState<{
    job: string;
    view: string;
    item?: ItemId;
    filterPiece?: string;
  }>();
  const view = JSON.stringify([desk.site, !!desk.inspect, desk.planning, opened, input.work]);
  if (compare && compare.view !== view) open(undefined);
  const [undo, remember] = useState<Change & {
    after: string;
    previous?: Pick<ServiceInput, "intercooler" | "chargeRoute" | "chargeKit">;
  }>();
  const fingerprint = (w: ServiceInput) =>
    JSON.stringify(w, Object.keys(w).sort());
  const scope = fingerprint(input.work);
  // A mount edit owns only the route, kit and proposal flag. Keep other Scope edits on undo.
  const mountKey = (w: ServiceInput) => JSON.stringify([w.intercooler, w.chargeRoute, w.chargeKit]);
  if (undo && (props.controls.undo || undo.after !== (undo.previous ? mountKey(input.work) : scope)))
    remember(undefined);
  const {highlightMount,planning}=desk;
  const {intercooler,chargeKit,chargeRoute}=input.work;
  // A temporary configuration owns the overlay only while comparing.
  const overlay = compare?.job==="intercooler" && !opened;
  const sku=chargeKit?.sku;
  useEffect(()=>{
    if (overlay || !planning || !intercooler || !sku || !chargeRoute) return;
    highlightMount({route:chargeRoute,sku,planned:true,pick:item=>open({job:"intercooler",view,item})});
    return ()=>highlightMount();
  },[overlay,planning,intercooler,sku,chargeRoute,highlightMount,view]);
  const report = desk.request?.report;
  const shareable = !b.synthetic && !input.context.mismatch && !input.synthetic;
  const jobsForShop = shareable ? b.jobs.join(",") : "";
  useEffect(() => {
    report?.(jobsForShop);
    return () => report?.("");
  }, [report, jobsForShop]);
  // Project edits use the same scope and evidence invalidation as Work.
  const service = desk.request?.service;
  useImperativeHandle(shareable ? service : null, () =>
    (jobs: string[], add: boolean) => {
      guardPlanChange();
      props.controls.forget();
      remember(undefined);
      open(undefined);
      apply(jobs.reduce((work, id) => editJob(work, id, add), input.work));
    });
  const supported = actionsFor(desk.site).length > 0 || desk.site.part === "injectors";
  const location = desk.site.part && destination([desk.site.part,desk.site.component].filter(Boolean).join(".")).name;
  if (!desk.host) return null;
  const facts=<SiteInspector desk={desk} input={input} value={b} draft={props.draft} temporary={compare?.job && jobName(compare.job)}/>;

  function commit(change: Change, work: ServiceInput) {
    guardPlanChange();
    props.controls.forget();
    if (change.job === "intercooler") {
      const { intercooler, chargeRoute, chargeKit } = input.work;
      remember({ ...change, after: mountKey(work), previous: { intercooler, chargeRoute, chargeKit } });
    } else remember({ ...change, after: fingerprint(work) });
    open(undefined);
    apply(work);
  }
  const job = compare?.job;
  const add = job && !b.jobs.includes(job);
  // A job line compares the service. The inspector compares the piece picked
  // on the model or in the list, even if that piece has no purchasable row.
  const compareJob = (job: string, filterPiece?: string) =>
    open({ job, view, filterPiece });
  return createPortal(
    // Keep the same evidence disclosure mounted across compare, apply and mode changes.
    <>{desk.planning && <section className={s.plan} aria-label="Current visit">
      <div className={s.head}>
        <strong>
          {b.synthetic ? "Synthetic" : "Service plan"}{" "}
          {b.jobs.length > 0 && <span>{b.jobs.length}</span>}
        </strong>
        {props.controls.undo && !job && (
          <button onClick={props.controls.undo}>
            <Undo2 size={16} /> Undo
          </button>
        )}
        {undo && !job && (
          <button
            onClick={() => {
              apply(undo.previous ? { ...input.work, ...undo.previous } : editJob(input.work, undo.job, !undo.add));
              remember(undefined);
            }}
          >
            <Undo2 size={16} />
            Undo
          </button>
        )}
        <b aria-label="Current draft total">
          {b.jobs.length ? b.total === null && !b.synthetic ? "Awaiting quote" : amount(b.total, b.code) : "Empty"}
        </b>
      </div>
      {desk.request && !job && !b.synthetic && <div className={s.intake}>
        <button className={desk.request.count ? s.ready : undefined} onClick={desk.request.project}>
          {desk.request.count ? "Review My Project · " + desk.request.count : "Open My Project"} <ArrowRight size={16}/>
        </button>
        <p>{desk.request.count ? "Review, print or request a quote for your list." : "Keep repairs and upgrades together in one list."}</p>
      </div>}
      {b.synthetic && !job && (
        <div className={s.example}>
          <FlaskConical size={14} /> Synthetic example · fictional prices
        </div>
      )}
      {job === "intercooler" && !opened ? (
        <UpgradeCompare
          input={input} current={b} asOf={props.asOf} issueDay={props.issueDay}
          candidate={props.candidate} bench={props.bench}
          highlight={desk.highlightMount} initial={compare?.item}
          close={() => open(undefined)}
          commit={work => commit({job, add: true}, work)}
        />
      ) : job && !opened ? (
        <PartCompare
          job={job}
          filterPiece={compare?.filterPiece}
          input={input}
          scoped={add ? props.candidate(editJob(input.work, job, true)) : input}
          asOf={props.asOf}
          close={() => open(undefined)}
          review={review}
          controls={props.controls}
        />
      ) : (
        <>
          {!opened && (
            <Action
              key={JSON.stringify([desk.site, scope, input.context.mismatch])}
              {...props}
              commit={commit}
              compareJob={(job) =>
                compareJob(job, job === "filter" ? desk.site.component || undefined : undefined)
              }
            />
          )}
          <div className={s.lines}>
            {b.jobs.map((job) => {
              const site = locationFor(job);
              return (
                <div
                  key={job}
                  data-planned={site.part}
                  data-station={site.cylinder}
                >
                  <button
                    aria-label={"Locate " + jobName(job)}
                    onClick={() => desk.locate(site)}
                  >
                    <MapPin size={16} />
                    {jobName(job)}
                    <ChevronRight size={16} />
                  </button>
                  <button
                    aria-label={"Compare replacement parts for " + jobName(job)}
                    onClick={() => compareJob(job)}
                  >
                    <GitCompareArrows size={17} />
                  </button>
                  <button
                    aria-label={"Remove " + jobName(job)}
                    onClick={() =>
                      commit(
                        { job, add: false },
                        editJob(input.work, job, false),
                      )
                    }
                  >
                    <X size={17} />
                  </button>
                </div>
              );
            })}
            {!supported && !b.synthetic && <section className={s.unsupported}>
              {location && <>
                <strong>{location}</strong>
                <p>No guided service plan for this location yet. You can still request an inspection or describe a symptom.</p>
                {desk.request?.inspect && <button className={s.primary} onClick={desk.request.inspect}>
                  Request inspection · {location}
                </button>}
                {desk.request && <button onClick={desk.request.symptom}>Record a symptom here</button>}
              </>}
              <details>
                <summary>See supported jobs</summary>
                {Object.entries(serviceOperations).map(([id,op])=>
                  <button key={id} onClick={()=>desk.locate(locationFor(id))}>{op.name} · {op.intent}</button>)}
              </details>
            </section>}
          </div>
          {!!b.jobs.length && !b.synthetic && <section className={s.ownerSteps} aria-label="Next steps">
            <strong>Your next steps</strong>
            <button onClick={()=>review("Scope")}>Confirm equipment</button>
            <button onClick={()=>review("Steps")}>Review proposed work</button>
            <p>You confirm the vehicle and equipment. The shop verifies fit, parts prices and labor. Unknown charges stay pending.</p>
            {input.context.mismatch&&<p>Check your equipment against the reference before adding this work to a request.</p>}
          </section>}
          {!!b.jobs.length && (b.synthetic || b.total !== null) && (
            <div className={s.totals}>
              {!b.synthetic && <strong>Workshop estimate · Private</strong>}
              <div>
                Parts {b.units !== null && "· " + b.units + " units"}
                <b>{amount(b.parts, b.code)}</b>
              </div>
              <div>
                Labor {b.minutes !== null && "· " + b.minutes + " min"}
                <b>{amount(b.charge, b.laborCode)}</b>
              </div>
            </div>
          )}
          {!!b.jobs.length && b.errors[0] && (
            <button className={s.reason} onClick={() => review(b.errors[0].section)}>
              {b.errors[0].section} · {b.errors[0].reason}
            </button>
          )}
          {(b.jobs.length>0 || supported || !location || b.synthetic) &&
            <button className={b.synthetic ? s.primary : s.inspect} onClick={() => review(b.jobs.length ? "Estimate" : "Scope")}>
              {b.jobs.length ? "Review estimate" : "Review service work"}
              <ArrowRight size={17} />
            </button>}
          {desk.request && !b.synthetic && <button className={s.inspect} onClick={desk.request.shop}>Create a customer estimate <ArrowRight size={16}/></button>}
          {(example || props.partsExample) && (
            <details className={s.examples}>
              <summary>Practice examples</summary>
              {example && (
                <button className={s.try} onClick={() => { example(); desk.open(); }}>
                  <FlaskConical size={15} /> Try estimate example
                </button>
              )}
              {props.partsExample && (
                <button className={s.try} onClick={() => { props.partsExample?.(); desk.open(); }}>
                  <GitCompareArrows size={16} /> Try parts comparison
                </button>
              )}
            </details>
          )}
          <small>Draft only · Work and ordering locked</small>
        </>
      )}
    </section>}{facts}</>,
    desk.host,
  );
}

function Action({
  review,
  desk,
  input,
  value: b,
  asOf,
  candidate,
  commit,
  compareJob,
}: Props & {
  compareJob: (job: string) => void;
  commit: (c: Change, w: ServiceInput) => void;
}) {
  const [pending, preview] = useState<Change>();
  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) {
        e.stopPropagation();
        preview(undefined);
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [pending]);
  const jobs = actionsFor(desk.site);
  if (!pending)
    return (
      <div className={s.actions}>
        {desk.site.part === "injectors" && (
          <>
            <div className={s.next}>
              <strong>
                {desk.site.cylinder
                  ? "Injector holder · C" + desk.site.cylinder
                  : "Choose holder position"}
              </strong>
              {desk.inspect && (
                <button className={s.inspect} onClick={desk.inspect}>
                  Inspect holder in 3D
                </button>
              )}
            </div>
            <HolderSelector
              cylinder={desk.site.cylinder}
              choose={desk.choose}
              planned={input.work.holders}
            />
          </>
        )}
        {desk.site.part==="filter" && jobs.includes("filter") && !b.jobs.includes("filter") &&
          !input.context.mismatch && desk.request && !b.synthetic && (
            <button className={s.primary} onClick={()=>commit({job:"filter",add:true},editJob(input.work,"filter",true))}>Add fuel filter service</button>
          )}
        {desk.site.part === "filter" && (input.work.head!=="unknown" || (input.work.transfer && input.work.transfer!=="unknown")) && (
          <p>
            Head · {input.work.head} / Switch transfer ·{" "}
            {input.work.transfer ?? "unknown"}
          </p>
        )}
        {jobs.includes("intercooler") && (
          input.work.intercooler ? <button onClick={() => review("Scope")}>
            Review intake pipe in Scope · {input.work.intakePipe ?? "unknown"}
          </button> : <p>Intercooler · Compare front and top mounts before adding a proposal.</p>
        )}
        {desk.site.part === "radiator" && (
          <p>
            Check the cooler routing, supports and removal procedure before
            replacement.
          </p>
        )}
        {input.context.mismatch && jobs.length > 0 && (
          <p>Application withheld. Check the vehicle and equipment in Scope.</p>
        )}
        {jobs.map((job) => {
          const included = b.jobs.includes(job);
          return (
            <button
              key={job}
              className={job==="filter" && desk.request && !b.synthetic ? s.secondary : undefined}
              disabled={!!input.context.mismatch && !included}
              onClick={() => preview({ job, add: !included })}
            >
              {included && <Check size={16} />} Preview{" "}
              {included
                ? "removal"
                : job.startsWith("injectors.")
                  ? "replacement"
                  : "work"}{" "}
              · {jobName(job)}
            </button>
          );
        })}
        {jobs.map((job) => (
          <button
            key={"compare-" + job}
            className={s.compare}
            onClick={() => compareJob(job)}
          >
            <GitCompareArrows size={16} /> Compare replacement parts
            {jobs.length > 1 ? " · " + jobName(job) : ""}
          </button>
        ))}
      </div>
    );
  const { job, add } = pending;
  const work = editJob(input.work, job, add);
  const next = candidate(work);
  const { summary: c, graph } = estimateVisit(next, asOf);
  // Use the same currency, expiry and evidence rules as the A/B table.
  // This throwaway comparison never reaches EstimatePanel's pinned A.
  const comparison = b.jobs.length
    ? compareVisit(pinVisit(input, 1, asOf), c, asOf, next)
    : undefined;
  const delta = comparison?.delta ?? c;
  const signed = (n: number | null) =>
    n === null ? "On hold" : (n > 0 ? "+" : "") + n + " min";
  const pendingPrice = !c.synthetic && c.total === null;
  const share = add ? c : b;
  const holds = Object.values(graph.plan.holds).filter((h) => h.family === job);
  const reason =
    comparison?.conflicts[0] ?? c.errors[0]?.reason ?? b.errors[0]?.reason;
  return (
    <div className={s.preview} role="region" aria-label="Work preview">
      <strong>
        {add ? "Add" : "Remove"} · {jobName(job)}
      </strong>
      {(!pendingPrice || [delta.parts, delta.charge, delta.minutes, delta.total].some(value => value !== null)) && (
        <div className={s.differences}>
          {(!pendingPrice || delta.parts !== null) && <div>Parts<b>{amount(delta.parts, c.code, true)}</b></div>}
          {(!pendingPrice || delta.charge !== null) && <div>Labor<b>{amount(delta.charge, c.laborCode, true)}</b></div>}
          {(!pendingPrice || delta.minutes !== null) && <div>Time<b>{signed(delta.minutes)}</b></div>}
          {(!pendingPrice || delta.total !== null) && <div>Change<b>{amount(delta.total, c.code, true)}</b></div>}
        </div>
      )}
      {share.savedMinutes !== null && share.savedMinutes > 0 && (
        <details>
          <summary>{share.savedMinutes} min shared · counted once</summary>
          <p>{share.shared.join(" · ")}</p>
        </details>
      )}
      {pendingPrice && c.jobs.length > 0 ? (
        <>
          <p>{desk.request && !input.context.mismatch ? "Review this visit in My Project, then choose a mechanic for pricing." : "Check the vehicle and pricing in the service plan."} No work is authorized.</p>
          {reason && <details><summary>What still needs checking?</summary><p>{reason}</p></details>}
        </>
      ) : (!c.priced || (comparison && !comparison.valid)) && (
        <p>
          {!c.jobs.length
            ? "This leaves an empty visit."
            : reason || "Evidence required before comparison."}
        </p>
      )}
      {add &&
        holds.length > 0 &&
        (job === "radiator" || job === "intercooler") && (
          <details>
            <summary>Fitment and procedure checks · {holds.length}</summary>
            {holds.map((h) => (
              <p key={h.reason}>{h.reason}</p>
            ))}
          </details>
        )}
      <div className={s.next}>
        After change <b>{!c.jobs.length ? "Empty" : pendingPrice ? "Awaiting quote" : amount(c.total, c.code)}</b>
      </div>
      <div className={s.confirm}>
        <button onClick={() => preview(undefined)}>Cancel</button>
        <button className={s.primary} onClick={() => commit(pending, work)}>
          {add ? "Add to plan" : "Remove from plan"}
        </button>
      </div>
    </div>
  );
}

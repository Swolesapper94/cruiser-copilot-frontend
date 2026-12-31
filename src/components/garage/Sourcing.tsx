"use client";
import { useEffect, useRef, useState, type ReactNode, type FormEvent } from "react";
import {
  PackageCheck,
  ShieldCheck,
  Calculator,
  FileUp,
  Plus,
} from "lucide-react";
import {
  currencyCodes,
  emptyPacket,
  minor,
  normalizeNumber,
  packetSchema,
  sealExercise,
  withFirstApplication,
  type Decision,
  units,
  type Context,
  type Draft,
  type Offer,
  type Packet,
  type Part,
  type Selection,
} from "../explorer/sourcing";
import { PartCompare } from "./PartCompare";
import { usePartChoice } from "./usePartChoice";
import { MapPlan } from "./MapPlan";
import type { MapDesk } from "./workActions";
import { EstimatePanel } from "./EstimatePanel";
import { emptyLabor } from "../explorer/labor";
import { estimateVisit, emptyPricing, type Visit } from "../explorer/estimate";
import { estimateExample, exampleDay, exampleWithC5Rate } from "../explorer/estimateExample";
import type { ServiceInput, ServiceReview } from "../explorer/servicePlan";
import { Labor } from "./Labor";
import { Technician } from "./Technician";
import type { Finding } from "./ServicePlanner";
import s from "./catalog.module.css";
import styles from "./sourcing.module.css";

const format = (amount: number | null, currency: Offer["currency"]) =>
  amount === null
    ? "Unknown"
    : new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
        amount / 10 ** units(currency),
      );
const name = (p: Part) => p.brand + " · " + p.number + " · rev " + p.revision;
const today = () => new Date().toISOString().slice(0, 10);
type Row = Draft["sites"][number];
type Apply = (next: Packet) => void;
const nextId = () => crypto.randomUUID();
const field = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const integer = (f: FormData, k: string) =>
  field(f, k) === "" ? null : Number(field(f, k));
function sameWork(a: Row, b: Row) {
  return (
    a.id !== b.id &&
    a.slot.target === b.slot.target &&
    a.slot.title === b.slot.title &&
    a.slot.rule === b.slot.rule &&
    a.equipment === b.equipment &&
    a.slot.refs.join("|") === b.slot.refs.join("|") &&
    a.review?.sameApplication === b.review?.sameApplication
  );
}
function Entry({
  mode,
  data,
  rows,
  apply,
}: {
  mode: "part" | "offer";
  data: Packet;
  rows: Row[];
  apply: Apply;
}) {
  const [error, fail] = useState("");
  const [site, pick] = useState("");
  const selected = rows.find((r) => r.id === site);
  const additional = selected
    ? rows.filter((r) => sameWork(r, selected) && !r.fit.match)
    : [];
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => field(f, k);
    try {
      const id = nextId();
      if (mode === "part") {
        if (!selected || selected.equipment === "unknown") throw Error();
        const p = {
          id,
          number: get("number"),
          brand: get("brand"),
          revision: get("revision"),
          source: get("source"),
        };
        const found = data.parts.find(
          (item) =>
            normalizeNumber(p.number) === normalizeNumber(item.number) &&
            p.brand.toUpperCase() === item.brand.toUpperCase() &&
            p.revision.toUpperCase() === item.revision.toUpperCase(),
        );
        const checked = new Set(f.getAll("also"));
        const places = [
          selected.slot.place,
          ...additional
            .filter((r) => checked.has(r.id))
            .map((r) => r.slot.place),
        ];
        const entry = {
          part: found?.id ?? id,
          model: "HDJ81V-RNPEX",
          market: "JP",
          engine: "1HD-T",
          catalog: "791140",
          transmission: "automatic",
          from: get("from"),
          to: get("to"),
          equipment: selected.equipment,
          target: selected.slot.target,
          places,
          source: p.source,
          authority: get("authority"),
          inspection: get("inspection"),
          links: [],
        };
        apply(
          packetSchema.parse({
            ...data,
            parts: found ? data.parts : [...data.parts, p],
            applications: [...data.applications, entry],
          }),
        );
      } else {
        const currency = get("currency") as Offer["currency"];
        const offer = {
          id,
          currency,
          part: get("part"),
          supplier: get("supplier"),
          sku: get("sku"),
          source: get("source"),
          observed: get("observed"),
          validThrough: get("validThrough") || null,
          stock: get("stock"),
          leadDays: integer(f, "leadDays"),
          available: integer(f, "available"),
          pack: integer(f, "pack"),
          minimumPacks: integer(f, "minimumPacks"),
          unitMinor: minor(get("price"), currency),
          freight: minor(get("freight"), currency),
          tax: minor(get("tax"), currency),
          fees: minor(get("fees"), currency),
          shipment: get("shipment"),
        };
        apply(packetSchema.parse({ ...data, offers: [...data.offers, offer] }));
      }
    } catch {
      fail(
        "Check the site, required fields, date range and exact currency precision. No draft data changed.",
      );
    }
  }
  function input(title: string, key: string, kind = "text", required = true) {
    return (
      <label key={key}>
        {title}
        <input
          name={key}
          required={required}
          maxLength={180}
          type={kind === "money" ? "text" : kind}
          inputMode={kind === "money" ? "decimal" : undefined}
          min={kind === "number" ? (required ? 1 : 0) : undefined}
          placeholder={required ? undefined : "Unknown"}
        />
      </label>
    );
  }
  return (
    <form className={styles.editor} onSubmit={submit} autoComplete="off">
      <h4>
        {mode === "part" ? "Document exact application" : "Record an offer"}
      </h4>
      {mode === "part" ? (
        <>
          <p>
            January 1992 · HDJ81V-RNPEX · JP · automatic · 1HD-T · 791140. Use a
            verified application and an inspection reference. This comparison
            cannot update installed hardware.
          </p>
          <label>
            Replacement site
            <select
              required
              value={site}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="">Select a position</option>
              {rows.map((r) => (
                <option
                  key={r.id}
                  value={r.id}
                  disabled={r.equipment === "unknown"}
                >
                  {r.slot.title} · {r.slot.place} · {r.equipment}
                </option>
              ))}
            </select>
          </label>
          {rows.some((r) => r.equipment === "unknown") && (
            <small>
              Resolve equipment under Scope before documenting that site.
            </small>
          )}
          {selected && additional.length > 0 && (
            <fieldset key={selected.id} className={styles.peers}>
              <legend>Evidence also covers these inspected positions</legend>
              {additional.map((r) => (
                <label className={styles.check} key={r.id}>
                  <input type="checkbox" name="also" value={r.id} />
                  {r.slot.title} · {r.slot.place}
                </label>
              ))}
            </fieldset>
          )}
          <div className={s.grid}>
            {input("Manufacturer", "brand")}
            {input("Original part number", "number")}
            {input("Part revision", "revision")}
            <label>
              Evidence type
              <select name="authority">
                <option value="manufacturer">Manufacturer</option>
                <option value="catalog">Verified catalog</option>
              </select>
            </label>
            {input("Applicable from", "from", "month")}
            {input("Through month", "to", "month")}
            {input("Document and locator", "source")}
            {input("Equipment inspection reference", "inspection")}
          </div>
        </>
      ) : (
        <>
          <p>
            Enter the price for one sale pack. Minimums use packs. Available
            stock uses individual units. Blank amounts remain unknown.
          </p>
          <label>
            Matched part
            <select required name="part" defaultValue="">
              <option value="">Select a part</option>
              {data.parts.map((p) => (
                <option key={p.id} value={p.id}>
                  {name(p)}
                </option>
              ))}
            </select>
          </label>
          <div className={s.grid}>
            {input("Supplier", "supplier")}
            {input("SKU", "sku")}
            {input("Listing or quote reference", "source")}
            {input("Observed", "observed", "date")}
            {input("Valid through", "validThrough", "date", false)}
            <label>
              Currency
              <select name="currency">
                {currencyCodes.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            {input("Price per pack", "price", "money", false)}
            {input("Units per pack", "pack", "number")}
            {input("Minimum packs", "minimumPacks", "number")}
            <label>
              Stock state
              <select name="stock">
                <option value="unknown">Unknown</option>
                <option value="available">Available</option>
                <option value="backordered">Backordered</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </label>
            {input("Available units", "available", "number", false)}
            {input("Lead time in days", "leadDays", "number", false)}
          </div>
          <h4>One shipment</h4>
          <small>
            Repeat the same shipment totals on each applicable offer. Enter zero
            only when confirmed.
          </small>
          <div className={s.grid}>
            {input("Shipment reference", "shipment")}
            {input("Freight", "freight", "money", false)}
            {input("Tax", "tax", "money", false)}
            {input("Fees", "fees", "money", false)}
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button type="submit" className={s.primary}>
        {mode === "part" ? "Apply evidence" : "Save offer in draft"}
      </button>
    </form>
  );
}
function Example() {
  const [count, change] = useState(1);
  const { draft, comparison } = sealExercise(count);
  const seals = draft.lines.find((l) => !l.bundle)!;
  const q = seals.selected!;
  return (
    <div className={styles.example}>
      <strong>Fictional exercise · return seals only</strong>
      <small>
        Independent of your truck and supplier records. Stock and lead time are
        unknown.
      </small>
      <label>
        Example kit
        <select value={count} onChange={(e) => change(Number(e.target.value))}>
          <option value="1">One kit · 4 seals · $33</option>
          <option value="0">No kit</option>
        </select>
      </label>
      <p>
        {seals.required} required − {seals.covered} included = {seals.loose}{" "}
        loose
      </p>
      <p>
        {q.packs} packs × 3 supply {q.supplied} · {q.spare} spare
      </p>
      <p>
        {count} × $33 + {q.packs} × $9 + $6 freight · $0 tax · $0 fees
      </p>
      {draft.landed && comparison && (
        <>
          <strong>
            Example landed cost · {format(draft.landed.amount, "USD")}
          </strong>
          <small>
            At a fictional $88 sale · {format(comparison.profit, "USD")} gross
            profit · {comparison.marginBps! / 100}% margin ·{" "}
            {comparison.markupBps! / 100}% markup
          </small>
        </>
      )}
    </div>
  );
}
function Decisions({
  back, focusSite,
  plan,
  draft,
  selection,
  set,
  show,
}: {
  back: () => void;
  focusSite?: string;
  plan: ServiceReview;
  draft: Draft;
  selection: Selection;
  set: (value: Selection) => void;
  show: (id: string) => void;
}) {
  const sites = draft.sites.filter((r) => r.review);
  const [focus, pick] = useState(focusSite ?? "");
  const editor = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (focusSite && editor.current) {
      editor.current.open = true;
      editor.current.querySelector("select")?.focus({preventScroll:true});
      editor.current.scrollIntoView({block:"start"});
    }
  }, [focusSite]);
  const [others, choose] = useState<string[]>([]);
  const waiting = sites.filter((r) => r.note);
  const row = sites.find((r) => r.id === focus) ?? waiting[0] ?? sites[0];
  if (!row?.review) return null;
  const review = row.review,
    hardware = review.mode === "hardware";
  const decisions = selection.decisions ?? {};
  const value: Decision = decisions[row.id] ?? {
    scope: review.scope,
    revision: review.revision,
    choice: "inspect",
    basis: hardware ? "conflict" : "fact",
    criteria: "",
    inspection: "",
    reviewer: "",
    date: "",
    rationale: "",
  };
  function update(change: Partial<Decision>) {
    pick(row.id);
    choose([]);
    set({
      ...selection,
      decisions: { ...decisions, [row.id]: { ...value, ...change } },
    });
  }
  const peers = hardware
    ? sites.filter(
        (r) =>
          r.review &&
          sameWork(row, r) &&
          !decisions[r.id] &&
          !r.review.mandatory,
      )
    : [];
  const selected = peers.filter((p) => others.includes(p.id));
  const opening =
    review.mode === "refit"
      ? "Refit original intake pipe?"
      : "Open this pump plug?";
  const decisionName = hardware ? "Hardware decision" : opening;
  const evidenceField = (
    key: "criteria" | "inspection" | "reviewer" | "date" | "rationale",
    label: string,
  ) => (
    <label>
      {label}
      <input
        type={key === "date" ? "date" : "text"}
        maxLength={180}
        autoComplete="off"
        value={value[key]}
        onChange={(e) => update({ [key]: e.target.value })}
      />
    </label>
  );
  const line = draft.lines.find(
    (l) => l.part.id === (row.coveredBy ?? row.fit.selected),
  );
  const costIssue =
    line?.hold ??
    draft.deliveries.find(
      (d) =>
        d.supplier === line?.selected?.offer.supplier &&
        d.shipment === line?.selected?.offer.shipment,
    )?.hold;
  const status = (r: Row) =>
    r.note
      ? "Open"
      : r.kind === "reuse"
        ? "Reuse"
        : r.kind === "excluded"
          ? "Excluded"
          : "Replace";
  return (
    <details ref={editor} className={styles.decisions}>
      <summary>
        Mechanic decisions · {waiting.length} of {sites.length} open
      </summary>
      <div className={styles.editor}>
        <label>
          Review position
          <select
            value={row.id}
            onChange={(e) => {
              pick(e.target.value);
              choose([]);
            }}
          >
            {sites.map((r) => (
              <option key={r.id} value={r.id}>
                {r.slot.title} · {r.slot.place} · {status(r)}
              </option>
            ))}
          </select>
        </label>
        <strong>
          {row.slot.title} · {row.slot.place}
        </strong>
        <small>
          {row.slot.rule} · {row.equipment} · {row.slot.refs.join(" · ")}
        </small>
        <div className={s.bar}>
          {row.slot.owners.map((id) => (
            <button key={id} onClick={() => show(id)}>
              Step · {plan.tasks.find((t) => t.id === id)?.title}
            </button>
          ))}
        </div>
        <p>
          {review.action} Use applicable technical documentation. A seller
          listing cannot establish a renewal rule or application.
        </p>
        {review.mandatory && (
          <strong>Replacement required · {review.mandatory}</strong>
        )}
        {hardware && (
          <label>
            Applicable renewal rule
            <select
              value={value.basis}
              onChange={(e) =>
                update({
                  basis: e.target.value as Decision["basis"],
                  ...(value.basis === "mandatory"
                    ? {
                        choice: "inspect",
                        criteria: "",
                        inspection: "",
                        rationale: "",
                      }
                    : {}),
                })
              }
            >
              <option value="conflict">Unverified or conflicting</option>
              <option value="permitted" disabled={!!review.mandatory}>
                Reuse permitted after inspection
              </option>
              <option value="mandatory">Replacement mandatory</option>
            </select>
          </label>
        )}
        <label>
          {decisionName}
          <select
            value={value.choice}
            onChange={(e) =>
              update({ choice: e.target.value as Decision["choice"] })
            }
          >
            <option value="inspect">
              {hardware ? "Needs inspection" : "Unknown"}
            </option>
            {hardware ? (
              <>
                <option
                  value="reuse"
                  disabled={value.basis === "mandatory" || !!review.mandatory}
                >
                  Reuse
                </option>
                <option value="replace">Replace</option>
              </>
            ) : (
              <>
                <option value="yes">Yes · renew gasket</option>
                <option value="no">No · document exclusion</option>
              </>
            )}
          </select>
        </label>
        <div className={s.grid}>
          {evidenceField(
            "criteria",
            hardware ? "Renewal criteria and source" : "Applicability evidence",
          )}
          {evidenceField("inspection", "Inspection reference")}
          {evidenceField("reviewer", "Reviewer")}
          {evidenceField("date", "Review date")}
        </div>
        {evidenceField("rationale", "Decision rationale")}
        {focusSite && <button onClick={back}>Back to stage</button>}
        <p
          role="status"
          className={
            row.note || row.fit.reason || costIssue ? styles.block : undefined
          }
        >
          {row.note ??
            row.fit.reason ??
            costIssue ??
            (row.kind === "required"
              ? "Replacement priced · check stock and lead time separately."
              : status(row) + " · no purchase demand.")}
        </p>
        <small aria-live="polite">
          {draft.landed
            ? "Visit parts total · " +
              format(draft.landed.amount, draft.landed.currency)
            : "Visit total on hold"}{" "}
          · service, calibration and ordering locked
        </small>
        {!row.note && peers.length > 0 && (
          <fieldset className={styles.peers}>
            <legend>Same evidence covers these additional positions</legend>
            <small>
              Select only inspected positions with the same criteria and result.
              Existing decisions stay separate.
            </small>
            {peers.map((p) => (
              <label key={p.id} className={styles.check}>
                <input
                  type="checkbox"
                  checked={others.includes(p.id)}
                  onChange={(e) =>
                    choose(
                      e.target.checked
                        ? [...others, p.id]
                        : others.filter((id) => id !== p.id),
                    )
                  }
                />
                {p.slot.title} · {p.slot.place}
              </label>
            ))}
            <button
              disabled={!selected.length}
              onClick={() => {
                const next = { ...decisions };
                for (const p of selected)
                  next[p.id] = {
                    ...value,
                    scope: p.review!.scope,
                    revision: p.review!.revision,
                  };
                set({ ...selection, decisions: next });
                choose([]);
              }}
            >
              Apply to {selected.length} selected
            </button>
          </fieldset>
        )}
        {waiting.some((r) => r.id !== row.id) && (
          <button
            onClick={() => {
              choose([]);
              pick(waiting.find((r) => r.id !== row.id)!.id);
            }}
          >
            Next open position
          </button>
        )}
      </div>
    </details>
  );
}

export function Sourcing({
  desk, scopeFor, applyScope, partsExample, startComparison, partsActive,
  technician, finding, tab, link, opened, work, restoreWork, estimate, training, startExample,
  labor,
  plan,
  context,
  show,
}: {
  desk?: MapDesk;
  scopeFor: (work:ServiceInput)=>Context;
  work: ServiceInput;
  applyScope: (value:ServiceInput)=>void;
  restoreWork: (value: ServiceInput)=>void;
  estimate: boolean;
  training: boolean;
  startExample?: ()=>void;
  partsActive:boolean;
  partsExample?:boolean;
  startComparison?:()=>void;
  technician: boolean;
  opened: boolean;
  finding?: Finding;
  tab: (name:string)=>void;
  link: (id:string)=>ReactNode;
  labor: boolean;
  plan: ServiceReview;
  context: Context;
  show: (id: string) => void;
}) {
  const [visit] = useState(nextId);
  const [generation, resetPricing] = useState(0);
  const [clock, tick] = useState(today);
  useEffect(() => {
    const refresh = () => tick(today());
    const timer = setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(timer); window.removeEventListener("focus",refresh); };
  }, []);
  const asOf = training ? exampleDay : clock;
  const [premium, special] = useState(false);
  if (premium && !plan.selected.includes(5)) special(false);
  function exercise(scope:ServiceInput) {
    if (!training) return;
    const example = estimateExample(scope, visit, partsExample);
    return premium && scope.holders?.includes(5) ? exampleWithC5Rate(example) : example;
  }
  const fixture = exercise(work);
  // Part-choice undo is intentionally bound to packet identity. Only the
  // isolated exercise regenerates a packet on render. Keep its identity until
  // the actual packet changes (e.g. entering or leaving the priced kit).
  // Real imports always replace identity, even for identical file contents.
  const [stored, store] = useState<Packet>(()=>fixture?.packet ?? emptyPacket());
  const data = fixture && JSON.stringify(fixture.packet) !== JSON.stringify(stored)
    ? fixture.packet : stored;
  if (data !== stored) store(data);
  const [choices, set] = useState<Selection>(()=> fixture?.selection ?? { date: today() });
  const [saved, save] = useState(emptyLabor);
  const [prices, price] = useState(()=>fixture?.pricing ?? emptyPricing());
  // Use the same dated inputs for the live visit and a proposed edit. Resolve
  // newly applicable positions against their own inspection and fitment context.
  function assemble(scope:ServiceInput, source: Context, demo?:Visit):Visit {
    return {work:scope, context:demo?.context ?? {...source,visit},packet:scope === work ? data : demo?.packet ?? data,
      selection:demo ? {...choices,
        kits:{...demo.selection.kits,...choices.kits},
        offers:{...demo.selection.offers,...choices.offers}, decisions:{...demo.selection.decisions,...choices.decisions}} : choices,
      pricing:demo ? {...prices, prices:{...demo.pricing.prices,...prices.prices}} : prices,
      book:demo?.book ?? saved, synthetic:training};
  }
  const input = assemble(work,context,fixture);
  const {selection} = input;
  const {draft,graph,book,labor:calculated,summary} = estimateVisit(input,asOf);
  if (!training && (book.times.length!==saved.times.length || book.rates.length!==saved.rates.length ||
      book.reviews.length!==saved.reviews.length)) save(book);
  const controls=usePartChoice(input,set,applyScope,()=>training?exampleDay:today());
  const [comparison,compare]=useState<string>();
  if(comparison!==undefined && (!opened||!partsActive)) compare(undefined);
  function restore(value: Visit) {
    controls.forget();
    restoreWork(value.work);
    set(value.selection);
    save(value.book);
    price(value.pricing);
    special(training && value.book.rates.some(r=>r.target==="task:injectors.holder@5"));
  }
  const [example, toggle] = useState(false);
  const [edit, open] = useState<"part" | "offer">();
  const [message, say] = useState("");

  const [request, focus] = useState({id:"", revision:0});
  function review(id:string) {
    focus({id,revision:request.revision+1});
    tab("Parts");
  }

  // A removed position cannot resurrect an old review on re-entry. Retain
  // other sites and offers, including selections shared by remaining tasks.
  if (choices.decisions) {
    const active = Object.entries(choices.decisions).filter(([id, d]) => {
      const review = draft.sites.find((r) => r.id === id)?.review;
      return (
        review && review.scope === d.scope && review.revision === d.revision
      );
    });
    if (active.length !== Object.keys(choices.decisions).length)
      set({ ...choices, decisions: Object.fromEntries(active) });
  }
  const rows = draft.sites.filter((r) => r.kind === "required");
  const part = (id: string) => data.parts.find((p) => p.id === id)!;
  const known = rows.filter((r) => r.fit.selected).length;
  function apply(packet: Packet, replace = false) {
    controls.forget();
    store(packet);
    if(replace && !packet.parts.length) { price(emptyPricing()); resetPricing(generation+1); }
    open(undefined);
    // An import replaces catalog/price selections. Only still-applicable
    // mechanic evidence can survive. Explicit clear discards everything.
    const next = withFirstApplication(plan, data, packet, selection);
    if (replace)
      set({
        date: selection.date,
        decisions: packet.parts.length ? next.decisions : undefined,
      });
    else set(next);
    say(
      packet.parts.length
        ? "Draft updated. Review supplier choices."
        : "Private sourcing draft cleared.",
    );
  }
  const groups = new Map<string, Row[]>();
  for (const r of draft.sites) {
    const id = r.slot.title + " · " + r.kind;
    const group = groups.get(id) ?? [];
    group.push(r);
    groups.set(id, group);
  }
  const packetControls = <>
        <label className={styles.import}>
          <FileUp size={16} />
          Load evidence
          <input
            type="file"
            aria-label="Sourcing packet"
            accept=".json,application/json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                if (file.size > 1_000_000) throw Error();
                const raw = JSON.parse(await file.text());
                if (
                  raw.parts?.some(
                    (p: Part) =>
                      (p.brand === "Training" && p.number.startsWith("EXAMPLE-")) || (p.brand === "Fictional" && /^(TRAINING-|DEMO-)/.test(p.number)),
                  )
                )
                  throw Error();
                apply(packetSchema.parse(raw), true);
              } catch {
                say(
                  "Invalid sourcing packet. Current draft retained. Check references, units and revisions.",
                );
              }
            }}
          />
        </label>
        {(data.parts.length > 0 ||
          Object.keys(selection.decisions ?? {}).length > 0) && (
          <button onClick={() => apply(emptyPacket(), true)}>
            Clear sourcing
          </button>
        )}
  </>;
  return (
    <>
    {desk && <MapPlan draft={draft} desk={desk} input={input} value={summary} asOf={asOf}
      bench={!!partsExample && training} issueDay={()=>{
        const issue = training ? exampleDay : today();
        if (issue !== asOf) tick(issue);
        return issue;
      }}
      opened={opened} example={startExample} partsExample={startComparison} controls={controls} review={name=>{tab(name);desk.open();}}
      candidate={w=>assemble(w, scopeFor(w), exercise(w))} apply={applyScope} />}
    <EstimatePanel key={generation} active={opened && estimate} input={input} value={summary} asOf={asOf}
      restore={restore} save={price} tab={tab} startExample={startExample} />
    <Technician active={technician && opened} draft={draft} plan={plan} show={show} link={link}
      finding={finding} review={review} />
    <div hidden={!labor && !technician}>
      {!!plan.tasks.length && <Labor visible={labor} summary={technician} plan={plan} graph={graph} active={book} save={save} calculated={calculated}
        training={training} override={premium} changeRate={special} draft={draft} show={show}/>}
    </div>
    <div hidden={labor || technician || estimate}>
    {!plan.tasks.length ? <div className={s.card+" "+styles.wrap}>
      <p>Choose work in Scope or preview a job from the truck. No purchasing demand yet.</p>
      <div className={s.bar}>
        <button onClick={()=>tab("Scope")}>Choose work</button>
        {!training && packetControls}
        {startComparison && <button onClick={startComparison}>Try parts comparison</button>}
      </div>
      {message && <small role="status">{message}</small>}
    </div> : <section className={s.card + " " + styles.wrap} aria-label="Parts sourcing">
      <div className={styles.top}>
        <h3>
          <PackageCheck size={19} /> Parts sourcing
        </h3>
        <span>Private draft</span>
      </div>
      <div className={s.bar}>
        <button onClick={()=>compare("")}>Compare replacement parts</button>
        {controls.undo && <button onClick={controls.undo}>Undo part choice</button>}
        {startComparison && <button onClick={startComparison}>Try parts comparison</button>}
      </div>
      {comparison!==undefined && partsActive && opened && <PartCompare key={comparison} input={input} scoped={input} asOf={asOf} controls={controls} initial={comparison}
        close={()=>compare(undefined)} review={tab} />}
      <div className={styles.stats} aria-live="polite">
        <div>
          <strong>
            {known} / {rows.length}
          </strong>
          <small>Matched sites</small>
        </div>
        <div>
          <strong>{draft.lines.filter((l) => l.selected).length}</strong>
          <small>Selected offers</small>
        </div>
        <div>
          <strong>
            {draft.landed
              ? format(draft.landed.amount, draft.landed.currency)
              : "On hold"}
          </strong>
          <small>Landed cost</small>
        </div>
      </div>
      <small>
        Service and ordering locked. Calibration remains locked. Private inputs
        stay in memory for this plan. Reloading the page or clearing the plan
        discards them.
      </small>
      <div className={styles.toolbar}>
        <label>
          Pricing date
          <input
            type="date"
            value={selection.date}
            onChange={(e) => {
              if (e.target.value && e.target.value.length === 10)
                set({ ...selection, date: e.target.value });
            }}
          />
        </label>
        <button aria-pressed={example} onClick={() => toggle(!example)}>
          <Calculator size={17} />
          {example ? "Hide example" : "Try seal example"}
        </button>
      </div>
      <Decisions key={request.revision} focusSite={request.id} back={() => tab("Technician")}
        plan={plan}
        draft={draft}
        selection={selection}
        set={set}
        show={show}
      />
      {example && <Example />}
      {partsActive && draft.reasons.length > 0 && (
        <details className={styles.block}>
          <summary>What needs checking · {draft.reasons.length}</summary>
          {draft.reasons.map((reason) => (
            <p key={reason}>{reason}</p>
          ))}
        </details>
      )}
      {!training && <div className={s.bar}>
        <button
          aria-pressed={edit === "part"}
          disabled={!rows.length}
          onClick={() => open(edit === "part" ? undefined : "part")}
        >
          <ShieldCheck size={16} />
          Add fitment
        </button>
        <button
          aria-pressed={edit === "offer"}
          disabled={!data.parts.length}
          onClick={() => open(edit === "offer" ? undefined : "offer")}
        >
          <Plus size={16} />
          Add offer
        </button>
        {packetControls}
      </div>}
      {!training && <small>
        Load a reviewed cruiser.sourcing.1 JSON file to replace fitment, kits
        and offers. Recheck supplier selections. Only matching site reviews
        carry forward.
      </small>}
      {message && <small role="status">{message}</small>}
      {edit && (
        <Entry
          key={JSON.stringify([edit, rows.map((r) => [r.id, r.equipment])])}
          mode={edit}
          rows={rows}
          data={data}
          apply={apply}
        />
      )}
      {data.kits.length > 0 && (
        <>
          <h4>Kit contents</h4>
          {data.kits.map((k) => {
            const enabled = k.contents.some((c) =>
              rows.some((r) => r.fit.selected === c.part),
            );
            const result = draft.kitResults.find((r) => r.part === k.part);
            return (
              <div key={k.part} className={s.line}>
                <label>
                  {name(part(k.part))} · kit count
                  <input
                    type="number"
                    min="0"
                    max="10000"
                    disabled={!enabled || k.authority === "supplier"}
                    value={selection.kits?.[k.part] ?? 0}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (Number.isInteger(n) && n >= 0 && n <= 10000)
                        set({
                          ...selection,
                          kits: { ...selection.kits, [k.part]: n },
                        });
                    }}
                  />
                </label>
                <small>
                  {k.authority} · {k.source} ·{" "}
                  {k.contents
                    .map((c) => c.quantity + " × " + name(part(c.part)))
                    .join(" · ")}
                </small>
                {k.authority === "supplier" && (
                  <p>Verify the manufacturer’s itemized contents.</p>
                )}
                {!enabled && (
                  <small>No matching resolved site in this visit.</small>
                )}
                {result && (
                  <small>
                    {result.hold ??
                      result.allocations.length + " positions covered"}{" "}
                    {result.extras.map(
                      (c) =>
                        " · " + c.quantity + " unused " + part(c.part).number,
                    )}
                  </small>
                )}
              </div>
            );
          })}
        </>
      )}
      {draft.lines.length > 0 && (
        <h4>Net quantities and supplier comparison</h4>
      )}
      {draft.lines.map((l) => {
        const id = l.part.id;
        return (
          <div className={styles.purchase} key={id}>
            <strong>{name(l.part)}</strong>
            <small>
              {l.part.normalized} · {l.part.source}
            </small>
            <p>
              {l.required} required · {l.covered} included · {l.loose}{" "}
              {l.bundle ? "kits needed" : "loose needed"}
            </p>
            <details>
              <summary>Positions · {l.origins.length}</summary>
              {l.origins.map((key) => {
                const site = draft.sites.find((s) => s.id === key)!;
                return (
                  <div key={key} className={s.line}>
                    <strong>
                      {site.slot.title} · {site.slot.place}
                    </strong>
                    <small>{site.slot.refs.join(" · ")}</small>
                    <p>
                      {site.coveredBy
                        ? "Covered by " + name(part(site.coveredBy))
                        : "Loose part"}
                    </p>
                    <div className={s.bar}>
                      {site.slot.owners.map((step) => (
                        <button key={step} onClick={() => show(step)}>
                          Step · {plan.tasks.find((t) => t.id === step)?.title}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </details>
            {l.loose > 0 && l.candidates.length > 0 && (
              <label>
                Selected offer for {l.part.number}
                <select
                  value={selection.offers?.[id] ?? ""}
                  onChange={(e) => {
                    const next = e.currentTarget.value;
                    if (next === (selection.offers?.[id] ?? "")) return;
                    // Kit origins are the resolver's actual allocations. A loose
                    // line lists every demand site, including the covered ones.
                    const sites = new Set(l.origins);
                    if (!l.bundle) {
                      for (const site of draft.sites)
                        if (site.coveredBy) sites.delete(site.id);
                    }
                    if (
                      sites.size > 1 &&
                      !window.confirm("Change the shared offer for " + [...sites].join(", ") + "?")
                    ) return;
                    set({ ...selection, offers: { ...selection.offers, [id]: next } });
                  }}
                >
                  <option value="">Choose an offer</option>
                  {l.candidates.map((q) => (
                    <option key={q.offer.id} value={q.offer.id}>
                      {q.offer.supplier} · {q.offer.sku} ·{" "}
                      {format(q.offer.unitMinor, q.offer.currency)} ·{" "}
                      {q.offer.observed}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {l.candidates.map((q) => {
              const o = q.offer;
              return (
                <div className={s.line} key={o.id}>
                  <strong>
                    {q === l.selected ? "Selected · " : ""}
                    {o.supplier} · {o.sku} · {o.currency}{" "}
                    {format(q.extension, o.currency)}
                  </strong>
                  <p>
                    {q.packs} packs × {o.pack} · {q.supplied} supplied ·{" "}
                    {q.spare} spare
                  </p>
                  <small>
                    {format(o.unitMinor, o.currency)} per pack · minimum{" "}
                    {o.minimumPacks} packs · {o.source}
                  </small>
                  <p>
                    {q.availability} · {o.available ?? "Unknown"} units ·{" "}
                    {o.leadDays === null
                      ? "Lead time unknown"
                      : o.leadDays + " days"}
                  </p>
                  <small>
                    Observed {o.observed} · valid through{" "}
                    {o.validThrough ?? "unknown"} · shipment {o.shipment}
                  </small>
                  {q.priceHold && <small>{q.priceHold}</small>}
                </div>
              );
            })}
            {l.hold && <small className={s.warn}>{l.hold}</small>}
          </div>
        );
      })}
      {draft.subtotals.map((a) => (
        <strong key={JSON.stringify([a.supplier, a.currency])}>
          Known subtotal · {a.supplier} · {a.currency}{" "}
          {format(a.amount, a.currency)}
        </strong>
      ))}
      {draft.deliveries.map((d) => (
        <div
          className={s.line}
          key={JSON.stringify([d.supplier, d.shipment, d.currency])}
        >
          <strong>
            {d.supplier} · {d.shipment} · {d.currency}
          </strong>
          <p>
            Freight {format(d.freight, d.currency)} · tax{" "}
            {format(d.tax, d.currency)} · fees {format(d.fees, d.currency)}
          </p>
          <small>
            {d.hold ?? "Shipment total · " + format(d.landed, d.currency)}
          </small>
        </div>
      ))}
      {groups.size > 0 && <h4>Demand by position</h4>}
      {[...groups].map(([title, group]) => (
        <details key={title}>
          <summary>
            {title} · {group.length}
          </summary>
          {group.map((r) => (
            <div className={s.line} key={r.id}>
              <strong>
                {r.slot.place} · {r.slot.rule}
              </strong>
              <small>{r.slot.refs.join(" · ")}</small>
              {r.review?.decision && (
                <small>
                  {r.review.decision.choice} · {r.review.decision.basis} ·{" "}
                  {r.review.decision.criteria} · {r.review.decision.inspection}{" "}
                  · {r.review.decision.reviewer} · {r.review.decision.date} ·{" "}
                  {r.review.decision.rationale}
                </small>
              )}
              {r.included.map((x) => (
                <small key={x}>{x} · included once</small>
              ))}
              {context.sites?.[r.id]?.candidate && (
                <small>
                  Factory candidate · {context.sites[r.id].candidate}
                </small>
              )}
              {context.sites?.[r.id]?.installed && (
                <small>Installed · {context.sites[r.id].installed}</small>
              )}
              {r.fit.match && (
                <>
                  <small>
                    Application · {name(part(r.fit.match.part))} ·{" "}
                    {r.fit.match.source} · {r.fit.match.inspection}
                  </small>
                  {r.fit.match.links.map((l, i) => (
                    <small key={i}>
                      {name(part(l.from))} → {name(part(l.to))} · {l.kind} ·{" "}
                      {l.source}
                      {l.authority === "supplier"
                        ? " · seller only, excluded"
                        : ""}
                    </small>
                  ))}
                </>
              )}
              {r.kind==="required" && <button onClick={()=>compare(r.id)}>Compare replacement parts · {r.slot.title} · {r.slot.place}</button>}
              {!!r.fit.options.length && (
                <label>
                  Replacement at {r.slot.place}
                  <select
                    value={r.fit.selected ?? ""}
                    onChange={(e) =>
                      set({
                        ...selection,
                        choices: {
                          ...selection.choices,
                          [r.id]: e.target.value,
                        },
                      })
                    }
                  >
                    <option value="">Unresolved</option>
                    {r.fit.options.map((id) => (
                      <option key={id} value={id}>
                        {name(part(id))}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {r.coveredBy && <p>Included in {name(part(r.coveredBy))}</p>}
              {(r.fit.reason || r.note) && <p>{r.fit.reason ?? r.note}</p>}
              <div className={s.bar}>
                {r.slot.owners.map((id) => (
                  <button key={id} onClick={() => show(id)}>
                    Step · {plan.tasks.find((t) => t.id === id)?.title}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </details>
      ))}
    </section>}
    </div>
    </>
  );
}

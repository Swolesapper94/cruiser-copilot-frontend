import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronRight, PackageOpen } from "lucide-react";
import { estimateVisit, jobName, type Visit } from "../explorer/estimate";
import {
  previewPart,
  previewRevision,
  type Intent,
} from "../explorer/partComparison";
import { siteKey } from "../explorer/sourcing";
import { amount } from "./EstimatePanel";
import { locationFor } from "./workActions";
import { partDetail } from "../explorer/graph";
import { filterHold } from "./filterSelection";
import s from "./partCompare.module.css";

export type ComparisonControls = {
  commit: (
    scoped: Visit,
    pick: Intent,
    revision: string,
    shared: boolean,
    job?: string,
  ) => boolean;
  undo?: () => void;
  forget: () => void;
};
type Props = {
  input: Visit;
  scoped: Visit;
  asOf: string;
  job?: string;
  initial?: string;
  filterPiece?: string;
  close: () => void;
  review: (section: string) => void;
  controls: ComparisonControls;
};
const origin = {
  genuine: "Genuine Toyota",
  oe: "Documented OE supplier",
  aftermarket: "Aftermarket",
};
const days = (n: number) => (n === 1 ? "1 day" : n + " days");
const time = (min: number | null, signed = false) =>
  min === null ? "On hold" : (signed && min > 0 ? "+" : "") + min + " min";

// Applying a choice removes the preview. The second half of a double click
// can otherwise activate the newly exposed control under the same pointer.
// Consume only a continuation of that gesture, never a new click or keypress.
function ignoreRepeatedClick(event: MouseEvent) {
  if (event.detail > 1) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

export function guardPlanChange() {
  document.addEventListener("click", ignoreRepeatedClick, {
    capture: true,
    once: true,
  });
}

export function PartCompare({
  input,
  scoped,
  asOf,
  job,
  initial,
  filterPiece,
  close,
  review,
  controls,
}: Props) {
  const [stage, show] = useState<{ pick: Intent; revision: string }>();
  const [confirmed, confirm] = useState(false);
  const [failed, fail] = useState(false);
  const [position, select] = useState(initial);
  const heading = useRef<HTMLButtonElement>(null);
  const back = () => {
    show(undefined);
    confirm(false);
    fail(false);
  };
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    // Keep the truck and mode switch stationary. Only move the inspector
    // containing the comparison. The full planner has its own scroll area.
    const inspector = heading.current?.closest("aside");
    if (inspector) inspector.scrollTo({ top: 0 });
    else heading.current?.parentElement?.scrollIntoView({ block: "nearest" });
  }, [stage, position]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      if (stage) back();
      else close();
    }
    document.addEventListener("keydown", key, true);
    return () => document.removeEventListener("keydown", key, true);
  }, [stage, close]);
  const { summary, graph, draft } = estimateVisit(scoped, asOf);
  const revision = previewRevision(input, scoped, asOf);
  const stale = failed || (!!stage && stage.revision !== revision);
  const adding = input !== scoped;
  const ops = summary.operations.filter((o) => !job || o.jobs.includes(job));
  const relevant = draft.sites.filter((r) =>
    ops.some((o) => o.positions.includes(r.slot.id)),
  );
  // Only a job-level comparison may default to the job's primary item.
  // For a picked piece, require a unique, orderable physical position.
  const exact = filterPiece
    ? relevant.filter((r) => r.slot.target === "filter." + filterPiece)
    : undefined;
  const rows = (exact ?? relevant).filter((r) => r.kind === "required");
  const target = job && locationFor(job);
  const row = exact
    ? rows[0]
    : rows.find((r) => r.id === position) ??
      rows.find(
        (r) => target && r.slot.target === target.part + "." + target.component,
      ) ??
      rows[0];
  if (filterPiece && (exact?.length !== 1 || !row)) {
    const hold = filterHold(filterPiece, scoped.work, exact?.length ?? 0, exact?.[0]?.kind);
    return (
      <section aria-label="Part comparison" data-map-compare className={s.panel}>
        <div className={s.bar}>
          <button ref={heading} onClick={close}>
            <ArrowLeft size={16} /> Back
          </button>
          <strong>{partDetail("filter", filterPiece)?.name ?? "Selected filter part"}</strong>
        </div>
        <div className={s.note}>
          <b>{hold.title}</b>
          <p>{hold.reason}</p>
        </div>
        {hold.scope && (
          <button className={s.open} onClick={() => go("Scope")}>
            Check equipment in Scope <ChevronRight size={16} />
          </button>
        )}
      </section>
    );
  }
  const packet = scoped.packet;
  const name = (id: string) => packet.parts.find((p) => p.id === id)?.number;
  const issues = Object.values(graph.plan.holds).filter(
    (h) => h.family === job || (!job && !rows.length),
  );
  const option = (part: string, offer?: string) => {
    if (!row) throw Error("A comparison requires a physical position.");
    return { site: siteKey(row.slot), part, offer };
  };
  function start(pick: Intent) {
    show({ pick, revision });
    confirm(false);
    fail(false);
  }
  function go(section: string) {
    close();
    review(section);
  }
  function finishChange() {
    guardPlanChange();
    close();
  }
  const result =
    stage && !stale ? previewPart(input, scoped, stage.pick, asOf) : undefined;
  const products = stage ? [stage.pick.part] : (row?.fit.options ?? []);
  const match = row?.fit.match;
  const choices = products.map((id) =>
    stage ? result : previewPart(input, scoped, option(id), asOf),
  );
  return (
    <section
      aria-label="Part comparison"
      data-map-compare={job ? true : undefined}
      className={s.panel}
    >
      <div className={s.bar}>
        <button ref={heading} onClick={stage ? back : close}>
          <ArrowLeft size={16} />
          {stage ? "Cancel" : "Back"}
        </button>
        <strong>
          {job
            ? (adding ? "Proposed · " : "In plan · ") + jobName(job)
            : stage
              ? "Preview choice"
              : "Compare parts"}
        </strong>
      </div>
      {row && (
        <div className={s.context}>
          <b>
            {row.slot.title} · {row.slot.place}
          </b>
          <span>
            {row.equipment} ·{" "}
            {stage
              ? "Candidate"
              : row.fit.options.length +
                " product" +
                (row.fit.options.length === 1 ? "" : "s")}
          </span>
        </div>
      )}
      {!stage && products.length > 1 && (
        <div className={s.overview} aria-label="Installed visit totals">
          <div>
            <span>Product</span>
            <span>Visit</span>
            <span>vs B</span>
          </div>
          {choices.map(
            (c) =>
              c && (
                <button
                  key={c.part.id}
                  aria-label={"Review option " + c.part.number}
                  onClick={() => start(option(c.part.id))}
                >
                  <span>
                    {!adding && row.fit.selected === c.part.id && (
                      <Check size={13} />
                    )}
                    {c.part.number} <small>Rev {c.part.revision}</small>
                  </span>
                  <b>{amount(c.summary.total, c.summary.code)}</b>
                  <span>
                    {c.delta
                      ? amount(c.delta.total, c.summary.code, true)
                      : "—"}
                  </span>
                </button>
              ),
          )}
        </div>
      )}
      {!stage && rows.length > 1 && (
        <label>
          Compare another position
          <select
            aria-label="Comparison position"
            value={row.id}
            onChange={(e) => select(e.target.value)}
          >
            {rows.map((r) => (
              <option key={r.id} value={r.id}>
                {r.slot.title} · {r.slot.place}
              </option>
            ))}
          </select>
        </label>
      )}
      {!stage && !products.length && (
        <>
          <div className={s.note}>
            <PackageOpen size={21} />
            <b>
              {job === "intercooler"
                ? "Proposed upgrade · installation on hold"
                : "No verified options"}
            </b>
            {row?.fit.reason && <p>{row.fit.reason}</p>}
            {issues.map((h) => (
              <p key={h.reason}>{h.reason}</p>
            ))}
          </div>
          <button className={s.open} onClick={() => go("Scope")}>
            Check equipment in Scope <ChevronRight size={16} />
          </button>
          <button className={s.open} onClick={() => go("Parts")}>
            Review fitment and evidence <ChevronRight size={16} />
          </button>
        </>
      )}
      {stage && !result && (
        <div role="alert" className={s.note}>
          Inputs or validity changed. Cancel and preview again.
        </div>
      )}
      {(!stage || result) &&
        products.map((id, index) => {
          const c = choices[index];
          if (!c)
            return (
              <p key={id}>Scope changed. Review the application in Parts.</p>
            );
          const {
            part,
            summary: b,
            delta: d,
            line,
            site,
            blocked,
            installation,
          } = c;
          const current = !adding && row.fit.selected === id;
          const sale = b.lines.find((l) => l.ids.includes(row.id));
          const chosen = line?.selected?.offer.id;
          const basis = match?.installations?.find((i) => i.part === id);
          const kit = c.draft.kitResults.find((k) => k.part === site.coveredBy);
          const missing = blocked || installation || b.errors[0]?.reason;
          const group = c.draft.sites.filter(
            (r) => r.id !== row.id && relevant.some((x) => x.id === r.id),
          );
          const offers = line?.candidates ?? [];
          return (
            <article className={s.card} data-current={current} key={id}>
              <div className={s.bar}>
                <b>
                  {part.origin ? origin[part.origin.kind] : "Origin unknown"}
                </b>
                {current && (
                  <span className={s.chip}>
                    <Check size={12} />
                    Current
                  </span>
                )}
              </div>
              <div>
                {part.brand} · {part.number} · Rev {part.revision}
              </div>
              <span className={s.caption}>
                {part.purpose
                  ? part.purpose.kind === "upgrade"
                    ? "Upgrade"
                    : "Standard replacement"
                  : "Purpose unclassified"}{" "}
                ·{" "}
                {blocked
                  ? "On hold"
                  : installation
                    ? "Check installation"
                    : "Application matched"}
              </span>
              <div className={s.price}>
                <div>
                  <span>Installed visit</span>
                  <strong>{amount(b.total, b.code)}</strong>
                </div>
                <div>
                  <span>Change vs B</span>
                  <strong>{amount(d?.total ?? null, b.code, true)}</strong>
                </div>
              </div>
              <div className={s.detail}>
                {sale && !sale.kit && (
                  <>Item {amount(sale.amount, b.code)} · </>
                )}
                Labor change {time(d?.minutes ?? null, true)} /{" "}
                {amount(d?.charge ?? null, b.laborCode, true)}
              </div>
              {stage && !installation && (
                <div className={s.detail}>
                  Parts {amount(b.parts, b.code)} · Labor{" "}
                  {amount(b.charge, b.laborCode)} · {time(b.minutes)}
                  {b.savedMinutes !== null &&
                    b.savedMinutes > 0 &&
                    " · " + time(b.savedMinutes) + " shared"}
                </div>
              )}
              {c.conflict && <p className={s.note}>{c.conflict}</p>}
              {missing && (
                <button
                  className={s.note}
                  onClick={() =>
                    go(blocked || installation ? "Parts" : b.errors[0].section)
                  }
                >
                  {missing} <ChevronRight size={15} />
                </button>
              )}
              {stage && b.errors.length > 1 && (
                <details>
                  <summary>Check all holds ({b.errors.length})</summary>
                  {b.errors.map((e, i) => (
                    <button key={i} onClick={() => go(e.section)}>
                      {e.section} · {e.reason}
                    </button>
                  ))}
                </details>
              )}
              {line?.selected && (
                <div className={s.detail}>
                  {line.selected.availability} ·{" "}
                  {line.selected.offer.leadDays === null
                    ? "Lead time unknown"
                    : days(line.selected.offer.leadDays)}{" "}
                  · {line.selected.packs} × {line.selected.offer.pack} pack
                </div>
              )}
              {stage && !blocked && (
                <>
                  {!!c.changedSites.length && (
                    <label className={s.note}>
                      <input
                        type="checkbox"
                        checked={confirmed}
                        onChange={(e) => confirm(e.target.checked)}
                      />{" "}
                      Change the shared offer also at{" "}
                      {c.changedSites.join(", ")}
                    </label>
                  )}
                  <button
                    className={s.primary}
                    disabled={
                      !c.changed || (!!c.changedSites.length && !confirmed)
                    }
                    onClick={() => {
                      if (
                        controls.commit(
                          scoped,
                          stage.pick,
                          stage.revision,
                          confirmed,
                          adding ? job : undefined,
                        )
                      )
                        finishChange();
                      else fail(true);
                    }}
                  >
                    {!c.changed
                      ? "Already selected"
                      : adding
                        ? "Add " + jobName(job!) + " and apply"
                        : b.total === null
                          ? "Apply to plan · on hold"
                          : "Apply to plan"}
                  </button>
                </>
              )}
              {stage &&
                current &&
                !stage.pick.offer &&
                row.fit.options.length > 1 && (
                  <button
                    className={s.open}
                    onClick={() => {
                      if (
                        controls.commit(
                          scoped,
                          { site: site.id, part: "" },
                          stage.revision,
                          false,
                        )
                      )
                        finishChange();
                      else fail(true);
                    }}
                  >
                    Remove choice · keep work on hold
                  </button>
                )}
              {!stage && (
                <button className={s.primary} onClick={() => start(option(id))}>
                  {blocked
                    ? "Inspect hold"
                    : current
                      ? "Review current"
                      : "Preview"}{" "}
                  · {part.number}
                </button>
              )}
              {!!offers.length && (
                <details open={!!stage}>
                  <summary>Supplier offers ({offers.length})</summary>
                  {offers.map((q) => (
                    <div key={q.offer.id} className={s.offer}>
                      <b>
                        {q.offer.supplier} · {q.offer.sku}
                        {chosen === q.offer.id ? " · Selected" : ""}
                      </b>
                      <span>
                        {q.availability} · {q.offer.available ?? "?"} in stock ·{" "}
                        {q.offer.leadDays === null
                          ? "Lead unknown"
                          : days(q.offer.leadDays)}
                      </span>
                      <span>
                        {q.packs} × {q.offer.pack} · Minimum{" "}
                        {q.offer.minimumPacks} packs · {q.spare} spare
                      </span>
                      <span>
                        {q.offer.observed} →{" "}
                        {q.offer.validThrough ?? "Expiry unknown"} ·{" "}
                        {q.offer.source}
                      </span>
                      {q.priceHold ? (
                        <span>{q.priceHold}</span>
                      ) : (
                        (!stage || chosen !== q.offer.id) && (
                          <button
                            className={s.open}
                            onClick={() => start(option(id, q.offer.id))}
                          >
                            Preview offer · {q.offer.sku}
                          </button>
                        )
                      )}
                    </div>
                  ))}
                </details>
              )}
              {!offers.length && !kit && !blocked && (
                <button className={s.open} onClick={() => go("Parts")}>
                  Review missing offers in Parts
                </button>
              )}
              <details>
                <summary>Fit, contents and supporting work</summary>
                {match && (
                  <>
                    <p>
                      {match.model} · {match.market} · {match.engine} ·{" "}
                      {match.transmission} · {match.catalog} · {match.from} to{" "}
                      {match.to}
                    </p>
                    <p>
                      {match.authority} · {match.source} · Inspection{" "}
                      {match.inspection}
                    </p>
                    {match.links
                      .filter((l) => l.authority !== "supplier")
                      .map((l, i) => (
                        <p key={i}>
                          {name(l.from)} → {name(l.to)} · {l.kind} ·{" "}
                          {l.authority} · {l.source}
                        </p>
                      ))}
                  </>
                )}
                <p>Product · {part.source}</p>
                {part.origin && (
                  <p>
                    Origin · {part.origin.authority} · {part.origin.source}
                  </p>
                )}
                {part.purpose && (
                  <p>
                    Purpose · {part.purpose.authority} · {part.purpose.source}
                  </p>
                )}
                {basis && (
                  <p>
                    {basis.kind === "same"
                      ? "Same hardware, procedure and labor"
                      : "Additional work needed"}{" "}
                    · {basis.source}
                  </p>
                )}
                {site.included.map((x) => (
                  <p key={x}>Included · {x}</p>
                ))}
                {kit && (
                  <p>
                    {kit.quantity} × {name(kit.part)} ·{" "}
                    {packet.kits
                      .find((k) => k.part === kit.part)
                      ?.contents.map((x) => x.quantity + " × " + name(x.part))
                      .join(", ")}{" "}
                    · {kit.allocations.length} allocated ·{" "}
                    {kit.extras
                      .map((x) => x.quantity + " spare " + name(x.part))
                      .join(", ")}
                  </p>
                )}
                {group.map((r) => (
                  <p key={r.id}>
                    {r.slot.title} · {r.slot.place} · {r.kind}
                    {r.coveredBy ? " · " + name(r.coveredBy) : ""}
                  </p>
                ))}
                <button className={s.open} onClick={() => go("Parts")}>
                  Review evidence in Parts
                </button>
              </details>
            </article>
          );
        })}
      <small>
        Customer totals for the whole visit. Availability, service and ordering
        are separate. No changes until applied.
      </small>
    </section>
  );
}

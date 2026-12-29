import { History, ShieldCheck } from "lucide-react";
import { type Estimate, jobName, type Visit } from "../explorer/estimate";
import { type Draft } from "../explorer/sourcing";
import { type MapDesk, actionsFor } from "../garage/workActions";
import { atSite, holderSite } from "./positionHistory";
import { comparison, within } from "./record";
import { reviewHistory } from "../explorer/recalls";
import graph from "../explorer/vehicle.json";
import { destination } from "../explorer/graph";
import s from "./siteInspector.module.css";

function identify(desk: MapDesk) {
  const { part, component, cylinder } = desk.site;
  if (!part) return;
  const target = part + (component ? "." + component : "");
  const mapped = Object.hasOwn(graph.links, target);
  const holder = target === "injectors.holder";
  const site =
    holder && cylinder && cylinder >= 1 && cylinder <= 6
      ? holderSite(cylinder)
      : undefined;
  return {
    target,
    site,
    mapped,
    holder,
    label:
      (site ? "C" + cylinder + " · " : "") +
      (mapped ? destination(target).name : "Unmapped location"),
  };
}
export function SiteInspector({
  desk,
  input,
  value,
  draft,
  temporary,
}: {
  desk: MapDesk;
  input: Visit;
  value: Estimate;
  draft: Draft;
  temporary?: string;
}) {
  const location = identify(desk);
  if (!location || !desk.records) return null;
  const { target, site, mapped, label, holder } = location;
  const truck = value.synthetic ? undefined : desk.records.truck;
  const built = truck && site ? atSite(truck, site, "factory") : undefined;
  const installed = truck && site ? atSite(truck, site) : undefined;
  const direct =
    truck && mapped && !holder ? comparison(truck, target) : undefined;
  const info = (id: string, date?: string, source?: string) =>
    [id, date, source].filter(Boolean).join(" · ");
  const build = built?.conflict
    ? "Conflicting factory evidence"
    : built?.last
      ? info(built.last.original, built.last.date, built.last.source)
      : direct?.built
        ? info(direct.built.part!, direct.built.date, direct.built.source)
        : direct?.ambiguous &&
            truck?.entries.some(
              (e) => e.kind === "factory" && e.targets[0] === target,
            )
          ? "Conflicting factory evidence"
          : "Build unverified";
  const fitted = installed?.last
    ? info(
        installed.status + " · " + installed.last.original,
        installed.last.date,
        installed.last.source,
      )
    : installed?.conflict
      ? "Conflicting"
      : direct?.actual
        ? info(
            (direct.actual.kind === "removed" ? "Removed" : "Verified") +
              " · " +
              direct.actual.part,
            direct.actual.date,
            direct.actual.source,
          )
        : direct?.ambiguous &&
            truck?.entries.some(
              (e) =>
                ["removed", "fitted"].includes(e.kind) &&
                e.targets[0] === target,
            )
          ? "Conflicting"
          : "Unknown";
  const work = truck?.entries
    .filter(
      (e) =>
        e.kind === "service" &&
        within(e, target) &&
        e.targets[0] === target &&
        e.site === site &&
        (!holder || site),
    )
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))[0];
  const jobs = actionsFor(desk.site).filter(
    (id) =>
      value.jobs.includes(id) && (desk.site.part !== "injectors" || !!site),
  );
  const intake = target === "turbo.intake",
    kit = intake && input.work.intercooler ? input.work.chargeKit : undefined;
  const purchase = draft.sites.find((row) =>
    site
      ? row.id === "injectors.holder@C" + desk.site.cylinder
      : !holder && row.slot.target === target,
  );
  const product = input.packet.parts.find(
    (p) => p.id === purchase?.fit.selected,
  );
  const preview =
    intake && desk.preview && !desk.preview.planned ? desk.preview : undefined;
  const reviews = reviewHistory(truck);
  const open = (recalls = false) =>
    desk.records?.open(mapped ? target : "", site, recalls);
  return (
    <details key={target + site} className={s.facts}>
      <summary>
        <History size={16} />
        <span>{label}</span>
        <small>Evidence</small>
      </summary>
      <section aria-label="Location evidence">
        {value.synthetic ? (
          <p>Exercise only · Private records hidden</p>
        ) : !truck ? (
          <p>No active vehicle record</p>
        ) : (
          desk.records.warning && <p role="alert">{desk.records.warning}</p>
        )}
        {(!mapped || (holder && !site)) && (
          <p>Position unmapped · Select an exact location.</p>
        )}
        <h5>As built</h5>
        <strong>{build}</strong>
        <p>
          Catalog reference only · Jan 1992 · Japan · HDJ81V-RNPEX · 1HD-T
          automatic · 791140
        </p>
        <h5>As maintained</h5>
        <strong>{fitted}</strong>
        {intake && (
          <p>Kit fitment unverified · Intake evidence covers the pipe only.</p>
        )}
        {work ? (
          <p>Recorded work · {info(work.title, work.date, work.source)}</p>
        ) : (
          <p>No work recorded here</p>
        )}
        <h5>As planned · B</h5>
        <strong>
          {jobs.map(jobName).join(", ") || "No selected work here"}
        </strong>
        {!!jobs.length && (
          <>
            {intake ? (
              <p>
                Proposed · {input.work.chargeRoute ?? "Route unknown"} ·{" "}
                {kit?.sku ?? "Kit unknown"} ·{" "}
                {kit?.revision ?? "Revision unverified"}. Check application,
                clearances and support.
              </p>
            ) : product ? (
              <p>
                Proposed · {product.number} · {product.revision}
              </p>
            ) : (
              <p>Confirm exact equipment and service evidence.</p>
            )}
            {!!value.errors.length && (
              <p>Visit hold · {value.errors[0].reason}</p>
            )}
          </>
        )}
        {(temporary || preview) && (
          <p>
            Temporary preview · {preview?.sku ?? preview?.route ?? temporary} ·
            No change to B
          </p>
        )}
        {!value.synthetic && (
          <>
            <button type="button" onClick={() => open()}>
              Open location history
            </button>
            <h5>Vehicle recalls</h5>
            <p>
              {reviews.state} · {reviews.next}
            </p>
            <button type="button" onClick={() => open(true)}>
              <ShieldCheck size={16} />
              Review recalls
            </button>
          </>
        )}
      </section>
    </details>
  );
}

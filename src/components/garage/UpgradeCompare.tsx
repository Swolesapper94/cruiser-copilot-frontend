import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Check, FlaskConical } from "lucide-react";
import type { Estimate, Visit } from "../explorer/estimate";
import type { MountPreview } from "../explorer/kitModel";
import {
  checkGap,
  catalog,
  topSku,
  frontSku,
  demoSku,
  items,
  warnings,
  frontWarnings,
  type KitChoice,
  type ItemId,
} from "../explorer/intercooler";
import { exampleBench, exampleKit } from "../explorer/estimateExample";
import { previewRevision } from "../explorer/partComparison";
import type { ServiceInput } from "../explorer/servicePlan";
import {
  compareBench,
  kitBench,
  previewUpgrade,
  type Route,
} from "../explorer/upgradeComparison";
import { amount } from "./EstimatePanel";
import s from "./upgrade.module.css";

type Props = {
  input: Visit;
  current: Estimate;
  candidate: (work: ServiceInput) => Visit;
  asOf: string;
  issueDay: () => string;
  bench: boolean;
  initial?: ItemId;
  highlight: (preview?: MountPreview) => void;
  close: () => void;
  commit: (work: ServiceInput) => void;
};

const minutes = (n?: number | null, signed = false) =>
  n == null ? "On hold" : (signed && n > 0 ? "+" : "") + n + " min";

function Measurements({
  route,
  bench,
  proposed,
  asOf,
}: Pick<Props, "bench" | "asOf"> & { route: Route; proposed: Visit }) {
  const test = bench ? exampleBench() : kitBench(proposed, asOf);
  const rows = compareBench(
    route,
    asOf,
    test?.basis,
    test?.before,
    test?.after,
  );
  const matched = rows.some((r) => r.pair);
  return (
    <section aria-label="Performance comparison" className={s.performance}>
      <div className={s.caption}>
        <strong>
          {matched
            ? bench
              ? "Fictional bench"
              : "Reviewed pair"
            : "Performance"}
        </strong>
        {matched && test && (
          <span>
            <FlaskConical size={13} /> {test.before.rpm.toLocaleString("en-US")}{" "}
            rpm
          </span>
        )}
      </div>
      {matched && (
        <div className={s.legend}>
          <span>Baseline</span>
          <span>Proposed</span>
          <span>Change</span>
        </div>
      )}
      {rows.map(({ key, label, unit, pair, reason }) => {
        // Stable scales across route switches, with a separate axis per unit.
        const scale = Math.max(
          { power: 150, torque: 350, flow: 120 }[key],
          pair?.before ?? 0,
          pair?.after ?? 0,
        );
        return (
          <div key={key} className={s.metric} data-channel={key}>
            <div className={s.caption}>
              <span>
                {label} <small>({unit})</small>
              </span>
              <b>
                {pair
                  ? (pair.change > 0 ? "+" : "") + pair.change + " " + unit
                  : "Unknown"}
              </b>
            </div>
            {pair
              ? [pair.before, pair.after].map((value, i) => (
                  <div key={i} className={s.reading}>
                    <span aria-hidden="true">
                      <i style={{ width: (100 * value) / scale + "%" }} />
                    </span>
                    <span>
                      <span className={s.sr}>
                        {i ? "Proposed" : "Baseline"}{" "}
                      </span>
                      {value} {unit}
                    </span>
                  </div>
                ))
              : matched && <p>{reason}</p>}
          </div>
        );
      })}
      {matched && test ? (
        <details>
          <summary>Test basis &amp; measurement points</summary>
          <p>
            {test.after.source} · {test.after.configuration} ·{" "}
            {test.after.kitRevision}. {test.after.method} · {test.after.load} ·{" "}
            {test.after.conditions}. Measured and valid on {test.after.date}.
          </p>
          {rows.map(
            (r) =>
              r.pair && (
                <p key={r.key}>
                  {r.label} · {r.pair.point}
                </p>
              ),
          )}
          {bench && (
            <p>
              Training values only. Neither this truck nor a real kit was
              tested.
            </p>
          )}
        </details>
      ) : (
        <p>
          {rows[0].reason} Match the configuration, kit and test conditions
          first.
        </p>
      )}
    </section>
  );
}

export function UpgradeCompare({
  input,
  current,
  candidate,
  asOf,
  issueDay,
  bench,
  highlight,
  initial,
  close,
  commit,
}: Props) {
  const [route, choose] = useState<Route>(
    input.work.intercooler ? (input.work.chargeRoute ?? "unknown") : "unknown",
  );
  const [revision] = useState(() => previewRevision(input, input, asOf));
  const stale = revision !== previewRevision(input, input, asOf);
  const header = useRef<HTMLButtonElement>(null);
  const applied = useRef(false);
  useEffect(() => {
    header.current?.focus({ preventScroll: true });
    header.current?.closest("aside")?.scrollTo({ top: 0 });
  }, []);
  const training = bench && !!current.synthetic;
  const [kit, setKit] = useState<KitChoice | undefined>(input.work.chargeKit);
  const [item, select] = useState<ItemId>(initial ?? "core");
  const [conflict, warn] = useState<string>();
  const [warning, flag] = useState<string>();
  const [detail, zoom] = useState(false);
  const [section, show] = useState<"Cost" | "Components" | "Checks">(
    initial ? "Components" : "Cost",
  );
  const focus = useRef<HTMLButtonElement>(null);
  const [picked, signal] = useState(0);
  const pick = useCallback((id: ItemId) => {
    select(id);
    warn(undefined);
    show("Components");
    signal((n) => n + 1);
  }, []);
  useEffect(() => {
    if (picked) focus.current?.focus();
  }, [picked]);
  const sku = kit?.sku;
  const demo = sku === demoSku;
  const study = input.packet.chargeStudy;
  const hpd: KitChoice =
    study?.sku === topSku && !current.synthetic
      ? { sku: topSku, revision: study.revision, study }
      : { sku: topSku, revision: null };
  function change(r: Route, next?: KitChoice) {
    choose(r);
    setKit(next);
    select("core");
    warn(undefined);
    show("Cost");
  }
  // Retire the previous route's geometry before the next frame or input.
  useLayoutEffect(() => {
    highlight(
      stale
        ? undefined
        : {
            route,
            sku,
            item: section === "Cost" ? undefined : item,
            conflict,
            pick,
            detail,
          },
    );
    return () => highlight();
  }, [highlight, route, stale, sku, item, conflict, pick, section, detail]);
  useEffect(() => {
    function dismiss(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      close();
    }
    document.addEventListener("keydown", dismiss, true);
    return () => document.removeEventListener("keydown", dismiss, true);
  }, [close]);
  const work = {
    ...input.work,
    intercooler: true,
    chargeRoute: route,
    chargeKit: kit,
  };
  const proposed = candidate(work);
  const { installed, subtotal, delta, holds, conflicts, targets } =
    previewUpgrade(input, proposed, asOf);
  const same =
    input.work.intercooler &&
    input.work.chargeRoute === route &&
    JSON.stringify(input.work.chargeKit) === JSON.stringify(kit);
  const front = route === "front";
  const rows = front ? items.slice(0, 1) : items;
  const selected = rows.find((i) => i[0] === item) ?? rows[0];
  const outdated = !!kit?.study && !subtotal;
  const reviewed = outdated ? undefined : kit?.study;
  const line = reviewed?.items.find((i) => i.id === item);
  function clearanceText(id: ItemId) {
    const result = checkGap(reviewed, id);
    return result.mm === null
      ? "Unverified"
      : result.state + " · " + Number(result.mm.toFixed(2)) + " mm";
  }
  const checks = front ? frontWarnings : warnings;
  const source = sku && sku !== demoSku ? catalog[sku] : undefined;
  const valid = installed ?? subtotal;
  const held = "On hold";
  const cost = (value: Estimate | null, key: "parts" | "charge" | "total") =>
    value
      ? amount(value[key], key === "charge" ? value.laborCode : value.code)
      : held;
  const live = current.jobs.length ? current : null;
  return (
    <section
      aria-label="Part comparison"
      data-map-compare="true"
      className={s.upgrade}
    >
      <div className={s.title}>
        <button ref={header} onClick={close}>
          <ArrowLeft size={16} /> Cancel
        </button>
        <strong>Intercooler</strong>
      </div>
      {stale ? (
        <p role="alert">Visit changed. Close and compare again.</p>
      ) : (
        <>
          <div role="group" aria-label="Proposed mount" className={s.routes}>
            <button
              aria-pressed={route === "unknown"}
              onClick={() => {
                zoom(false);
                change("unknown");
              }}
            >
              Factory reference
            </button>
            {(["front", "top"] as const).map((r) => (
              <button
                key={r}
                aria-pressed={route === r}
                onClick={() => {
                  if (route !== r)
                    change(
                      r,
                      r === "front"
                        ? { sku: frontSku, revision: null }
                        : training && !kit
                          ? undefined
                          : hpd,
                    );
                }}
              >
                {route === r && <Check size={16} />}{" "}
                {r === "front" ? "Front mount" : "Top mount"}
              </button>
            ))}
          </div>
          {route === "top" && (
            <div className={s.products}>
              {training && (
                <button aria-pressed={!kit} onClick={() => change(route)}>
                  Route only
                </button>
              )}
              <button
                aria-pressed={sku === topSku}
                onClick={() => change(route, hpd)}
              >
                HPD IK-801HZ-T
              </button>
              {training && (
                <button
                  aria-pressed={demo}
                  onClick={() => change(route, exampleKit("unknown"))}
                >
                  Fictional kit
                </button>
              )}
            </div>
          )}
          {kit && (
            <>
              <div className={s.catalog}>
                <div className={s.caption}>
                  <strong>
                    {demo
                      ? "Exercise · " + kit.sku
                      : front
                        ? "HPD " + frontSku
                        : "1HD-T · Top mount"}
                  </strong>
                  <button onClick={() => zoom(!detail)} aria-pressed={detail}>
                    {detail ? "Whole view" : "Close-up"}
                  </button>
                </div>
                <p>
                  {demo
                    ? "Fictional package · training only"
                    : source?.core.join(" × ") + " mm core"}{" "}
                  · {kit.revision ?? "Revision unknown"}
                </p>
                {front && (
                  <p>Front envelope only · Check automatic cooler option.</p>
                )}
                <p>
                  Proposed · {front ? "Amber overlay" : "Schematic placement"} ·
                  Clearance unverified
                </p>
                {source && (
                  <a href={source.url} rel="noreferrer" target="_blank">
                    HPD catalog · {source.checked}
                  </a>
                )}
              </div>
              {demo && (
                <div className={s.products} aria-label="Intake access">
                  {(["unknown", "separate", "shared"] as const).map((m) => (
                    <button
                      key={m}
                      aria-pressed={kit.exercise === m}
                      onClick={() => setKit(exampleKit(m))}
                    >
                      {m === "unknown"
                        ? "Unresolved"
                        : m === "shared"
                          ? "Shared access"
                          : "Separate access"}
                    </button>
                  ))}
                </div>
              )}
              <div className={s.products} aria-label="Review proposal">
                {(["Cost", "Components", "Checks"] as const).map((group) => (
                  <button
                    key={group}
                    aria-pressed={section === group}
                    onClick={() => {
                      show(group);
                      warn(undefined);
                      flag(undefined);
                    }}
                  >
                    {group}
                  </button>
                ))}
              </div>
              {section === "Components" && (
                <section
                  className={s.components}
                  aria-label="Proposed components"
                >
                  <div className={s.component}>
                    <strong>{front ? "Front core" : selected[1]}</strong>
                    <p>
                      {front ? "Cooling stack" : selected[2]} · {selected[3]}
                    </p>
                    <p>
                      {front
                        ? "450 × 300 × 76 mm envelope. Routing and supports unknown."
                        : demo
                          ? "Fictional part group · " + line?.part
                          : selected[4]}
                    </p>
                    <p>
                      Qty {line?.quantity ?? "unverified"} ·{" "}
                      {line
                        ? line.included
                          ? "Included once in kit"
                          : "Additional part"
                        : item === "hardware" || item === "wiring" || front
                          ? "Inclusion unknown"
                          : "Catalog feature · confirm contents"}
                    </p>
                    <p>
                      Needs {front ? "stack survey" : selected[5]} ·{" "}
                      {valid?.parts != null
                        ? "See Parts for coverage"
                        : "Price on hold"}
                    </p>
                    <p>
                      {reviewed?.instructions ??
                        "Installation instructions needed"}{" "}
                      ·{" "}
                      {item === "adaptor" || item === "pipe"
                        ? "Review original pipe and refit gasket."
                        : "Verify mounting and access."}
                    </p>
                  </div>
                  <div className={s.list}>
                    {rows.map(([id, label]) => (
                      <button
                        key={id}
                        ref={id === item ? focus : undefined}
                        aria-pressed={id === item}
                        onClick={() => pick(id)}
                      >
                        {front ? "Front core" : label}
                      </button>
                    ))}
                  </div>
                </section>
              )}
              {section === "Checks" && (
                <div className={s.checks}>
                  <p>
                    Choose a pair to highlight both sides.{" "}
                    {reviewed?.gaps?.length
                      ? "Only documented pairs have a margin."
                      : "No measured clearance or documented movement limits."}
                  </p>
                  {checks.map(([id, anchor, label, missing]) => (
                    <button
                      key={label}
                      aria-pressed={
                        warning === label && item === id && conflict === anchor
                      }
                      onClick={() => {
                        select(id);
                        warn(anchor);
                        flag(label);
                      }}
                    >
                      <strong>{label}</strong> · {clearanceText(id)}
                      <br />
                      {missing}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
          <div aria-live="polite" className={s.summary}>
            <p>
              {route === "unknown"
                ? "Choose a mount to preview clearance checks."
                : targets.includes("bonnet.panel")
                  ? "Check hood, duct and intake clearance."
                  : "Check grille, condenser and radiator clearance."}
            </p>

            <table aria-label="Installed customer estimate">
              <thead>
                <tr>
                  <th scope="col">Visit cost</th>
                  <th scope="col">Current plan</th>
                  <th scope="col">Preview</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Parts</th>
                  <td>{cost(live, "parts")}</td>
                  <td>{cost(valid, "parts")}</td>
                </tr>
                <tr>
                  <th scope="row">Labor</th>
                  <td>{cost(live, "charge")}</td>
                  <td>{cost(valid, "charge")}</td>
                </tr>
                <tr>
                  <th scope="row">Time</th>
                  <td>{minutes(live?.minutes)}</td>
                  <td>{minutes(valid?.minutes)}</td>
                </tr>
                <tr>
                  <th scope="row">Total</th>
                  <td>{live ? cost(live, "total") : "Empty"}</td>
                  <td>{cost(installed, "total")}</td>
                </tr>
              </tbody>
            </table>
            <div className={s.caption}>
              <span>Change vs. current plan</span>
              <b>
                {delta
                  ? amount(delta.total, current.code, true) +
                    " · " +
                    minutes(delta.minutes, true)
                  : held}
              </b>
            </div>
            <p className={s.hold}>
              {installed
                ? "Draft only · physical fitment and installation remain on hold."
                : (subtotal?.errors[0]?.reason ??
                  "Proposal only · Kit fitment, parts pricing and installation time unverified.")}
              {demo &&
                kit?.exercise === "shared" &&
                installed &&
                " 10 min opening + 10 min closure counted once."}
              {demo && " Base pipe and refit gasket retained."}
            </p>
            {outdated && (
              <p role="alert">
                Kit evidence changed or expired. Review the sourcing packet and
                reselect the kit.
              </p>
            )}
            {conflicts.map((reason) => (
              <p key={reason}>{reason}</p>
            ))}
          </div>
          <button
            className={s.apply}
            disabled={
              outdated ||
              !!input.context.mismatch ||
              route === "unknown" ||
              same
            }
            onClick={() => {
              if (
                applied.current ||
                revision !== previewRevision(input, input, issueDay())
              ) {
                close();
                return;
              }
              const refreshed = candidate(work);
              if (
                previewRevision(input, refreshed, issueDay()) !==
                previewRevision(input, proposed, asOf)
              ) {
                close();
                return;
              }
              applied.current = true;
              commit(work);
            }}
          >
            {same
              ? "Already in plan"
              : input.work.intercooler
                ? "Update proposed route"
                : "Add proposal to plan"}
          </button>
          <Measurements
            route={route}
            proposed={proposed}
            bench={training && !kit}
            asOf={asOf}
          />
          <details>
            <summary>
              Fitment &amp; installation checks ({holds.length})
            </summary>
            {holds.map((h) => (
              <p key={h.reason}>
                <b>{h.needs}</b> · {h.reason}
              </p>
            ))}
          </details>
        </>
      )}
    </section>
  );
}

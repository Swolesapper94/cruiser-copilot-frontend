import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, FlaskConical } from "lucide-react";
import type { Estimate, Visit } from "../explorer/estimate";
import { exampleBench } from "../explorer/estimateExample";
import { previewRevision } from "../explorer/partComparison";
import type { ServiceInput } from "../explorer/servicePlan";
import {
  compareBench,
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
  highlight: (route: Route) => void;
  close: () => void;
  commit: (work: ServiceInput) => void;
};

const minutes = (n?: number | null, signed = false) =>
  n == null ? "On hold" : (signed && n > 0 ? "+" : "") + n + " min";

function Measurements({
  route,
  bench,
  asOf,
}: Pick<Props, "bench" | "asOf"> & { route: Route }) {
  const test = bench ? exampleBench() : undefined;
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
        <strong>{matched ? "Fictional bench" : "Performance"}</strong>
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
        const scale = { power: 150, torque: 350, flow: 120 }[key];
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
          <p>
            Training values only. Neither this truck nor a real kit was tested.
          </p>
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
  useEffect(() => {
    highlight(stale ? "unknown" : route);
    return () => highlight("unknown");
  }, [highlight, route, stale]);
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
  const work = { ...input.work, intercooler: true, chargeRoute: route };
  const { installed, delta, holds, conflicts, targets } = previewUpgrade(
    input,
    candidate(work),
    asOf,
  );
  const same = input.work.intercooler && input.work.chargeRoute === route;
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
            {(["front", "top"] as const).map((r) => (
              <button
                key={r}
                aria-pressed={route === r}
                onClick={() => choose(r)}
              >
                {route === r && <Check size={16} />}{" "}
                {r === "front" ? "Front mount" : "Top mount"}
              </button>
            ))}
          </div>
          <div aria-live="polite" className={s.summary}>
            <p>
              {route === "unknown"
                ? "Choose a mount to preview clearance checks."
                : targets.includes("bonnet.panel")
                  ? "Check hood, duct and intake clearance."
                  : "Check grille, condenser and radiator clearance."}
            </p>
            <Measurements
              route={route}
              bench={bench && !!current.synthetic}
              asOf={asOf}
            />
            <table aria-label="Installed customer estimate">
              <thead>
                <tr>
                  <th scope="col">Installed</th>
                  <th scope="col">Current plan</th>
                  <th scope="col">Preview</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Parts</th>
                  <td>{cost(live, "parts")}</td>
                  <td>{cost(installed, "parts")}</td>
                </tr>
                <tr>
                  <th scope="row">Labor</th>
                  <td>{cost(live, "charge")}</td>
                  <td>{cost(installed, "charge")}</td>
                </tr>
                <tr>
                  <th scope="row">Time</th>
                  <td>{minutes(live?.minutes)}</td>
                  <td>{minutes(installed?.minutes)}</td>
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
              Proposal only · Kit fitment, parts pricing and installation time
              unverified.
            </p>
            {conflicts.map((reason) => (
              <p key={reason}>{reason}</p>
            ))}
          </div>
          <button
            className={s.apply}
            disabled={!!input.context.mismatch || route === "unknown" || same}
            onClick={() => {
              if (
                applied.current ||
                revision !== previewRevision(input, input, issueDay())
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

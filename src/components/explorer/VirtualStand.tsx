import { useState } from "react";
import { Gauge, BookOpen, Network } from "lucide-react";
import type { Profile } from "./fuelBook";
import type { BenchRow, PumpBook } from "./pumpBench";
import {
  standReading,
  isolatedReading,
  type DialReading,
} from "./standReadings";
import {
  standFaults,
  measure,
  evidence,
  pointLabel,
  sourceName,
} from "./pumpBench";
import { simulations, firing } from "./engineCycle";
import { eventFor, type Run } from "./instrumentSignals";
import s from "./stand.module.css";
export type StandControls = {
  change: (fault: string) => void;
  select: () => void;
};
const display = (x: number) =>
  Number(x.toFixed(3)).toLocaleString("en-US", { maximumFractionDigits: 3 });
export function VirtualStand({
  run,
  controls,
  inspect,
  check,
}: {
  run: Run;
  controls: StandControls;
  inspect: (t: string, n: number, time?: number) => void;
  check: (id: string, target: string) => void;
}) {
  const result = standReading(run);
  const [outlet, choose] = useState(1);
  if (!result)
    return (
      <div className={s.desk}>
        <button onClick={controls.select}>
          <Gauge size={16} />
          Virtual pump bench
        </button>
      </div>
    );
  const { b, value, midpoint } = result;
  const row = b.row,
    item = evidence.tests[row.test];
  return (
    <div role="group" className={s.desk} aria-label="Virtual pump bench">
      <div className={s.line}>
        <strong>Virtual pump bench</strong>
        <span>Simulation</span>
      </div>
      <small>
        {sourceName(row)} · {row.variant} · {row.location}
      </small>
      <p>
        {item.label} · {pointLabel(row)}
        {row.lever ? " · " + row.lever : ""}
        {row.condition ? " · " + row.condition : ""}
      </p>
      <label>
        Bench fault
        <select
          value={run.fault}
          onChange={(e) => controls.change(e.target.value)}
        >
          <option value="">Healthy reference</option>
          {simulations
            .filter((x) => standFaults(b).includes(x.mode))
            .map((x) => (
              <option key={x.mode} value={x.mode}>
                {x.label}
              </option>
            ))}
        </select>
      </label>
      <ReferenceDial row={row} reading={result} />
      {b.channel === "delivery" && (
        <>
          <div className={s.outlets} role="group" aria-label="Outlet sequence">
            {firing.map((i) => (
              <button
                aria-label={"Inspect outlet " + i}
                aria-pressed={outlet === i}
                key={i}
                onClick={() => {
                  choose(i);
                  const e = eventFor("Delivery", i, run);
                  inspect(e.target, i, e.time);
                }}
              >
                {i}
              </button>
            ))}
          </div>
          <small>
            Outlet {outlet} · same modeled charge on all six.{" "}
            {row.max_variation_cc != null
              ? "Factory variation limit " + row.max_variation_cc + " cc. "
              : ""}
            Individual spread is unmeasured.
          </small>
        </>
      )}
      <small>
        {run.fault === "membrane-leak"
          ? "Using the same series at zero signal under matching conditions. "
          : ""}
        {run.fault === "speed-control" && value === midpoint
          ? "The governor has not reached cutback here. "
          : ""}
        Fault readings use relative model movement. No bench measurement or
        service authorization.
      </small>
      <div className={s.buttons}>
        <button onClick={controls.select}>
          <BookOpen size={15} />
          Test point
        </button>
        {"check" in item && (
          <button onClick={() => check(item.check, item.part)}>
            <Network size={15} />
            Related test
          </button>
        )}
      </div>
      {run.fault && (
        <button onClick={() => controls.change("")}>Restore reference</button>
      )}
    </div>
  );
}

function ReferenceDial({
  row,
  reading,
}: {
  row: BenchRow;
  reading: DialReading;
}) {
  const { value, status, diff, lo, hi, scale, midpoint } = reading;
  const percent = (v: number) => (100 * v) / scale + "%";
  const unit = row.unit;
  return (
    <div className={s.dial} aria-live="polite">
      <div className={s.line}>
        <strong>
          {display(value)} {unit}
        </strong>
        <span data-alert={diff !== 0}>{status}</span>
      </div>
      <div className={s.track} aria-hidden="true">
        <div style={{ left: percent(lo), width: percent(hi - lo) }} />
        <i style={{ left: percent(value) }} />
      </div>
      <p>Factory range · {measure(row)}</p>
      <small>
        Healthy midpoint {display(midpoint)} {unit}{" "}
        {diff !== 0
          ? " · " +
            display(Math.abs(diff)) +
            " " +
            unit +
            (diff < 0 ? " below minimum" : " above maximum")
          : ""}
      </small>
    </div>
  );
}

export function IsolatedStand({
  book,
  row,
  profile,
}: {
  book: PumpBook;
  row: BenchRow;
  profile: Profile;
}) {
  const [changes, set] = useState<number[]>(() => firing.map(() => 0));
  const [slot, choose] = useState(0);
  const readings = changes.map((offset) =>
    isolatedReading(book, row, profile, offset),
  );
  const r = readings[slot];
  if (!r) return null;
  const outlets = row.unit === "cc/outlet";
  const values = readings.map((x) => x!.value);
  const offset = changes[slot];
  return (
    <details className={s.isolated}>
      <summary>Stand only · simulate a reading</summary>
      <div className={s.desk} role="group" aria-label="Independent bench">
        <small>
          Training only. Choose a deviation from this test’s midpoint. Engine
          controls and records stay unchanged.
        </small>
        {outlets && (
          <div
            className={s.outlets}
            role="group"
            aria-label="Simulated outlet readings"
          >
            {firing.map((n, index) => (
              <button
                key={n}
                aria-label={"Bench outlet " + n}
                aria-pressed={slot === index}
                onClick={() => choose(index)}
              >
                {n}
              </button>
            ))}
          </div>
        )}
        <label>
          {outlets ? "Outlet " + firing[slot] + " · " : ""}Deviation{" "}
          {offset > 0 ? "+" : ""}
          {offset}%
          <input
            aria-label="Simulated deviation"
            type="range"
            min={-100}
            max={100}
            value={offset}
            onChange={(e) =>
              set(
                changes.map((x, i) =>
                  i === slot ? e.target.valueAsNumber : x,
                ),
              )
            }
          />
        </label>
        <ReferenceDial row={row} reading={r} />
        {outlets && (
          <>
            <small>Simulated deliveries in firing order</small>
            <div className={s.tubes}>
              {firing.map((n, i) => (
                <div key={n} data-selected={i === slot}>
                  <span>{n}</span>
                  <div>
                    <i
                      style={{
                        height: (100 * values[i]) / (r.midpoint * 2) + "%",
                      }}
                    />
                  </div>
                  <span>{display(values[i])}</span>
                </div>
              ))}
            </div>
            <small>
              High − low · {display(Math.max(...values) - Math.min(...values))}{" "}
              cc.{" "}
              {row.max_variation_cc != null
                ? "Printed variation limit " +
                  display(row.max_variation_cc) +
                  " cc."
                : "No variation comparison for this point."}
            </small>
          </>
        )}
        <button
          onClick={() => {
            set(firing.map(() => 0));
            choose(0);
          }}
        >
          Reset simulated readings
        </button>
      </div>
    </details>
  );
}

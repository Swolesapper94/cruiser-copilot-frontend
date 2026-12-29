import {
  ArrowRight,
  ChevronRight,
  Network,
  TriangleAlert,
  Box,
} from "lucide-react";
import { boostTags, boostText, BoostInfo } from "./BoostPanel";
import { governorTags, governorText, GovernorInfo } from "./GovernorPanel";
import { firing } from "./engineCycle";
import { lobes } from "./pumpDrive";
import {
  governorView,
  boostView,
  boostStart,
  requestAt,
  governorStart,
  deliveryAt,
  lessonPhase,
  ringFault,
  meterTargets,
  type MeterPart,
  type MeterState,
} from "./metering";
import type { PumpTarget } from "./driveLink";
import s from "./drive.module.css";
import m from "./metering.module.css";

export const views = [
  ["section", "Cutaway"],
  ["port", "Spill port"],
  ["outlets", "Outlets"],
  ["solid", "Exterior"],
] as const;
const tags = {
  ...governorTags,
  ...boostTags,
  ring: ["Spill ring", 21, 13],
  plunger: ["Plunger", 27, 87],
  head: ["Head", 78, 13],
  valve: ["Delivery valves", 50, 88],
  port: ["Spill port", 78, 13],
} as const;
const text = {
  ...governorText,
  ...boostText,
  ring: "The governor positions this collar. Moving it toward the head keeps the spill port covered longer. The ring stays put during each stroke at a steady request.",
  plunger:
    "The plunger rotates and strokes inside the head. Its cross port moves past the edge of the ring, ending delivery before the plunger reaches the top of its lift.",
  head: "The head guides the plunger. As the plunger turns, its distributor groove connects the pumping chamber to successive outlets.",
  valve:
    "Each of the six outlets has its own delivery valve. The orange halo marks the outlet delivering during this stroke. The centre plug is separate.",
};
type DetailProps = {
  meter: MeterState;
  patch: (p: Partial<MeterState>) => void;
};
export function MeterTags({ meter, patch }: DetailProps) {
  const labels = {
    ...tags,
    ...(meter.view === "boost" ? { rocker: ["Lever", 82, 43] as const } : {}),
    ...(meter.view === "governor" || meter.view === "boost"
      ? {
          ring: ["Spill ring", 81, 89] as const,
          weights: ["Flyweights", 17, 89] as const,
        }
      : {}),
  };
  const names: (MeterPart | "port")[] =
    meter.view === "boost"
      ? ["diaphragm", "cap", "rocker", "ring"]
      : meter.view === "diaphragm"
        ? ["diaphragm", "returnCoil", "pin", "rocker"]
        : meter.view === "governor"
          ? ["throttle", "spring", "weights", "ring"]
          : meter.view === "weights"
            ? ["weights", "sleeve"]
            : meter.view === "port"
              ? ["ring", "plunger", "port"]
              : meter.view === "outlets"
                ? ["valve"]
                : ["ring", "plunger", "head"];
  return (
    <>
      <svg width="100%" height="100%" aria-hidden>
        {names
          .filter((k) => k !== "valve")
          .map((k) => (
            <g key={k} data-anchor={k}>
              <line x1={labels[k][1] + "%"} y1={labels[k][2] + "%"} />
              <circle r="4" />
            </g>
          ))}
      </svg>
      {names.map((k) => (
        <button
          key={k}
          className={m.tag}
          data-part={k}
          aria-pressed={k === "port" ? undefined : meter.focus === k}
          style={{ left: labels[k][1] + "%", top: labels[k][2] + "%" }}
          onClick={() => patch({ focus: k === "port" ? "plunger" : k })}
        >
          {k === "port" ? "Port" : labels[k][0]}
        </button>
      ))}
    </>
  );
}

type LiveProps = DetailProps & {
  turn: number;
  gap: number;
  seek: (turn: number) => void;
  compare: () => void;
};
export function DeliveryWindow({
  turn,
  meter,
  gap,
  patch,
  seek,
  compare,
}: LiveProps) {
  const r = deliveryAt(turn, meter);
  const seekHere = (phase: number) => seek((r.number - 1 + phase) / lobes);
  const difference = r.phase >= r.faultEnd && r.phase < r.normalEnd;
  return (
    <>
      <div
        className={m.switcher}
        role="group"
        aria-label="Spill ring condition"
      >
        <button
          aria-pressed={!meter.fault}
          onClick={() => patch({ fault: false })}
        >
          Normal
        </button>
        <button
          aria-pressed={meter.fault}
          onClick={() => patch({ fault: true, focus: "ring" })}
        >
          <TriangleAlert />
          Stuck low
        </button>
      </div>
      <div className={m.status} data-phase={r.stage}>
        <span>
          Stroke {r.number} / {lobes}
        </span>
        <strong>{gap ? "Separated" : lessonPhase[r.stage][0]}</strong>
        <output>{Math.round(360 * turn)}°</output>
      </div>
      <div className={m.window}>
        <div className={m.names}>
          <span>Normal</span>
          <span>Stuck low</span>
        </div>
        <div className={m.bars}>
          {[r.normalEnd, r.faultEnd].map((end, i) => (
            <div key={i} data-active={meter.fault === !!i}>
              <i
                style={{
                  left: r.start * 100 + "%",
                  width: (end - r.start) * 100 + "%",
                }}
              />
            </div>
          ))}
          <b style={{ left: r.phase * 100 + "%" }} />
          <input
            type="range"
            min={0}
            max={1}
            step={0.001}
            value={r.phase}
            aria-label="Position within stroke"
            aria-valuetext={
              lessonPhase[r.stage][0] +
              " · " +
              Math.round(turn * 360) +
              " pump degrees"
            }
            onChange={(e) => seekHere(Math.min(0.999, +e.target.value))}
          />
        </div>
        <button
          aria-label="Compare at mid-lift"
          className={m.compare}
          title="Pause at mid-lift and request more fuel"
          onClick={compare}
        >
          Compare
        </button>
      </div>
      <div className={m.note}>
        {gap
          ? "Assemble to trace fuel flow."
          : difference
            ? meter.fault
              ? "Early spill · delivery has already stopped."
              : "Port covered · the stuck ring would spill now."
            : meter.view === "port"
              ? r.open
                ? "Cross port exposed · ring edge cleared."
                : "Cross port covered by the spill ring."
              : "Bars show delivery during one stroke."}
      </div>
    </>
  );
}
export function DeliveryInfo({
  meter,
  patch,
  turn,
  gap,
  open,
  explode,
  drive,
  branch,
}: LiveProps & {
  branch?: string;
  open: (key: string) => void;
  explode: (key: PumpTarget) => void;
  drive: () => void;
}) {
  const r = deliveryAt(turn, meter);
  const target = meterTargets[meter.focus];
  const boosting = boostView(meter.view);
  const regulating = governorView(meter.view);
  return (
    <div className={s.info + " " + m.info}>
      <div className={m.actions}>
        <button onClick={() => open(target)}>
          <Network />
          View component map
        </button>
        <button onClick={() => explode(target)}>
          <Box />
          Open exploded pump
        </button>
      </div>
      {branch && !boosting && (
        <button onClick={() => patch(boostStart("pump.boost", meter))}>
          {meter.governor?.boost !== undefined
            ? "Back to boost control"
            : "See boost compensator"}
          <ChevronRight />
        </button>
      )}
      {!regulating && (
        <>
          <button onClick={() => patch(governorStart("pump.governor", meter))}>
            {meter.governor ? "Back to governor" : "See governor"}
            <ChevronRight />
          </button>
          <div className={m.demand}>
            <label>
              Fuel request <ArrowRight />
              <input
                aria-label="Fuel request"
                type="range"
                min="0"
                max="100"
                value={Math.round(requestAt(meter) * 100)}
                onChange={(e) =>
                  patch({ demand: +e.target.value / 100, governor: undefined })
                }
              />
            </label>
            <small>
              Less
              <span>
                {meter.fault
                  ? "Ring held low"
                  : meter.governor
                    ? "From governor · drag to override"
                    : "Ring follows request"}
              </span>
              More
            </small>
          </div>
          <p>
            {gap
              ? "Parts are separated along the pump axis. Fuel paths are hidden."
              : lessonPhase[r.stage][1]}
          </p>
          <button onClick={() => open(ringFault)}>
            <TriangleAlert />
            Spill ring fault & checks
            <ChevronRight />
          </button>
        </>
      )}
      {regulating && (
        <>
          <h3>{tags[meter.focus][0]}</h3>
          <p>{text[meter.focus]}</p>
          {boosting ? (
            <BoostInfo meter={meter} open={open} patch={patch} />
          ) : (
            <GovernorInfo meter={meter} open={open} patch={patch} />
          )}
        </>
      )}
      <button onClick={drive}>
        See camplate drive
        <ChevronRight />
      </button>
      {!regulating && (
        <>
          <small>
            {meter.fault
              ? "Simulated fault · low delivery"
              : "1HD-T · distributor pump"}
          </small>
          <h3>
            {meter.focus === "head" ? "Distributor head" : tags[meter.focus][0]}
          </h3>
          <p>{text[meter.focus]}</p>
          {meter.fault && (
            <p>
              The ring is stuck at the low setting in this example. Asking for
              more fuel leaves the delivery window short on all six strokes. Low
              power alone cannot identify the cause.
            </p>
          )}
        </>
      )}
      {boosting ? (
        <div className={s.source}>
          1HD-T · {branch}
          <br />
          Toyota RM172E · FU-3, 30, 38–39, 65–67, 84–86
          <br />
          Relative pressure and travel only. The pump tag, market and altitude
          compensation (BACS) determine which bench data apply. The BACS sweep
          instructions and pressure table disagree. Use the matched pump test
          sheet for calibration.
        </div>
      ) : regulating ? (
        <div className={s.source}>
          RM172E · FU-3, FU-31, FU-47, FU-56–59, FU-61
          <br />
          Illustrative response within the governing range. Speed, gear ratio,
          spring travel and delivery are uncalibrated. Cold start is excluded.{" "}
          {meter.governor?.boost === undefined
            ? "The boost limiter is held fully released."
            : "The selected boost limit is retained."}{" "}
          The governor opens as one assembly in the exploded pump.
        </div>
      ) : (
        <div className={s.source}>
          Illustrative flow paths and lift. RM172E · FU-3, FU-41, FU-47,
          FU-56–57
          <br />
          Injection order {firing.join("–")}. Outlet positions are illustrative.
          No socket-to-cylinder assignment, calibrated timing, pressure or fuel
          quantities. The plunger and ring share one assembly in the exploded
          pump.
        </div>
      )}
    </div>
  );
}

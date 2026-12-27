import { ChevronRight, Orbit, Gauge, Wind } from "lucide-react";
import { inputExamples } from "./compensator";
import { balance, examples, type GovernorInput } from "./governor";
import {
  deliveryAt,
  boostView,
  lessonPhase,
  spillPhaseAt,
  type MeterPart,
  type MeterState,
} from "./metering";
import { lobes } from "./pumpDrive";
import s from "./governor.module.css";
import m from "./metering.module.css";

export const governorViews = [
  ["governor", "Linkage"],
  ["weights", "Weights"],
  ["port", "Spill port"],
  ["section", "Cutaway"],
] as const;
export const governorTags = {
  weights: ["Flyweights", 20, 85],
  sleeve: ["Sleeve", 80, 85],
  throttle: ["Throttle", 48, 12],
  spring: ["Spring", 81, 12],
  link: ["Link", 80, 49],
  cam: ["Camplate", 24, 85],
  gear: ["Drive gear", 20, 86],
} as const;
export const governorText = {
  weights:
    "Four flyweights spin with the holder. As they swing out, their inner heels push the washer and sleeve toward the governor link.",
  sleeve:
    "The sleeve slides along the governor shaft. Its end pushes the link against the pull of the speed control spring.",
  link: "The link pivots between the sleeve and spill ring. Pushing its top toward the head draws the ball pin and ring back, exposing the spill port earlier.",
  throttle:
    "The accelerator turns the adjusting lever and increases spring tension. At a given speed, the link moves the ring toward the head for a longer delivery stroke.",
  spring:
    "The speed control spring opposes the flyweights. Its coils open as the anchors pull apart. As the governor link follows the throttle lever, the spring can shorten again. The small damper spring is separate.",
  cam: "The shaft and coupling drive the face cam, giving the plunger its full travel. The governor changes the portion of that travel used for delivery.",
  gear: "The pump shaft gear drives the flyweight holder in the opposite direction. The visible tooth counts are illustrative.",
};
export function GovernorWindow({
  meter,
  turn,
  gap,
  seek,
  adjust,
}: {
  meter: MeterState;
  turn: number;
  gap: number;
  seek: (angle: number) => void;
  adjust: (input: GovernorInput, example?: boolean) => void;
}) {
  const current = meter.governor!;
  const boosting = boostView(meter.view);
  const { request, limit, demand: d } = balance(current);
  const r = deliveryAt(turn, meter);

  return (
    <div className={s.panel}>
      <div className={s.presets}>
        {boosting
          ? inputExamples.map(({ name, boost, loss }) => (
              <button
                key={name}
                aria-pressed={
                  current.boost === boost && (current.loss ?? 0) === loss
                }
                onClick={() => adjust({ ...current, boost, loss }, true)}
              >
                {name}
              </button>
            ))
          : examples.map(({ name, throttle, speed }) => (
              <button
                key={name}
                aria-pressed={
                  Math.abs(current.throttle - throttle) < 0.001 &&
                  Math.abs(current.speed - speed) < 0.001
                }
                onClick={() => adjust({ ...current, throttle, speed }, true)}
              >
                {name}
              </button>
            ))}
      </div>
      {(boosting
        ? (["boost", "throttle", "speed"] as const)
        : (["throttle", "speed"] as const)
      ).map((k) => {
        const value = Math.round((current[k] ?? 0) * 100);
        const name =
          k === "boost"
            ? "Intake boost"
            : k === "throttle"
              ? "Throttle"
              : "Engine speed";
        return (
          <label key={k}>
            {k === "boost" ? (
              <Wind />
            ) : k === "throttle" ? (
              <Gauge />
            ) : (
              <Orbit />
            )}
            {name}
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={value}
              aria-label={name}
              aria-valuetext={value + " percent of illustrative range"}
              onChange={(e) =>
                adjust({
                  ...current,
                  ...(k === "boost" ? { loss: 0 } : {}),
                  [k]: +e.target.value / 100,
                })
              }
            />
            <small>{value < 33 ? "Low" : value > 66 ? "High" : "Mid"}</small>
          </label>
        );
      })}
      {current.boost !== undefined && (
        <div className={s.limit} data-loss={!!current.loss}>
          <span>
            {gap
              ? "Parts separated"
              : current.loss === 1
                ? "No signal at diaphragm"
                : current.loss
                  ? "Reduced pressure signal"
                  : boosting
                    ? "Pressure signal intact"
                    : "Boost held · " + Math.round(current.boost * 100) + "%"}
          </span>
          <strong>
            {gap
              ? "Assemble to compare"
              : request > limit
                ? "Boost limits fuel"
                : "Governor in control"}
          </strong>
        </div>
      )}
      <div className={s.output} data-phase={r.stage}>
        <strong>
          Stroke {r.number} / {lobes}
        </strong>
        <span>{gap ? "Separated" : lessonPhase[r.stage][0]}</span>
        <output>
          {d < 0.34 ? "Short" : d > 0.66 ? "Long" : "Medium"} delivery
        </output>
      </div>
      <div className={s.track}>
        <i
          style={{
            left: r.start * 100 + "%",
            width: (r.end - r.start) * 100 + "%",
          }}
        />
        {boosting && !gap && request > limit && (
          <em
            className={s.withheld}
            aria-label="Delivery limited by boost"
            style={{
              left: r.end * 100 + "%",
              width: (spillPhaseAt(request) - r.end) * 100 + "%",
            }}
          />
        )}
        <b style={{ left: r.phase * 100 + "%" }} />
        <input
          type="range"
          aria-label="Position within stroke"
          aria-valuetext={lessonPhase[r.stage][0]}
          min={0}
          max={1}
          step={0.001}
          value={r.phase}
          onChange={(e) =>
            seek((r.number - 1 + Math.min(0.999, +e.target.value)) / lobes)
          }
        />
      </div>
    </div>
  );
}

const checks: Partial<Record<MeterPart, [string, string]>> = {
  gear: ["Flyweight holder clearance", "fault:holder-play"],
  weights: ["Flyweight holder clearance", "fault:holder-play"],
  throttle: ["Lever travel and return", "fault:external-link"],
  spring: ["High-speed cutback", "fault:speed-control"],
  sleeve: ["Governor shaft projection", "check:pumpProjection"],
  link: ["Governor ball pin and spill ring", "check:pumpPinFit"],
};
export function GovernorInfo({
  meter,
  open,
  patch,
}: {
  meter: MeterState;
  open: (key: string) => void;
  patch: (data: Partial<MeterState>) => void;
}) {
  const [name, id] = checks[meter.focus] ?? [
    "Spill ring fault & checks",
    "fault:spill-binding",
  ];
  return (
    <>
      <div className={s.sequence}>
        <small>Follow the linkage</small>
        <div>
          {(
            ["throttle", "spring", "weights", "sleeve", "link", "ring"] as const
          ).map((k) => (
            <button
              aria-label={
                "Follow " +
                (k === "ring" ? "spill ring" : governorTags[k][0].toLowerCase())
              }
              key={k}
              aria-pressed={meter.focus === k}
              onClick={() =>
                patch({
                  focus: k,
                  view:
                    meter.view === "weights" &&
                    (k === "sleeve" || k === "weights")
                      ? "weights"
                      : "governor",
                })
              }
            >
              {k === "ring" ? "Spill ring" : governorTags[k][0]}
            </button>
          ))}
        </div>
      </div>
      <button onClick={() => open(id)}>
        {name}
        <ChevronRight />
      </button>
      <p className={m.note}>
        Try Add throttle, then Speed rises. Both pause at mid-lift. The orange
        band shows delivery during one stroke. Drag the white line to scrub.
      </p>
      {meter.governor?.boost !== undefined && (
        <p>
          Boost is held at the last selected setting. If delivery stays short at
          high throttle, return to boost control and compare On boost.
        </p>
      )}
      <p>
        Speed and throttle are independent inputs. Higher speed pushes the
        weights out against the spring. The ring uncovers the port earlier,
        shortening delivery even as strokes come faster.
      </p>
    </>
  );
}

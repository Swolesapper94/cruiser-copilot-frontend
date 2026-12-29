import {
  Box,
  ChevronRight,
  Fuel,
  Gauge,
  Network,
  Thermometer,
  Wind,
} from "lucide-react";
import {
  runTargets,
  runView,
  type RunFrame,
  type RunPart,
  type RunState,
  type RunView,
} from "./runningPump";
import { lessonPhase } from "./metering";
import type { PumpTarget } from "./driveLink";
import s from "./drive.module.css";
import m from "./metering.module.css";
import g from "./governor.module.css";
import c from "./running.module.css";

export const runViews = [
  ["whole", "Pump", "piston"],
  ["cold", "Cold start", "waxRod"],
  ["control", "Governor", "weights"],
  ["delivery", "Delivery", "ring"],
] as const;
const names: Record<RunPart, string> = {
  waxBody: "Thermo-wax",
  waxRod: "Wax plunger",
  coldLever: "Cold lever",
  idleLever: "Idle-up lever",
  idleBracket: "Lever pivot",
  shaft: "Drive shaft",
  vane: "Feed pump",
  piston: "Timer piston",
  lid: "RH cover",
  adjuster: "LH adjuster",
  slidePin: "Slide pin",
  journal: "Sub-piston",
  coil: "Timer spring",
  carrier: "Roller ring",
  follower: "Rollers",
  face: "Camplate",
  plungerLift: "Plunger",
  weights: "Flyweights",
  sleeve: "Sleeve",
  gear: "Drive gear",
  link: "Governor link",
  throttle: "Adjusting lever",
  spring: "Speed spring",
  diaphragm: "Diaphragm",
  cap: "Boost cover",
  guide: "Guide",
  rod: "Push rod",
  pin: "Control pin",
  rocker: "Boost lever",
  returnCoil: "Boost spring",
  followerSpring: "Lever spring",
  ring: "Spill ring",
  head: "Head",
  plunger: "Plunger",
  valve: "Valves",
  cam: "Camplate",
};
const tags: Record<RunView, RunPart[]> = {
  whole: ["weights", "diaphragm", "piston", "ring"],
  cold: ["idleLever", "waxBody", "coldLever", "piston"],
  control: ["weights", "diaphragm", "spring", "link"],
  delivery: ["cam", "head", "ring", "valve"],
};
type Pick = { run: RunState; pick: (k: RunPart, view?: RunView) => void };
export function RunningTags({ run, pick }: Pick) {
  const labels = tags[run.view];
  const coords = (i: number) => [i % 2 ? 82 : 18, i > 1 ? 88 : 12];
  return (
    <>
      <svg width="100%" height="100%" aria-hidden>
        {labels.map((k, i) => (
          <g key={k} data-anchor={k}>
            <line x1={coords(i)[0] + "%"} y1={coords(i)[1] + "%"} />
            <circle r="4" />
          </g>
        ))}
      </svg>
      {labels.map((k, i) => (
        <button
          type="button"
          key={k}
          className={m.tag}
          data-part={k}
          aria-pressed={run.focus === k}
          onClick={() => pick(k)}
          style={{ left: coords(i)[0] + "%", top: coords(i)[1] + "%" }}
        >
          {names[k]}
        </button>
      ))}
    </>
  );
}
export const idle = {
  rpm: 900,
  throttle: 0,
  boost: 0,
  warm: 0,
  warming: false,
};
export const loaded = {
  rpm: 2200,
  throttle: 0.82,
  boost: 0.85,
  warm: 1,
  warming: false,
};
const pct = (v: number) => Math.round(v * 100);
type WindowProps = {
  run: RunState;
  frame: RunFrame;
  turn: number;
  adjust: (v: Partial<RunState>) => void;
  seek: (t: number) => void;
  heat: () => void;
  gap: number;
};
export function RunningWindow({
  run,
  frame: f,
  turn,
  adjust,
  seek,
  heat,
  gap,
}: WindowProps) {
  const { delivery: d } = f;
  const present = run.fit !== "absent";
  const cols = [
    ["rpm", "Engine RPM", Gauge],
    ["throttle", "Throttle", Fuel],
    ["boost", "Boost", Wind],
    ["warm", "Fuel temp", Thermometer],
  ] as const;
  const phase = (turn * 6 + 0.2) % 1;
  const start = 0.2 + d.start - f.rise * 6;
  return (
    <div className={g.panel + " " + c.run}>
      <div className={g.presets}>
        <button onClick={() => adjust(present ? idle : { ...idle, warm: 1 })}>
          {present ? "Cold idle" : "Idle"}
        </button>
        {present ? (
          <button aria-pressed={!!run.warming} onClick={heat}>
            {run.warming ? "Hold temp" : "Warm up"}
          </button>
        ) : (
          <button onClick={() => adjust({ ...loaded, boost: 0 })}>
            Off boost
          </button>
        )}
        <button onClick={() => adjust(loaded)}>Under load</button>
      </div>
      {cols.map(([key, label, Icon]) => {
        const speed = key === "rpm",
          temp = key === "warm";
        if (temp && !present) return null;
        const value = speed ? run.rpm : pct(run[key]);
        const text = temp
          ? value === 0
            ? "Cold"
            : value === 100
              ? "Warm"
              : value + "%"
          : speed
            ? String(value)
            : value + "%";
        return (
          <label key={key}>
            <Icon />
            {label}
            <input
              aria-label={label}
              type="range"
              min={speed ? 900 : 0}
              max={speed ? 3600 : 100}
              step={speed ? 5 : 1}
              value={value}
              aria-valuetext={text}
              onChange={(e) =>
                adjust({
                  [key]: +e.target.value / (speed ? 1 : 100),
                  ...(temp ? { warming: false } : {}),
                })
              }
            />
            <output>{text}</output>
          </label>
        );
      })}
      <div className={g.output} data-phase={d.stage}>
        <strong>Pump {Math.round(f.timing.pumpRPM)} rpm</strong>
        <span>{gap ? "Separated" : lessonPhase[d.stage][0]}</span>
      </div>
      <div className={c.trace}>
        <i
          style={{
            left: start * 100 + "%",
            width: (d.end - d.start) * 100 + "%",
          }}
        />
        <b style={{ left: phase * 100 + "%" }} />
        <input
          type="range"
          aria-label="Shaft position within lift"
          value={Math.round(phase * 1000)}
          min={0}
          max={999}
          step={1}
          onChange={(e) =>
            seek(
              ((Math.floor(turn * 6 + 0.2) + +e.target.value / 1000 - 0.2) / 6 +
                1) %
                1,
            )
          }
        />
      </div>
      <div className={c.legend}>
        <span>Stroke {d.number}/6</span>
        <span>Delivery window</span>
      </div>
    </div>
  );
}
const text: Partial<Record<RunPart, string>> = {
  waxBody:
    "Coolant warms the thermo-wax element. Toyota checks timer travel against fuel temperature inside the pump. The slider represents warm-up on a relative scale.",
  waxRod:
    "As the wax warms, its plunger extends. The cold lever turns, releasing cold advance and relaxing the fast-idle stop. Try Cold idle, then Warm up.",
  coldLever:
    "The cold-start lever applies a minimum advance when cold. As it releases, hydraulic pressure can still hold the ring advanced. The internal contact profile is illustrative.",
  idleLever:
    "The idle-up lever holds the adjusting lever off its normal idle stop. Add throttle to lift away from it. Toyota checks clearance separately from timer stroke.",
  piston:
    "Housing pressure turns the roller ring through the timer piston. When fitted, cold advance can hold it forward at low speed. Watch the left edge of the amber band move earlier as the roller ring turns.",
  weights:
    "The driven flyweights act through the sleeve against the governor spring. At a fixed pedal setting, more speed tends to move the spill ring toward earlier cutoff.",
  diaphragm:
    "Boost pushes the diaphragm down. The linkage raises the full-load fuel limit. With little throttle the governor may already be below that limit.",
  ring: "The spill ring controls when the port uncovers. Change throttle or boost and watch the right edge of the amber band move.",
  cam: "The cam turns with the drive shaft. Rotating the roller ring against the shaft advances the rise without increasing peak lift.",
  plunger:
    "The plunger turns with the shaft and rises on the cam. Its spill port ends delivery when it clears the ring.",
  valve:
    "The highlighted passage shows one delivery event. The socket positions are illustrative and have no assigned cylinder numbers.",
};
const follow: RunPart[] = [
  "waxRod",
  "coldLever",
  "idleLever",
  "piston",
  "carrier",
  "cam",
  "diaphragm",
  "weights",
  "spring",
  "link",
  "ring",
  "valve",
];
export function RunningInfo({
  connect,
  run,
  frame: f,
  pick,
  open,
  explode,
  branch,
}: Pick & {
  connect?: () => void;
  frame: RunFrame;
  open: (id: string) => void;
  explode: (key: PumpTarget) => void;
  branch: string;
}) {
  const target = runTargets[run.focus];
  const acsd = run.fit !== "absent";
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
      {connect && (
        <>
          <button onClick={connect}>
            <Gauge />
            Connect to engine
            <ChevronRight />
          </button>
          <small>
            Keep this shaft position, speed and throttle.{" "}
            {run.bench?.channel === "delivery"
              ? "The selected delivery point stays imposed."
              : "The turbo will supply boost."}
          </small>
        </>
      )}
      <h3>{names[run.focus]}</h3>
      <p>
        {text[run.focus] ??
          (target === "pump.acsd"
            ? text.waxBody
            : target === "pump.governor"
              ? text.weights
              : target === "pump.boost"
                ? text.diaphragm
                : target === "pump.rollers"
                  ? text.cam
                  : target === "pump.timer"
                    ? text.piston
                    : "This part follows the common pump shaft. Pause and drag the white line to inspect one stroke.")}
      </p>
      <div className={c.values}>
        {(
          [
            ["Housing pressure", f.timing.pressure],
            ["Timer travel", f.timing.fraction],
            ...(acsd
              ? ([
                  ["Cold advance", f.coldFloor],
                  ["Idle stop", f.wax.minimum],
                ] as const)
              : []),
            ["Boost limit", f.governor.limit],
            ["Fuel request", f.governor.demand],
          ] as const
        ).map(([label, value]) => (
          <label key={label}>
            {label}
            <meter aria-label={label} min={0} max={1} value={value} />
          </label>
        ))}
      </div>
      <p className={m.note}>
        {run.fit === "example"
          ? "Optional ACSD shown as an example. Fitment unknown."
          : run.fit === "fitted"
            ? "ACSD fitted profile."
            : "Without ACSD. Hydraulic advance only."}{" "}
        {f.governor.request > f.governor.limit
          ? "Boost limits delivery."
          : "Governor controls delivery."}
      </p>
      <div className={g.sequence}>
        <small>Follow the mechanism</small>
        <div>
          {follow
            .filter((k) => acsd || runTargets[k] !== "pump.acsd")
            .map((k) => (
              <button
                key={k}
                aria-label={"Follow " + names[k].toLowerCase()}
                aria-pressed={run.focus === k}
                onClick={() => pick(k, runView(k))}
              >
                {names[k]}
              </button>
            ))}
        </div>
      </div>
      <p>
        Drag the white line to pause and inspect a stroke. The amber band shows
        the delivery window. Timing shifts its start. The spill ring controls
        its duration.
      </p>
      <small>1HD-T · Bench checks</small>
      {acsd && (
        <>
          <button onClick={() => open("check:coldAdvance")}>
            Cold advance and fast idle
            <ChevronRight />
          </button>
          <button onClick={() => open("fault:cold-advance")}>
            Cold start fault
            <ChevronRight />
          </button>
        </>
      )}
      {(
        [
          ["Timer travel", "pumpAdvance"],
          ["Boost response", "pumpBoostCurve"],
          ["Governor cutback", "pumpCutback"],
          ["Spill ring travel", "pumpSlide"],
        ] as const
      ).map(([name, key]) => (
        <button key={key} onClick={() => open("check:" + key)}>
          {name}
          <ChevronRight />
        </button>
      ))}
      <div className={s.source}>
        Toyota RM172E · FU-3, 31–32, 51–52, 56–61, 68–69, 76–78, 84–86, 90–91
        <br />
        {branch}
        <br />
        Relative training scales. Engine speed and boost are independent bench
        inputs. Warm-up is accelerated. Stroke, stops and spring loads are
        illustrative. Use the matched pump test plan for calibration.
      </div>
    </div>
  );
}

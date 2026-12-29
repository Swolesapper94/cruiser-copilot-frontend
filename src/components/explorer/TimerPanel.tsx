import { Box, ChevronRight, Gauge, Network } from "lucide-react";
import {
  advanceAt,
  maxRPM,
  minRPM,
  timerLift,
  timerPresets,
  timerTargets,
  type TimerPart,
  type TimerState,
} from "./advance";
import { lobes } from "./pumpDrive";
import type { PumpTarget } from "./driveLink";
import s from "./drive.module.css";
import m from "./metering.module.css";
import g from "./governor.module.css";
import css from "./timer.module.css";

export const timerViews = [
  ["linkage", "Ring", "carrier"],
  ["piston", "Piston", "piston"],
  ["drive", "Feed pump", "vane"],
  ["lift", "Cam lift", "face"],
] as const;
const names: Record<TimerPart, string> = {
  lid: "RH cover",
  piston: "Timer piston",
  journal: "Sub-piston",
  coil: "Spring",
  adjuster: "LH adjuster",
  slidePin: "Slide pin",
  carrier: "Roller ring",
  follower: "Rollers",
  face: "Camplate",
  plungerLift: "Plunger",
  vane: "Feed pump",
  shaft: "Drive shaft",
};
const descriptions: Record<TimerPart, string> = {
  vane: "The shaft drives four sliding vanes in an eccentric liner. The regulator controls the pressure inside the pump housing. A restricted supply or a return fault can also affect this pressure.",
  shaft:
    "The pump turns once for every two crankshaft revolutions. The shaft drives the feed rotor and camplate. The timing mechanism changes the roller position while the shaft stays indexed.",
  lid: "The right cover seals the pressure side of the timer bore. Blue arrows represent the force of housing fuel pressure on the piston.",
  piston:
    "As pump speed rises, housing pressure pushes the piston toward the spring. As pressure falls the spring pushes it back. This is the low-pressure fuel circuit inside the pump.",
  journal:
    "The transverse sub-piston rides in the timer piston. Its cross hole carries the slide pin as the pin changes angle.",
  coil: "Spring force opposes the hydraulic force. Its moving end follows the piston while the other end seats at the left cover.",
  adjuster:
    "The adjusting screw seats the timer spring. Its assembly preset and the running travel curve are separate checks.",
  slidePin:
    "The slide pin belongs to the ring. It engages the sub-piston so sideways piston travel can turn the ring. A loose or disengaged pin can break this connection.",
  carrier:
    "The ring turns a small distance against shaft rotation. Its four rollers meet the rising cam ramps earlier. Watch the amber index against the fixed marks.",
  follower:
    "The 1HD-T uses four rollers and washers. Each roller spins on its own axis as the face cam passes it. All four move with the ring.",
  face: "The camplate turns with the shaft. With advance, the same ramp reaches the rollers at an earlier shaft angle. Its height stays the same.",
  plungerLift:
    "Earlier cam lift advances the plunger stroke. The graph shows relative lift, not injector opening or a measured start of injection. The spill ring controls the end of delivery separately.",
};
type Pick = { timer: TimerState; pick: (key: TimerPart) => void };
const tags: Record<TimerState["view"], [TimerPart, number, number][]> = {
  linkage: [
    ["carrier", 18, 12],
    ["slidePin", 82, 30],
    ["piston", 18, 88],
    ["coil", 82, 88],
  ],
  piston: [
    ["piston", 18, 15],
    ["slidePin", 82, 15],
    ["journal", 18, 85],
    ["coil", 82, 85],
  ],
  drive: [
    ["vane", 18, 13],
    ["face", 82, 13],
    ["piston", 18, 87],
    ["coil", 82, 87],
  ],
  lift: [
    ["carrier", 18, 13],
    ["face", 82, 13],
    ["follower", 18, 87],
    ["plungerLift", 82, 87],
  ],
};
export function TimerTags({ timer, pick }: Pick) {
  const entries = tags[timer.view];
  return (
    <>
      <svg width="100%" height="100%" aria-hidden>
        {entries.map(([key, x, y]) => (
          <g key={key} data-anchor={key}>
            <line x1={x + "%"} y1={y + "%"} />
            <circle r="4" />
          </g>
        ))}
      </svg>
      {entries.map(([key, x, y]) => (
        <button
          className={m.tag}
          data-part={key}
          key={key}
          aria-pressed={key === timer.focus}
          style={{ left: x + "%", top: y + "%" }}
          onClick={() => pick(key)}
        >
          {names[key]}
        </button>
      ))}
    </>
  );
}

const path = (angle: number) =>
  Array.from(
    { length: 121 },
    (_, i) =>
      (i ? "L" : "M") + i * 3 + " " + (39 - 34 * timerLift(i / 120, angle)),
  ).join(" ");
const baseline = path(0);
export function TimerWindow({
  timer,
  turn,
  gap,
  adjust,
  seek,
}: {
  timer: TimerState;
  turn: number;
  gap: number;
  adjust: (next: TimerState, preset?: boolean) => void;
  seek: (turn: number) => void;
}) {
  const b = advanceAt(timer);
  const stroke = Math.min(lobes - 1, Math.floor(turn * lobes));
  const phase = turn * lobes - stroke;
  const status = gap
    ? "Separated"
    : timer.binding === 1
      ? "Piston stuck"
      : timer.pressureLoss === 1
        ? "Low pressure"
        : b.fraction > 0
          ? "Earlier lift"
          : "Base timing";
  return (
    <div className={css.panel}>
      <div className={css.examples}>
        {timerPresets.map(({ name, ...preset }) => (
          <button
            key={name}
            aria-pressed={
              timer.rpm === preset.rpm &&
              timer.pressureLoss === preset.pressureLoss &&
              timer.binding === preset.binding
            }
            onClick={() => adjust({ ...timer, ...preset }, true)}
          >
            {name}
          </button>
        ))}
      </div>
      <label className={css.speed}>
        <Gauge size={16} />
        Engine RPM
        <input
          type="range"
          aria-label="Engine RPM"
          min={minRPM}
          max={maxRPM}
          step={25}
          value={Math.round(timer.rpm)}
          onChange={(e) => adjust({ ...timer, rpm: +e.target.value })}
        />
        <output>{Math.round(timer.rpm)}</output>
      </label>
      <div className={css.pump}>
        <span>Pump {Math.round(b.pumpRPM)} rpm</span>
        <strong>{status}</strong>
      </div>
      <div className={css.meters}>
        {(
          [
            ["Housing pressure", b.pressure],
            ["Timer travel", b.fraction],
          ] as const
        ).map(([label, value]) => (
          <div key={label}>
            {label}
            <div
              role="meter"
              aria-label={label}
              aria-valuenow={Math.round(value * 100)}
              aria-valuetext={
                Math.round(value * 100) + " percent of training scale"
              }
            >
              <i style={{ width: value * 100 + "%" }} />
            </div>
          </div>
        ))}
      </div>
      <div className={css.curve}>
        <svg viewBox="0 0 360 44" preserveAspectRatio="none" aria-hidden>
          <path d={baseline} stroke="#a7c6cd" strokeDasharray="4 5" />
          <path d={path(b.ringAngle)} stroke="#ffb458" />
          <line
            x1={360 * phase}
            x2={360 * phase}
            y1="0"
            y2="44"
            stroke="white"
          />
          <circle
            cx={360 * phase}
            cy={39 - 34 * timerLift(phase, b.ringAngle)}
            r="3.8"
            fill="#fff"
          />
        </svg>
        <input
          aria-label="Position in cam lift"
          type="range"
          min="0"
          max="1"
          step=".001"
          value={phase}
          onChange={(e) =>
            seek((stroke + Math.min(0.999, +e.target.value)) / lobes)
          }
        />
      </div>
      <div className={css.legend}>
        <span>
          Lift {stroke + 1} / {lobes}
        </span>
        <span>Base</span>
        <span>Current</span>
      </div>
    </div>
  );
}

export function TimerInfo({
  timer,
  branch,
  pick,
  open,
  explode,
  joined,
  cold,
  leave,
}: Pick & {
  branch: string;
  open: (id: string) => void;
  explode: (key: PumpTarget) => void;
  joined?: () => void;
  cold?: () => void;
  leave: () => void;
}) {
  const key = timerTargets[timer.focus];
  return (
    <div className={s.info + " " + m.info}>
      <div className={m.actions}>
        <button onClick={() => open(key)}>
          <Network />
          View component map
        </button>
        <button onClick={() => explode(key)}>
          <Box />
          Open exploded pump
        </button>
      </div>
      <h3>{names[timer.focus]}</h3>
      <p>{descriptions[timer.focus]}</p>
      <div className={g.sequence}>
        <small>Follow the mechanism</small>
        <div>
          {(
            [
              "shaft",
              "vane",
              "lid",
              "piston",
              "coil",
              "adjuster",
              "journal",
              "slidePin",
              "carrier",
              "follower",
              "face",
              "plungerLift",
            ] as const
          ).map((k) => (
            <button
              key={k}
              aria-label={"Follow " + names[k].toLowerCase()}
              aria-pressed={timer.focus === k}
              onClick={() => pick(k)}
            >
              {names[k]}
            </button>
          ))}
        </div>
      </div>
      <p className={m.note}>
        Compare Low RPM and High RPM at the same shaft position. The amber peak
        moves left as lift begins earlier. Drag the white line to scrub. The two
        fault examples hold the same high speed.
      </p>
      <small>1HD-T · Bench checks</small>
      <p>
        Check housing pressure before timer travel. Compare rising and falling
        speeds with cold advance released where fitted. The spring preset,
        installed timing and load-sensitive timing are separate checks.
      </p>
      {(
        [
          ["Housing pressure", "check:pumpPressure"],
          ["Automatic advance curve", "check:pumpAdvance"],
          ["Piston binding", "fault:timer-drag"],
          ["Pin engagement", "fault:pin-disengaged"],
          ["Spring preset", "fault:timer-preset"],
          ["Roller height", "fault:uneven-rollers"],
        ] as const
      ).map(([label, id]) => (
        <button key={id} onClick={() => open(id)}>
          {label}
          <ChevronRight />
        </button>
      ))}
      {cold && (
        <button onClick={cold}>
          Cold start advance
          <ChevronRight />
        </button>
      )}
      {joined && (
        <button onClick={joined}>
          Run injection pump
          <ChevronRight />
        </button>
      )}
      <button onClick={leave}>
        See camplate drive
        <ChevronRight />
      </button>
      <div className={s.source}>
        Toyota RM172E · FU-3, 32, 43, 49–52, 56–57, 76–78
        <br />
        {branch}
        <br />
        Training speeds and relative gauges only. Pressure depends on BACS and
        travel on destination. FU-78 and A-14 disagree on an intermediate speed
        outside Europe. Use a matched pump test plan. This model excludes
        cold-start and load-sensitive corrections.
      </div>
    </div>
  );
}

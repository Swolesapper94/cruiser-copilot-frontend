import { Fan, Fuel, Flame, Gauge, Droplets } from "lucide-react";
import { type RefObject } from "react";
import { combustion, firing, injection, linePulse } from "./engineCycle";
import type { Run } from "./instrumentSignals";
import s from "./motion.module.css";

const path = [
  ["Pump", Fuel, "pump.plunger"],
  ["Needle", Droplets, "injectors.needle"],
  ["Burn", Flame, "bottom.piston"],
  ["Turbo", Fan, "turbo.rotor"],
  ["Signal", Gauge, "pump.boost"],
] as const;

// Keep fast playback out of React's component tree. Read both the live
// indicators and the navigation target from the actual crank position.
export function paintLoop(el: HTMLDivElement, t: number, run: Run) {
  const n = firing[Math.round(t) % firing.length];
  const pulse = linePulse(t, n, run.pump);
  const needle = injection(t, n, run.blocked, run.pump).spray;
  const burn = combustion(t, n, run.miss, run.pump);
  const values = [
    pulse,
    needle,
    burn,
    run.at(t).speed,
    run.pump.frame.governor.pressure,
  ];
  const buttons = el.firstElementChild!;
  values.forEach((v, i) =>
    (buttons.children[i] as HTMLElement).style.setProperty(
      "--level",
      Math.min(1, v) * 100 + "%",
    ),
  );
  const note = el.lastElementChild!.firstElementChild!;
  const phase = pulse
    ? "Delivery"
    : needle
      ? "Spill"
      : burn
        ? "Expansion"
        : "Between pulses";
  const text = "No. " + n + " · " + phase;
  if (note.textContent !== text) note.textContent = text;
}
export function EngineLoop({
  host,
  run,
  follow,
}: {
  host: RefObject<HTMLDivElement | null>;
  run: Run;
  follow: (target: string) => void;
}) {
  return (
    <div
      className={s.loop}
      ref={host}
      role="group"
      aria-label="Follow pump and engine"
    >
      <div>
        {path.map(([label, Icon, target]) => (
          <button
            key={label}
            onClick={() => follow(target)}
            aria-label={"Follow " + label.toLowerCase()}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>
      <div>
        <span />
        <span>Pump {run.settings.rpm / 2} rpm</span>
      </div>
    </div>
  );
}

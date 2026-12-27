import { ChevronRight } from "lucide-react";
import { boostTargets, type MeterState } from "./metering";
import s from "./governor.module.css";
import m from "./metering.module.css";
export const boostViews = [
  ["boost", "Linkage"],
  ["diaphragm", "Close-up"],
  ["governor", "Governor"],
  ["port", "Spill port"],
] as const;
export const boostTags = {
  diaphragm: ["Diaphragm", 18, 14],
  cap: ["Pressure line", 81, 14],
  rod: ["Push rod", 16, 48],
  returnCoil: ["Spring", 82, 49],
  guide: ["Guide", 76, 51],
  pin: ["Pin", 81, 85],
  rocker: ["Lever", 17, 85],
  followerSpring: ["Control spring", 22, 72],
} as const;
export const boostText = {
  cap: "Intake pressure reaches the upper chamber through a small hose. The blue arrows show pressure acting on the diaphragm. The hose carries a pressure signal, separate from the wastegate control.",
  diaphragm:
    "Pressure above the diaphragm pushes its centre down against the spring. The outer lip stays clamped. When pressure falls the spring lifts the centre back up.",
  rod: "The push rod moves with the diaphragm. Its changing profile lets the connecting pin move sideways as the rod descends.",
  returnCoil:
    "The compensator spring pushes up on the diaphragm. Its installed preload affects when the rod starts to move. This is separate from the governor speed spring.",
  guide:
    "The guide keeps the rod aligned. The seat and shims set the installed height of the compensator spring.",
  pin: "The pin slides across the pump, following the profile of the push rod. Its travel lets the control lever pivot.",
  rocker:
    "The control lever limits how far the governor can move toward more fuel. Boost relaxes that limit. At light throttle the governor link may never reach the stop.",
  followerSpring:
    "The small control spring keeps the lever and connecting pin against the push rod as its profile changes.",
};
export function BoostInfo({
  meter,
  open,
  patch,
}: {
  meter: MeterState;
  open: (id: string) => void;
  patch: (change: Partial<MeterState>) => void;
}) {
  return (
    <>
      <div className={s.sequence}>
        <small>Follow the pressure signal</small>
        <div>
          {(
            [
              "cap",
              "diaphragm",
              "rod",
              "pin",
              "rocker",
              "returnCoil",
              "followerSpring",
              "guide",
              "link",
              "ring",
            ] as const
          ).map((k) => {
            const label =
              k === "link"
                ? "Governor link"
                : k === "ring"
                  ? "Spill ring"
                  : boostTags[k][0];
            return (
              <button
                key={k}
                aria-label={"Follow " + label.toLowerCase()}
                aria-pressed={meter.focus === k}
                onClick={() =>
                  patch({
                    focus: k,
                    view: k in boostTargets ? meter.view : "boost",
                  })
                }
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
      <p className={m.note}>
        Compare Off boost and On boost at mid-lift. The orange band shows the
        delivery window. Stripes show the portion cut short by the boost limit.
        Lower the throttle and repeat to see when the governor takes over.
      </p>
      <p>
        Lost signal simulates intake boost with no pressure reaching the
        diaphragm. Several faults can give a similar symptom.
      </p>
      {[
        ["turbo.intake", "Trace intake pressure"],
        ["fault:membrane-leak", "Diaphragm leak"],
        ["fault:boost-binding", "Sticking linkage"],
        ["fault:boost-preload", "Spring preload"],
      ].map(([key, label]) => (
        <button key={key} onClick={() => open(key)}>
          {label}
          <ChevronRight />
        </button>
      ))}
    </>
  );
}

"use client";
import { useMemo, useState, type RefObject } from "react";
import {
  Activity,
  ChevronRight,
  GraduationCap,
  RotateCcw,
  X,
} from "lucide-react";
import { simulations } from "./engineCycle";
import {
  channels,
  eventFor,
  traces,
  type Channel,
  type Run,
  type Scenario,
} from "./instrumentSignals";
import s from "./instruments.module.css";

export function Instruments({
  run,
  cursor,
  inspect,
  check,
}: {
  run: Run;
  cursor: RefObject<HTMLDivElement | null>;
  inspect: (key: string, n: number, time?: number) => void;
  check: (key: string, target: string) => void;
}) {
  const [channel, select] = useState<Channel>("Burn");
  const rows = useMemo(() => traces(run, channel), [run, channel]);
  return (
    <div className={s.scope} role="group" aria-label="Virtual instruments">
      <div className={s.head}>
        <Activity size={14} /> Simulated cycle <span>0–720°</span>
      </div>
      <div className={s.group}>
        {channels.map((c) => (
          <button
            key={c}
            aria-pressed={channel === c}
            onClick={() => select(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <div className={s.legend}>
        <span>Simulation</span>
        <span>Healthy</span>
      </div>
      <div className={s.chart} ref={cursor}>
        {rows.map((row) => {
          const { n, label, path, reference } = row;
          return (
            <button
              key={n}
              title={
                path === reference
                  ? "Matches the healthy trace at this load."
                  : "Differs from the healthy trace at this load."
              }
              aria-label={
                n
                  ? "Inspect " + channel.toLowerCase() + " on cylinder " + n
                  : "Inspect boost at turbocharger"
              }
              onClick={() => {
                if (n) {
                  const event = eventFor(channel, n);
                  inspect(event.target, n, event.time);
                } else inspect("turbo.rotor", 0);
              }}
            >
              <span>{label}</span>
              <svg
                viewBox="0 0 360 26"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path className={s.base} d={reference} />
                <path className={s.live} d={path} />
              </svg>
              <ChevronRight size={12} />
            </button>
          );
        })}
        <i />
      </div>
      <small>
        {channel === "Burn"
          ? "Burn shows when each cylinder contributes power."
          : channel === "Needle"
            ? "Needle shows relative injector opening."
            : "Exhaust shows relative pulse energy at the turbine."}{" "}
        Select a row to inspect the part.
      </small>
      <div className={s.refs}>
        <button onClick={() => check("compression", "bottom.block")}>
          Compression check
        </button>
        <button onClick={() => check("boostPressure", "turbo.intake")}>
          Boost check
        </button>
      </div>
      <small>
        Compression and exhaust temperature are unavailable. Boost is relative.
      </small>
    </div>
  );
}
export type Practice = "blind" | "correct" | "revealed";
export function PracticeDesk({
  stage,
  compare,
  onGuess,
  reveal,
  next,
  exit,
  flip,
}: {
  stage: Practice;
  compare: boolean;
  onGuess: (g: Scenario) => boolean;
  reveal: () => void;
  next: () => void;
  exit: () => void;
  flip: () => void;
}) {
  const [fault, set] = useState("");
  const [n, pick] = useState(0);
  const [retry, again] = useState(false);
  const needsCylinder = simulations.find((s) => s.mode === fault)?.perCylinder;
  return (
    <div className={s.case} role="group" aria-label="Diagnostic practice">
      <div className={s.head}>
        <GraduationCap size={16} />{" "}
        {stage === "blind"
          ? "Unknown fault"
          : stage === "correct"
            ? "Correct diagnosis"
            : "Answer revealed"}
        <button
          aria-label={stage === "blind" ? "End practice" : "Close review"}
          title="End practice"
          onClick={exit}
        >
          <X size={15} />
        </button>
      </div>
      {stage === "blind" ? (
        <>
          <p>
            One fault is active. Change load and compare the traces before
            choosing a diagnosis.
          </p>
          <div className={s.guess}>
            <select
              aria-label="Your diagnosis"
              value={fault}
              onChange={(e) => {
                set(e.target.value);
                again(false);
              }}
            >
              <option value="">Choose a diagnosis</option>
              {simulations.map((x) => (
                <option key={x.mode} value={x.mode}>
                  {x.label}
                </option>
              ))}
            </select>
            {needsCylinder && (
              <select
                aria-label="Your cylinder"
                value={n}
                onChange={(e) => {
                  pick(Number(e.target.value));
                  again(false);
                }}
              >
                <option value="0">Cyl.</option>
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <option key={i} value={i}>
                    No. {i}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className={s.group}>
            <button
              disabled={!fault || (needsCylinder && !n)}
              onClick={() => again(!onGuess({ fault, cylinder: n }))}
            >
              Check diagnosis
            </button>
            <button onClick={reveal}>Reveal</button>
          </div>
          {retry && (
            <p role="status">
              Try again. Compare all six cylinders, then check shaft motion and
              bypass at light load.
            </p>
          )}
        </>
      ) : (
        <div className={s.group}>
          <button aria-pressed={compare} onClick={flip}>
            {compare ? "Show fault" : "Compare healthy"}
          </button>
          <button onClick={next}>
            <RotateCcw size={12} /> Next case
          </button>
        </div>
      )}
    </div>
  );
}

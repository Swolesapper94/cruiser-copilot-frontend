"use client";
import { useEffect, useRef, useMemo, useState, type RefObject } from "react";
import {
  Activity,
  ChevronRight,
  GraduationCap,
  RotateCcw,
  X,
} from "lucide-react";
import { VirtualStand, type StandControls } from "./VirtualStand";
import { simulations } from "./engineCycle";
import {
  channels,
  clues,
  eventFor,
  traces,
  type Channel,
  type Run,
  type Scenario,
} from "./instrumentSignals";
import s from "./instruments.module.css";

export function Instruments({
  stand,
  run,
  cursor,
  inspect,
  check,
}: {
  stand?: StandControls;
  run: Run;
  cursor: RefObject<HTMLDivElement | null>;
  inspect: (key: string, n: number, time?: number) => void;
  check: (key: string, target: string) => void;
}) {
  const [channel, select] = useState<Channel>("Delivery");
  const measurements = useMemo(() => clues(run), [run]);
  const rows = useMemo(() => traces(run, channel), [run, channel]);
  return (
    <div className={s.scope} role="group" aria-label="Virtual instruments">
      {stand && (
        <VirtualStand
          run={run}
          controls={stand}
          check={check}
          inspect={inspect}
        />
      )}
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
                  const event = eventFor(channel, n, run);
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
        {channel === "Delivery"
          ? "Pump pulses can reach a closed injector. Compare Delivery with Needle."
          : channel === "Burn"
            ? "Burn shows when each cylinder contributes power."
            : channel === "Needle"
              ? "Needle shows relative injector opening."
              : "Exhaust shows relative pulse energy at the turbine."}{" "}
        Select a row to inspect the part.
      </small>
      <div className={s.measure} role="group" aria-label="Pump signals">
        <div className={s.head}>
          Pump signals <span>Relative</span>
        </div>
        <small>
          White marks show healthy values at the same settings. Tap a row to
          follow the part.
        </small>
        {measurements.map(({ name, value, reference, target }) => (
          <button
            key={name}
            onClick={() => inspect(target, 0)}
            aria-label={"Inspect " + name.toLowerCase()}
          >
            <span>{name}</span>
            <span className={s.scale}>
              <meter aria-label={name} min="0" max="1" value={value} />
              <i style={{ left: Math.min(99, reference * 100) + "%" }} />
            </span>
            <ChevronRight size={12} />
          </button>
        ))}
      </div>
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
  choices,
  stage,
  compare,
  onGuess,
  reveal,
  next,
  exit,
  flip,
}: {
  stage: Practice;
  choices: typeof simulations;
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
  const casePanel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    casePanel.current?.scrollIntoView({ block: "nearest" });
  }, [stage]);
  const needsCylinder = simulations.find((s) => s.mode === fault)?.perCylinder;
  return (
    <div
      ref={casePanel}
      className={s.case}
      role="group"
      aria-label="Diagnostic practice"
    >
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
            One fault is active. Compare Delivery, Needle and Burn, then check
            pump signals at different speeds.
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
              {choices.map((x) => (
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
              Try again. One cylinder or all six? Check pump pressure, timer
              travel, fuel stroke and turbo response.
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

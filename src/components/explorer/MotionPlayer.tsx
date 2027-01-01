"use client";
import {
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  ChevronRight,
  Activity,
  GraduationCap,
  Network,
  RotateCcw,
  Layers,
  Settings2,
  Pause,
  Play,
  Route as RouteIcon,
  StepBack,
  StepForward,
  X,
} from "lucide-react";
import { standFaults } from "./pumpBench";
import { BenchControl } from "./PumpEvidence";
import type { scene } from "./scene";
import { destination } from "./graph";
import {
  coupled,
  cycleAt,
  degrees,
  firing,
  injection,
  operatingPoint,
  type EngineSettings,
  type PumpTransfer,
} from "./engineCycle";
import { axleRoute, differential } from "./runningGear";
import { engineModes, timeline, pathPainter, type Route } from "./motion";
import { useReducedMotion } from "./useReducedMotion";
import s from "./motion.module.css";

import { CircuitSession } from "./WiringLab";
import { diagrams } from "./circuitData";
import { ClusterPanel } from "./ClusterPanel";
import { HydraulicControls } from "./HydraulicControls";
import { Instruments, PracticeDesk, type Practice } from "./Instruments";
import { EngineLoop, paintLoop } from "./EngineLoop";
import {
  mystery,
  correctAnswer,
  candidates,
  finding,
  liftMark,
} from "./instrumentSignals";
import { Orbit } from "./Ontology";
import type { PumpTarget } from "./driveLink";
import type { Profile, FuelBook } from "./fuelBook";
const loads = [0.36, 0.43, 0.65];
type Props = {
  startPractice: boolean;
  startCluster: boolean;
  cloud: boolean;
  entered: () => void;
  entry?: PumpTransfer;
  fit: EngineSettings["fit"];
  profile: Profile;
  book?: FuelBook;
  choices: Route[];
  route?: Route;
  setRoute: (id: string) => void;
  engineRef: RefObject<ReturnType<typeof scene> | null>;
  inspect: (target: string) => void;
  explodeDrive: (key: PumpTarget) => void;
  busy: boolean;
  exposed: boolean;
  together: boolean;
  toggle: () => void;
};
export function MotionPlayer(props: Props) {
  const route = props.route;
  const apply = props.choices.find((r) => r.domain === "hydraulic");
  if (!route)
    return (
      <div className={s.start}>
        {apply && (
          <button
            disabled={props.busy}
            onClick={() => props.setRoute(apply.id)}
          >
            Trace valve body <ChevronRight size={15} />
          </button>
        )}
        <button
          disabled={props.busy}
          onClick={() => props.setRoute(props.choices[0].id)}
        >
          <RouteIcon size={16} /> Animate operation <ChevronRight size={15} />
        </button>
      </div>
    );
  return (
    <Panel
      key={
        coupled(route.id)
          ? "engine"
          : route.domain === "hydraulic"
            ? "hydraulic"
            : route.id
      }
      {...props}
      route={route}
    />
  );
}
function Panel({
  startPractice,
  startCluster,
  cloud,
  entered,
  entry,
  fit,
  route,
  choices,
  profile,
  book,
  setRoute,
  engineRef,
  inspect,
  explodeDrive,
  busy,
  exposed,
  toggle,
  together,
}: Props & { route: Route }) {
  const [running, play] = useState<boolean | undefined>(entry?.playing);
  const reduced = useReducedMotion();
  const playing = running ?? !reduced;
  const [selected, focus] = useState(0);
  const [speed, rate] = useState(1);
  const cycle = coupled(route.id);
  const [nozzle, setNozzle] = useState(0);
  const [fault, setFault] = useState("");
  const [load, setLoad] = useState(entry?.throttle ?? loads[1]);
  const [bench, setBench] = useState(entry?.bench);
  const [rpm, setRpm] = useState(entry?.rpm ?? 2200);
  const [warm, setWarm] = useState(entry?.warm ?? 1);
  const loop = useRef<HTMLDivElement>(null);
  const simulations = candidates(fit);
  const [cylinder, setCylinder] = useState(1);
  const [study, studyPart] = useState<{ target: string; key: string }>();
  const [exercise, chooseExercise] = useState("run");
  const [withCluster, openCluster] = useState(startCluster);
  const [circuit, openCircuit] = useState<{ target: string; branch: string }>();
  const [practice, practiceMode] = useState<Practice>();
  const [compare, compareRun] = useState(false);
  const [expanded, expand] = useState(!!entry?.bench);
  const blind = practice === "blind";
  const cursor = useRef<HTMLDivElement>(null);
  const example = simulations.find((s) => s.mode === fault);
  const point = useMemo(
    () =>
      operatingPoint(
        load,
        compare || (fault === "cold-advance" && fit === "absent") ? "" : fault,
        cylinder,
        { rpm, warm, fit, bench, stand: !!bench && !practice },
      ),
    [load, fault, cylinder, compare, rpm, warm, fit, bench, practice],
  );
  const travel = useRef({ point, offset: 0 });
  const gauges = useRef<HTMLDivElement>(null);
  const channels = timeline(route);
  const steps = cycle
    ? firing.map((n, i) => {
        if (route.id === "cycle") return ["bottom.piston" + n];
        if (route.id === "valves")
          return ["valvetrain.intake" + n, "valvetrain.exhaust" + n];
        if (route.id === "needle") return ["injectors.needle"];
        if (route.id === "boost") return ["turbo.rotor"];
        return channels[Math.floor((i * channels.length) / firing.length)];
      })
    : channels;
  const count = channels.length;
  const total = steps.length;
  const time = useRef(entry?.t ?? 0);
  const refresh = useRef<(resume?: boolean) => void>(() => {});
  const hydraulic = route.domain === "hydraulic";
  const [trace, showTrace] = useState(hydraulic);
  const slider = useRef<HTMLInputElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const reading = useRef<HTMLSpanElement>(null);
  const canTrace = !together && route.id !== "cycle" && route.id !== "valves";
  const overlays = trace && canTrace;
  // Keep a single running clock and trace while the slider emits input.
  // Apply the new operating point at the current mechanical phase.
  useLayoutEffect(() => {
    const prior = travel.current;
    if (prior.point !== point) {
      const t = time.current;
      travel.current = {
        point,
        offset: prior.offset + prior.point.at(t).angle - point.at(t).angle,
      };
      refresh.current(playing);
    }
  }, [point, playing]);
  useEffect(() => {
    if (busy || !engineRef.current) return;
    const engine = engineRef.current;
    function operate(play: boolean) {
      const point = travel.current.point;
      const t = time.current;
      const state = point.at(t);
      state.angle += travel.current.offset;
      engine!.operate(t, play, nozzle, state);
    }
    const canvas = document.createElement("canvas");
    canvas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
    canvas.setAttribute("aria-hidden", "true");
    canvas.dataset.route = together ? "running" : route.id;
    const strip = document.createElement("div");
    strip.className = s.strip;
    strip.setAttribute("aria-label", "Cylinder strokes from front to rear");
    const tiles = Array.from({ length: together ? 6 : 0 }, (_, i) => {
      const tile = document.createElement("span");
      const tag = document.createElement("b");
      tag.textContent = String(i + 1).padStart(2, "0");
      const value = document.createElement("span");
      tile.append(tag, value);
      strip.append(tile);
      return { value, tile };
    });
    const painter = overlays ? pathPainter(canvas, route) : undefined;
    const keys = [...new Set(route.paths.flat())];
    let last = -1,
      previous = 0,
      frame = 0;
    function paint() {
      const point = travel.current.point;
      const at = time.current % total;
      cursor.current?.style.setProperty("--at", String(at / total));
      if (slider.current) slider.current.value = String(at);
      if (readout.current)
        readout.current.textContent = cycle
          ? Math.floor(at * degrees + 1e-8) + "° / 720°"
          : Math.floor((at / total) * 100) + "%";
      const step = Math.floor(at);
      if (step !== last) {
        last = step;
        focus(step);
        canvas.dataset.step = String(step);
      }
      if (together)
        tiles.forEach(({ tile, value }, i) => {
          const a = cycleAt(at, i + 1);
          const index = Math.floor(a / 180);
          const missed = point.miss === i + 1 && index === 0;
          const stroke = missed
            ? "Miss"
            : ["Power", "Exhaust", "Intake", "Compress"][index];
          tile.dataset.missed = String(missed);
          if (value.textContent !== stroke) {
            value.textContent = stroke;
            tile.dataset.stroke = String(index);
          }
          tile.style.setProperty("--progress", (a % 180) / 1.8 + "%");
        });
      if (loop.current) paintLoop(loop.current, time.current, point);
      if (reading.current) {
        const n = nozzle || firing[Math.round(at) % 6];
        const inj = injection(at, n, point.blocked, point.pump);
        const turbo = point.at(time.current);
        if (gauges.current) {
          const values = [turbo.speed, turbo.boost, turbo.bypass];
          for (let i = 0; i < 3; i++) {
            const meter = gauges.current.children[i] as HTMLElement;
            meter.style.setProperty(
              "--gauge",
              Math.min(100, values[i] * 100) + "%",
            );
          }
        }
        const info =
          route.id === "needle"
            ? "No. " +
              n +
              " · " +
              (point.blocked === n && !blind
                ? "Stuck closed"
                : inj.second > 0
                  ? "Main lift"
                  : inj.lift > 0
                    ? "Pre-lift"
                    : "Seated")
            : route.id === "boost"
              ? turbo.speed === 0 && !blind
                ? "Shaft stopped"
                : turbo.bypass === 1 && !blind
                  ? "Gate stuck open"
                  : turbo.bypass > 0.01
                    ? "Bypass open"
                    : "Gate closed"
              : "Cam " + Math.floor((at * degrees) / 2) + "°";
        if (info !== reading.current.textContent)
          reading.current.textContent = info;
      }
      if (painter) {
        const frame = point.at(time.current);
        painter.draw((at * count) / total, {
          stopped: frame.speed === 0,
          gateOpen: frame.bypass > 0.01,
          needleClosed:
            point.blocked === (nozzle || firing[Math.round(at) % 6]),
        });
      }
    }
    function tick(now: number) {
      const point = travel.current.point;
      if (
        previous &&
        !document.hidden &&
        !document.querySelector("dialog[open]")
      ) {
        // Slow briefly across the missing torque impulse, keeping every
        // mechanically connected part on the same crank clock.
        const missedAngle = point.miss
          ? cycleAt(time.current, point.miss)
          : 180;
        const coast =
          missedAngle < 180
            ? 1 - 0.29 * Math.sin((missedAngle * Math.PI) / 180) ** 2
            : 1;
        time.current +=
          (speed *
            (cycle ? point.settings.rpm / 2200 : 1) *
            coast *
            Math.min(120, now - previous)) /
          1450;
        operate(true);
      }
      previous = now;
      frame = requestAnimationFrame(tick);
    }
    const detach = engine.trace(
      canvas,
      keys,
      (points) => {
        canvas.dataset.parts = String(points.size);
        painter?.layout(points);
        paint();
      },
      (target, n) => {
        play(false);
        if (target.startsWith("injectors.")) setNozzle(n);
        inspect(target);
      },
    );
    if (together) canvas.parentElement?.append(strip);
    refresh.current = (resume = false) => {
      operate(resume);
      paint();
    };
    operate(playing);
    if (playing) frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      strip.remove();
      detach();
      refresh.current = () => {};
    };
  }, [
    engineRef,
    route,
    busy,
    total,
    speed,
    playing,
    cycle,
    overlays,
    together,
    count,
    nozzle,
    blind,
    expanded,
    inspect,
  ]);
  function seek(at: number) {
    play(false);
    const base = cycle ? Math.floor(time.current / total) * total : 0;
    time.current = base + (at < 0 ? total - 1 : at % total);
    refresh.current();
  }
  function inspectCylinder(n: number) {
    setNozzle(n);
    setCylinder(n);
    seek(
      (firing.indexOf(n) +
        Math.max(0.001, liftMark(point.pump, "Main lift")) +
        total) %
        total,
    );
  }
  function activateBench(b: import("./pumpBench").BenchPoint) {
    setFault("");
    expand(true);
    setBench(b);
    setRpm(b.rpm);
    setWarm(1);
    if (b.channel === "delivery") setLoad(1);
    else if (bench?.channel === "delivery") setLoad(loads[1]);
    studyPart(undefined);
    play(!reduced);
  }
  function changeFault(id: string) {
    if (id && bench && !standFaults(bench).includes(id)) setBench(undefined);
    setFault(id);
    if (simulations.find((s) => s.mode === id)?.perCylinder)
      inspectCylinder(nozzle || firing[selected]);
    if (id && !exposed) toggle();
  }
  function newCase() {
    setBench(undefined);
    const next = mystery(practice ? fault : "", Math.random, fit);
    setLoad(loads[2]);
    setRpm(2200);
    setWarm(1);
    setFault(next.fault);
    setCylinder(next.cylinder);
    setNozzle(0);
    practiceMode("blind");
    compareRun(false);
    expand(true);
    time.current = 0;
    if (!together) setRoute("running");
    else if (!exposed) toggle();
    play(!reduced);
  }
  const launch = useEffectEvent(() => {
    if (startPractice && together) newCase();
    entered();
  });
  useEffect(() => {
    if (busy || (!startPractice && !entry)) return;
    const frame = requestAnimationFrame(() => launch());
    return () => cancelAnimationFrame(frame);
  }, [busy, startPractice, entry]);
  function endCase() {
    practiceMode(undefined);
    compareRun(false);
    setFault("");
    setNozzle(0);
    setCylinder(1);
  }
  function followLoop(target: string) {
    play(false);
    const n = firing[Math.round(time.current) % firing.length];
    if (target === "injectors.needle") setNozzle(n);
    inspect(target === "bottom.piston" ? target + n : target);
  }
  function inspectExample(key: string) {
    play(false);
    if (!blind && key.startsWith("injectors.") && point.miss)
      setNozzle(point.miss);
    inspect(key);
  }
  return (
    <>
      <section className={s.panel} aria-label="Operation trace">
        <div className={s.top}>
          <Settings2 size={15} />
          {cycle ? "1HD-T · Four-stroke cycle" : axleRoute(route.assembly) ? "Differential" : "Mechanism"}
          <button
            title="Close animation"
            aria-label="Close trace"
            onClick={() => setRoute("")}
          >
            <X size={15} />
          </button>
        </div>
        <select
          aria-label="Operating mode"
          value={together ? "running" : hydraulic ? "apply-D-1" : route.id}
          onChange={(e) => setRoute(e.target.value)}
        >
          {cycle && <option value="running">Running engine</option>}
          {(cycle
            ? [...engineModes, ...choices.filter((r) => !coupled(r.id))]
            : choices
          )
            .filter((r) => r.domain !== "hydraulic" || r.id === "apply-D-1")
            .map((r) => (
              <option key={r.id} value={r.id}>
                {r.domain === "hydraulic"
                  ? "Valve body · pressure paths"
                  : r.name}
              </option>
            ))}
        </select>
        {hydraulic && (
          <HydraulicControls
            id={route.id}
            change={setRoute}
            inspect={inspectExample}
            explore={(target) => {
              play(false);
              studyPart({ target, key: "" });
            }}
          />
        )}
        <div className={s.row}>
          <button
            aria-label="Previous stage"
            onClick={() => seek(selected - 1)}
          >
            <StepBack size={15} />
          </button>
          <button
            className={s.play}
            aria-label={playing ? "Pause operation" : "Play operation"}
            onClick={() => play(!playing)}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button aria-label="Next stage" onClick={() => seek(selected + 1)}>
            <StepForward size={15} />
          </button>
          <button
            aria-label="Operation speed"
            onClick={() => rate(speed === 2 ? 0.5 : speed * 2)}
          >
            {speed}×
          </button>
          <small>
            <span ref={readout} />
          </small>
        </div>
        <input
          className={s.scrub}
          ref={slider}
          type="range"
          min={0}
          max={total - 0.001}
          defaultValue={0}
          step={0.001}
          aria-label="Mechanism position"
          onChange={(e) => seek(e.target.valueAsNumber)}
        />
        {axleRoute(route.assembly) && <div className={s.reading} aria-label="Relative shaft speeds">
          <small>Case 1×</small>
          <span>LH {differential(route.id,1).left.toFixed(2)}× · RH {differential(route.id,1).right.toFixed(2)}×</span>
        </div>}
        {cycle && (
          <div className={s.reading}>
            <small>Firing order</small>
            <span ref={reading} />
          </div>
        )}
        <div className={s.steps} role="group" aria-label="Operation stages">
          {steps.map((stage, i) => (
            <button
              key={i}
              aria-label={
                "Stage " +
                (i + 1) +
                " · " +
                stage.map((id) => destination(id).name).join(" and ")
              }
              aria-pressed={i === selected}
              data-miss={cycle && !blind && point.miss === firing[i]}
              data-past={i < selected}
              onClick={() => seek(i)}
            >
              {cycle ? firing[i] : i + 1}
            </button>
          ))}
        </div>
        {cycle && <EngineLoop host={loop} run={point} follow={followLoop} />}
        {route.id === "needle" && (
          <>
            <select
              aria-label="Injector cylinder"
              value={nozzle}
              onChange={(e) => {
                const n = Number(e.target.value);
                setNozzle(n);
                if (n) seek(firing.indexOf(n));
              }}
            >
              <option value="0">Follow all six injectors</option>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  Injector {n}
                </option>
              ))}
            </select>
            <div className={s.tools}>
              {["Pre-lift", "Main lift", "Reseat"].map((label) => (
                <button
                  key={label}
                  onClick={() =>
                    seek(
                      ((nozzle
                        ? firing.indexOf(nozzle)
                        : Math.round(time.current)) +
                        liftMark(point.pump, label) +
                        6) %
                        6,
                    )
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </>
        )}
        {cycle && (
          <div className={s.bench} aria-label="Engine simulation" role="group">
            <div
              className={s.loads}
              role="group"
              aria-label="Simulated engine load"
            >
              <small>Load</small>
              {(["Light", "Cruise", "High"] as const).map((label, i) => (
                <button
                  key={label}
                  aria-pressed={load === loads[i]}
                  onClick={() => {
                    setBench(undefined);
                    setLoad(loads[i]);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            {!practice && (!fault || bench) && (
              <BenchControl
                origin="pump.timer"
                active={point.pump.frame.bench}
                clear={() => {
                  setBench(undefined);
                  setFault("");
                }}
                apply={activateBench}
                open={() => {
                  play(false);
                  studyPart({ target: "pump", key: "evidence:calibration" });
                }}
              />
            )}
            <div className={s.settings}>
              <label>
                <span>Engine RPM</span>
                <input
                  type="range"
                  aria-label="Engine RPM"
                  min={900}
                  max={3600}
                  step={5}
                  value={rpm}
                  onChange={(e) => {
                    setBench(undefined);
                    setRpm(e.target.valueAsNumber);
                  }}
                />
                <output>{rpm}</output>
              </label>
              <details>
                <summary>
                  Throttle {Math.round(load * 100)}%
                  {fit !== "absent" &&
                    " · " +
                      (warm === 1 ? "Warm" : warm === 0 ? "Cold" : "Warming")}
                </summary>
                <label>
                  <span>Throttle</span>
                  <input
                    type="range"
                    aria-label="Throttle"
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(load * 100)}
                    onChange={(e) => {
                      setBench(undefined);
                      setLoad(e.target.valueAsNumber / 100);
                    }}
                  />
                  <output>{Math.round(load * 100)}%</output>
                </label>
                {fit !== "absent" && (
                  <label>
                    <span>Fuel temp</span>
                    <input
                      type="range"
                      aria-label="Fuel temp"
                      min={0}
                      max={100}
                      step={1}
                      value={Math.round(warm * 100)}
                      onChange={(e) => {
                        setBench(undefined);
                        setWarm(e.target.valueAsNumber / 100);
                      }}
                    />
                    <output>
                      {warm === 1
                        ? "Warm"
                        : warm === 0
                          ? "Cold"
                          : Math.round(warm * 100) + "%"}
                    </output>
                  </label>
                )}
                <small>
                  {fit === "example"
                    ? "Optional ACSD example. Fitment unknown. "
                    : fit === "absent"
                      ? "Hydraulic advance only. "
                      : "ACSD fitted profile. "}
                  Speed is held steady. Load presets set throttle.{" "}
                  {bench?.channel === "delivery"
                    ? "The selected bench point controls metering."
                    : "Intake pressure feeds back to the pump."}
                </small>
              </details>
            </div>
            <div
              className={s.gauges}
              ref={gauges}
              aria-label="Relative turbo response"
            >
              {["Shaft speed", "Boost", "Bypass"].map((label) => (
                <span key={label}>
                  {label}
                  <i />
                </span>
              ))}
            </div>
            <div className={s.tools}>
              <button
                aria-expanded={expanded}
                onClick={() => expand((v) => !v)}
              >
                <Activity size={14} /> Instruments
              </button>
              {!practice && (
                <button onClick={newCase}>
                  <GraduationCap size={15} /> Blind practice
                </button>
              )}
            </div>
            {!practice &&
              !point.settings.stand &&
              profile.chassis !== "2" &&
              profile.engine !== "1" &&
              profile.cluster !== "1" && (
                <>
                  <button
                    className={s.clusterToggle}
                    aria-expanded={withCluster}
                    onClick={() => openCluster(!withCluster)}
                  >
                    Instrument cluster <ChevronRight size={15} />
                  </button>
                  {withCluster && (
                    <ClusterPanel
                      id={exercise}
                      choose={chooseExercise}
                      profile={profile}
                      run={point}
                      inspect={inspectExample}
                      explore={(target) => {
                        play(false);
                        studyPart({ target, key: "" });
                      }}
                      trace={(target, branch) => {
                        play(false);
                        openCircuit({ target, branch });
                      }}
                    />
                  )}
                </>
              )}
            {practice && (
              <PracticeDesk
                choices={simulations}
                stage={practice}
                key={practice}
                compare={compare}
                onGuess={(guess) => {
                  const correct = correctAnswer({ fault, cylinder }, guess);
                  if (correct) {
                    play(false);
                    practiceMode("correct");
                  }
                  return correct;
                }}
                reveal={() => {
                  play(false);
                  practiceMode("revealed");
                }}
                flip={() => {
                  play(false);
                  compareRun((v) => !v);
                }}
                next={newCase}
                exit={endCase}
              />
            )}
            {!practice && (
              <div className={s.sim}>
                <select
                  aria-label="Simulated fault"
                  value={fault}
                  onChange={(e) => changeFault(e.target.value)}
                >
                  <option value="">Simulate a fault…</option>
                  {simulations.map((item) => (
                    <option key={item.mode} value={item.mode}>
                      {item.label}
                    </option>
                  ))}
                </select>
                {example?.perCylinder && (
                  <select
                    aria-label="Affected cylinder"
                    value={cylinder}
                    onChange={(e) => inspectCylinder(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option value={n} key={n}>
                        No. {n}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
            {example && !blind && (
              <>
                {practice && (
                  <strong className={s.answer}>
                    {compare
                      ? "Healthy comparison"
                      : example.label +
                        (example.perCylinder ? " · No. " + cylinder : "")}
                  </strong>
                )}
                {!compare && (
                  <p role="status">
                    {example.perCylinder ? "No. " + cylinder + " · " : ""}
                    {finding[example.mode]}
                  </p>
                )}
                <div className={s.tools}>
                  <button
                    onClick={() => {
                      if (example.mode === "cylinder") {
                        inspectCylinder(cylinder);
                        inspect("bottom.piston" + cylinder);
                      } else inspectExample(example.target);
                    }}
                  >
                    Inspect{" "}
                    {example.perCylinder
                      ? (example.mode === "cylinder"
                          ? "cylinder "
                          : "injector ") + cylinder
                      : example.mode === "boost-control"
                        ? "gate"
                        : example.mode === "rotor-contact"
                          ? "shaft"
                          : destination(example.target).name}
                  </button>
                  <button
                    onClick={() => {
                      play(false);
                      studyPart({
                        target: example.target,
                        key: "fault:" + example.mode,
                      });
                    }}
                  >
                    <Network size={14} /> Fault &amp; tests
                  </button>
                </div>
                {practice ? (
                  <button className={s.restore} onClick={endCase}>
                    End practice
                  </button>
                ) : (
                  <button className={s.restore} onClick={() => changeFault("")}>
                    <RotateCcw size={13} /> Restore healthy engine
                  </button>
                )}
              </>
            )}
            {expanded && (
              <Instruments
                stand={
                  !practice &&
                  (!fault || bench) &&
                  (!profile.engine || profile.engine === "0")
                    ? {
                        change: changeFault,
                        select: () => {
                          play(false);
                          studyPart({
                            target: "pump",
                            key: "evidence:calibration",
                          });
                        },
                      }
                    : undefined
                }
                run={point}
                cursor={cursor}
                inspect={(target, n, at) => {
                  if (at !== undefined) seek(at);
                  else play(false);
                  if (
                    target.startsWith("injectors.") ||
                    (target === "pump.plunger" && n)
                  )
                    setNozzle(n);
                  inspect(target);
                }}
                check={(check, target) => {
                  play(false);
                  studyPart({ key: "check:" + check, target });
                }}
              />
            )}
          </div>
        )}
        <div className={s.part}>
          {steps[selected].map((key) => (
            <button
              key={key}
              onClick={() => {
                play(false);
                inspect(key);
              }}
              title="Select a part to open its component map"
            >
              <span>{destination(key).name}</span>
              <ChevronRight size={15} />
            </button>
          ))}
        </div>
        <div className={s.tools}>
          <button aria-pressed={exposed} onClick={toggle}>
            <Layers size={14} />
            {exposed ? "Show housings" : "Expose drive"}
          </button>
          {canTrace && (
            <button aria-pressed={trace} onClick={() => showTrace((v) => !v)}>
              <RouteIcon size={14} />
              {trace ? "Hide trace" : "Show trace"}
            </button>
          )}
        </div>
        {cycle && !together && (
          <button className={s.back} onClick={() => setRoute("running")}>
            View running engine <ChevronRight size={15} />
          </button>
        )}
        <p>
          {together
            ? bench?.channel === "delivery"
              ? "The crank drives the pump. The selected bench point sets delivery while the turbo responds to combustion."
              : "Select a stage above to pause at the same crank angle. Blue marks the delivery pulse, amber the burn and orange the exhaust. The turbo feeds intake pressure back to the pump."
            : route.detail}
        </p>
        <small>
          {route.sources[0].manual} ·{" "}
          {together
            ? "EM · FU · TC"
            : route.sources.map((s) => s.printedPage).join(" / ")}{" "}
          ·{" "}
          {together
            ? "Illustrative timing and pipe routing. Verify outlet positions before service."
            : cycle
              ? "Illustrative timing and relative gauges"
              : "Illustrative motion"}
        </small>
      </section>
      {circuit && !busy && (
        <CircuitSession
          profile={profile}
          book={book}
          engineRef={engineRef}
          target={circuit.target}
          initialBranch={circuit.branch}
          senderExercise={exercise}
          onSenderChange={chooseExercise}
          options={diagrams(profile)}
          cloud={cloud}
          meterFirst={false}
          follow={inspectExample}
          busy={busy}
          onClose={() => openCircuit(undefined)}
          close={() => openCircuit(undefined)}
        />
      )}
      {study && (
        <Orbit
          engineRef={engineRef}
          modelState=""
          root={study.target}
          profile={profile}
          book={book}
          testKey={study.key}
          activeBench={point.pump.frame.bench}
          applyBench={
            cycle && !practice && (!fault || bench) ? activateBench : undefined
          }
          close={() => studyPart(undefined)}
          follow={inspectExample}
          explodeDrive={explodeDrive}
        />
      )}
    </>
  );
}

"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import {
  ChevronRight,
  Layers,
  Settings2,
  Pause,
  Play,
  Route as RouteIcon,
  StepBack,
  StepForward,
  X,
} from "lucide-react";
import type { scene } from "./scene";
import { destination } from "./graph";
import {
  coupled,
  cycleAt,
  degrees,
  firing,
  injection,
  turboAt,
} from "./engineCycle";
import { engineModes, timeline, pathPainter, type Route } from "./motion";
import { useReducedMotion } from "./useReducedMotion";
import s from "./motion.module.css";

type Props = {
  choices: Route[];
  route?: Route;
  setRoute: (id: string) => void;
  engineRef: RefObject<ReturnType<typeof scene> | null>;
  inspect: (target: string) => void;
  busy: boolean;
  exposed: boolean;
  together: boolean;
  toggle: () => void;
};
export function MotionPlayer(props: Props) {
  const route = props.route;
  if (!route)
    return (
      <div className={s.start}>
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
      key={coupled(route.id) ? "engine" : route.id}
      {...props}
      route={route}
    />
  );
}
function Panel({
  route,
  choices,
  setRoute,
  engineRef,
  inspect,
  busy,
  exposed,
  toggle,
  together,
}: Props & { route: Route }) {
  const [running, play] = useState<boolean>();
  const reduced = useReducedMotion();
  const playing = running ?? !reduced;
  const [selected, focus] = useState(0);
  const [speed, rate] = useState(1);
  const cycle = coupled(route.id);
  const [nozzle, setNozzle] = useState(0);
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
  const time = useRef(0);
  const refresh = useRef(() => {});
  const [trace, showTrace] = useState(false);
  const slider = useRef<HTMLInputElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const reading = useRef<HTMLSpanElement>(null);
  const canTrace = !together && route.id !== "cycle" && route.id !== "valves";
  const overlays = trace && canTrace;
  useEffect(() => {
    if (busy || !engineRef.current) return;
    const engine = engineRef.current;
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
      const at = time.current % total;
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
          const stroke = ["Power", "Exhaust", "Intake", "Compress"][index];
          if (value.textContent !== stroke) {
            value.textContent = stroke;
            tile.dataset.stroke = String(index);
          }
          tile.style.setProperty("--progress", (a % 180) / 1.8 + "%");
        });
      if (reading.current) {
        const n = nozzle || firing[Math.round(at) % 6];
        const inj = injection(at, n);
        const turbo = turboAt(time.current);
        const info =
          route.id === "needle"
            ? "No. " +
              n +
              " · " +
              (inj.second > 0
                ? "Main lift"
                : inj.lift > 0
                  ? "Pre-lift"
                  : "Seated")
            : route.id === "boost"
              ? (turbo.gate > 0.02 ? "Bypass open" : "Gate closed") +
                " · " +
                (turbo.flow > 0.66 ? "High" : "Light") +
                " load"
              : "Cam " + Math.floor((at * degrees) / 2) + "°";
        if (info !== reading.current.textContent)
          reading.current.textContent = info;
      }
      painter?.draw((at * count) / total);
    }
    function tick(now: number) {
      if (
        previous &&
        !document.hidden &&
        !document.querySelector("dialog[open]")
      ) {
        time.current += (speed * Math.min(120, now - previous)) / 1450;
        engine.operate(time.current, true, nozzle);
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
    refresh.current = () => {
      engine.operate(time.current, false, nozzle);
      paint();
    };
    engine.operate(time.current, playing, nozzle);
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
    inspect,
  ]);
  function seek(at: number) {
    play(false);
    const base = cycle ? Math.floor(time.current / total) * total : 0;
    time.current = base + (at < 0 ? total - 1 : at % total);
    refresh.current();
  }
  return (
    <section className={s.panel} aria-label="Operation trace">
      <div className={s.top}>
        <Settings2 size={15} />
        {cycle ? "1HD-T · Four-stroke cycle" : "Mechanism"}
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
        value={together ? "running" : route.id}
        onChange={(e) => setRoute(e.target.value)}
      >
        {cycle && <option value="running">Running engine</option>}
        {(cycle
          ? [...engineModes, ...choices.filter((r) => !coupled(r.id))]
          : choices
        ).map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
          </option>
        ))}
      </select>
      <div className={s.row}>
        <button aria-label="Previous stage" onClick={() => seek(selected - 1)}>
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
            data-past={i < selected}
            onClick={() => seek(i)}
          >
            {cycle ? firing[i] : i + 1}
          </button>
        ))}
      </div>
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
            {[
              ["Pre-lift", -6],
              ["Main lift", 3],
              ["Reseat", 20],
            ].map(([label, a]) => (
              <button
                key={label}
                onClick={() =>
                  seek(
                    ((nozzle
                      ? firing.indexOf(nozzle)
                      : Math.round(time.current)) +
                      Number(a) / degrees +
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
      <div className={s.part}>
        {steps[selected].map((key) => (
          <button
            key={key}
            onClick={() => {
              play(false);
              inspect(key);
            }}
            title="Select part for ontology"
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
          ? "Amber marks the power stroke. Select moving hardware to inspect it at this crank angle. Turbo speed varies with simulated load. Pipe bends and timing are illustrative."
          : route.detail}
      </p>
      <small>
        {route.sources[0].manual} ·{" "}
        {together
          ? "EM · FU · TC"
          : route.sources.map((s) => s.printedPage).join(" / ")}{" "}
        · Illustrative motion
      </small>
    </section>
  );
}

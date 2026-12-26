"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import {
  ChevronRight,
  Pause,
  Play,
  Route as RouteIcon,
  StepBack,
  StepForward,
  X,
} from "lucide-react";
import type { scene } from "./scene";
import { destination } from "./graph";
import { timeline, pathPainter, type Route } from "./motion";
import { useReducedMotion } from "./useReducedMotion";
import s from "./motion.module.css";

type Props = {
  choices: Route[];
  route?: Route;
  setRoute: (id: string) => void;
  engineRef: RefObject<ReturnType<typeof scene> | null>;
  inspect: (target: string) => void;
  busy: boolean;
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
  return <Panel key={route.id} {...props} route={route} />;
}
function Panel({
  route,
  choices,
  setRoute,
  engineRef,
  inspect,
  busy,
}: Props & { route: Route }) {
  const [running, play] = useState<boolean>();
  const reduced = useReducedMotion();
  const playing = running ?? !reduced;
  const [selected, focus] = useState(0);
  const [speed, rate] = useState(1);
  const steps = timeline(route);
  const total = steps.length;
  const time = useRef(0);
  const refresh = useRef(() => {});
  const [missing, unavailable] = useState(false);
  useEffect(() => {
    const engine = engineRef.current;
    if (busy || !engine) return;
    const canvas = document.createElement("canvas");
    canvas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
    canvas.setAttribute("aria-hidden", "true");
    canvas.dataset.route = route.id;
    const painter = pathPainter(canvas, route);
    const keys = [...new Set(route.paths.flat())];
    let last = -1,
      previous = 0,
      frame = 0;
    function paint() {
      const step = Math.floor(time.current);
      if (step !== last) {
        last = step;
        focus(step);
        canvas.dataset.step = String(step);
      }
      painter.draw(time.current);
    }
    function tick(now: number) {
      if (
        previous &&
        !document.hidden &&
        !document.querySelector("dialog[open]")
      ) {
        time.current =
          (time.current + (speed * Math.min(120, now - previous)) / 1450) %
          total;
        paint();
      }
      previous = now;
      frame = requestAnimationFrame(tick);
    }
    const detach = engine.trace(canvas, keys, (points) => {
      canvas.dataset.parts = String(points.size);
      unavailable(points.size !== keys.length);
      painter.layout(points);
      paint();
    });
    refresh.current = paint;
    if (playing) frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      detach();
      refresh.current = () => {};
    };
  }, [engineRef, route, busy, total, speed, playing]);
  function seek(at: number) {
    play(false);
    time.current = (at + total) % total;
    refresh.current();
  }
  return (
    <section className={s.panel} aria-label="Operation trace">
      <div className={s.top}>
        <RouteIcon size={15} />
        Operation trace
        <button aria-label="Close trace" onClick={() => setRoute("")}>
          <X size={15} />
        </button>
      </div>
      <select
        aria-label="Operating mode"
        value={route.id}
        onChange={(e) => setRoute(e.target.value)}
      >
        {choices.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
          </option>
        ))}
      </select>
      {missing ? (
        <p role="status">
          Open the full assembly to see every part of this path.
        </p>
      ) : (
        <>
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
              {selected + 1} / {total}
            </small>
          </div>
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
                {i + 1}
              </button>
            ))}
          </div>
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
        </>
      )}
      <p>{route.detail}</p>
      <small>
        {route.sources[0].manual} ·{" "}
        {route.sources.map((s) => s.printedPage).join(" / ")} · Functional
        diagram
      </small>
    </section>
  );
}

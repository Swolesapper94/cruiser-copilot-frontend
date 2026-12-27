"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  ArrowLeft,
  Box,
  ChevronRight,
  Focus,
  Layers,
  Minus,
  Network,
  Pause,
  Play,
  Plus,
  RotateCcw,
  StepBack,
  StepForward,
  X,
} from "lucide-react";
import {
  GarageBar,
  useGarage,
  useGarageCommands,
} from "../repair/GarageControls";
import { namedPart } from "../repair/voice";
import { driveReading, lobes } from "./pumpDrive";
import {
  driveKey,
  type DriveKey,
  type DriveContext,
  type DriveBookmark,
} from "./driveLink";
import { useReducedMotion } from "./useReducedMotion";
import { label } from "./network";
import type { Route } from "./motion";
import type { scene } from "./scene";
import s from "./drive.module.css";

const contexts = [
  ["pair", "Pair only"],
  ["rollers", "With rollers"],
  ["pump", "Ghost pump"],
] as const;
const explanations = {
  "pump.cam":
    "The shaft turns the camplate. Its lobes ride over the rollers and push the plunger along the pump axis.",
  "pump.plunger":
    "The pin turns the plunger with the camplate. Both springs compress as it advances and push it back as the cam descends.",
  "pump.rollers":
    "Four rollers turn in the ring. The ring stays fixed for this demonstration, providing the surface the cam runs against.",
};
const trace = Array.from(
  { length: 241 },
  (_, i) =>
    (i === 0 ? "M" : "L") +
    i * 1.5 +
    " " +
    (43 - driveReading(i / 240).height * 36),
).join(" ");
const step = 1 / (4 * lobes);
type Props = {
  engineRef: RefObject<ReturnType<typeof scene> | null>;
  modelState: string;
  route: Route;
  initial: DriveBookmark;
  resumePaused: boolean;
  graph: (pose: DriveBookmark, follow: boolean) => void;
  explode: (key: DriveKey) => void;
  close: () => void;
};
export function PumpDriveStudy({
  engineRef,
  modelState,
  route,
  initial,
  resumePaused,
  graph,
  explode,
  close,
}: Props) {
  const field = useRef<HTMLDivElement>(null);
  const viewer = useRef<ReturnType<
    ReturnType<typeof scene>["mountDrive"]
  > | null>(null);
  const [state, set] = useState(initial);
  const { selected, turn, gap, context, rate } = state;
  const reduced = useReducedMotion();
  const [playing, play] = useState(!reduced && !resumePaused);
  const side = !!state.side;
  const garage = useGarage();
  const { number, phase, height } = driveReading(turn);
  function select(key: DriveKey) {
    set((p) => ({
      ...p,
      selected: key,
      context:
        key === "pump.rollers" && p.context === "pair" ? "rollers" : p.context,
    }));
  }
  function show(mode: DriveContext) {
    set((p) => ({
      ...p,
      context: mode,
      selected:
        mode === "pair" && p.selected === "pump.rollers"
          ? "pump.cam"
          : p.selected,
    }));
  }
  function seek(t: number) {
    play(false);
    set((p) => ({ ...p, turn: Math.max(0, Math.min(t, 1)) }));
  }
  function nudge(dir: number) {
    seek((Math.round(turn / step) + dir) * step);
  }
  function changeView(value: boolean) {
    set((p) => ({ ...p, side: value }));
    viewer.current?.reset(value);
  }
  function split() {
    set((p) => ({ ...p, gap: p.gap ? 0 : 1 }));
  }
  useGarageCommands("graph", (cmd) => {
    const part = namedPart(cmd);
    if (part && driveKey("pump." + part)) {
      select(("pump." + part) as DriveKey);
      return true;
    }
    switch (cmd) {
      case "play":
      case "play animation":
        play(true);
        break;
      case "pause":
      case "pause animation":
        play(false);
        break;
      case "step forward":
      case "next position":
        nudge(1);
        break;
      case "step back":
      case "previous position":
        nudge(-1);
        break;
      case "isolate":
      case "pair only":
        show("pair");
        break;
      case "with rollers":
        show("rollers");
        break;
      case "ghost pump":
        show("pump");
        break;
      case "separate":
      case "explode":
        if (!gap) split();
        break;
      case "assemble":
        if (gap) split();
        break;
      case "side view":
        changeView(true);
        break;
      case "reset view":
        changeView(false);
        break;
      case "zoom in":
        viewer.current?.zoom(1.25);
        break;
      case "zoom out":
        viewer.current?.zoom(0.8);
        break;
      case "view ontology":
      case "open ontology":
      case "show ontology":
      case "show graph":
        graph(state, true);
        break;
      case "go back":
        graph(state, false);
        break;
      case "open exploded pump":
        explode(selected);
        break;
      case "close ontology":
      case "close animation":
        close();
        break;
      default:
        return false;
    }
    return true;
  });
  useLayoutEffect(() => {
    if (!engineRef.current || !field.current || modelState) return;
    const stage = engineRef.current.mountDrive(field.current, route, select);
    if (initial.side) stage.reset(true);
    viewer.current = stage;
    return () => {
      stage.dispose();
      viewer.current = null;
    };
  }, [engineRef, modelState, route, initial.side]);
  useLayoutEffect(() => {
    viewer.current?.update(state, playing);
  }, [state, playing, modelState, route]);
  useEffect(() => {
    if (!playing || modelState) return;
    let frame = 0;
    let last = performance.now();
    const advance = (now: number) => {
      const elapsed = Math.min(120, now - last);
      if (elapsed >= 1000 / 45) {
        last = now;
        set((p) => {
          const next = p.turn + (elapsed * p.rate) / 18000;
          return {
            ...p,
            turn: next % 1,
            revolutions: (p.revolutions ?? 0) + Math.floor(next),
          };
        });
      }
      frame = requestAnimationFrame(advance);
    };
    const hide = () => {
      if (document.hidden) play(false);
    };
    document.addEventListener("visibilitychange", hide);
    frame = requestAnimationFrame(advance);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [modelState, playing]);
  return (
    <section
      className={s.study}
      aria-label="Camplate and plunger drive"
      data-gloves={garage?.gloves || undefined}
      data-mode={context}
      data-spread={gap > 0}
    >
      <div className={s.heading}>
        <button
          onClick={() => graph(state, false)}
          aria-label="Back to connections"
        >
          <ArrowLeft />
        </button>
        <div>
          <small>1HD-T · Injection pump</small>
          <h2>
            Camplate <span>→</span> Plunger
          </h2>
        </div>
        {garage && <GarageBar compact explorer />}
        <button aria-label="Close ontology" onClick={close}>
          <X />
        </button>
      </div>
      <div className={s.layout}>
        <div className={s.model}>
          <div
            className={s.context}
            role="group"
            aria-label="Visible components"
          >
            {contexts.map(([key, name]) => (
              <button
                key={key}
                aria-pressed={context === key}
                onClick={() => show(key)}
              >
                {name}
              </button>
            ))}
          </div>
          <div className={s.stage}>
            <div className={s.field} ref={field} aria-label="3D pump drive" />
            {modelState ? (
              <p role="status">{modelState}</p>
            ) : (
              <>
                <svg width="100%" height="100%" aria-hidden>
                  <g data-anchor="cam">
                    <line x1="19%" y1="14%" />
                    <circle r="4" />
                  </g>
                  <g data-anchor="plunger">
                    <line x1="80%" y1="86%" />
                    <circle r="4" />
                  </g>
                </svg>
                <button
                  className={s.cam}
                  aria-pressed={selected === "pump.cam"}
                  onClick={() => select("pump.cam")}
                >
                  Camplate
                </button>
                <button
                  className={s.plunger}
                  aria-pressed={selected === "pump.plunger"}
                  onClick={() => select("pump.plunger")}
                >
                  Plunger
                </button>
              </>
            )}
          </div>
          <div className={s.view}>
            <button
              aria-label="Zoom out"
              onClick={() => viewer.current?.zoom(0.8)}
            >
              <Minus />
            </button>
            <button
              aria-label="Zoom in"
              onClick={() => viewer.current?.zoom(1.25)}
            >
              <Plus />
            </button>
            <button aria-label="Reset view" onClick={() => changeView(false)}>
              <RotateCcw />
            </button>
            <button aria-pressed={side} onClick={() => changeView(!side)}>
              <Focus />
              Side
            </button>
            <button aria-pressed={gap > 0} onClick={split}>
              <Layers />
              {gap ? "Assemble" : "Separate"}
            </button>
          </div>
        </div>
        <div className={s.controls}>
          <div className={s.playback}>
            <div className={s.meters}>
              <span>
                Lift {number} / {lobes}
              </span>
              <strong>
                {phase === "Rising"
                  ? "Plunger advances"
                  : phase === "Returning"
                    ? "Springs return plunger"
                    : phase}
              </strong>
              <output>{Math.round(turn * 360)}°</output>
            </div>
            <div className={s.trace}>
              <svg viewBox="0 0 360 50" preserveAspectRatio="none" aria-hidden>
                <path d={trace} />
                <path
                  d={trace}
                  style={{ clipPath: "inset(0 " + (1 - turn) * 100 + "% 0 0)" }}
                />
                <line x1={turn * 360} y1="0" x2={turn * 360} y2="50" />
              </svg>
              <b
                style={{
                  left: turn * 100 + "%",
                  top: (43 - 36 * height) * 2 + "%",
                }}
              />
              <input
                type="range"
                min="0"
                max="360"
                step="0.25"
                aria-label="Pump rotation"
                aria-valuetext={Math.round(turn * 360) + " degrees · " + phase}
                value={turn * 360}
                onChange={(e) => seek(+e.target.value / 360)}
              />
            </div>
            <div className={s.caption}>
              Relative lift <span>One pump revolution</span>
            </div>
            <div className={s.buttons}>
              <button
                aria-label="Step back"
                disabled={turn === 0}
                onClick={() => nudge(-1)}
              >
                <StepBack />
              </button>
              <button
                className={s.run}
                disabled={!!modelState}
                onClick={() => play(!playing)}
              >
                {playing ? (
                  <>
                    <Pause />
                    Pause
                  </>
                ) : (
                  <>
                    <Play />
                    Play
                  </>
                )}
              </button>
              <button
                aria-label="Step forward"
                disabled={turn >= 1}
                onClick={() => nudge(1)}
              >
                <StepForward />
              </button>
              <button
                aria-label="Change speed"
                onClick={() =>
                  set((p) => ({
                    ...p,
                    rate: p.rate === 1 ? 0.5 : p.rate === 0.5 ? 0.25 : 1,
                  }))
                }
              >
                {rate}×
              </button>
            </div>
          </div>
          <div className={s.info}>
            <small>
              {gap ? "Separated for inspection" : "In working position"}
            </small>
            <h3>{label(selected)}</h3>
            <p>{explanations[selected]}</p>
            <button onClick={() => graph(state, true)}>
              <Network />
              View ontology
              <ChevronRight />
            </button>
            <button onClick={() => explode(selected)}>
              <Box />
              Open exploded pump
              <ChevronRight />
            </button>
            <div className={s.source}>
              RM172E · FU-51, FU-56–57
              <br />
              Illustrative geometry and lift. No timing or calibration values.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

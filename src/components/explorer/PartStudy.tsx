"use client";
import {
  useEffectEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Activity,
  Box,
  Focus,
  Maximize2,
  Minimize2,
  Minus,
  Network,
  Plus,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Truck,
} from "lucide-react";
import { Orbit } from "./Ontology";
import type { scene } from "./scene";
import { destination } from "./graph";
import { test } from "./network";
import type { DiagnosticSession, PartLocation } from "@/types";
import type { Pin, PinTone } from "./diagnosticOverlay";
import { useWorkspace } from "./useWorkspace";
import { useTiming, timingViews } from "./useTiming";
import {
  GarageBar,
  useGarage,
  useGarageCommands,
} from "../repair/GarageControls";
import { namedPart } from "../repair/voice";
import s from "./study.module.css";

export type StudyPoint = PartLocation & {
  id: string;
  title: string;
  tone: PinTone;
  status: string;
  detail: ReactNode;
};
type Props = {
  session?: DiagnosticSession;
  points: StudyPoint[];
  title: string;
  actions?: ReactNode;
  startExploded?: boolean;
  timingStart?: number;
  startTiming?: boolean;
  initialPlay?: boolean;
  startOntology?: boolean;
  startPart?: string;
  onExit?: () => void;
};
const modes = [
  ["truck", "Truck", Truck],
  ["bay", "Bay", Focus],
  ["detail", "Exploded", Box],
] as const;
type Mode = (typeof modes)[number][0] | "timing";
function slot(i: number, n: number) {
  const rows = Math.ceil((n - (i % 2)) / 2);
  return { x: i % 2 ? 92 : 8, y: ((Math.floor(i / 2) + 0.5) * 100) / rows };
}

export function PartStudy({
  points,
  session,
  title,
  actions,
  startExploded,
  timingStart,
  startTiming,
  startPart,
  initialPlay,
  startOntology,
  onExit,
}: Props) {
  const [selection, select] = useState("");
  const [mode, setMode] = useState<Mode>(
    startTiming && timingStart !== undefined
      ? "timing"
      : startExploded
        ? "detail"
        : "bay",
  );
  const garage = useGarage();
  const timing = mode === "timing";
  const [related, explore] = useState({
    origin: points[0].id,
    target: startPart ?? "",
  });
  const [full, expand] = useState(!!onExit);
  const [network, open] = useState<string | undefined>(
    startOntology ? "" : undefined,
  );
  const [loading, status] = useState("Preparing model…");
  const player = useTiming(
    timingStart ?? 0,
    timing && network === undefined && !loading,
    initialPlay,
  );
  const { time, chapter, clip, playing } = player;
  function view(next: Mode) {
    player.play(false);
    setMode(next);
  }
  function connect(key: string) {
    player.play(false);
    open(key);
  }
  const [gap, separate] = useState(90);
  const field = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<ReturnType<typeof scene> | null>(null);
  const readout = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const point = points.find((p) => p.id === selection) ?? points[0];
  const other = related.origin === point.id ? related.target : "";
  const inspect = (target: string) => explore({ target, origin: point.id });
  const target = timing ? clip.target : other || point.target;
  function detail(part: string) {
    view("detail");
    inspect(part === point.target ? "" : part);
    separate(100);
  }
  const { assembly, id, name } = destination(target);
  const acsd = session?.vehicle.acsdConfiguration;
  const profile = useMemo(
    () => ({
      engine: "0",
      acsd: acsd === "present" ? "0" : acsd === "absent" ? "1" : undefined,
    }),
    [acsd],
  );
  const exit = () => (onExit ? onExit() : expand(false));
  useWorkspace(root, full, exit);
  const check =
    timingStart !== undefined &&
    (target === "pump.head" || target === "pump.plunger")
      ? "timing"
      : !other
        ? point.check
        : undefined;
  const linked = check && test("check:" + check);
  useGarageCommands("model", (cmd) => {
    const part = namedPart(cmd);
    if (part && timingStart !== undefined) {
      detail("pump." + part);
      return true;
    }
    switch (cmd) {
      case "show truck":
      case "truck":
        view("truck");
        inspect("");
        break;
      case "engine bay":
      case "show engine bay":
        view("bay");
        inspect("");
        break;
      case "show part":
        detail(point.target);
        break;
      case "explode":
      case "explode view":
      case "exploded view":
        detail(target);
        break;
      case "reassemble":
      case "assemble":
        view("detail");
        inspect(target === point.target ? "" : target);
        separate(0);
        break;
      case "zoom in":
        engine.current?.zoom(1.25);
        break;
      case "zoom out":
        engine.current?.zoom(0.8);
        break;
      case "reset view":
        engine.current?.reset();
        break;
      case "ontology":
      case "open ontology":
      case "show ontology":
        connect("");
        break;
      case "linked test":
      case "open test":
        if (!linked) return false;
        connect("check:" + check);
        break;
      case "close model":
      case "back to guide":
      case "exit full screen":
        exit();
        break;
      case "play":
      case "replay":
      case "play animation":
      case "resume animation":
        if (timingStart === undefined || loading) return false;
        setMode("timing");
        inspect("");
        player.run(cmd === "replay");
        break;
      case "pause":
      case "pause animation":
        player.play(false);
        break;
      case "next scene":
      case "previous scene":
        if (!timing) return false;
        player.jump(
          (time === 4 ? 4 : chapter) + (cmd === "next scene" ? 1 : -1),
        );
        break;
      default:
        return false;
    }
    return true;
  });
  const index = points.indexOf(point);
  const start = Math.floor(index / 6) * 6;
  const visible = points.slice(start, start + 6);
  const choose = (key: string) => {
    inspect("");
    select(key);
  };
  useEffect(() => {
    readout.current?.scrollTo({ top: 0 });
    const row = rail.current;
    const active = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && active)
      row.scrollLeft +=
        active.getBoundingClientRect().left -
        row.getBoundingClientRect().left -
        (row.clientWidth - active.offsetWidth) / 2;
  }, [point.id, full, other, timing]);
  const picked = useEffectEvent((part: string) => {
    if (mode !== "detail" && !timing) return;
    const next = assembly + "." + part;
    view("detail");
    inspect(next === point.target ? "" : next);
  });
  const choosePin = useEffectEvent(choose);
  useEffect(() => {
    let live = true;
    import("./scene")
      .then(({ scene }) => {
        if (!live || !host.current) return;
        engine.current = scene(
          host.current,
          () => {},
          (part) => picked(part),
        );
        status("");
      })
      .catch(() => {
        if (live)
          status(
            "3D unavailable. Select a location or open its component map below.",
          );
      });
    return () => {
      live = false;
      engine.current?.dispose();
      engine.current = null;
    };
  }, []);
  useEffect(() => {
    const viewer = engine.current;
    if (!viewer || loading) return;
    if (mode === "timing") return;
    if (mode === "detail") {
      viewer.update(assembly, gap, true, id, false, profile);
      return;
    }
    const pins: Pin[] = points.slice(start, start + 6).map((p) => ({
      key: p.id,
      target: p.target,
      related: [],
      tone: p.tone,
      selected: p.id === point.id,
    }));
    viewer.diagnose(
      {
        mode,
        pins,
        choose: (pin) => choosePin(pin.key),
        position(pin, x, y, show) {
          const path = field.current?.querySelectorAll("g")[pins.indexOf(pin)];
          if (!path) return;
          path.style.visibility = show ? "visible" : "hidden";
          const line = path.querySelector("line")!,
            dot = path.querySelector("circle")!;
          line.setAttribute("x2", x + "%");
          line.setAttribute("y2", y + "%");
          dot.setAttribute("cx", x + "%");
          dot.setAttribute("cy", y + "%");
        },
      },
      profile,
    );
  }, [loading, profile, mode, points, point.id, assembly, id, gap, start]);
  const pickGauge = useEffectEvent(() => connect("check:timing"));
  useEffect(() => {
    if (timing && !loading)
      engine.current?.timing(time, playing, () => pickGauge());
  }, [timing, loading, time, playing]);
  return (
    <section
      ref={root}
      tabIndex={-1}
      className={s.study}
      aria-label={title}
      data-full={full || undefined}
      data-gloves={garage?.gloves || undefined}
      data-repair={timingStart !== undefined || undefined}
    >
      <header>
        <div>
          <small>80 Series · 1HD-T reference</small>
          <h2>{title}</h2>
        </div>
        {garage && <GarageBar compact />}
        <button
          onClick={() => (full ? exit() : expand(true))}
          aria-label={full ? "Exit full screen" : "Full screen map"}
        >
          {full ? <Minimize2 /> : <Maximize2 />}
        </button>
      </header>
      <div className={s.body}>
        <div className={s.map}>
          <nav aria-label="Model view">
            {modes.map(([key, label, Icon]) => (
              <button
                key={key}
                aria-pressed={mode === key}
                onClick={() => {
                  view(key);
                  inspect(
                    key === "detail" && timing && clip.target !== point.target
                      ? clip.target
                      : "",
                  );
                }}
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
            {timingStart !== undefined && (
              <button
                aria-label="Timing animation"
                aria-pressed={timing}
                onClick={() => {
                  view("timing");
                  inspect("");
                }}
              >
                <Play size={15} />
                Timing
              </button>
            )}
            <button
              aria-label="Reset camera"
              onClick={() => engine.current?.reset()}
            >
              <RotateCcw size={18} />
            </button>
          </nav>
          <div ref={field} className={s.field} data-view={mode}>
            <div className={s.scene} data-target={target} ref={host} />
            {loading ? (
              <p role="status">{loading}</p>
            ) : timing ? (
              <span className={s.legend}>
                RM172E · {clip.source} · Illustrative
              </span>
            ) : (
              mode !== "detail" && (
                <>
                  <svg
                    className={s.wires}
                    width="100%"
                    height="100%"
                    aria-hidden
                  >
                    {visible.map((p, i) => {
                      const { x, y } = slot(i, visible.length);
                      return (
                        <g
                          key={p.id}
                          data-tone={p.tone}
                          data-active={p === point}
                        >
                          <line x1={x + "%"} y1={y + "%"} />
                          <circle r={p === point ? 5 : 3} />
                        </g>
                      );
                    })}
                  </svg>
                  {visible.map((p, i) => {
                    const { x, y } = slot(i, visible.length);
                    return (
                      <button
                        className={s.pin}
                        key={p.id}
                        aria-label={"Locate " + p.title}
                        aria-pressed={p === point}
                        data-tone={p.tone}
                        style={{ left: x + "%", top: y + "%" }}
                        onClick={() => choose(p.id)}
                      >
                        {i + start + 1}
                      </button>
                    );
                  })}
                </>
              )
            )}
          </div>
          <div className={s.controls}>
            <button
              aria-label="Zoom out"
              onClick={() => engine.current?.zoom(0.8)}
            >
              <Minus size={18} />
            </button>
            {timing ? (
              <>
                <button
                  aria-label="Previous scene"
                  disabled={time === 0}
                  onClick={() => player.jump(time === 4 ? 3 : chapter - 1)}
                >
                  <SkipBack size={18} />
                </button>
                <button
                  className={s.play}
                  disabled={!!loading}
                  onClick={() => (playing ? player.play(false) : player.run())}
                >
                  {playing ? <Pause size={17} /> : <Play size={17} />}
                  {playing ? "Pause" : time === 4 ? "Replay" : "Play"}
                </button>
                <button
                  aria-label="Next scene"
                  disabled={time === 4}
                  onClick={() => player.jump(chapter + 1)}
                >
                  <SkipForward size={18} />
                </button>
              </>
            ) : mode === "detail" ? (
              <label>
                Explode
                <input
                  aria-label="Explode part"
                  type="range"
                  value={gap}
                  onChange={(e) => {
                    if (+e.target.value !== gap) engine.current?.scrub();
                    separate(+e.target.value);
                  }}
                />
              </label>
            ) : points.length > 6 ? (
              <button
                className={s.more}
                onClick={() => choose(points[start + 6]?.id ?? points[0].id)}
              >
                {start + 1}–{start + visible.length} of {points.length} ·{" "}
                {start + 6 < points.length ? "Next pins" : "First pins"}
              </button>
            ) : (
              <span>Assembly locations · drag to rotate</span>
            )}
            <button
              aria-label="Zoom in"
              onClick={() => engine.current?.zoom(1.25)}
            >
              <Plus size={18} />
            </button>
          </div>
        </div>
        <div ref={readout} className={s.readout}>
          {timing && (
            <div className={s.sequence}>
              <div className={s.scenes}>
                {timingViews.map((v, i) => (
                  <button
                    key={v.target + i}
                    aria-pressed={chapter === i}
                    onClick={() => player.jump(i)}
                  >
                    {v.short}
                  </button>
                ))}
              </div>
              <input
                aria-label="Animation position"
                aria-valuetext={clip.name}
                type="range"
                min={0}
                max={4}
                step={0.01}
                value={time}
                onChange={(e) => player.jump(+e.target.value)}
              />
              <small>
                {time === 4 ? "End of preview" : chapter + 1 + " of 4"} · {name}
              </small>
              <h3>{clip.name}</h3>
              <p>{clip.text}</p>
              {time >= 1 && time < 3.45 && (
                <p className={s.hint}>
                  Tap the gauge to explore the timing test.
                </p>
              )}
            </div>
          )}
          {actions}
          {points.length > 1 && (
            <div
              ref={rail}
              className={s.rail}
              role="group"
              aria-label="Mapped locations"
            >
              {points.map((p, i) => (
                <button
                  key={p.id}
                  data-tone={p.tone}
                  aria-pressed={p === point}
                  onClick={() => choose(p.id)}
                >
                  <b>{i + 1}</b>
                  <span>
                    {destination(p.target).name}
                    <small>{p.status}</small>
                  </span>
                </button>
              ))}
            </div>
          )}
          <div className={s.note} key={point.id} data-tone={point.tone}>
            {!timing && (
              <>
                {" "}
                <small>{other ? "Exploring linked part" : point.status}</small>
                <h3>{other ? name : point.title}</h3>
                {!other && <p>{destination(point.target).name}</p>}
              </>
            )}
            <div className={s.links}>
              {other && !timing && (
                <button onClick={() => inspect("")}>
                  Return to {destination(point.target).name}
                </button>
              )}
              <button onClick={() => connect("")}>
                <Network size={16} />
                View component map
              </button>
              {linked && (
                <button onClick={() => connect("check:" + check)}>
                  <Activity size={16} />
                  Linked test
                </button>
              )}
            </div>
            {timing && (
              <p className={s.warning}>
                Training view only. Fuel pressure must be relieved. Pipe access,
                BACS and cold advance preparation are omitted. Verify fitment
                and the full procedure before work.
              </p>
            )}
            {(!other || timing) && point.detail}
          </div>
        </div>
      </div>
      {network !== undefined && (
        <Orbit
          key={target}
          root={target}
          testKey={network}
          onTiming={
            timingStart === undefined
              ? undefined
              : (scene) => {
                  open(undefined);
                  inspect("");
                  player.jump(scene);
                  view("timing");
                  readout.current?.scrollTo({ top: 0 });
                }
          }
          engineRef={engine}
          modelState={loading}
          session={session}
          profile={profile}
          follow={(t) => {
            detail(t);
          }}
          close={() => open(undefined)}
        />
      )}
    </section>
  );
}

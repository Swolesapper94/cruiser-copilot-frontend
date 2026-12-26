"use client";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Box,
  Focus,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Route,
  SkipBack,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAccount } from "@/lib/client/account";
import { Ontology } from "./Ontology";
import { destination } from "./graph";
import {
  cylinders,
  descriptions,
  duration,
  fillEnd,
  indexAt,
  start,
  flowPins,
  fuelEvidence,
  pulseAt,
  referenceOrder,
  segments,
  stops,
  tones,
} from "./flowState";
import { painter, stageTitle } from "./flowPainter";
import type { scene } from "./scene";
import s from "./flow.module.css";

type Props = Pick<
  ComponentProps<typeof Ontology>,
  | "engineRef"
  | "modelState"
  | "profile"
  | "caseGuide"
  | "session"
  | "renderMark"
  | "follow"
>;
const profile = { engine: "0" };
const motion = () => window.matchMedia("(prefers-reduced-motion: reduce)");
function subscribe(fn: () => void) {
  const q = motion();
  q.addEventListener("change", fn);
  return () => q.removeEventListener("change", fn);
}
const reduced = () => motion().matches;
const server = () => true;

export function FuelFlow(props: Props) {
  const { engineRef, modelState, profile, session, caseGuide, follow } = props;
  const account = useAccount();
  const book = account.phase === "signed" ? account.library?.fuel : undefined;
  const manual = useMemo(() => referenceOrder(book?.pumpFacts), [book]);
  const order = manual ?? cylinders;
  const evidence = useMemo(
    () => fuelEvidence(caseGuide?.visual, session?.actions),
    [caseGuide?.visual, session?.actions],
  );
  const { leak, message } = evidence;
  const [bay, focus] = useState(false);
  const [index, select] = useState(0);
  const [node, inspect] = useState("");
  const selected = segments[index];
  const single = index > 4 ? index - 4 : 0;
  const root = node || selected.target;
  const [speed, rate] = useState(1);
  const [running, play] = useState<boolean>();
  const reduce = useSyncExternalStore(subscribe, reduced, server);
  const playing = (running ?? !reduce) && !leak && !modelState;
  const canvas = useRef<HTMLCanvasElement>(null);
  const time = useRef(0);
  const slider = useRef<HTMLInputElement>(null);
  const redraw = useRef(() => {});
  const drawing = useRef<ReturnType<typeof painter> | null>(null);
  const [stage, change] = useState({
    label: "Tank pickup",
    cylinder: 0,
    supply: 0,
  });

  const choose = useCallback((i: number) => {
    select(i);
    inspect("");
    focus(i >= 2);
    time.current = i >= 5 ? fillEnd + 0.18 : start[i];
    redraw.current();
  }, []);
  useEffect(() => {
    const brush = painter(canvas.current!);
    drawing.current = brush;
    return () => {
      drawing.current = null;
    };
  }, []);
  useEffect(() => {
    if (modelState) return;
    engineRef.current?.diagnose(
      {
        mode: bay ? "bay" : "truck",
        pins: flowPins(evidence, selected.key),
        choose(pin) {
          choose(segments.findIndex((s) => s.key === pin.key));
        },
        position() {},
        projectFlow(camera) {
          drawing.current?.layout(camera);
          redraw.current();
        },
      },
      profile,
    );
  }, [engineRef, bay, evidence, selected, choose, profile, modelState]);
  useEffect(() => {
    let frame = 0,
      previous = 0,
      last = "";
    const end = duration(single);
    function draw() {
      const t = time.current;
      drawing.current?.draw(t, evidence, order, single, bay);
      if (slider.current) slider.current.value = String(t);
      const n = pulseAt(t, order, single, evidence)?.n;
      const label = stageTitle(t, evidence, n);
      if (last !== label) {
        last = label;
        change({
          label,
          cylinder: n ?? 0,
          supply:
            t < fillEnd &&
            !leak &&
            (evidence.stopAt < 0 || indexAt(t) < evidence.stopAt)
              ? indexAt(t)
              : -1,
        });
      }
    }
    function tick(now: number) {
      if (
        previous &&
        !document.hidden &&
        !document.querySelector("dialog[open]")
      ) {
        time.current += speed * Math.min(0.12, (now - previous) / 1000);
        if (time.current >= end) time.current = single ? fillEnd : 0;
        draw();
      }
      previous = now;
      frame = requestAnimationFrame(tick);
    }
    redraw.current = draw;
    draw();
    if (playing) frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      redraw.current = () => {};
    };
  }, [evidence, order, single, playing, speed, bay, leak]);

  const tone = index < 5 ? evidence.circuit[index] : evidence.steel[index - 5];
  return (
    <>
      <div className={s.overlay}>
        <canvas ref={canvas} aria-hidden="true" />
        {modelState ? (
          <p role="status">{modelState}</p>
        ) : (
          (bay ? cylinders.map((n) => 4 + n) : [5, 4, 2, 1, 0]).map((i, j) => {
            const t = bay
              ? evidence.steel[j]
              : i === 5
                ? evidence.delivery
                : evidence.circuit[i];
            const label = bay
              ? "#" + (j + 1)
              : ["Injectors", "Pump", "Filter", "Line", "Tank"][j];
            return (
              <button
                key={i}
                className={s.pin}
                style={{
                  left: (100 * (j + 0.5)) / (bay ? 6 : 5) + "%",
                  top: bay ? "27px" : j % 2 ? "calc(100% - 26px)" : "26px",
                  color: tones[t],
                }}
                aria-label={"Trace " + (bay ? segments[i].name : label)}
                data-tone={t}
                title={descriptions[t]}
                data-lit={
                  bay
                    ? stage.cylinder === j + 1
                    : i === 5
                      ? !!stage.cylinder
                      : stage.supply === i
                }
                aria-pressed={
                  bay ? index === i : i === 5 ? !!single : index === i
                }
                onClick={() =>
                  choose(
                    !bay && i === 5
                      ? 4 + (stage.cylinder || single || order[0])
                      : i,
                  )
                }
              >
                {label}
              </button>
            );
          })
        )}
      </div>
      <div className={s.player}>
        <div className={s.controls}>
          <button
            className={s.play}
            disabled={leak || !!modelState}
            aria-label={playing ? "Pause trace" : "Play trace"}
            onClick={() => play(!playing)}
          >
            {playing ? (
              <Pause size={16} fill="currentColor" />
            ) : (
              <Play size={16} fill="currentColor" />
            )}
          </button>
          <button
            aria-label="Restart trace"
            disabled={leak}
            onClick={() => {
              time.current = 0;
              redraw.current();
            }}
          >
            <SkipBack size={16} />
          </button>
          <strong>{stage.label}</strong>
          <input
            ref={slider}
            aria-label="Trace position"
            type="range"
            min="0"
            max={duration(single)}
            step=".01"
            defaultValue="0"
            disabled={leak}
            onChange={(evt) => {
              play(false);
              time.current = Number(evt.target.value);
              redraw.current();
            }}
          />
          <button
            aria-label="Change playback speed"
            onClick={() => rate(speed === 2 ? 0.5 : speed * 2)}
          >
            {speed}×
          </button>
          <button
            aria-label={bay ? "Show whole truck" : "Focus engine bay"}
            onClick={() => focus(!bay)}
          >
            {bay ? <Truck size={16} /> : <Focus size={16} />}
            <span>{bay ? "Truck" : "Engine bay"}</span>
          </button>
        </div>
        <div className={s.row}>
          <div
            className={s.cylinders}
            role="group"
            aria-label="Cylinder selection"
          >
            <button aria-pressed={!single} onClick={() => choose(0)}>
              All six
            </button>
            {order.map((n) => (
              <button
                key={n}
                aria-label={"Follow cylinder " + n}
                aria-pressed={single === n}
                data-lit={stage.cylinder === n}
                data-tone={evidence.steel[n - 1]}
                style={{ color: tones[evidence.steel[n - 1]] }}
                title={
                  "Pipe " + n + " · " + descriptions[evidence.steel[n - 1]]
                }
                onClick={() => choose(4 + n)}
              >
                {n}
              </button>
            ))}
          </div>
          {manual ? (
            <a
              href="/api/garage/files/engine#page=328"
              target="_blank"
              rel="noreferrer"
            >
              <BookOpen size={14} />
              RM172E · A-11 · Slowed sequence
            </a>
          ) : (
            <small>Illustrative tour in cylinder number order</small>
          )}
        </div>
        <div
          role="status"
          className={s.message}
          data-hold={
            evidence.blockNozzle ||
            evidence.steel.some((t) => t === "concern" || t === "uncertain")
          }
        >
          {message}
        </div>
      </div>
      <div className={s.side}>
        <nav className={s.stops} aria-label="Fuel path">
          {stops.map((stop, i) => (
            <button
              key={stop.key}
              data-flowing={stage.supply === i}
              aria-pressed={i === index}
              onClick={() => choose(i)}
              data-tone={evidence.circuit[i]}
              title={descriptions[evidence.circuit[i]]}
            >
              <i style={{ background: tones[evidence.circuit[i]] }} />
              {stop.name}
            </button>
          ))}
        </nav>
        <div className={s.title}>
          <h2>{selected.name}</h2>
          {session && (
            <small style={{ color: tones[tone] }}>{descriptions[tone]}</small>
          )}
        </div>
        <p>{selected.text}</p>
        {session && (
          <div className={s.conditions}>
            <span style={{ color: tones[evidence.delivery] }}>
              Delivery · {descriptions[evidence.delivery]}
            </span>
            <span style={{ color: tones[evidence.nozzle] }}>
              Nozzles · {descriptions[evidence.nozzle]}
            </span>
          </div>
        )}
        <div className={s.links} role="group" aria-label="Fuel components">
          {selected.parts.map((k) => (
            <button
              key={k}
              aria-pressed={root === k}
              onClick={() => inspect(k)}
            >
              {destination(k).name}
            </button>
          ))}
        </div>
        <div className={s.open}>
          <button onClick={() => follow(root)}>
            <Box size={16} />
            Exploded view
          </button>
          <div>
            <Ontology {...props} compact root={root} book={book} />
          </div>
        </div>
      </div>
    </>
  );
}

export function FuelFlowDemo() {
  const engine = useRef<ReturnType<typeof scene> | null>(null);
  const container = useRef<HTMLDivElement>(null);
  const [loading, status] = useState("Preparing the 3D truck…");
  const router = useRouter();
  useEffect(() => {
    let live = true;
    import("./scene")
      .then(({ scene }) => {
        if (!live || !container.current) return;
        engine.current = scene(
          container.current,
          () => {},
          () => {},
        );
        status("");
      })
      .catch(() => {
        if (live)
          status(
            "WebGL 2 unavailable. Explore the parts and their connections below.",
          );
      });
    return () => {
      live = false;
      engine.current?.dispose();
      engine.current = null;
    };
  }, []);
  return (
    <section className={s.demo} aria-label="Fuel flow">
      <header className={s.header}>
        <Link href="/">
          <ArrowLeft size={16} /> Explorer
        </Link>
        <h1>
          <Route size={21} />
          Fuel flow <span>/ 1HD-T</span>
        </h1>
        <Link href="/?symptom=no-start">
          Visual diagnosis <ArrowRight size={16} />
        </Link>
      </header>
      <div className={s.workspace}>
        <div ref={container} className={s.host} />
        <FuelFlow
          engineRef={engine}
          modelState={loading}
          profile={profile}
          follow={(k) => {
            const d = destination(k);
            router.push(
              "/?assembly=" + d.assembly + (d.id ? "&component=" + d.id : ""),
            );
          }}
        />
      </div>
      <footer className={s.footer}>
        <span>
          80 Series · Drag to orbit. Select a label or pipe to follow the fuel.
        </span>
        <div>
          <button
            aria-label="Zoom in"
            onClick={() => engine.current?.zoom(1.25)}
          >
            <Plus size={16} />
          </button>
          <button
            aria-label="Zoom out"
            onClick={() => engine.current?.zoom(0.8)}
          >
            <Minus size={16} />
          </button>
          <button
            aria-label="Reset camera"
            onClick={() => engine.current?.reset()}
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </footer>
    </section>
  );
}

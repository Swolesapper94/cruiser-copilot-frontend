"use client";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import {
  Cable,
  Gauge,
  ChevronRight,
  Network,
  Pause,
  Play,
  RotateCcw,
  Unplug,
  X,
} from "lucide-react";
import type { scene } from "./scene";
import { Orbit } from "./Ontology";
import { destination, partDetail } from "./graph";
import type { FuelBook, Profile } from "./fuelBook";
import { useReducedMotion } from "./useReducedMotion";
import graph from "./vehicle.json";
import { diagrams, defaultDiagram, type Branch } from "./circuitData";
import s from "./wiring.module.css";
import { Meter } from "./Meter";
import { TerminalPanel } from "./TerminalPanel";
import { stationFor, stations } from "./meterLogic";
type Props = {
  engineRef: RefObject<ReturnType<typeof scene> | null>;
  profile: Profile;
  book?: FuelBook;
  target: string;
  follow: (key: string) => void;
  busy: boolean;
  initialMeter?: boolean;
  initialBranch?: string;
  senderExercise?: string;
  onSenderChange?: (exercise: string) => void;
  onClose: () => void;
  cloud: boolean;
};
export function WiringLab(props: Props) {
  const [open, show] = useState<"wire" | "meter" | undefined>(
    props.initialMeter ? "meter" : undefined,
  );
  const options = diagrams(props.profile);
  const lessons = stations(props.profile);
  if (!options.length && !lessons.length) return null;
  return (
    <div className={s.launch}>
      {!!options.length && (
        <button
          type="button"
          disabled={props.busy}
          onClick={() => show("wire")}
        >
          <Cable size={16} /> Wiring diagrams
        </button>
      )}
      {!!lessons.length && (
        <button
          type="button"
          disabled={props.busy}
          onClick={() => show("meter")}
        >
          <Gauge size={16} /> Multimeter
        </button>
      )}
      {open && !props.busy && (
        <CircuitSession
          {...props}
          options={options}
          meterFirst={open === "meter"}
          close={() => {
            show(undefined);
            props.onClose();
          }}
        />
      )}
    </div>
  );
}
export function CircuitSession({
  options,
  meterFirst,
  initialBranch,
  senderExercise,
  onSenderChange,
  cloud,
  target,
  profile,
  book,
  engineRef,
  close,
  follow,
}: Props & { options: Branch[]; meterFirst: boolean; close: () => void }) {
  const lessons = stations(profile);
  const [station, change] = useState(() => stationFor(lessons, target)?.id);
  const [origin, setOrigin] = useState<string>();
  const [measuring, setMeter] = useState(meterFirst || !options.length);
  const lesson = lessons.find((l) => l.id === station) ?? lessons[0];
  const [choice, choose] = useState(
    () => initialBranch ?? defaultDiagram(options, target)?.id,
  );
  const route = options.find((c) => c.id === choice) ?? options[0];
  const [selected, select] = useState(() =>
    Math.max(0, route?.steps.findIndex((s) => s.target === target) ?? 0),
  );
  const [gap, openAt] = useState<number | undefined>(() =>
    senderExercise?.endsWith("-open") && route?.id === initialBranch
      ? selected
      : undefined,
  );
  function toggleBreak() {
    const here = gap ?? selected;
    const key = route.steps[here].target;
    // Only the two sender endpoints have documented open responses.
    if (
      route.id === initialBranch &&
      (key === "meters.sender" || key === "oil.sender")
    )
      onSenderChange?.(
        gap === undefined
          ? key === "meters.sender"
            ? "cool-open"
            : "oil-open"
          : "run",
      );
    openAt(gap === undefined ? selected : undefined);
  }
  const [orbit, explore] = useState(false);
  const [terminal, focusTerminal] = useState<string>();
  const reduced = useReducedMotion();
  const [moving, play] = useState<boolean>();
  const running = moving ?? !reduced;

  const navigate = (key: string) => {
    close();
    follow(key);
  };
  if (measuring && lesson) {
    // Return to the point the mechanic tapped. When entering directly,
    // match the exact socket before any coil shared across start variants.
    const direct = options.find((c) =>
      c.steps.some((s) => s.target === lesson.target),
    );
    const supply =
      lesson.id === "superTimer"
        ? "super-control"
        : lesson.id === "delayTimer"
          ? "fixed-control"
          : undefined;
    const link =
      origin === lesson.id
        ? route
        : (direct ??
          (supply
            ? options.find((c) => c.id === supply)
            : options.find((b) =>
                b.steps.some((t) => lesson.related.includes(t.target)),
              )));
    const activeKey =
      origin === lesson.id
        ? selected
        : (link?.steps.findIndex((t) =>
            direct
              ? t.target === lesson.target
              : lesson.related.includes(t.target),
          ) ?? 0);
    return (
      <DiagramDialog title="Virtual multimeter" close={close}>
        <Meter
          key={lesson.id}
          lesson={lesson}
          options={lessons}
          choose={(id) => {
            setOrigin(undefined);
            change(id);
          }}
          engineRef={engineRef}
          profile={profile}
          book={book}
          cloud={cloud}
          close={close}
          inspect={() => navigate(lesson.target)}
          diagram={
            link
              ? () => {
                  choose(link.id);
                  select(activeKey);
                  openAt(undefined);
                  setMeter(false);
                }
              : undefined
          }
          study={() => explore(true)}
          orbit={
            orbit ? (
              <Orbit
                engineRef={engineRef}
                modelState=""
                root={lesson.target}
                profile={profile}
                book={book}
                testKey={"check:" + lesson.check}
                follow={navigate}
                close={() => explore(false)}
              />
            ) : null
          }
        />
      </DiagramDialog>
    );
  }
  if (!route) return null;
  const step = route.steps[selected] ?? route.steps[0];
  const d = destination(step.target);
  const candidates = lessons.filter(
    (l) => l.target === step.target || l.related.includes(step.target),
  );
  const match =
    candidates.find((l) => route.steps.some((s) => s.target === l.target)) ??
    candidates[0];
  if (orbit || terminal)
    return (
      <Orbit
        engineRef={engineRef}
        modelState=""
        root={terminal ?? step.target}
        profile={profile}
        book={book}
        testKey=""
        follow={navigate}
        close={() => { explore(false); focusTerminal(undefined); }}
      />
    );
  return (
    <DiagramDialog close={close}>
      <header>
        <div>
          <small>80 series · Circuit reference</small>
          <h2>Wiring diagrams</h2>
        </div>
        <button aria-label="Close wiring diagrams" onClick={close}>
          <X size={17} />
        </button>
      </header>
      <div className={s.picker}>
        <select
          aria-label="Wiring branch"
          value={route.id}
          onChange={(e) => {
            choose(e.target.value);
            select(0);
            const branch = options.find((o) => o.id === e.target.value);
            openAt(
              branch &&
                branch.id === initialBranch &&
                senderExercise?.endsWith("-open")
                ? branch.steps.length - 1
                : undefined,
            );
          }}
        >
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button
          aria-label={running ? "Pause circuit trace" : "Play circuit trace"}
          onClick={() => play(!running)}
        >
          {running ? <Pause size={17} /> : <Play size={17} />}
        </button>
      </div>
      <div className={s.caption}>
        <strong>
          {route.scope}
          {profile.chassis === "1"
            ? " · HDJ81V fitment unverified"
            : " · Reference only"}
        </strong>
        <span>
          {route.sources.map((r) => {
            const label = [
              r.manual,
              r.printedPage.replace("WG-", "W/G "),
              "PDF " + r.pdfPage,
            ].join(" · ");
            const file =
              r.manual === "RM172E"
                ? "engine"
                : r.manual === "RM184E"
                  ? "chassis"
                  : undefined;
            return cloud && file ? (
              <a
                key={label}
                href={"/api/garage/files/" + file + "#page=" + r.pdfPage}
                target="_blank"
                rel="noreferrer"
                title="Open private manual"
              >
                {label}
              </a>
            ) : (
              <span key={label}>{label}</span>
            );
          })}
        </span>
      </div>
      <details className={s.editions}>
        <summary>Japan · HDJ81V wiring evidence</summary>
        {graph.motion.wiringEditions.map((e) => (
          <div key={e.publication}>
            {e.kind} · Toyota {e.publication} · {e.yearMonth} · {e.model}
          </div>
        ))}
        <p>
          Only the covers were verified. This trace uses the pages cited above.
          Japanese pins, fuse locations, physical grounds and loom routing
          remain unconfirmed.
        </p>
      </details>
      <TerminalPanel key={route.id} branch={route.id} target={step.target} profile={profile}
        inspect={navigate} explore={focusTerminal} cloud={cloud} />
      <CircuitField
        key={route.id}
        route={route}
        selected={selected}
        gap={gap}
        running={running}
        select={select}
        engineRef={engineRef}
        profile={profile}
      />
      <article>
        <div className={s.label}>
          Point {selected + 1} of {route.steps.length} · {step.mark}
        </div>
        <h3>{d.name}</h3>
        <p>{partDetail(d.assembly, d.id)?.role}</p>
        <div className={s.actions}>
          <button aria-pressed={gap !== undefined} onClick={toggleBreak}>
            {gap !== undefined ? <RotateCcw size={15} /> : <Unplug size={15} />}
            {gap === undefined ? "Simulate open" : "Restore path"}
          </button>
          {match && (
            <button
              onClick={() => {
                setOrigin(match.id);
                change(match.id);
                openAt(undefined);
                setMeter(true);
              }}
            >
              <Gauge size={15} /> Test on bench
            </button>
          )}
          <button onClick={() => explore(true)}>
            <Network size={15} /> View component map
          </button>
          <button onClick={() => navigate(step.target)}>
            Open in 3D <ChevronRight size={15} />
          </button>
        </div>
        {gap !== undefined && (
          <p className={s.open} role="status">
            Simulated break at {route.steps[gap].label}. Trace stops here.
            Downstream voltage is unknown.
          </p>
        )}
      </article>
      <footer>
        {route.id === initialBranch && senderExercise?.endsWith("-load") && (
          <p>
            Normal receiver wiring shown. The test load is a separate exercise.
          </p>
        )}
        <p>{route.condition}</p>
        Dots follow diagram order. Current and harness routing are unverified.
        Part shapes and colours are illustrative. Verify equipment and market
        before use. Never bridge an interlock or fusible link.
      </footer>
    </DiagramDialog>
  );
}
function DiagramDialog({
  title = "Wiring diagrams",
  children,
  close,
}: {
  title?: string;
  children: React.ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog ref={ref} aria-label={title} className={s.dialog} onCancel={close}>
      {children}
    </dialog>
  );
}
function CircuitField({
  route,
  engineRef,
  profile,
  selected,
  gap,
  running,
  select,
}: Pick<Props, "engineRef" | "profile"> & {
  route: Branch;
  selected: number;
  gap?: number;
  running: boolean;
  select: (i: number) => void;
}) {
  const field = useRef<HTMLDivElement>(null);
  const [narrow, resize] = useState(false);
  const count = route.steps.length;
  const cols = narrow || count === 4 ? 2 : 3;
  const rows = Math.ceil(count / cols);
  useLayoutEffect(() => {
    const el = field.current!;
    const observer = new ResizeObserver(() => resize(el.clientWidth < 565));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    const el = field.current,
      engine = engineRef.current;
    if (!engine || !el) return;
    const stage = engine.mountOntology(el, profile, 0);
    stage.update({ yaw: 0, pitch: 0 }, { yaw: 0, pitch: 0 }, false);
    return () => stage.dispose();
  }, [engineRef, profile, cols]);
  const anchors = route.steps.map((_, i) => {
    const row = Math.floor(i / cols);
    return {
      x: (((row % 2 ? cols - 1 - (i % cols) : i % cols) + 0.5) * 100) / cols,
      y: ((row + 0.5) * 100) / rows,
    };
  });
  return (
    <div
      className={s.field}
      ref={field}
      data-moving={running}
      style={{ height: rows * (narrow ? 142 : 166) }}
      role="group"
      aria-label="Documented circuit path"
    >
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
        {anchors.slice(1).map(({ x, y }, i) => {
          const a = anchors[i];
          const path = "M" + a.x + " " + a.y + "L" + x + " " + y;
          return (
            <g key={i}>
              <path d={path} />
              {(gap === undefined || gap > i) && (
                <path className={s.pulse} d={path} />
              )}
            </g>
          );
        })}
      </svg>
      {route.steps.map((node, i) => {
        const { x, y } = anchors[i];
        return (
          <button
            key={node.target}
            type="button"
            aria-pressed={selected === i}
            onClick={() => select(i)}
            data-open={gap === i}
            data-beyond={gap !== undefined && i > gap}
            style={{
              left: x + "%",
              top: y + "%",
              width: (narrow ? 80 : 72) / cols + "%",
            }}
          >
            <b>{i === gap ? "×" : i + 1}</b>
            <span data-model={node.target} className={s.part} />
            <strong>{node.label}</strong>
            <small>{node.mark}</small>
          </button>
        );
      })}
      <div className={s.viewport} data-viewport="" aria-hidden="true" />
    </div>
  );
}

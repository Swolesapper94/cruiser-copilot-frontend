"use client";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import {
  Cable,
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
import { diagrams, defaultDiagram, type Branch } from "./circuitData";
import s from "./wiring.module.css";
type Props = {
  engineRef: RefObject<ReturnType<typeof scene> | null>;
  profile: Profile;
  book?: FuelBook;
  target: string;
  follow: (key: string) => void;
  busy: boolean;
  cloud: boolean;
};
export function WiringLab(props: Props) {
  const [open, show] = useState(false);
  const options = diagrams(props.profile);
  if (!options.length) return null;
  return (
    <div className={s.launch}>
      <button type="button" disabled={props.busy} onClick={() => show(true)}>
        <Cable size={17} /> Wiring diagrams <ChevronRight size={15} />
      </button>
      {open && (
        <Session {...props} options={options} close={() => show(false)} />
      )}
    </div>
  );
}
function Session({
  options,
  cloud,
  target,
  profile,
  book,
  engineRef,
  close,
  follow,
}: Props & { options: Branch[]; close: () => void }) {
  const [choice, choose] = useState(() => defaultDiagram(options, target).id);
  const route = options.find((c) => c.id === choice) ?? options[0];
  const [selected, select] = useState(() =>
    Math.max(
      0,
      route.steps.findIndex((s) => s.target === target),
    ),
  );
  const [gap, openAt] = useState<number>();
  const [orbit, explore] = useState(false);
  const reduced = useReducedMotion();
  const [moving, play] = useState<boolean>();
  const running = moving ?? !reduced;
  const step = route.steps[selected] ?? route.steps[0];
  const d = destination(step.target);
  const navigate = (key: string) => {
    close();
    follow(key);
  };
  if (orbit)
    return (
      <Orbit
        engineRef={engineRef}
        modelState=""
        root={step.target}
        profile={profile}
        book={book}
        testKey=""
        follow={navigate}
        close={() => explore(false)}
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
            openAt(undefined);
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
          {profile.chassis === "1" ? " · HDJ81V fitment unverified" : ""}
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
          <button
            aria-pressed={gap !== undefined}
            onClick={() => openAt(gap === undefined ? selected : undefined)}
          >
            {gap !== undefined ? <RotateCcw size={15} /> : <Unplug size={15} />}
            {gap === undefined ? "Simulate open" : "Restore path"}
          </button>
          <button onClick={() => explore(true)}>
            <Network size={15} /> View ontology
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
        <p>{route.condition}</p>
        Dots follow diagram order. Current and harness routing are unverified.
        Part shapes and colours are illustrative. Verify equipment and market
        before use. Never bridge an interlock or fusible link.
      </footer>
    </DiagramDialog>
  );
}
function DiagramDialog({
  children,
  close,
}: {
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
    <dialog
      ref={ref}
      aria-label="Wiring diagrams"
      className={s.dialog}
      onCancel={close}
    >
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

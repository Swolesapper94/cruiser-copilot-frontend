import {
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { Box, Minus, Plus, RotateCcw } from "lucide-react";
import type { scene } from "./scene";
import { choicesOf, type FactoryReference } from "./catalogProfiles";
import type { compareVariants, reviewEquipment } from "./variantComparison";
import { groupsFor } from "./trialAssemblies";
import { destination, systems } from "./graph";
import type { Part } from "./parts";
import s from "./variants.module.css";

type Engine = ReturnType<typeof scene>;
export type TrialViewer = { engine: RefObject<Engine | null>; state: string };
type Base = ReturnType<typeof compareVariants>;
type Report = ReturnType<typeof reviewEquipment>;
type Entry = {
  profile: FactoryReference;
  side: "a" | "b";
  answers: Record<string, number>;
};

export type TrialFocus = (profileId: string, alias: string) => void;

export function TrialAssembly({
  viewer,
  base,
  report,
  field,
  entries,
  active,
  select,
  focusRef,
}: {
  viewer: TrialViewer;
  base: Base;
  report: Report;
  field: string;
  entries: Entry[];
  active: string;
  select: (id: string) => void;
  focusRef: RefObject<TrialFocus | null>;
}) {
  const [chosen, setGroup] = useState("");
  const [highlight, pick] = useState<string>();
  const panel = useRef<HTMLElement>(null);
  useImperativeHandle(
    focusRef,
    () => (id, alias) => {
      const part = destination(alias);
      select(id);
      setGroup(part.assembly);
      pick(part.id ?? "");
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "center" });
    },
    [select],
  );
  const entry = entries.find((e) => e.profile.id === active) ?? entries[0];
  const groups = useMemo(
    () => groupsFor(base, report, field, entry.side),
    [base, report, field, entry.side],
  );
  const profile = useMemo(
    () =>
      choicesOf({
        ...entry.profile,
        options: { ...entry.profile.options, ...entry.answers },
      }),
    [entry.profile, entry.answers],
  );
  const visible = [...groups.keys()];
  const assembly = visible.find((id) => id === chosen) ?? visible[0];
  const trial = useMemo(
    () => (assembly ? { assembly, allowed: groups.get(assembly)! } : undefined),
    [assembly, groups],
  );
  const pending = report.rows.some(
    (row) => row.keys.includes(field) && row[entry.side] === "unknown",
  );
  const changed = report.rows.filter(
    (r) =>
      r.assembly === assembly &&
      r.keys.includes(field) &&
      r[entry.side] === "reference",
  );
  const selection =
    highlight ??
    (changed.length === 1 ? (destination(changed[0].alias).id ?? "") : "");
  return (
    <section
      ref={panel}
      tabIndex={-1}
      aria-label="Trial assembly"
      className={s.model}
    >
      <div className={s.modelBar}>
        <strong>
          <Box size={16} /> 3D trial
        </strong>
        {entries.map(({ profile, side }) => (
          <button
            type="button"
            key={profile.id}
            aria-label={`Preview ${side === "a" ? "left" : "right"} ${profile.model}`}
            aria-pressed={profile.id === entry.profile.id}
            onClick={() => {
              select(profile.id);
              pick(undefined);
            }}
          >
            {side === "a" ? "Left" : "Right"} · {profile.model}
          </button>
        ))}
      </div>
      {trial ? (
        <>
          <select
            className={s.assemblyChoice}
            aria-label="Affected assembly"
            value={assembly}
            onChange={(e) => {
              setGroup(e.target.value);
              pick(undefined);
            }}
          >
            {visible.map((k) => (
              <option key={k} value={k}>
                {systems[k].name}
              </option>
            ))}
          </select>
          {viewer.state ? (
            <p>{viewer.state} See the drawings below.</p>
          ) : (
            <TrialModel
              key={assembly}
              viewer={viewer}
              profile={profile}
              trial={trial}
              selection={selection}
              pick={pick}
            />
          )}
        </>
      ) : (
        <p>
          {pending
            ? "Another equipment choice is needed. Check the pending drawings below."
            : "Affected assemblies are excluded by this choice. No model to preview."}
        </p>
      )}
    </section>
  );
}

function TrialModel({
  viewer,
  profile,
  trial,
  selection,
  pick,
}: {
  viewer: TrialViewer;
  profile: ReturnType<typeof choicesOf>;
  trial: { assembly: Part; allowed: Set<string> };
  selection: string;
  pick: (id: string) => void;
}) {
  const field = useRef<HTMLDivElement>(null);
  const stage = useRef<ReturnType<Engine["mountOntology"]> | null>(null);
  const [parts, setParts] = useState<string[]>([]);

  const [pose, turn] = useState({ yaw: 0, pitch: 0 });
  const [spread, separate] = useState(35);
  const [zoom, magnify] = useState(1);
  const drag = useRef<{
    pointer: number;
    x: number;
    y: number;
    start: typeof pose;
    moved: boolean;
  } | null>(null);
  const [moving, move] = useState(false);
  const selected = parts.includes(selection) ? selection : "";
  useLayoutEffect(() => {
    const controller = viewer.engine.current;
    if (!controller || !field.current) return;
    const loan = controller.mountOntology(
      field.current,
      profile,
      0,
      undefined,
      trial,
    );
    stage.current = loan;
    queueMicrotask(() => {
      if (stage.current === loan) setParts(loan.parts);
    });
    return () => {
      stage.current = null;
      loan.dispose();
    };
  }, [viewer.engine, trial, profile]);
  useLayoutEffect(() => {
    stage.current?.update(pose, pose, moving, { spread, zoom, selected });
  }, [pose, spread, zoom, selected, moving, trial, profile]);
  function reset() {
    turn({ yaw: 0, pitch: 0 });
    magnify(1);
    separate(35);
    pick("");
  }
  const names = systems[trial.assembly].parts.filter((p) =>
    parts.includes(p.id),
  );
  return (
    <>
      <div className={s.studio} hidden={!parts.length}>
        <div
          className={s.orbit}
          tabIndex={0}
          ref={field}
          role="group"
          aria-label="Rotate trial assembly"
          data-yaw={Math.round((pose.yaw * 180) / Math.PI)}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            drag.current = {
              pointer: e.pointerId,
              x: e.clientX,
              y: e.clientY,
              start: pose,
              moved: false,
            };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || d.pointer !== e.pointerId) return;
            const x = e.clientX - d.x,
              y = e.clientY - d.y;
            if (!d.moved && Math.hypot(x, y) < 5) return;
            d.moved = true;
            move(true);
            turn({
              yaw: d.start.yaw + x * 0.012,
              pitch: d.start.pitch + y * 0.012,
            });
          }}
          onLostPointerCapture={(e) => {
            if (e.pointerId === drag.current?.pointer) {
              drag.current = null;
              move(false);
            }
          }}
          onPointerUp={(e) => {
            const d = drag.current;
            if (!d || d.pointer !== e.pointerId) return;
            if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5)
              pick(stage.current?.pick(e.clientX, e.clientY) ?? "");
            drag.current = null;
            move(false);
          }}
          onKeyDown={(e) => {
            const dx =
              Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
            const dy =
              Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp");
            if (!dx && !dy) return;
            e.preventDefault();
            turn({ yaw: pose.yaw + dx * 0.25, pitch: pose.pitch + dy * 0.25 });
          }}
        >
          <div
            className={s.anchor}
            data-model={trial.assembly}
            data-primary=""
          />
          <div className={s.viewport} data-viewport="" aria-hidden="true" />
        </div>
        <div className={s.camera}>
          <button
            type="button"
            aria-label="Zoom in on trial"
            onClick={() => magnify(Math.min(3, zoom + 0.25))}
          >
            <Plus size={17} />
          </button>
          <button
            type="button"
            aria-label="Zoom out of trial"
            onClick={() => magnify(Math.max(0.5, zoom - 0.25))}
          >
            <Minus size={17} />
          </button>
          <button
            type="button"
            aria-label="Recenter 3D view"
            title="Recenter 3D view"
            onClick={reset}
          >
            <RotateCcw size={16} />
          </button>
        </div>
      </div>
      {parts.length ? (
        <>
          <div className={s.modelTools}>
            <select
              aria-label="Highlight trial part"
              value={selected}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="">All visible parts</option>
              {names.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <label>
              Explode{" "}
              <input
                type="range"
                aria-label="Explode trial assembly"
                min="0"
                max="100"
                value={spread}
                onChange={(e) => separate(Number(e.target.value))}
              />
            </label>
          </div>
          {selection && !selected && (
            <p>
              This drawing has no separate 3D part. Showing the available
              assembly.
            </p>
          )}
          <small>
            Drag or use arrow keys to rotate · Select a part to highlight it.
            Illustrative only.
          </small>
        </>
      ) : (
        <p>No matching 3D geometry. Check the drawings below.</p>
      )}
    </>
  );
}

"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  Box,
  Focus,
  Maximize2,
  Minimize2,
  Minus,
  Network,
  Plus,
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
  onExit?: () => void;
};
const modes = [
  ["truck", "Truck", Truck],
  ["bay", "Bay", Focus],
  ["detail", "Exploded", Box],
] as const;
type Mode = (typeof modes)[number][0];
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
  onExit,
}: Props) {
  const [selection, select] = useState("");
  const [mode, view] = useState<Mode>(startExploded ? "detail" : "bay");
  const [related, explore] = useState({ origin: "", target: "" });
  const [full, expand] = useState(!!onExit);
  const [network, open] = useState<string>();
  const [loading, status] = useState("Preparing model…");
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
  const target = other || point.target;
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
  }, [point.id, full, other]);
  useEffect(() => {
    let live = true;
    import("./scene")
      .then(({ scene }) => {
        if (!live || !host.current) return;
        engine.current = scene(
          host.current,
          () => {},
          (part) => {
            const group = host.current?.dataset.group;
            if (group)
              explore({
                origin: host.current?.dataset.origin ?? "",
                target: group + "." + part,
              });
          },
        );
        status("");
      })
      .catch(() => {
        if (live)
          status(
            "3D unavailable. Select a location or open its ontology below.",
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
        choose: (pin) => choose(pin.key),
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
  const linked = !other && point.check && test("check:" + point.check);
  return (
    <section
      ref={root}
      tabIndex={-1}
      className={s.study}
      aria-label={title}
      data-full={full || undefined}
    >
      <header>
        <div>
          <small>80 Series · 1HD-T reference</small>
          <h2>{title}</h2>
        </div>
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
                  inspect("");
                }}
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
            <button
              aria-label="Reset camera"
              onClick={() => engine.current?.reset()}
            >
              <RotateCcw size={18} />
            </button>
          </nav>
          <div ref={field} className={s.field} data-view={mode}>
            <div
              className={s.scene}
              data-group={assembly}
              data-origin={point.id}
              data-target={target}
              ref={host}
            />
            {loading ? (
              <p role="status">{loading}</p>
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
            {mode === "detail" ? (
              <label>
                Explode
                <input
                  aria-label="Explode part"
                  type="range"
                  value={gap}
                  onChange={(e) => separate(+e.target.value)}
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
            <small>{other ? "Exploring linked part" : point.status}</small>
            <h3>{other ? name : point.title}</h3>
            {!other && <p>{destination(point.target).name}</p>}
            <div className={s.links}>
              {other && (
                <button onClick={() => inspect("")}>
                  Return to {destination(point.target).name}
                </button>
              )}
              <button onClick={() => open("")}>
                <Network size={16} />
                View ontology
              </button>
              {linked && (
                <button onClick={() => open("check:" + point.check)}>
                  <Activity size={16} />
                  Linked test
                </button>
              )}
            </div>
            {!other && point.detail}
          </div>
        </div>
      </div>
      {network !== undefined && (
        <Orbit
          key={target}
          root={target}
          testKey={network}
          engineRef={engine}
          modelState={loading}
          session={session}
          profile={profile}
          follow={(t) => {
            inspect(t === point.target ? "" : t);
            view("detail");
          }}
          close={() => open(undefined)}
        />
      )}
    </section>
  );
}

import { useRef, useEffect, useState } from "react";
import { ScanSearch, X, RotateCcw } from "lucide-react";
import { pumpIds, pumpParts, outlets, type PumpId } from "./pumpParts";
import type { sectionScene } from "./sectionScene";
import graph from "./vehicle.json";
import s from "./section.module.css";

const nodes = graph.pumpDetails;
type Drawings = (feature: string) => { label: string; open: () => void }[];
export function PumpSection({
  initial,
  feature,
  follow,
  drawings,
  withoutCold = false,
}: {
  initial: PumpId;
  feature?: string;
  drawings?: Drawings;
  follow?: (parent: PumpId) => void;
  withoutCold?: boolean;
}) {
  const [open, toggle] = useState(false);
  return (
    <>
      <button className={s.launch} onClick={() => toggle(true)}>
        <ScanSearch size={17} />
        Inspect pump internals
      </button>
      {open && (
        <Inspector
          initial={initial}
          start={feature}
          close={() => toggle(false)}
          drawings={drawings}
          follow={follow}
          withoutCold={withoutCold}
        />
      )}
    </>
  );
}
function Inspector({
  initial,
  start,
  close,
  follow,
  drawings,
  withoutCold,
}: {
  initial: PumpId;
  start?: string;
  close: () => void;
  drawings?: Drawings;
  follow?: (id: PumpId) => void;
  withoutCold: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof sectionScene> | null>(null);
  const [ready, setReady] = useState<"loading" | "ready" | "fallback">(
    "loading",
  );
  const [id, pick] = useState(
    start ?? nodes.find((n) => n.parent === initial)!.id,
  );
  const node = nodes.find((n) => n.id === id)!;
  const scroll = useRef<HTMLDivElement>(null);
  const parent = node.parent as PumpId;
  const [gap, separate] = useState(0.74),
    [port, station] = useState(""),
    [solo, focus] = useState(false);
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    let active = true;
    import("./sectionScene")
      .then(({ sectionScene }) => {
        if (!active) return;
        scene.current = sectionScene(canvas.current!, (k, outlet) => {
          pick(k);
          if (outlet) station(outlet);
        });
        setReady("ready");
      })
      .catch(() => {
        if (active) setReady("fallback");
      });
    return () => {
      active = false;
      scene.current?.dispose();
      scene.current = null;
      d.close();
    };
  }, []);
  useEffect(() => {
    scene.current?.set({ parent, feature: id, gap, port, solo });
  }, [parent, id, gap, port, solo, ready]);
  function inspect(next: string) {
    if (nodes.find((n) => n.id === next)?.parent !== parent) station("");
    pick(next);
    focus(false);
    scroll.current?.scrollTo(0, 0);
  }
  function change(next: string) {
    scroll.current?.scrollTo(0, 0);
    pick(nodes.find((n) => n.parent === next)!.id);
    station("");
    focus(false);
  }
  return (
    <dialog
      ref={dialog}
      className={s.panel}
      aria-label="Pump internals"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className={s.top}>
        <div>
          <small>1HD-T · Exploded study</small>
          <h2>{pumpParts[parent]}</h2>
        </div>
        <button aria-label="Close internals" onClick={close}>
          <X size={19} />
        </button>
      </div>
      <div className={s.body} ref={scroll}>
        <div className={s.row}>
          <select
            aria-label="Pump section"
            value={parent}
            onChange={(e) => change(e.target.value)}
          >
            {pumpIds.map((k) => (
              <option value={k} key={k}>
                {pumpParts[k]}
              </option>
            ))}
          </select>
          {parent === "delivery" && (
            <select
              aria-label="Physical outlet"
              value={port}
              onChange={(e) => station(e.target.value)}
            >
              <option value="">All six</option>
              {outlets.map(({ label }) => (
                <option value={label} key={label}>
                  Port {label}
                </option>
              ))}
            </select>
          )}
        </div>
        <div className={s.stage}>
          <canvas aria-label="Rotate assembly or tap a part" ref={canvas} />
          <span>
            {ready === "loading"
              ? "Loading 3D…"
              : ready === "fallback"
                ? "3D unavailable · use the part list"
                : solo
                  ? "Isolated"
                  : "Drag to orbit · tap to inspect"}
          </span>
          <button
            aria-label="Reset section view"
            onClick={() => scene.current?.reset()}
          >
            <RotateCcw size={17} />
          </button>
        </div>
        <div className={s.row}>
          <label>
            Separate
            <input
              aria-label="Separate parts"
              type="range"
              min={0}
              max={100}
              value={Math.round(gap * 100)}
              onChange={(e) => separate(Number(e.target.value) / 100)}
            />
          </label>
          <button aria-pressed={solo} onClick={() => focus(!solo)}>
            {solo ? "Show set" : "Isolate"}
          </button>
        </div>
        <div className={s.summary} aria-live="polite">
          <small>
            {node.source}
            {port && " · Outlet " + port}
          </small>
          <h3>{node.name}</h3>
          <p>{node.role}</p>
        </div>
        <div className={s.row}>
          {nodes
            .filter((n) => n.parent === parent)
            .map((d) => (
              <button
                key={d.id}
                onClick={() => {
                  pick(d.id);
                  scroll.current?.scrollTo(0, 0);
                }}
                aria-pressed={d.id === id}
              >
                {d.name}
              </button>
            ))}
        </div>
        <div className={s.row}>
          {graph.pumpInterfaces
            .filter((e) => e.from === id || e.to === id)
            .map(({ from, relation, to }) => {
              const other = nodes.find(
                (n) => n.id === (from === id ? to : from),
              )!;
              return (
                <button
                  className={s.link}
                  key={from + to}
                  onClick={() => inspect(other.id)}
                >
                  {from === id
                    ? relation + " → " + other.name
                    : other.name + " " + relation + " → " + node.name}
                </button>
              );
            })}
          {drawings?.(id).map(({ label, open }) => (
            <button
              key={label}
              onClick={() => {
                close();
                open();
              }}
            >
              {label}
            </button>
          ))}
          {node.related && (
            <button onClick={() => change(node.related!)}>
              Follow → {pumpParts[node.related as PumpId]}
            </button>
          )}
          {follow && !(parent === "acsd" && withoutCold) && (
            <button
              onClick={() => {
                close();
                follow(parent);
              }}
            >
              Open assembly &amp; checks
            </button>
          )}
        </div>
        <small>
          Reference geometry · spacing exaggerated.{" "}
          {parent === "delivery"
            ? "A–F are outlet positions only. Confirm pipe routing and early snubber or later holder separately."
            : parent === "acsd"
              ? "Optional cold-start comparison. Verify installed equipment."
              : "Verify pump tag and revision before applying service data."}
        </small>
      </div>
    </dialog>
  );
}

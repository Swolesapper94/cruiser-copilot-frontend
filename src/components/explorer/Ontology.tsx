"use client";
import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Box,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  GitFork,
  Network,
  RotateCcw,
  TriangleAlert,
  X,
} from "lucide-react";
import { PartIcon } from "./Connections";
import { connections, destination, systems } from "./graph";
import { lesson } from "./training";
import {
  type FuelBook,
  type Profile,
  requirements,
  restriction,
} from "./fuelBook";
import fuel from "./fuel.json";
import {
  failure,
  hardware,
  kind,
  label,
  neighbourhood,
  project,
  test,
  type Layer,
} from "./network";
import type { DiagnosticSession } from "../../types";
import s from "./ontology.module.css";
type Props = {
  study?: () => void;
  initialOpen?: boolean;
  root: string;
  profile: Profile;
  book?: FuelBook;
  follow: (key: string) => void;
  cylinder?: number;
  session?: DiagnosticSession;
};
function SymbolFor({ id }: { id: string }) {
  if (failure(id)) return <TriangleAlert size={18} />;
  if (test(id)) return <Activity size={18} />;
  const d = destination(id);
  return <PartIcon group={d.assembly} id={d.id} />;
}
function Explanation({
  id,
  profile,
  book,
  study,
}: {
  id: string;
  profile: Profile;
  book?: FuelBook;
  study?: () => void;
}) {
  const mode = failure(id),
    check = test(id);
  if (mode)
    return (
      <>
        <p>{mode.supports}</p>
        <small>Also consider</small>
        <p>{mode.alternative}</p>
      </>
    );
  if (check) {
    const rule = restriction(profile, check.requires);
    return (
      <>
        <p>{check.observe}</p>
        <small>{check.tool}</small>
        {rule.label && (
          <p>
            {rule.pending ? "Confirm " : "Applies to "}
            {rule.label}
          </p>
        )}
        <p className={s.caution}>
          {check.caution}{" "}
          {fuel.settings[check.setting as keyof typeof fuel.settings]}
        </p>
        <small>
          {check.sources
            .map((r) => r.manual + " · " + r.printedPage)
            .join(" / ")}
        </small>
      </>
    );
  }
  const info = lesson(id, profile, book);
  const fit = restriction(profile, requirements(id));
  return (
    <>
      <p>{info.role}</p>
      {fit.label && (
        <p>
          {fit.pending ? "Confirm " : "Applies to "}
          {fit.label}
        </p>
      )}
      {info.numbers.map((t) => (
        <p className={s.measure} key={t}>
          {t}
        </p>
      ))}
      {info.note && <p>{info.note}</p>}
      {study && info.hasReference && (
        <div className={s.study}>
          <button type="button" onClick={study}>
            Study 1HD-T reference
          </button>
          <p>
            Compare RM172E in this view. Your vehicle record stays unchanged.
          </p>
        </div>
      )}
      <small>{info.where}</small>
      {info.check && <p>{info.check}</p>}
    </>
  );
}
export function Ontology(props: Props) {
  const [open, setOpen] = useState(!!props.initialOpen);
  const info = lesson(props.root, props.profile, props.book);
  return (
    <div className={s.launch}>
      <button type="button" onClick={() => setOpen(true)}>
        <Network size={17} />
        View ontology <ArrowRight size={15} />
      </button>
      {props.root.includes(".") && (
        <details>
          <summary>Part guide · {info.where.split("  /  ")[0]}</summary>
          <Explanation
            study={props.study}
            id={props.root}
            profile={props.profile}
            book={props.book}
          />
        </details>
      )}
      {open && (
        <Orbit key={props.root} {...props} close={() => setOpen(false)} />
      )}
    </div>
  );
}
type Place = { key: string; layer?: Layer; page: number };
function Orbit({
  root,
  profile,
  book,
  follow,
  cylinder,
  session,
  close,
  study,
}: Props & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [stack, setStack] = useState<Place[]>([{ key: root, page: 0 }]);
  const here = stack[stack.length - 1],
    id = here.key;
  const [hover, preview] = useState("");
  const [angle, rotate] = useState(0),
    [tilt, pitch] = useState(0.34);
  const drag = useRef<{
    x: number;
    y: number;
    angle: number;
    tilt: number;
  } | null>(null);
  const graph = neighbourhood(id, profile, cylinder);
  const layers = (Object.keys(graph) as Layer[]).filter((k) => graph[k].length);
  const layer =
    here.layer && layers.includes(here.layer) ? here.layer : layers[0];
  const links = graph[layer] ?? [];
  const pages = Math.ceil(links.length / 6);
  const visible = links.slice(here.page * 6, here.page * 6 + 6);
  const points = visible.map((edge, i) => ({
    ...edge,
    ...project(i, visible.length, angle, tilt),
  }));
  // Show only documented mechanical edges between peers. Membership
  // in the same assembly alone does not justify a mechanical link.
  const across = points.flatMap((from, i) => {
    if (!hardware(from.key)) return [];
    const d = destination(from.key);
    return connections(d.assembly, d.id).flatMap((edge) => {
      const to = points.find((p) => p.key === edge.target);
      if (!to) return [];
      const other = destination(to.key);
      if (
        points.indexOf(to) < i &&
        connections(other.assembly, other.id).some((e) => e.target === from.key)
      )
        return [];
      return [{ from, to, relation: edge.relation }];
    });
  });
  const hot = points.find((e) => e.key === hover);
  const current = hot?.key ?? id;
  const status = (t: string) =>
    session?.actions
      ?.slice()
      .reverse()
      .find((a) => a.target === t && a.inspection)?.inspection?.state;
  const record = status(current);
  function center() {
    rotate(0);
    pitch(0.34);
    preview("");
  }
  function replace(place: Place) {
    setStack([...stack.slice(0, -1), place]);
    center();
  }
  function explore(k: string) {
    setStack([...stack.slice(-30), { key: k, page: 0 }]);
    center();
  }
  function inspect(t: string) {
    close();
    follow(t);
  }
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const prior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = prior;
    };
  }, []);
  return (
    <dialog
      className={s.modal}
      ref={dialog}
      onCancel={close}
      aria-label="Component ontology"
    >
      <div className={s.shell}>
        <header>
          <button
            aria-label="Previous node"
            disabled={stack.length < 2}
            onClick={() => {
              setStack(stack.slice(0, -1));
              center();
            }}
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <small>Ontology · {kind(id)}</small>
            <h2>{label(id)}</h2>
          </div>
          <button
            aria-label="Return to starting node"
            onClick={() => {
              setStack([{ key: root, page: 0 }]);
              center();
            }}
          >
            <Crosshair size={17} />
          </button>
          <button onClick={close} aria-label="Close ontology">
            <X size={20} />
          </button>
        </header>
        <div className={s.body}>
          <div className={s.map}>
            <div className={s.tabs}>
              {layers.map((k) => (
                <button
                  key={k}
                  aria-pressed={k === layer}
                  onClick={() => replace({ key: id, layer: k, page: 0 })}
                >
                  {k} <b>{graph[k].length}</b>
                </button>
              ))}
            </div>
            <div
              className={s.field}
              onPointerDown={(e) => {
                if ((e.target as Element).closest("button")) return;
                drag.current = { x: e.clientX, y: e.clientY, angle, tilt };
                e.currentTarget.setPointerCapture(e.pointerId);
                preview("");
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d) return;
                rotate(d.angle + (e.clientX - d.x) * 0.009);
                pitch(
                  Math.min(
                    0.77,
                    Math.max(-0.77, d.tilt + (e.clientY - d.y) * 0.007),
                  ),
                );
              }}
              onLostPointerCapture={() => {
                drag.current = null;
              }}
            >
              <svg
                className={s.web}
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {[0.42, 0.74, 1].map((r) => (
                  <ellipse
                    key={r}
                    cx="50"
                    cy={50 + Math.sin(tilt) * 5 * r}
                    rx={34 * r}
                    ry={36 * r * Math.cos(tilt)}
                  />
                ))}
                {across.map(({ from, to, relation }) => (
                  <line
                    key={from.key + to.key + relation}
                    className={s.peer}
                    data-hot={from.key === hover || to.key === hover}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                  />
                ))}
                {points.map((p) => (
                  <line
                    key={p.key}
                    x1="50"
                    y1="50"
                    x2={p.x}
                    y2={p.y}
                    data-hot={p.key === hover}
                  />
                ))}
              </svg>
              <div className={s.core}>
                <span>
                  <SymbolFor id={id} />
                </span>
                <strong>{label(id)}</strong>
              </div>
              {points.map((p) => (
                <button
                  key={p.key}
                  className={s.satellite}
                  style={{
                    left: p.x + "%",
                    top: p.y + "%",
                    transform: "translate(-50%,-50%) scale(" + p.scale + ")",
                    zIndex: Math.round(10 + p.z * 8),
                  }}
                  data-kind={kind(p.key)}
                  data-status={status(p.key)}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== "touch" && !drag.current)
                      preview(p.key);
                  }}
                  onPointerLeave={() => preview("")}
                  onFocus={() => preview(p.key)}
                  onBlur={() => preview("")}
                  onClick={() => explore(p.key)}
                >
                  <span>
                    <SymbolFor id={p.key} />
                  </span>
                  <strong>{label(p.key)}</strong>
                  <small>
                    {p.reverse ? "← " : "→ "}
                    {p.verb}
                  </small>
                </button>
              ))}
            </div>
            <div className={s.controls}>
              <button
                aria-label="Rotate left"
                onClick={() => rotate(angle - 0.32)}
              >
                ↶
              </button>
              <button aria-label="Reset orbit" onClick={center}>
                <RotateCcw size={14} />
              </button>
              <button
                aria-label="Rotate right"
                onClick={() => rotate(angle + 0.32)}
              >
                ↷
              </button>
              <span>Drag to orbit · Select to explore</span>
              {pages > 1 && (
                <>
                  <button
                    disabled={!here.page}
                    aria-label="Previous connections"
                    onClick={() => replace({ ...here, page: here.page - 1 })}
                  >
                    <ChevronLeft size={15} />
                  </button>
                  {here.page + 1}/{pages}
                  <button
                    disabled={here.page + 1 === pages}
                    aria-label="Next connections"
                    onClick={() => replace({ ...here, page: here.page + 1 })}
                  >
                    <ChevronRight size={15} />
                  </button>
                </>
              )}
            </div>
          </div>
          <div className={s.insight} key={id}>
            <small>
              <GitFork size={14} />
              {kind(current)}
              {hardware(current) && current.includes(".")
                ? " · " + systems[destination(current).assembly].name
                : ""}
            </small>
            <h3>{label(current)}</h3>
            {hot && (
              <p className={s.path}>
                {hot.reverse ? label(current) : label(id)} ·{" "}
                {hot.verb.toLowerCase()} ·{" "}
                {hot.reverse ? label(id) : label(current)}
              </p>
            )}
            {hot &&
              across
                .filter((e) => e.from.key === hover || e.to.key === hover)
                .map(({ from, to, relation }) => (
                  <p key={from.key + to.key + relation} className={s.path}>
                    {label(from.key)} · {relation.toLowerCase()} ·{" "}
                    {label(to.key)}
                  </p>
                ))}
            {record && record !== "reopened" && (
              <p className={s.measure}>
                Case observation ·{" "}
                {
                  {
                    clear: "Looks OK",
                    concern: "Issue found",
                    uncertain: "Unsure",
                  }[record]
                }
              </p>
            )}
            <Explanation
              study={study}
              id={current}
              profile={profile}
              book={book}
            />
            {hardware(id) && (
              <button className={s.go} onClick={() => inspect(id)}>
                <Box size={16} />
                Open in 3D
              </button>
            )}
            {stack.length > 1 && (
              <div className={s.history}>
                <small>Exploration path</small>
                {stack.slice(0, -1).map((place, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setStack(stack.slice(0, i + 1));
                      center();
                    }}
                  >
                    {label(place.key)} <ArrowRight size={12} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}

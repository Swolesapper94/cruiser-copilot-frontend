"use client";
import { useWorkspace } from "../explorer/useWorkspace";
import { Maximize2, Minimize2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Box,
  Check,
  ChevronRight,
  CircleHelp,
  Flag,
  Focus,
  Minus,
  Plus,
  RotateCcw,
  Route,
  ScanLine,
  TriangleAlert,
  Truck,
} from "lucide-react";
import type {
  DiagnosticSession,
  Guide,
  InspectionState,
  RepairProgress,
  VisualRoute,
  WorkshopAction,
} from "@/types";
import { useAccount } from "@/lib/client/account";
import { destination } from "../explorer/graph";
import { Ontology } from "../explorer/Ontology";
import { checks, type Profile } from "../explorer/fuelBook";
import type { scene } from "../explorer/scene";
import type { Pin, PinTone } from "../explorer/diagnosticOverlay";
import { ComponentMark, Marks, observation } from "./InspectionPath";
import { CasePlanner } from "./CasePlanner";
import { cylinders } from "../garage/injectorReview";
import { FuelFlow } from "../explorer/FuelFlow";
import flow from "../explorer/flow.module.css";
import s from "./visual.module.css";

type Props = {
  session: DiagnosticSession;
  guide: Guide;
  route: VisualRoute;
  repairs?: RepairProgress[];
  busy: boolean;
  save: (a: WorkshopAction) => Promise<boolean>;
  fit: (value: string) => Promise<boolean>;
  error: string | null;
};
type Mode = "truck" | "bay" | "detail" | "flow";
type Site = VisualRoute["sites"][string];
const modes = [
  ["truck", "Truck", Truck],
  ["bay", "Engine bay", Focus],
  ["detail", "Exploded", Box],
  ["flow", "Fuel flow", Route],
] as const;
function caption(site: Site, state: InspectionState) {
  return state === "clear"
    ? site.answers[0]
    : state === "concern"
      ? site.answers[1]
      : state === "uncertain"
        ? "Unsure"
        : "Reopened";
}
function badge(tone: PinTone, item: number) {
  const Icon =
    tone === "clear"
      ? Check
      : tone === "concern"
        ? Flag
        : tone === "uncertain"
          ? CircleHelp
          : null;
  return (
    <b>
      {Icon ? <Icon size={15} aria-hidden /> : String(item).padStart(2, "0")}
    </b>
  );
}

export function VisualDiagnosis({
  session,
  guide,
  route,
  repairs,
  busy,
  save,
  fit,
  error,
}: Props) {
  const { sites, path, current, phase } = route;
  const workspace = useRef<HTMLElement>(null);
  const [full, expand] = useState(false);
  useWorkspace(workspace, full, () => expand(false));
  const account = useAccount();
  const [choice, choose] = useState("");
  const [mode, setMode] = useState<Mode>("truck");
  const [detail, explore] = useState("");
  const [all, showAll] = useState(false);
  const [positions, markPositions] = useState<number[]>([]);
  const [drafts, write] = useState<Record<string, string>>({});
  const [loading, status] = useState("Preparing the 3D truck…");
  const container = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLElement>(null);
  const readout = useRef<HTMLElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const engine = useRef<ReturnType<typeof scene> | null>(null);
  const acsd = session.vehicle.acsdConfiguration ?? "unknown";
  const profile = useMemo<Profile>(
    () => ({
      engine: "0",
      acsd: acsd === "present" ? "0" : acsd === "absent" ? "1" : undefined,
    }),
    [acsd],
  );
  const step =
    guide.steps.find((t) => t.check === choice) ??
    guide.steps.find((t) => t.check === current)!;
  const site = sites[step.check];
  const latest = site.state
    ? session.actions
        ?.slice()
        .reverse()
        .find(
          (a) =>
            a.inspection?.flow === guide.id &&
            a.inspection.check === step.check,
        )
    : undefined;
  const onPath = path.includes(step.check);
  const active = step.check === current;
  const canRecord = onPath && (active || !!site.state);
  const pickHolders = active && route.comparison?.family === "holder" && site.state !== "concern";
  const target = mode === "detail" && detail ? detail : step.target;
  const related = target !== step.target;
  const checked = path.filter((k) => sites[k].state).length;
  const selected = destination(target);
  const note = drafts[step.check] ?? "";
  const visible = all || path.length === 1;
  const pins = useMemo(
    () =>
      guide.steps
        .filter((t) => visible || path.includes(t.check))
        .map((t): Pin => ({
          key: t.check,
          target: t.target,
          related: sites[t.check].related,
          tone:
            sites[t.check].state ?? (current === t.check ? "next" : "waiting"),
          selected: t.check === step.check,
        })),
    [guide.steps, sites, current, path, visible, step.check],
  );

  useEffect(() => {
    if (full) readout.current?.scrollTo({ top: 0 });
  }, [step.check, full, phase]);
  useEffect(() => {
    const list = rail.current;
    const button = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!list || !button || list.scrollWidth <= list.clientWidth) return;
    const diff =
      button.getBoundingClientRect().left - list.getBoundingClientRect().left;
    list.scrollLeft += diff - (list.clientWidth - button.offsetWidth) / 2;
  }, [step.check, visible, route]);
  function select(k: string) {
    choose(k);
    explore("");
  }
  function view(next: Mode) {
    setMode(next);
    explore("");
  }
  useEffect(() => {
    let live = true;
    import("../explorer/scene")
      .then(({ scene }) => {
        if (!live || !container.current) return;
        // The installed view uses the overlay’s pick callback. In the exploded
        // view a mesh pick drills into the same assembly without changing tests.
        engine.current = scene(
          container.current,
          () => {},
          (id) => {
            const group = container.current?.dataset.assembly;
            if (group) explore(group + "." + id);
          },
        );
        status("");
      })
      .catch(() => {
        if (live)
          status("WebGL 2 unavailable. Use the check list and component map below.");
      });
    return () => {
      live = false;
      engine.current?.dispose();
      engine.current = null;
    };
  }, []);
  useEffect(() => {
    const viewer = engine.current;
    if (!viewer || loading || mode === "flow") return;
    if (mode === "detail") {
      viewer.update(selected.assembly, 100, true, selected.id, false, profile);
      return;
    }
    viewer.diagnose(
      {
        mode,
        pins,
        choose: (pin) => {
          choose(pin.key);
          explore("");
        },
        position(pin, x, y, show) {
          const node = field.current?.querySelector<SVGGElement>(
            '[data-anchor="' + pin.key + '"]',
          );
          if (!node) return;
          node.style.visibility = show ? "visible" : "hidden";
          node.querySelector("line")!.setAttribute("x2", x + "%");
          node.querySelector("line")!.setAttribute("y2", y + "%");
          const dot = node.querySelector("circle")!;
          dot.setAttribute("cx", x + "%");
          dot.setAttribute("cy", y + "%");
        },
      },
      profile,
    );
  }, [mode, pins, profile, loading, selected.assembly, selected.id]);

  async function record(state: InspectionState) {
    const result = observation(
      step.target,
      guide.id,
      step.check,
      state,
      step.label + " · " + site.printedPage + " #" + site.item,
      note,
      caption(site, state),
    );
    if (pickHolders && state === "concern" && result.inspection && positions.length) {
      result.inspection.cylinders = positions;
      result.note += " · Reported positions " + positions.map(c => "C" + c).join(", ");
    }
    if (await save(result)) {
      markPositions([]);
      write((d) => ({ ...d, [step.check]: "" }));
      select("");
      showAll(false);
      if (mode === "detail") setMode("bay");
    }
  }
  return (
    <section
      ref={workspace}
      tabIndex={-1}
      data-full={full || undefined}
      className={s.root}
      aria-label="Visual diagnosis"
    >
      <header className={s.heading}>
        <div>
          <small>
            <ScanLine size={14} />
            Visual diagnosis · {session.vehicle.engineCode}
          </small>
          <h2>{guide.title}</h2>
        </div>
        <div className={s.progress}>
          <button
            className={s.expand}
            aria-label={full ? "Exit full screen" : "Full screen diagnosis"}
            onClick={() => expand(!full)}
          >
            {full ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
          <span>
            {path.length === 1
              ? "Awaiting delivery result"
              : checked + " / " + path.length + " recorded"}
          </span>
          {path.length > 1 && (
            <button
              aria-pressed={all}
              onClick={() => {
                showAll(!all);
                select("");
              }}
            >
              {all ? "Show active route" : "Show all checks"}
            </button>
          )}
        </div>
      </header>
      <div className={s.layout}>
        <div className={s.left}>
          <div className={s.toolbar}>
            <div role="group" aria-label="Diagnostic view">
              {modes.map(([k, name, Icon]) => (
                <button
                  key={k}
                  aria-pressed={mode === k}
                  onClick={() => view(k)}
                >
                  <Icon size={15} />
                  {name}
                </button>
              ))}
            </div>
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
          </div>
          <div
            ref={field}
            className={mode === "flow" ? flow.workspace : s.field}
            data-view={mode}
          >
            <div
              ref={container}
              className={mode === "flow" ? flow.host : s.canvas}
              data-assembly={selected.assembly}
              data-target={target}
            />
            {mode === "flow" ? (
              <FuelFlow
                engineRef={engine}
                modelState={loading}
                profile={profile}
                session={session}
                caseGuide={guide}
                renderMark={(k) => (
                  <ComponentMark
                    key={k}
                    session={session}
                    target={k}
                    busy={busy}
                    save={save}
                  />
                )}
                follow={(t) => {
                  explore(t);
                  setMode("detail");
                }}
              />
            ) : (
              loading && <p role="status">{loading}</p>
            )}
            {mode !== "flow" && mode !== "detail" && !loading && (
              <>
                <svg aria-hidden width="100%" height="100%">
                  {pins.map((pin, i) => {
                    const { x, y } = slot(i, pins.length);
                    return (
                      <g
                        key={pin.key}
                        data-tone={pin.tone}
                        data-anchor={pin.key}
                        data-selected={pin.selected}
                      >
                        <line x1={x + "%"} y1={y + "%"} />
                        <circle r={pin.selected ? 5 : 3.5} />
                      </g>
                    );
                  })}
                </svg>
                {pins.map((pin, i) => {
                  const { x, y } = slot(i, pins.length);
                  const label = guide.steps.find(
                    (t) => t.check === pin.key,
                  )!.label;
                  return (
                    <button
                      className={s.pin}
                      key={pin.key}
                      style={{ left: x + "%", top: y + "%" }}
                      data-tone={pin.tone}
                      aria-label={"Locate " + label}
                      aria-pressed={pin.selected}
                      onClick={() => select(pin.key)}
                    >
                      {badge(pin.tone, sites[pin.key].item)}
                      <span>{label}</span>
                    </button>
                  );
                })}
              </>
            )}
            {mode === "detail" && !loading && (
              <div className={s.part}>{selected.name}</div>
            )}
          </div>
          {mode !== "detail" ? (
            <div className={s.legend}>
              <span data-tone="next">Next</span>
              <span data-tone="waiting">To check</span>
              <span data-tone="clear">Clear</span>
              <span data-tone="concern">Flagged</span>
              <span data-tone="uncertain">Unsure</span>
            </div>
          ) : (
            <div className={s.legend}>
              Select a part to explore its connections
            </div>
          )}
          <nav ref={rail} className={s.rail} aria-label="Manual checks">
            {pins.map((pin) => {
              const t = guide.steps.find((t) => t.check === pin.key)!,
                info = sites[t.check];
              return (
                <button
                  key={t.check}
                  data-tone={pin.tone}
                  aria-pressed={pin.selected}
                  onClick={() => select(t.check)}
                >
                  {badge(pin.tone, info.item)}
                  <span>
                    {t.label}
                    <em>
                      {info.state
                        ? caption(info, info.state)
                        : t.check === current
                          ? "Check now"
                          : path.includes(t.check)
                            ? "Pending"
                            : path.length === 1
                              ? "Conditional"
                              : "Bypassed"}
                    </em>
                  </span>
                </button>
              );
            })}
          </nav>
          <p className={s.note}>
            Colors show check results. A flagged location can have an upstream
            cause.
          </p>
        </div>
        <aside ref={readout} className={s.inspector}>
          <div className={s.notice} role="status" data-phase={phase}>
            <Activity size={17} />
            {route.message}
          </div>
          <div className={s.body}>
            <CasePlanner displayed={step.check} session={session} route={route} guide={guide} repairs={repairs}
              busy={busy} follow={(part) => {
                choose("");
                explore(part);
                setMode("detail");
                container.current?.scrollIntoView({block: "center"});
              }} />
            <div className={s.ref}>
              <small>Check {String(site.item).padStart(2, "0")}</small>
              {account.phase === "signed" ? (
                <a
                  target="_blank"
                  rel="noreferrer"
                  href={"/api/garage/files/engine#page=" + site.pdfPage}
                >
                  <BookOpen size={14} />
                  {site.manual} · {site.printedPage}
                </a>
              ) : (
                <span title="Sign in to open your private manual">
                  <BookOpen size={14} />
                  {site.manual} · {site.printedPage}
                </span>
              )}
            </div>
            <h3>{step.label}</h3>
            <p>{step.prompt}</p>
            <button className={s.target} onClick={() => view("detail")}>
              <Box size={17} />
              {destination(step.target).name}
              <ChevronRight size={15} />
            </button>
            {related && (
              <button className={s.back} onClick={() => explore("")}>
                <ArrowLeft size={14} />
                Viewing {selected.name} · Back to check
              </button>
            )}
            <div className={s.launch}>
              <Ontology
                root={target}
                engineRef={engine}
                modelState={loading}
                profile={profile}
                session={session}
                caseGuide={guide}
                renderMark={(k) => (
                  <ComponentMark
                    key={k}
                    session={session}
                    target={k}
                    busy={busy}
                    save={save}
                  />
                )}
                follow={(t) => {
                  explore(t);
                  setMode("detail");
                }}
              />
            </div>
            <div className={s.warning}>
              <TriangleAlert size={15} />{" "}
              <span>
                Workshop reports only. Never loosen injector lines or feel for
                spray. Stop for any leak or suspect timing.
              </span>
            </div>
            {related ? (
              <ComponentMark
                key={target}
                session={session}
                target={target}
                busy={busy}
                save={save}
              />
            ) : canRecord ? (
              <>
                {pickHolders && <fieldset className={s.positions} disabled={busy}>
                  <legend>Cylinders flagged in the report</legend>
                  <div>{cylinders.map(c => <button type="button" key={c}
                    aria-pressed={positions.includes(c)}
                    onClick={() => markPositions(positions.includes(c)
                      ? positions.filter(n => n !== c) : [...positions, c].sort((a,b) => a-b))}>
                    C{c}
                  </button>)}</div>
                  <small>Optional. Saved only with “Issue found”. Leave blank if unspecified.</small>
                </fieldset>}
                <label>
                  Workshop observation
                  <input
                    disabled={busy}
                    placeholder="Optional note or result with units"
                    maxLength={500}
                    value={note}
                    onChange={(e) =>
                      write({ ...drafts, [step.check]: e.target.value })
                    }
                  />
                </label>
                <Marks
                  answers={site.answers}
                  state={site.state}
                  busy={busy}
                  mark={record}
                />
                {latest && <p className={s.last}>{latest.note}</p>}
              </>
            ) : (
              <p className={s.last}>
                {onPath
                  ? "Preview only. Record the current check before continuing."
                  : path.length === 1
                    ? "Preview only. Confirm delivery to choose a route."
                    : "Bypassed for this delivery result."}
              </p>
            )}
            {!active && (
              <button className={s.back} onClick={() => select("")}>
                <ArrowLeft size={15} />
                Return to current check
              </button>
            )}
            {error && <p role="alert">{error}</p>}
            <details className={s.tools}>
              <summary>
                Test equipment · ACSD{" "}
                {acsd === "unknown"
                  ? "unconfirmed"
                  : acsd === "present"
                    ? "fitted"
                    : "absent"}
              </summary>
              <p>{checks[step.check]?.tool}</p>
              <p>{checks[step.check]?.caution}</p>
              <p>
                Confirm the installed pump, glow system and nozzle variant.
                Check 8 applies only to a confirmed cold start advance device
                (ACSD).
              </p>
              <label>
                ACSD on this vehicle
                <select
                  disabled={busy}
                  value={acsd}
                  onChange={async (e) => {
                    if (await fit(e.target.value)) select("");
                  }}
                >
                  <option value="unknown">Unconfirmed</option>
                  <option value="present">Confirmed fitted</option>
                  <option value="absent">Absent or bypassed</option>
                </select>
              </label>
            </details>
          </div>
        </aside>
      </div>
    </section>
  );
}
// Separate the leaders above and below the truck so even co-located checks
// on the pump have independent keyboard and touch targets.
function slot(index: number, n: number) {
  const top = Math.ceil(n / 2),
    first = index < top;
  return {
    x: (100 * ((first ? index : index - top) + 0.5)) / (first ? top : n - top),
    y: first ? 9 : 91,
  };
}

"use client";
import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { benchSetup, layerFor, evidence, type BenchPoint } from "./pumpBench";
import { EvidencePanel, evidenceIcons } from "./PumpEvidence";
import type { scene } from "./scene";
import type { ViewPose } from "./ontologyStage";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Box,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  GitFork,
  List,
  Network,
  Maximize2,
  Minimize2,
  Gauge,
  Rotate3D,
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
  type Joint,
  jointFor,
  type Layer,
} from "./network";
import type { DiagnosticSession, Guide } from "../../types";
import {
  GarageBar,
  useGarage,
  useGarageCommands,
} from "../repair/GarageControls";
import { spokenIndex } from "../repair/voice";
import { canRun, runFocus, coldIds, coldFit, runStart } from "./runningPump";
import { startTimer, timerFocus, timerBranch, hasTimer } from "./advance";
import {
  boostStart,
  boostFocus,
  hasBoost,
  boostBranch,
  governorStart,
  hasGovernor,
  governorFocus,
  hasMetering,
  meteringNodes,
  meterStart,
} from "./metering";
import { PumpDriveStudy } from "./PumpDriveStudy";
import {
  driveRoute,
  driveKey,
  type DriveBookmark,
  type PumpTarget,
} from "./driveLink";
import s from "./ontology.module.css";
type Props = {
  engineRef: RefObject<ReturnType<typeof scene> | null>;
  modelState: string;
  renderMark?: (target: string) => ReactNode;
  study?: () => void;
  initialOpen?: boolean;
  initialDrive?:
    boolean | "metering" | "governor" | "boost" | "timer" | "running" | "cold";
  activeBench?: BenchPoint;
  applyBench?: (b: BenchPoint) => void;
  connect?: (input: import("./engineCycle").PumpTransfer) => void;
  explodeDrive?: (key: PumpTarget) => void;
  onTiming?: (chapter: number) => void;
  compact?: boolean;
  caseGuide?: Guide;
  root: string;
  profile: Profile;
  book?: FuelBook;
  follow: (key: string) => void;
  cylinder?: number;
  session?: DiagnosticSession;
};
function SymbolFor({ id }: { id: string }) {
  const k = layerFor(id);
  if (k) {
    const Icon = evidenceIcons[k];
    return <Icon size={20} />;
  }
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
  if (layerFor(id))
    return <p>Open this evidence layer for the injection pump.</p>;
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
  const [testKey, showTest] = useState("");
  const check = props.caseGuide?.steps.find(
    (t) => t.target === props.root,
  )?.check;
  const info = lesson(props.root, props.profile, props.book);
  return (
    <div className={s.launch}>
      <button
        type="button"
        onClick={() => {
          showTest("");
          setOpen(true);
        }}
      >
        <Network size={17} />
        {props.compact && props.caseGuide
          ? "Flow map"
          : "View component map"}{" "}
        <ArrowRight size={15} />
      </button>
      {!props.compact && check && test("check:" + check) && (
        <button
          type="button"
          onClick={() => {
            showTest("check:" + check);
            setOpen(true);
          }}
        >
          <Activity size={16} />
          View linked test
          <ArrowRight size={15} />
        </button>
      )}
      {!props.compact && !props.caseGuide && props.root.includes(".") && (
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
        <Orbit
          key={props.root}
          {...props}
          testKey={testKey}
          close={() => setOpen(false)}
        />
      )}
    </div>
  );
}
type Place = { key: string; layer?: Layer; page: number; joint?: Joint };
export function Orbit({
  engineRef,
  modelState,
  testKey,
  initialDrive,
  activeBench,
  applyBench,
  connect,
  explodeDrive,
  onTiming,
  caseGuide,
  renderMark,
  root,
  profile,
  book,
  follow,
  cylinder,
  session,
  close,
  study,
}: Props & { testKey: string; close: () => void }) {
  const garage = useGarage();
  const [list, setList] = useState(!!garage?.gloves);
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const stage = useRef<ReturnType<
    ReturnType<typeof scene>["mountOntology"]
  > | null>(null);
  const [pose, turn] = useState<ViewPose>({ yaw: 0, pitch: 0 });
  const [expanded, enlarge] = useState(false);
  const [stack, setStack] = useState<Place[]>([
    { key: root, page: 0 },
    ...(testKey
      ? [
          {
            key: testKey,
            page: 0,
            layer: testKey.startsWith("fault:")
              ? ("Tests" as const)
              : undefined,
          },
        ]
      : []),
  ]);
  const here = stack[stack.length - 1],
    id = here.key;
  const drive =
    session?.vehicle.engineCode === "1HZ" ? undefined : driveRoute(profile);
  const [studying, showDrive] = useState(initialDrive ?? false);
  const [saved, bookmark] = useState<DriveBookmark>();
  const activeDrive = studying && drive;
  const canMeter = !!drive && hasMetering(profile);
  const canGovern = !!drive && hasGovernor(profile);
  const canTimer = !!drive && hasTimer(profile);
  const fit = coldFit(profile, session?.vehicle.acsdConfiguration);
  const joined = canTimer && canRun(profile);
  const runLink =
    joined &&
    Object.hasOwn(runFocus, id) &&
    (!coldIds.includes(id) || fit !== "absent");
  const coldLink =
    runLink &&
    fit !== "absent" &&
    (coldIds.includes(id) ||
      ["pump", "pump.timer", "pump.governor"].includes(id));
  const timerLink = canTimer && Object.hasOwn(timerFocus, id);
  const canBoost = !!drive && hasBoost(profile);
  const boostLink = canBoost && Object.hasOwn(boostFocus, id);
  const governorLink = canGovern && Object.hasOwn(governorFocus, id);
  const meteringLink = canMeter && meteringNodes.includes(id);
  const related = drive && (id === "pump" || driveKey(id));
  const [hover, preview] = useState("");
  const [angle, rotate] = useState(0),
    [tilt, pitch] = useState(0.34);
  const drag = useRef<{
    x: number;
    y: number;
    angle: number;
    tilt: number;
    model?: ViewPose;
  } | null>(null);
  const graph = neighbourhood(id, profile, cylinder);
  const layers = (Object.keys(graph) as Layer[]).filter((k) => graph[k].length);
  const layer =
    here.layer && layers.includes(here.layer)
      ? here.layer
      : layerFor(id)
        ? "Evidence"
        : layers[0];
  const links = graph[layer] ?? [];
  const pages = Math.ceil(links.length / 6);
  const visible = expanded ? [] : links.slice(here.page * 6, here.page * 6 + 6);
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
      const joint = jointFor(from.key, to.key, profile);
      if (!from.key.includes(".") && !joint) return [];
      return [{ from, to, relation: joint?.verb ?? edge.relation, joint }];
    });
  });
  const hot = points.find((e) => e.key === hover);
  const evidenceLayer = layerFor(id);
  const current = evidenceLayer ? id : (hot?.key ?? id);
  const bodyRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // A short inspector can otherwise scroll the upper nodes off a phone.
    if (!activeDrive && bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [activeDrive, id]);
  const siteFor = (t: string) => {
    const step = caseGuide?.steps.find(
      (s) => s.target === t || "check:" + s.check === t,
    );
    return step && caseGuide?.visual?.sites[step.check];
  };
  const status = (t: string) =>
    siteFor(t)?.state ??
    session?.actions
      ?.slice()
      .reverse()
      .find(
        (a) =>
          a.target === t &&
          a.inspection &&
          (!caseGuide || a.inspection.flow === "visual"),
      )?.inspection?.state;
  const record = status(current);
  const site = siteFor(current);
  function center() {
    turn({ yaw: 0, pitch: 0 });
    rotate(0);
    pitch(0.34);
    preview("");
  }
  function replace(place: Place) {
    enlarge(false);
    setStack([...stack.slice(0, -1), place]);
    center();
  }
  function explore(k: string, joint?: Joint) {
    enlarge(false);
    setStack([...stack.slice(-30), { key: k, page: 0, joint }]);
    center();
  }
  function inspect(t: string) {
    close();
    follow(t);
  }
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const prior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = prior;
    };
  }, []);
  useLayoutEffect(() => {
    if (activeDrive || modelState || !field.current || !engineRef.current)
      return;
    const stageView = engineRef.current.mountOntology(
      field.current,
      profile,
      cylinder ?? 0,
    );
    stage.current = stageView;
    return () => {
      stage.current = null;
      stageView.dispose();
    };
  }, [engineRef, modelState, profile, cylinder, activeDrive]);
  // Hovering changes only the HTML inspector and SVG. Avoid redrawing
  // the high-detail parts until the pose or visible graph actually changes.
  const visibleKeys = [id, ...points.map((p) => p.key)].join(" ");
  useLayoutEffect(() => {
    const orbit = { yaw: -angle, pitch: tilt - 0.34 };
    stage.current?.update(
      { yaw: pose.yaw + orbit.yaw, pitch: pose.pitch + orbit.pitch },
      orbit,
      !!drag.current,
    );
  }, [
    pose,
    angle,
    tilt,
    visibleKeys,
    engineRef,
    modelState,
    profile,
    cylinder,
    expanded,
    activeDrive,
  ]);
  const chapter =
    id === "pump.head"
      ? 0
      : id === "pump.plunger"
        ? 2
        : id === "check:timing"
          ? 1
          : undefined;
  const canTurn = hardware(id) && !modelState;
  function step(direction: number) {
    if (expanded) turn({ ...pose, yaw: pose.yaw + direction * 0.32 });
    else rotate(angle + direction * 0.32);
  }
  function back() {
    if (stack.length === 1) {
      close();
      return;
    }
    enlarge(false);
    setStack(stack.slice(0, -1));
    center();
  }
  function switchView(value: boolean) {
    enlarge(false);
    preview("");
    setList(value);
  }
  useGarageCommands(
    "graph",
    (cmd) => {
      if (runLink && cmd === "show running pump") {
        showDrive("running");
        return true;
      }
      if (coldLink && cmd === "show cold start") {
        showDrive("cold");
        return true;
      }
      if (timerLink && cmd === "show automatic advance") {
        showDrive("timer");
        return true;
      }
      if (boostLink && cmd === "show boost compensator") {
        showDrive("boost");
        return true;
      }
      if (governorLink && cmd === "show governor") {
        showDrive("governor");
        return true;
      }
      if (meteringLink && cmd === "show fuel delivery") {
        showDrive("metering");
        return true;
      }
      if (related && (cmd === "animate relationship" || cmd === "show drive")) {
        showDrive(true);
        return true;
      }
      if (onTiming && chapter !== undefined && cmd === "show animation") {
        onTiming(chapter);
        return true;
      }
      if (cmd === "close ontology" || cmd === "close graph") {
        close();
        return true;
      }
      if (cmd === "go back" || cmd === "previous node") {
        back();
        return true;
      }
      if (cmd === "show list" || cmd === "show graph") {
        switchView(cmd === "show list");
        return true;
      }
      if (cmd === "open in 3d" && hardware(id)) {
        inspect(id);
        return true;
      }
      const tab = layers.find((t) => cmd === "show " + t.toLowerCase());
      if (tab) {
        replace({ ...here, layer: tab, page: 0 });
        return true;
      }
      const i = spokenIndex(cmd, "open");
      const edge = (list ? links : visible)[i];
      if (edge) {
        explore(edge.key, edge.joint);
        return true;
      }
      const delta =
        cmd === "next connections"
          ? 1
          : cmd === "previous connections"
            ? -1
            : 0;
      if (
        !list &&
        delta &&
        here.page + delta >= 0 &&
        here.page + delta < pages
      ) {
        replace({ ...here, page: here.page + delta });
        return true;
      }
      return false;
    },
    !activeDrive,
  );
  const from = stack.at(-2)?.key;
  const last = from && neighbourhood(from, profile, cylinder);
  const edge = last
    ? Object.values(last)
        .flat()
        .find((e) => e.key === id)
    : undefined;
  return (
    <dialog
      data-component-map=""
      data-gloves={(!activeDrive && garage?.gloves) || undefined}
      data-list={list || undefined}
      className={s.modal}
      ref={dialog}
      onCancel={close}
      aria-label="Component map"
    >
      {activeDrive ? (
        <PumpDriveStudy
          connect={
            connect
              ? (input) => {
                  close();
                  connect(input);
                }
              : undefined
          }
          runFit={joined ? fit : undefined}
          timingBranch={canTimer ? timerBranch(profile) : undefined}
          branch={canBoost ? boostBranch(profile) : undefined}
          engineRef={engineRef}
          modelState={modelState}
          route={activeDrive}
          resumePaused={!!saved && !(evidenceLayer && saved.run?.bench)}
          initial={{
            turn: 0,
            gap: 0,
            context: "pair",
            rate: 1,
            ...saved,
            run:
              joined && (studying === "running" || studying === "cold")
                ? evidenceLayer && saved?.run
                  ? saved.run
                  : runStart(id, fit, studying === "cold", saved?.run)
                : undefined,
            timer:
              studying === "timer" && canTimer
                ? startTimer(id, saved?.timer)
                : undefined,
            meter:
              studying === "boost" && canBoost
                ? boostStart(id, saved?.meter)
                : studying === "governor" && canGovern
                  ? governorStart(id, saved?.meter)
                  : studying === "metering" && canMeter
                    ? meterStart(id, saved?.meter)
                    : undefined,
            selected: driveKey(id) ? id : (saved?.selected ?? "pump.cam"),
            ...(id === "pump.rollers" && (!saved || saved.context === "pair")
              ? { context: "rollers" as const }
              : {}),
          }}
          graph={(pose, target) => {
            bookmark(pose);
            showDrive(false);
            if (target && target !== id) explore(target);
          }}
          explode={(key) => {
            close();
            (explodeDrive ?? follow)(key);
          }}
          close={close}
        />
      ) : (
        renderConnections()
      )}
    </dialog>
  );

  function renderConnections() {
    return (
      <div className={s.shell}>
        <header>
          <button
            aria-label="Previous node"
            disabled={stack.length < 2}
            onClick={back}
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <small>
              <Network size={15} /> Component map
            </small>
            <h2>{label(id)}</h2>
          </div>
          <button
            aria-label="Return to starting node"
            onClick={() => {
              enlarge(false);
              setStack([{ key: root, page: 0 }]);
              center();
            }}
          >
            <Crosshair size={17} />
          </button>
          {garage?.listening && <GarageBar compact />}
          <button onClick={close} aria-label="Close component map">
            <X size={20} />
          </button>
        </header>
        {edge && from && (
          <button
            className={s.breadcrumb}
            onClick={back}
            aria-label={"Back to " + label(from)}
          >
            <ArrowLeft size={15} />
            <span>
              {label(edge.joint?.from ?? (edge.reverse ? id : from))}{" "}
              <b>{(edge.joint?.verb ?? edge.verb).toLowerCase()}</b>{" "}
              {label(edge.joint?.to ?? (edge.reverse ? from : id))}
            </span>
          </button>
        )}
        <div className={s.animations} role="group" aria-label="Pump animations">
          {runLink && (
            <button className={s.driveLink} onClick={() => showDrive("running")}>
              <Rotate3D size={18} />
              <span>Run injection pump</span>
              <span>Timing → Delivery</span>
              <ChevronRight size={17} />
            </button>
          )}
          {coldLink && (
            <button className={s.driveLink} onClick={() => showDrive("cold")}>
              <Rotate3D size={18} />
              <span>Animate cold start</span>
              <span>Thermo-wax → Timer</span>
              <ChevronRight size={17} />
            </button>
          )}
          {timerLink && (
            <button className={s.driveLink} onClick={() => showDrive("timer")}>
              <Rotate3D size={18} />
              <span>Animate timing advance</span>
              <span>Timer piston → Roller ring</span>
              <ChevronRight size={17} />
            </button>
          )}
          {boostLink && (
            <button className={s.driveLink} onClick={() => showDrive("boost")}>
              <Gauge size={18} />
              <span>Animate boost</span>
              <span>Diaphragm → Spill ring</span>
              <ChevronRight size={17} />
            </button>
          )}
          {governorLink && (
            <button className={s.driveLink} onClick={() => showDrive("governor")}>
              <Rotate3D size={18} />
              <span>Animate governor</span>
              <span>Flyweights → Spill ring</span>
              <ChevronRight size={17} />
            </button>
          )}
          {meteringLink && (
            <button className={s.driveLink} onClick={() => showDrive("metering")}>
              <Gauge size={18} />
              <span>Animate fuel delivery</span>
              <span>Spill ring → Head</span>
              <ChevronRight size={17} />
            </button>
          )}
          {related && (
            <button className={s.driveLink} onClick={() => showDrive(true)}>
              <Rotate3D size={18} />
              <span>Animate relationship</span>
              <span>Camplate → Plunger</span>
              <ChevronRight size={17} />
            </button>
          )}
        </div>
        <div className={s.body} ref={bodyRef}>
          <div
            className={s.map}
            data-evidence={
              evidenceLayer && layer === "Evidence" && !list ? true : undefined
            }
          >
            <div className={s.tabs}>
              {layers.map((k) => (
                <button
                  key={k}
                  aria-pressed={!expanded && k === layer}
                  onClick={() => replace({ ...here, layer: k, page: 0 })}
                >
                  {k} <b>{graph[k].length}</b>
                </button>
              ))}
              <button
                aria-pressed={list}
                className={s.toggle}
                onClick={() => switchView(!list)}
              >
                {list ? (
                  <>
                    <Network size={16} />
                    Graph
                  </>
                ) : (
                  <>
                    <List size={16} />
                    List
                  </>
                )}
              </button>
              {!list && canTurn && (
                <button
                  className={s.enlarge}
                  title={expanded ? "Back to connections" : "Enlarge part"}
                  aria-label={expanded ? "Back to connections" : "Enlarge part"}
                  onClick={() => {
                    enlarge(!expanded);
                    preview("");
                  }}
                >
                  {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                </button>
              )}
            </div>
            {list && (
              <div
                key={id + layer}
                className={s.connections}
                role="group"
                aria-label="Connection list"
              >
                {links.map((item, i) => {
                  const source =
                    item.joint?.from ?? (item.reverse ? item.key : id);
                  const dest = item.joint?.to ?? (item.reverse ? id : item.key);
                  return (
                    <button
                      key={item.key}
                      onClick={() => explore(item.key, item.joint)}
                    >
                      <b>{i + 1}</b>
                      <span>
                        {label(item.key)}
                        <small>
                          {label(source)}{" "}
                          <em>
                            {(item.joint?.verb ?? item.verb).toLowerCase()}
                          </em>{" "}
                          {label(dest)}
                        </small>
                      </span>
                      <ChevronRight size={20} />
                    </button>
                  );
                })}
                {!links.length && <p>No connections in this view.</p>}
              </div>
            )}
            <div
              inert={list}
              ref={field}
              data-expanded={expanded}
              data-sparse={points.length < 4}
              className={s.field}
              onPointerDown={(e) => {
                if ((e.target as Element).closest("button")) return;
                const model =
                  canTurn &&
                  (expanded || (e.target as Element).closest("[data-primary]"))
                    ? pose
                    : undefined;
                drag.current = {
                  x: e.clientX,
                  y: e.clientY,
                  angle,
                  tilt,
                  model,
                };
                e.currentTarget.setPointerCapture(e.pointerId);
                preview("");
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d) return;
                if (d.model) {
                  turn({
                    yaw: d.model.yaw + (e.clientX - d.x) * 0.013,
                    pitch: d.model.pitch + (e.clientY - d.y) * 0.013,
                  });
                  return;
                }
                rotate(d.angle + (e.clientX - d.x) * 0.009);
                pitch(
                  Math.min(
                    0.58,
                    Math.max(-0.58, d.tilt + (e.clientY - d.y) * 0.007),
                  ),
                );
              }}
              onLostPointerCapture={() => {
                drag.current = null;
              }}
            >
              <svg
                className={s.web}
                data-tracing={!!hot}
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
              <div data-viewport="" className={s.viewport} aria-hidden="true" />
              <div
                key={id}
                className={s.core}
                data-status={status(id)}
                data-physical={hardware(id)}
              >
                <span
                  className={s.model}
                  data-primary=""
                  data-model={hardware(id) ? id : undefined}
                >
                  <SymbolFor id={id} />
                </span>
                <div className={s.caption}>
                  <strong>{label(id)}</strong>
                  {canTurn && (
                    <small>
                      <Rotate3D size={13} />
                      Drag to turn
                    </small>
                  )}
                </div>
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
                  data-physical={hardware(p.key)}
                  data-status={status(p.key)}
                  onPointerMove={(e) => {
                    if (e.pointerType !== "touch" && !drag.current)
                      preview(p.key);
                  }}
                  onPointerLeave={() => preview("")}
                  onFocus={() => preview(p.key)}
                  onBlur={() => preview("")}
                  onClick={() => explore(p.key, p.joint)}
                >
                  <span
                    className={s.model}
                    data-model={hardware(p.key) ? p.key : undefined}
                    data-depth={p.z}
                  >
                    <SymbolFor id={p.key} />
                  </span>
                  <div className={s.caption}>
                    <strong>{label(p.key)}</strong>
                    <small>
                      {p.joint
                        ? "via " + label(p.reverse ? p.joint.from : p.joint.to)
                        : (p.reverse ? "← " : "→ ") + p.verb}
                    </small>
                  </div>
                </button>
              ))}
            </div>
            <div className={s.controls} inert={list}>
              <button aria-label="Rotate left" onClick={() => step(-1)}>
                ↶
              </button>
              <button aria-label="Reset orbit" onClick={center}>
                <RotateCcw size={14} />
              </button>
              <button aria-label="Rotate right" onClick={() => step(1)}>
                ↷
              </button>
              <span>
                {modelState ||
                  (expanded
                    ? "Drag to turn the part"
                    : "Drag to orbit · Select to explore")}
              </span>
              {!expanded && pages > 1 && (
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
            {here.joint && (
              <div
                className={s.joint}
                role="group"
                aria-label="Connected components"
              >
                <button onClick={() => explore(here.joint!.from)}>
                  {label(here.joint.from)}
                </button>
                <span>{here.joint.verb.toLowerCase()}</span>
                <button onClick={() => explore(here.joint!.to)}>
                  {label(here.joint.to)}
                </button>
              </div>
            )}
            <small>
              <GitFork size={14} />
              {kind(current)}
              {hardware(current) && current.includes(".")
                ? " · " + systems[destination(current).assembly].name
                : ""}
            </small>
            <h3>{label(current)}</h3>
            {hot && !evidenceLayer && (
              <p className={s.path}>
                {label(hot.joint?.from ?? (hot.reverse ? current : id))} ·{" "}
                {hot.verb.toLowerCase()} ·{" "}
                {label(hot.joint?.to ?? (hot.reverse ? id : current))}
              </p>
            )}
            {hot &&
              across
                .filter((e) => e.from.key === hover || e.to.key === hover)
                .map(({ from, to, relation, joint }) => (
                  <p key={from.key + to.key + relation} className={s.path}>
                    {label(joint?.from ?? from.key)} · {relation.toLowerCase()}{" "}
                    · {label(joint?.to ?? to.key)}
                  </p>
                ))}
            {site && (
              <p className={s.measure}>
                {site.manual} · {site.printedPage} · Check {site.item}
              </p>
            )}
            {record && record !== "reopened" && (
              <p className={s.measure}>
                Case observation ·{" "}
                {
                  {
                    clear: site?.state ? site.answers[0] : "Looks OK",
                    concern: site?.state ? site.answers[1] : "Issue found",
                    uncertain: "Unsure",
                  }[record]
                }
              </p>
            )}
            {hardware(current) && !modelState && (
              <p className={s.disclaimer}>
                Parts scaled individually for visibility
              </p>
            )}
            {onTiming && chapter !== undefined && (
              <button className={s.sceneLink} onClick={() => onTiming(chapter)}>
                <Rotate3D size={18} />
                Show in timing animation
              </button>
            )}
            {evidenceLayer ? (
              <EvidencePanel
                key={id}
                active={activeBench ?? saved?.run?.bench}
                layer={evidenceLayer}
                origin={from ?? root}
                explore={explore}
                apply={
                  joined
                    ? (applyBench ??
                      ((b) => {
                        const run = runStart(
                          evidence.tests[b.row.test].part,
                          fit,
                          false,
                        );
                        bookmark({
                          selected: "pump.cam",
                          turn: saved?.turn ?? 0,
                          revolutions: saved?.revolutions ?? 0,
                          context: "pump",
                          gap: 0,
                          rate: saved?.rate ?? 1,
                          run: { ...run, ...benchSetup(b) },
                        });
                        showDrive("running");
                      }))
                    : undefined
                }
              />
            ) : (
              <Explanation
                study={study}
                id={current}
                profile={profile}
                book={book}
              />
            )}
            {hardware(id) && renderMark && (
              <div className={s.mark}>{renderMark(id)}</div>
            )}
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
                      enlarge(false);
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
    );
  }
}

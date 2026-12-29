"use client";
import { connectPump, type PumpTransfer } from "./engineCycle";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  ArrowLeft,
  Box,
  ChevronRight,
  Focus,
  Layers,
  Minus,
  Network,
  Pause,
  Play,
  Plus,
  RotateCcw,
  StepBack,
  StepForward,
  X,
} from "lucide-react";
import {
  GarageBar,
  useGarage,
  useGarageCommands,
} from "../repair/GarageControls";
import {
  timerTargets,
  timerPresets,
  partView,
  startTimer,
  sweepTimer,
  type TimerState,
  type TimerPart,
} from "./advance";
import {
  runningAt,
  runStart,
  runTargets,
  warmPump,
  type RunState,
  type RunPart,
  type RunView,
} from "./runningPump";
import {
  RunningWindow,
  RunningTags,
  RunningInfo,
  runViews,
  idle,
  loaded,
} from "./RunningPanel";
import { TimerInfo, TimerTags, TimerWindow, timerViews } from "./TimerPanel";
import { namedPart } from "../repair/voice";
import {
  DeliveryInfo,
  DeliveryWindow,
  MeterTags,
  views,
} from "./DeliveryPanel";
import {
  meterStart,
  boostView,
  boostStart,
  boostTargets,
  governorView,
  governorStart,
  governorTargets,
  meterTargets,
  deliveryAt,
  compareAt,
  type MeterState,
} from "./metering";
import { GovernorWindow, governorViews } from "./GovernorPanel";
import { inputExamples } from "./compensator";
import { boostViews } from "./BoostPanel";
import { examples, balance, type GovernorInput } from "./governor";
import { driveReading, lobes } from "./pumpDrive";
import {
  driveKey,
  type DriveKey,
  type PumpTarget,
  type DriveContext,
  type DriveBookmark,
} from "./driveLink";
import { useReducedMotion } from "./useReducedMotion";
import { label } from "./network";
import type { Route } from "./motion";
import type { scene } from "./scene";
import s from "./drive.module.css";

const isTimerPart = (key: string): key is TimerPart =>
  Object.hasOwn(timerTargets, key);
const contexts = [
  ["pair", "Pair only"],
  ["rollers", "With rollers"],
  ["pump", "Ghost pump"],
] as const;
const explanations = {
  "pump.cam":
    "The shaft turns the camplate. Its lobes ride over the rollers and push the plunger along the pump axis.",
  "pump.plunger":
    "The pin turns the plunger with the camplate. Both springs compress as it advances and push it back as the cam descends.",
  "pump.rollers":
    "Four rollers turn in the ring. The ring stays fixed for this demonstration, providing the surface the cam runs against.",
};
const trace = Array.from(
  { length: 241 },
  (_, i) =>
    (i === 0 ? "M" : "L") +
    i * 1.5 +
    " " +
    (43 - driveReading(i / 240).height * 36),
).join(" ");

import { BenchControl } from "./PumpEvidence";
import { benchSetup } from "./pumpBench";
type Props = {
  connect?: (input: PumpTransfer) => void;
  runFit?: RunState["fit"];
  timingBranch?: string;
  branch?: string;
  engineRef: RefObject<ReturnType<typeof scene> | null>;
  modelState: string;
  route: Route;
  initial: DriveBookmark;
  resumePaused: boolean;
  graph: (pose: DriveBookmark, target?: string) => void;
  explode: (key: PumpTarget) => void;
  close: () => void;
};
export function PumpDriveStudy({
  connect,
  runFit,
  timingBranch,
  branch,
  engineRef,
  modelState,
  route,
  initial,
  resumePaused,
  graph,
  explode,
  close,
}: Props) {
  const field = useRef<HTMLDivElement>(null);
  const viewer = useRef<ReturnType<
    ReturnType<typeof scene>["mountDrive"]
  > | null>(null);
  const [state, set] = useState(initial);
  const { selected, turn, gap, context, rate, meter } = state;
  const run = state.run;
  const joined = !!run;
  const frame = run ? runningAt(run, turn) : undefined;
  const timer = state.timer;
  const timing = !!timer;
  const priorTimer = useRef<TimerState | undefined>(undefined);
  const metering = !!meter;
  const step = 1 / ((meter || timer || run ? 12 : 4) * lobes);
  const target = run
    ? runTargets[run.focus]
    : timer
      ? timerTargets[timer.focus]
      : meter
        ? meterTargets[meter.focus]
        : selected;
  const reduced = useReducedMotion();
  const [playing, play] = useState(!reduced && !resumePaused);
  const priorMeter = useRef<MeterState | undefined>(undefined);
  const boosting = boostView(meter?.view);
  const regulating = governorView(meter?.view);
  const tray = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (tray.current) tray.current.scrollTop = 0;
  }, [joined, timing, boosting, regulating, metering]);
  const transition = useRef(0);
  useEffect(() => () => cancelAnimationFrame(transition.current), []);
  function adjust(input: GovernorInput, example = false) {
    if (!meter?.governor) return;
    cancelAnimationFrame(transition.current);
    const start = meter.governor;
    if (example) {
      seek((number - 1 + compareAt) / lobes);
      set((p) => ({ ...p, gap: 0 }));
    }
    function move(t: number) {
      const governor: GovernorInput = {
        ...input,
        ...(input.boost !== undefined && t < 1
          ? {
              boost: (start.boost ?? 1) * (1 - t) + input.boost * t,
              loss: (start.loss ?? 0) * (1 - t) + (input.loss ?? 0) * t,
            }
          : {}),
        throttle: start.throttle * (1 - t) + input.throttle * t,
        speed: start.speed * (1 - t) + input.speed * t,
      };
      set((p) =>
        p.meter && governorView(p.meter.view)
          ? { ...p, meter: { ...p.meter, governor, sweep: undefined } }
          : p,
      );
    }
    if (!example || reduced) {
      move(1);
      return;
    }
    let begin: number | undefined;
    const advance = (now: number) => {
      begin ??= now;
      const t = Math.min(1, Math.max(0, (now - begin) / 850));
      move(t * t * (3 - 2 * t));
      if (t < 1) transition.current = requestAnimationFrame(advance);
    };
    transition.current = requestAnimationFrame(advance);
  }
  function patch(change: Partial<MeterState>) {
    if (change.view || change.demand !== undefined)
      cancelAnimationFrame(transition.current);
    if (change.view === "governor" && !meter?.governor)
      change = { ...governorStart("pump.governor", meter), ...change };
    if (
      change.view === "governor" &&
      !change.focus &&
      meter &&
      meter.focus in boostTargets
    )
      change.focus = "link";
    if (change.view === "diaphragm" && !change.focus)
      change.focus = "diaphragm";
    if (change.view && !boostView(change.view)) change.sweep = undefined;
    if (change.view === "weights" && !change.focus) change.focus = "weights";
    if (
      change.view &&
      !governorView(change.view) &&
      !change.focus &&
      meter &&
      meter.focus in governorTargets
    )
      change.focus = "ring";
    if (change.demand !== undefined && !change.governor)
      change.governor = undefined;
    if (regulating && change.fault !== undefined && !change.view)
      change = { ...change, view: "port", focus: "ring" };
    if (change.fault !== undefined && !boostView(change.view)) play(false);
    set((p) =>
      p.meter
        ? {
            ...p,
            side: change.view && change.view !== p.meter.view ? false : p.side,
            meter: {
              ...p.meter,
              ...change,
              ...(p.meter.view === "outlets" &&
              !change.view &&
              change.fault !== undefined
                ? { focus: "valve" }
                : {}),
            },
          }
        : p,
    );
  }
  function startRun(cold: boolean) {
    if (!runFit || (cold && runFit === "absent")) return;
    cancelAnimationFrame(transition.current);
    set((p) => ({
      ...p,
      run: {
        ...runStart(cold ? "pump.acsd" : "pump", runFit, cold, p.run),
        ...(!cold && p.timer && !p.timer.binding && !p.timer.pressureLoss
          ? { rpm: p.timer.rpm }
          : {}),
      },
      meter: undefined,
      timer: undefined,
      side: false,
      gap: 0,
    }));
  }
  function adjustRun(values: Partial<RunState>) {
    set((p) =>
      p.run
        ? { ...p, gap: 0, run: { ...p.run, bench: undefined, ...values } }
        : p,
    );
  }
  function heat() {
    if (!run || run.fit === "absent") return;
    if (run.warming) {
      adjustRun({ warming: false });
      return;
    }
    if (reduced) {
      adjustRun({ warm: 1, warming: false });
      return;
    }
    adjustRun({ warm: run.warm === 1 ? 0 : run.warm, warming: true });
    play(true);
  }
  function pickRun(focus: RunPart, view?: RunView) {
    set((p) =>
      p.run
        ? {
            ...p,
            side: view ? false : p.side,
            gap: view ? 0 : p.gap,
            run: { ...p.run, focus, view: view ?? p.run.view },
          }
        : p,
    );
  }
  function switchTimer(open: boolean) {
    cancelAnimationFrame(transition.current);
    if (timer) priorTimer.current = timer;
    if (meter) priorMeter.current = meter;
    set((p) => ({
      ...p,
      run: undefined,
      timer: open ? startTimer("pump", priorTimer.current) : undefined,
      meter: undefined,
      gap: 0,
      side: false,
      selected: "pump.rollers",
      context: "rollers",
    }));
  }
  function pickTimer(focus: TimerPart, view?: TimerState["view"]) {
    set((p) =>
      p.timer
        ? {
            ...p,
            side: view && view !== p.timer.view ? false : p.side,
            gap: view ? 0 : p.gap,
            timer: { ...p.timer, focus, view: view ?? p.timer.view },
          }
        : p,
    );
  }
  function adjustTimer(next: TimerState, preset = false) {
    if (!timer) return;
    const start = timer;
    cancelAnimationFrame(transition.current);
    if (preset)
      seek((Math.min(lobes - 1, Math.floor(turn * lobes)) + 0.2) / lobes);
    function move(t: number) {
      const blend = (a: number, b: number) => a + (b - a) * t;
      set((p) =>
        p.timer
          ? {
              ...p,
              gap: 0,
              timer: {
                ...p.timer,
                sweep: undefined,
                rpm: blend(start.rpm, next.rpm),
                pressureLoss: blend(start.pressureLoss, next.pressureLoss),
                binding: blend(start.binding, next.binding),
              },
            }
          : p,
      );
    }
    if (!preset || reduced) {
      move(1);
      return;
    }
    let begin: number | undefined;
    const advance = (now: number) => {
      begin ??= now;
      const t = Math.min(1, (now - begin) / 1050);
      move(t * t * (3 - 2 * t));
      if (t < 1) transition.current = requestAnimationFrame(advance);
    };
    transition.current = requestAnimationFrame(advance);
  }
  function toggleStudy() {
    cancelAnimationFrame(transition.current);
    if (meter) priorMeter.current = meter;
    set((p) => ({
      ...p,
      side: false,
      gap: 0,
      run: undefined,
      timer: undefined,
      selected: "pump.plunger",
      context: "pair",
      meter: p.meter
        ? undefined
        : (priorMeter.current ?? meterStart("pump.plunger")),
    }));
  }
  const side = !!state.side;
  const garage = useGarage();
  const { number, phase, height } = driveReading(turn);
  function select(key: DriveKey | RunPart) {
    if (run && !driveKey(key)) {
      pickRun(key);
      return;
    }
    if (
      key === "waxBody" ||
      key === "waxRod" ||
      key === "coldLever" ||
      key === "idleLever" ||
      key === "idleBracket"
    )
      return;
    if (isTimerPart(key)) {
      pickTimer(key);
      return;
    }
    if (!driveKey(key)) {
      patch({ focus: key });
      return;
    }
    set((p) => ({
      ...p,
      selected: key,
      context:
        key === "pump.rollers" && p.context === "pair" ? "rollers" : p.context,
    }));
  }
  function show(mode: DriveContext) {
    set((p) => ({
      ...p,
      context: mode,
      selected:
        mode === "pair" && p.selected === "pump.rollers"
          ? "pump.cam"
          : p.selected,
    }));
  }
  function seek(t: number) {
    play(false);
    set((p) => ({ ...p, turn: Math.max(0, Math.min(t, 1)) }));
  }
  function nudge(dir: number) {
    seek((Math.round(turn / step) + dir) * step);
  }
  function changeView(value: boolean) {
    if (value && meter?.view === "outlets") {
      patch({ view: "section", focus: "ring" });
      return;
    }
    set((p) => ({ ...p, side: value }));
    viewer.current?.reset(value);
  }
  function togglePlayback() {
    if (!playing && (run || timer) && gap) set((p) => ({ ...p, gap: 0 }));
    play(!playing);
  }
  function split() {
    if (timing) cancelAnimationFrame(transition.current);
    if ((boosting || timing || joined) && !gap) play(false);
    if (meter?.view === "port" || meter?.view === "outlets")
      patch({ view: "section" });
    set((p) => ({ ...p, gap: p.gap ? 0 : 1 }));
  }
  function compare() {
    patch({
      view: meter?.view === "port" ? "port" : "section",
      focus: "ring",
      demand: 1,
    });
    seek((number - 1 + compareAt) / lobes);
    set((p) => ({ ...p, gap: 0 }));
  }
  const panel = { turn, gap, patch, seek, compare };
  useGarageCommands("graph", (cmd) => {
    if (runFit && cmd === "show running pump") {
      if (run) pickRun("piston", "whole");
      else startRun(false);
      return true;
    }
    if (runFit && runFit !== "absent" && cmd === "show cold start") {
      if (run) pickRun("waxRod", "cold");
      else startRun(true);
      return true;
    }
    if (run) {
      if (cmd === "cold idle" && run.fit !== "absent") {
        adjustRun(idle);
        return true;
      }
      if (cmd === "warm up" && run.fit !== "absent") {
        heat();
        return true;
      }
      if (cmd === "under load") {
        adjustRun(loaded);
        return true;
      }
      if (cmd === "show governor") {
        pickRun("weights", "control");
        return true;
      }
      if (cmd === "show fuel delivery") {
        pickRun("ring", "delivery");
        return true;
      }
      if (cmd === "show camplate drive") {
        switchTimer(false);
        return true;
      }
    }
    if (timingBranch && cmd === "show automatic advance") {
      if (!timer) switchTimer(true);
      return true;
    }
    if (timer) {
      if (cmd === "show camplate drive") {
        switchTimer(false);
        return true;
      }
      const preset = timerPresets.find((p) => p.name.toLowerCase() === cmd);
      if (preset) {
        adjustTimer({ ...timer, ...preset }, true);
        return true;
      }
      if (
        cmd === "timer piston" ||
        cmd === "roller ring" ||
        cmd === "cam lift"
      ) {
        const part =
          cmd === "cam lift"
            ? "face"
            : cmd === "roller ring"
              ? "carrier"
              : "piston";
        pickTimer(part, partView(part));
        return true;
      }
    }
    if (
      branch &&
      (cmd === "show boost compensator" || cmd === "show diaphragm")
    ) {
      const next = boostStart("pump.boost", meter ?? priorMeter.current);
      if (cmd === "show diaphragm") {
        next.view = "diaphragm";
        next.focus = "diaphragm";
      }
      cancelAnimationFrame(transition.current);
      set((p) => ({
        ...p,
        run: undefined,
        timer: undefined,
        side: false,
        gap: 0,
        meter: next,
      }));
      return true;
    }
    if (cmd === "show governor" || cmd === "show flyweights") {
      const next = governorStart("pump.governor", meter ?? priorMeter.current);
      if (cmd === "show flyweights") {
        next.view = "weights";
        next.focus = "weights";
      }
      cancelAnimationFrame(transition.current);
      set((p) => ({
        ...p,
        run: undefined,
        timer: undefined,
        side: false,
        gap: 0,
        meter: next,
      }));
      return true;
    }
    if (regulating && meter?.governor) {
      const preset =
        boosting && inputExamples.find((e) => e.name.toLowerCase() === cmd);
      if (preset) {
        adjust(
          { ...meter.governor, boost: preset.boost, loss: preset.loss },
          true,
        );
        return true;
      }
      const example = examples.find((e) => e.name.toLowerCase() === cmd);
      if (example) {
        adjust(
          {
            ...meter.governor,
            throttle: example.throttle,
            speed: example.speed,
          },
          true,
        );
        return true;
      }
      if (cmd === "show fuel delivery") {
        patch({ view: "section", focus: "ring" });
        return true;
      }
      if (cmd === "more fuel" || cmd === "less fuel") {
        adjust({ ...meter.governor, throttle: cmd === "more fuel" ? 1 : 0 });
        return true;
      }
    }
    if (cmd === "show fuel delivery" || cmd === "show camplate drive") {
      if (metering !== (cmd === "show fuel delivery")) toggleStudy();
      return true;
    }
    if (meter) {
      switch (cmd) {
        case "show spill ring":
        case "show the spill ring":
          patch({ focus: "ring", view: "port" });
          set((p) => ({ ...p, gap: 0 }));
          return true;
        case "stuck low":
        case "stuck ring":
          patch({ fault: true, focus: "ring" });
          return true;
        case "normal":
          patch({ fault: false });
          return true;
        case "spill port":
          patch({ view: "port", focus: "ring" });
          set((p) => ({ ...p, gap: 0 }));
          return true;
        case "cutaway":
          patch({ view: "section" });
          return true;
        case "outlets":
          patch({ view: "outlets", focus: "valve" });
          set((p) => ({ ...p, gap: 0 }));
          return true;
        case "exterior":
          patch({ view: "solid" });
          return true;
        case "more fuel":
          patch({ demand: 1 });
          return true;
        case "less fuel":
          patch({ demand: 0 });
          return true;
        case "compare":
          compare();
          return true;
      }
    }
    const part = namedPart(cmd);
    if (meter && part) {
      if (part === "plunger" || part === "head" || part === "delivery") {
        patch({
          focus: part === "delivery" ? "valve" : part,
          view: part === "delivery" ? "outlets" : "section",
        });
        return true;
      }
      return false;
    }
    if (part && driveKey("pump." + part)) {
      select(("pump." + part) as DriveKey);
      return true;
    }
    switch (cmd) {
      case "play":
      case "play animation":
        if (!playing) togglePlayback();
        break;
      case "pause":
      case "pause animation":
        play(false);
        break;
      case "step forward":
      case "next position":
        nudge(1);
        break;
      case "step back":
      case "previous position":
        nudge(-1);
        break;
      case "isolate":
      case "pair only":
        show("pair");
        break;
      case "with rollers":
        show("rollers");
        break;
      case "ghost pump":
        show("pump");
        break;
      case "separate":
      case "explode":
        if (!gap) split();
        break;
      case "assemble":
        if (gap) split();
        break;
      case "side view":
        changeView(true);
        break;
      case "reset view":
        changeView(false);
        break;
      case "zoom in":
        viewer.current?.zoom(1.25);
        break;
      case "zoom out":
        viewer.current?.zoom(0.8);
        break;
      case "view ontology":
      case "open ontology":
      case "show ontology":
      case "show graph":
        graph(state, target);
        break;
      case "go back":
        graph(state);
        break;
      case "open exploded pump":
        explode(target);
        break;
      case "close ontology":
      case "close animation":
        close();
        break;
      default:
        return false;
    }
    return true;
  });
  const onPick = useEffectEvent(select);
  useLayoutEffect(() => {
    if (!engineRef.current || !field.current || modelState) return;
    const stage = engineRef.current.mountDrive(
      field.current,
      route,
      onPick,
      joined ? "running" : timing ? "timer" : metering,
    );
    if (initial.side && !metering) stage.reset(true);
    viewer.current = stage;
    return () => {
      stage.dispose();
      viewer.current = null;
    };
  }, [engineRef, modelState, route, initial.side, metering, timing, joined]);
  useLayoutEffect(() => {
    viewer.current?.update(state, playing);
  }, [state, playing, modelState, route]);
  useEffect(() => {
    if (!playing || modelState) return;
    let frame = 0;
    let last = performance.now();
    const advance = (now: number) => {
      const elapsed = Math.min(120, now - last);
      if (elapsed >= 1000 / 45) {
        last = now;
        set((p) => {
          const timer =
            p.timer && !p.gap ? sweepTimer(p.timer, elapsed * p.rate) : p.timer;
          const run =
            p.run && !p.gap ? warmPump(p.run, elapsed * p.rate) : p.run;
          const speed = run
            ? run.rpm / 1800
            : timer
              ? timer.rpm / 1800
              : p.meter?.governor
                ? balance(p.meter.governor).omega * 2
                : 1;
          const next =
            p.turn +
            (elapsed * p.rate * speed) /
              (p.meter || timer || run ? 30000 : 18000);
          // Sweep intake pressure once, independently of shaft phase.
          // Any manual input takes over the pressure control.
          let meter = p.meter;
          if (
            meter?.governor &&
            meter.sweep !== undefined &&
            boostView(meter.view) &&
            !p.gap
          ) {
            const progress = Math.min(
              1,
              meter.sweep + (elapsed * p.rate) / 4400,
            );
            meter = {
              ...meter,
              sweep: progress === 1 ? undefined : progress,
              governor: {
                ...meter.governor,
                boost: (1 - Math.cos(Math.PI * progress)) / 2,
              },
            };
          }
          return {
            ...p,
            run,
            timer,
            meter,
            turn: next % 1,
            revolutions: (p.revolutions ?? 0) + Math.floor(next),
          };
        });
      }
      frame = requestAnimationFrame(advance);
    };
    const hide = () => {
      if (document.hidden) play(false);
    };
    document.addEventListener("visibilitychange", hide);
    frame = requestAnimationFrame(advance);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [modelState, playing]);
  return (
    <section
      className={s.study}
      aria-label={
        run
          ? "Running injection pump"
          : timer
            ? "Automatic timing advance"
            : meter
              ? "Fuel delivery study"
              : "Camplate and plunger drive"
      }
      data-running={run?.view}
      data-timer={timer?.view ?? run?.view}
      data-metering={run?.view ?? timer?.view ?? meter?.view}
      data-phase={
        frame?.delivery.stage ?? (meter && deliveryAt(turn, meter).stage)
      }
      data-fault={meter?.fault}
      data-boost={boosting || undefined}
      data-governor={joined || timing || regulating || undefined}
      data-gloves={garage?.gloves || undefined}
      data-mode={context}
      data-spread={gap > 0}
    >
      <div className={s.heading}>
        <button onClick={() => graph(state)} aria-label="Back to connections">
          <ArrowLeft />
        </button>
        <div>
          <small>
            1HD-T ·{" "}
            {run?.fit === "example"
              ? "ACSD example"
              : joined || timing || regulating
                ? "Training model"
                : "Injection pump"}
          </small>
          <h2>
            {run ? (
              "Running pump"
            ) : timer ? (
              "Auto advance"
            ) : meter ? (
              regulating ? (
                boosting ? (
                  "Boost control"
                ) : (
                  "Governor"
                )
              ) : (
                "Fuel delivery"
              )
            ) : (
              <>
                Camplate <span>→</span> Plunger
              </>
            )}
          </h2>
        </div>
        {garage && <GarageBar compact explorer />}
        <button aria-label="Close component map" onClick={close}>
          <X />
        </button>
      </div>
      <div className={s.layout}>
        <div className={s.model}>
          <div
            className={s.context}
            role="group"
            aria-label="Visible components"
          >
            {run
              ? runViews
                  .filter(([view]) => view !== "cold" || run.fit !== "absent")
                  .map(([view, label, focus]) => (
                    <button
                      key={view}
                      aria-pressed={run.view === view}
                      onClick={() => pickRun(focus, view)}
                    >
                      {label}
                    </button>
                  ))
              : timer
                ? timerViews.map(([view, name, focus]) => (
                    <button
                      key={view}
                      aria-pressed={view === timer.view}
                      onClick={() => pickTimer(focus, view)}
                    >
                      {name}
                    </button>
                  ))
                : meter
                  ? (boosting
                      ? boostViews
                      : regulating
                        ? governorViews
                        : views
                    ).map(([view, name]) => (
                      <button
                        key={view}
                        aria-pressed={view === meter.view}
                        onClick={() => {
                          patch({
                            view,
                            ...(view === "weights"
                              ? { focus: "weights" }
                              : view === "outlets"
                                ? { focus: "valve" }
                                : view === "port"
                                  ? { focus: "ring" }
                                  : meter.focus === "valve"
                                    ? { focus: "head" }
                                    : {}),
                          });
                          set((p) => ({ ...p, gap: 0 }));
                        }}
                      >
                        {name}
                      </button>
                    ))
                  : contexts.map(([key, name]) => (
                      <button
                        key={key}
                        aria-pressed={context === key}
                        onClick={() => show(key)}
                      >
                        {name}
                      </button>
                    ))}
          </div>
          <div className={s.stage}>
            <div
              className={s.field}
              ref={field}
              aria-label={
                run
                  ? "3D running pump"
                  : timer
                    ? "3D timing advance"
                    : meter
                      ? "3D fuel metering"
                      : "3D pump drive"
              }
            />
            {modelState ? (
              <p role="status">{modelState}</p>
            ) : run ? (
              <RunningTags run={run} pick={pickRun} />
            ) : timer ? (
              <TimerTags timer={timer} pick={(k) => pickTimer(k)} />
            ) : meter ? (
              <MeterTags meter={meter} patch={patch} />
            ) : (
              <>
                <svg width="100%" height="100%" aria-hidden>
                  <g data-anchor="cam">
                    <line x1="19%" y1="14%" />
                    <circle r="4" />
                  </g>
                  <g data-anchor="plunger">
                    <line x1="80%" y1="86%" />
                    <circle r="4" />
                  </g>
                </svg>
                <button
                  className={s.cam}
                  aria-pressed={selected === "pump.cam"}
                  onClick={() => select("pump.cam")}
                >
                  Camplate
                </button>
                <button
                  className={s.plunger}
                  aria-pressed={selected === "pump.plunger"}
                  onClick={() => select("pump.plunger")}
                >
                  Plunger
                </button>
              </>
            )}
          </div>
          <div className={s.view}>
            <button
              aria-label="Zoom out"
              onClick={() => viewer.current?.zoom(0.8)}
            >
              <Minus />
            </button>
            <button
              aria-label="Zoom in"
              onClick={() => viewer.current?.zoom(1.25)}
            >
              <Plus />
            </button>
            <button aria-label="Reset view" onClick={() => changeView(false)}>
              <RotateCcw />
            </button>
            <button aria-pressed={side} onClick={() => changeView(!side)}>
              <Focus />
              Side
            </button>
            <button aria-pressed={gap > 0} onClick={split}>
              <Layers />
              {gap ? "Assemble" : "Separate"}
            </button>
          </div>
        </div>
        <div className={s.controls} ref={tray}>
          <div className={s.playback}>
            {run && frame ? (
              <>
                <BenchControl
                  origin={target}
                  active={frame.bench}
                  apply={(b) => {
                    const restore =
                      frame.bench?.channel === "delivery" &&
                      b.channel !== "delivery"
                        ? runStart("pump", run.fit, false)
                        : undefined;
                    adjustRun({
                      ...(restore
                        ? { throttle: restore.throttle, boost: restore.boost }
                        : {}),
                      ...benchSetup(b),
                    });
                    play(!reduced);
                  }}
                  clear={() => adjustRun({ bench: undefined })}
                  open={() => graph(state, "evidence:calibration")}
                />
                <RunningWindow
                  run={run}
                  frame={frame}
                  turn={turn}
                  gap={gap}
                  seek={seek}
                  adjust={adjustRun}
                  heat={heat}
                />
              </>
            ) : timer ? (
              <TimerWindow
                timer={timer}
                turn={turn}
                gap={gap}
                adjust={adjustTimer}
                seek={seek}
              />
            ) : meter && regulating ? (
              <GovernorWindow
                meter={meter}
                {...panel}
                adjust={(input, preset) => adjust(input, preset)}
              />
            ) : meter ? (
              <DeliveryWindow meter={meter} {...panel} />
            ) : (
              <>
                <div className={s.meters}>
                  <span>
                    Lift {number} / {lobes}
                  </span>
                  <strong>
                    {phase === "Rising"
                      ? "Plunger advances"
                      : phase === "Returning"
                        ? "Springs return plunger"
                        : phase}
                  </strong>
                  <output>{Math.round(turn * 360)}°</output>
                </div>
                <div className={s.trace}>
                  <svg
                    viewBox="0 0 360 50"
                    preserveAspectRatio="none"
                    aria-hidden
                  >
                    <path d={trace} />
                    <path
                      d={trace}
                      style={{
                        clipPath: "inset(0 " + (1 - turn) * 100 + "% 0 0)",
                      }}
                    />
                    <line x1={turn * 360} y1="0" x2={turn * 360} y2="50" />
                  </svg>
                  <b
                    style={{
                      left: turn * 100 + "%",
                      top: (43 - 36 * height) * 2 + "%",
                    }}
                  />
                  <input
                    type="range"
                    min="0"
                    max="360"
                    step="0.25"
                    aria-label="Pump rotation"
                    aria-valuetext={
                      Math.round(turn * 360) + " degrees · " + phase
                    }
                    value={turn * 360}
                    onChange={(e) => seek(+e.target.value / 360)}
                  />
                </div>
                <div className={s.caption}>
                  Relative lift <span>One pump revolution</span>
                </div>
              </>
            )}
            <div className={s.buttons}>
              <button
                aria-label="Step back"
                disabled={turn === 0}
                onClick={() => nudge(-1)}
              >
                <StepBack />
              </button>
              <button
                className={s.run}
                disabled={!!modelState}
                onClick={togglePlayback}
              >
                {playing ? (
                  <>
                    <Pause />
                    Pause
                  </>
                ) : (
                  <>
                    <Play />
                    Play
                  </>
                )}
              </button>
              <button
                aria-label="Step forward"
                disabled={turn >= 1}
                onClick={() => nudge(1)}
              >
                <StepForward />
              </button>
              <button
                aria-label="Change speed"
                onClick={() =>
                  set((p) => ({
                    ...p,
                    rate: p.rate === 1 ? 0.5 : p.rate === 0.5 ? 0.25 : 1,
                  }))
                }
              >
                {rate}×
              </button>
            </div>
          </div>
          {run && frame ? (
            <RunningInfo
              connect={
                connect
                  ? () =>
                      connect(
                        connectPump(run, turn, state.revolutions ?? 0, playing),
                      )
                  : undefined
              }
              run={run}
              frame={frame}
              pick={pickRun}
              branch={timingBranch ?? ""}
              open={(key) => graph(state, key)}
              explode={explode}
            />
          ) : timer && timingBranch ? (
            <TimerInfo
              timer={timer}
              pick={(k) => pickTimer(k, partView(k))}
              branch={timingBranch}
              open={(key) => graph(state, key)}
              explode={explode}
              joined={runFit ? () => startRun(false) : undefined}
              cold={
                runFit && runFit !== "absent" ? () => startRun(true) : undefined
              }
              leave={() => switchTimer(false)}
            />
          ) : meter ? (
            <DeliveryInfo
              branch={branch}
              meter={meter}
              {...panel}
              open={(key) => graph(state, key)}
              explode={explode}
              drive={toggleStudy}
            />
          ) : (
            <div className={s.info}>
              <small>
                {gap ? "Separated for inspection" : "In working position"}
              </small>
              <h3>{label(selected)}</h3>
              <p>{explanations[selected]}</p>
              <button onClick={() => graph(state, target)}>
                <Network />
                View component map
                <ChevronRight />
              </button>
              <button onClick={() => explode(target)}>
                <Box />
                Open exploded pump
                <ChevronRight />
              </button>
              {timingBranch && (
                <button onClick={() => switchTimer(true)}>
                  See automatic advance
                  <ChevronRight />
                </button>
              )}
              <button onClick={toggleStudy}>
                See fuel delivery
                <ChevronRight />
              </button>
              <div className={s.source}>
                RM172E · FU-51, FU-56–57
                <br />
                Illustrative geometry and lift. No timing or calibration values.
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

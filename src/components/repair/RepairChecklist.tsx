"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Box,
  Camera,
  Check,
  ChevronDown,
  ClipboardList,
  LockKeyhole,
  RotateCcw,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import type {
  Citation,
  DiagnosticSession,
  Procedure,
  RepairProgress,
} from "@/types";
import { PartStudy } from "../explorer/PartStudy";
import { destination } from "../explorer/graph";
import { VehicleStage } from "../vehicle/VehicleStage";
import s from "./repair.module.css";

type Props = {
  choice?: string;
  choose: (step?: string) => void;
  procedure: Procedure;
  citations: Citation[];
  session?: DiagnosticSession;
  progress?: RepairProgress;
  missing: string[];
  specificationLocked: boolean;
  busy: boolean;
  error: string;
  notice: string;
  onToggle: (step: string, done: boolean) => Promise<boolean>;
};

export function RepairChecklist({
  choice,
  choose,
  procedure,
  citations,
  session,
  progress,
  missing,
  specificationLocked,
  busy,
  error,
  notice,
  onToggle,
}: Props) {
  const [map, show] = useState(false);
  const list = useRef<HTMLDetailsElement>(null);
  const focus = useRef<HTMLElement>(null);
  const { steps } = procedure;
  const done = new Set(session?.completedStepIds);
  const current =
    steps.find((t) => t.id === progress?.current) ??
    (progress ? steps[steps.length - 1] : steps[0]);
  const step = steps.find((t) => t.id === choice) ?? current;
  const index = steps.indexOf(step);
  const completed = done.has(step.id);
  const active = step.id === progress?.current;
  const locked = specificationLocked && !!step.specificationSubject;
  const canMark =
    !busy &&
    !!progress &&
    (completed || (active && !progress.blocked && !locked));
  const location = step.location;
  const references = citations.filter((c) => step.citationIds.includes(c.id));
  const notes = step.oemNotes.filter((n) => !n.startsWith("PLACEHOLDER"));
  function go(id?: string) {
    choose(id);
    show(false);
    if (list.current) list.current.open = false;
    requestAnimationFrame(() => {
      focus.current?.focus({ preventScroll: true });
      focus.current?.scrollIntoView({ block: "start" });
    });
  }
  return (
    <section className={s.steps} aria-label="Guided procedure">
      <div className={s.safety}>
        <strong>
          <TriangleAlert size={16} />
          Before you start
        </strong>
        <ul>
          {procedure.globalSafetyWarnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      </div>
      <details className={s.box}>
        <summary>
          <Wrench size={17} />
          Preparation and tools <ChevronDown size={17} />
        </summary>
        <p>{procedure.summary}</p>
        <ul>
          {procedure.requiredTools.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </details>
      <article
        id="current-step"
        ref={focus}
        tabIndex={-1}
        className={s.card}
        aria-label="Selected repair step"
      >
        <header>
          <span>
            {active ? "Current step" : completed ? "Completed step" : "Preview"}{" "}
            · {index + 1} of {steps.length}
          </span>
          {progress && <span>{progress.completed} saved</span>}
        </header>
        <div className={s.bars} aria-hidden>
          {steps.map((t) => (
            <span
              key={t.id}
              data-done={done.has(t.id)}
              data-here={t === step}
            />
          ))}
        </div>
        <h2>{step.instruction}</h2>
        {notice && (
          <p role="status" className="text-confirm">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className={s.stop}>
            {error}
          </p>
        )}
        {(progress?.blocked || locked) && (
          <div role="alert" className={s.stop}>
            <strong>
              <LockKeyhole size={17} />
              {locked ? "Specification locked" : "Progress locked"}
            </strong>
            {progress?.blocked?.replace(/^Specification locked\. /, "") ||
              "A verified specification is required."}
            {!!missing.length && session && (
              <Link
                href={
                  "/diagnose/" +
                  encodeURIComponent(session.id) +
                  "?tab=evidence"
                }
              >
                Review vehicle details <ArrowRight size={17} />
              </Link>
            )}
          </div>
        )}
        {step.safetyWarnings.map((w) => (
          <strong key={w} className="text-caution">
            <TriangleAlert size={17} />
            {w}
          </strong>
        ))}
        {step.stopConditions.length > 0 && (
          <div className={s.stop}>
            {step.stopConditions.map((w) => (
              <p key={w}>{w}</p>
            ))}
          </div>
        )}
        {step.requiredTools.length > 0 && (
          <p>
            <Wrench size={16} /> {step.requiredTools.join(" · ")}
          </p>
        )}
        {step.photoCheckpoint && (
          <p>
            <Camera size={16} /> {step.photoCheckpoint}
          </p>
        )}
        {location ? (
          <button className={s.show} onClick={() => show(true)}>
            <Box size={19} />
            View {destination(location.target).name} in 3D
          </button>
        ) : (
          <details>
            <summary>Locate work area</summary>
            <VehicleStage focus={procedure.visualFocus} />
          </details>
        )}
        {map && location && (
          <PartStudy
            key={step.id}
            session={session}
            title={"Repair · Step " + step.order}
            startExploded
            onExit={() => show(false)}
            points={[
              {
                ...location,
                id: step.id,
                status: "Reference location",
                tone: "next",
                title: step.instruction,
                detail: (
                  <>
                    {(progress?.blocked || locked) && (
                      <p className={s.stop}>
                        {progress?.blocked || "Specification locked"}
                      </p>
                    )}
                    {step.safetyWarnings
                      .concat(step.stopConditions)
                      .map((t) => (
                        <p key={t}>{t}</p>
                      ))}
                  </>
                ),
              },
            ]}
          />
        )}
        <details key={step.id} className={s.box}>
          <summary>
            <BookOpen size={17} />
            Sources and notes <ChevronDown size={17} />
          </summary>
          {notes.length > 0 && (
            <>
              <strong>Factory notes</strong>
              {notes.map((n) => (
                <p key={n}>{n}</p>
              ))}
            </>
          )}
          {references.map((c) => (
            <p key={c.id}>
              {c.label} · {c.locator}
              {c.isPlaceholder ? " (placeholder record)" : ""}
            </p>
          ))}
          {!notes.length && !references.length && (
            <p>No verified procedure excerpt is available for this step.</p>
          )}
          {!!step.communityTips.length && (
            <>
              <strong className="text-community">
                Community tip — not a Toyota instruction
              </strong>
              {step.communityTips.map((t) => (
                <p key={t}>{t}</p>
              ))}
            </>
          )}
        </details>
        <div className={s.move}>
          <button
            disabled={!index || busy}
            onClick={() => go(steps[index - 1].id)}
          >
            <ArrowLeft size={17} />
            Previous
          </button>
          <button
            disabled={index === steps.length - 1 || busy}
            onClick={() => go(steps[index + 1].id)}
          >
            Preview next
            <ArrowRight size={17} />
          </button>
        </div>
        {progress && (
          <div className={s.buttons}>
            {!active && progress.current && (
              <button
                className={s.primary}
                disabled={busy}
                onClick={() => go()}
              >
                Resume step {current.order}
                <ArrowRight size={17} />
              </button>
            )}
            {(active || completed) && (
              <button
                className={completed ? s.show : s.primary}
                disabled={!canMark}
                onClick={async () => {
                  if (await onToggle(step.id, !completed)) go();
                }}
              >
                {busy ? (
                  "Saving…"
                ) : completed ? (
                  <>
                    <RotateCcw size={17} />
                    Reopen step {step.order}
                  </>
                ) : (
                  <>
                    <Check size={19} />
                    Complete step {step.order}
                  </>
                )}
              </button>
            )}
            {!progress.current && (
              <a className={s.primary} href="#validation">
                Review final checks
                <ArrowRight size={16} />
              </a>
            )}
          </div>
        )}
      </article>
      <details ref={list} className={s.box}>
        <summary>
          <ClipboardList size={18} />
          All steps <ChevronDown size={17} />
        </summary>
        {steps.map((t) => (
          <button
            key={t.id}
            disabled={busy}
            aria-current={t === step ? "step" : undefined}
            onClick={() => go(t.id)}
          >
            <b>{done.has(t.id) ? <Check size={18} /> : t.order}</b>
            {t.instruction}
            {specificationLocked && t.specificationSubject && (
              <LockKeyhole size={16} />
            )}
          </button>
        ))}
      </details>
      <details
        id="validation"
        className={s.box}
        open={!!progress && !progress.current}
      >
        <summary>
          Final checks <ChevronDown size={17} />
        </summary>
        <ul>
          {procedure.validationSteps.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </details>
    </section>
  );
}

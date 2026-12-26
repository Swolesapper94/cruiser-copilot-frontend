"use client";
import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  CircleHelp,
  Flag,
  Focus,
  RotateCcw,
  TriangleAlert,
} from "lucide-react";
import type {
  DiagnosticSession,
  Guide,
  InspectionState,
  WorkshopAction,
} from "../../types";
import { destination } from "../explorer/graph";
import { PartIcon } from "../explorer/Connections";
import fuel from "../explorer/fuel.json";
import { checks } from "../explorer/fuelBook";
import { useAccount } from "../../lib/client/account";
import s from "./inspection.module.css";

const choices = {
  clear: ["Looks OK", Check],
  concern: ["Issue found", Flag],
  uncertain: ["Unsure", CircleHelp],
  reopened: ["Reopen", RotateCcw],
} as const;
type Save = (action: WorkshopAction) => Promise<boolean>;
type CaseProps = { session: DiagnosticSession; busy: boolean; save: Save };
function current(
  session: DiagnosticSession,
  flow: string,
  target: string,
  check: string,
) {
  return session.actions
    ?.slice()
    .reverse()
    .find(
      (a) =>
        a.target === target &&
        a.inspection?.flow === flow &&
        a.inspection.check === check,
    )?.inspection?.state;
}
export function Marks({
  answers,
  state,
  mark,
  busy,
}: {
  answers?: [string, string];
  state?: InspectionState;
  mark: (next: InspectionState) => void;
  busy: boolean;
}) {
  return (
    <div className={s.marks}>
      {(Object.keys(choices) as InspectionState[])
        .filter((k) => k !== "reopened" || (state && state !== "reopened"))
        .map((k) => {
          const [caption, Icon] = choices[k];
          const title =
            answers && k === "clear"
              ? answers[0]
              : answers && k === "concern"
                ? answers[1]
                : caption;
          return (
            <button
              key={k}
              type="button"
              data-state={k}
              aria-pressed={state === k}
              disabled={busy || state === k}
              onClick={() => mark(k)}
            >
              <Icon size={14} />
              {title}
            </button>
          );
        })}
    </div>
  );
}
export function observation(
  target: string,
  flow: string,
  check: string,
  state: InspectionState,
  title: string,
  note = "",
  caption = choices[state][0] as string,
): WorkshopAction {
  return {
    target,
    id: crypto.randomUUID(),
    kind: "Inspection",
    occurredAt: new Date().toISOString(),
    inspection: { flow, check, state },
    note: [title + " · " + caption, note.trim()].filter(Boolean).join(" — "),
  };
}
export function ComponentMark({
  session,
  save,
  busy,
  target,
}: CaseProps & { target: string }) {
  const [note, setNote] = useState("");
  const marked = current(session, "visual", target, "condition");
  const name = destination(target).name;
  return (
    <details key={target} className={s.flag}>
      <summary>
        Mark part
        {marked && marked !== "reopened" ? " · " + choices[marked][0] : ""}
      </summary>
      <p>{name} · Visual condition only</p>
      <input
        aria-label="Part observation"
        placeholder="Optional note for case history"
        disabled={busy}
        maxLength={500}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <Marks
        busy={busy}
        state={marked}
        mark={async (v) => {
          if (
            await save(
              observation(target, "visual", "condition", v, name, note),
            )
          )
            setNote("");
        }}
      />
    </details>
  );
}
export function InspectionPath({
  guide,
  session,
  busy,
  save,
  inspect,
  recheck,
}: CaseProps & {
  guide: Guide;
  inspect: (target: string) => void;
  recheck: (value: string) => void;
}) {
  const [chosen, choose] = useState<number>();
  const [notes, note] = useState<Record<string, string>>({});
  const account = useAccount();
  const statuses = guide.steps.map((t) =>
    current(session, guide.id, t.target, t.check),
  );
  const first = statuses.findIndex((mark) => !mark || mark === "reopened");
  const issue = statuses.indexOf("concern");
  const index =
    chosen ??
    (issue >= 0
      ? issue
      : first >= 0
        ? first
        : Math.max(0, statuses.indexOf("uncertain")));
  const step = guide.steps[index];
  const check = step && checks[step.check];
  const last = session.actions
    ?.slice()
    .reverse()
    .find(
      (a) =>
        a.target === step?.target &&
        a.inspection?.flow === guide.id &&
        a.inspection.check === step?.check,
    );
  const page = check?.sources[0];
  const concern = statuses.includes("concern"),
    uncertain = statuses.includes("uncertain");
  const count = statuses.filter((k) => k && k !== "reopened").length;
  const speed = session.answers.find(
    (a) => a.questionId === "cranking-speed",
  )?.value;
  if (!step || !check) return null;
  return (
    <section aria-label="Guided checks" className={s.path}>
      <div className={s.heading}>
        <div>
          <small>Inspection path</small>
          <h2>{guide.title}</h2>
        </div>
        <strong>
          {count} / {guide.steps.length} recorded
        </strong>
      </div>
      <div className={s.rail}>
        {guide.steps.map((t, i) => {
          const d = destination(t.target),
            state = statuses[i];
          return (
            <button
              key={t.check}
              aria-pressed={i === index}
              data-state={state}
              onClick={() => choose(i)}
            >
              <span>
                <PartIcon group={d.assembly} id={d.id} />
              </span>
              <span>
                {t.label}
                <small>
                  {state && state !== "reopened"
                    ? choices[state][0]
                    : "Unchecked"}
                </small>
              </span>
            </button>
          );
        })}
      </div>
      <div className={s.detail}>
        <div>
          <small>
            Check {index + 1} · {check.tool}
          </small>
          <h3>{check.name}</h3>
          <p>{step.prompt}</p>
          <p className={s.safe}>
            <TriangleAlert size={15} />{" "}
            {fuel.settings[check.setting as keyof typeof fuel.settings]}
          </p>
          <div className={s.tools}>
            <button onClick={() => inspect(step.target)}>
              <Focus size={15} /> Inspect {destination(step.target).name}{" "}
              <ArrowRight size={14} />
            </button>
            {page &&
              (account.phase === "signed" ? (
                <a
                  href={
                    "/api/garage/files/" +
                    (page.manual === "RM172E" ? "engine" : "chassis") +
                    "#page=" +
                    page.pdfPage
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  <BookOpen size={14} />
                  {page.manual} · {page.printedPage}
                </a>
              ) : (
                <span>
                  {page.manual} · {page.printedPage}
                </span>
              ))}
          </div>
        </div>
        <div>
          {last && <p className={s.recent}>Last entry · {last.note}</p>}
          <label>
            Observation
            <input
              disabled={busy}
              maxLength={500}
              placeholder="Optional note or reading with units"
              value={notes[step.check] ?? ""}
              onChange={(e) => note({ ...notes, [step.check]: e.target.value })}
            />
          </label>
          <Marks
            busy={busy}
            state={statuses[index]}
            mark={async (state) => {
              const saved = await save(
                observation(
                  step.target,
                  guide.id,
                  step.check,
                  state,
                  step.label + " · " + check.name,
                  notes[step.check],
                ),
              );
              if (!saved) return;
              note({ ...notes, [step.check]: "" });
              choose(state === "clear" ? undefined : index);
            }}
          />
          <p className={s.hint} aria-live="polite">
            {concern
              ? "Issue flagged. Pause and verify the cause before continuing."
              : uncertain
                ? "Review uncertain observations with a specialist."
                : first < 0
                  ? "All observations recorded. Review the evidence before deciding on repairs."
                  : "Saved marks track observations only. They cannot confirm a fault or unlock service limits."}
          </p>
          {speed && speed !== "normal" && (
            <details>
              <summary>
                {speed === "unknown"
                  ? "Confirm cranking speed"
                  : "Has cranking returned to normal?"}
              </summary>
              {speed === "unknown" && (
                <>
                  <button
                    className={s.recheck}
                    disabled={busy}
                    onClick={() => recheck("no-crank")}
                  >
                    It does not crank
                  </button>
                  <button
                    className={s.recheck}
                    disabled={busy}
                    onClick={() => recheck("slow")}
                  >
                    Slower than normal
                  </button>
                  <button
                    className={s.recheck}
                    disabled={busy}
                    onClick={() => recheck("very-slow")}
                  >
                    Very slow or clicking
                  </button>
                </>
              )}
              <button
                className={s.recheck}
                disabled={busy}
                onClick={() => recheck("normal")}
              >
                Confirm normal cranking and continue
              </button>
            </details>
          )}
        </div>
      </div>
    </section>
  );
}

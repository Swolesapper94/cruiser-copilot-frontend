"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Wrench } from "lucide-react";
import { SafetyGateBanner } from "../diagnosis/SafetyGateBanner";
import { OutcomeRecorder } from "./OutcomeRecorder";
import { GarageProvider } from "./GarageControls";
import { RepairChecklist } from "./RepairChecklist";
import {
  api,
  type ProcedurePayload,
  type SessionPayload,
} from "@/lib/client/api";
import s from "./repair.module.css";

export function RepairWorkspace({
  procedureId,
  sessionId,
  demo,
}: {
  procedureId: string;
  sessionId?: string;
  demo?: boolean;
}) {
  const [choice, choose] = useState<string | undefined>(
    demo ? "step-3-access" : undefined,
  );
  const [manual, load] = useState<ProcedurePayload>();
  const [payload, store] = useState<SessionPayload>();
  const [busy, pending] = useState(false);
  const [error, fail] = useState("");
  const [notice, report] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getProcedure(procedureId, sessionId),
      sessionId ? api.getSession(sessionId) : undefined,
    ])
      .then(([guide, data]) => {
        if (active) {
          load(guide);
          store(data);
        }
      })
      .catch(() => {
        if (active)
          fail(
            "Could not load this guide. Check your connection and case access.",
          );
      });
    return () => {
      active = false;
    };
  }, [procedureId, sessionId]);

  if (!manual)
    return (
      <p className="panel p-5" role={error ? "alert" : "status"}>
        {error || "Loading repair guide…"}
      </p>
    );
  const { procedure } = manual;
  const progress = payload?.update.repairs?.find((p) => p.id === procedure.id);
  const casePath = sessionId
    ? "/diagnose/" + encodeURIComponent(sessionId)
    : "";
  const gates = payload?.update.safetyGates ?? manual.safetyGates;
  const preview =
    manual.citations.some((c) => c.isPlaceholder) ||
    procedure.steps.some((step) =>
      step.oemNotes.some((n) => n.startsWith("PLACEHOLDER")),
    );
  async function save(action: () => Promise<SessionPayload>, message: string) {
    if (!sessionId || busy) return false;
    pending(true);
    fail("");
    report("");
    try {
      const result = await action();
      store(result);
      report(message);
      return true;
    } catch (err) {
      try {
        store(await api.getSession(sessionId));
      } catch {
        /* Keep last confirmed progress. */
      }
      fail(
        err instanceof Error && err.message === "procedure_step_blocked"
          ? "Step blocked. Review the current step and vehicle details."
          : "Save could not be confirmed. Check your connection and reload before retrying.",
      );
      return false;
    } finally {
      pending(false);
    }
  }

  return (
    <div className={s.guide}>
      <div className={s.crumb}>
        <Link href={casePath ? casePath + "?tab=results" : "/"}>
          <ArrowLeft size={16} />
          {casePath ? "Back to results" : "Explorer"}
        </Link>
        <span>
          <Wrench size={15} />
          {progress ? "Guided repair" : "Read-only guide"}
        </span>
      </div>
      <header>
        <h1>{procedure.title}</h1>
        <p className="text-sm text-shop-muted mt-1 capitalize">
          {procedure.difficulty} · {procedure.estimatedMinutes} min ·{" "}
          {procedure.steps.length} steps
        </p>
      </header>
      <div className={s.jump}>
        <a href="#current-step" onClick={() => choose(undefined)}>
          {progress && !progress.current
            ? "Review last step"
            : (progress?.completed ? "Resume" : "View") +
              " step " +
              (procedure.steps.find((t) => t.id === progress?.current)?.order ??
                1)}{" "}
          <ArrowRight size={16} />
        </a>
        {progress && <a href="#outcome">Outcome</a>}
      </div>
      {!sessionId && (
        <div className={s.banner}>
          Preview only. Open this procedure from a matching case to track
          progress.
          <Link href="/identify">
            Start a diagnosis <ArrowRight size={16} />
          </Link>
        </div>
      )}
      {payload && !progress && (
        <p role="alert" className={s.banner}>
          This procedure is unavailable for the recorded vehicle. Confirm the
          series and engine before using it.
        </p>
      )}
      {preview && !gates.some((g) => g.id === "gate-placeholder-sources") && (
        <div className={s.banner}>
          <BookOpen size={17} />
          Planning guide · Source records include placeholders. Verify the
          applicable factory procedure before physical work.
        </div>
      )}
      <SafetyGateBanner gates={gates} />
      {payload?.update.guide?.visual?.phase === "hold" && (
        <p className={s.stop} role="alert">
          {payload.update.guide.visual.message}
        </p>
      )}
      <GarageProvider>
        <RepairChecklist
          demo={demo}
          choice={choice}
          choose={choose}
          procedure={procedure}
          citations={manual.citations}
          session={payload?.session}
          progress={progress}
          missing={payload?.update.vehicleStatus.missingFields ?? []}
          specificationLocked={
            payload?.update.specificationLocked ?? manual.specificationLocked
          }
          busy={busy}
          notice={notice}
          error={error}
          onToggle={(id, done) =>
            save(
              () => api.setStep(sessionId!, id, done),
              done ? "Step saved" : "Step reopened",
            )
          }
        />
      </GarageProvider>
      {payload && sessionId && (
        <div id="outcome">
          <OutcomeRecorder
            outcome={payload.session.outcome}
            performedTestIds={payload.session.outcome?.performedTestIds ?? []}
            busy={busy}
            onSubmit={(value) =>
              void save(
                () => api.recordOutcome(sessionId, value),
                "Outcome saved",
              )
            }
          />
          {error && <p className="text-danger mt-3">{error}</p>}
        </div>
      )}
    </div>
  );
}

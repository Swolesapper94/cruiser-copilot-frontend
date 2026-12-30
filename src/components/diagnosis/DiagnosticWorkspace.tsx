"use client";

import { useCallback, useEffect, useState } from "react";
import { ResultMap } from "./ResultMap";
import { RepairLinks } from "../repair/RepairLinks";
import { CaseHistoryHint } from "../records/CaseContext";
import { WorkshopLog } from "../garage/WorkshopLog";
import {
  Sparkles,
  ClipboardCheck,
  Paperclip,
  History,
  ChartNoAxesColumn,
  ArrowRight,
} from "lucide-react";
import { CitationList } from "@/components/diagnosis/CitationList";
import { ConflictWarning } from "@/components/diagnosis/ConflictWarning";
import { HypothesisList } from "@/components/diagnosis/HypothesisList";
import { ProgressRail } from "@/components/diagnosis/ProgressRail";
import { QuestionCard } from "@/components/diagnosis/QuestionCard";
import { RecommendedTestCard } from "@/components/diagnosis/RecommendedTestCard";
import { SafetyGateBanner } from "@/components/diagnosis/SafetyGateBanner";
import { EvidenceUploader } from "@/components/evidence/EvidenceUploader";
import { MissingDetailsForm } from "@/components/vehicle/MissingDetailsForm";
import { destination } from "../explorer/graph";
import { ids } from "@/components/explorer/parts";
import { useSearchParams } from "next/navigation";
import { Explorer } from "@/components/explorer/Explorer";
import { VehicleStage } from "@/components/vehicle/VehicleStage";
import { api, type SessionPayload } from "@/lib/client/api";
import { downloadSessionReport } from "@/lib/client/session-report";
import { OutcomeRecorder } from "@/components/repair/OutcomeRecorder";
import { VisualDiagnosis } from "./VisualDiagnosis";
import { InspectionPath, ComponentMark } from "./InspectionPath";
import type { WorkshopAction, VisualFocus } from "@/types";

const views = [
  ["Checks", ClipboardCheck],
  ["Results", ChartNoAxesColumn],
  ["Evidence", Paperclip],
  ["History", History],
] as const;
type CaseView = (typeof views)[number][0];

export function DiagnosticWorkspace({ sessionId }: { sessionId: string }) {
  const params = useSearchParams();
  const assembly = params.get("assembly");
  const [payload, setPayload] = useState<SessionPayload | null>(null);
  const [selection, setSelection] = useState({ target: "", revision: 0 });
  const focusPart = selection.target ? destination(selection.target) : null;
  const [browse, setBrowse] = useState(false);
  const [view, setView] = useState<CaseView>(
    params.get("tab") === "history"
      ? "History"
      : params.get("tab") === "evidence"
        ? "Evidence"
        : params.get("tab") === "results"
          ? "Results"
          : "Checks",
  );
  // Opening a repair link straight into Results should not also load a
  // hidden second truck. Preserve notes and camera once Checks was visited.
  const [visitedChecks, markVisited] = useState(view === "Checks");
  const changeView = (next: CaseView) => {
    if (next === "Checks") markVisited(true);
    setView(next);
    // Preserve the case view when returning from a repair or refreshing.
    const loc = new URL(window.location.href);
    if (next === "Checks") loc.searchParams.delete("tab");
    else loc.searchParams.set("tab", next.toLowerCase());
    loc.hash = "";
    window.history.replaceState(null, "", loc);
    const bar = document.getElementById("case-start");
    if (bar && bar.getBoundingClientRect().top <= 0) {
      bar.scrollIntoView({ block: "start" });
    }
  };
  const history = view === "History";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getSession(sessionId)
      .then((result) => {
        if (!cancelled) setPayload(result);
      })
      .catch(() => {
        if (!cancelled)
          setError("Session not found. Start a new one from the home page.");
      });
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const run = useCallback(async (action: () => Promise<SessionPayload>) => {
    setBusy(true);
    setError(null);
    try {
      setPayload(await action());
      return true;
    } catch {
      setError(
        "Could not confirm the save. Check the history before retrying.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  if (error && !payload) {
    return (
      <p role="alert" className="panel p-5 text-sm text-danger">
        {error}
      </p>
    );
  }

  if (!payload) {
    return (
      <p className="panel p-5 text-sm text-shop-muted" aria-live="polite">
        Loading session…
      </p>
    );
  }

  const { session, update } = payload;
  const focus: VisualFocus = update.nextQuestion?.visualFocus ?? "engine-bay";

  const saveMark = (action: WorkshopAction) =>
    run(() => api.addAction(session.id, action));
  const decision = !!update.guide && !update.guide.steps.length;
  const visual = update.guide?.visual;
  const confirmStart =
    !!update.guide && !decision && update.nextQuestion?.id === "does-it-start";
  const interview = update.nextQuestion ? (
    <QuestionCard
      question={update.nextQuestion}
      answeredCount={session.answers.length}
      busy={busy}
      onAnswer={(value, freeText) =>
        void run(() =>
          api.answer(sessionId, update.nextQuestion!.id, value, freeText),
        )
      }
    />
  ) : (
    <section className="panel p-5">
      <h2 className="text-base font-semibold">
        No further interview questions
      </h2>
      <p className="mt-1 text-sm text-shop-muted">
        Open Results to review possible causes and any limits on testing. Use
        Evidence to add an observation or measurement.
      </p>
    </section>
  );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="label-caps text-practical">
            {session.vehicle.series} Series · {session.vehicle.engineCode}{" "}
            {session.vehicle.modelCode ?? session.vehicle.frameFamily}
          </p>
          <h1 className="mt-2 text-2xl [overflow-wrap:anywhere]">
            {session.complaint || "Diagnostic session"}
          </h1>
        </div>
        <button
          className="btn-secondary"
          onClick={() => downloadSessionReport(payload)}
        >
          Download handoff report
        </button>
      </div>
      <div id="case-start" className="!my-0" aria-hidden="true" />
      <nav id="case-views" className="case-views" aria-label="Case views">
        {views.map(([name, Icon]) => (
          <button
            key={name}
            aria-pressed={view === name}
            aria-label={name === "History" ? "Vehicle history" : name}
            onClick={() => changeView(name)}
          >
            <Icon size={17} aria-hidden />
            {name}
          </button>
        ))}
      </nav>
      <div hidden={!history}>
        {history && (
          <WorkshopLog
            openPart={(target) => {
              setSelection((s) => ({ target, revision: s.revision + 1 }));
              setBrowse(!!visual);
              changeView("Checks");
              requestAnimationFrame(() =>
                document
                  .querySelector('[aria-label="Live vehicle map"]')
                  ?.scrollIntoView({ block: "start" }),
              );
            }}
            key={session.id}
            session={session}
            onSave={setPayload}
          />
        )}
      </div>
      <div hidden={history} className="space-y-5">
        <SafetyGateBanner gates={update.safetyGates} />
        {visitedChecks && (
          <div hidden={view !== "Checks"} className="space-y-4">
            <CaseHistoryHint session={session} recentWork={update.nextQuestion?.id === "recent-work"}
              onOpen={() => changeView("History")} />
            <RepairLinks payload={payload} startedOnly />
            {update.recommendedTest && (
              <button
                className="btn-secondary"
                onClick={() => changeView("Results")}
              >
                Review recommended test <ArrowRight size={15} aria-hidden />
              </button>
            )}
            {visual && (
              <button
                className="btn-secondary"
                onClick={() => setBrowse(!browse)}
              >
                {browse ? "Return to visual diagnosis" : "Browse full truck"}
              </button>
            )}

            {visual && !browse && update.guide ? (
              <>
                <VisualDiagnosis
                  key={session.id}
                  session={session}
                  guide={update.guide}
                  route={visual}
                  repairs={update.repairs}
                  save={saveMark}
                  busy={busy}
                  error={error}
                  fit={(v) =>
                    run(() =>
                      api.patchVehicle(session.id, { acsdConfiguration: v }),
                    )
                  }
                />
                {interview}
              </>
            ) : (
              <>
                {confirmStart && interview}
                {update.guide &&
                  !visual &&
                  (decision ? (
                    interview
                  ) : (
                    <InspectionPath
                      key={update.guide.id}
                      guide={update.guide}
                      session={session}
                      busy={busy}
                      save={saveMark}
                      inspect={(target) => {
                        setSelection((v) => ({
                          target,
                          revision: v.revision + 1,
                        }));
                        requestAnimationFrame(() =>
                          document
                            .querySelector('[aria-label="Live vehicle map"]')
                            ?.scrollIntoView({ block: "start" }),
                        );
                      }}
                      recheck={(value) =>
                        void run(() =>
                          api.answer(
                            sessionId,
                            "cranking-speed",
                            value,
                            "Cranking speed confirmed on recheck",
                          ),
                        )
                      }
                    />
                  ))}

                {session.vehicle.series === "80" &&
                session.vehicle.engineCode === "1HD-T" ? (
                  <>
                    {(!decision || visual) && !confirmStart && interview}
                    <ProgressRail progress={update.progress} />
                    <Explorer
                      key={selection.revision}
                      session={session}
                      renderMark={(target) => (
                        <ComponentMark
                          key={target}
                          target={target}
                          session={session}
                          save={saveMark}
                          busy={busy}
                        />
                      )}
                      initial={
                        focusPart?.assembly ??
                        ids.find((id) => id === assembly) ??
                        null
                      }
                      openAssembly={!!focusPart}
                      initialComponent={focusPart?.id}
                    />
                  </>
                ) : (
                  <div className="grid gap-5 lg:grid-cols-2">
                    <div className="space-y-4">
                      {!confirmStart && (!decision || visual) && interview}
                      <ProgressRail progress={update.progress} />
                    </div>
                    <VehicleStage
                      focus={focus}
                      caption={session.complaint || undefined}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        )}
        <div hidden={view !== "Results"} className="space-y-5">
          {visual?.phase === "hold" && (
            <p role="alert" className="panel p-4 text-danger">
              {visual.message}
            </p>
          )}
          {view === "Results" && <ResultMap payload={payload} />}
          <div
            id="results"
            className="grid gap-6 lg:grid-cols-2 lg:items-start"
          >
            <div>
              {update.recommendedTest ? (
                <RecommendedTestCard
                  test={update.recommendedTest}
                  sessionId={sessionId}
                  blocked={update.specificationLocked}
                />
              ) : (
                <section className="panel p-5">
                  <p className="mt-2 text-sm text-shop-muted">
                    Not enough is known yet to recommend a test that would be
                    worth your time. Answer a few more questions first.
                  </p>
                </section>
              )}
            </div>
            <HypothesisList hypotheses={update.hypotheses} />
          </div>

          <div className="grid gap-6 lg:grid-cols-[.95fr_1.05fr] lg:items-start">
            <div className="space-y-6">
              <section className="panel p-5" aria-label="Summary">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h2 className="text-base font-semibold">Where this stands</h2>
                  <span className="label-caps">
                    {update.explanationSource === "model"
                      ? "AI-explained"
                      : "Scripted"}
                  </span>
                </div>
                <p className="mt-2 text-sm text-shop-muted">{update.summary}</p>
                {update.explanation ? (
                  <p className="mt-3 rounded-lg border border-shop-line bg-shop-deep p-3 text-sm text-shop-muted">
                    {update.explanation}
                  </p>
                ) : null}
                <button
                  type="button"
                  className="btn-secondary mt-4"
                  disabled={busy}
                  onClick={() => void run(() => api.analyze(sessionId))}
                >
                  <Sparkles className="h-4 w-4" aria-hidden />
                  Explain in plain language
                </button>
              </section>
            </div>
            <div className="space-y-6">
              <ConflictWarning
                conflicts={update.sourceConflicts}
                citations={update.citations}
              />
            </div>
          </div>

          <RepairLinks payload={payload} />
          <CitationList citations={update.citations} />
        </div>
        <div hidden={view !== "Evidence"}>
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            <div className="space-y-6">
              <EvidenceUploader
                evidence={session.evidence}
                busy={busy}
                onSubmit={(item) =>
                  void run(() => api.addEvidence(sessionId, item))
                }
              />
            </div>

            <div className="space-y-6">
              <MissingDetailsForm
                vehicle={session.vehicle}
                missingFields={update.vehicleStatus.missingFields}
                busy={busy}
                onSubmit={(patch) =>
                  void run(() => api.patchVehicle(sessionId, patch))
                }
              />
            </div>
          </div>
        </div>
      </div>

      <details className="panel p-5">
        <summary className="cursor-pointer text-sm font-semibold">
          Record the session outcome
        </summary>
        <div className="mt-4">
          <OutcomeRecorder
            outcome={session.outcome}
            performedTestIds={session.outcome?.performedTestIds ?? []}
            busy={busy}
            onSubmit={(outcome) =>
              void run(() => api.recordOutcome(sessionId, outcome))
            }
          />
        </div>
      </details>

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { reviewApi, ReviewApiError } from "@/lib/client/review-api";
import type {
  EvaluationReport,
  ReviewDocument,
  ReviewQueue,
} from "@/types/review";

const CHECKS = {
  provenance: "I checked the source, publisher, and authority label.",
  applicability: "I checked vehicle applicability and preserved unknowns.",
  quotations: "I compared the extracted claims with their cited passages.",
  flags: "I reviewed the flags and any duplicate content.",
};

export function EvidenceReview() {
  // Administrative credentials deliberately live only in this component.
  const [token, setToken] = useState("");
  const [queue, setQueue] = useState<ReviewQueue | null>(null);
  const [selected, setSelected] = useState<ReviewDocument | null>(null);
  const [filter, setFilter] = useState("pending");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [importText, setImportText] = useState("");
  const [evaluation, setEvaluation] = useState<EvaluationReport | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (failure) {
      if (failure instanceof ReviewApiError && failure.status === 401) {
        setQueue(null);
        setSelected(null);
        setToken("");
        setError(
          "The reviewer key was not accepted. Enter a valid key to continue.",
        );
      } else if (
        failure instanceof ReviewApiError &&
        failure.message === "evidence_revision_changed"
      ) {
        setSelected(null);
        setError(
          "This document changed while you were reviewing it. Refresh the queue and review the new revision.",
        );
      } else if (failure instanceof ReviewApiError && failure.status === 422) {
        setError(
          "The extraction did not pass validation. Check the source quotations, references, and extraction format.",
        );
      } else {
        setError(
          failure instanceof SyntaxError
            ? "The import is not valid JSON."
            : "The request could not be completed. Check the connection and review inputs.",
        );
      }
    } finally {
      setBusy(false);
    }
  }

  if (!queue)
    return (
      <section className="panel mx-auto max-w-xl p-6 sm:p-8">
        <p className="label-caps text-practical">Source operations</p>
        <h1 className="mt-2 text-2xl">Evidence review</h1>
        <p className="mt-3 text-sm leading-6 text-shop-muted">
          Inspect imported manuals and forum evidence before they enter
          diagnostic search.
        </p>
        <form
          className="mt-6 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void run(async () => setQueue(await reviewApi.queue(token)));
          }}
        >
          <label className="block text-sm">
            Reviewer access key
            <input
              className="field mt-2"
              type="password"
              autoComplete="off"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              required
            />
          </label>
          <p className="text-xs text-shop-muted">
            The key stays in this tab until you sign out or reload.
          </p>
          <button className="btn-primary" disabled={busy}>
            {busy ? "Connecting…" : "Open review queue"}
          </button>
        </form>
        {error && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {error}
          </p>
        )}
      </section>
    );

  const documents = queue.documents.filter(
    (entry) =>
      (filter === "all" || entry.state === filter) &&
      `${entry.documentTitle} ${entry.canonicalUrl}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-caps text-practical">Source operations</p>
          <h1 className="mt-2 text-3xl">Evidence review</h1>
          <p className="mt-2 text-sm text-shop-muted">
            Import → inspect → decide. Every revision starts in review.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            className="btn-secondary"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                setQueue(await reviewApi.queue(token));
                setSelected(null);
              })
            }
          >
            Refresh queue
          </button>
          <button
            className="btn-ghost"
            disabled={busy}
            onClick={() => {
              setToken("");
              setQueue(null);
              setSelected(null);
              setImportText("");
              setNotice("");
            }}
          >
            Sign out
          </button>
        </div>
      </div>
      {!queue.persistent && (
        <p className="rounded-xl border border-caution/40 bg-caution/5 p-4 text-sm text-caution">
          Preview storage: imports and decisions disappear when this backend
          restarts. Enable persistent evidence storage before reviewing a real
          corpus.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {["pending", "approved", "rejected", "withdrawn"].map((state) => (
          <button
            key={state}
            className={`panel p-4 text-left ${filter === state ? "border-practical" : ""}`}
            aria-pressed={filter === state}
            onClick={() => setFilter(state)}
          >
            <span className="label-caps">{state}</span>
            <span className="mt-1 block text-2xl">
              {queue.documents.filter((entry) => entry.state === state).length}
            </span>
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-confirm">
          {notice}
        </p>
      )}
      <details className="panel p-5">
        <summary className="cursor-pointer font-semibold">
          Diagnostic evaluation
        </summary>
        <p className="mt-3 text-sm text-shop-muted">
          Run the original six synthetic cases against the current rules. Real
          repair histories still need to be collected and labelled.
        </p>
        <button
          className="btn-secondary mt-3"
          disabled={busy}
          onClick={() =>
            void run(async () => setEvaluation(await reviewApi.evaluate(token)))
          }
        >
          Run baseline evaluation
        </button>
        {evaluation && (
          <div className="mt-4" role="status">
            <p className="font-semibold">
              {evaluation.passed}/{evaluation.total} synthetic cases passed ·{" "}
              {evaluation.realWorldCases} real cases
            </p>
            <p className="mt-2 text-xs text-shop-muted">
              {evaluation.limitation}
            </p>
            <ul className="mt-3 space-y-2 text-xs">
              {evaluation.results.map((result) => (
                <li
                  key={result.id}
                  className={result.passed ? "text-confirm" : "text-danger"}
                >
                  {result.passed ? "Pass" : "Fail"} · {result.description}
                  {result.failures.map((failure) => (
                    <p key={failure}>{failure}</p>
                  ))}
                </li>
              ))}
            </ul>
          </div>
        )}
      </details>
      <details className="panel p-5">
        <summary className="cursor-pointer font-semibold">
          Import an extraction
        </summary>
        <p className="mt-3 text-sm text-shop-muted">
          Use a validated extraction from material you can store. Imports stay
          pending until reviewed.
        </p>
        <label className="mt-4 block text-sm">
          Extraction JSON
          <textarea
            className="field mt-2 min-h-48 font-mono text-xs"
            value={importText}
            onChange={(event) => setImportText(event.target.value)}
            spellCheck={false}
          />
        </label>
        <button
          className="btn-primary mt-3"
          disabled={busy || !importText.trim()}
          onClick={() =>
            void run(async () => {
              const imported = await reviewApi.import(
                token,
                JSON.parse(importText),
              );
              setQueue(await reviewApi.queue(token));
              if (imported.document_id)
                setSelected(
                  await reviewApi.document(token, imported.document_id),
                );
              setImportText("");
              setNotice(
                imported.duplicate
                  ? "This exact revision is already in the catalog; its review state was preserved."
                  : "Imported into the review queue.",
              );
            })
          }
        >
          Validate and import
        </button>
      </details>
      <div className="grid items-start gap-6 lg:grid-cols-[.7fr_1.3fr]">
        <section className="panel p-5" aria-label="Review queue">
          <div className="flex flex-wrap gap-3">
            <input
              className="field min-w-0 flex-1"
              placeholder="Find a source…"
              aria-label="Search sources"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <select
              className="field w-auto"
              aria-label="Review state"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              {["all", "pending", "approved", "rejected", "withdrawn"].map(
                (value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ),
              )}
            </select>
          </div>
          <ul className="mt-4 space-y-3">
            {documents.map((document) => (
              <li key={document.documentId}>
                <button
                  disabled={busy}
                  className={`panel-raised w-full p-4 text-left ${selected?.documentId === document.documentId ? "border-practical" : ""}`}
                  onClick={() =>
                    void run(async () =>
                      setSelected(
                        await reviewApi.document(token, document.documentId),
                      ),
                    )
                  }
                >
                  <span className="label-caps">
                    {document.authorityTier <= 3 ? "OEM" : "Community"} ·{" "}
                    {document.state}
                  </span>
                  <span className="mt-2 block text-sm font-semibold">
                    {document.documentTitle}
                  </span>
                  <span className="mt-2 block break-all text-xs text-shop-muted">
                    {document.canonicalUrl}
                  </span>
                  <span className="mt-2 block text-xs text-shop-muted">
                    {document.claims} claims · {document.chunks} search passages
                    {document.duplicateDocumentIds.length > 0
                      ? " · Possible duplicate"
                      : ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {!documents.length && (
            <p className="py-10 text-sm leading-6 text-shop-muted">
              No {filter === "all" ? "" : filter} documents. Import an
              extraction to begin.
            </p>
          )}
        </section>
        {selected ? (
          <DocumentReview
            key={`${selected.documentId}:${selected.revision}`}
            document={selected}
            busy={busy}
            onDecide={(decision) =>
              void run(async () => {
                const result = await reviewApi.decide(
                  token,
                  selected.documentId,
                  decision,
                );
                setSelected(result);
                setQueue(await reviewApi.queue(token));
                setNotice(`Decision recorded: ${result.state}.`);
              })
            }
          />
        ) : (
          <section className="panel p-8 text-sm leading-6 text-shop-muted">
            Select a document to inspect its claims, source passages, vehicle
            scope, and review history.
          </section>
        )}
      </div>
    </div>
  );
}

function DocumentReview({
  document,
  busy,
  onDecide,
}: {
  document: ReviewDocument;
  busy: boolean;
  onDecide: (decision: unknown) => void;
}) {
  const [decision, setDecision] = useState("approved");
  const [reviewer, setReviewer] = useState("");
  const [note, setNote] = useState("");
  const [basis, setBasis] = useState("licensed");
  const [reference, setReference] = useState("");
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const approval = decision === "approved";
  const ready =
    reviewer.trim().length >= 2 &&
    note.trim().length >= 10 &&
    (!approval ||
      (reference.trim().length >= 10 &&
        Object.keys(CHECKS).every((key) => checks[key]) &&
        document.state !== "withdrawn"));
  function submit(event: FormEvent) {
    event.preventDefault();
    onDecide({
      revision: document.revision,
      decision,
      reviewer,
      note,
      ...(approval ? { rights: { basis, reference }, checks } : {}),
    });
  }
  const sourceUrl = /^https?:\/\//i.test(document.canonicalUrl)
    ? document.canonicalUrl
    : undefined;

  return (
    <section
      className="panel min-w-0 space-y-6 p-5 sm:p-6"
      aria-label="Document review"
    >
      <div>
        <p className="label-caps">
          {document.authorityTier <= 3 ? "Official (OEM)" : "Community"} ·{" "}
          {document.state}
        </p>
        <h2 className="mt-2 text-xl">{document.documentTitle}</h2>
        <p className="mt-2 text-sm text-shop-muted">
          {document.extraction.source.name}
        </p>
        {sourceUrl && (
          <a
            className="mt-2 block break-all text-xs text-technical underline"
            href={sourceUrl}
            target="_blank"
            rel="noreferrer"
          >
            Open original source
          </a>
        )}
        <p className="mt-2 text-xs text-shop-muted">
          Retrieved{" "}
          {new Date(
            document.extraction.snapshot.retrieved_at,
          ).toLocaleDateString()}{" "}
          · revision {document.revision.slice(0, 12)}
        </p>
      </div>
      {document.duplicateDocumentIds.length > 0 && (
        <p className="rounded-lg border border-caution/40 p-3 text-sm text-caution">
          The same passage text appears in another catalog document. Check
          whether it is a mirror or quotation before treating it as independent
          evidence.
        </p>
      )}
      <div>
        <h3 className="text-sm">Vehicle applicability</h3>
        {document.normalized.applicability.length === 0 ? (
          <p className="mt-2 text-sm text-caution">
            No vehicle scope recorded.
          </p>
        ) : (
          document.normalized.applicability.map((scope) => (
            <p
              key={scope.id}
              className="mt-2 panel-raised p-3 text-xs leading-6"
            >
              {[
                ...scope.series.map((series) => `${series} Series`),
                ...scope.engineCodes,
                ...scope.modelCodes,
                ...scope.markets,
                scope.yearStart
                  ? `${scope.yearStart}–${scope.yearEnd ?? "?"}`
                  : "Year unresolved",
                ...scope.pumpModels,
                ...scope.acsdStates.map((state) => `ACSD ${state}`),
              ].join(" · ")}
              <span className="block text-shop-muted">
                Completeness: {scope.completeness}
              </span>
            </p>
          ))
        )}
      </div>
      <div>
        <h3 className="text-sm">Review flags ({document.flags.length})</h3>
        <ul className="mt-2 space-y-2">
          {document.flags.map((flag, index) => (
            <li
              key={index}
              className="rounded-lg border border-caution/30 p-3 text-xs leading-5"
            >
              <span className="font-semibold">
                Level {flag.severity} · {flag.kind.replaceAll("_", " ")}
              </span>
              <p className="mt-1 text-shop-muted">{flag.message}</p>
            </li>
          ))}
        </ul>
        {!document.flags.length && (
          <p className="mt-2 text-xs text-shop-muted">
            No automatic flags. Source review is still required.
          </p>
        )}
      </div>
      <div>
        <h3 className="text-sm">Claims and supporting passages</h3>
        <div className="mt-3 space-y-3">
          {document.normalized.claims.map((claim) => (
            <details key={claim.id} className="panel-raised p-4">
              <summary className="cursor-pointer text-sm font-medium">
                {claim.subject}: {claim.objectText}
              </summary>
              <p className="mt-2 text-xs text-shop-muted">
                Basis: {claim.claimBasis.replaceAll("_", " ")}
              </p>
              <blockquote className="my-3 border-l-2 border-practical pl-3 text-sm">
                {claim.sourceQuote}
              </blockquote>
              {claim.sourceBlockIds.map((id) => {
                const block = document.normalized.blocks.find(
                  (entry) => entry.id === id,
                );
                return block ? (
                  <p
                    key={id}
                    className="mt-2 whitespace-pre-wrap rounded-lg bg-shop-deep p-3 text-xs leading-6"
                  >
                    {block.ocrDerived && (
                      <span className="block text-caution">
                        OCR text — check against the original
                      </span>
                    )}
                    {block.text}
                  </p>
                ) : null;
              })}
            </details>
          ))}
        </div>
      </div>
      {document.normalized.procedureFragments.length > 0 && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold">
            Extracted procedures
          </summary>
          {document.normalized.procedureFragments.map((procedure) => (
            <div key={procedure.id} className="mt-3">
              <h4 className="text-sm">{procedure.title}</h4>
              <ol className="mt-2 list-decimal space-y-2 pl-5 text-xs text-shop-muted">
                {procedure.steps.map((step) => (
                  <li key={step.stepOrder}>{step.instruction}</li>
                ))}
              </ol>
            </div>
          ))}
        </details>
      )}
      <details>
        <summary className="cursor-pointer text-sm font-semibold">
          All source passages ({document.normalized.blocks.length})
        </summary>
        {document.normalized.blocks.map((block) => (
          <p
            key={block.id}
            className="mt-3 whitespace-pre-wrap panel-raised p-3 text-xs leading-6"
          >
            {block.text}
          </p>
        ))}
      </details>
      <form
        onSubmit={submit}
        className="space-y-4 border-t border-shop-line pt-5"
      >
        <h3>Record your review</h3>
        <label className="block text-sm">
          Decision
          <select
            className="field mt-2"
            value={decision}
            onChange={(event) => setDecision(event.target.value)}
          >
            <option value="approved" disabled={document.state === "withdrawn"}>
              Approve for search
            </option>
            <option value="rejected">Reject</option>
            <option value="withdrawn">Withdraw from search</option>
          </select>
        </label>
        <label className="block text-sm">
          Reviewer name
          <input
            className="field mt-2"
            value={reviewer}
            onChange={(event) => setReviewer(event.target.value)}
            required
            minLength={2}
            maxLength={120}
          />
        </label>
        {approval && (
          <>
            <label className="block text-sm">
              Basis for reuse
              <select
                className="field mt-2"
                value={basis}
                onChange={(event) => setBasis(event.target.value)}
              >
                <option value="licensed">Licence covers this use</option>
                <option value="written_permission">Written permission</option>
                <option value="owned">We own the material</option>
                <option value="public_domain">Public domain</option>
              </select>
            </label>
            <label className="block text-sm">
              Rights reference
              <input
                className="field mt-2"
                placeholder="Agreement, permission record, or rights evidence"
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                required
                minLength={10}
                maxLength={2000}
              />
            </label>
            <fieldset className="space-y-3">
              <legend className="mb-3 text-sm">Review checks</legend>
              {Object.entries(CHECKS).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-start gap-3 text-xs leading-5"
                >
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 shrink-0 accent-practical"
                    checked={Boolean(checks[key])}
                    onChange={(event) =>
                      setChecks({ ...checks, [key]: event.target.checked })
                    }
                  />
                  {label}
                </label>
              ))}
            </fieldset>
          </>
        )}
        <label className="block text-sm">
          Review note
          <textarea
            className="field mt-2"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            minLength={10}
            maxLength={4000}
            required
            placeholder="Explain the decision and how flags were resolved or retained as context."
          />
        </label>
        <p className="text-xs leading-5 text-shop-muted">
          Approval makes this revision eligible for search. Source authority and
          vehicle matching still apply.
        </p>
        <button className="btn-primary" disabled={busy || !ready}>
          {busy ? "Saving…" : "Save decision"}
        </button>
      </form>
      <details>
        <summary className="cursor-pointer text-sm font-semibold">
          Review history ({document.history.length})
        </summary>
        <ul className="mt-3 space-y-3">
          {document.history.map((event) => (
            <li className="panel-raised p-3 text-xs leading-5" key={event.id}>
              <p>
                {event.reviewer} · {event.decision} ·{" "}
                {new Date(event.at).toLocaleString()}
              </p>
              <p className="mt-1 text-shop-muted">{event.note}</p>
              {event.rights && (
                <p className="mt-1">
                  Rights: {event.rights.basis.replaceAll("_", " ")} ·{" "}
                  {event.rights.reference}
                </p>
              )}
              <p className="mt-1 text-shop-muted">
                Revision {event.revision.slice(0, 12)}
              </p>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}

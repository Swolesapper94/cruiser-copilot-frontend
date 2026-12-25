import { timeline } from "./timeline";
import type { SessionPayload } from "./api";

export function sessionReport({ session, update }: SessionPayload): string {
  return [
    "CRUISER COPILOT — DIAGNOSTIC HANDOFF",
    `Session: ${session.id}`,
    `Updated: ${session.updatedAt}`,
    "",
    "VEHICLE",
    ...Object.entries(session.vehicle)
      .filter(([key]) => key !== "id")
      .map(
        ([key, value]) =>
          `${key}: ${Array.isArray(value) ? value.join(", ") : value}`,
      ),
    "",
    "COMPLAINT",
    session.complaint,
    "",
    "CURRENT ASSESSMENT",
    update.summary,
    `Specification: ${update.specificationLocked ? "LOCKED" : "applicability resolved"}`,
    "",
    "INTERVIEW",
    ...session.answers.map(
      (answer) =>
        `${answer.questionId}: ${answer.value}${answer.freeText ? " — " + answer.freeText : ""}`,
    ),
    "",
    "OBSERVATIONS AND MEASUREMENTS",
    ...session.evidence.map((item) =>
      [
        `${item.createdAt} · ${item.type} · ${item.provenance}`,
        item.userDescription ?? "",
        item.measurement
          ? `${item.measurement.key}: ${item.measurement.value} ${item.measurement.unit}`
          : "",
        item.observationLimit ?? "",
      ]
        .filter(Boolean)
        .join("\n"),
    ),
    "",
    "RANKED POSSIBILITIES — NOT PROBABILITIES",
    ...update.hypotheses.map(
      (item, index) =>
        `${index + 1}. ${item.name} (${item.status})\n   Still missing: ${item.missingEvidence.join("; ")}`,
    ),
    "",
    "RECOMMENDED NEXT TEST",
    update.recommendedTest
      ? `${update.recommendedTest.name}\n${update.recommendedTest.reason}`
      : "No test currently recommended.",
    "",
    "GATES AND UNRESOLVED DETAILS",
    ...update.safetyGates.map((gate) => `${gate.title}: ${gate.detail}`),
    "",
    "SOURCE REFERENCES",
    ...update.citations.map(
      (citation) =>
        `${citation.authorityLevel <= 3 ? "OEM" : "Community"} · ${citation.label} · ${citation.locator}${citation.isPlaceholder ? " · PLACEHOLDER" : ""}${citation.url ? "\n" + citation.url : ""}`,
    ),
    "",
    "CASE HISTORY",
    ...timeline(session).map((row) => [row.at, row.kind, row.text].join(" · ")),
    "",
    "RECORDED OUTCOME",
    session.outcome
      ? `${session.outcome.resolved} · ${session.outcome.recordedAt}\nPerformed tests: ${session.outcome.performedTestIds.join(", ")}\n${session.outcome.notes ?? ""}`
      : "No outcome recorded.",
    "",
    "This report records a diagnostic session. It does not establish a confirmed root cause.",
  ].join("\n");
}

export function downloadSessionReport(payload: SessionPayload): void {
  const url = URL.createObjectURL(
    new Blob([sessionReport(payload)], { type: "text/plain;charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `cruiser-copilot-${payload.session.id}.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

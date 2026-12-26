"use client";
import { useMemo, useState } from "react";
import type { SessionPayload } from "@/lib/client/api";
import { PartStudy, type StudyPoint } from "../explorer/PartStudy";
import { destination, systems } from "../explorer/graph";
import { linkedEquipment } from "../explorer/fuelBook";
import type { Hypothesis } from "@/types";

function possible(h: Hypothesis): StudyPoint[] {
  if (!h.location) return [];
  const supports = h.rationale.some((r) => r.direction === "supports");
  const against = h.rationale.some((r) => r.direction === "contradicts");
  return [
    {
      ...h.location,
      id: "possible-" + h.id,
      title: h.name,
      tone:
        supports && against
          ? "uncertain"
          : supports
            ? "next"
            : against
              ? "uncertain"
              : "waiting",
      status:
        supports && against
          ? "Mixed evidence"
          : supports
            ? "Supported"
            : against
              ? "Evidence against"
              : "Unresolved",
      detail: (
        <>
          {h.rationale.length === 0 && (
            <p>No evidence recorded for this possibility yet.</p>
          )}
          <ul>
            {h.rationale.map((r, i) => (
              <li key={i}>
                <b>
                  {r.direction === "supports"
                    ? "Supports"
                    : r.direction === "contradicts"
                      ? "Weighs against"
                      : "Context"}
                </b>{" "}
                · {r.note}
              </li>
            ))}
          </ul>
          {!!h.missingEvidence.length && (
            <details>
              <summary>What would help distinguish it?</summary>
              <ul>
                {h.missingEvidence.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            </details>
          )}
          <p className="text-xs">
            A location to investigate. The diagram cannot confirm a failed part.
          </p>
        </>
      ),
    },
  ];
}
const labels = {
  clear: "Looks OK",
  concern: "Flagged",
  uncertain: "Unsure",
  reopened: "Reopened",
} as const;
function observations({ session, update }: SessionPayload) {
  const result: StudyPoint[] = [];
  const { guide } = update;
  const recent = session.actions?.slice().reverse() ?? [];
  for (const step of guide?.steps ?? []) {
    const visual = guide?.visual;
    if (visual && !visual.path.includes(step.check)) continue;
    const last = recent.find(
      (a) =>
        a.target === step.target &&
        a.inspection?.flow === guide?.id &&
        a.inspection?.check === step.check,
    );
    // A change in the delivery result invalidates the rest of the old path.
    const site = visual?.sites[step.check];
    const state = visual ? site?.state : last?.inspection?.state;
    const next = visual?.current === step.check;
    result.push({
      id: "site-" + step.check,
      target: step.target,
      check: step.check,
      title: step.label,
      tone:
        !state || state === "reopened" ? (next ? "next" : "waiting") : state,
      status: state ? labels[state] : next ? "Current check" : "To check",
      detail: (
        <>
          <p>{state && state !== "reopened" ? last?.note : step.prompt}</p>
          {site && (
            <small>
              {site.manual} · {site.printedPage}
            </small>
          )}
          <p className="text-xs mt-2">
            Inspection results stay separate from the interview ranking.
          </p>
        </>
      ),
    });
  }
  const used = new Set<string>();
  for (const a of recent) {
    const { target, inspection } = a;
    if (!target || inspection?.flow !== "visual" || used.has(target)) continue;
    used.add(target);
    if (
      inspection.state === "reopened" ||
      !Object.hasOwn(systems, target.split(".")[0])
    )
      continue;
    const acsd = session.vehicle.acsdConfiguration;
    if (
      !linkedEquipment(
        {
          engine: "0",
          acsd: acsd === "absent" ? "1" : acsd === "present" ? "0" : undefined,
        },
        target,
      )
    )
      continue;
    result.push({
      id: "condition-" + target,
      target,
      title: destination(target).name + " · Part observation",
      tone: inspection.state,
      status: labels[inspection.state],
      detail: <p>{a.note}</p>,
    });
  }
  return result;
}
export function ResultMap({ payload }: { payload: SessionPayload }) {
  const { session, update } = payload;
  const points = useMemo(() => update.hypotheses.flatMap(possible), [update]);
  const sites = useMemo(() => observations(payload), [payload]);
  const [show, set] = useState<"sites" | "possible">();
  if (
    session.vehicle.series !== "80" ||
    session.vehicle.engineCode !== "1HD-T" ||
    (!sites.length && !points.length)
  )
    return null;
  const checks =
    sites.length > 0 &&
    (!points.length ||
      (show
        ? show === "sites"
        : !!update.guide?.visual || sites.some((p) => p.tone !== "waiting")));
  const toggle =
    points.length > 0 && sites.length > 0 ? (
      <div className="flex gap-2 mb-2" role="group" aria-label="Evidence layer">
        <button
          className="flex-1"
          aria-pressed={checks}
          onClick={() => set("sites")}
        >
          Checks · {sites.length}
        </button>
        <button
          className="flex-1"
          aria-pressed={!checks}
          onClick={() => set("possible")}
        >
          Possibilities · {points.length}
        </button>
      </div>
    ) : null;
  return (
    <PartStudy
      points={checks ? sites : points}
      title="Visual results"
      session={session}
      actions={toggle}
    />
  );
}

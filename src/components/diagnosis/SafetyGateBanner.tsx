"use client";

import { AlertTriangle, Info, ShieldAlert } from "lucide-react";
import { FIELD_LABELS } from "../vehicle/MissingDetailsForm";
import type { SafetyGate } from "@/types";

const STYLES = {
  blocking: {
    wrapper: "border-danger/60 bg-danger/10",
    icon: ShieldAlert,
    tag: "Blocking",
    tagClass: "bg-danger/20 text-danger",
  },
  caution: {
    wrapper: "border-caution/60 bg-caution/10",
    icon: AlertTriangle,
    tag: "Caution",
    tagClass: "bg-caution/20 text-caution",
  },
  info: {
    wrapper: "border-shop-line bg-shop-raised",
    icon: Info,
    tag: "Note",
    tagClass: "bg-shop-line text-shop-muted",
  },
} as const;

// Keep the restriction visible. Only the administrative explanation
// and list of missing fields expand. Show every physical warning in full.
const restrictions: Record<string, string> = {
  "gate-specification-locked":
    "Timing values require verified vehicle details and a matching licensed source.",
  "gate-placeholder-sources":
    "These citations are examples. Never use them for repairs or specifications.",
};

export function SafetyGateBanner({ gates }: { gates: SafetyGate[] }) {
  if (gates.length === 0) return null;

  return (
    <div
      className="space-y-2"
      role="region"
      aria-label="Safety and completeness gates"
    >
      {gates.map((gate) => {
        const style = STYLES[gate.severity];
        const Icon = style.icon;
        const short = restrictions[gate.id];
        const details = (
          <>
            <p className="text-sm text-shop-muted">{gate.detail}</p>
            {gate.missingApplicabilityFields.length > 0 ? (
              <p className="mt-2 text-xs text-shop-muted">
                Missing vehicle details ·{" "}
                <span className="text-shop-text">
                  {gate.missingApplicabilityFields
                    .map((f) => FIELD_LABELS[f] ?? f)
                    .join(", ")}
                </span>
              </p>
            ) : null}
          </>
        );
        const heading = (
          <span className="inline-flex items-center gap-2">
            <Icon size={16} aria-hidden />
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${style.tagClass}`}
            >
              {style.tag}
            </span>
            <span className="text-sm font-semibold">{gate.title}</span>
          </span>
        );
        return (
          <div
            key={gate.id}
            role={gate.severity === "blocking" ? "alert" : undefined}
            className={`rounded-xl border px-3 py-2 ${style.wrapper}`}
          >
            {short ? (
              <details>
                <summary className="cursor-pointer text-sm">
                  {heading}
                  <span className="block text-shop-muted">{short}</span>
                </summary>
                <div className="mt-2 border-t border-shop-line pt-2">
                  {details}
                </div>
              </details>
            ) : (
              <>
                {heading}
                {details}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

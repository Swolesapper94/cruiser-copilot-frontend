import type { DiagnosticSession } from "@/types";

// Preserve the original capture time of older records without inventing step dates.
export function timeline(session: DiagnosticSession) {
  const rows = [
    { at: session.createdAt, kind: "Case opened", text: session.complaint },
    ...(session.actions ?? []).map((action) => ({
      at: action.occurredAt,
      target: action.target,
      kind: action.kind,
      text: [
        action.odometerKm != null
          ? action.odometerKm.toLocaleString() + " km"
          : "",
        action.note,
      ]
        .filter(Boolean)
        .join(" · "),
    })),
    ...session.evidence.map((item) => ({
      at: item.createdAt,
      kind: item.type,
      text: [
        item.type === "measurement" && item.measurement
          ? [
              item.measurement.key,
              item.measurement.value,
              item.measurement.unit,
            ].join(" ")
          : "",
        item.userDescription,
        item.fileName,
      ]
        .filter(Boolean)
        .join(" · "),
    })),
    ...[
      ...(session.previousOutcomes ?? []),
      ...(session.outcome ? [session.outcome] : []),
    ].map((o) => ({
      at: o.recordedAt,
      kind: "Outcome",
      text: [
        {
          yes: "Fixed",
          no: "No change",
          partially: "Improved",
          unknown: "Too early to tell",
        }[o.resolved],
        o.notes,
        ...o.performedTestIds,
      ]
        .filter(Boolean)
        .join(" · "),
    })),
  ];
  return rows.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

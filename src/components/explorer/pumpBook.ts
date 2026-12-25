import type { PumpDiagnostics, PumpFact } from "../../types/pump";

// Only read a local, matching reference. Ignore any attached graph or
// instructions. No file uploads, session writes, scoring or automatic fitment.
export function readPumpBook(raw: string, graph: PumpDiagnostics): PumpFact[] {
  const book = JSON.parse(raw);
  const invalid = () => {
    throw new Error("Choose a matching RM172E 1HD-T reference JSON file.");
  };
  if (
    book?.version !== graph.version ||
    book.status !== "reference-only" ||
    book.vehicleMatched !== false ||
    book.source?.publication !== "RM172E" ||
    book.source?.engine !== "1HD-T" ||
    !Array.isArray(book.facts) ||
    !book.facts.length ||
    book.facts.length > 2000
  )
    invalid();
  const seen = new Set<string>();
  for (const f of book.facts) {
    if (
      !f ||
      ![f.id, f.check, f.scope, f.quantity, f.condition, f.unit].every(
        (v) => typeof v === "string" && v.length <= 500,
      ) ||
      seen.has(f.id) ||
      !Object.hasOwn(graph.checks, f.check)
    )
      invalid();
    const test = graph.checks[f.check];
    if (
      !test.units.includes(f.unit) ||
      !Array.isArray(f.sources) ||
      !f.sources.length ||
      !f.sources.every((p: unknown) =>
        test.sources.some((s) => s.printedPage === p),
      )
    )
      invalid();
    if (
      ![
        "nominal",
        "range",
        "maximum",
        "minimum",
        "code",
        "options",
        "aboveQ",
        "plusQ",
        "tolerance",
      ].includes(f.kind) ||
      !Array.isArray(f.values) ||
      !f.values.length ||
      f.values.length > 100 ||
      !f.values.every((v: unknown) =>
        f.kind === "code" ? typeof v === "string" : Number.isFinite(v),
      ) ||
      (f.kind !== "options" &&
        f.values.length !==
          (["range", "plusQ", "tolerance"].includes(f.kind) ? 2 : 1)) ||
      (f.kind === "range" && f.values[1] < f.values[0]) ||
      ![f.pumpRpm, f.fuelC, f.boostKPa, f.spreadMax, f.strokes].every(
        (v) => v === undefined || Number.isFinite(v),
      ) ||
      (f.unit === "mL" && !(f.strokes > 0 && f.pumpRpm > 0))
    )
      invalid();
    seen.add(f.id);
  }
  return book.facts;
}

export function reading(f: PumpFact) {
  const prefix = {
    maximum: "≤ ",
    minimum: "≥ ",
    aboveQ: "> q + ",
    plusQ: "q + ",
    nominal: "",
    code: "",
    options: "",
    range: "",
    tolerance: "",
  }[f.kind];
  const suffix = f.kind === "code" ? "" : " " + f.unit;
  return (
    prefix +
    f.values.join(
      f.kind === "tolerance" ? " ± " : f.kind === "options" ? ", " : "–",
    ) +
    suffix
  );
}
export function context(f: PumpFact) {
  return [
    f.scope,
    f.pumpRpm !== undefined && f.pumpRpm + " pump rpm",
    f.boostKPa !== undefined && f.boostKPa + " kPa boost",
    f.strokes && f.strokes + " strokes",
    f.fuelC !== undefined && f.fuelC + " °C fuel",
    f.spreadMax !== undefined && "Variation ≤ " + f.spreadMax + " " + f.unit,
    f.condition,
  ]
    .filter(Boolean)
    .join(" · ");
}

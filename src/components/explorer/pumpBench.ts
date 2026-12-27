import { chargeAtLimit } from "./meterScale";
import graph from "./vehicle.json";
import type { Profile } from "./fuelBook";

export const evidence = graph.recordModel.pumpEvidence;
export type LayerKey = keyof typeof evidence.layers;
export type TestKey = keyof typeof evidence.tests;
export const layerKeys = Object.keys(evidence.layers) as LayerKey[];
export const testKeys = Object.keys(evidence.tests) as TestKey[];
export const layerFor = (id: string) =>
  layerKeys.find((k) => id === "evidence:" + k);
export function pumpTest(id: string) {
  return (
    testKeys.find((k) => {
      const t = evidence.tests[k];
      return t.part === id || ("check" in t && "check:" + t.check === id);
    }) ??
    (
      {
        "pump.delivery": "delivery_check",
        "pump.head": "delivery_check",
        "pump.rollers": "timer_piston_travel",
        "pump.shaft": "pump_inner_pressure",
      } as Record<string, TestKey>
    )[id] ??
    "timer_piston_travel"
  );
}
export type BenchRow = {
  source: string;
  location: string;
  test: TestKey;
  variant: string;
  pump_rpm: number | null;
  unit: string;
  status: string;
  range?: [number, number];
  nominal?: number;
  upper_inclusive?: number;
  boost_kPa?: number;
  boost_mmHg?: number;
  strokes?: number;
  condition?: string;
  lever?: string;
  fuel_C?: number | number[];
  max_variation_cc?: number;
  max_spread_cc?: number;
  hysteresis_max_mm?: number;
  hysteresis_strictly_below_mm?: number;
};
export type PumpBook = {
  version: 1;
  engine: "1HD-T";
  matched: false;
  observations: BenchRow[];
  catalogue: {
    market: string;
    example_catalogue: string;
    transmission: string;
    toyota: string;
    denso_family: string | null;
    row_from: string | null;
    row_through: string | null;
    model_window?: string[];
    high_altitude_label: boolean;
    note?: string;
  }[];
  held_out: { source: string; location: string; reason: string }[];
  stand_context: Record<
    string,
    {
      nozzle: string;
      reference: string;
      opening_kPa?: number[];
      opening_kgf_cm2?: number[];
      pipe_mm_ID_OD_length: number[];
      standard_fuel_C: number[];
      feed_kPa?: number;
      feed_kgf_cm2?: number;
    }
  >;
};
// A locally supplied report must be the reviewed file, not a user-created
// calibration. The authenticated API ships a stripped, independently pinned copy.
export async function readPumpBook(
  bytes: ArrayBuffer,
  local = false,
): Promise<PumpBook> {
  const digest = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
  const expected = local
    ? "b8eeb2f269f4dd471487821c98e56eb9d8b7029ef8666cdc9d6edbec32ad9be6"
    : "8173e621c4c74ceaa4ce04c498838e032b63537eb426a59f175c91d304a3607e";
  if (digest !== expected) throw Error("Unreviewed reference edition");
  const { observations, catalogue, held_out, stand_context } = JSON.parse(
    new TextDecoder().decode(bytes),
  );
  return {
    version: 1,
    engine: "1HD-T",
    matched: false,
    observations,
    catalogue,
    held_out,
    stand_context,
  };
}
export const seriesKey = (r: BenchRow) =>
  [r.source, r.test, r.variant, r.unit, r.strokes ?? ""].join("|");
export const sourceName = (r: BenchRow) =>
  r.source === "S8611" ? "Third-party copy" : r.source.split("-")[0];
export const measure = (r: BenchRow) =>
  (r.range
    ? r.range.join("–")
    : r.upper_inclusive != null
      ? "≤ " + r.upper_inclusive
      : String(r.nominal)) +
  " " +
  r.unit +
  (r.strokes ? " / " + r.strokes + " strokes" : "");
export function pointLabel(r: BenchRow) {
  return (
    [
      r.pump_rpm != null ? r.pump_rpm + " pump rpm" : "",
      r.boost_kPa != null ? r.boost_kPa + " kPa" : "",
      r.boost_mmHg != null ? r.boost_mmHg + " mmHg" : "",
      r.fuel_C != null ? [r.fuel_C].flat().join("–") + " °C" : "",
    ]
      .filter(Boolean)
      .join(" · ") || r.location
  );
}
export function allowsRow(r: BenchRow, p: Profile) {
  if (p.engine && p.engine !== "0") return false;
  const v = r.variant.toLowerCase();
  if (
    (p.acsd === "1" && evidence.tests[r.test].part === "pump.acsd") ||
    (p.bacs === "0" && v.includes("without bacs")) ||
    (p.bacs === "1" && v.includes("with bacs")) ||
    (p.market === "1" && v === "europe") ||
    (p.market === "0" &&
      (v === "philippine" ||
        (r.source === "RM172E" && v.startsWith("others")))) ||
    (p.transmission === "0" && v === "at") ||
    (p.transmission === "1" && v === "mt")
  )
    return false;
  return true;
}
export type BenchPoint = {
  row: BenchRow;
  channel: "timer" | "delivery" | "pressure";
  fraction: number;
  zeroSignalFraction?: number;
  boost?: number;
  rpm: number;
};
export function benchPoint(
  book: PumpBook | undefined,
  row: BenchRow,
  p: Profile,
): BenchPoint | undefined {
  const test = evidence.tests[row.test];
  if (
    !book ||
    !book.observations.includes(row) ||
    !allowsRow(row, p) ||
    row.status !== "manual_reference" ||
    !["RM172E", "RM617E-FU"].includes(row.source) ||
    !("motion" in test) ||
    !row.range ||
    row.pump_rpm === null ||
    row.pump_rpm < 450 ||
    row.pump_rpm > 1800
  )
    return;
  // A display scale only. Each discrete point uses the midpoint of its own
  // interval. No interpolation, extrapolation or borrowing another series.
  const set = book.observations.filter(
    (x) =>
      seriesKey(x) === seriesKey(row) &&
      x.status === "manual_reference" &&
      x.range,
  );
  const pressure = Math.max(0, ...set.map((x) => x.boost_kPa ?? 0));
  const midpoint = (x: BenchRow) => (x.range![0] + x.range![1]) / 2;
  // Use one scale for the series. Fit the effective stroke within the
  // mechanical stops at every runnable point. At zero boost the diaphragm
  // must stay at rest, even for a high measured delivery.
  const scale = Math.max(
    ...set.map((x) => {
      const upper = x.range![1];
      if (
        test.motion !== "delivery" ||
        !x.pump_rpm ||
        x.pump_rpm < 450 ||
        x.pump_rpm > 1800
      )
        return upper;
      const signal = pressure ? (x.boost_kPa ?? 0) / pressure : 0;
      return Math.max(upper, midpoint(x) / chargeAtLimit(signal));
    }),
  );
  // A lost boost signal may only use the exact same test and setup at zero.
  // Never compare a sweep against a delivery check or borrow another variant.
  const zero =
    test.motion === "delivery" && row.boost_kPa != null && row.boost_kPa > 0
      ? set.filter(
          (x) =>
            x.pump_rpm === row.pump_rpm &&
            x.boost_kPa === 0 &&
            x.condition === row.condition &&
            x.lever === row.lever &&
            JSON.stringify(x.fuel_C) === JSON.stringify(row.fuel_C),
        )
      : [];
  const fraction = midpoint(row) / scale;
  if (!(fraction > 0 && fraction <= 1)) return;
  return {
    row,
    channel: test.motion as BenchPoint["channel"],
    fraction,
    zeroSignalFraction:
      zero.length === 1 ? midpoint(zero[0]) / scale : undefined,
    rpm: row.pump_rpm * 2,
    boost:
      row.boost_kPa != null && pressure > 0
        ? row.boost_kPa / pressure
        : undefined,
  };
}
export function benchSetup(b: BenchPoint) {
  return {
    bench: b,
    rpm: b.rpm,
    warm: 1,
    warming: false,
    ...(b.channel === "delivery" ? { throttle: 1, boost: b.boost ?? 0 } : {}),
  };
}

export function standFaults(b: BenchPoint) {
  if (b.channel === "timer") return ["timer-drag"];
  if (b.channel === "pressure") return ["regulator-drift"];
  return [
    "spill-binding",
    "speed-control",
    ...(b.zeroSignalFraction != null ? ["membrane-leak"] : []),
  ];
}

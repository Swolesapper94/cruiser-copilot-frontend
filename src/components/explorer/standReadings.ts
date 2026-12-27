import type { Run } from "./instrumentSignals";
import type { Profile } from "./fuelBook";
import {
  allowsRow,
  standFaults,
  type BenchRow,
  type PumpBook,
} from "./pumpBench";

function compareRange(range: [number, number], ratio: number) {
  const [lo, hi] = range;
  if (!Number.isFinite(ratio) || ratio < 0 || lo < 0 || hi < lo) return;
  const midpoint = (lo + hi) / 2;
  const raw = Math.abs(ratio - 1) < 1e-8 ? midpoint : midpoint * ratio;
  // Avoid classifying floating-point noise on a printed endpoint as a fault.
  const value = raw === midpoint ? midpoint : Math.round(raw * 1e9) / 1e9;
  const diff = value < lo ? value - lo : value > hi ? value - hi : 0;
  const status =
    diff < 0 ? "Below range" : diff > 0 ? "Above range" : "Within range";
  const scale = Math.max(value, hi, 0.001) * 1.08;
  return { lo, hi, midpoint, value, diff, status, scale };
}
export type DialReading = NonNullable<ReturnType<typeof compareRange>>;
// The isolated test never changes engine settings. Only an explicit manual
// interval at a recorded stand speed can be used for a deviation exercise.
export function isolatedReading(
  book: PumpBook,
  row: BenchRow,
  profile: Profile,
  change: number,
) {
  if (
    !book.observations.includes(row) ||
    !allowsRow(row, profile) ||
    row.status !== "manual_reference" ||
    !["RM172E", "RM617E-FU"].includes(row.source) ||
    !row.pump_rpm ||
    !row.range ||
    !Number.isInteger(change) ||
    Math.abs(change) > 100
  )
    return;
  return compareRange(row.range, 1 + change / 100);
}
// Factory limits never come from the animation. Scale the observed change
// in the same mechanism from its pinned midpoint.
export function standReading(run: Run) {
  const p = run.pump,
    b = p.frame.bench;
  if (
    !b ||
    !run.settings.stand ||
    !b.row.range ||
    (run.fault && !standFaults(b).includes(run.fault))
  )
    return;
  const ratio =
    (b.channel === "timer"
      ? p.frame.timing.fraction
      : b.channel === "pressure"
        ? p.frame.timing.pressure
        : p.charge) / b.fraction;
  const result = compareRange(b.row.range, ratio);
  return result && { b, ...result };
}

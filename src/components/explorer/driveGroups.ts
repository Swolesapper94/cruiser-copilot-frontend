// Resolve the old broad transfer group by mechanism. These are places to
// inspect, never a part-number match. Electrical controls need their own EWD.
export const transferContexts: Record<string, [string, string]> = {
  case: ["3609", "TF-4 / 49"],
  input: ["3610", "TF-12 / 59"],
  bearings: ["3610", "TF-12 / 59"],
  inputGear: ["3610", "TF-12 / 59"],
  pto: ["3610", "PTO equipment required"],
  idler: ["3610", "TF-16 / 63"],
  tapers: ["3610", "TF-16 / 63"],
  idlerLow: ["3610", "HF2A · TF-16"],
  lowSleeve: ["3610", "HF2A · TF-16"],
  high: ["3610", "TF-20 / 65"],
  needles: ["3610", "TF-20 / 65"],
  sync: ["3610", "TF-20 / 65"],
  hub: ["3610", "TF-20 / 65"],
  range: ["3610", "TF-20 / 65"],
  rangeFork: ["3611", "TF-4 / 49"],
  carrier: ["3610", "HF2A · TF-20"],
  spider: ["3610", "HF2A · TF-20"],
  frontSide: ["3610", "HF2A · TF-20"],
  rearSide: ["3610", "HF2A · TF-20"],
  centre: ["3610", "HF2A · TF-29"],
  low: ["3610", "HF1A · TF-65"],
  solid: ["3610", "HF1A · TF-65"],
  dog: ["3610", "HF1A · TF-71"],
  selector: ["3611", "TF-4 / 49"],
  driveHub: ["3610", "TF-29 / 71"],
  front: ["3609", "TF-29 / 71"],
  rear: ["3609", "TF-33 / 75"],
  seals: ["3609", "TF-29 / 33 / 71 / 75"],
  pump: ["3609", "TF-33 / 75 · housing context"],
  relief: ["3609", "TF-33 / 75 · housing context"],
  strainer: ["3609", "TF-4 / 49 · case context"],
  speed: ["3610", "TF-33 / 75 · drive gear"],
};
export const controlHolds = ["locks.motor", "locks.relay", "locks.button"];

export function drivetrainGroup(assembly: string, part: string | null) {
  if (
    assembly === "automatic" &&
    part &&
    [
      "frontBody",
      "rearBody",
      "lowerBody",
      "separator",
      "spools",
      "manualValve",
      "setBolts",
      "valve",
      "pickupSeal",
      "strainer",
    ].includes(part)
  )
    return "3512";
  if (assembly !== "transfer") return;
  if (!part) return "3608";
  if (part === "snapRings") return "3610";
  return transferContexts[part]?.[0] ?? "3609";
}

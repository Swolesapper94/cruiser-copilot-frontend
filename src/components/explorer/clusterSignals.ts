import type { Profile } from "./fuelBook";
import type { Run } from "./instrumentSignals";
import { diagrams } from "./circuitData";

// CH-6 and BE-60/62 give qualitative end conditions. There is no
// validated mapping from fuel warmth or rpm to coolant or oil readings.
export const clusterChecks = [
  {
    id: "run",
    label: "Running · expected lamps",
    branch: "tach-signal",
    part: "meters.tach",
    note: "Only the commanded engine speed drives this needle. No pressure, coolant, road speed or voltage model is available.",
  },
  {
    id: "lamp",
    label: "Charge lamp stays on",
    branch: "lamp",
    part: "harness.lamp",
    note: "A persistent discharge warning needs a charging check. The lamp alone cannot identify a failed alternator.",
  },
  {
    id: "cool-open",
    label: "Coolant · sender open",
    branch: "coolant-gauge",
    part: "meters.sender",
    note: "An open sender circuit can read cool on a hot engine. The indication cannot establish engine temperature.",
  },
  {
    id: "cool-load",
    label: "Coolant · receiver test load",
    branch: "coolant-gauge",
    part: "meters.temp",
    note: "The specified receiver test moves the pointer toward hot. This test cannot establish overheating.",
  },
  {
    id: "oil-open",
    label: "Oil · sender open",
    branch: "oil-gauge",
    part: "oil.sender",
    note: "An open sender circuit can indicate low. Stop and verify any real low oil pressure before running the engine.",
  },
  {
    id: "oil-load",
    label: "Oil · receiver test load",
    branch: "oil-gauge",
    part: "meters.pressure",
    note: "The specified receiver test moves the pointer toward high. Actual oil pressure remains unknown.",
  },
  {
    id: "volts",
    label: "Voltmeter · check supply",
    branch: "volt-gauge",
    part: "meters.voltage",
    note: "Compare with an independent meter. Engine speed and lamp status cannot establish a voltage.",
  },
] as const;

export function instrumentCase(profile: Profile, run: Run, id: string) {
  if (run.settings.stand || profile.cluster === "1") return;
  const paths = diagrams(profile);
  const cases = clusterChecks.filter((c) =>
    paths.some((p) => p.id === c.branch),
  );
  const selected =
    cases.find((c) => c.id === id) ?? cases.find((c) => c.id === "run");
  if (!selected || !cases.some((c) => c.id === "run")) return;
  const path = paths.find((p) => p.id === selected.branch)!;
  const lamp = paths.find((p) => p.id === "lamp");
  const test = selected.id;
  return {
    cases,
    selected,
    path,
    rpm: run.settings.rpm,
    oilGauge: cases.some((c) => c.id === "oil-open"),
    charge: !lamp ? "Unknown" : test === "lamp" ? "On" : "Off",
    oil:
      test === "oil-open"
        ? "Low"
        : test === "oil-load"
          ? "Toward high"
          : undefined,
    coolant:
      test === "cool-open"
        ? "Cool"
        : test === "cool-load"
          ? "Toward hot"
          : undefined,
  };
}
export type ClusterState = NonNullable<ReturnType<typeof instrumentCase>>;

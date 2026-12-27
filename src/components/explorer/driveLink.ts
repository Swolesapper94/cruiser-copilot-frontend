import type { RunState, coldTargets } from "./runningPump";
import type { TimerState, timerTargets } from "./advance";
import type { MeterState, meterTargets } from "./metering";
import { connections } from "./graph";
import { optionsFor } from "./motion";
import { linkedEquipment, type Profile } from "./fuelBook";

export const driveKeys = ["pump.cam", "pump.plunger", "pump.rollers"] as const;
export type DriveKey = (typeof driveKeys)[number];
export type PumpTarget =
  | DriveKey
  | (typeof coldTargets)[keyof typeof coldTargets]
  | (typeof timerTargets)[keyof typeof timerTargets]
  | (typeof meterTargets)[keyof typeof meterTargets];
export const driveKey = (key: string): key is DriveKey =>
  driveKeys.some((t) => t === key);
export function driveRoute(profile: Profile) {
  const route = optionsFor("pump", profile).find((r) => r.id === "cam");
  if (!route || !driveKeys.every((k) => linkedEquipment(profile, k))) return;
  if (
    !route.paths.some((path) =>
      path.some((k, i) => k === "pump.cam" && path[i + 1] === "pump.plunger"),
    )
  )
    return;
  const cam = connections("pump", "cam");
  if (
    !cam.some((e) => e.target === "pump.rollers" && e.relation === "Runs on") ||
    !cam.some((e) => e.target === "pump.plunger" && e.relation === "Drives") ||
    !connections("pump", "plunger").some(
      (e) => e.target === "pump.cam" && e.relation === "Driven by",
    )
  )
    return;
  return route;
}
export type DriveContext = "pair" | "rollers" | "pump";
export type DrivePose = {
  run?: RunState;
  timer?: TimerState;
  meter?: MeterState;
  side?: boolean;
  turn: number;
  revolutions?: number;
  gap: number;
  context: DriveContext;
  selected: DriveKey;
};
export type DriveBookmark = DrivePose & { rate: number };

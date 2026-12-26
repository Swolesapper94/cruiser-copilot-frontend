import graph from "./vehicle.json";
import { linkedEquipment, restriction, type Profile } from "./fuelBook";
export type Branch = (typeof graph.motion.circuits)[number];
export function diagrams(profile: Profile) {
  if (profile.chassis === "2" || profile.engine === "1") return [];
  return graph.motion.circuits.filter(
    (c) =>
      !restriction(profile, c.requires).conflict &&
      c.steps.every((s) => linkedEquipment(profile, s.target)),
  );
}
export function defaultDiagram(options: Branch[], target: string) {
  const group = target.split(".")[0];
  return (
    options.find((c) => c.steps.some((s) => s.target === target)) ??
    options.find((c) =>
      c.steps.some((s) => s.target.startsWith(group + ".")),
    ) ??
    options[0]
  );
}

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

// A branch can be visible for reference with equipment still unknown.
// Reject explicit conflicts at the branch, review and component levels.
export function terminalPaths(profile: Profile, branch: string) {
  const context = diagrams(profile).find((b) => b.id === branch);
  if (!context) return [];
  return graph.motion.terminalReview.flatMap((r) => {
    if (!r.branches.includes(branch)) return [];
    const applicable = restriction(profile, [...new Set([...context.requires, ...r.requires])]);
    if (applicable.conflict || !r.points.every((p) => linkedEquipment(profile, p.target))) return [];
    return [{ ...r, applicable }];
  });
}

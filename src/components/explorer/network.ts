import { connections, destination, incoming, systems } from "./graph";
import { checks, linkedEquipment, restriction, type Profile } from "./fuelBook";
import fuel from "./fuel.json";
import { faults } from "./training";
export type Edge = { key: string; verb: string; reverse?: boolean };
export type Layer = "Links" | "Parts" | "Faults" | "Tests";
export type Neighbours = Record<Layer, Edge[]>;
const modes = new Map(fuel.modes.map((m) => [m.id, m]));
export const failure = (k: string) =>
  k.startsWith("fault:") ? modes.get(k.slice(6)) : undefined;
export const test = (k: string) =>
  k.startsWith("check:") ? checks[k.slice(6)] : undefined;
export const hardware = (k: string) => !k.includes(":");
export const label = (k: string) =>
  failure(k)?.name ?? test(k)?.name ?? destination(k).name;
export const kind = (k: string) =>
  k.startsWith("fault:")
    ? "Failure mode"
    : k.startsWith("check:")
      ? "Diagnostic test"
      : k.includes(".")
        ? "Component"
        : "Assembly";
export function neighbourhood(key: string, profile: Profile, cylinder = 0) {
  const sections: Neighbours = { Links: [], Parts: [], Faults: [], Tests: [] };
  const add = (tab: Layer, target: string, verb: string, reverse = false) => {
    if (target === key || sections[tab].some((e) => e.key === target)) return;
    if (
      hardware(target) &&
      (!linkedEquipment(profile, target) ||
        (cylinder &&
          /^bottom\.piston[1-6]$/.test(target) &&
          target !== "bottom.piston" + cylinder))
    )
      return;
    const check = test(target);
    if (check && restriction(profile, check.requires).conflict) return;
    sections[tab].push({ key: target, verb, reverse });
  };
  const mode = failure(key),
    check = test(key);
  if (check) {
    const related = fuel.modes.filter(
      (m) =>
        (m.direct.includes(key.slice(6)) ||
          m.alternatives.includes(key.slice(6))) &&
        m.direct.some(
          (c) => !restriction(profile, checks[c].requires).conflict,
        ) &&
        m.parts.some((t) => linkedEquipment(profile, t)),
    );
    for (const m of related) {
      add(
        "Faults",
        "fault:" + m.id,
        m.direct.includes(key.slice(6)) ? "Investigates" : "Compare with",
      );
      for (const t of m.parts) add("Parts", t, "Related part");
    }
  } else if (mode) {
    for (const t of mode.parts) add("Parts", t, "Involves");
    for (const c of mode.direct) add("Tests", "check:" + c, "Investigate with");
    for (const c of mode.alternatives)
      add("Tests", "check:" + c, "Compare with");
  } else {
    const d = destination(key);
    for (const e of connections(d.assembly, d.id))
      add("Links", e.target, e.relation);
    for (const e of incoming(key)) add("Links", e.origin, e.relation, true);
    if (d.id) add("Parts", d.assembly, "Part of");
    for (const p of systems[d.assembly].parts)
      add(
        "Parts",
        d.assembly + "." + p.id,
        d.id ? "Same assembly" : "Contains",
      );
    for (const m of faults(key, profile)) {
      add("Faults", "fault:" + m.id, "Possible fault");
      for (const c of m.direct) add("Tests", "check:" + c, "Related check");
    }
  }
  return sections;
}
// Tilt a ring in three dimensions, then project with a finite focal length.
// The camera stays outside the ring, so labels never cross the near plane.
export function project(i: number, count: number, angle: number, tilt: number) {
  const a = (2 * Math.PI * i) / count + angle - (count === 2 ? 0 : Math.PI / 2),
    b = Math.sin(a);
  const z = b * Math.sin(tilt),
    scale = 1 / (1 - z * 0.19);
  return {
    x: 50 + Math.cos(a) * 34 * scale,
    y: 50 + b * Math.cos(tilt) * 36 * scale,
    z,
    scale,
  };
}

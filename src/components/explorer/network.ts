import { layerFor, layerKeys, evidence } from "./pumpBench";
import { connections, destination, incoming, systems } from "./graph";
import { checks, linkedEquipment, restriction, type Profile } from "./fuelBook";
import fuel from "./fuel.json";
import graph from "./vehicle.json";
import { faults } from "./training";
export type Joint = { from: string; to: string; verb: string };
export type Edge = {
  key: string;
  verb: string;
  reverse?: boolean;
  joint?: Joint;
};
// Assembly links are summaries of part-to-part edges. Keep their actual
// endpoints so "pump body carries speed pickup" never becomes "pump
// carries combination meter" when the user zooms out.
const joints = new Map<string, Joint[]>();
for (const [group, system] of Object.entries(systems)) {
  for (const part of system.parts) {
    const from = group + "." + part.id;
    const { assembly, id } = destination(from);
    for (const edge of connections(assembly, id)) {
      const other = edge.target.split(".")[0];
      if (group === other) continue;
      const pair = group + "." + other;
      if (!joints.has(pair)) joints.set(pair, []);
      joints.get(pair)!.push({ from, to: edge.target, verb: edge.relation });
    }
  }
}
export function jointFor(from: string, to: string, profile: Profile) {
  return joints
    .get(from + "." + to)
    ?.find(
      (j) => linkedEquipment(profile, j.from) && linkedEquipment(profile, j.to),
    );
}
export type Layer = "Links" | "Parts" | "Faults" | "Tests" | "Evidence";
export type Neighbours = Record<Layer, Edge[]>;
const modes = new Map(fuel.modes.map((m) => [m.id, m]));
export const failure = (k: string) =>
  k.startsWith("fault:") ? modes.get(k.slice(6)) : undefined;
export const test = (k: string) =>
  k.startsWith("check:") ? checks[k.slice(6)] : undefined;
export const hardware = (k: string) => !k.includes(":");
export const label = (k: string) =>
  (layerFor(k) ? evidence.layers[layerFor(k)!].label : undefined) ??
  failure(k)?.name ??
  test(k)?.name ??
  destination(k).name;
export const kind = (k: string) =>
  layerFor(k)
    ? "Pump evidence"
    : k.startsWith("fault:")
      ? "Failure mode"
      : k.startsWith("check:")
        ? "Diagnostic test"
        : k.includes(".")
          ? "Component"
          : "Assembly";
export function neighbourhood(key: string, profile: Profile, cylinder = 0) {
  const sections: Neighbours = {
    Links: [],
    Parts: [],
    Faults: [],
    Tests: [],
    Evidence: [],
  };
  const add = (tab: Layer, target: string, verb: string, reverse = false) => {
    if (target === key || sections[tab].some((e) => e.key === target)) return;
    if (
      hardware(target) &&
      (!linkedEquipment(profile, target) ||
        (cylinder &&
          /^(bottom\.piston|valvetrain\.(intake|exhaust))[1-6]$/.test(target) &&
          !target.endsWith(String(cylinder))))
    )
      return;
    const check = test(target);
    if (check && restriction(profile, check.requires).conflict) return;
    if (tab === "Links" && !key.includes(".") && !target.includes(".")) {
      const joint = jointFor(
        reverse ? target : key,
        reverse ? key : target,
        profile,
      );
      if (joint)
        sections[tab].push({ key: target, verb: joint.verb, reverse, joint });
      return;
    }
    sections[tab].push({ key: target, verb, reverse });
  };
  const mode = failure(key),
    check = test(key);
  if (layerFor(key)) {
    for (const k of layerKeys) add("Evidence", "evidence:" + k, "Compare with");
    add("Parts", "pump", "Describes");
    for (const t of Object.values(evidence.tests)) {
      add("Parts", t.part, "Related part");
      if ("check" in t) add("Tests", "check:" + t.check, "Investigate with");
    }
  } else if (check) {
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
    // Temporal neighbours are separate from physical joints and never
    // interpreted as a pipe-to-pipe fuel connection.
    const { order, branches } = graph.motion.fuel;
    const line = branches.find((b) => b.target === key);
    if (line && (!profile.engine || profile.engine === "0") && !cylinder) {
      const i = order.indexOf(line.cylinder);
      add(
        "Links",
        branches[order[(i + 1) % order.length] - 1].target,
        "Next injection on 1HD-T",
      );
      add(
        "Links",
        branches[order[(i + order.length - 1) % order.length] - 1].target,
        "Previous injection on 1HD-T",
      );
    }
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
  const relevant =
    key === "pump" ||
    key.startsWith("pump.") ||
    mode?.parts.some((k) => k.startsWith("pump.")) ||
    Object.values(evidence.tests).some(
      (t) => "check" in t && key === "check:" + t.check,
    );
  if (relevant && (!profile.engine || profile.engine === "0"))
    for (const k of layerKeys)
      add("Evidence", "evidence:" + k, evidence.layers[k].verb);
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

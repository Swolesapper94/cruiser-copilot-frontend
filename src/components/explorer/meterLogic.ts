import graph from "./vehicle.json";
import { linkedEquipment, restriction, type Profile } from "./fuelBook";
export type Lesson = (typeof graph.motion.meter)[number];
export type Leads = [string, string];
export function stations(profile: Profile) {
  if (profile.chassis === "2" || profile.engine === "1") return [];
  return graph.motion.meter.filter(
    (l) =>
      !restriction(profile, l.requires).conflict &&
      linkedEquipment(profile, l.target),
  );
}
export function stationFor(options: Lesson[], target: string) {
  return (
    options.find((l) => l.target === target) ??
    options.find((l) => l.related.includes(target)) ??
    options.find((l) => l.target.split(".")[0] === target.split(".")[0]) ??
    options[0]
  );
}
export function sample(
  l: Lesson,
  leads: Leads,
  mode: string,
  state: string,
  fault = -1,
) {
  const [red, black] = leads;
  if (
    mode === "Ω" &&
    (state === "Key on" ||
      state === "Start" ||
      (state === "Coil on" &&
        (leads.includes("ST") || leads.includes("g") || leads.includes("E"))))
  )
    return { message: "Live circuit. Resistance test blocked." };
  if (mode !== l.mode)
    return { message: "Select " + l.mode + " for this test." };
  if (!red || !black)
    return { message: "Place the " + (!black ? "black" : "red") + " lead." };
  if (red === black) return { message: "Select two different points." };
  if (mode === "DC V" && black !== "Ground")
    return { message: "Put the black lead on ground." };
  const index = l.rows.findIndex(
    (r) => r.state === state && r.pair.includes(red) && r.pair.includes(black),
  );
  if (index < 0)
    return { message: "No documented check for this pair and state." };
  const expected = l.rows[index].expected;
  const changes: Record<string, string | undefined> = l.faults[fault]?.changes ?? {};
  return { value: changes[index] ?? expected, expected, index };
}
export function randomFault(l: Lesson, last = -1, random = Math.random) {
  const choices = l.faults.map((_, i) => i).filter((i) => i !== last);
  return choices[Math.floor(random() * choices.length)] ?? -1;
}

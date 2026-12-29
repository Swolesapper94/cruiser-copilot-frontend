import { catalogueReference } from "../explorer/catalogue";
import { systems } from "../explorer/graph";
import type { Part } from "../explorer/parts";
import type { Atlas, Drawing } from "./referenceIndex";

// A diagram group and a callout identify a component in this generation's
// schematic. They do not identify a fitted Toyota part number or a variant.
const byGroup = new Map<string, Set<string>>();
function bind(group: string, codes: string, target: string) {
  const [assembly, id] = target.split(".");
  if (!systems[assembly as Part]?.parts.some((p) => p.id === id))
    throw new Error("Unknown diagram node " + target);
  for (const code of codes.split(/[\s/]+/).filter(Boolean)) {
    const key = group + "/" + code;
    const choices = byGroup.get(key) ?? new Set<string>();
    choices.add(target);
    byGroup.set(key, choices);
  }
}
for (const assembly of Object.keys(systems) as Part[]) {
  for (const p of systems[assembly].parts) {
    const ref = catalogueReference(assembly, p.id);
    if (ref.code)
      bind(ref.label.replace("-", ""), ref.code, assembly + "." + p.id);
  }
}
// Preserve left/right and set ambiguity when the drawing repeats one PNC.
bind("4301", "41331F", "frontAxle.leftGear");
bind("4301", "41331F", "frontAxle.rightGear");
bind("4301", "41341F", "frontAxle.extra");
bind("4101", "41341", "rearDiff.extra");
bind("4101", "41342", "rearDiff.cross");
bind("5353", "76603 76604", "panels.mud");
bind("6751", "68610", "frontDoor.check");
bind("6751", "68141E 68151D", "frontDoor.run");
bind("6751", "67861 67862", "frontDoor.film");
bind("6751", "68160C 68170 68210C", "frontDoor.waist");
bind("6753", "69205 69206", "frontDoor.inside");
bind("6754", "69260", "frontDoor.crank");
bind("6754", "69901 69902", "frontDoor.channel");
bind("6755", "68630", "rearDoor.check");
bind("6755", "67407E 67408E", "rearDoor.division");
bind("6755", "68188 68189", "rearDoor.rubber");
bind("6755", "67867D 67868D", "rearDoor.film");
bind("6755", "68142C 68152C", "rearDoor.run");
bind("6755", "68180C 68190C 68230C 68240A", "rearDoor.waist");
bind("6756", "69130 69140", "doorPack.actuator");
bind("6756", "69205A", "rearDoor.inside");
bind("6757", "69260E", "rearDoor.crank");
bind("6757", "69905B 69906B", "rearDoor.channel");
bind("6761", "67005", "liftGate.upper");
bind("6761", "65061", "liftGate.lower");
bind("6762", "69090", "liftGate.handle");
bind("6762", "68950C 68960", "liftGate.stays");
bind("6762", "69350", "liftGate.lock");
bind("6765", "69510", "frontDoor.key");
bind("6765", "69570", "liftGate.key");
bind("7451", "74210 74220", "frontDoor.arm");
bind("7454", "74452 74453A", "battery.hooks");
bind("7552", "75611C 75612C 75651 75652 75671 75672", "panels.flare");
bind("7552", "75710 75720 75730 75740", "panels.strip");
bind("7751", "77310A", "tank.cap");
bind("7751", "77201", "tank.filler");
bind("8111", "81555 81565", "bodyLamps.carrier");
bind("8117", "81570", "bodyLamps.stop");

// Prefixes denote a family only. Never use these to resolve a fastener,
// infer a torque, or silently choose a hand, seat row or body style.
const families: Record<string, Record<string, string>> = {
  "5151": { "511": "chassis.rails", "512": "chassis.members" },
  "5251": { "522": "mounts" },
  "5252": { "52": "grille.bumper" },
  "5253": { "52": "cabin.rearBumper" },
  "5353": { "533": "bonnet.panel", "538": "panels.fender" },
  "5354": { "534": "bonnet.hinges", "535": "bonnet.latch" },
  "5355": { "53": "panels.apron" },
  "5551": { "55": "dashPanel" },
  "5553": { "557": "seals.cowl" },
  "5851": { "58": "panels.floor" },
  "5852": { "58": "panels.cargo" },
  "5853": { "58": "trimPack.pad" },
  "5854": { "58": "trimPack.carpet" },
  "5855": { "588": "dashPanel.console", "589": "dashPanel.console" },
  "6151": {
    "616": "panels.quarter",
    "617": "panels.quarter",
    "614": "panels.sill",
  },
  "6152": { "627": "seals", "628": "seals" },
  "6153": { "631": "panels.roof", "632": "roofSlide", "634": "panels.roof" },
  "6155": { "629": "trimPack.vent" },
  "6451": { "62": "trimPack", "64": "trimPack" },
  "6452": { "633": "trimPack.liner" },
  "6751": {
    "678": "seals.front",
    "676": "frontDoor.card",
    "674": "frontDoor",
    "681": "frontDoor",
    "682": "frontDoor",
  },
  "6753": { "692": "frontDoor.handle", "697": "frontDoor.rods" },
  "6754": { "692": "frontDoor.crank", "699": "frontDoor.channel" },
  "6755": {
    "678": "seals.rear",
    "676": "rearDoor.card",
    "674": "rearDoor",
    "681": "rearDoor",
    "682": "rearDoor",
  },
  "6756": { "692": "rearDoor.handle", "697": "rearDoor.rods" },
  "6757": { "692": "rearDoor.crank", "699": "rearDoor.channel" },
  "6761": {
    "676": "liftGate.trim",
    "677": "liftGate.trim",
    "679": "liftGate.trim",
    "678": "seals.back",
  },
  "6762": {
    "688": "liftGate.hinges",
    "692": "liftGate.handle",
    "693": "liftGate.lock",
    "694": "liftGate.striker",
    "697": "liftGate.rods",
  },
  "7152": { "73": "restraints" },
  "7451": { "746": "trimPack.grab", "743": "trimPack.visor" },
  "7454": { "744": "battery" },
  "7552": { "755": "seals.reveal", "757": "panels.strip" },
  "7751": { "770": "tank", "771": "tank", "773": "tank", "776": "tank.straps" },
  "8101": { "811": "headlamp" },
  "8103": { "815": "grille.indicators" },
  "8104": { "816": "grille.lights" },
  "8106": { "817": "grille.indicators" },
  "8111": { "815": "bodyLamps" },
  "8117": { "815": "bodyLamps.stop" },
  "8121": { "812": "bodyLamps.courtesy", "813": "bodyLamps.courtesy" },
  "8501": { "852": "wash.arms", "851": "wash.links" },
  "8502": { "85": "wash.rear" },
  "8503": { "853": "wash" },
  "8504": { "85": "wash.rear" },
  "8505": { "85": "headlamp" },
};
// A drawing can be catalogued before any vehicle link is reviewed.
// Leave the authenticated atlas validator and its nonempty targets intact.
export function resolveDrawing<
  T extends Pick<Drawing, "groups" | "targets" | "callouts">,
>(p: T): T {
  if (p.groups.length !== 1) return p;
  const group = p.groups[0];
  const targets = new Set(p.targets);
  const callouts = p.callouts.map((c) => {
    if (c.target) return c;
    const choices = Array.from(byGroup.get(group + "/" + c.code) ?? []);
    if (choices.length === 1) {
      targets.add(choices[0]);
      return { ...c, target: choices[0], catalogue: true };
    }
    if (choices.length > 1) return { ...c, choices };
    if (!/^\d{5}[A-Z]?$/.test(c.code)) return c;
    const family =
      group === "7151" && /^7[12]/.test(c.code)
        ? p.targets.find((t) => t === "frontSeat" || t === "rearSeats")
        : Object.entries(families[group] ?? {}).find(([prefix]) =>
            c.code.startsWith(prefix),
          )?.[1];
    return family ? { ...c, family } : c;
  });
  return { ...p, targets: [...targets], callouts };
}
export function indexCallouts(atlas: Atlas): Atlas {
  return {
    ...atlas,
    items: atlas.items.map((p) =>
      p.kind === "diagram" ? resolveDrawing(p) : p,
    ),
  };
}

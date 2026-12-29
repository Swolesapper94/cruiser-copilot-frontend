import { linkedEquipment, type Profile } from "./fuelBook";
import { destination } from "./graph";

// Socket names are independent of the presentation batches in coachwork.ts.
// Two surfaces may lead to the same representative exploded component.
export const panelMap = {
  fender: ["Front fender", "panels.fender"],
  frontFlare: ["Front wheel flare", "panels.flare"],
  frontMud: ["Front mud flap", "panels.mud"],
  bonnet: ["Bonnet", "bonnet.panel"],
  frontSkin: ["Front door skin", "frontDoor.skin"],
  frontHandle: ["Front door handle", "frontDoor.handle"],
  mirror: ["Door mirror", "frontDoor.mirror"],
  frontGlass: ["Front door glass", "frontDoor.glass"],
  rearSkin: ["Rear door skin", "rearDoor.skin"],
  rearHandle: ["Rear door handle", "rearDoor.handle"],
  rearGlass: ["Rear door glass", "rearDoor.glass"],
  rearFixed: ["Rear door fixed pane", "rearDoor.fixed"],
  division: ["Rear division bar", "rearDoor.division"],
  postA: ["A pillar", "panels.postA"],
  postB: ["B pillar", "panels.postB"],
  step: ["Side step", "panels.step"],
  moulding: ["Body side moulding", "panels.strip"],
  quarter: ["Rear quarter panel", "panels.quarter"],
  quarterGlass: ["Quarter window", "seals.fixed"],
  rearFlare: ["Rear wheel flare", "panels.flare"],
  rearMud: ["Rear mud flap", "panels.mud"],
  roof: ["Roof skin", "panels.roof"],
  screen: ["Windscreen", "seals.screen"],
  wipers: ["Front wipers", "wash.arms"],
  grille: ["Grille", "grille.slats"],
  headlamp: ["Headlamp", "headlamp.reflector"],
  indicator: ["Front indicator", "grille.indicators"],
  frontBumper: ["Front bumper", "grille.bumper"],
  tailLamp: ["Rear combination lamp", "bodyLamps.lens"],
  upper: ["Upper tailgate", "liftGate.upper"],
  lower: ["Lower tailgate", "liftGate.lower"],
  backGlass: ["Rear glass", "liftGate.glass"],
  rearBumper: ["Rear bumper", "cabin.rearBumper"],
} as const;
export type PanelId = keyof typeof panelMap;
export type PanelPick = { id: PanelId; side: number };
export const panelIds = Object.keys(panelMap) as PanelId[];
export const readPanel = (s?: string) => panelIds.find((k) => k === s);
export const paired = (id: PanelId) =>
  ![
    "bonnet",
    "roof",
    "screen",
    "wipers",
    "grille",
    "frontBumper",
    "upper",
    "lower",
    "backGlass",
    "rearBumper",
  ].includes(id);
export function panelPick(id: PanelId, side: number): PanelPick {
  return { id, side: paired(id) ? (side < 0 ? -1 : 1) : 0 };
}
export function describePanel({ id, side }: PanelPick, profile: Profile) {
  let [label, target]: [string, string] = [...panelMap[id]];
  if (id === "quarterGlass" && profile.quarterType === "1") {
    label = "Sliding quarter glass";
    target = "seals.slider";
  }
  if (profile.gateType === "1") {
    if (id === "upper" || id === "lower") {
      label = "Rear closure";
      target = "swingGate";
    }
    if (id === "backGlass") target = "swingGate.glass";
  }
  const part = destination(target);
  return {
    label: (side > 0 ? "LH · " : side < 0 ? "RH · " : "") + label,
    target,
    part,
    enabled: linkedEquipment(profile, target),
  };
}
export const viewDirection = ({
  id,
  side,
}: PanelPick): [number, number, number] => {
  if (!side)
    return id === "roof"
      ? [-3, 9, 4]
      : ["upper", "lower", "backGlass", "rearBumper"].includes(id)
        ? [11, 2.8, 3]
        : [-11, 3.2, 3];
  return [
    [
      "quarter",
      "rearFlare",
      "rearMud",
      "tailLamp",
      "quarterGlass",
      "rearSkin",
      "rearHandle",
      "rearGlass",
      "rearFixed",
      "division",
    ].includes(id)
      ? 5
      : -3,
    2.5,
    11 * side,
  ];
};
export type ExteriorKit = { bar: boolean; spare: boolean; perforated: boolean };
export const touringKit: ExteriorKit = {
  bar: true,
  spare: true,
  perforated: true,
};

// Inspection offsets illustrate separation, not removal directions.
export function panelTravel({ id, side }: PanelPick): [number, number, number] {
  if (side) {
    const direction = viewDirection({ id, side })[0] > 0 ? 1 : -1;
    const end = ["rearMud", "tailLamp", "headlamp", "indicator"].includes(id);
    const middle = [
      "step",
      "moulding",
      "rearSkin",
      "rearHandle",
      "division",
      "rearFixed",
      "rearGlass",
    ].includes(id);
    return [direction * (end ? 1.67 : middle ? 4.25 : 3), 0.36, side * 0.58];
  }
  if (id === "roof") return [0, 1.16, 0];
  if (id === "bonnet") return [-0.46, 1.32, 0];
  const rear = viewDirection({ id, side })[0] > 0;
  return [rear ? 0.92 : -0.92, 0.4, 2.9];
}

// A hit on the glass, mirror or handle belongs to the same opening as its
// skin. Keep the original panel ID for inspection and parts navigation.
export function openingFor(p: PanelPick | undefined, profile: Profile, spare = false) {
  if (!p) return;
  if (["frontSkin", "frontHandle", "frontGlass", "mirror"].includes(p.id)) return "front";
  if (["rearSkin", "rearHandle", "rearGlass", "rearFixed", "division"].includes(p.id)) return "rear";
  if (["upper", "lower", "backGlass"].includes(p.id) && profile.gateType !== "1" && !spare) return "gate";
}

import type { Part } from "./parts";

type Subassembly = { id: string; label: string; parts: string[] };
const group = (id: string, label: string, keys: string): Subassembly => ({
  id,
  label,
  parts: keys.split(" "),
});
// Inspection subsets keep the parent graph identities and the original travel
// for each rigid part. Every subset includes non-optional pieces.
export const subassemblies: Partial<Record<Part, Subassembly[]>> = {
  timing: [
    group(
      "gears",
      "Gear train",
      "crankGear key idler shaft thrust pumpGear pumpBearing pumpDrive oilGear",
    ),
    group("belt", "Cam belt", "lower upper belt roller spring"),
    group("seals", "Front seals", "cover frontSeal pumpSeal damper"),
  ],
  oil: [
    group("pump", "Pump & relief", "housing drive outer relief spring"),
    group("pickup", "Sump & pickup", "pan plug pickup gasket stick"),
    group(
      "filter",
      "Cooler & filter",
      "cooler cover bypass check filter media filterValve",
    ),
    group("jets", "Piston jets", "gallery sender jetValve jets"),
  ],
  frontAxle: [
    group("pinion", "Pinion", "pinion tail spacer nose seal flange"),
    group(
      "differential",
      "Differential",
      "ring case bearings adjusters caps sides spiders extra sleeve actuator",
    ),
    group("shafts", "Shafts & seals", "beam innerSeals left right"),
  ],
  knuckle: [
    group("birfield", "Birfield joint", "race clips cage balls bell"),
    group(
      "pivots",
      "Pivots & shims",
      "body top bottom cap arm topShim lowShim",
    ),
    group("seals", "Ball seals", "ball felt wiper retainer"),
    group("spindle", "Spindle", "spindle bush shield"),
  ],
  hub: [
    group("bearings", "Bearings", "seal inner inCup outer outCup barrel"),
    group("preload", "Adjustment", "outer washer adjust tab lock"),
    group("coupling", "Drive coupling", "flange clutch dial cone snap cap"),
  ],
};
export function findSubset(
  assembly: Part | null,
  id: string | undefined,
  component: string | null,
) {
  return assembly
    ? subassemblies[assembly]?.find(
        (s) => s.id === id && (!component || s.parts.includes(component)),
      )
    : undefined;
}

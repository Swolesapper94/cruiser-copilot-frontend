import type { Part } from "./parts";

type Subassembly = {
  id: string;
  label: string;
  parts: string[];
  variant?: string;
};
const group = (
  id: string,
  label: string,
  keys: string,
  variant?: string,
): Subassembly => ({
  id,
  variant,
  label,
  parts: keys.split(" "),
});
// Inspection subsets keep the parent graph identities and the original travel
// for each rigid part. Every subset includes non-optional pieces.
export const subassemblies: Partial<Record<Part, Subassembly[]>> = {
  manual: [
    group(
      "synchro",
      "First & second synchro",
      "first second ring1 ring2 hub1 sleeve1 keys needles",
    ),
    group(
      "direct",
      "Third & direct fourth",
      "input pilot fourth hub2 ring3 third output",
    ),
    group(
      "reverse",
      "Fifth & reverse",
      "plate fifth ring5 hub3 reverse hub4 idler rear",
    ),
    group("rails", "Shift & interlock", "forks detent sleeve1 hub2 hub3"),
    group("cluster", "Counter gear & oil pump", "input counter lays pump"),
  ],
  automatic: [
    group(
      "converter",
      "Torque converter",
      "converter lockup turbine stator input pump",
    ),
    group("overdrive", "Overdrive", "od sun annulus c0 b0 f0"),
    group(
      "planets",
      "Main planetary sets",
      "shared front frontRing back backRing intermediate output",
    ),
    group("packs", "Clutches & brakes", "c1 c2 b2 b3 f2"),
    group(
      "valve",
      "Hydraulic controls",
      "governor cable valve gaskets strainer pan sender",
    ),
  ],
  transfer: [
    group(
      "input",
      "Input & idler",
      "input inputGear pto bearings idler idlerLow tapers lowSleeve",
    ),
    group(
      "range",
      "High & low",
      "idlerLow lowSleeve low high hub range sync needles rangeFork",
    ),
    group(
      "split",
      "Centre & front drive",
      "carrier spider frontSide rearSide centre solid dog selector driveHub front rear",
    ),
    group(
      "oil",
      "Extension & oil pump",
      "speed pump relief strainer seals rear",
    ),
  ],
  rearDiff: [
    group(
      "pinion",
      "Pinion & bearings",
      "nut flange seal front spacer rear depth pinion",
    ),
    group("mesh", "Hypoid pair", "ring bolts pinion case"),
    group(
      "carrier",
      "Side bearings & preload",
      "cones cups caps plates adjust case",
    ),
    group(
      "gears",
      "Side gears & pinions",
      "left right washers shaft cross spiders extra lsdSpider",
    ),
    group(
      "lsd",
      "Limited-slip pack",
      "clutches springs shims lsdSpider left right washers",
      "rearDiff.clutches",
    ),
    group(
      "locker",
      "Locking sleeve",
      "case axle sleeve fork",
      "rearDiff.sleeve",
    ),
  ],
  locks: [
    group(
      "centre",
      "Transfer controls",
      "button range relay motor position",
      "locks.motor",
    ),
    group("control", "Axle interlocks", "position knob ecu speed loom lamps"),
    group(
      "rear",
      "Rear actuator",
      "rear shaft cover guard tube rearSwitch loom",
      "locks.rear",
    ),
    group(
      "front",
      "Front actuator",
      "front pinion frontSwitch loom",
      "locks.front",
    ),
  ],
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

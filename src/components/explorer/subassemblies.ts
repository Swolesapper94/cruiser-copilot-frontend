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
  frontRide: [
    group("coil", "Coil & travel stop", "tower stop coil seat"),
    group("shock", "Damper & mounts", "shock rod top foot"),
    group("leading", "Leading arm pivots", "arm axleEyes frameEye pins"),
    group("lateral", "Panhard rod", "lateral lateralAxle lateralFrame"),
    group("bar", "Stabilizer & links", "bar mounts links", "frontRide.bar"),
  ],
  rearRide: [
    group("coil", "Spring & isolator", "tower pad stop coil seat"),
    group("shock", "Rear damper & bushes", "shock rod top foot"),
    group(
      "links",
      "Upper & lower links",
      "upper upperEyes lower lowerEyes pins",
    ),
    group("lateral", "Rear Panhard rod", "lateral lateralEyes"),
    group("bar", "Stabilizer & links", "bar mounts links", "rearRide.bar"),
  ],
  steerPump: [
    group(
      "drive",
      "Gear, seal & shaft",
      "drive key nut front bearing seal clips shaft",
    ),
    group(
      "vane",
      "Cam, vanes & plate",
      "rotor vanes cam dowel plate spring joint rear",
    ),
    group("flow", "Flow regulator", "valve bias plug outlet"),
    group("feed", "Reservoir & lines", "tank inlet front outlet"),
  ],
  steerBox: [
    group(
      "worm",
      "Rotary valve & ball circuit",
      "rotary return worm balls piston rings plunger",
    ),
    group(
      "sector",
      "Sector & bearings",
      "sector bearings seals cover adjust pitman",
    ),
    group(
      "pps",
      "Progressive assist",
      "solenoid ecu speed rotary plunger",
      "steerBox.solenoid",
    ),
    group(
      "rods",
      "Steering linkage",
      "pitman relay tie joints retainers clamps damper hinge",
    ),
  ],
  pedal: [
    group("input", "Pedal & clevis", "pedal switch clevis boot plunger valve"),
    group(
      "assist",
      "Tandem booster",
      "back second plate2 middle first plate1 reaction return front push",
    ),
    group(
      "master",
      "Master cylinder",
      "bore primary secondary stop ring tank cap grommets",
    ),
  ],
  vacuum: [
    group("drive", "Diesel drive", "gear key shaft bearing mount case"),
    group("rotor", "Blades & cover", "rotor blades seal cover"),
    group("circuit", "Oil & vacuum connections", "check hose case oil"),
  ],
  bias: [
    group("valve", "Valve & frame mount", "body tube bleed frame plate"),
    group(
      "link",
      "Spring & shackles",
      "spring clip boot first second pin axle",
    ),
  ],
  frontBrake: [
    group("rotor", "Disc & mounting bell", "disc hat"),
    group("pads", "Pads & hardware", "inner outer shim wear pins wire spring"),
    group("pistons", "Opposed pistons", "body in1 in2 out1 out2 seal boots"),
    group("tube", "Fluid inlet & bleed", "body pipe bleed"),
  ],
  rearDisc: [
    group("rotor", "Rotor & parking drum", "disc hat shoes"),
    group("caliper", "Floating caliper", "body piston seal boot bleed line"),
    group(
      "slides",
      "Torque plate & slides",
      "bracket main sub bush inner outer shims supports",
    ),
    group(
      "park",
      "Parking brake",
      "back shoes hold springs lever strut adjust cable",
    ),
  ],
  rearDrum: [
    group(
      "cylinder",
      "Wheel cylinder",
      "cylinder pipe bleed pistons cups boots expander",
    ),
    group(
      "shoes",
      "Shoes & anchors",
      "back front rear return anchor hold drum",
    ),
    group("adjust", "Automatic adjuster", "rear adjust pawl spring"),
    group("parking", "Parking linkage", "lever bell cable front rear"),
  ],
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

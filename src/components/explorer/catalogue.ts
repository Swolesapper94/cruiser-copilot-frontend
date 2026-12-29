import { drivetrainGroup } from "./driveGroups";
import type { Part } from "./parts";
import { holderWindow, type Profile } from "./fuelBook";

// Fixed, public Japan example. Never pass the owner's identifiers, actual
// frame, selected equipment or record values to a third-party catalogue.
const autoExample = "HDJ81V-RNPEX";
export const catalogueGroup: Record<Part, string> = {
  frontProp: "3701",
  rearProp: "3701",
  rearFull: "4102",
  rearSemi: "4102",
  atCooler: "3514",
  supports: "1107",
  airBox: "1703",
  exhaustMounts: "1702",
  throttle: "7851",
  column: "4501",
  brakePipes: "4708",
  ventilation: "1201",
  damper: "4803",
  engine: "1104",
  bottom: "1301",
  timing: "1302",
  oil: "1501",
  frontAxle: "4301",
  knuckle: "4302",
  hub: "4303",
  valvetrain: "1302",
  injectors: "2201",
  pump: "2202",
  pipes: "2202",
  lines: "7751",
  filter: "2302",
  tank: "7751",
  turbo: "1701",
  exhaust: "1702",
  startControl: "8401",
  changeover: "8401",
  preheat: "8401",
  distribution: "8202",
  harness: "8202",
  headlamp: "8101",
  bodyLamps: "8111",
  switchgear: "8401",
  meters: "8301",
  wash: "8501",
  blower: "8712",
  heater: "8712",
  cooler: "8714",
  compressor: "8719",
  climate: "8715",
  accessory: "8601",
  doorPack: "8511",
  earth: "8202",
  panels: "5353",
  frontDoor: "6751",
  rearDoor: "6755",
  liftGate: "6761",
  swingGate: "6761",
  seals: "5553",
  roofSlide: "6153",
  trimPack: "6451",
  dashPanel: "5551",
  frontSeat: "7151",
  rearSeats: "7151",
  restraints: "7152",
  mounts: "5251",
  battery: "8201",
  starter: "1904",
  alternator: "1903",
  glow: "1901",
  radiator: "1603",
  chassis: "5151",
  brakes: "4705",
  steering: "4505",
  wheels: "4103",
  frontRide: "4803",
  rearRide: "4804",
  steerPump: "4502",
  steerBox: "4505",
  pedal: "4703",
  vacuum: "1905",
  bias: "4708",
  frontBrake: "4705",
  rearDisc: "4707",
  rearDrum: "4706",
  manual: "3305",
  automatic: "3503",
  transfer: "3601",
  rearDiff: "4101",
  locks: "4101",
  gearbox: "3503",
  axles: "4301",
  cabin: "6153",
  grille: "5351",
  bonnet: "5353",
};
const otherGroup: Record<string, string> = {
  "changeover.second": "8201",
  "changeover.cables": "8201",
  "wash.rear": "8502",
  "wash.left": "8502",
  "wash.right": "8502",
  "wash.bottle": "8503",
  "wash.jets": "8503",
  "wash.pump": "8503",
  "bodyLamps.courtesy": "8121",
  "accessory.mast": "8604",
  "accessory.drive": "8604",
  "accessory.cone": "8602",
  "doorPack.tilt": "8701",
  "heater.feed": "8716",
  "heater.return": "8716",
  "cooler.hot": "8718",
  "cooler.suction": "8718",
  "cooler.liquid": "8718",
  "panels.apron": "5355",
  "panels.stay": "5354",
  "panels.stops": "5354",
  "panels.roof": "6153",
  "panels.header": "6153",
  "panels.sill": "6151",
  "panels.postA": "6151",
  "panels.postB": "6151",
  "panels.quarter": "6151",
  "panels.strip": "7552",
  "frontDoor.handle": "6753",
  "frontDoor.striker": "6753",
  "frontDoor.rods": "6753",
  "frontDoor.inside": "6753",
  "frontDoor.hinges": "6754",
  "frontDoor.check": "6754",
  "frontDoor.crank": "6754",
  "frontDoor.motor": "6754",
  "rearDoor.handle": "6756",
  "rearDoor.striker": "6756",
  "rearDoor.rods": "6756",
  "rearDoor.inside": "6756",
  "rearDoor.hinges": "6757",
  "rearDoor.check": "6757",
  "rearDoor.crank": "6757",
  "rearDoor.motor": "6757",
  "liftGate.hinges": "6762",
  "liftGate.stays": "6762",
  "liftGate.handle": "6762",
  "liftGate.control": "6762",
  "liftGate.rods": "6762",
  "liftGate.lock": "6762",
  "liftGate.striker": "6762",
  "liftGate.pivot": "6762",
  "liftGate.pull": "6762",
  "liftGate.links": "6762",
  "liftGate.ends": "6762",
  "swingGate.hinges": "6762",
  "swingGate.checks": "6762",
  "swingGate.pull": "6762",
  "swingGate.control": "6762",
  "swingGate.links": "6762",
  "swingGate.top": "6762",
  "swingGate.bottom": "6762",
  "swingGate.handle": "6762",
  "swingGate.rod": "6762",
  "swingGate.latch": "6762",
  "frontDoor.key": "6765",
  "liftGate.key": "6765",
  "frontDoor.mirror": "8701",
  "frontDoor.card": "6451",
  "rearDoor.card": "6451",
  "trimPack.liner": "6452",
  "trimPack.visor": "7451",
  "frontDoor.arm": "7451",
  "trimPack.carpet": "5854",
  "trimPack.pad": "5854",
  "dashPanel.console": "5855",
  "seals.front": "6751",
  "seals.rear": "6755",
  "seals.back": "6761",
  "seals.fixed": "6152",
  "seals.run": "6152",
  "seals.slider": "6152",
  "seals.centre": "6152",
  "seals.quarter": "6152",
  "mounts.rails": "5151",
  "frontDoor.latch": "6753",
  "rearDoor.latch": "6756",
  "frontDoor.reg": "6754",
  "rearDoor.reg": "6757",
  "seals.sash": "6152",
  "panels.floor": "5851",
  "panels.cargo": "5852",
  "starter.s": "8202",
  "alternator.belts": "1605",
  "vacuum.hose": "4703",
  "steerPump.inlet": "4503",
  "steerPump.outlet": "4503",
  "steerBox.return": "4503",
  "pedal.switch": "4701",
  "pedal.pedal": "4701",
  "rearDrum.cable": "4601",
  "rearDisc.cable": "4601",
  "pedal.bore": "4702",
  "pedal.primary": "4702",
  "pedal.secondary": "4702",
  "pedal.stop": "4702",
  "pedal.ring": "4702",
  "pedal.tank": "4702",
  "pedal.cap": "4702",
  "pedal.grommets": "4702",
  "valvetrain.casting": "1104",
  "manual.forks": "3307",
  "manual.detent": "3307",
  "manual.case": "3302",
  "automatic.converter": "3502",
  "automatic.stator": "3502",
  "automatic.turbine": "3502",
  "automatic.pump": "3502",
  "automatic.lockup": "3502",
  "locks.front": "4301",
  "locks.pinion": "4301",
  "locks.motor": "3601",
  "locks.relay": "3601",
  "locks.button": "3601",
  "bottom.block": "1105",
  "bottom.bolts": "1105",
  "timing.crankGear": "1301",
  "timing.key": "1301",
  "timing.damper": "1301",
  "timing.pumpDrive": "1301",
  "oil.pan": "1105",
  "oil.stick": "1105",
  "oil.plug": "1105",
  "oil.cooler": "1503",
  "oil.bypass": "1503",
  "oil.cover": "1502",
  "oil.filter": "1502",
  "oil.media": "1502",
  "oil.check": "1502",
  "frontAxle.left": "4302",
  "frontAxle.right": "4302",
  "valvetrain.bolts": "1104",
  "valvetrain.guides": "1104",
  "valvetrain.caps": "1104",
  "engine.cover": "1104",
  "turbo.water": "1603",
  "radiator.hub": "1601",
  "valvetrain.gasket": "1104",
  "valvetrain.inlet": "1701",
  "turbo.manifold": "1701",
  "radiator.pulley": "1601",
  "radiator.impeller": "1601",
  "engine.block": "1105",
  "engine.crank": "1301",
  "engine.pistons": "1301",
  "radiator.water": "1601",
  "cabin.frontDoors": "6751",
  "cabin.rearDoors": "6755",
  "cabin.backDoor": "6761",
  "cabin.glass": "6152",
  "cabin.handles": "6753",
  "cabin.fenders": "5353",
  "cabin.seats": "7151",
  "cabin.mirrors": "8701",
  "cabin.lights": "8111",
  "cabin.rearBumper": "5253",
  "cabin.dashboard": "5551",
  "cabin.wipers": "8501",
  "grille.lights": "8101",
  "grille.bumper": "5252",
  "bonnet.latch": "5354",
  "bonnet.hinges": "5354",
  "axles.prop": "3701",
  "rearDiff.axle": "4102",
  "knuckle.top": "4802",
  "knuckle.bottom": "4802",
  "knuckle.cap": "4802",
  "knuckle.topShim": "4802",
  "knuckle.lowShim": "4802",
  "axles.rear": "4101",
  "steering.column": "4501",
  "steering.wheel": "4504",
  "pipes.leakage": "2201",
  "pipes.bolts": "2201",
  "pipes.washers": "2201",
  "pipes.tail": "2201",
  "lines.clean": "2202",
};
// Illustration callouts identify families. They are not orderable part numbers.
const callout: Record<string, string> = {
  "mounts.front": "52201A",
  "mounts.twoUpper": "52203C",
  "mounts.twoRight": "52204B",
  "mounts.twoLeft": "52204B",
  "mounts.three": "52205D",
  "mounts.threeLow": "52206A",
  "mounts.four": "52205F",
  "mounts.fourLow": "52206B",
  "mounts.end": "52209",
  "mounts.frontBolt": "52211B",
  "mounts.rearR": "52241D",
  "mounts.rearL": "52242A",
  "engine.head": "11101",
  "manual.forks": "3307",
  "manual.detent": "3307",
  "manual.case": "3302",
  "automatic.converter": "3502",
  "automatic.stator": "3502",
  "automatic.turbine": "3502",
  "automatic.pump": "3502",
  "automatic.lockup": "3502",
  "locks.front": "4301",
  "locks.pinion": "4301",
  "locks.motor": "3601",
  "locks.relay": "3601",
  "locks.button": "3601",
  "bottom.block": "11401",
  "bottom.crank": "13411",
  "bottom.thrust": "11011",
  "bottom.upper": "11711",
  "bottom.lower": "11711",
  "bottom.topRing": "13011",
  "bottom.second": "13011",
  "bottom.oilRing": "13011",
  "bottom.bearing": "13041",
  "bottom.rod": "13201",
  "bottom.bush": "13201A",
  "bottom.rodBolts": "13265",
  "bottom.pin": "13101",
  "bottom.clips": "13101A",
  "bottom.flywheel": "13405",
  "bottom.bolts": "11416",
  "timing.crankGear": "13521",
  "timing.key": "13521A",
  "timing.roller": "13505",
  "timing.spring": "13505A",
  "timing.belt": "13568",
  "timing.pumpGear": "13613",
  "timing.pumpBearing": "13613D",
  "timing.damper": "13471",
  "oil.pan": "12101",
  "oil.plug": "12101A",
  "oil.stick": "15301",
  "oil.pickup": "15104",
  "oil.gasket": "15149",
  "oil.relief": "15131",
  "oil.spring": "15132",
  "oil.bypass": "15690",
  "oil.cooler": "15710",
  "oil.cover": "15721",
  "oil.filter": "15601",
  "oil.check": "15605A",
  // Japan 43-01, 41-01 and 43-03. Shared set codes deliberately resolve
  // to multiple targets instead of implying a single replacement part.
  "frontAxle.carrier": "41101A",
  "frontAxle.case": "41311",
  "frontAxle.ring": "41201T",
  "frontAxle.pinion": "41201T",
  "frontAxle.nose": "41211B",
  "frontAxle.tail": "41211A",
  "frontAxle.depthWasher": "41211C",
  "frontAxle.spacer": "41231F",
  "frontAxle.flange": "41204D",
  "frontAxle.flangeNut": "41204E",
  "frontAxle.deflector": "41252A",
  "frontAxle.slinger": "41214C",
  "frontAxle.seal": "41101D",
  "frontAxle.ringBolts": "41222B",
  "frontAxle.bearings": "41301N",
  "frontAxle.adjusters": "41315A",
  "frontAxle.adjustLock": "41316A",
  "frontAxle.caps": "41114B",
  "frontAxle.sides": "41331F",
  "frontAxle.pinWashers": "41351F",
  "frontAxle.sideWashers": "41361F",
  "frontAxle.spiders": "41341F",
  "frontAxle.pinShaft": "41342F",
  "frontAxle.spiderCross": "41371F",
  "frontAxle.fork": "41451A",
  "frontAxle.sleeve": "41453A",
  "frontAxle.actuator": "41450A",
  "rearDiff.housing": "41101",
  "rearDiff.case": "41302",
  "rearDiff.flange": "41204",
  "rearDiff.nut": "41204B",
  "rearDiff.seal": "41201C",
  "rearDiff.front": "41201B",
  "rearDiff.rear": "41201A",
  "rearDiff.spacer": "41231",
  "rearDiff.depth": "41201D",
  "rearDiff.pinion": "41201",
  "rearDiff.ring": "41201",
  "rearDiff.bolts": "41222A",
  "rearDiff.caps": "41114",
  "rearDiff.cones": "41301A",
  "rearDiff.cups": "41301A",
  "rearDiff.adjust": "41315",
  "rearDiff.plates": "41301B",
  "rearDiff.shaft": "41342",
  "rearDiff.spiders": "41341",
  "rearDiff.left": "41331",
  "rearDiff.right": "41331",
  "rearDiff.lsdSpider": "41371",
  "rearDiff.clutches": "41385",
  "hub.inner": "43510A",
  "hub.outer": "43510C",
  "hub.washer": "43510D",
  "hub.lock": "43521",
  "frontAxle.left": "43412",
  "frontAxle.right": "43411",
  "frontAxle.innerSeals": "43411D",
  "frontAxle.beam": "43110",
  "knuckle.bell": "43405",
  "knuckle.clips": "43411C",
  "hub.disc": "43512",
  "hub.cone": "43323",
  "hub.snap": "43510F",
  "hub.seal": "43510B",
  "hub.barrel": "43502",
  "hub.studs": "43502B",
  "hub.flange": "43421",
  "hub.cap": "43423",
  "hub.dial": "43509",
  "hub.clutch": "43530",
  "hub.adjust": "43521",
  "hub.tab": "43523",
  "engine.cover": "11201",
  "valvetrain.cam": "13511",
  "valvetrain.thrust": "13571",
  "valvetrain.bearings": "11802",
  "valvetrain.lifters": "13751",
  "valvetrain.shims": "13753",
  "valvetrain.retainers": "13741",
  "valvetrain.keepers": "13741A",
  "valvetrain.springs": "13711B",
  "valvetrain.seals": "13711A",
  "valvetrain.seats": "13711D",
  "valvetrain.guides": "11122 / 11126",
  "valvetrain.casting": "11101",
  "valvetrain.gasket": "11115",
  "valvetrain.bolts": "11101A",
  "valvetrain.inlet": "17111",
  "turbo.water": "16027 / 16028",
  "turbo.intake": "17113",
  "turbo.manifold": "17141",
  "turbo.oil": "15407",
  "turbo.drain": "15474A",
  "turbo.elbow": "17291",
  "turbo.shield": "17271 / 17272",
  "turbo.stay": "17293",
  "radiator.core": "16400",
  "radiator.cap": "16401",
  "radiator.reservoir": "16470",
  "radiator.upper": "16571",
  "radiator.lower": "16572",
  "radiator.inlet": "16321",
  "radiator.thermostat": "16331A",
  "radiator.fan": "16361",
  "radiator.water": "16100",
  "radiator.hub": "16210",
  "radiator.pulley": "16371",
  "injectors.nut": "23624",
  "injectors.nozzle": "23620",
  "injectors.needle": "23620",
  "injectors.clamp": "23695",
  "injectors.spring": "23618",
  "injectors.pin": "23619",
  "injectors.shim": "23631",
  "injectors.capsule": "23661",
  "injectors.seat": "11176",
  "injectors.holder": "23600",
  "pipes.leakage": "23760",
  "pipes.washers": "23627B",
  "pipes.tail": "23770B",
  "pipes.clamps": "23741 / 23742",
  "filter.can": "23303",
  "filter.head": "23301A",
  "filter.support": "23921",
  "filter.drainRing": "23322A",
  "filter.ring": "23338",
  "filter.drain": "23322",
  "filter.heater": "23910B",
  "tank.shell": "77100",
  "tank.screen": "77023",
  "tank.filler": "77011",
  "tank.plug": "77100A",
  "tank.seal": "77100B",
  "lines.clean": "22100A",
};
// Public examples are selected by component, never by garage data.
const photoExamples: Record<string, string> = {
  injectors: "23600-17010",
  "injectors.holder": "23600-17010",
  "injectors.clamp": "23695-17010",
  "injectors.nozzle": "23620-17010",
  pipes: "23761-17020",
  "pipes.leakage": "23761-17020",
  filter: "23303-64010",
  "filter.can": "23303-64010",
};
// Public reference links only. A diagram callout is not an order number.
// Never substitute an assembly, sibling seal or another supplier's SKU.
const sellerExamples = new Map([
  ["filter.can", { number: "23303-64010", contents: "Filter element",
    url: "https://yoshiparts.com/parts/toyota-2330364010" }],
  ["injectors.holder", { number: "23600-17010", contents: "Holder and nozzle set",
    url: "https://yoshiparts.com/parts/toyota-2360017010" }],
  ["injectors.nozzle", { number: "23620-17010", contents: "Nozzle assembly",
    url: "https://yoshiparts.com/parts/toyota-2362017010" }],
]);
function supplierExample(target: string) {
  const seller = sellerExamples.get(target);
  return seller?.number === photoExamples[target] ? seller : undefined;
}
function photoReference(group: Part, target: string) {
  const number = photoExamples[target];
  if (number)
    return {
      caption:
        number === "23600-17010" ? "Early holder example" : "Example only",
      label: "PartSouq · " + number,
      url: "https://partsouq.com/en/search/all?q=" + number.replace("-", ""),
    };
  if (["cabin", "grille", "bonnet", "chassis"].includes(group))
    return {
      caption: "80 Series overview",
      label: "Toyota · 80 Series history",
      url: "https://global.toyota/en/mobility/toyota-brand/features/landcruiser/history/evolution/station-wagon.html",
    };
}

export function catalogueReference(group: Part, part: string | null) {
  const example = group === "manual" ? "HDJ81V-RNMEX" : autoExample;
  const target = group + "." + part;
  const id =
    drivetrainGroup(group, part) ?? otherGroup[target] ?? catalogueGroup[group];
  const code =
    callout[target] ??
    (group === "bottom" && part && /^piston[1-6]$/.test(part)
      ? "13101"
      : undefined) ??
    (group === "valvetrain" && part && /^(intake|exhaust)[1-6]$/.test(part)
      ? part.startsWith("intake")
        ? "13711"
        : "13715"
      : undefined) ??
    (group === "pipes" && part && /^line[1-6]$/.test(part)
      ? "2370" + part.slice(-1)
      : undefined);
  return {
    label: id.slice(0, 2) + "-" + id.slice(2),
    code,
    example,
    photo: photoReference(group, part ? target : group),
    supplier: part ? supplierExample(target) : undefined,
    url:
      "https://www.toyodiy.com/parts/p_J_1992_TOYOTA_LAND+CRUISER_" +
      example +
      "_" +
      id +
      ".html",
  };
}
// Group 22-01, 1992 Japan selector. Each interval was checked separately
// for RNMEX and RNPEX. RNPGX starts in August. No forward extrapolation.
export function injectorCandidates(profile: Profile) {
  const interval = holderWindow(profile);
  if (!interval || profile.nozzle === "2") return;
  switch (interval[0]) {
    case "1990-01":
      return {
        holder: "23600-17010",
        capsule: "23661-17010",
        seat: "11176-17010",
      };
    case "1992-08":
      return {
        holder: "23600-17030",
        capsule: "23661-17030",
        seat: "11176-17020",
      };
    case "1992-10":
      return {
        holder: "23600-17031",
        capsule: "23661-17031",
        seat: "11176-17020",
      };
  }
}

// Toyota Japan group 52-51. These are catalogue examples, not a VIN lookup.
const supportNumbers: Record<string, string> = {
  frontBolt: "90109-10139",
  three: "52205-60010",
  threeLow: "52206-60010",
  four: "52205-60010",
  fourLow: "52206-60010",
  rearR: "52241-60020",
  rearL: "52242-60010",
  end: "52209-60050",
};
export function mountCandidate(p: Profile, id: string) {
  const month = p.month;
  if (
    p.bodyLift === "1" ||
    p.chassis === "0" ||
    p.chassis === "2" ||
    (p.model && p.model !== "1") ||
    p.market === "0" ||
    p.transmission === "0" ||
    p.engine === "1"
  )
    return "Verify the installed support and matching frame catalogue. The Japanese HDJ81V-RNPEX example may differ.";
  if (
    !(id in supportNumbers) &&
    !["front", "twoUpper", "twoLeft", "twoRight"].includes(id)
  )
    return "Illustrative joint section. Confirm hardware, stack and torque in the matching body repair information.";
  if (
    !month ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
    month < "1990-01" ||
    month > "1997-12"
  )
    return "For the HDJ81V-RNPEX example, select a production month from Jan 1990 through Dec 1997 in Variants.";
  const early = month < "1991-11";
  let number = supportNumbers[id];
  if (id === "front") number = early ? "52201-60020" : "52201-60021";
  if (id === "twoUpper") number = early ? "52203-60041" : "52203-60042";
  if (id === "twoRight" || id === "twoLeft") {
    if (id === "twoLeft" && month >= "1992-01")
      return "No verified left-side number here for this month. Do not substitute the right-side cushion.";
    number = early
      ? "52204-60041"
      : month < "1992-01"
        ? "52204-60042"
        : month < "1992-08"
          ? "52204-60060"
          : "52204-60061";
  }
  return (
    "HDJ81V-RNPEX · " +
    month +
    " · " +
    number +
    " · Japan catalogue example only. Verify the full frame and installed support before ordering."
  );
}

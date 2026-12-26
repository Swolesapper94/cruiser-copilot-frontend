import type { Part } from "./parts";
import { holderWindow, type Profile } from "./fuelBook";

// Fixed, public Japan example. Never pass the owner's identifiers, actual
// frame, selected equipment or record values to a third-party catalogue.
const autoExample = "HDJ81V-RNPEX";
export const catalogueGroup: Record<Part, string> = {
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
  battery: "8201",
  starter: "1904",
  alternator: "1903",
  glow: "1901",
  radiator: "1603",
  chassis: "5151",
  brakes: "4705",
  steering: "4505",
  wheels: "4103",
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
  "frontAxle.left": "43412",
  "frontAxle.right": "43411",
  "frontAxle.innerSeals": "43411D",
  "frontAxle.beam": "43110",
  "knuckle.bell": "43405",
  "knuckle.clips": "43411C",
  "hub.disc": "43512",
  "hub.cone": "43323",
  "hub.snap": "43510F",
  "hub.seal": "43510A",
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
  const id = otherGroup[target] ?? catalogueGroup[group];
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

import type { Part } from "./parts";
import { holderWindow, type Profile } from "./fuelBook";

// Fixed, public Japan example. Never pass the owner's identifiers, actual
// frame, selected equipment or record values to a third-party catalogue.
const example = "HDJ81V-RNPEX";
export const catalogueGroup: Record<Part, string> = {
  engine: "1104",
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
  gearbox: "3503",
  axles: "4301",
  cabin: "6153",
  grille: "5351",
  bonnet: "5353",
};
const otherGroup: Record<string, string> = {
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
  const target = group + "." + part;
  const id = otherGroup[target] ?? catalogueGroup[group];
  const code =
    callout[target] ??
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

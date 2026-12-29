// All data below is public, in millimetres. A reference is a comparison
// selection only. It must never populate a garage record or diagnostic profile.
const uk = "https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/";
const jp = "https://www.drom.ru/catalog/toyota/land_cruiser/";
const lineage =
  "https://www.toyota-global.com/company/history_of_toyota/75years/vehicle_lineage/car/id60013935/";
export const wheelbase = 2850;
export type Elevation = "side" | "front" | "rear";
export const elevations: Elevation[] = ["side", "front", "rear"];
export type BodyReference = {
  label: string;
  engine: string;
  length: number;
  width: number;
  height: number;
  frontTrack: number;
  rearTrack: number;
  frontOverhang: number;
  // Locations marked as estimated close the envelope using a UK front station.
  stationBasis: "published" | "estimated";
  trackBasis: "published" | "catalogue" | "estimated";
  tyre: string;
  diameter: number;
  section: number;
  rim: number;
  wheel: "steel" | "alloy";
  optionalAlloy?: boolean;
  source: string;
  url: string;
  note: string;
  spare?: boolean;
  facelift?: boolean;
  secondary?: { source: string; url: string };
};
const early = { frontTrack: 1575, rearTrack: 1580, frontOverhang: 790 };
const late = { frontTrack: 1595, rearTrack: 1600, frontOverhang: 810 };
const sixteen = {
  wheel: "alloy" as const,
  tyre: "275/70 R16",
  diameter: 16 * 25.4 + 2 * 275 * 0.7,
  section: 275,
  rim: 16 * 25.4,
};
const japan15 = {
  tyre: "31 × 10.50 R15",
  diameter: 31 * 25.4,
  section: 10.5 * 25.4,
  rim: 15 * 25.4,
};
const jdm =
  "Overhang split estimated using the UK front station. Check the bumper and spare carrier.";
const references = {
  jp89: {
    ...early,
    ...japan15,
    wheel: "steel",
    optionalAlloy: true,
    label: "HDJ81V · Japan VX · 1989",
    engine: "1HD-T",
    length: 4820,
    width: 1900,
    height: 1900,
    stationBasis: "estimated",
    trackBasis: "catalogue",
    source: "Toyota Japan · S-HDJ81V-RNMEX",
    url: lineage,
    secondary: { source: "Drom · track and tyre", url: jp + "40319/" },
    note: jdm,
  },
  jp91vx: {
    ...early,
    ...japan15,
    wheel: "steel",
    optionalAlloy: true,
    label: "HDJ81V · Japan VX · Aug 1991–Jul 1992",
    engine: "1HD-T",
    length: 4820,
    width: 1900,
    height: 1900,
    stationBasis: "estimated",
    trackBasis: "catalogue",
    source: "Drom · S-HDJ81V VX · 4-speed automatic",
    url: jp + "40309/",
    note: "Period comparison for January 1992. The catalog does not establish this truck’s trim, hinges or panel dimensions. " + jdm,
  },
  jp91: {
    ...early,
    ...japan15,
    wheel: "alloy",
    label: "HDJ81V · Japan VX Limited · 08/91–07/92",
    engine: "1HD-T",
    length: 4820,
    width: 1900,
    height: 1900,
    stationBasis: "estimated",
    trackBasis: "catalogue",
    source: "Drom · without carrier",
    url: jp + "40311/",
    secondary: { source: "Drom · rear spare version", url: jp + "40310/" },
    note: "The matching rear spare version is 150 mm longer. " + jdm,
  },
  jp91spare: {
    ...early,
    ...japan15,
    wheel: "alloy",
    label: "HDJ81V · Japan VX Limited · 08/91–07/92",
    engine: "1HD-T",
    length: 4970,
    width: 1900,
    height: 1900,
    stationBasis: "estimated",
    trackBasis: "catalogue",
    spare: true,
    source: "Drom · rear spare version",
    url: jp + "40310/",
    secondary: { source: "Drom · without carrier", url: jp + "40311/" },
    note: "January 1992 reference. Verify grade, carrier and fitted wheels on the truck. The carrier adds 150 mm at the rear. Carrier shape and overhang split are estimates.",
  },
  jp92: {
    ...late,
    ...sixteen,
    optionalAlloy: true,
    label: "HDJ81V · Japan VX · Aug 1992",
    engine: "1HD-T",
    length: 4820,
    width: 1930,
    height: 1860,
    stationBasis: "estimated",
    trackBasis: "catalogue",
    source: "Drom · S-HDJ81V VX automatic",
    url: jp + "40295/",
    secondary: { source: "Drom · VX manual", url: jp + "40294/" },
    note: jdm,
  },
  jp95: {
    ...late,
    ...sixteen,
    optionalAlloy: true,
    label: "HDJ81V · Japan VX · 1995",
    engine: "1HD-FT",
    length: 4820,
    width: 1930,
    height: 1860,
    stationBasis: "estimated",
    trackBasis: "catalogue",
    source: "Drom · KC-HDJ81V VX",
    url: jp + "118321/",
    note: jdm + " Later engine shown for body comparison only.",
    facelift: true,
  },
  uk90: {
    ...early,
    label: "HDJ80 · UK VX · 1990",
    engine: "1HD-T",
    length: 4780,
    width: 1900,
    height: 1890,
    stationBasis: "published",
    trackBasis: "published",
    wheel: "steel",
    tyre: "265/75 R15",
    diameter: 15 * 25.4 + 2 * 265 * 0.75,
    section: 265,
    rim: 15 * 25.4,
    source: "Toyota UK · launch pack, pp. 9, 11",
    url: uk + "Land-Cruiser-VX-UK-launch-pack-1990.pdf#page=9",
    note: "Launch reference with 15-inch steel wheels. Both overhangs and tracks are published.",
  },
  uk92: {
    ...late,
    ...sixteen,
    label: "HDJ80 · UK VX · 1992",
    engine: "1HD-T",
    length: 4780,
    width: 1900,
    height: 1890,
    stationBasis: "published",
    trackBasis: "published",
    source: "Toyota UK · update, pp. 14, 16",
    url: uk + "Land-Cruiser-VX-midlife-change-pack-1992.pdf#page=14",
    note: "16-inch alloy wheel reference. The front overhang grew by 20 mm and the rear shortened by 20 mm.",
  },
  uk95: {
    ...late,
    ...sixteen,
    label: "HDJ80 · UK VX / GS diesel · 1995",
    engine: "1HD-FT",
    length: 4820,
    width: 1930,
    height: 1890,
    stationBasis: "estimated",
    trackBasis: "estimated",
    facelift: true,
    source: "Toyota UK · VX and GS, p. 5",
    url: uk + "Land-Cruiser-VX-MC-GS-UK-launch-info.pdf#page=5",
    note: "1995 overall size. Wheelbase, track and front station carried over from 1992 for illustration. Later diesel shown for body comparison only.",
  },
} satisfies Record<string, BodyReference>;
export type BodyKey = keyof typeof references;
export const bodies: Record<BodyKey, BodyReference> = references;
export const bodyKeys = Object.keys(bodies) as BodyKey[];
export const defaultBody: BodyKey = "jp91spare";
export function readBody(key?: string): BodyKey {
  return bodyKeys.find((k) => k === key) ?? defaultBody;
}
export function readElevation(value?: string) {
  return elevations.find((k) => k === value);
}
export function stations(b: BodyReference) {
  const axle = wheelbase / 2000,
    nose = -axle - b.frontOverhang / 1000,
    tail = nose + b.length / 1000;
  return {
    axle,
    nose,
    tail,
    bumper: tail - (b.spare ? 0.15 : 0),
    height: b.height / 1000,
    halfWidth: b.width / 2000,
    radius: b.diameter / 2000,
  };
}

// All dimensions, including fitted mesh bounds, start in mm. Never round-trip
// a displayed inch value through a second conversion.
export const distanceLabel = (mm: number, inches: boolean) =>
  inches ? (mm / 25.4).toFixed(2) : String(Math.round(mm));
export const sizeLabel = (values: number[], inches: boolean) =>
  values.map(v => distanceLabel(v, inches)).join(" × ") + (inches ? " in" : " mm");

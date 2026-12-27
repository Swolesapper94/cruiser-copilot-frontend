import type { Sheet } from "./catalogReview";
import { period } from "./fitmentReview";
import type { Profile } from "../explorer/fuelBook";
import { linkedEquipment } from "../explorer/fuelBook";

import {
  filterView,
  tankView,
  tubesView,
  assemblyView,
  pumpView,
  controlView,
  part,
  context,
  pointer,
  type FuelSite,
  type SiteIndex,
  type PickSite,
} from "./siteNotes";
import { pumpPlates } from "./pumpSites";
export * from "./siteNotes";
const head =
  "Confirm head marking, heater provision and banjo or hose arrangement. The primer is part of the head view.";
const heated =
  "Heated head only. Confirm the unit, lead and switching arrangement. The HDJ80 relay layout cannot establish HDJ81 wiring.";
const filter: SiteIndex = {
  "2202": pointer("To pump inlet", "lines.clean", assemblyView, "22100A"),
  "23301A": [
    part(
      "Heated head",
      "filter.head filter.heater filter.primer",
      head,
      "heater:0",
    ),
    part("Standard head", "filter.head filter.primer", head, "heater:1"),
  ],
  "23303": part(
    "Spin-on filter element",
    "filter.can filter.gasket filter.media",
    "One service element. Upper gasket seats against the head. Pleats are explanatory internals, not another replacement line.",
  ),
  "23322": part(
    "Water drain cock",
    "filter.drain filter.switch",
    "Check seat and closure. Draining does not automatically require a new cock.",
  ),
  "23322A": part(
    "Drain plug O-ring",
    "filter.drainRing filter.drain",
    "Seals the small plug at the switch base. Separate from the larger switch seal.",
  ),
  "23338": part(
    "Warning switch O-ring",
    "filter.ring filter.switch filter.can",
    "One new O-ring for the transferred switch under FU-4. Verify element kit contents first.",
  ),
  "23347": part(
    "Heater lead retainer",
    "filter.heaterClip filter.heater",
    heated,
    "heater:0",
  ),
  "23910B": part(
    "Heater and vacuum switch",
    "filter.heater filter.vacuum",
    heated,
    "heater:0",
  ),
  "23921": part(
    "Head support",
    "filter.support filter.supportBolts filter.headNuts",
    "Two stud connections to head, three bracket bolts shown. Check the May changeover independently.",
  ),
  "7751": pointer("Inlet from frame", "lines.inlet", tubesView, "77241K"),
  "8401": pointer("Warning switch lead", "filter.switch filter.connector"),
  h1: part(
    "Head nuts · pair",
    "filter.headNuts filter.support",
    "Two shown on support studs. Not disturbed for element replacement.",
  ),
  h2: part(
    "Support mounting bolts",
    "filter.supportBolts filter.support",
    "Three shown at the vehicle interface. Confirm thread, length and reuse independently.",
  ),
  h3: [
    context(
      "Retainer screw",
      "filter.heaterClip",
      "Single illustrated retainer position. Separate from the two heater screws.",
      "heater:0",
    ),
    part(
      "Heater screws · pair",
      "filter.heaterScrews filter.heater",
      "Two shown at the heater. No torque or reuse inferred.",
      "heater:0",
    ),
  ],
};
const tubeSupport =
  "Check pipe support location, chafing and isolation. Locations in 3D are schematic.";
const vent = (name: string) =>
  context(
    name,
    "tank.breather tank.valve",
    "Separate vent branch shown above the frame tubes. Verify the fitted route and end fittings.",
  );
const rearClips =
  "Two end clips shown on this hose. Confirm its diameter and original spring clip style.";
const tubes: SiteIndex = {
  "2201": pointer(
    "From injector leakage pipe",
    "pipes.returnPipe",
    "2201-0002",
    "23770",
  ),
  "2302": pointer("To filter inlet", "filter.head", filterView, "23301A", 1),
  "77026A": vent("Upper tube support"),
  "77241K": part(
    "Filter inlet hose",
    "lines.inlet lines.main filter.head",
    "Suction joint. Identify the filter end separately from the return hose.",
  ),
  "77251B": part(
    "Frame tube assembly",
    "lines.main lines.return lines.saddles",
    "Supply and return share an assembly. January overlaps two printed rows. Verify a frame break or markings. Count the assembly once.",
  ),
  "77251D": part(
    "Tank supply connection",
    "lines.feedCoupler lines.main tank.pickup",
    "Upper rear hose on the feed route. Verify the actual port and routing at the truck.",
  ),
  "77254B": vent("Outer vent hose"),
  "77255F": part(
    "Tank return connection",
    "lines.returnCoupler lines.return tank.pickup",
    "Lower rear hose on the return route. Check the installed routing independently of the upper vent branch.",
  ),
  "77263A": vent("Tank vent connection"),
  "77277A": part(
    "Front return hose",
    "lines.frontReturn pipes.returnPipe lines.return",
    "Joins the engine return pipe to the frame. The August hose changeover is independent of the June pipe changeover.",
  ),
  "77281": context("Forward tube bracket", "lines.saddles", tubeSupport),
  "77701T": vent("Upper vent fitting"),
  "77701U": vent("Vent link hose"),
  h1: vent("Vent support bolts · two shown"),
  h2: context("Frame tube nuts · seven shown", "lines.saddles", tubeSupport),
  h3: vent("Vent fitting clamp"),
  h4: [
    part("Filter inlet clips", "lines.clips lines.inlet", rearClips),
    part("Tank feed hose clips", "lines.clips lines.feedCoupler", rearClips),
  ],
  h5: vent("Vent end insert"),
  h6: vent("Vent clip fixing"),
  h7: context("Front bracket bolt", "lines.saddles", tubeSupport),
  h8: vent("Vent fitting nut"),
  h9: [
    part(
      "Rear return hose clips",
      "lines.returnClips lines.returnCoupler",
      rearClips,
    ),
    vent("Inner vent hose clips"),
    vent("Intermediate vent clips"),
    vent("Outer vent clip"),
  ],
  h10: part(
    "Front return clips",
    "lines.returnClips lines.frontReturn",
    rearClips,
  ),
};
const alternate = (title: string) =>
  context(
    title,
    "",
    "Shared illustration. This branch references another pump arrangement. Do not infer an in-tank pump on this diesel.",
    "other",
  );
const neck = (title: string) =>
  context(
    title,
    "tank.filler",
    "Filler equipment. Confirm neck, hose and body interface independently of engine fuel lines.",
  );
const door = (title: string) =>
  context(
    title,
    "tank.cap",
    "Filler access hardware. Verify body, trim and date. Cap is shown for orientation only.",
  );
const support = (title: string) =>
  context(
    title,
    "tank.straps tank.shell",
    "Inspect strap and mounting stack. No side substitution, reuse or tightening rule inferred.",
  );
const pad = (title: string) =>
  context(
    title,
    "tank.pads",
    "Preserve the position shown on the shell. Verify shape and dimensions on the actual tank.",
  );
const before = (title: string) =>
  context(
    title,
    "tank.cap",
    "Earlier inset ends in the baseline month. Confirm the fitted neck and lid.",
    "early",
  );
const flange =
  "The HDJ81 inset shows eight screws on the pickup flange. Retain the original hole pattern. The sender is separate.";
const tank: SiteIndex = {
  "2211": [
    alternate("Other pump branch"),
    alternate("Other supply connection"),
    alternate("Other pump inset"),
  ],
  "58347": context(
    "Upper cover",
    "tank.shell",
    "Check access panel and mounting holes.",
  ),
  "77011": context(
    "Filler-side tank fitting",
    "tank.shell tank.filler",
    "Match the lower filler connection and its own seal. Do not confuse this with the pickup flange.",
  ),
  "77017B": context(
    "Diesel tank tube set",
    "tank.pickup tank.screen",
    "The HDJ81 inset groups the strainer and flange here. The index calls this a vent tube. Verify both hose ports before assigning flow. " +
      flange,
  ),
  "77018E": context(
    "Upper connection and hose",
    "tank.breather",
    "Trace the upper line separately from the pickup.",
  ),
  "77023": part(
    "Pickup strainer",
    "tank.screen tank.pickup",
    "Inspect the screen on the suction branch. Check inclusion in the pickup set.",
  ),
  "77035": door("Release cable"),
  "77037": door("Release end"),
  "77051": door("Release handle"),
  "77100": part(
    "Main fuel tank",
    "tank.shell tank.plug tank.seal",
    "Confirm tank configuration and added plumbing. The optional sub-tank is independent.",
  ),
  "77100A": part(
    "Main drain plug",
    "tank.plug tank.seal",
    "Do not transfer service evidence to the sub-tank.",
  ),
  "77100B": part(
    "Main drain gasket",
    "tank.seal tank.plug",
    "Main plug joint only. Confirm the replacement specification.",
  ),
  "77169A": [
    alternate("Alternate pump flange seal"),
    part("Pickup flange gasket", "tank.pickupSeal tank.pickup", flange),
  ],
  "77178": context(
    "Filler-side flange gasket",
    "tank.shell tank.filler",
    "Independent of the pickup and sender gaskets.",
  ),
  "77179A": context(
    "Upper connection seal",
    "tank.breather",
    "Verify the upper connection type.",
  ),
  "77201": part(
    "Filler neck",
    "tank.filler tank.cap",
    "January overlap. Confirm neck, cap and hose interfaces as a set.",
  ),
  "77201A": neck("Main filler connector"),
  "77201B": neck("Parallel filler hose"),
  "77277R": neck("Neck side support"),
  "77290": neck("Body opening plate"),
  "77293A": neck("Neck surround"),
  "77310A": [
    before("Earlier cap assembly"),
    part(
      "Filler cap assembly",
      "tank.cap tank.filler",
      "Confirm the neck revision first. Cap body and included seal are a single review.",
    ),
  ],
  "77316": [before("Earlier cap seal"), door("Cap seal")],
  "77350": door("Fuel door"),
  "77366": door("Lower door hardware"),
  "77377": door("Hinge hardware"),
  "77378A": door("Door cushion"),
  "77380": context(
    "Upper shell fitting",
    "tank.shell",
    "Confirm port function and connection.",
  ),
  "77391": neck("Neck retaining ring"),
  "77399": door("Fuel door latch"),
  "77601B": support("First strap end"),
  "77602B": support("Second strap end"),
  "77603B": support("First tank band"),
  "77604B": support("Second tank band"),
  "77606": part(
    "Tank guard",
    "tank.guard tank.shell",
    "Confirm guard and support style, including the August revision.",
  ),
  "77642A": support("Guard side support"),
  "77651A": pad("Outer lower cushion"),
  "77652A": pad("Outer upper cushion"),
  "77653A": pad("Inner upper cushion"),
  "77656A": [pad("Cushion · first station"), pad("Cushion · second station")],
  "77658": pad("Upper isolation strip"),
  "8401": [
    alternate("Alternate sender reference"),
    pointer("Main level sender", "tank.sender tank.flange"),
  ],
  h1: support("Strap joint bolts · two shown"),
  h2: neck("Tank flange screws · four shown"),
  h3: neck("Neck surround screws · four shown"),
  h4: door("Hinge screws · two shown"),
  h5: [
    alternate("Alternate flange screws"),
    context(
      "Upper flange screws",
      "tank.shell",
      "Confirm the illustrated station on the truck.",
    ),
    part("Diesel pickup screws", "tank.pickupScrews tank.pickup", flange),
  ],
  h6: neck("Side support bolts · three shown"),
  h7: door("Door nut"),
  h8: support("Side support nuts · three shown"),
  h9: door("Release fixing"),
  h10: neck("Body plate fasteners · four shown"),
  h11: neck("Neck support fasteners · two shown"),
  h12: alternate("Alternate hollow bolt"),
  h13: [
    alternate("Alternate lower gasket"),
    alternate("Alternate upper gasket"),
  ],
  h14: [neck("Main connector · tank clip"), neck("Main connector · neck clip")],
  h15: vent("Upper connection clamp"),
  h16: door("Release cable clip"),
  h17: vent("Upper hose clip"),
  h18: [neck("Parallel hose · tank clip"), neck("Parallel hose · neck clip")],
  h19: neck("Neck fixings · two shown"),
  h20: [support("First band fixings"), support("Second band fixings")],
  h21: before("Earlier cap fixings"),
  h22: door("Handle screws · two shown"),
};
const plates: Record<string, SiteIndex> = {
  ...pumpPlates,
  [filterView]: filter,
  [tankView]: tank,
  [tubesView]: tubes,
};
export function reviewedSite(sheet: Sheet, code: string, box: number) {
  const notes = plates[sheet.id];
  if (!notes || sheet.archived || !Number.isInteger(box) || box < 0) return;
  const row = sheet.rows.find((x) => x.code === code);
  if (!row?.rectangles[box]) return;
  // Numeric hardware stays in the private edition. Bind its printed code to
  // the reviewed slot within that immutable sheet, never across sheets.
  const key =
    code.length === 10
      ? "h" + (1 + sheet.rows.filter((c) => c.code.length === 10).indexOf(row))
      : code;
  const site = notes[key];
  return Array.isArray(site) ? site[box] : box === 0 ? site : undefined;
}
export function screenSite(note: FuelSite, profile: Profile, changed = false) {
  const hold = (label: string) => ({ label, excluded: true });
  if (changed) return hold("Modified hardware · verify the installed routing");
  if (note.condition === "other")
    return hold("Alternate arrangement · excluded");
  if (note.condition === "early")
    return hold("Boundary inset · confirm revision");
  if (note.condition) {
    const [key, wanted] = note.condition.split(":");
    const v = profile[key as keyof Profile];
    if (v && v !== wanted) return hold("Outside selected equipment");
  }
  if (note.targets.some((t) => !linkedEquipment(profile, t)))
    return hold("Equipment conflict");
  if (note.condition && !profile[note.condition.split(":")[0] as keyof Profile])
    return {
      label: "Equipment unknown · compare alternatives",
      excluded: false,
    };
  return { label: "Reference only · verify installation", excluded: false };
}
export function siteGate(note: FuelSite, profile: Profile, changed = false) {
  return screenSite(note, profile, changed).label;
}
export function changedInterface(
  d: string,
  site: FuelSite,
  profile: Profile,
  modified: boolean,
) {
  const affectsHead =
    d === filterView ||
    site.targets.some(
      (t) => t === "lines.clean" || t === "lines.inlet" || t === "filter.head",
    );
  const affectsTank = d === tankView || d === tubesView;
  return (
    (modified && affectsHead) ||
    (affectsTank && (profile.tanks === "2" || profile.tanks === "1"))
  );
}
export function headBoxes(profile: Profile) {
  return profile.heater === "0" ? [0] : profile.heater === "1" ? [1] : [0, 1];
}
export function dateGate(site: FuelSite, month: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return "excluded";
  if ((site.until && month > site.until) || (site.from && month < site.from))
    return "excluded";
  if (month === site.until || month === site.from) return "boundary";
  return "in-period";
}
export function reviewAlternatives(
  sheet: Sheet,
  code: string,
  box: number,
  month: string,
  profile: Profile = {},
) {
  const row = sheet.rows.find((r) => r.code === code);
  const site = reviewedSite(sheet, code, box);
  if (
    !site ||
    !row ||
    site.scope === "pointer" ||
    screenSite(site, profile, changedInterface(sheet.id, site, profile, false))
      .excluded ||
    dateGate(site, month) === "excluded"
  )
    return [];
  return row.candidates.filter((r) => {
    const interval = period(r, month);
    if (interval !== "In period" && interval !== "Boundary") return false;
    if (profile.transmission === "0" && /\bATM\b/.test(r.application))
      return false;
    if (profile.transmission === "1" && /\bMTM\b/.test(r.application))
      return false;
    // The manual bracket inset has no supporting manual-specific part row.
    if (site.condition === "transmission:0" && r.application.includes("ATM"))
      return false;
    const stations = Array.from(r.application.matchAll(/NO\.(\d+)/g), (m) =>
      Number(m[1]),
    );
    if (site.station && stations.length && !stations.includes(site.station))
      return false;
    // The heated branch has an explicit Japanese heater notation. Non-marked
    // rows are left provisional even when comparing the standard view.
    if (sheet.id === filterView && code === "23301A")
      return (box === 0) === r.application.includes("ヒ-タ");
    return true;
  });
}
export type WorkLine = {
  label: string;
  site: PickSite;
  basis: string;
  quantity?: number;
  review: string;
};
const line = (
  label: string,
  id: string,
  code: string,
  basis: string,
  review: string,
  quantity?: number,
  box = 0,
): WorkLine => ({ label, site: { id, code, box }, basis, review, quantity });
const injector = "2201-0002";
export const circuits: Record<string, WorkLine[]> = {
  "Pump internals": [
    line(
      "Identity and drive",
      assemblyView,
      "22100",
      "A2 · installation",
      "Check the pump plate, revision and suffix, voltage and linkage. Preserve the factory candidate and fitted evidence separately.",
    ),
    line(
      "Feed pump",
      pumpView,
      "22505",
      "FU-45, 49, 76",
      "Inspect liner, rotor, four blades and cover. Compare housing pressure only at the matching stand condition.",
    ),
    line(
      "Roller ring",
      pumpView,
      "22108A",
      "FU-43, 48, 51",
      "Retain roller, washer and original position together. Trace the slide pin to the sub-piston.",
    ),
    line(
      "Face cam",
      pumpView,
      "22130",
      "FU-42, 56",
      "Coupling drives the cam over the ring. The foot shim sets a different clearance from the spring shims.",
    ),
    line(
      "Head and plunger",
      pumpView,
      "22140",
      "FU-41–42, 47, 57",
      "Keep plunger, spill ring and head matched. Review spring guides, plates and both shim families separately.",
    ),
    line(
      "Delivery valves",
      pumpView,
      "22104",
      "FU-41, 46, 58",
      "Six stations A–F. Preserve each matched pair. Compare the early snubber with the later holder by date. Never equate port letters to cylinders.",
      6,
    ),
    line(
      "Governor",
      pumpView,
      "22741",
      "FU-39, 58",
      "Check flyweights and sleeve. Preserve both washer positions. Look up calibration by full pump ID.",
    ),
    line(
      "Boost control",
      controlView,
      "22542",
      "FU-38, 65–66, 78",
      "Isolate cover, diaphragm, spring, guide and pin. Do not use the altitude bellows procedure.",
    ),
    line(
      "Hydraulic timer",
      pumpView,
      "22654",
      "FU-44, 51–52, 77",
      "Follow the early piston, sub-piston and return spring. Check the revision and both covers.",
    ),
    line(
      "Optional cold advance",
      pumpView,
      "22790",
      "FU-68–69, 90–91",
      "Verify ACSD independently of PCS, transmission and idle-up linkage.",
    ),
    line(
      "Cutoff assembly",
      pumpView,
      "22390A",
      "FU-32, 48",
      "Separate the coil, valve and spring. Check the strainer and seal. Verify rated voltage before testing.",
    ),
  ],
  "Filter service": [
    line(
      "Warning connector",
      filterView,
      "8401",
      "Disconnect and reconnect",
      "RM172E FU-4 step 1 and FU-5 step 5. Verify switch lead and latch before disturbing the filter.",
    ),
    line(
      "Drain cock",
      filterView,
      "23322",
      "Drain point",
      "FU-4 step 2. Controlled collection. Opening a drain does not establish a replacement.",
    ),
    line(
      "Element and upper gasket",
      filterView,
      "23303",
      "One serviced head",
      "FU-4 step 3A and FU-5 step 3D. Check the offered kit, seating face and gasket. Exclude internal media and duplicate gaskets.",
      1,
    ),
    line(
      "Switch seal",
      filterView,
      "23338",
      "Per transferred switch",
      "FU-4 steps 3B–C. New O-ring. Check inclusion before an additional order. Transfer the warning switch separately.",
      1,
    ),
    line(
      "Drain seal",
      filterView,
      "23322A",
      "Inspect separately",
      "No automatic renewal inferred for the drain seal. Do not substitute the switch O-ring.",
    ),
    line(
      "Primer and head",
      filterView,
      "23301A",
      "Retained assembly",
      "FU-5 steps 4–6. Prime, reconnect, verify leak-free operation. Head, support, heater and return hardware stay outside the element list.",
      undefined,
      1,
    ),
  ],
  Feed: [
    line(
      "Diesel pickup",
      tankView,
      "77017B",
      "Main tank",
      "Check screen and flange in the diesel inset. Resolve auxiliary plumbing separately.",
    ),
    line(
      "Strainer",
      tankView,
      "77023",
      "Inside pickup set",
      "Check for restriction. Do not count it again if supplied with the pickup.",
    ),
    line(
      "Supply hose",
      tubesView,
      "77251D",
      "Rear flexible joint",
      "Inspect end clips and hose condition.",
    ),
    line(
      "Frame tubes",
      tubesView,
      "77251B",
      "Shared assembly",
      "Check the printed date overlap and mounting pattern.",
    ),
    line(
      "Filter inlet",
      tubesView,
      "77241K",
      "Front flexible joint",
      "Verify corresponding 23301A head and suction seal.",
    ),
    line(
      "Filter element",
      filterView,
      "23303",
      "Through the head",
      "Review the separate element operation for seals.",
    ),
    line(
      "Pump supply",
      assemblyView,
      "22100A",
      "Clean side",
      "Confirm inlet orientation. Never interchange the metered overflow fitting.",
    ),
  ],
  Return: [
    line(
      "Leakage manifold",
      injector,
      "23760",
      "Shared by six holders",
      "One common pipe. Six banjos and twelve gaskets if removed under FU-16 and FU-26. The filter job does not disturb these.",
      1,
    ),
    line(
      "Leakage hose",
      injector,
      "23770B",
      "Common outlet",
      "Two illustrated clips. Verify current hose and length.",
    ),
    line(
      "Engine return",
      injector,
      "23770",
      "Separate pipe",
      "Check the June changeover independently. Verify the pump overflow branch and actual junction on the truck.",
    ),
    line(
      "Front return hose",
      tubesView,
      "77277A",
      "Front junction",
      "Distinct from the short leakage hose. Confirm the August hose changeover independently.",
    ),
    line(
      "Frame tubes",
      tubesView,
      "77251B",
      "Same assembly as feed",
      "One assembly across both traces. Preserve both January rows.",
      1,
    ),
    line(
      "Rear return hose",
      tubesView,
      "77255F",
      "Tank connection",
      "Confirm the return port. Keep the upper vent circuit separate.",
    ),
    line(
      "Tank connection",
      tankView,
      "77017B",
      "Main tank",
      "Identify both tube ends on the fitted pickup. Tank options cannot be assigned from this diagram.",
    ),
  ],
};
export function uniqueSites(lines: WorkLine[]) {
  return [
    ...new Map(
      lines.map((l) => [l.site.id + "/" + l.site.code + "/" + l.site.box, l]),
    ).values(),
  ];
}

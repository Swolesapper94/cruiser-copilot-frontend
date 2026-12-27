import {
  part,
  context,
  pointer,
  assemblyView,
  filterView,
  pumpView,
  controlView,
  type FuelSite,
  type SiteIndex,
} from "./siteNotes";
import graph from "../explorer/vehicle.json";

// Only use a mesh-level link where the drawing and RM172E identify
// the same feature. Context anchors lead to a neighbouring assembly.
function feature(id: string, title?: string, note?: string): FuelSite {
  const d = graph.pumpDetails.find((x) => x.id === id);
  if (!d) throw new Error("Missing pump detail " + id);
  return {
    ...part(
      title ?? d.name,
      "pump." + d.parent,
      note ?? d.role,
      d.parent === "acsd" ? "acsd:0" : undefined,
    ),
    feature: id,
    source: d.source,
  };
}
function station(s: FuelSite, n: number) {
  return { ...s, station: n };
}
const first = (s: FuelSite) => ({ ...s, until: "1992-08" });
const later = (s: FuelSite) => ({ ...s, from: "1992-08" });
const auto = "transmission:1";
const confirm =
  "Confirm the installed hardware against the full pump number and suffix. Keep the original stations separate.";
const bench =
  "Selection requires the matched stand sheet and measurements. Keep original grades and positions recorded.";
const nearby = (a: string, title: string, note = confirm, rule?: string) =>
  context(title, "pump." + a, note, rule);
const gov = (t: string, n = confirm, c?: string) => nearby("governor", t, n, c);
const timing = (t: string, n = confirm) => nearby("timer", t, n);
const boost = (t: string, n = confirm) => nearby("boost", t, n);
const head = (t: string, n = confirm) => nearby("head", t, n);
const cold = (t: string) =>
  nearby(
    "acsd",
    t,
    "Only for a verified cold-start installation. Trace coolant ports and linkage separately.",
    "acsd:0",
  );
const clamp = (name: string, n: number) =>
  station(
    part(
      name,
      "pipes.clamps",
      "Confirm line routing, paired support and isolators before identifying clamp hardware.",
    ),
    n,
  );
const joint = (name: string) =>
  context(
    name,
    "pipes.clamps",
    "Drawing station only. Do not add repeated callouts as independent kits.",
  );
const stay = (t: string) =>
  nearby(
    "body",
    t,
    "Check the rear stay, its support and pump flange separately. RM172E FU-92–94.",
  );
const supply = (t: string) =>
  part(
    t,
    "lines.clean lines.union",
    "Trace the filter outlet to the pump inlet. Check both ends and clips.",
  );
const high: SiteIndex = {
  "22100": {
    ...part(
      "Pump assembly",
      "pump pump.body",
      "January comparison requires the complete automatic application. Verify the actual pump tag, revision, electrical equipment and service history first.",
      auto,
    ),
    jump: { id: pumpView, code: "22101", box: 0 },
  },
  "22100A": {
    ...supply("Clean supply hose"),
    jump: { id: filterView, code: "23301A", box: 0 },
    detail:
      "Trace both clips. Compare both filter head insets. A hose does not identify a heated head.",
  },
  "22811": stay("Pump support stay"),
  "2302": pointer(
    "To filter head",
    "filter.head lines.clean",
    filterView,
    "23301A",
  ),
  ...Object.fromEntries(
    Array.from({ length: 6 }, (_, i) => [
      "2370" + (i + 1),
      part(
        "Injection pipe " + (i + 1),
        "pipes.line" + (i + 1) + " pipes.unions pump.delivery",
        "Follow the pipe to the injector. Outlet lettering alone cannot establish cylinder routing. Check early and revised pipe sets separately.",
      ),
    ]),
  ),
  "23741": [
    clamp("Upper clamp 1", 1),
    clamp("Clamp 3 · left pair, upper", 3),
    clamp("Clamp 3 · left pair, lower", 3),
    clamp("Upper clamp 2", 2),
    clamp("Clamp 3 · right pair, upper", 3),
    clamp("Clamp 3 · right pair, lower", 3),
  ],
  "23742": [clamp("Lower clamp 1", 1), clamp("Lower clamp 2", 2)],
  h1: [
    joint("Left clamp studs · two shown"),
    joint("Right clamp studs · two shown"),
  ],
  h2: [
    "Clamp 1 · three nuts",
    "Left pair · two nuts",
    "Right pair · two nuts",
    "Clamp 2 · two nuts",
  ].map(joint),
  h3: stay("Flange nuts · two shown"),
  h4: stay("Drive-end mounting O-ring"),
  h5: [supply("Hose clip · pump end"), supply("Hose clip · filter end")],
  h6: stay("Lower stay bolts · two shown"),
  h7: stay("Upper stay bolt"),
};
const inlet = (t: string) =>
  context(
    t,
    "lines.inletSeals lines.union pump.body",
    "Illustrated swivel joint. Verify flow and port before matching to the inlet shown in FU-31, 49.",
  );
const outlet = (t: string) =>
  part(
    t,
    "lines.overflowSeals lines.overflow pump.body",
    "Fuel outlet joint. Confirm metering hardware and return routing. RM172E FU-30, 33.",
  );
const revision =
  "Check the illustrated revision boundary. Do not combine early and later sets.";
const gear = (t: string) =>
  nearby(
    "shaft",
    t,
    "Keep the drive gear, joint rubbers and thrust washer in sequence. FU-32, 50.",
  );
const pcs = (t: string) =>
  gov(
    t,
    "Confirm the PCS actuator and linkage separately from ACSD. RM172E FU-30, 34 and 67.",
  );
const body: SiteIndex = {
  "1603": ["Upper clip", "Lower clip", "Lower hose", "Upper hose"].map((t) =>
    pointer("Coolant reference · " + t, "pump.acsd"),
  ),
  "22101": feature("housing"),
  "22101B": feature(
    "headSeal",
    "Head to body O-ring",
    "Check the head sealing interface shown in FU-32.",
  ),
  "22104": feature("valve"),
  "22108A": feature("carrier"),
  "22119": [
    outlet("Outlet seal · outer"),
    outlet("Outlet seal · inner"),
    inlet("Hollow screw base gasket"),
    inlet("Swivel eye · lower gasket"),
    inlet("Swivel eye · upper gasket"),
  ],
  "22128A": feature("plugBolt"),
  "22130": feature("face"),
  "22131": later(feature("holder", "Later holder", revision)),
  "22140": feature("distributor"),
  "22141": later(feature("springSeat", "Later delivery spring seat", revision)),
  "22143": nearby("plunger", "Upper spring seat"),
  "22144": feature("springs"),
  "22145": feature("seat", "Lower spring support"),
  "22146D": nearby("shaft", "Drive gear key"),
  "22146E": nearby(
    "body",
    "Drive-end oil seal",
    "The radial shaft seal and external flange O-ring are separate interfaces.",
  ),
  "22147A": gear("Drive thrust washer"),
  "22147B": gov("Governor sleeve retainer"),
  "22148": feature("valveSpring"),
  "22149": feature("outletSeal"),
  h1: gov("Link support seals · two shown"),
  h2: head(
    "Central access seal",
    "Compare the access bolt and its separate gasket in FU-32.",
  ),
  "22160": part(
    "Overflow screw assembly",
    "lines.overflow lines.overflowSeals",
    "Confirm the outlet pipe joint and restriction separately. FU-30.",
  ),
  "22162": nearby("plunger", "Upper plunger plate"),
  "22163": nearby("plunger", "Lower plunger plate"),
  "22169": [
    gear("Drive joint rubber · first"),
    gear("Drive joint rubber · second"),
  ],
  "22170": feature("input"),
  "22170A": nearby("shaft", "Drive shaft key"),
  h3: first(gov("Early linkage stop", revision)),
  h4: gov("Linkage support"),
  h5: later(gov("Revised linkage stop", revision)),
  "22176": feature("headPlug"),
  "22176A": head(
    "Head plug O-ring",
    "Separate from the head-to-body ring and central access bolt gasket.",
  ),
  "22178B": gov("Sensor mounting bracket", confirm, auto),
  "22179": feature(
    "footShim",
    "Plunger adjusting shim",
    bench + " FU-54–55. Keep separate from the spring shims.",
  ),
  "22180": [
    station(
      nearby(
        "body",
        "No. 1 regulator",
        "Check location and calibrated restriction. Do not substitute the second screw.",
      ),
      1,
    ),
    station(
      part(
        "No. 2 regulator",
        "lines.overflow pump.governor",
        "Separate return restriction at the governor cover. Verify automatic application and grade.",
      ),
      2,
    ),
  ],
  "22182": nearby(
    "plunger",
    "Plunger spring shim",
    bench + " FU-53–54. Record each spring stack independently.",
  ),
  "22190": first(
    nearby(
      "delivery",
      "Early snubber valve",
      revision + " Compare FU-32 functionally. No exact snubber mesh.",
    ),
  ),
  "22192": feature(
    "guides",
    "Plunger spring guide",
    "Keep the return springs and their guides separate from the matched plunger, spill ring and head. FU-47, 57.",
  ),
  "22193": [
    station(nearby("body", "Pickup sensor seal"), 1),
    station(timing("Timer adjusting screw seal"), 3),
  ],
  "22305A": [
    gov(
      "Manual linkage inset",
      "The illustrated MTM inset conflicts with ATM rows. Withhold identification.",
      "transmission:0",
    ),
    gov(
      "Automatic linkage inset",
      "Compare only the ATM linkage and corresponding pump number.",
      auto,
    ),
  ],
  "22314A": gov("Lever support spring"),
  "22316A": feature("governorSleeve", "Governor sleeve", bench),
  "22316B": gov("Sleeve bearing stack"),
  "22317": gov("Damper spring", bench),
  "22322A": gov("Adjusting lever return spring", confirm, auto),
  h6: gov("Linkage stop hardware"),
  "22341C": feature("governorDrive", "Drive gear"),
  "22350A": gov(
    "Torque control governor",
    "Compare the link to the assembly without assuming the full contents.",
  ),
  "22354A": gov(
    "Calibration seal",
    "Preserve seal condition and document the stand history.",
  ),
  "22355A": gov(
    "Sealing wire",
    "Keep the wire and seal distinct from fuel sealing rings.",
  ),
  "22369": gov("Damper spring seat"),
  "22384D": feature("governorAxis"),
  "22384E": gov("Governor shaft O-ring"),
  "22390A": feature(
    "coil",
    "Cutoff assembly",
    "Check coil voltage, spring, valve, strainer and seal separately. FU-32, 48.",
  ),
  h7: gov("Governor cover bolts · four shown"),
  h8: gov("Automatic bracket fixing", confirm, auto),
  h9: [
    gov("Sensor bracket screw"),
    gov("Manual inset screws · two shown", confirm, "transmission:0"),
    feature("rhBolts"),
    gov("Automatic inset screws · three shown", confirm, auto),
    gov("Link support screw"),
    feature("lhBolts"),
    pcs("Lever fixing"),
  ],
  h10: cold("Thermo-wax fixings · two shown"),
  h11: [feature("headBolts"), timing("Adjuster-side bolt")],
  "22505": feature(
    "liner",
    "Feed stage · liner and rotor",
    "Trace liner, rotor and four blades separately. Confirm supplied assembly contents.",
  ),
  "22505A": feature("feedScrews"),
  "22511A": feature("feedCover"),
  "22548": context(
    "Swivel nipple",
    "lines.union lines.clean",
    "Confirm the actual port and both sealing faces before assigning flow.",
  ),
  "22550": later(feature("timerPiston", "Revised piston", revision)),
  "22565A": first(
    nearby(
      "delivery",
      "Early snubber seat",
      revision +
        " A spring seat in the functional view cannot identify the early hardware.",
    ),
  ),
  "22569": context(
    "Swivel screw",
    "lines.union lines.inletSeals",
    "Catalog lists an overflow screw at the swivel. Confirm the physical port before assigning flow.",
  ),
  "22601": gov("Idle-up bracket"),
  "22602": nearby(
    "solenoid",
    "Pump strainer",
    "At the shutoff valve. Separate from the main filter element and tank screen. FU-32.",
  ),
  "22612B": feature("timerCover"),
  "22612C": feature("timerAdjuster"),
  "22612D": [feature("rhSeal"), feature("lhSeal")],
  "22615A": [
    station(timing("No. 2 timer spring", bench), 2),
    station(feature("timerSpring", "No. 1 timer spring", bench), 1),
  ],
  h12: later(timing("Revised spring seat", revision)),
  h13: { ...gov("Earlier stop washer"), until: "1991-11" },
  h14: first(timing("Early spring seat", revision)),
  "22632A": feature("coupling"),
  "22654": first(feature("timerPiston", "Early piston", revision)),
  "22655A": feature("slidePin"),
  "22656": station(nearby("rollers", "No. 1 stopper clip"), 1),
  "22657": timing(
    "Timer clip",
    "Compare the illustrated piston interface. The sub-piston is a separate feature in FU-32.",
  ),
  "22658": [
    station(timing("No. 2 timer stop", bench), 2),
    station(nearby("rollers", "No. 1 timer stop"), 1),
  ],
  "22659": nearby("cam", "Coupling spring"),
  "22689": nearby(
    "solenoid",
    "Washer at valve stack",
    "Index calls this a swivel washer. Confirm its actual seat before attribution.",
  ),
  "22701": feature(
    "adjustingLever",
    "Adjusting lever",
    "Confirm the automatic lever mark and angle at the shaft.",
  ),
  "22712": gov("Lever stop locknut"),
  "22713": gov("Governor gear adjusting washer", bench),
  "22722": gov("Governor shaft nut"),
  "22726": feature("speedSpring", "Speed control spring", bench),
  "22728": gov("Return spring guide"),
  "22739": gov("Governor link support bolt"),
  "22739B": gov("Support washer at lever shaft"),
  "22740": feature("adjustingLever", "Adjusting lever shaft"),
  "22740A": gov("Lever shaft O-ring"),
  "22741": feature("weights"),
  "22745": feature("flyweight"),
  "22749": gov("Smoke setting collar", bench),
  "22751": nearby(
    "solenoid",
    "Cutoff lead",
    "Verify connector and voltage. A lead does not identify the solenoid.",
  ),
  "22753A": gov("No. 1 flyweight washer"),
  "22753B": gov("No. 2 flyweight washer"),
  "22774": gov(
    "Governor cover gasket",
    "Inspect the cover-to-body interface separately from the shaft seal.",
  ),
  "22776": gov("Smoke setting screw", bench),
  "22776A": gov("Stop screw sealing ring"),
  "22777": context(
    "Rubber cap at outlet",
    "lines.overflow pump.governor",
    "Verify the cap and pipe separately. Trace the pump return independently of injector leak-off.",
  ),
  "22787": gov("Governor sleeve plug", bench),
  "22790": cold("Timer cover · cold-start area"),
  "22790A": cold("Timer cover seal"),
  "8301": pointer("To pickup and instruments", "pump.body"),
  "8401": pointer("To lever sensor", "pump.governor"),
  h15: [gov("Lever nut"), gov("Stop locknut")],
  h16: gov("Stop lock washer"),
  h17: gov("Sleeve end hardware"),
  h18: gov("Stop joint seal"),
  h19: [gov("Lever stop screw"), { ...gov("Link stop screw") }],
  h20: gov("Stop fastener"),
  h21: nearby("body", "Swivel cap"),
  h22: nearby("feed", "Feed stage fixing"),
  h23: timing("Timer locknut"),
  h24: { ...gov("Later stop washer"), from: "1991-11" },
  h25: gov("Sensor plate pins · two shown"),
};
const cover: SiteIndex = {
  "22129": feature("plug"),
  "22129A": boost("Plug seal"),
  "22143A": boost("Lower diaphragm plate"),
  "22160A": boost(
    "Boost connection",
    "Verify the pressure signal hose and test for leakage. FU-78.",
  ),
  "22193": station(boost("Control bore seal"), 3),
  h1: boost("Cover stop seal"),
  "22308B": feature("boostLever"),
  "22321A": feature("boostRod"),
  "22327A": feature("leverSpring"),
  "22328A": feature("boostPin"),
  "22348A": [
    station(feature("bushing", "No. 1 guide"), 1),
    station(boost("No. 2 guide"), 2),
  ],
  "22348B": boost("Connecting pin guide"),
  "22378B": [
    boost("Support seal · first end"),
    boost("Support seal · opposite end"),
  ],
  h2: feature("capScrews"),
  "22526A": feature("boostPivot"),
  "22540": part(
    "Boost control assembly",
    "pump.boost pump.governor",
    "1HD-T diaphragm control. Exclude the 1HZ and 1PZ altitude bellows shown on the same manual page. FU-30, 38–39.",
  ),
  "22542": feature("membrane"),
  "22546": feature("boostSpring", "Diaphragm spring", bench),
  "22547": boost(
    "Diaphragm shim",
    bench + " This selection is independent of both plunger shim families.",
  ),
  h3: boost("Upper diaphragm plate"),
  "22656": station(boost("No. 2 retainer"), 2),
  "22658A": boost("Diaphragm cover stop", bench),
  "22703A": feature("boostBody"),
  "22703B": feature("cap"),
  h4: boost("Guide retaining screw"),
  "22739A": [
    boost("Support plug · first end"),
    boost("Support plug · opposite end"),
  ],
  h5: boost("Diaphragm nut"),
  h6: boost("Cover lock washer"),
  h7: boost("Guide seal"),
  h8: boost("Lower guide seal"),
  h9: boost("Cover stop nut"),
};
export const pumpPlates: Record<string, SiteIndex> = {
  [assemblyView]: high,
  [pumpView]: body,
  [controlView]: cover,
};

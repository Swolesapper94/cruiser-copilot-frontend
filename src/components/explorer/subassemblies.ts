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
const shaftSections = [
  group("slip", "Sliding end U-joint", "sleeve slipFlange slipSpider slipCups slipRings slipGrease slipBolts"),
  group("spline", "Slip joint", "sleeve spline cover nipple tube"),
  group("fixed", "Fixed end U-joint", "tube fixedFlange fixedSpider fixedCups fixedRings fixedGrease fixedBolts"),
];
const rearSections = (full: boolean) => ["left", "right"].flatMap((side) => {
  const label = side === "left" ? "LH" : "RH";
  const keys = (list: string) => list.split(" ").map(k => side + k).join(" ");
  const drive = full ? "Shaft Gasket Cones Nuts Hub" : "Shaft Lock Deflector Gasket Studs Drum";
  const bearing = full ? "Housing Back Seal Grease Inner InnerCup Hub OuterCup Outer Nut Plate Studs" : "Housing Bearing Seal Shaft";
  return [
    group(side, label + " wheel end", keys(drive + " " + bearing.split(" ").filter(k=>!drive.split(" ").includes(k)).join(" "))),
    group(side+"Bearing", label + " bearings & seals", keys(bearing)),
    group(side+"Drive", label + " drive & retention", keys(drive)),
  ];
});
// Inspection subsets keep the parent graph identities and the original travel
// for each rigid part. Every subset includes non-optional pieces.
export const subassemblies: Partial<Record<Part, Subassembly[]>> = {
  ventilation: [
    group("cover","Breather outlet","hose clip pipe stay"),
    group("return","Intake return","pipe return bands"),
  ],
  damper: [
    group("piston","Piston and valves","shaft piston valves nut"),
    group("head","Rod guide and seal","shaft guide barrel seal"),
    group("base","Reservoir and foot","barrel reservoir base foot bush"),
  ],
  engine: [
    group("upper", "Cylinder head", "cover head block"),
    group("rotating", "Rotating assembly", "pistons crank pulley sump block"),
  ],
  bottom: [
    group("mains", "Crank bearings", "block crank upper lower thrust bridge bolts"),
    group("pistons", "Piston set", "piston1 piston2 piston3 piston4 piston5 piston6 crank"),
    group("rod", "Connecting rod", "pin clips bush rod bearing cap rodBolts crank"),
    group("rings", "Ring pack", "piston1 topRing second oilRing"),
    group("rear", "Crank output", "crank rear seal flywheel plate"),
  ],
  valvetrain: [
    group("camshaft", "Cam & journals", "casting cam caps bearings thrust camSeal"),
    group("valveStack", "Valve stack", "cam shims lifters keepers retainers springs seats seals guides intake1 exhaust1"),
    group("head", "Head attachment", "casting gasket bolts inlet"),
  ],
  pump: [
    group("supply", "Feed & drive", "body shaft feed rollers cam"),
    group("delivery", "Distributor", "cam plunger head delivery solenoid"),
    group("governor", "Timing & control", "timer governor boost solenoid acsd"),
  ],
  injectors: [
    group("nozzle", "Nozzle & seat", "nut nozzle needle distance dowels seat washer"),
    group("pressure", "Opening stages", "needle pin spring shim capsule adjust plug holder"),
    group("clamp", "Clamp & seal", "holder seal seat clamp washer bolt"),
  ],
  lines: [
    group("supply", "Supply", "feedCoupler main inlet clips clean union inletSeals"),
    group("return", "Return", "returnCoupler frontReturn returnClips saddles return overflow overflowSeals bypass"),
  ],
  pipes: [
    group("high", "High pressure", "line1 line2 line3 line4 line5 line6 clamps unions"),
    group("return", "Leak-off", "leakage bolts washers tail tailClips returnPipe"),
  ],
  filter: [
    group("head", "Head & support", "primer head support supportBolts headNuts gasket ring"),
    group("cartridge", "Filter & drain", "head can media gasket drain drainRing switch"),
    group("wiring", "Heater wiring", "head heater heaterClip heaterScrews connector vacuum relay fuses"),
  ],
  tank: [
    group("pickup", "Pickup & sender", "pickup screen pickupSeal pickupScrews sender flange"),
    group("mounts", "Tank & guard", "shell straps pads guard seal plug"),
    group("filler", "Fill & vent", "shell filler cap breather valve"),
    group("subTank", "Auxiliary tank", "sub subBands subSender subTube subHose subPlug", "tank.sub"),
  ],
  turbo: [
    group("hot", "Turbine & wastegate", "manifold elbow turbine gate actuator signal shield"),
    group("core", "Rotating core", "compressor centre rotor turbine"),
    group("supply", "Centre housing", "centre oil water drain stay intake"),
  ],
  exhaust: [
    group("entry", "Downpipe", "down silencer"),
    group("outlet", "Rear exhaust", "silencer tail"),
  ],
  radiator: [
    group("fan", "Fan drive", "fan hub pulley water impeller"),
    group("coolant", "Coolant path", "upper core tanks lower inlet thermostat bypass water"),
    group("overflow", "Overflow circuit", "tanks cap reservoir"),
  ],
  gearbox: [
    group("input", "Bellhousing", "bell case"),
    group("output", "Output", "case transfer"),
  ],
  axles: [
    group("drive", "Final drives", "prop diff"),
    group("front", "Front axle", "front diff prop"),
    group("rear", "Rear axle", "rear diff prop"),
  ],
  chassis: [
    group("ladder", "Frame", "rails members"),
    group("spring", "Spring & damper", "rails springs dampers"),
  ],
  wheels: [
    group("rim", "Tire & wheel", "tyre rim"),
    group("mount", "Wheel fasteners", "rim hub nuts"),
  ],
  brakes: [
    group("clamping", "Disc & pads", "disc pads caliper"),
    group("hardware", "Retention", "pads pins caliper"),
  ],
  steering: [
    group("input", "Steering input", "wheel column gear"),
    group("linkage", "Linkage", "gear arm rods"),
  ],
  cabin: [
    group("greenhouse", "Glass & pillars", "roof glass shell wipers mirrors"),
    group("closures", "Doors & access", "frontDoors rearDoors backDoor handles steps"),
    group("outer", "Outer panels", "fenders arches trim rearBumper lights"),
    group("inside", "Interior", "dashboard seats shell"),
  ],
  bonnet: [
    group("pressing", "Hood structure", "panel ribs"),
    group("mount", "Hinges & latch", "ribs hinges latch"),
  ],
  grille: [
    group("air", "Grille & bumper", "frame slats bumper"),
    group("optics", "Front lighting", "frame lights indicators"),
  ],
  frontProp: shaftSections,
  rearProp: shaftSections,
  rearFull: rearSections(true),
  rearSemi: rearSections(false),
  airBox: [
    group("element", "Filter stack", "body core filter seals cover clips"),
    group("duct", "Intake path", "inlet body hose bands"),
  ],
  atCooler: [
    group("lines", "Tube pair", "lineA lineB ends clamp"),
    group("pack", "Cooler connections", "unit hoses clamp"),
  ],
  supports: [
    group("engine", "Engine supports", "left right leftPad rightPad feet bolts"),
    group("gearbox", "Rear support", "rear beam bolts"),
  ],
  throttle: [
    group("pedal", "Pedal linkage", "pad pivot cable sheath"),
    group("lever", "Pump lever", "cable nuts arm spring"),
  ],
  column: [
    group("tilt", "Tilt & bearing", "shaft upper bearing lever"),
    group("lock", "Lock & clamp", "jacket bracket lock"),
    group("lower", "Lower shaft", "joint cover seal intermediate"),
  ],
  exhaustMounts: [
    group("joint", "Exhaust joint", "flanges gasket bolts"),
    group("hangers", "Silencer supports", "strap rods rubber brackets"),
  ],
  brakePipes: [
    group("front", "Front circuit", "master front frontFlex"),
    group("rail", "Frame run", "master trunk clips rearFlex"),
    group("rear", "Rear axle", "rearFlex tee left right"),
  ],
  headlamp: [
    group("optics", "Optical stack", "reflector lamp clip boot plug"),
    group("housing", "Housing and aim", "bucket pivot aim level reflector"),
    group("lens", "Lens and trim", "seal aero outer inner bezel"),
  ],
  bodyLamps: [
    group("rear", "Combination lamp", "housing gasket divider lens"),
    group("bulbs", "Socket carrier", "carrier tail stop turn reverse plug"),
    group("entry", "Entry lighting", "timer courtesy"),
  ],
  switchgear: [
    group("column", "Column switch", "frame light cam dip turn horn wipe plug"),
    group("lighting", "Beam selection", "light dip direct dimmer drl relay"),
    group("dash", "Secondary controls", "tail fog level"),
  ],
  meters: [
    group(
      "face",
      "Instrument face",
      "case speed odo tach blank fuel temp voltage pressure warning boost mask lens",
    ),
    group("dials", "Speed and RPM", "speed odo tach pickup blank"),
    group("gauges", "Gauge senders", "fuel temp sender pressure voltage"),
    group("warn", "Warning bank", "board warning boost switches"),
    group(
      "pack",
      "Cluster layers",
      "case board sockets bulbs mask lens rheostat",
    ),
  ],
  wash: [
    group("drive", "Motor and park", "motor worm wheel park cover relay"),
    group("link", "Sweep linkage", "wheel crank links pivots arms"),
    group("spray", "Washer circuit", "bottle pump jets"),
    group("back", "Rear layout", "relay rear left right"),
  ],
  blower: [
    group("air", "Inlet and scroll", "shell door inlet wheel"),
    group("motor", "Motor stack", "motor cap shaft wheel nut"),
    group("drive", "Speed control", "relay motor resistor transistor socket"),
  ],
  heater: [
    group("heat", "Heater matrix", "valve feed core return"),
    group("air", "Outlet control", "case mix mode vent screen"),
    group("back", "Rear heat", "feed rear fan", "heater.rear"),
  ],
  cooler: [
    group("high", "High side", "hot condenser fan receiver glass liquid"),
    group("low", "Front cooling", "valve evap probe pan suction"),
    group(
      "back",
      "Rear cooling",
      "liquid solenoid rearValve rear fanRear suction",
      "cooler.rear",
    ),
  ],
  compressor: [
    group("clutch", "Magnetic clutch", "rotor bearing coil plate shims bolt"),
    group("seals", "Compressor internals", "shaft seal body reed head"),
  ],
  climate: [
    group("mix", "Air mix", "panel lever cable keys servo"),
    group("demand", "Clutch controls", "ac amp pressure cut relay"),
    group("temp", "Cabin sensing", "amp room ambient sun", "climate.room"),
  ],
  accessory: [
    group("audio", "Radio and aerial", "radio face cone coax mast drive"),
    group("screen", "Glass heater", "timer tabs grid", "accessory.timer"),
    group("power", "Retained and switched", "acc memory clock radio"),
  ],
  doorPack: [
    group(
      "glass",
      "Window drive",
      "loom master rockers motor gear lift",
      "doorPack.motor",
    ),
    group("lock", "Power locking", "loom lock relay actuator", "doorPack.lock"),
    group("mirror", "Mirror drive", "loom mirror tilt", "doorPack.mirror"),
  ],
  earth: [
    group("joint", "Lug and crimp", "bolt washer lug crimp wire"),
    group("heavy", "Body and frame", "body rail strap frameBond"),
    group("branch", "Branch returns", "wire front dash rear glass fan door"),
  ],
  panels: [
    group(
      "frame",
      "Body structure",
      "floor cargo sill apron postA postB quarter header roof",
    ),
    group("arch", "Front wheel opening", "apron fender flare mud"),
    group("side", "Sill and trim", "sill strip step"),
    group("hood", "Bonnet support", "apron stops stay"),
  ],
  frontDoor: [
    group("hang", "Hinges and check", "shell hinges check striker"),
    group("lock", "Lock and release", "handle key rods inside latch striker"),
    group("glass", "Window lift", "run glass channel reg motor crank waist"),
    group("card", "Skin and lining", "shell skin film drains card arm mirror"),
  ],
  rearDoor: [
    group("hang", "Hinges and check", "shell hinges check striker"),
    group("lock", "Lock and release", "handle inside rods latch striker"),
    group("glass", "Window lift", "run glass channel reg motor crank waist"),
    group("pane", "Fixed door pane", "fixed rubber division"),
    group("card", "Skin and lining", "shell skin film card"),
  ],
  liftGate: [
    group("upper", "Upper leaf", "upper hinges stays glass gasket wipe"),
    group("lock", "Upper release", "handle key control rods lock striker"),
    group("lower", "Lower leaf", "lower pivot pull links ends striker"),
    group("finish", "Water and trim", "upper lower seal trim"),
  ],
  swingGate: [
    group("hang", "Leaves and checks", "left right hinges checks"),
    group("bolts", "Remote locks", "pull control links top bottom"),
    group("centre", "Centre latch", "handle rod latch seal"),
    group("finish", "Glass and trim", "glass rubber wipe trim"),
  ],
  seals: [
    group("screen", "Windscreen", "screen rubber reveal cowl"),
    group("entry", "Closure seals", "front rear back"),
    group("fixed", "Fixed quarter", "fixed quarter", "seals.fixed"),
    group(
      "slide",
      "Sliding quarter",
      "sash run slider centre quarter",
      "seals.sash",
    ),
  ],
  roofSlide: [
    group("lid", "Glass and tray", "glass shim tray deflector shade bezel"),
    group("travel", "Guides and cables", "rails shoes cables guide motor"),
    group("power", "Drive control", "switch relay motor"),
  ],
  trimPack: [
    group("roof", "Headlining", "liner visor grab"),
    group("edge", "Pillar and quarter", "aTrim bTrim dTrim quarter clips"),
    group("cool", "Rear ventilation", "vent duct quarter"),
    group("mat", "Floor layers", "scuff carpet pad clips"),
  ],
  dashPanel: [
    group("top", "Dash structure", "pad beam hood mask lower"),
    group("box", "Glove box", "box catch lower"),
    group("air", "Centre and ducts", "centre vents duct console"),
  ],
  frontSeat: [
    group("rail", "Slide and lock", "feet bolts fixed slides pawls bar drive"),
    group("base", "Cushion layers", "pan mat foam cover"),
    group("upper", "Recliner and back", "hinge back pad head shield"),
  ],
  rearSeats: [
    group("base", "Second row", "feet base hinge back latch covers head"),
    group(
      "single",
      "Individual third seat",
      "jump bracket leg strap",
      "rearSeats.jump",
    ),
    group("bench", "Third-row bench", "bench stand", "rearSeats.bench"),
  ],
  restraints: [
    group(
      "shoulder",
      "Upper anchorage",
      "guide bolt cap web reel",
      "restraints.reel",
    ),
    group("lap", "Lap and buckle", "anchor tongue buckle lap"),
    group("rear", "Rear occupants", "row2 row3"),
  ],
  mounts: [
    group(
      "forward",
      "Nos. 1 and 2",
      "rails front frontBolt twoUpper twoRight twoLeft",
    ),
    group("centre", "Nos. 3 and 4", "rails three threeLow four fourLow"),
    group("aft", "Rear stations", "rails rearR rearL end"),
    group("cut", "Mount section", "bracket sleeve upper lower cups fastener"),
  ],
  battery: [
    group(
      "cells",
      "Case & cell groups",
      "case lid caps plates separators bridges posts",
    ),
    group("mount", "Tray & tie-down", "case tray clamp hooks"),
    group(
      "leads",
      "Clamps & earths",
      "posts positive negative boot feed ground bond",
    ),
  ],
  starter: [
    group(
      "switch",
      "Magnetic switch",
      "switch b s contacts plunger ball return shaft",
    ),
    group(
      "armature",
      "Armature & field",
      "armature windings commutator front rear field",
    ),
    group(
      "brush",
      "Brush pack",
      "brushes carbon springs commutator cap bolts rear",
    ),
    group(
      "reduction",
      "Reduction train",
      "armature idler rollers washer clutch shaft",
    ),
    group(
      "pinion",
      "Overrunning clutch & pinion",
      "shaft spring clutch nose buffer retainer pinion collar",
    ),
  ],
  startControl: [
    group("key", "Ignition switch", "key switch run start"),
    group("permission", "Start permission", "start neutral manual coil"),
    group(
      "relay",
      "Starter relay",
      "coil armature contact plug12 plug24 cover bracket",
    ),
  ],
  changeover: [
    group(
      "power",
      "Switched battery & relay",
      "second cables studs relay coil stlink",
    ),
    group("warning", "Timer & warning", "timer socket hold holder"),
  ],
  alternator: [
    group(
      "belt",
      "Drive & front bearing",
      "belts pulley nut frame front retainer",
    ),
    group(
      "field",
      "Claw rotor & stator",
      "stator windings rotor field rings front rear",
    ),
    group(
      "rectifier",
      "Rectifier & terminals",
      "end insulators seal rectifier diodes output bush condenser",
    ),
    group(
      "brush",
      "Brush pack & regulator",
      "rings regulator holder brushA brushB springs shield",
    ),
    group("signal", "Signal terminals", "regulator sense ign lamp cover"),
  ],
  glow: [
    group(
      "bank",
      "Six-cylinder bank",
      "plug1 plug2 plug3 plug4 plug5 plug6 rail nuts",
    ),
    group(
      "section",
      "Inside one plug",
      "stem insulator bodies seat element tips",
    ),
  ],
  preheat: [
    group(
      "super",
      "Super Glow control",
      "super sensor main sub resistor feedback indicator connector",
      "preheat.super",
    ),
    group(
      "delay",
      "Fixed delay control",
      "fixed single indicator connector",
      "preheat.fixed",
    ),
  ],
  distribution: [
    group(
      "links",
      "Engine bay links",
      "block cover sockets canRelay cubeRelay junction main am1 am2 glow",
    ),
    group("relays", "Relay sockets", "block sockets canRelay cubeRelay"),
    group("fuses", "Cabin branches", "panel bus chg ign engine gauge"),
  ],
  harness: [
    group("cowl", "Cowl & earths", "trunk wrap clips grommet dash earth lamp"),
    group("engine", "Engine branches", "trunk reg trigger glow charge stop"),
    group(
      "connector",
      "Sealed connector",
      "shell lock seal terminal crimp wire mate",
    ),
  ],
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
      "plate fifth ring5 hub3 reverse hub4 idler rear output counter",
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
      "governor cable valve gaskets frontBody rearBody separator lowerBody strainer pan sender",
    ),
    group(
      "bodyStack",
      "Valve body stack",
      "valve frontBody rearBody spools manualValve separator lowerBody gaskets setBolts bodyBolts",
    ),
    group(
      "pickupService",
      "Strainer & pan",
      "lowerBody pickupSeal strainer pickupBolts panSeal pan panBolts drain",
    ),
  ],
  transfer: [
    group(
      "input",
      "Input & idler",
      "input inputGear pto bearings snapRings idler idlerLow tapers lowSleeve",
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
      "speed pump pumpCover relief strainer seals rear rearHousing",
    ),
    group(
      "extensions",
      "Case & extensions",
      "case frontHousing rearHousing seals front rear",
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
    group("pinion", "Pinion", "pinion depthWasher tail spacer nose seal slinger deflector flange flangeNut"),
    group(
      "differential",
      "Differential",
      "ring ringBolts case bearings adjusters caps adjustLock sides leftGear rightGear sideWashers spiders pinShaft pinWashers extra spiderCross sleeve fork dog actuator",
    ),
    group("mesh", "Ring & pinion", "flange pinion depthWasher ring ringBolts case"),
    group("inside", "Side gears & pinions", "pinShaft spiderCross sides leftGear rightGear sideWashers spiders extra pinWashers"),
    group("leftOutput", "LH output", "left leftGear innerSeals"),
    group("rightOutput", "RH output", "right rightGear innerSeals"),
    group("locker", "Locking dog & fork", "actuator fork sleeve dog case leftGear extra spiderCross","frontAxle.fork"),
    group("preload", "Case bearings", "case bearings adjusters caps adjustLock"),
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

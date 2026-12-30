"use client";
import dynamic from "next/dynamic";
import { buildSites, slots, inspections, quickResults, type Slot } from "./buildChoices";
import {
  Modes,
  TruckDock,
  TruckFocus,
  SystemPicker,
  type SystemName,
} from "./TruckTools";
import type { MountPreview } from "./kitModel";
import { locationFor, type Site } from "../garage/workActions";
import { serviceOperations } from "./servicePlan";
import truckStyle from "./truck.module.css";
import { useAccount } from "../../lib/client/account";
import { CatalogDesk } from "../garage/CatalogDesk";
import { PumpLibrary } from "./PumpEvidence";
import Link from "next/link";
import {
  useCallback,
  useEffectEvent,
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useMemo,
  type ReactNode,
} from "react";
import {
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Stethoscope,
  Wrench,
  ScanLine,
  Ruler,
  Box,
  Layers,
  RotateCcw,
  Minus,
  Plus,
  Search,
  Focus,
  ChevronRight,
  Scan,
  ArrowLeft,
  BookOpen,
  Gauge,
  Orbit as OrbitIcon,
  Activity,
  LayoutGrid,
  Tags,
  Truck,
  ImageDown,
  Maximize2,
  Minimize2,
  Undo2,
} from "lucide-react";
import {
  bodies,
  defaultBody,
  sizeLabel,
  readBody,
  readElevation,
  type BodyKey,
  type Elevation,
} from "./dimensions";
import { ReferenceData, ElevationControls } from "./BodyReference";
import { useWorkspace } from "./useWorkspace";
import { Network, PanelRight, X } from "lucide-react";
import {
  GarageBar,
  useGarage as useGarageControls,
  useGarageCommands,
} from "../repair/GarageControls";
import { namedPart } from "../repair/voice";
import { canRun, coldFit } from "./runningPump";
import { hasTimer } from "./advance";
import { hasBoost, hasGovernor, hasMetering } from "./metering";
import { driveRoute, type PumpTarget } from "./driveLink";
import { Ontology, Orbit } from "./Ontology";
import { lesson } from "./training";
import { FinishTools } from "./FinishTools";
import { PanelDetails, PanelControls } from "./PanelControls";
import {
  readPanel,
  openingFor,
  panelPick,
  describePanel,
  touringKit,
  type PanelPick,
} from "./exteriorPanels";
import { PartIcon, Connections, type Follow } from "./Connections";
import { api } from "@/lib/client/api";
import { readPrivateKit } from "../records/privateKit";
import { ReferenceLibrary } from "../garage/ReferenceLibrary";
import { PhotoViews } from "./PhotoViews";
import type { PhotoBook } from "../records/photos";
import { holderSite } from "../records/positionHistory";
import { Records, type HistoryAccess } from "../records/Records";
import { useGarage, type Garage } from "../records/useGarage";
import {
  referenceProfile,
  searchable,
  type TruckRecord,
} from "../records/record";
import type { DiagnosticSession } from "../../types";
import { systems, partDetail, destination } from "./graph";
import { catalogueReference, mountCandidate } from "./catalogue";
import { WiringLab } from "./WiringLab";
import { PartsRequest } from "./PartsRequest";
import { referenceMismatch } from "../garage/serviceReview";
import { ServicePlanner } from "../garage/ServicePlanner";
import { CircuitTrace } from "./CircuitTrace";
import { FuelPanel } from "./FuelPanel";
import {
  available,
  electrical,
  coachSystem,
  coachAssemblies,
  bodySystem,
  restriction,
  requirements,
  type FuelBook,
  type Profile,
} from "./fuelBook";
import { PumpPanel } from "./PumpPanel";
import type { PumpId } from "./pumpParts";
import { ids, parts, type Part } from "./parts";
import { engineModes } from "./motion";
import { FactoryPicker, useFactoryReference } from "./FactoryReference";
import { choicesOf, labelOf } from "./catalogProfiles";
import { DeliveryPositions } from "./DeliveryPositions";
import { closedProfile } from "./assemblyExample";
import { ServiceStudy } from "./ServiceStudy";
import { studySlice, type Slice } from "./studySequence";
import { MotionPlayer } from "./MotionPlayer";
import { optionsFor, illustratedProfile } from "./motion";
import styles from "./explorer.module.css";
import type { scene } from "./scene";
import type { PumpReference, PumpFact } from "../../types/pump";
import { findSubset, subassemblies } from "./subassemblies";
const noWebGL = "3D needs WebGL\u00a02. Use the assembly list to continue.";
const BuildStudio = dynamic(() => import("./BuildStudio"), {ssr:false});
type Choice = { key: keyof Profile; label: string; values: string[] };
const endChoice: Choice = {
  key: "rearend",
  label: "Rear axle",
  values: ["Compare", "Full float", "Semi float"],
};
const rearChoice: Choice = {
  key: "rearbrake",
  label: "Rear brakes",
  values: ["Compare", "Disc", "Drum"],
};
const assistChoice: Choice = {
  key: "assist",
  label: "Steering assist",
  values: ["Compare", "Standard", "PPS"],
};
const brakeChoice: Choice = {
  key: "brakebuild",
  label: "Brake design",
  values: ["Compare", "Early", "Revised"],
};
const startingChoice: Choice = {
  key: "cranking",
  label: "Starter",
  values: ["Compare", "12 V", "24 V switch"],
};
const heatChoice: Choice = {
  key: "preheattype",
  label: "Preheat",
  values: ["Compare", "Super Glow", "Fixed delay"],
};
const hardwareChoices: Partial<Record<Part, Choice>> = {
  headlamp: {
    key: "opticsType",
    label: "Front lamps",
    values: ["Compare", "Aero", "Quad"],
  },
  bodyLamps: {
    key: "foglamp",
    label: "Rear fog",
    values: ["Compare", "Absent", "Fitted"],
  },
  switchgear: {
    key: "beamCircuit",
    label: "Beam switching",
    values: ["Compare", "Direct", "Relay"],
  },
  meters: {
    key: "cluster",
    label: "Instruments",
    values: ["Compare", "With tach", "No tach"],
  },
  wash: {
    key: "taildoor",
    label: "Rear door",
    values: ["Compare", "Lift-up", "Swing"],
  },
  blower: {
    key: "fanType",
    label: "Speed control",
    values: ["Compare", "Resistor", "Electronic"],
  },
  heater: {
    key: "rearHeat",
    label: "Rear heat",
    values: ["Compare", "Absent", "Fitted"],
  },
  climate: {
    key: "climatePanel",
    label: "Controls",
    values: ["Compare", "Lever", "Push button"],
  },
  cooler: {
    key: "rearCool",
    label: "Cooling",
    values: ["Compare", "Single", "Dual"],
  },
  doorPack: {
    key: "windows",
    label: "Windows",
    values: ["Compare", "Manual", "Power"],
  },
  accessory: {
    key: "glassHeat",
    label: "Timed grid",
    values: ["Compare", "Absent", "Fitted"],
  },
  earth: {
    key: "frameEarth",
    label: "Frame bond",
    values: ["Compare", "Unverified", "Fitted"],
  },
  panels: {
    key: "extension",
    label: "Wheel arch",
    values: ["Compare", "Plain", "Flared"],
  },
  frontDoor: {
    key: "windows",
    label: "Window lift",
    values: ["Compare", "Manual", "Power"],
  },
  rearDoor: {
    key: "windows",
    label: "Window lift",
    values: ["Compare", "Manual", "Power"],
  },
  liftGate: {
    key: "gateType",
    label: "Rear closure",
    values: ["Compare", "Split", "Swing"],
  },
  seals: {
    key: "quarterType",
    label: "Cargo glass",
    values: ["Compare", "Fixed", "Sliding"],
  },
  roofSlide: {
    key: "roofType",
    label: "Roof opening",
    values: ["Compare", "Solid", "Sliding", "Converted"],
  },
  trimPack: {
    key: "rearCool",
    label: "Rear cooling",
    values: ["Compare", "Absent", "Fitted"],
  },
  dashPanel: {
    key: "fasciaSide",
    label: "Dash orientation",
    values: ["Compare", "RHD", "LHD"],
  },
  frontSeat: {
    key: "seatDrive",
    label: "Slide",
    values: ["Compare", "Manual", "Power", "Other"],
  },
  rearSeats: {
    key: "thirdRow",
    label: "Third row",
    values: ["Compare", "None", "Individual", "Bench"],
  },
  restraints: {
    key: "beltType",
    label: "Belt at this position",
    values: ["Compare", "ELR", "Manual"],
  },
  mounts: {
    key: "bodyLift",
    label: "Body supports",
    values: ["Compare", "Original", "Modified"],
  },
  swingGate: {
    key: "gateType",
    label: "Rear closure",
    values: ["Compare", "Split", "Swing"],
  },
  starter: startingChoice,
  startControl: startingChoice,
  changeover: startingChoice,
  battery: startingChoice,
  glow: heatChoice,
  preheat: heatChoice,
  alternator: {
    key: "brushstyle",
    label: "Brush holder",
    values: ["Compare", "Type A", "Type B"],
  },
  frontRide: {
    key: "frontbar",
    label: "Front stabilizer",
    values: ["Compare", "Fitted", "Removed"],
  },
  rearRide: {
    key: "rearbar",
    label: "Rear stabilizer",
    values: ["Compare", "Fitted", "Removed"],
  },
  steerPump: assistChoice,
  steerBox: assistChoice,
  rearFull: endChoice,
  rearSemi: endChoice,
  rearDisc: rearChoice,
  rearDrum: rearChoice,
  frontBrake: {
    key: "padmarket",
    label: "Front pads",
    values: ["Compare", "Australia", "Other markets"],
  },
  bias: {
    key: "loadvalve",
    label: "Load valve",
    values: ["Compare", "Mechanical", "Other"],
  },
  pedal: brakeChoice,
  vacuum: brakeChoice,
};
function ExploreLinks({
  selected,
  active,
  follow,
}: {
  selected: Part;
  active: string | null;
  follow: Follow;
}) {
  const deeper: Part[] = [];
  if (selected === "cabin") {
    const detail: Record<string, Part[]> = {
      shell: ["panels", "mounts"],
      roof: ["panels", "roofSlide"],
      glass: ["seals", "roofSlide"],
      trim: ["trimPack", "seals"],
      fenders: ["panels"],
      arches: ["panels"],
      steps: ["panels"],
      frontDoors: ["frontDoor", "seals"],
      rearDoors: ["rearDoor", "seals"],
      backDoor: ["liftGate", "swingGate", "seals"],
      handles: ["frontDoor", "rearDoor"],
      mirrors: ["frontDoor"],
      dashboard: ["dashPanel"],
      seats: ["frontSeat", "rearSeats", "restraints"],
    };
    deeper.push(...(detail[active ?? ""] ?? coachAssemblies));
  }
  if (selected === "chassis") deeper.push("mounts");
  if (coachSystem(selected))
    deeper.push(selected === "mounts" ? "chassis" : "cabin");
  const nearby: Partial<Record<Part, Part[]>> = {
    axles: ["frontProp","rearProp","rearFull","rearSemi"],
    rearDiff: ["rearFull","rearSemi","rearProp"],
    transfer: ["frontProp","rearProp"],
    exhaust: ["exhaustMounts"],
    turbo: ["airBox","ventilation"],
    airBox: ["ventilation","turbo"],
    ventilation: ["airBox","engine"],
    frontRide: ["damper"],
    rearRide: ["damper"],
    damper: ["frontRide","rearRide"],
    engine: ["airBox","supports","throttle"],
    steering: ["column"],
    gearbox: ["supports","atCooler"],
    brakes: ["brakePipes"],
    automatic: ["atCooler"],
    panels: ["mounts", "frontDoor", "rearDoor", "seals"],
    frontDoor: ["doorPack", "seals", "rearDoor"],
    rearDoor: ["doorPack", "seals", "frontDoor"],
    liftGate: ["swingGate", "seals", "wash"],
    swingGate: ["liftGate", "seals", "wash"],
    seals: ["roofSlide", "trimPack"],
    roofSlide: ["seals", "trimPack"],
    trimPack: ["dashPanel", "rearSeats", "restraints"],
    dashPanel: ["meters", "climate"],
    frontSeat: ["restraints", "rearSeats"],
    rearSeats: ["restraints", "frontSeat"],
    restraints: ["frontSeat", "rearSeats"],
    mounts: ["panels"],
    grille: ["headlamp"],
    cabin: ["meters", "climate", "wash", "doorPack", "accessory", "bodyLamps"],
    battery: ["earth"],
    headlamp: ["switchgear", "bodyLamps"],
    bodyLamps: ["headlamp", "switchgear", "earth"],
    harness: ["earth", "switchgear", "meters"],
    distribution: ["switchgear", "accessory", "blower"],
    meters: ["switchgear", "earth"],
    switchgear: ["headlamp", "wash"],
    climate: ["blower", "heater", "cooler", "compressor"],
    heater: ["blower", "climate"],
    blower: ["heater", "climate"],
    cooler: ["compressor", "climate"],
    compressor: ["cooler", "climate"],
    doorPack: ["accessory", "earth"],
    accessory: ["doorPack", "earth"],
    earth: ["battery", "harness"],
    wash: ["switchgear"],
  };
  deeper.push(...(nearby[selected] ?? []));
  if (selected === "engine") {
    if (!active || ["block", "crank", "pistons"].includes(active))
      deeper.push("bottom");
    if (!active || ["pulley", "cover", "crank"].includes(active))
      deeper.push("timing");
    if (!active || ["sump", "block"].includes(active)) deeper.push("oil");
  }
  if (
    (selected === "axles" && active !== "rear") ||
    (selected === "steering" && active === "rods") ||
    (selected === "wheels" && active === "hub")
  )
    deeper.push("frontAxle", "knuckle", "hub");
  if (selected === "chassis" || selected === "axles")
    deeper.push("frontRide", "rearRide");
  if (selected === "frontAxle" || selected === "knuckle")
    deeper.push("frontRide", "steerBox", "frontBrake");
  if (selected === "steering") deeper.push("steerPump", "steerBox");
  if (selected === "steerPump") deeper.push("steerBox");
  if (selected === "steerBox") deeper.push("steerPump", "knuckle");
  if (selected === "brakes")
    deeper.push(
      "pedal",
      "vacuum",
      "bias",
      "frontBrake",
      "rearDisc",
      "rearDrum",
    );
  if (selected === "frontRide") deeper.push("frontAxle", "rearRide");
  if (selected === "rearRide") deeper.push("frontRide", "bias");
  if (selected === "pedal") deeper.push("vacuum", "bias", "frontBrake");
  if (selected === "vacuum" || selected === "frontBrake") deeper.push("pedal");
  if (selected === "bias" || selected === "rearDiff")
    deeper.push("rearDisc", "rearDrum");
  if (selected === "rearDisc" || selected === "rearDrum")
    deeper.push("bias", "rearRide");
  if (selected === "gearbox") deeper.push("manual", "automatic", "transfer");
  if (selected === "axles") deeper.push("rearDiff", "locks");
  if (selected === "manual" || selected === "automatic")
    deeper.push("transfer");
  if (selected === "transfer") deeper.push("rearDiff", "locks");
  if (selected === "rearDiff" || selected === "frontAxle") deeper.push("locks");
  if (selected === "locks") deeper.push("transfer", "frontAxle", "rearDiff");
  if (selected === "battery")
    deeper.push("distribution", "changeover", "harness");
  if (selected === "starter") deeper.push("startControl", "changeover");
  if (selected === "startControl") deeper.push("starter", "changeover");
  if (selected === "changeover") deeper.push("battery", "startControl");
  if (selected === "glow") deeper.push("preheat");
  if (selected === "preheat") deeper.push("glow", "distribution");
  if (selected === "harness")
    deeper.push("distribution", "alternator", "startControl", "preheat");
  if (selected === "distribution" || selected === "alternator")
    deeper.push("harness", "battery");
  return deeper.map((k) => (
    <button key={k} className={styles.inspect} onClick={() => follow(k, null)}>
      <PartIcon group={k} /> Explore {systems[k].name}
    </button>
  ));
}
type Place = {
  mode?: string;
  subset?: string;
  group: Part;
  id: string | null;
  cylinder: number;
};
function belongsToPair(id: string | null, n: number) {
  return (
    !id ||
    !n ||
    [
      "piston" + n,
      "topRing",
      "second",
      "oilRing",
      "pin",
      "clips",
      "bush",
      "rod",
      "cap",
      "rodBolts",
      "bearing",
    ].includes(id) ||
    belongsToHead(id, n)
  );
}
function belongsToHead(id: string | null, n: number) {
  return (
    !id ||
    !n ||
    [
      "shims",
      "lifters",
      "keepers",
      "retainers",
      "springs",
      "seats",
      "seals",
      "guides",
      "intake" + n,
      "exhaust" + n,
    ].includes(id)
  );
}
export function VehicleMap({
  renderCase,
  renderMark,
  session,
  local,
  children,
  initial = null,
  openAssembly = false,
  initialOntology,
  initialDrive,
  initialWorkspace,
  initialNoStart,
  initialWork,
  initialBuild,
  initialMeter,
  initialMotion,
  initialPractice,
  initialComponent = null,
  startAssembled = false,
  startSection = false,
  initialCylinder = 0,
  initialConfiguration,
  initialSubset,
  initialBody,
  initialPanel,
  initialSide,
  initialElevation,
}: {
  children?: ReactNode;
  session?: DiagnosticSession;
  renderMark?: (target: string) => ReactNode;
  renderCase?: (
    part: Part | null,
    component: string | null,
    garage: Garage,
  ) => ReactNode;
  local?: {
    pump: PumpReference;
    facts: PumpFact[];
    fuel?: FuelBook;
    truck?: TruckRecord;
    photos?: PhotoBook;
  };
  initial?: Part | null;
  openAssembly?: boolean;
  initialOntology?: boolean;
  initialDrive?:
    boolean | "metering" | "governor" | "boost" | "timer" | "running" | "cold";
  initialWorkspace?: boolean;
  initialNoStart?: boolean;
  initialWork?: boolean;
  initialBuild?: boolean;
  initialMeter?: boolean;
  initialMotion?: string;
  initialPractice?: boolean;
  initialComponent?: string | null;
  startAssembled?: boolean;
  startSection?: boolean;
  initialCylinder?: number;
  initialConfiguration?: string;
  initialSubset?: string;
  initialBody?: string;
  initialPanel?: string;
  initialSide?: string;
  initialElevation?: string;
}) {
  const controls = useGarageControls();
  const garage = useGarage(local?.truck, session?.vehicle);
  const truck = garage.record;
  const scope = [
    truck?.id,
    truck?.model,
    truck?.engine,
    truck?.month,
    truck?.market,
  ].join("/");
  const [options, setOptions] = useState<{ scope: string; data: Profile }>();
  const factory = useFactoryReference(initialConfiguration, !session && !local && !truck && !garage.loading);
  const preset = factory.selected;
  const engineMismatch =
    session?.vehicle.engineCode === "1HZ" ||
    (!!truck?.engine && truck.engine.toUpperCase() !== "1HD-T");
  const profile = useMemo(() => {
    const view =
      preset ? choicesOf(preset) : options?.scope === scope ? options.data : referenceProfile(truck);
    return engineMismatch ? { ...view, engine: "1" } : view;
  }, [scope, options, engineMismatch, truck, preset]);
  function compare(data: Profile) {
    factory.request("");
    setOptions({ scope, data });
  }
  const [reference, setReference] = useState<FuelBook | undefined>(local?.fuel);
  const [kit, setKit] = useState<{ photos: PhotoBook; fuel?: FuelBook }>();
  const activeKit =
    kit && kit.photos.vehicle === truck?.id ? kit : garage.library;
  const book = activeKit ? activeKit.fuel : reference;
  const trainingBook = session ? undefined : book;
  function load(fuel?: FuelBook) {
    if (activeKit) setKit({ ...activeKit, fuel });
    else setReference(fuel);
  }
  async function importKit(value: unknown) {
    const graph = (await api.pumpReference()).diagnostics;
    if (!graph) throw Error("Missing diagnostic graph");
    const { record, photos, fuel } = readPrivateKit(value, graph);
    const existing = garage.state.trucks.find((t) => t.id === record.id);
    if (existing) {
      if (
        existing.family !== record.family ||
        !photos.views.every((v) =>
          existing.entries.some((e) => e.kind === "photo" && e.id === v.entry),
        )
      )
        throw Error("Mismatched profile");
      garage.activate(existing.id);
    } else garage.put(record);
    setKit({ photos, fuel });
    setTouring(true);
  }
  const owner = useAccount();
  const mapEnabled = !session && !children;
  const [planning, planMode] = useState(!!initialWork || !!initialNoStart);
  const [troubleshooting, disclose] = useState(!!initialNoStart);
  const historyAccess=useRef<HistoryAccess>(null);
  const [mount, highlightMount] = useState<MountPreview>();
  const comparing=useRef(false);
  useLayoutEffect(()=>{comparing.current=!!mount && !mount.planned},[mount]);
  const [collapsed, collapse] = useState(false);
  const [planHost, mountPlan] = useState<HTMLDivElement | null>(null);
  const [hood, openHood] = useState(false);
  const [row, showRow] = useState(false);
  const [holder, pointTo] = useState(
    initial === "injectors" ? initialCylinder : 0,
  );
  const [selected, setSelected] = useState(initial);
  const [systemsClosed, closeSystems] = useState(false);
  const [expandedSheet, expandSheet] = useState(false);
  const [category, setCategory] = useState<SystemName>(
    parts[initial ?? "engine"][0],
  );
  // Moving to a location updates the browser. Browsing a category alone
  // never selects a part, changes the camera or supplies a service job.
  const select = useCallback(
    (id: Part | null) => {
      setSelected(id);
      if (id) setCategory(parts[id][0]);
    },
    [setSelected, setCategory],
  );
  const [amount, setAmount] = useState(initial ? 85 : 0);
  const [appearance, setTouring] = useState<boolean>();
  const touring = appearance ?? !!(local?.photos || garage.library);
  const [solo, isolate] = useState(openAssembly);
  const [builder, visitBuild] = useState<import("./BuildStudio").Visit | undefined>(
    initialBuild ? {active: true} : undefined,
  );
  const [showBuild,previewBuild]=useState(false);
  // The same in-memory comparison as the exploded dashboard. This is
  // not an observation about fitted equipment and never writes to Garage.
  const driveSide = profile.fasciaSide === "1" ? "LHD" : "RHD";
  const [paint,paintTruck]=useState("#771b29");
  const [imperial,setImperial]=useState(false);
  const [swing, setSwing] = useState(false);
  const [interiorView, setInteriorView] = useState<PanelPick>();
  function openPanel(value:boolean) {
    setInteriorView(undefined);
    setSwing(value);
  }
  const [spans,setSpans]=useState<number[]>();
  function openBuilder(slot?:Slot,request?:string) {
    if(large)exitWorkspace();
    expandSheet(false);
    setTray(null);
    visitBuild({active:true,slot,request});
  }
  function hideBuild(){
    visitBuild(current=>current?.active?{...current,active:false}:current);
  }
  // Body dimensions are an independent comparison. Use an existing 1HD-T
  // illustration for each family unless the visitor explicitly picked a shell.
  const [chosenBody, setBody] = useState<BodyKey | undefined>(() =>
    initialBody ? readBody(initialBody) : undefined,
  );
  const body = chosenBody ?? (preset?.model === "HDJ80" ? "uk92" : defaultBody);
  const [plane, setPlane] = useState<Elevation | undefined>(() =>
    !initial ? readElevation(initialElevation) : undefined,
  );
  const elevation = !solo && amount === 0 ? plane : undefined;
  const [surface, chooseSurface] = useState<PanelPick | undefined>(() => {
    const id = readPanel(initialPanel);
    if (id && !initial && !readElevation(initialElevation))
      return panelPick(id, initialSide === "rh" ? -1 : 1);
  });
  const [detachedSurface, detach] = useState<PanelPick>();
  const detached = !!surface && surface === detachedSurface;
  const [exteriorKit, setExteriorKit] = useState(touringKit);
  const picked = !elevation && !solo && !amount ? surface : undefined;
  const [exposed, setExposed] = useState(true);
  const [detail, setDetail] = useState(
    startAssembled || startSection
      ? 0
      : initialMotion
        ? motionSeparation(initial)
        : 100,
  );
  const [station, chooseStation] = useState(
    (initial === "pump" && initialComponent === "delivery") || belongsToPair(initialComponent, initialCylinder) ? initialCylinder : 0,
  );
  const headView = solo && selected === "valvetrain";
  const bottomView = solo && selected === "bottom";
  const corner =
    solo &&
    [
      "frontRide",
      "rearRide",
      "steerPump",
      "steerBox",
      "pedal",
      "vacuum",
      "bias",
      "frontBrake",
      "rearDisc",
      "rearDrum",
      "manual",
      "automatic",
      "transfer",
      "rearDiff",
      "locks",
      "frontAxle",
      "knuckle",
      "hub",
    ].includes(selected ?? "");
  const cylinder = headView || bottomView ? station : 0;
  const [section, setSection] = useState(startSection);
  const [component, setComponent] = useState<string | null>(initialComponent);
  const [closeup, setCloseup] = useState(false);
  const [browseAll, listAll] = useState(false);
  const [query, search] = useState("");
  const [trail, setTrail] = useState<Place[]>([]);
  const [labels, setLabels] = useState(false);
  const workspace = useRef<HTMLElement>(null);
  const [large, enlarge] = useState(!!initialWorkspace);
  const [tray, setTray] = useState<"parts" | "tools" | null>(
    initialPractice ? "tools" : null,
  );
  const [graphOpen, openGraph] = useState<
    | boolean
    | "drive"
    | "metering"
    | "governor"
    | "boost"
    | "timer"
    | "running"
    | "cold"
  >(
    initialDrive === "running" || initialDrive === "cold"
      ? initialDrive
      : initialDrive === "timer"
        ? "timer"
        : initialDrive === "boost"
          ? "boost"
          : initialDrive === "governor"
            ? "governor"
            : initialDrive === "metering"
              ? "metering"
              : initialDrive
                ? "drive"
                : false,
  );
  function exitWorkspace() {
    setTray(null);
    enlarge(false);
  }
  useWorkspace(workspace, large, () =>
    tray ? setTray(null) : exitWorkspace(),
  );
  const [meterEntry, consumeMeter] = useState(initialMeter);
  const [state, setState] = useState("Building the model…");
  const inspector = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<ReturnType<typeof scene> | null>(null);
  const active = solo ? component : null;
  const deliveryPosition = selected === "pump" && active === "delivery" ? station : 0;
  const [subset, chooseSubset] = useState<string | undefined>(initialSubset);
  const sub = solo ? findSubset(selected, subset, active) : undefined;
  const [entry, transfer] = useState<import("./engineCycle").PumpTransfer>();
  const [startCluster, requestCluster] = useState(false);
  const [startPractice, prepare] = useState(!!initialPractice);
  const [launch, advanceLaunch] = useState(0);
  const [motion, setMotion] = useState(initialMotion ?? "");
  const playable = solo && !sub && !closeup && !cylinder ? selected : null;
  const { routes, route, together, example } = useMemo(() => {
    const routes = playable ? optionsFor(playable, profile) : [];
    const route = routes.find(
      (r) => r.id === (motion === "running" ? "cycle" : motion),
    );
    return {
      routes,
      route,
      together: motion === "running" && !!route,
      example: illustratedProfile(profile, route),
    };
  }, [playable, profile, motion]);
  function motionSeparation(assembly: Part | null) {
    if (assembly === "alternator" || assembly === "automatic") return 62;
    return 0;
  }
  function switchMode(
    id: string,
    part: string | null = null,
    keepTrail = false,
  ) {
    const mode = engineModes.find(
      (r) => r.id === (id === "running" ? "cycle" : id),
    );
    if (!mode) return;
    const assembly = mode.assembly as Part;
    if (!optionsFor(assembly, profile).includes(mode)) return;
    select(assembly);
    setMotion(id);
    setComponent(part);
    chooseStation(0);
    chooseSubset(undefined);
    setCloseup(false);
    setSection(assembly === "injectors");
    setExposed(true);
    setDetail(motionSeparation(assembly));
    if (!keepTrail) setTrail([]);
    search("");
    return true;
  }
  function joinEngine(input?: import("./engineCycle").PumpTransfer) {
    if (!switchMode("running")) return false;
    transfer(input);
    advanceLaunch((k) => k + 1);
    isolate(true);
    setTray(input ? "tools" : null);
    scrollInfo();
    return true;
  }
  // Deep links initialize the viewer only once. A menu visit starts a clean
  // run in the existing canvas, leaving the local build and case data intact.
  const openRunning = useEffectEvent((event: Event) => {
    if (!joinEngine()) return;
    event.preventDefault();
    hideBuild();
    planMode(false);
    expandSheet(false);
    collapse(false);
    listAll(false);
    enlarge(false);
    openGraph(false);
    consumeMeter(false);
    requestCluster(false);
    prepare(false);
    chooseSurface(undefined);
    setPlane(undefined);
    if (together) engine.current?.reset();
  });
  useEffect(() => {
    if (!mapEnabled || local) return;
    const open = (event: Event) => openRunning(event);
    window.addEventListener("cruiser-running-engine", open);
    return () => window.removeEventListener("cruiser-running-engine", open);
  }, [mapEnabled, local]);
  function chooseRoute(id: string) {
    requestCluster(false);
    if (!id) transfer(undefined);
    if (id === "running" || engineModes.some((m) => m.id === id))
      return switchMode(id);
    if (id && !route) {
      setDetail(motionSeparation(selected));
      setExposed(true);
    }
    setMotion(id);
    if (id && selected !== "frontAxle" && selected !== "rearDiff") setComponent(null);
  }
  const quick = selected ? hardwareChoices[selected] : undefined;
  const switchKey =
    quick?.key ??
    (selected === "transfer"
      ? "transfercase"
      : selected === "rearDiff"
        ? "rearcarrier"
        : null);
  const sections = solo && selected ? subassemblies[selected] : undefined;
  function configure(p: Profile, switchLayout = false) {
    if (
      p.taildoor !== profile.taildoor &&
      (p.taildoor === "0" || p.taildoor === "1")
    )
      p = { ...p, gateType: p.taildoor };
    if (
      p.gateType !== profile.gateType &&
      p.gateType &&
      p.taildoor &&
      p.taildoor !== "2" &&
      p.gateType !== p.taildoor
    )
      p = { ...p, taildoor: "" };
    compare(p);
    if ((selected === "rearFull" || selected === "rearSemi") &&
        (switchLayout || p.rearend !== profile.rearend) && p.rearend) {
      const next = p.rearend === "1" ? "rearSemi" : "rearFull";
      if (next !== selected) jump(next, null);
    }
    if (
      (selected === "liftGate" || selected === "swingGate") &&
      p.gateType &&
      (p.gateType !== profile.gateType || switchLayout)
    ) {
      const next = p.gateType === "1" ? "swingGate" : "liftGate";
      if (next !== selected) jump(next, null);
    }
    if (
      (selected === "rearDrum" || selected === "rearDisc") &&
      (switchLayout || p.rearbrake !== profile.rearbrake) &&
      (p.rearbrake === "0" || p.rearbrake === "1")
    ) {
      const next = p.rearbrake === "0" ? "rearDisc" : "rearDrum";
      if (next !== selected) jump(next, null);
    }
    if (active && !available(p, selected + "." + active)) reveal(null);
    setTrail((t) =>
      t.filter((a) => !a.id || available(p, a.group + "." + a.id)),
    );
    if (sub?.variant && !available(p, sub.variant)) chooseSubset(undefined);
  }
  const pumpView = solo && selected === "pump";
  const injectorView = solo && selected === "injectors";
  const cut =
    injectorView &&
    (route?.id === "needle" ? exposed : section && detail === 0);
  const [sequence,walk]=useState<Slice>();
  const studyScope=JSON.stringify([selected,sub?.id,profile]);
  const studying=solo && !!selected && !route && !cut && !closeup && !cylinder && (!graphOpen || selected!=="pump") && !large;
  const step=studying && sequence?.scope===studyScope && sequence.active===active ? sequence : undefined;
  if (sequence && !step) walk(undefined);
  // Share a single drawing choice between service steps and the slider.
  // Keep it out of fitment evidence and forget it on a profile change or exit.
  const [hubView, rememberHub] = useState<{profile: Profile; sample: Profile}>();
  const hubSample = hubView?.profile === profile ? hubView.sample : undefined;
  if (solo && selected === "hub" && !profile.coupling) {
    const sample = closedProfile("hub",profile,active,sub?.parts,hubSample?.coupling);
    if (sample.coupling !== hubSample?.coupling) rememberHub({profile, sample});
  } else if (hubView) rememberHub(undefined);
  const position = solo ? detail : amount;
  function change(value: number) {
    walk(undefined);
    if (!solo) {
      showRow(false);
      openHood(false);
    }
    chooseSurface(undefined);
    setPlane(undefined);
    setSection(false);
    if (solo) setDetail(value);
    else setAmount(value);
  }
  const current = selected && parts[selected];
  const node = selected && partDetail(selected, active);
  const group = selected && systems[selected];
  const showSlider =
    !closeup ||
    (pumpView &&
      ["delivery", "feed", "boost", "solenoid"].includes(component ?? ""));
  const previous = trail.at(-1);
  function scrollInfo() {
    inspector.current?.scrollTo({ top: 0 });
    if (
      workspace.current?.hasAttribute("data-map") &&
      window.matchMedia("(max-width:850px)").matches
    ) {
      window.scrollTo({ top: 0 });
    }
  }
  const hasCase = !!renderCase;
  // Keep existing Garage bookmarks and shared links working after moving the form.
  useEffect(() => {
    if (!mapEnabled || !hasCase) return;
    function openCase() {
      if (window.location.hash !== "#diagnosis") return;
      planMode(true);
      collapse(false);
      disclose(true);
      scrollInfo();
    }
    const frame = requestAnimationFrame(openCase);
    window.addEventListener("hashchange", openCase);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", openCase);
    };
  }, [mapEnabled, hasCase]);
  function pick(id: Part) {
    collapse(false);
    pointTo(0);
    showRow(false);
    if (large) setTray(null);
    listAll(false);
    if (mapEnabled && !large) search("");
    chooseSurface(undefined);
    setPlane(undefined);
    if (!amount && !["grille", "bonnet", "cabin", "wheels"].includes(id))
      setAmount(78);
    select(id);
    setComponent(null);
    setCloseup(false);
    setTrail([]);
    scrollInfo();
  }
  function reveal(id: string | null) {
    collapse(false);
    setComponent(id);
    if (!id) setCloseup(false);
    if (id && !route && !cut && detail < 48 && !closeup) setDetail(100);
    scrollInfo();
  }
  function jump(group: Part, id: string | null) {
    expandSheet(false);
    listAll(false);
    if (group !== "injectors" || group !== selected) pointTo(0);
    collapse(false);
    setPlane(undefined);
    chooseSubset(
      group === selected && id && sub?.parts.includes(id) ? sub.id : undefined,
    );
    select(group);
    const stayInSection = cut && group === "injectors";
    setSection(stayInSection);
    if (
      (group !== "valvetrain" && group !== "bottom") ||
      !belongsToPair(id, cylinder)
    )
      chooseStation(0);
    setComponent(id && available(profile, group + "." + id) ? id : null);
    setDetail(stayInSection ? 0 : 100);
    setCloseup(false);
    isolate(true);
    search("");
    scrollInfo();
  }
  // Open in 3D can cross assembly boundaries. Stay on the current
  // crank angle while both sides belong to the running engine.
  function visitPart(group: Part, id: string | null, backTo?: string) {
    const next = engineModes.find((m) => m.assembly === group);
    if (
      route &&
      engineModes.includes(route) &&
      next &&
      optionsFor(group, profile).includes(next) &&
      (!id || available(profile, group + "." + id))
    ) {
      switchMode(backTo ?? next.id, id, true);
      scrollInfo();
    } else jump(group, id);
  }
  const follow: Follow = (group, id) => {
    if (selected)
      setTrail((t) => [
        ...t.slice(-24),
        {
          group: selected,
          id: active,
          cylinder,
          subset: sub?.id,
          mode: together ? "running" : undefined,
        },
      ]);
    visitPart(group, id);
  };
  function whole() {
    collapse(false);
    expandSheet(false);
    listAll(false);
    chooseSurface(undefined);
    openPanel(false);
    setPlane(undefined);
    chooseSubset(undefined);
    chooseStation(0);
    setSection(false);
    setComponent(null);
    setCloseup(false);
    setTrail([]);
    isolate(false);
    search("");
    scrollInfo();
  }
  const holderPosition = selected === "injectors" ? holder : 0;
  const deskSite: Site = {
    part: selected,
    component: active ?? (holderPosition ? "holder" : component),
    cylinder: holderPosition,
  };
  function locate({ part, component, cylinder }: Site) {
    whole();
    setAmount(0);
    openHood(!!part);
    showRow(part === "injectors");
    select(part);
    pointTo(cylinder ?? 0);
    setComponent(component ?? null);
    setLabels(false);
    setMotion("");
  }
  function inspectAssembly(id: Part) {
    // A quick jump outside the engine bay opens the assembly on its own.
    // Use the normal selection path so the inspector and planner follow it.
    whole();
    setAmount(0);
    openHood(false);
    showRow(false);
    pointTo(0);
    setLabels(false);
    setMotion("");
    jump(id, null);
    setDetail(0);
  }
  function toggleHood() {
    if (!comparing.current) locate({ part: null });
    openHood(!hood);
  }
  function selectHolder(n: number) {
    if (!solo) locate({ part: "injectors", component: "holder", cylinder: n });
    else {
      pointTo(n);
      setComponent("holder");
    }
  }
  function inspectSite() {
    if (!selected) return;
    jump(
      selected,
      selected === "injectors" ? "holder" : (deskSite.component ?? null),
    );
    setMotion("");
    setDetail(0);
  }
  const pickPiece = useEffectEvent((id: string, position?: number) => {
    if (selected === "pump") chooseStation(id === "delivery" ? position ?? 0 : 0);
    reveal(id);
  });
  // The stock carrier has a modeled hinge. Touring equipment remains
  // explicitly removable until the aftermarket bracket is identified.
  const carrier = touring && exteriorKit.spare;
  const opening = openingFor(picked,profile,carrier);
  const cabinOpen = !!opening && swing && !detached && !!picked;
  const inside = cabinOpen && interiorView === picked;
  function inspectPanel(p:PanelPick){
    chooseSurface(p);
    detach(undefined);
    openHood(false);
    openPanel(!!openingFor(p,profile,carrier));
  }
  const surfaceHit = useEffectEvent((p:PanelPick)=>{
    if (opening && opening===openingFor(p,profile,carrier) && picked?.side===p.side && swing) {
      openPanel(false);
      chooseSurface(undefined);
    } else inspectPanel(p);
  });
  const plainTruck = !solo && !picked && !elevation && !amount;
  const inMap = mapEnabled && !large;
  const servicePart = [
    "injectors",
    "filter",
    "radiator",
    "pump",
    "turbo",
  ].includes(selected ?? "");
  const quickFocus =
    inMap &&
    ((plainTruck && (!selected || selected === "engine" || servicePart)) ||
      (solo && !route && !sub && servicePart));
  useEffect(() => {
    let mounted = true;
    import("./scene")
      .then(({ scene }) => {
        if (!mounted || !host.current) return;
        engine.current = scene(
          host.current,
          (id, n, partId) => {
            collapse(false);
            if (id === "bonnet" && n === 0) {
              chooseSurface(undefined);
              openPanel(false);
              openHood((v) => !v);
              if (comparing.current) return;
              showRow(false);
              select(null);
              pointTo(0);
              setComponent(null);
              scrollInfo();
              return;
            }
            if (id === "injectors" && n !== undefined) showRow(true);
            else showRow(false);
            pointTo(id === "injectors" ? (n ?? 0) : 0);
            setComponent(partId && partDetail(id, partId) ? partId : null);
            setPlane(undefined);
            chooseSurface(undefined);
            select(id);
            setTrail([]);
            search("");
            scrollInfo();
          },
          (id, n) => pickPiece(id, n),
          (hit) => {
            collapse(false);
            select(null);
            surfaceHit(hit);
            search("");
            setTrail([]);
            scrollInfo();
          },
        );
        setState("");
      })
      .catch(() => {
        if (mounted) setState(noWebGL);
      });
    return () => {
      mounted = false;
      engine.current?.dispose();
      engine.current = null;
    };
  }, [select]);
  useLayoutEffect(() => {
    engine.current?.update(
      selected,
      position,
      solo,
      active,
      closeup,
      step?.example ?? hubSample ?? example,
      touring,
      cut,
      deliveryPosition || holderPosition || cylinder,
      sub?.parts,
      body,
      elevation,
      picked,
      exteriorKit,
      detached,
      trainingBook,
      undefined,
      route,
      exposed,
      together,
      mapEnabled
        ? {
            open: hood,
            row: hood && row && selected === "injectors",
            cylinder: holderPosition,
          }
        : undefined,
      swing,
      step?.separated,
      inside,
    );
    if(picked && engine.current) {
      const span = engine.current.span(picked);
      let disposed=false;
      queueMicrotask(()=>{if(!disposed)setSpans(span)});
      return ()=>{disposed=true};
    }
  }, [
    inside,
    swing,
    hubSample,
    selected,
    position,
    solo,
    state,
    holderPosition,
    deliveryPosition,
    hood,
    row,
    mapEnabled,
    active,
    closeup,
    example,
    touring,
    cut,
    cylinder,
    sub,
    body,
    elevation,
    picked,
    exteriorKit,
    detached,
    trainingBook,
    route,
    exposed,
    together,
    step,
  ]);
  useEffect(() => {
    engine.current?.finish(paint,imperial);
  }, [paint,imperial,state]);
  useLayoutEffect(() => {
    engine.current?.proposal(mount);
  }, [mount, state]);
  useEffect(() => {
    engine.current?.labels(labels && !elevation && !picked);
  }, [labels, state, elevation, picked]);
  const canStudyDrive = !!(pumpView && !engineMismatch && driveRoute(example));
  const canMeter = canStudyDrive && hasMetering(example);
  const canGovern = canMeter && hasGovernor(example);
  const canBoost = canGovern && hasBoost(example);
  const joined = canStudyDrive && canRun(example);
  const canCold =
    joined && coldFit(example, session?.vehicle.acsdConfiguration) !== "absent";
  const runMode =
    graphOpen === "cold" && canCold
      ? "cold"
      : graphOpen === "running" && joined
        ? "running"
        : null;
  function openRun(mode: "running" | "cold") {
    setTray(null);
    openGraph(mode);
  }
  const canTimer = canStudyDrive && hasTimer(example);
  function openTimer() {
    setTray(null);
    openGraph("timer");
  }
  function openBoost() {
    setTray(null);
    openGraph("boost");
  }
  function openGovernor() {
    setTray(null);
    openGraph("governor");
  }
  function openMetering() {
    setTray(null);
    openGraph("metering");
  }
  function openDrive() {
    setTray(null);
    openGraph("drive");
  }
  function explodeDrive(key: PumpTarget) {
    setMotion("");
    jump("pump", destination(key).id);
    chooseSubset(undefined);
  }
  const view = runMode
    ? runMode
    : graphOpen === "timer" && canTimer
      ? "timer"
      : graphOpen === "boost" && canBoost
        ? "boost"
        : graphOpen === "governor" && canGovern
          ? "governor"
          : graphOpen === "metering" && canMeter
            ? "metering"
            : graphOpen === "drive" && canStudyDrive
              ? "drive"
              : cut
                ? "cutaway"
                : solo && detail === 0
                  ? "assembled"
                  : null;
  useEffect(() => {
    if (children || session || local) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("practice");
    // Links from Garage and case pages can open a mode without carrying a draft.
    if (!builder?.active) url.searchParams.delete("build");
    if (!planning) {
      url.searchParams.delete("work");
      if (together) {
        url.searchParams.delete("symptom");
        if (url.hash === "#diagnosis") url.hash = "";
      }
    }
    if (picked) url.searchParams.set("panel", picked.id);
    else url.searchParams.delete("panel");
    if (picked?.side === -1) url.searchParams.set("side", "rh");
    else url.searchParams.delete("side");
    if ((chosenBody && (preset || body !== defaultBody)) || elevation) url.searchParams.set("shell", body);
    else url.searchParams.delete("shell");
    if (elevation) url.searchParams.set("elevation", elevation);
    else url.searchParams.delete("elevation");
    if (solo && selected) url.searchParams.set("assembly", selected);
    else url.searchParams.delete("assembly");
    if (route) url.searchParams.set("trace", together ? "running" : route.id);
    else url.searchParams.delete("trace");
    if (sub) url.searchParams.set("focus", sub.id);
    else url.searchParams.delete("focus");
    if (cylinder || (solo && holderPosition) || deliveryPosition)
      url.searchParams.set("cylinder", String(cylinder || holderPosition || deliveryPosition));
    else url.searchParams.delete("cylinder");
    if (large) url.searchParams.set("workspace", "1");
    else url.searchParams.delete("workspace");
    if (meterEntry) url.searchParams.set("view", "meter");
    else if (view) url.searchParams.set("view", view);
    else url.searchParams.delete("view");
    if (preset) url.searchParams.set("configuration", preset.id);
    else if (!garage.loading && (!factory.requested || !factory.enabled || factory.status !== "local"))
      url.searchParams.delete("configuration");
    if (active) url.searchParams.set("component", active);
    else url.searchParams.delete("component");
    if (url.href !== window.location.href)
      window.history.replaceState(null, "", url);
  }, [
    children,
    session,
    local,
    builder?.active,
    planning,
    selected,
    solo,
    active,
    route,
    together,
    meterEntry,
    large,
    view,
    holderPosition,
    deliveryPosition,
    preset,
    factory.requested,
    factory.enabled,
    factory.status,
    garage.loading,
    cylinder,
    sub,
    body,
    chosenBody,
    elevation,
    picked,
  ]);
  const term = query.trim().toLowerCase();
  const target = selected ? selected + (active ? "." + active : "") : "";
  const focusKey = picked ? describePanel(picked, profile).target : target;
  useGarageCommands("model", (cmd) => {
    if (joined && cmd === "show running pump") {
      openRun("running");
      return true;
    }
    if (canCold && cmd === "show cold start") {
      openRun("cold");
      return true;
    }
    if (canTimer && cmd === "show automatic advance") {
      openTimer();
      return true;
    }
    if (canBoost && cmd === "show boost compensator") {
      openBoost();
      return true;
    }
    if (canGovern && cmd === "show governor") {
      openGovernor();
      return true;
    }
    if (canMeter && cmd === "show fuel delivery") {
      openMetering();
      return true;
    }
    if (
      canStudyDrive &&
      (cmd === "animate relationship" || cmd === "show drive")
    ) {
      openDrive();
      return true;
    }
    const part = namedPart(cmd);
    if (part || cmd === "show pump" || cmd === "show the pump") {
      setTray(null);
      jump("pump", part ?? null);
      return true;
    }
    switch (cmd) {
      case "zoom in":
        engine.current?.zoom(1.25);
        break;
      case "zoom out":
        engine.current?.zoom(0.8);
        break;
      case "reset view":
        engine.current?.reset();
        break;
      case "explode":
      case "exploded view":
      case "explode view":
      case "reassemble":
      case "assemble":
        setCloseup(false);
        change(cmd.startsWith("explode") ? 100 : 0);
        setTray(null);
        break;
      case "open ontology":
      case "show ontology":
      case "ontology":
        if (!focusKey) return false;
        setTray(null);
        openGraph(true);
        break;
      case "show parts":
        enlarge(true);
        setTray("parts");
        break;
      case "show truck":
        setTray(null);
        whole();
        break;
      case "exit full screen":
        exitWorkspace();
        break;
      default:
        return false;
    }
    return true;
  });
  const hits =
    truck && term
      ? truck.entries.filter((e) => searchable(e).includes(term))
      : [];
  const linked = [...new Set(hits.flatMap((e) => e.targets))];
  function visitRecord(t: string) {
    setTray(null);
    chooseSurface(undefined);
    setPlane(undefined);
    const d = destination(t);
    if (!available(profile, t)) {
      chooseSubset(undefined);
      chooseStation(0);
      compare(referenceProfile(truck));
      select(d.assembly);
      setComponent(d.id);
      isolate(true);
      setCloseup(false);
      search("");
      setTrail([]);
      setDetail(100);
      scrollInfo();
      return;
    }
    follow(d.assembly, d.id);
  }
  const shortcuts = quickResults(term);
  function focusStudy(id: Part, focus: string) {
    if (large) setTray(null);
    follow(id, null);
    chooseSubset(focus);
  }
  function equipmentNote(target: string) {
    const rules = [...new Set([...requirements(target.split(".")[0]), ...requirements(target)])];
    const hidden = rules.filter(rule => restriction(profile,[rule]).conflict);
    return hidden.length ? "Requires " + restriction(profile, hidden).label + " · see Variants" : "";
  }
  const visible = ids.filter((id) =>
    inMap && !term
      ? parts[id][0] === category
      : [
          ...parts[id].slice(0, 3),
          ...systems[id].parts
            .map((p) => p.name),
        ]
          .join(" ")
          .toLowerCase()
          .includes(term),
  );
  const title = node?.name ?? group?.name;
  const ambiguousDiff = selected === "axles" && active === "diff";
  const listing = selected && selected!=="damper" && !ambiguousDiff && catalogueReference(selected, active);
  const buildSlot = selected && slots.find(k=>buildSites[k].targets.some(t=>
    active ? t===selected+"."+active : t.startsWith(selected+".")));
  const suppressExample = referenceMismatch(profile, truck, engineMismatch) ||
    (selected === "injectors" && profile.nozzle === "2");
  const relations = selected && (
    <>
      {[
        "tank",
        "filter",
        "lines",
        "pipes",
        "injectors",
        "pump",
        "engine",
        "bottom",
        "timing",
        "oil",
        "battery",
        "starter",
        "startControl",
        "changeover",
        "alternator",
        "glow",
        "preheat",
        "distribution",
        "harness",
        ...coachAssemblies,
        "headlamp",
        "bodyLamps",
        "switchgear",
        "meters",
        "wash",
        "blower",
        "heater",
        "cooler",
        "compressor",
        "climate",
        "accessory",
        "doorPack",
        "earth",
        "frontRide",
        "rearRide",
        "steerPump",
        "steerBox",
        "pedal",
        "vacuum",
        "bias",
        "frontBrake",
        "rearDisc",
        "rearDrum",
        "frontProp", "rearProp", "rearFull", "rearSemi", "airBox", "atCooler",
        "supports", "throttle", "column", "brakePipes", "exhaustMounts",
        "manual",
        "automatic",
        "transfer",
        "rearDiff",
        "locks",
        "frontAxle",
        "knuckle",
        "hub",
        "valvetrain",
        "turbo",
        "radiator",
        "exhaust",
      ].includes(selected) && (
        <FuelPanel
          cloud={garage.cloud && !local}
          target={selected + (active ? "." + active : "")}
          profile={profile}
          engineLocked={engineMismatch}
          configure={configure}
          follow={follow}
          offline={local?.pump.diagnostics}
          book={book}
          load={load}
        />
      )}
      {selected==="damper" && <p className={styles.prompt}>
        <a href="https://www.monroe.com/technical-resources/shocks-101/twin-tube-vs--monotube-shocks.html" target="_blank" rel="noreferrer">Twin-tube design reference · Monroe ↗</a>
      </p>}
      {ambiguousDiff && (
        <div className={styles.prompt}>
          Choose the axle for the parts catalogue
          <button className={styles.inspect} onClick={()=>focusStudy("frontAxle","differential")}>Front differential · 43-01</button>
          <button className={styles.inspect} onClick={()=>focusStudy("rearDiff","gears")}>Rear differential · 41-01</button>
        </div>
      )}
      {listing && (
        <details className={styles.sources} key={selected + "." + active}>
          <summary>
            <BookOpen size={14} /> Parts catalogue · {listing.label}
            {listing.code && <span>{listing.code}</span>}
          </summary>
          <p>
            Japan reference · 1992 {listing.example}.{" "}
            {listing.code
              ? "The diagram callout identifies a part family. "
              : ""}
            Verify against the build plate and fitted equipment.
          </p>
          <a
            className={styles.catalogue}
            target="_blank"
            rel="noreferrer"
            href={listing.url}
          >
            Open ToyoDIY group {listing.label} ↗
          </a>
          {listing.photo && (
            <>
              <p>Photo reference · {listing.photo.caption}</p>
              <a
                className={styles.catalogue}
                href={listing.photo.url}
                target="_blank"
                rel="noreferrer"
              >
                {listing.photo.label} ↗
              </a>
            </>
          )}
        </details>
      )}
      <Connections
        cylinder={cylinder}
        group={selected}
        active={active}
        follow={follow}
        profile={profile}
      />
    </>
  );
  const evidenceScope = [
    scope,
    garage.cloud,
    profile.engine,
    profile.bacs,
    profile.market,
    profile.transmission,
    profile.acsd,
  ].join("/");
  // An unconfirmed sample applies only in the viewer. A locked assembly
  // should enter its matching demonstration, even from a focused study.
  const demos = step && selected ? optionsFor(selected,step.example) : routes;
  const motionPanel = demos.length > 0 && (
    <MotionPlayer
      key={evidenceScope + ":" + launch}
      cloud={garage.cloud && !local}
      startCluster={startCluster}
      startPractice={startPractice}
      entered={() => {
        prepare(false);
        transfer(undefined);
      }}
      entry={entry}
      explodeDrive={explodeDrive}
      fit={coldFit(example, session?.vehicle.acsdConfiguration)}
      profile={example}
      book={trainingBook}
      choices={demos}
      route={route}
      exposed={exposed}
      toggle={() => setExposed((v) => !v)}
      setRoute={chooseRoute}
      engineRef={engine}
      together={together}
      inspect={(key) => {
        const d = destination(key);
        if (together || selected !== d.assembly) {
          const mode = engineModes.find((r) => r.assembly === d.assembly);
          if (mode) switchMode(mode.id, d.id);
          else follow(d.assembly, d.id);
        } else setComponent(d.id);
      }}
      busy={!!state}
    />
  );
  const showReference = inMap && plainTruck;
  const steeringPreview = (
    <div className={styles.steeringPreview} role="group" aria-label="Steering layout preview">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="2.6"/>
        <path d="m2 10 7.5 1.5M22 10l-7.5 1.5M12 15v7"/>
      </svg>
      {(["RHD", "LHD"] as const).map(hand => <button key={hand}
        aria-pressed={driveSide === hand}
        title={(hand === "RHD" ? "Right" : "Left") + "-hand drive preview only"}
        onClick={() => compare({ ...profile, fasciaSide: hand === "LHD" ? "1" : "0" })}>{hand}</button>)}
    </div>
  );
  const exteriorStyles = (
    <div
      className={styles.paintOptions}
      role="group"
      aria-label="Illustrative exterior styles"
      title="Appearance only. Does not set installed equipment."
    >
      <button
        disabled={inMap && !planHost}
        aria-pressed={!touring}
        onClick={() => setTouring(false)}
      >
        Classic
      </button>
      <button
        disabled={inMap && !planHost}
        aria-pressed={touring}
        onClick={() => setTouring(true)}
      >
        Touring
      </button>
    </div>
  );
  const bodyReference = (
    <>
      <ReferenceData imperial={imperial} body={body} change={setBody} measuring={!!elevation} />
      {!elevation && <FactoryPicker state={factory} change={(p) => {
        setOptions(undefined);
        factory.request(p?.id ?? "");
      }} />}
    </>
  );
  const rightLabel = planning ? "plan" : "inspector";
  const content = (
    <section
      aria-label="Live vehicle map"
      data-opening={swing && !detached ? opening : undefined}
      tabIndex={-1}
      ref={workspace}
      className={styles.explorer}
      data-map={inMap || undefined}
      data-quick={quickFocus || undefined}
      data-building={(builder?.active && !large)||undefined}
      data-systems-closed={(inMap && !builder?.active && systemsClosed) || undefined}
      data-sheet={(inMap && expandedSheet && !collapsed) || undefined}
      data-planning={(inMap && planning) || undefined}
      data-collapsed={(inMap && !builder?.active && collapsed) || undefined}
      data-hood={
        mapEnabled && plainTruck ? (hood ? "open" : "closed") : undefined
      }
      data-holder={holderPosition || undefined}
      data-configuration={preset?.id}
      data-transmission={profile.transmission}
      data-delivery={deliveryPosition || undefined}
      data-workspace={large || undefined}
      data-gloves={controls?.gloves || undefined}
      data-tray={large ? tray : undefined}
    >
      {builder && <BuildStudio key={body} visit={builder} body={body} close={hideBuild} stage={engine} status={state} imperial={imperial}
        visible={showBuild} showPreview={previewBuild}
        truckView={!solo && !amount && !elevation && !mount}
        whole={()=>{whole();select(null);setAmount(0)}}
        record={local||session?undefined:truck??undefined}
        inspect={(key)=>{
          const target=destination(key);
          hideBuild();
          planMode(false);
          setTray(null);
          follow(target.assembly,target.id);
        }}/>}
      {inMap && planHost && (
        <Modes
          build={()=>{if(!builder?.active)openBuilder()}}
          building={!!builder?.active}
          planning={planning}
          change={(mode) => {
            hideBuild();
            planMode(mode);
            if (window.matchMedia("(max-width:850px)").matches) search("");
            expandSheet(false);
            listAll(false);
            collapse(false);
            scrollInfo();
          }}
        />
      )}
      {large && (
        <nav className={styles.dock} aria-label="3D workspace">
          <button
            aria-pressed={tray === "parts"}
            onClick={() => setTray(tray === "parts" ? null : "parts")}
          >
            {tray === "parts" ? <X /> : <LayoutGrid />}
            {solo ? "Parts" : "Systems"}
          </button>
          <button
            aria-pressed={tray === "tools"}
            onClick={() => setTray(tray === "tools" ? null : "tools")}
          >
            {tray === "tools" ? <X /> : <PanelRight />}
            {routes.length ? "Controls" : "Inspect"}
          </button>
          {selected && !solo && !picked && !elevation ? (
            <button
              onClick={() => {
                setTray(null);
                jump(selected, null);
              }}
            >
              <Focus />
              Isolate
            </button>
          ) : (
            <button
              disabled={!focusKey}
              aria-label="Component map"
              title={
                focusKey
                  ? "Explore connections"
                  : "Choose a system or part first"
              }
              onClick={() => {
                setTray(null);
                openGraph(true);
              }}
            >
              <Network />
              Map
            </button>
          )}
          <button onClick={exitWorkspace}>
            <Minimize2 />
            Exit
          </button>
        </nav>
      )}
      {graphOpen && focusKey && (
        <Orbit
          root={focusKey}
          initialDrive={
            runMode
              ? runMode
              : graphOpen === "timer" && canTimer
                ? "timer"
                : graphOpen === "boost" && canBoost
                  ? "boost"
                  : graphOpen === "governor" && canGovern
                    ? "governor"
                    : graphOpen === "metering" && canMeter
                      ? "metering"
                      : graphOpen === "drive" && canStudyDrive
          }
          connect={joinEngine}
          explodeDrive={explodeDrive}
          engineRef={engine}
          modelState={state}
          testKey=""
          profile={example}
          book={trainingBook}
          session={session}
          renderMark={renderMark}
          follow={(key) => {
            openGraph(false);
            visitRecord(key);
          }}
          close={() => openGraph(false)}
        />
      )}

      <aside
        className={styles.list}
        inert={builder?.active && !large}
        aria-hidden={builder?.active && !large}
        aria-label="Parts browser"
        onClick={(e) => {
          if (!large) return;
          const button = (e.target as HTMLElement).closest("button");
          if (button && !button.closest("." + styles.find)) setTray(null);
        }}
        onFocusCapture={() => {
          if (inMap && expandedSheet) expandSheet(false);
        }}
        onKeyDown={(e) => {
          if (!inMap || e.key !== "Escape" || !(browseAll || term)) return;
          e.preventDefault();
          e.stopPropagation();
          listAll(false);
          search("");
          e.currentTarget.querySelector("input")?.focus();
        }}
        data-browse={browseAll || !!term}
        data-detail={solo}
      >
        {inMap && (
          <button
            className={styles.systemsToggle}
            aria-label={systemsClosed ? "Show systems" : "Collapse systems"}
            aria-expanded={!systemsClosed}
            onClick={() => closeSystems(!systemsClosed)}
          >
            <span>
              <LayoutGrid size={16} />
              {solo ? "Components" : "Systems"}
            </span>
            {systemsClosed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </button>
        )}
        {solo && group && selected ? (
          <>
            <button
              className={styles.back}
              onClick={() => {
                whole();
                if (surface) {
                  setAmount(0);
                  select(null);
                  chooseSurface(surface);
                }
              }}
            >
              <ArrowLeft size={15} />
              Show whole truck
            </button>
            {together ? (
              <div className={styles.group}>
                <button
                  aria-pressed={true}
                  onClick={() => engine.current?.reset()}
                >
                  <PartIcon group="bottom" />
                  Running 1HD-T
                </button>
                <h4>Inspect a mechanism</h4>
                {engineModes.map((r) => (
                  <button key={r.id} onClick={() => switchMode(r.id)}>
                    <PartIcon group={r.assembly as Part} />
                    {systems[r.assembly as Part].name}
                    <ChevronRight size={14} />
                  </button>
                ))}
                <h4>Front to rear</h4>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    onClick={() => switchMode("cycle", "piston" + n)}
                  >
                    <PartIcon group="bottom" id={"piston" + n} />
                    No. {n} piston
                  </button>
                ))}
              </div>
            ) : (
              <div className={styles.group} key={selected}>
                <button aria-pressed={!active} onClick={() => reveal(null)}>
                  <PartIcon group={selected} />
                  {group.name}
                  <ChevronRight size={14} />
                </button>
                {group.parts.map(
                  ({ id, name }, i) =>
                    (!sub || sub.parts.includes(id)) &&
                    belongsToPair(id, cylinder) &&
                    available(profile, selected + "." + id) && (
                      <div key={id}>
                        {i === 0 && (
                          <h4>
                            {pumpView ? "Drive & delivery" : "Components"}
                          </h4>
                        )}
                        {selected === "starter" && id === "shaft" && (
                          <h4>Reduction drive</h4>
                        )}
                        {selected === "starter" && id === "field" && (
                          <h4>Motor & brushes</h4>
                        )}
                        {selected === "alternator" && id === "end" && (
                          <h4>Rectification</h4>
                        )}
                        {selected === "alternator" && id === "regulator" && (
                          <h4>Regulation</h4>
                        )}
                        {selected === "glow" && id === "plug1" && (
                          <h4>Cylinder stations</h4>
                        )}
                        {selected === "harness" && id === "shell" && (
                          <h4>Connector detail</h4>
                        )}
                        {bottomView && id === "block" && (
                          <h4>Block &amp; mains</h4>
                        )}
                        {bottomView && id === "topRing" && (
                          <h4>Piston &amp; rod</h4>
                        )}
                        {selected === "knuckle" && id === "race" && (
                          <h4>Birfield joint</h4>
                        )}
                        {selected === "knuckle" && id === "spindle" && (
                          <h4>Spindle</h4>
                        )}
                        {selected === "timing" && id === "lower" && (
                          <h4>Dry belt drive</h4>
                        )}
                        {selected === "oil" && id === "housing" && (
                          <h4>Oil pump</h4>
                        )}
                        {selected === "oil" && id === "cooler" && (
                          <h4>Cooling &amp; filtration</h4>
                        )}
                        {selected === "manual" && id === "counter" && (
                          <h4>Countershaft &amp; reverse</h4>
                        )}
                        {selected === "automatic" && id === "od" && (
                          <h4>Overdrive</h4>
                        )}
                        {selected === "automatic" && id === "c1" && (
                          <h4>Main train</h4>
                        )}
                        {selected === "automatic" && id === "valve" && (
                          <h4>Hydraulics</h4>
                        )}
                        {selected === "transfer" && id === "carrier" && (
                          <h4>Full-time drive</h4>
                        )}
                        {selected === "transfer" && id === "low" && (
                          <h4>Part-time drive</h4>
                        )}
                        {selected === "rearDiff" && id === "ring" && (
                          <h4>Ring &amp; carrier</h4>
                        )}
                        {selected === "locks" && id === "knob" && (
                          <h4>Axle controls</h4>
                        )}
                        {selected === "frontAxle" && id === "case" && (
                          <h4>Differential</h4>
                        )}
                        {selected === "hub" && id === "washer" && (
                          <h4>Preload &amp; locking</h4>
                        )}
                        {headView && id === "shims" && <h4>Valve stack</h4>}
                        {headView && id === "intake1" && <h4>By cylinder</h4>}
                        {pumpView && id === "timer" && (
                          <h4>Control &amp; timing</h4>
                        )}
                        <button
                          aria-label={
                            String(i + 1).padStart(2, "0") +
                            " " +
                            name +
                            (requirements(selected + "." + id).length
                              ? " · Conditional equipment"
                              : "")
                          }
                          title={
                            lesson(selected + "." + id, profile, trainingBook)
                              .hint
                          }
                          aria-pressed={active === id}
                          onClick={() => reveal(id)}
                        >
                          <PartIcon group={selected} id={id} />
                          <span className={styles.number}>
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          {name}
                          {requirements(selected + "." + id).length > 0 && (
                            <span title="Conditional equipment"> ◇</span>
                          )}
                        </button>
                      </div>
                    ),
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <div className={styles.find}>
              <label>
                <Search size={16} />
                <input
                  type="search"
                  placeholder="Find a part"
                  aria-label="Search assemblies"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <button
                aria-expanded={browseAll || !!term}
                onClick={() => {
                  listAll(!browseAll && !term);
                  search("");
                }}
              >
                <LayoutGrid size={15} />
                {browseAll || term ? "Close" : "Systems"}
              </button>
            </div>
            <div className={styles.group}>
              <button
                aria-pressed={!selected}
                onClick={() => {
                  whole();
                  select(null);
                  setAmount(0);
                  engine.current?.reset();
                }}
              >
                <Truck size={16} />
                Whole truck
              </button>
              {inMap && planning && !term && (
                <div
                  className={styles.locations}
                  role="group"
                  aria-label="Work locations"
                >
                  <h4>Work locations</h4>
                  {Object.entries(serviceOperations).map(
                    ([family, operation]) => {
                      const site = locationFor(family);
                      return (
                        site.part && (
                          <button
                            key={family}
                            aria-label={"View " + operation.name + " location"}
                            aria-pressed={
                              selected === site.part &&
                              (family !== "intercooler" ||
                                component === site.component)
                            }
                            onClick={() => locate(site)}
                          >
                            <PartIcon group={site.part} />
                            <span>
                              {operation.name}
                              <small>{operation.intent}</small>
                            </span>
                            <ChevronRight size={14} />
                          </button>
                        )
                      );
                    },
                  )}
                </div>
              )}
              {inMap && !term && (
                <SystemPicker current={category} choose={setCategory} />
              )}
              {shortcuts.parts.length>0 && <h4>Inspect together</h4>}
              {shortcuts.parts.map(([label,id,focus])=>(
                <button key={id} onClick={()=>focusStudy(id,focus)}>
                  <Focus size={14}/>{label} {equipmentNote(id)}
                </button>
              ))}
              {shortcuts.builds.length>0 && <h4>Build options</h4>}
              {shortcuts.builds.map(k=>(
                <button key={k} onClick={()=>openBuilder(k)}>
                  <PartIcon group="cabin"/>Preview {buildSites[k].label.toLowerCase()}
                </button>
              ))}
              {linked.length > 0 && (
                <>
                  <h4>Vehicle records</h4>
                  {linked.map((t) => (
                    <button key={t} onClick={() => visitRecord(t)}>
                      <Focus size={14} />
                      {destination(t).name}
                    </button>
                  ))}
                </>
              )}
              {visible.map((id, i) => (
                <div key={id}>
                  {(!i || parts[id][0] !== parts[visible[i - 1]][0]) && (
                    <h4>
                      {parts[id][0]}
                      {inMap && !term && <span>{visible.length}</span>}
                    </h4>
                  )}
                  <button
                    title={lesson(id, profile, trainingBook).hint}
                    aria-pressed={id === selected}
                    onClick={() => pick(id)}
                  >
                    <PartIcon group={id} />
                    {systems[id].name}
                    {term && equipmentNote(id) && <small>{equipmentNote(id)}</small>}
                    <ChevronRight size={14} />
                  </button>
                  {term &&
                    systems[id].parts
                      .filter(
                        (p) =>
                          p.name.toLowerCase().includes(term),
                      )
                      .map((p) => (
                        <button
                          title={
                            lesson(id + "." + p.id, profile, trainingBook).hint
                          }
                          className={styles.found}
                          key={p.id}
                          onClick={() => jump(id, available(profile,id+"."+p.id)?p.id:null)}
                        >
                          <Focus size={14} />
                          {p.name}
                          {equipmentNote(id+"."+p.id) && <small>{equipmentNote(id+"."+p.id)}</small>}
                        </button>
                      ))}
                </div>
              ))}
              {!visible.length && !linked.length && !shortcuts.parts.length && !shortcuts.builds.length && <p>No matching parts</p>}
            </div>
          </>
        )}
      </aside>
      <div
        data-panel={picked?.id}
        data-hinged={opening}
        data-interior={inside || undefined}
        data-elevation={elevation}
        className={styles.stage}
      >
        {inMap && plainTruck && (
          <div className={truckStyle.title}>
            <div>
              <strong>
                {row && hood && selected === "injectors"
                  ? "Injector holders"
                  : hood
                    ? "Engine bay"
                    : "Land Cruiser 80"}
              </strong>
              <small>Body · {bodies[body].label}</small>
              {showBuild && !builder?.active && !mount && <button className={styles.clearPreview} onClick={()=>previewBuild(false)}>Hide build preview</button>}
            </div>
            <button onClick={toggleHood}>
              {hood ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
              {hood ? "Close hood" : "Open hood"}
            </button>
          </div>
        )}
        {inMap && solo && !route && (
          <button className={truckStyle.back} onClick={whole}>
            <ArrowLeft size={16} />
            {hood ? "Back to engine bay" : "Back to truck"}
          </button>
        )}
        {controls?.listening && (
          <div className={styles.listening}>
            <GarageBar compact explorer />
          </div>
        )}
        <div className={styles.top}>
          <span>
            {together
              ? "1HD-T · Inline six"
              : picked
                ? inside ? "Interior preview" : "Panels"
                : elevation
                  ? "Stock dimensions · " + (imperial?"in":"mm")
                  : solo
                    ? !active && sub
                      ? sub.label
                      : title
                    : "Live vehicle map"}
          </span>
          {!solo ? (
            <div className={styles.viewModes}>
              {!elevation && (
                <button
                  className={styles.dimensionButton}
                  title={picked ? "Back to 3D" : "Panels"}
                  aria-pressed={!!picked}
                  onClick={() => {
                    whole();
                    select(null);
                    setAmount(0);
                    if (!picked) {openPanel(false); chooseSurface(panelPick("frontSkin", 1));}
                  }}
                >
                  {picked ? (
                    <>
                      <Box size={14} />
                      Back to 3D
                    </>
                  ) : (
                    <>
                      <ScanLine size={14} />
                      Panels
                    </>
                  )}
                </button>
              )}
              <button
                className={styles.dimensionButton}
                title={elevation ? "Back to 3D" : "Dimensions"}
                onClick={() => {
                  if (elevation) {
                    setPlane(undefined);
                    return;
                  }
                  whole();
                  select(null);
                  setAmount(0);
                  setPlane("side");
                }}
              >
                {elevation ? (
                  <>
                    <Box size={14} />
                    Back to 3D
                  </>
                ) : (
                  <>
                    <Ruler size={14} />
                    Dimensions
                  </>
                )}
              </button>
            </div>
          ) : (
            <span>
              {corner
                ? "RM184E · Not to scale"
                : solo &&
                    selected &&
                    (electrical(selected) || coachSystem(selected))
                  ? (group?.sources[0]?.manual ?? "Illustration") + " · Not to scale"
                  : pumpView ||
                      injectorView ||
                      headView ||
                      bottomView ||
                      (solo && (selected === "timing" || selected === "oil"))
                    ? "RM172E · Not to scale"
                    : solo
                      ? "Schematic"
                      : "Illustrative exterior"}
            </span>
          )}
        </div>
        <div ref={host} className={styles.canvas} />
        {state && (
          <div className={styles.canvas} role="status">
            {state === noWebGL && inMap && !elevation && !picked ? (
              <div className={styles.still}>
                {selected ? (
                  <span className={styles.partStill} aria-hidden="true"
                    style={{backgroundImage: "url(/workspace/" + selected + ".webp)"}} />
                ) : (
                  <span className={styles.truckStill} aria-hidden="true" />
                )}
                <p>{selected ? "Assembly reference" : "Stock reference"} · {state}</p>
              </div>
            ) : state}
          </div>
        )}
        {inMap && mount && mount.route !== "unknown" && (
          <span className={truckStyle.proposal} data-mount={mount.route}>
            Proposed · {mount.sku ?? (mount.route === "top" ? "Hood & intake" : "Front cooling stack")}{mount.conflict && " · Check gap"}
          </span>
        )}
        {active && node && !state && (
          <button
            className={styles.closeup}
            aria-pressed={closeup}
            onClick={() => {
              if (closeup && detail < 65 && !cut) setDetail(100);
              setCloseup(!closeup);
            }}
          >
            {closeup ? <Scan size={15} /> : <Focus size={15} />}
            {closeup
              ? pumpView
                ? "Back to pump"
                : "Back to assembly"
              : "Inspect " + node.name}
          </button>
        )}
        {picked && !inside && <div className={styles.panelSize} aria-live="polite">
          <strong>{spans ? "≈ "+sizeLabel([spans[0],spans[2],spans[1]],imperial) : "No measured dimensions"}</strong>
          <span>Model L × W × H · unverified</span>
          {opening==="gate" && swing && !detached && !touring && bodies[body].spare &&
            <span>Illustrative carrier swing</span>}
        </div>}
        <div className={styles.tools}>
          {!solo && <FinishTools paint={paint} paintTruck={paintTruck} imperial={imperial}
            setImperial={setImperial} offline={!!state} steering={showReference && !state ? steeringPreview : undefined} />}
          <button
            className={styles.maximize}
            title="Full-screen workspace"
            aria-label={large ? "Exit expanded view" : "Expand view"}
            onClick={() => (large ? exitWorkspace() : enlarge(true))}
          >
            {large ? <Minimize2 /> : <Maximize2 />}
          </button>
          {!elevation && (
            <button
              title="Show component markers"
              aria-label="Toggle part markers"
              aria-pressed={labels && !picked}
              disabled={closeup || !!picked}
              onClick={() => setLabels(!labels)}
            >
              <Tags />
            </button>
          )}
          <button
            title="Save high-resolution PNG"
            disabled={!!state}
            aria-label="Save high-resolution PNG"
            onClick={() => engine.current?.save()}
          >
            <ImageDown />
          </button>
          {!elevation && (
            <>
              <button
                title="Zoom in"
                aria-label="Zoom in"
                onClick={() => engine.current?.zoom(1.22)}
              >
                <Plus />
              </button>
              <button
                title="Zoom out"
                aria-label="Zoom out"
                onClick={() => engine.current?.zoom(1 / 1.22)}
              >
                <Minus />
              </button>
              <button
                title="Reset view"
                aria-label="Reset view"
                onClick={() => engine.current?.reset()}
              >
                <RotateCcw />
              </button>
            </>
          )}
        </div>
        <div className={styles.bottom}>
          {elevation ? (
            <ElevationControls
              body={body}
              change={setBody}
              imperial={imperial}
              plane={elevation}
              choose={setPlane}
            />
          ) : (
            <>
              {picked ? (
                <PanelControls
                  pick={picked}
                  profile={profile}
                  choose={inspectPanel}
                  hinge={opening}
                  swing={swing && !detached}
                  blocked={!!carrier && !!openingFor(picked,profile)}
                  pivot={()=>{detach(undefined);openPanel(!swing || detached)}}
                  detached={detached}
                  toggle={() => {setInteriorView(undefined);detach(detached ? undefined : picked)}}
                  open={() => {
                    const { enabled, part } = describePanel(picked, profile);
                    if (enabled) jump(part.assembly, part.id);
                  }}
                />
              ) : (
                <span>
                  {cut && !closeup
                    ? "FU-18 · Section through the holder and nozzle"
                    : pumpView &&
                        closeup &&
                        (component === "head" || component === "delivery")
                      ? "FU-41 · Outlet positions A–F · Drag to rotate"
                      : closeup
                        ? "Drag to rotate · Scroll to zoom"
                        : "Drag to rotate · Select a part · Scroll to zoom"}
                </span>
              )}
              {(!solo || truck?.entries.some((e) => e.kind === "photo")) && (
                <div className={styles.look}>
                  {truck && (
                    <PhotoViews
                      key={truck.id}
                      truck={truck}
                      initial={activeKit?.photos ?? local?.photos}
                      follow={visitRecord}
                    />
                  )}
                  {!solo && !showReference && <>
                    {cabinOpen && !state && (
                      <button className={styles.lookInside} aria-pressed={inside}
                        onClick={() => setInteriorView(inside ? undefined : picked)}>
                        {inside ? "Back outside" : "Look inside"}
                      </button>
                    )}
                    {exteriorStyles}
                    {opening!=="gate" && !state && steeringPreview}
                  </>}
                </div>
              )}
            </>
          )}
          {showSlider && !elevation && !picked && (
            <div
              className={styles.slider}
              data-labeled={solo}
              data-injector={injectorView}
            >
              <button
                title="Assemble"
                className={solo ? styles.assemble : undefined}
                aria-pressed={position === 0 && !cut}
                aria-label={solo ? "Assemble components" : "Assemble truck"}
                onClick={() => change(0)}
              >
                <Box />
                {solo && "Assemble"}
              </button>
              {injectorView && !route && (
                <button
                  className={styles.assemble}
                  aria-pressed={cut}
                  title="Look inside the assembled injector"
                  onClick={() => {
                    setDetail(0);
                    setSection(true);
                  }}
                >
                  Cutaway
                </button>
              )}
              <input
                type="range"
                aria-label="Assembly separation"
                value={position}
                onChange={(e) => {
                  if (+e.target.value !== position) engine.current?.scrub();
                  change(+e.target.value);
                }}
              />
              <button
                className={styles.explode}
                aria-pressed={position === 100}
                title="Explode"
                aria-label={solo ? "Explode components" : "Explode truck"}
                onClick={() => change(100)}
              >
                <Layers />
                Explode
              </button>
              <output>{position}%</output>
            </div>
          )}
        </div>
      </div>
      {inMap && (
        <TruckDock
          part={selected}
          category={category}
          locate={locate}
          inspect={inspectAssembly}
        />
      )}
      <aside
        inert={builder?.active && !large}
        aria-hidden={builder?.active && !large}
        aria-label="Part inspector"
        className={styles.inspector}
        ref={inspector}
        onKeyDown={(e) => {
          if (e.key === "Escape" && expandedSheet && !e.defaultPrevented) {
            expandSheet(false);
          }
        }}
        data-operation={routes.length > 0 || undefined}
      >
        {inMap && (
          <div className={styles.inspectorBar}>
            <button
              aria-label={(collapsed ? "Show " : "Collapse ") + rightLabel}
              aria-expanded={!collapsed}
              onClick={() => {
                scrollInfo();
                expandSheet(false);
                collapse(!collapsed);
              }}
            >
              <span>
                {planning ? (
                  <Wrench size={16} />
                ) : (
                  <SlidersHorizontal size={16} />
                )}
                {planning ? "Work" : "Inspector"}
              </span>
              {collapsed ? <PanelRightOpen /> : <PanelRightClose />}
              {collapsed ? <ChevronUp /> : <ChevronDown />}
            </button>
            {!collapsed && (
              <button
                aria-label={
                  (expandedSheet ? "Reduce " : "Expand ") + rightLabel
                }
                aria-expanded={expandedSheet}
                onClick={() => expandSheet(!expandedSheet)}
              >
                {expandedSheet ? <Minimize2 /> : <Maximize2 />}
              </button>
            )}
          </div>
        )}
        {renderCase && (
          <section className={styles.triage} hidden={!planning || !inMap}>
            <button
              type="button"
              aria-expanded={troubleshooting}
              aria-controls="case-fields"
              onClick={() => disclose(!troubleshooting)}
            >
              <Stethoscope size={18} />
              Troubleshoot a symptom
              {troubleshooting ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            <div id="case-fields" hidden={!troubleshooting}>
              {renderCase(selected, active, garage)}
            </div>
          </section>
        )}
        {planning && inMap && <Link className={styles.inspect} href="/repair/proc-injection-pump-timing">
          Repair guide preview · Injection pump timing
        </Link>}
        <div ref={mountPlan} className={truckStyle.mapHost} />
        {studying && selected && <ServiceStudy
          assembly={selected} active={active} subset={sub?.parts} profile={profile} step={step} hubSample={hubSample}
          ready={!state}
          move={(ids,index,sample)=>{
            const next=studySlice(studyScope,ids,index,sample);
            walk(next);
            setComponent(next.active);
            setDetail(index===0?0:100);
          }}
          follow={(group,key)=>{
            walk(undefined);
            if(group===selected){
              chooseSubset(undefined);
              setComponent(key);
              setDetail(100);
            } else follow(group,key);
          }}
          run={sub && !state && optionsFor(selected,step?.example??profile).length ? ()=>{
            const first=optionsFor(selected,step?.example??profile)[0];
            chooseSubset(undefined);
            chooseRoute(first.id);
          }:undefined}
        />}
        {studying && !sub && motionPanel}
        {!planning && !route && (selected==="axles" || selected==="chassis" || selected==="rearDiff" || selected==="wheels") && (
          <div className={truckStyle.studies} role="group" aria-label="Direct inspections">
            {inspections.filter(([,id])=>selected!=="rearDiff" && selected!=="wheels" || ["hub","rearFull","rearSemi","rearProp"].includes(id))
              .map(([label,id,focus])=>(
                <button key={id} onClick={()=>focusStudy(id,focus)}>{label}
                  {equipmentNote(id) && <small>{equipmentNote(id)}</small>}
                </button>
              ))}
          </div>
        )}
        {preset && selected && !planning && (
          <p className={styles.prompt}>{labelOf(preset)} · Reference</p>
        )}
        {solo && !route && !planning && (
          <DeliveryPositions
            assembly={selected}
            component={active}
            station={deliveryPosition || holderPosition}
            holderControls={quickFocus}
            choose={pumpView ? chooseStation : pointTo}
            visit={(part, id, n) => {
              jump(part, id);
              if (part === "pump") chooseStation(n);
              if (part === "injectors") pointTo(n);
            }}
          />
        )}
        {mapEnabled && selected && active && !route && partDetail(selected,active) &&
          <button className={styles.inspect} onClick={()=>openBuilder(undefined,selected+"."+active)}>
            Request inspection
          </button>}
        {!planning && !route && buildSlot && <button className={styles.inspect} onClick={()=>openBuilder(buildSlot)}>Build · {buildSites[buildSlot].label}</button>}
        {selected && !planning && equipmentNote(selected) && <p className={styles.prompt}>Comparison only · {equipmentNote(selected)}</p>}
        {selected && active && !planning && !session && !local && !route &&
          (selected === "filter" || selected === "injectors") && (
          <PartsRequest
            key={JSON.stringify([selected, active, scope, suppressExample])}
            group={selected}
            piece={active}
            mismatch={suppressExample}
          />
        )}
        {quickFocus && (
          <TruckFocus
            comparison={preset && labelOf(preset)}
            site={deskSite}
            planning={planning}
            open={hood}
            solo={solo}
            choose={selectHolder}
            inspect={inspectSite}
            locate={locate}
            details={group?.name ?? ""}
            hood={() => {
              locate({ part: null });
              inspectPanel(panelPick("bonnet", 1));
            }}
          />
        )}
        {showReference && (
          <div className={styles.reference}>
            {!selected && (
              <>
                <h4>Body reference</h4>
                {bodyReference}
              </>
            )}
            <div>
              <h4>Appearance</h4>
              {exteriorStyles}
            </div>
          </div>
        )}
        {route && motionPanel}
        {pumpView &&
          !local &&
          !engineMismatch &&
          (!profile.engine || profile.engine === "0") && (
            <div className={styles.workshop}>
              {!controls?.listening && <GarageBar explorer />}
              {canGovern && (
                <button className={styles.studyDrive} onClick={openGovernor}>
                  <OrbitIcon size={19} /> Governor &amp; flyweights{" "}
                  <ChevronRight size={17} />
                </button>
              )}
              {joined && (
                <button
                  className={styles.studyDrive}
                  onClick={() => openRun("running")}
                >
                  <OrbitIcon size={19} />
                  Running pump
                  <ChevronRight size={17} />
                </button>
              )}
              {canCold && (
                <button
                  className={styles.studyDrive}
                  onClick={() => openRun("cold")}
                >
                  <OrbitIcon size={19} />
                  Cold start advance
                  <ChevronRight size={17} />
                </button>
              )}
              {canTimer && (
                <button className={styles.studyDrive} onClick={openTimer}>
                  <OrbitIcon size={19} />
                  Automatic advance
                  <ChevronRight size={17} />
                </button>
              )}
              {canBoost && (
                <button className={styles.studyDrive} onClick={openBoost}>
                  <Gauge size={19} />
                  Boost compensator
                  <ChevronRight size={17} />
                </button>
              )}
              {canMeter && (
                <button className={styles.studyDrive} onClick={openMetering}>
                  <Gauge size={19} />
                  Fuel delivery
                  <ChevronRight size={17} />
                </button>
              )}
              {canStudyDrive && (
                <button className={styles.studyDrive} onClick={openDrive}>
                  <Activity size={19} />
                  Camplate → Plunger
                  <ChevronRight size={17} />
                </button>
              )}
              <Link
                href="/repair/proc-injection-pump-timing?demo=timing"
                prefetch={false}
              >
                <Gauge size={19} />
                Timing animation
                <ChevronRight size={17} />
              </Link>
            </div>
          )}
        {solo &&
          (electrical(target) ||
            selected === "pump" ||
            together ||
            (!!route && engineModes.includes(route))) && (
            <WiringLab
              initialMeter={meterEntry}
              onClose={() => consumeMeter(false)}
              cloud={garage.cloud && !local}
              target={target}
              profile={profile}
              engineRef={engine}
              follow={visitRecord}
              busy={!!state}
              book={trainingBook}
            />
          )}
        {solo &&
          selected === "meters" &&
          profile.cluster !== "1" &&
          profile.chassis !== "2" &&
          profile.engine !== "1" && (
            <button
              className={styles.trail}
              onClick={() => {
                requestCluster(true);
                switchMode("running");
                setTray("tools");
                scrollInfo();
              }}
            >
              <Gauge size={16} />
              Run cluster with 1HD-T
            </button>
          )}
        {solo &&
          selected === "automatic" &&
          !!sub &&
          optionsFor("automatic", profile).some(
            (r) => r.domain === "hydraulic",
          ) && (
            <button
              className={styles.trail}
              onClick={() => {
                chooseSubset(undefined);
                chooseStation(0);
                setCloseup(false);
                chooseRoute("apply-D-1");
                setTray("tools");
                scrollInfo();
              }}
            >
              Trace valve body <ChevronRight size={15} />
            </button>
          )}
        {!route && !studying && motionPanel}
        {previous && (
          <button
            className={styles.trail}
            onClick={() => {
              setTrail((t) => t.slice(0, -1));
              visitPart(previous.group, previous.id, previous.mode);
              chooseStation(previous.cylinder);
              chooseSubset(previous.subset);
            }}
          >
            <Undo2 size={14} />
            Back to{" "}
            {partDetail(previous.group, previous.id)?.name ??
              systems[previous.group].name}
          </button>
        )}
        {focusKey && (
          <Ontology
            key={evidenceScope}
            engineRef={engine}
            renderMark={renderMark}
            modelState={state}
            study={
              trainingBook && !profile.engine
                ? () => compare({ ...profile, engine: "0" })
                : undefined
            }
            initialOpen={initialOntology}
            connect={joinEngine}
            explodeDrive={explodeDrive}
            root={focusKey}
            profile={example}
            follow={visitRecord}
            book={trainingBook}
            cylinder={cylinder}
            session={session}
          />
        )}
        {focusKey && renderMark?.(focusKey)}
        <Records
          key={JSON.stringify([owner.phase,owner.until,garage.cloud])}
          access={historyAccess}
          garage={garage}
          position={deskSite.component==="holder"&&holderPosition?holderSite(holderPosition):undefined}
          target={deskSite.component==="holder"&&holderPosition?"injectors.holder":target}
          follow={visitRecord}
          importKit={local || garage.cloud ? undefined : importKit}
          kitOpen={!!activeKit?.fuel}
        />
        {/* A pending account can replace the vehicle key and close a newly opened plan. */}
        {!session && !garage.loading && (
          <ServicePlanner
            key={JSON.stringify([
              scope,
              garage.cloud,
              owner.phase,
              owner.until,
            ])}
            target={target}
            follow={visitRecord}
            map={
              mapEnabled
                ? {
                    planning: planning && !large,
                    host: planHost,
                    records:{
                      truck, open:(part,site,recalls)=>historyAccess.current?.open(part,site,recalls),
                      warning: garage.cloud && garage.sync!=="saved" ? "Private changes · "+garage.sync+" · not yet saved" : garage.temporary?"Temporary storage only":undefined
                    },
                    preview:mount,
                    highlightMount,
                    choose: selectHolder,
                    inspect: plainTruck ? inspectSite : undefined,
                    site: deskSite,
                    locate,
                  }
                : undefined
            }
            profile={profile}
            truck={truck}
            cloud={garage.cloud && !local}
          />
        )}
        <CatalogDesk
          garage={garage}
          profile={profile}
          book={trainingBook}
          follow={visitRecord}
        />
        {garage.cloud && !local && truck && (
          <ReferenceLibrary
            vehicle={truck.id}
            profile={profile}
            follow={visitRecord}
            target={picked ? describePanel(picked, profile).target : target}
          />
        )}
        {session?.actions
          ?.filter(
            (a) =>
              target &&
              (a.target === target || a.target?.startsWith(target + ".")),
          )
          .map((a) => (
            <button
              key={a.id}
              className={styles.trail}
              onClick={() => visitRecord(a.target!)}
            >
              <BookOpen size={14} /> {a.kind} · {a.note}
            </button>
          ))}
        {pumpView ? (
          <PumpPanel
            local={local}
            profile={profile}
            book={book?.pumpFacts}
            active={active as PumpId | null}
            pick={reveal}
          >
            {relations}
          </PumpPanel>
        ) : (
          <div className={styles.info}>
            {picked ? (
              <PanelDetails
                pick={picked}
                profile={profile}
                kit={exteriorKit}
                setKit={setExteriorKit}
                touring={touring}
              />
            ) : current && group && selected ? (
              <>
                <h4>{node ? group.name : current[0]}</h4>
                <h2>{title}</h2>
                {solo && switchKey && (
                  <div
                    className={styles.cylinders}
                    role="group"
                    aria-label="Compare hardware"
                  >
                    <h4>
                      {quick
                        ? quick.label
                        : switchKey === "transfercase"
                          ? "Transfer type"
                          : "Rear carrier"}{" "}
                      · Reference
                    </h4>
                    <div>
                      {(quick
                        ? quick.values
                        : switchKey === "transfercase"
                          ? ["Compare", "HF2A", "HF1A"]
                          : ["Compare", "Open", "LSD", "Locker"]
                      ).map((label, i) => {
                        const value = i ? String(i - 1) : "";
                        return (
                          <button
                            key={label}
                            aria-pressed={(profile[switchKey] ?? "") === value}
                            onClick={() => {
                              configure(
                                { ...profile, [switchKey]: value },
                                switchKey === "rearbrake" || switchKey === "rearend" ||
                                  switchKey === "gateType",
                              );
                            }}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {solo && (
                  <CircuitTrace
                    target={target}
                    profile={profile}
                    follow={follow}
                  />
                )}
                {sections && (
                  <label className={styles.subassembly}>
                    Inspect together
                    <select
                      value={sub?.id ?? ""}
                      onChange={(e) => {
                        const key = e.target.value;
                        chooseSubset(key || undefined);
                        if (!findSubset(selected, key, active))
                          setComponent(null);
                        setCloseup(false);
                        if (key) {
                          setDetail(100);
                        }
                      }}
                    >
                      <option value="">Full assembly</option>
                      {sections
                        .filter(
                          (g) => !g.variant || available(profile, g.variant),
                        )
                        .map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.label}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                {(headView || bottomView) && (
                  <div
                    className={styles.cylinders}
                    role="group"
                    aria-label="Isolate a cylinder"
                  >
                    <h4>
                      {bottomView ? "Pistons" : "Valve pairs"} · Front to rear
                    </h4>
                    <div>
                      {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                        <button
                          key={n}
                          aria-label={
                            n ? "Isolate cylinder " + n : "All six cylinders"
                          }
                          aria-pressed={n === cylinder}
                          onClick={() => {
                            chooseStation(n);
                            setCloseup(false);
                            if (!belongsToPair(active, n)) setComponent(null);
                            if (n) setDetail(100);
                          }}
                        >
                          {n || "All"}
                        </button>
                      ))}
                    </div>
                    {cylinder > 0 && (
                      <p>
                        No. {cylinder} ·{" "}
                        {bottomView
                          ? "Piston, rings, pin and matched rod assembly."
                          : "Intake at the front, exhaust at the rear. The stack is enlarged for inspection."}
                      </p>
                    )}
                  </div>
                )}
                <p>{node?.role ?? group.scope}</p>
                {solo && selected && electrical(selected) && (
                  <p className={styles.prompt}>
                    {!available(profile, selected) ||
                    profile.engine === "1" ||
                    profile.chassis === "2"
                      ? "Comparison only. The selected configuration needs a matching electrical diagram."
                      : selected === "glow"
                        ? "The enlarged plug shows internal construction. The six numbered stations link to individual cylinders."
                        : bodySystem(selected)
                          ? systems[selected].scope
                          : selected === "alternator"
                            ? "Confirm voltage, rated current and brush design independently."
                            : selected === "preheat"
                              ? "Super Glow and fixed delay are alternatives. Lamp duration alone cannot establish heater operation."
                              : selected === "distribution" ||
                                  selected === "harness"
                                ? "Illustrative colours, positions and connector faces. Confirm routing and pin assignments from a matching wiring diagram."
                                : "Battery count does not identify starting voltage. Verify the motor tag and changeover equipment."}
                  </p>
                )}
                {solo &&
                  selected &&
                  coachSystem(selected) &&
                  (active || !available(profile, selected)) && (
                    <p className={styles.prompt}>
                      {!available(profile, selected)
                        ? "Comparison only. This assembly differs from the selected layout."
                        : group.scope}
                    </p>
                  )}
                {solo && selected === "mounts" && active && (
                  <p className={styles.prompt}>
                    {mountCandidate(profile, active)}
                  </p>
                )}
                {solo &&
                  quick &&
                  selected &&
                  !electrical(selected) &&
                  !coachSystem(selected) && (
                    <p className={styles.prompt}>
                      {!available(profile, selected) ||
                      (profile.brakebuild === "1" &&
                        [
                          "frontBrake",
                          "rearDisc",
                          "rearDrum",
                          "pedal",
                          "vacuum",
                          "bias",
                        ].includes(selected))
                        ? "Comparison only. Your selection differs from this reference. Confirm the matching manual before using any figures."
                        : selected === "steerBox" && !profile.assist
                          ? "The solenoid, speed signal and controller apply to progressive steering only."
                          : selected === "rearDisc"
                            ? "The shoes inside this disc operate the parking brake only."
                            : selected === "rearDrum"
                              ? "These shoes operate both the service and parking brakes."
                              : selected === "frontRide" ||
                                  selected === "rearRide"
                                ? "Confirm ride height and tyre size in Variants. Check axle centring separately."
                                : "Confirm the installed equipment in Variants."}
                    </p>
                  )}
                {solo &&
                  (selected === "manual" || selected === "automatic") &&
                  (!available(profile, selected) ||
                    (selected === "manual"
                      ? Number(profile.manualcode) > 0
                      : Number(profile.autocode) > 0)) && (
                    <p className={styles.prompt}>
                      Comparison only. This drawing shows the {group.name}. The
                      selected transmission differs.
                    </p>
                  )}
                {solo &&
                  (selected === "rearDiff" ||
                    selected === "transfer" ||
                    selected === "locks") && (
                    <p className={styles.prompt}>
                      {selected === "transfer"
                        ? profile.transfercase === "2"
                          ? "Other transfer selected. Only shared reference parts are shown."
                          : profile.transfercase === "1"
                            ? "HF1A · Part-time front coupling"
                            : profile.transfercase === "0"
                              ? "HF2A · Full-time centre differential"
                              : "HF2A and HF1A are alternatives. The assembled view shows one example."
                        : selected === "rearDiff"
                          ? profile.rearcarrier === "3"
                            ? "Other carrier selected. Only shared reference parts are shown."
                            : profile.rearcarrier === "2"
                              ? "Four-pinion locking carrier"
                              : profile.rearcarrier === "1"
                                ? "Clutch limited slip"
                                : profile.rearcarrier === "0"
                                  ? "Two-pinion open carrier"
                                  : "Open, LSD and locking parts are alternatives. The assembled view shows one example."
                          : "Control locations are arranged for inspection. Compare each axle and the transfer separately."}{" "}
                      Choose equipment in Variants.
                    </p>
                  )}
                <ExploreLinks
                  selected={selected}
                  active={active}
                  follow={follow}
                />
                {solo && selected === "hub" && !profile.coupling && (
                  <p className={styles.prompt}>
                    Hub type unverified. Select the fixed flange or free-wheel
                    selector in the parts list to view one example at a time.
                  </p>
                )}
                {solo &&
                  ((selected === "bottom" &&
                      !profile.transmission &&
                      !cylinder) ||
                    (selected === "frontAxle" && !profile.carrier)) && (
                    <p className={styles.prompt}>
                      {selected === "bottom"
                        ? "Flywheel and drive plate"
                        : "Open and locking carriers"}{" "}
                      are alternatives. Use Variants to show the fitted type.
                      The assembled view shows one example.
                    </p>
                  )}
                {selected === "engine" &&
                  (!active || active === "head" || active === "cover") && (
                    <button
                      className={styles.inspect}
                      onClick={() => follow("valvetrain", null)}
                    >
                      <Focus size={16} /> Explore head &amp; valves
                    </button>
                  )}
                {[
                  "bottom",
                  "timing",
                  "oil",
                  "valvetrain",
                  "turbo",
                  "radiator",
                ].includes(selected) &&
                  (engineMismatch || profile.engine === "1") && (
                    <p className={styles.prompt}>
                      1HD-T comparison only. The selected engine needs its own
                      workshop reference.
                    </p>
                  )}
                {selected === "injectors" &&
                  (profile.engine === "1" ||
                    profile.nozzle === "2" ||
                    engineMismatch) && (
                    <p className={styles.prompt}>
                      RM172E comparison only. This two-stage injector is
                      unverified for the selected equipment.
                    </p>
                  )}
                {selected === "injectors" && node && (
                  <p className={styles.prompt}>
                    One of six · Use a guarded specialist bench for pressure and
                    spray checks.
                  </p>
                )}
                {!solo && (
                  <button
                    className={styles.inspect}
                    onClick={() => jump(selected, null)}
                  >
                    <Focus size={16} />
                    Isolate assembly
                  </button>
                )}
                {group.sources.length > 0 && (
                  <details className={styles.sources} key={selected}>
                    <summary>
                      <BookOpen size={14} />
                      {group.sources[0].manual} · {group.sources[0].printedPage}
                      {group.sources.length > 1 && (
                        <span>+{group.sources.length - 1}</span>
                      )}
                    </summary>
                    <p>Assembly references · Illustrative geometry</p>
                    {group.sources.map((p) => (
                      <p key={p.printedPage}>
                        {p.printedPage} · PDF page {p.pdfPage}
                      </p>
                    ))}
                  </details>
                )}
                {relations}
                <p className={styles.prompt}>{current[4]}</p>
              </>
            ) : (
              <>
                {!showReference && (
                  <>
                    <h4>Vehicle overview</h4>
                    <h2>Land Cruiser 80</h2>
                    {bodyReference}
                  </>
                )}
                {!elevation && !session && !planning && (
                  <p className={styles.coverage}>
                    {ids.length} assemblies · {Object.values(systems)
                      .reduce((sum, item) => sum + item.parts.length, 0)
                      .toLocaleString("en-US")} component groups
                    <br />Illustrative models · Check fitment on your truck
                  </p>
                )}
              </>
            )}
          </div>
        )}
        {children}
      </aside>
    </section>
  );
  return (
    <PumpLibrary garage={garage} profile={profile}>
      {content}
    </PumpLibrary>
  );
}

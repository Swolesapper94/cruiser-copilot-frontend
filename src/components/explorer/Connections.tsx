import {
  Activity,
  CarFront,
  DoorOpen,
  Columns2,
  Layers,
  Armchair,
  ShieldCheck,
  Lightbulb,
  Snowflake,
  Cable,
  ArrowRight,
  ArrowUpRight,
  BatteryCharging,
  Bolt,
  Box,
  CircleDot,
  CircleGauge,
  Cog,
  Disc3,
  Droplets,
  Fan,
  Filter,
  Fuel,
  Gauge,
  GitFork,
  Link2,
  Network,
  PanelTop,
  PanelTopOpen,
  PlugZap,
  Radio,
  RotateCw,
  Settings2,
  SlidersHorizontal,
  Sun,
  Thermometer,
  Truck,
  Unplug,
  Wind,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { available, linkedEquipment, type Profile } from "./fuelBook";
import { connections, destination, systems } from "./graph";
import type { Part } from "./parts";
import s from "./explorer.module.css";

const icons: Record<Part, LucideIcon> = {
  frontProp: Cog,
  rearProp: Cog,
  rearFull: Disc3,
  rearSemi: Disc3,
  atCooler: Thermometer,
  supports: Layers,
  airBox: Filter,
  exhaustMounts: Bolt,
  throttle: Cable,
  column: Settings2,
  brakePipes: GitFork,
  ventilation: Wind,
  damper: SlidersHorizontal,
  engine: Cog,
  bottom: RotateCw,
  timing: Cog,
  oil: Droplets,
  frontAxle: GitFork,
  knuckle: Settings2,
  hub: Disc3,
  valvetrain: SlidersHorizontal,
  pump: Gauge,
  injectors: Droplets,
  filter: Filter,
  lines: GitFork,
  pipes: Network,
  tank: Fuel,
  turbo: Wind,
  exhaust: Unplug,
  startControl: Zap,
  changeover: BatteryCharging,
  preheat: Thermometer,
  distribution: GitFork,
  harness: Network,
  headlamp: Lightbulb,
  bodyLamps: Sun,
  switchgear: SlidersHorizontal,
  meters: Gauge,
  wash: Droplets,
  blower: Fan,
  heater: Thermometer,
  cooler: Snowflake,
  compressor: Cog,
  climate: Wind,
  accessory: Radio,
  doorPack: PanelTopOpen,
  earth: Cable,
  panels: CarFront,
  frontDoor: DoorOpen,
  rearDoor: DoorOpen,
  liftGate: PanelTopOpen,
  swingGate: Columns2,
  seals: Droplets,
  roofSlide: PanelTop,
  trimPack: Layers,
  dashPanel: Gauge,
  frontSeat: Armchair,
  rearSeats: Armchair,
  restraints: ShieldCheck,
  mounts: Bolt,
  battery: BatteryCharging,
  starter: Zap,
  alternator: PlugZap,
  glow: Thermometer,
  radiator: Fan,
  frontRide: GitFork,
  rearRide: SlidersHorizontal,
  steerPump: Droplets,
  steerBox: Settings2,
  pedal: Gauge,
  vacuum: Wind,
  bias: SlidersHorizontal,
  frontBrake: Disc3,
  rearDisc: Disc3,
  rearDrum: CircleDot,
  manual: Cog,
  automatic: CircleGauge,
  transfer: GitFork,
  rearDiff: Disc3,
  locks: PlugZap,
  gearbox: Settings2,
  axles: GitFork,
  chassis: Network,
  wheels: CircleDot,
  brakes: Disc3,
  steering: CircleGauge,
  cabin: Truck,
  bonnet: PanelTopOpen,
  grille: Sun,
};
const components: Record<string, LucideIcon> = {
  body: Box,
  shaft: RotateCw,
  feed: Fuel,
  rollers: Disc3,
  cam: Cog,
  plunger: SlidersHorizontal,
  head: Network,
  delivery: Droplets,
  timer: Gauge,
  governor: Settings2,
  boost: Wind,
  solenoid: Zap,
  spring: Activity,
  heater: Thermometer,
  vacuum: Gauge,
  connector: PlugZap,
  relay: Zap,
  fuses: Zap,
  valve: Settings2,
  bolts: Bolt,
  bolt: Bolt,
  seat: Disc3,
  plug: Bolt,
  cap: Disc3,
  breather: Wind,
  leakage: Droplets,
  drain: Droplets,
  sender: Gauge,
  subSender: Gauge,
  washers: CircleDot,
  washer: CircleDot,
  gasket: CircleDot,
  flange: CircleDot,
  clips: Link2,
  unions: Link2,
  overflow: SlidersHorizontal,
  sub: Fuel,
  element: Filter,
  needle: Droplets,
  rotor: RotateCw,
  filter: Filter,
  housing: Box,
  case: Box,
  ring: CircleDot,
  seal: CircleDot,
  glass: PanelTop,
  posts: Zap,
  clamp: Wrench,
  lid: PanelTop,
  tip: Droplets,
  rail: Zap,
  shim: Disc3,
  adjust: Disc3,
  capsule: SlidersHorizontal,
  holder: Box,
  dowels: Link2,
  nut: Bolt,
  pin: Bolt,
  coil: Radio,
};
export function PartIcon({ group, id }: { group: Part; id?: string | null }) {
  const Icon = (id && components[id]) || icons[group];
  return (
    <Icon
      size={16}
      strokeWidth={1.7}
      aria-hidden="true"
      className={s.partIcon}
    />
  );
}
export type Follow = (group: Part, id: string | null) => void;
export function Connections({
  group,
  active,
  follow,
  profile = {},
  cylinder = 0,
}: {
  group: Part;
  active: string | null;
  follow: Follow;
  profile?: Profile;
  cylinder?: number;
}) {
  const edges = connections(group, active).filter(
    (e) =>
      (e.target.startsWith(group + ".")
        ? available(profile, e.target)
        : linkedEquipment(profile, e.target)) &&
      (!cylinder ||
        !/^bottom\.piston[1-6]$/.test(e.target) ||
        e.target === "bottom.piston" + cylinder),
  );
  return (
    <div className={s.relations}>
      <h4>
        <GitFork size={13} /> Mechanical links
      </h4>
      {edges.map(({ relation, target }) => {
        const { assembly, id, name } = destination(target);
        const cross = group !== assembly;
        return (
          <button key={target} onClick={() => follow(assembly, id)}>
            <PartIcon group={assembly} id={id} />
            <span className={s.verb}>
              {relation}
              {cross && id && " · " + systems[assembly].name}
              <b>{name}</b>
            </span>
            {cross ? <ArrowUpRight size={15} /> : <ArrowRight size={15} />}
          </button>
        );
      })}
    </div>
  );
}

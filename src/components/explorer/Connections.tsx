import {
  Activity,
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
import { connections, destination, systems } from "./graph";
import type { Part } from "./parts";
import s from "./explorer.module.css";

const icons: Record<Part, LucideIcon> = {
  engine: Cog,
  pump: Gauge,
  injectors: Droplets,
  filter: Filter,
  tank: Fuel,
  turbo: Wind,
  exhaust: Unplug,
  battery: BatteryCharging,
  starter: Zap,
  alternator: PlugZap,
  glow: Thermometer,
  radiator: Fan,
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
}: {
  group: Part;
  active: string | null;
  follow: Follow;
}) {
  const edges = connections(group, active);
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

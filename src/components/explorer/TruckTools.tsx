import { useRef, useState, useEffect, type KeyboardEvent } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import {
  Box,
  SlidersHorizontal,
  ClipboardList,
  ChevronLeft,
  ChevronRight,
  CarFront,
  Cog,
  Fan,
  Fuel,
  Zap,
  Disc3,
} from "lucide-react";
import { ids, parts, type Part } from "./parts";

import type { Site } from "../garage/workActions";
import { cylinders } from "../garage/injectorReview";
import s from "./truck.module.css";

export type SystemName = (typeof parts)[Part][0];
const systemIcons = {
  "Engine & fuel": Fuel,
  Drivetrain: Cog,
  "Running gear": Disc3,
  Electrical: Zap,
  Body: CarFront,
  Cooling: Fan,
};
const groups = Array.from(new Set(ids.map((id) => parts[id][0])));

export function SystemPicker({
  current,
  choose,
}: {
  current: SystemName;
  choose: (name: SystemName) => void;
}) {
  return (
    <div className={s.systems} role="group" aria-label="Vehicle systems">
      {groups.map((name) => {
        const Icon = systemIcons[name];
        return (
          <button
            key={name}
            aria-pressed={current === name}
            onClick={() => choose(name)}
          >
            <Icon size={17} />
            {name}
          </button>
        );
      })}
    </div>
  );
}

const frequent: Part[] = ["injectors", "filter", "pump", "radiator"];
// Preserve the familiar service shortcuts, then group every other assembly
// by the same system as the drawer. Never duplicate an assembly.
const locations = Array.from(
  new Set([
    ...frequent,
    ...groups.flatMap((group) => ids.filter((id) => parts[id][0] === group)),
  ]),
);

const captions: Partial<Record<Part, string>> = {
  ventilation: "Breather",
  damper: "Damper",
  airBox: "Air cleaner",
  throttle: "Accelerator",
  brakePipes: "Brake lines",
  column: "Column",
  exhaustMounts: "Hangers",
  supports: "Supports",
  frontProp: "Front shaft",
  rearProp: "Rear shaft",
  atCooler: "AT cooler",
  rearSemi: "Semi float",
  rearFull: "Full float",
  injectors: "Injectors",
  pump: "Pump",
  radiator: "Radiator",
  engine: "Engine",
  bottom: "Bottom end",
  timing: "Timing drive",
  oil: "Lubrication",
  valvetrain: "Valvetrain",
  lines: "Fuel lines",
  pipes: "Injector pipes",
  startControl: "Start relay",
  changeover: "Changeover",
  preheat: "Preheat",
  distribution: "Fuse boxes",
  harness: "Harnesses",
  bodyLamps: "Rear lamps",
  switchgear: "Switchgear",
  meters: "Gauges",
  wash: "Wipers",
  blower: "Blower",
  heater: "Heater",
  cooler: "A/C circuit",
  compressor: "Compressor",
  climate: "Climate",
  accessory: "Accessories",
  doorPack: "Door electrics",
  earth: "Grounds",
  panels: "Body panels",
  frontDoor: "Front door",
  rearDoor: "Rear door",
  liftGate: "Tailgate",
  swingGate: "Swing doors",
  seals: "Glass & seals",
  roofSlide: "Sunroof",
  trimPack: "Trim",
  dashPanel: "Dashboard",
  frontSeat: "Front seat",
  rearSeats: "Rear seats",
  restraints: "Seat belts",
  mounts: "Body mounts",
  battery: "Battery",
  starter: "Starter",
  frontRide: "Front susp.",
  rearRide: "Rear susp.",
  steerPump: "Steering pump",
  steerBox: "Steering box",
  pedal: "Brake booster",
  vacuum: "Vacuum pump",
  bias: "Load valve",
  frontBrake: "Front caliper",
  rearDisc: "Rear disc",
  rearDrum: "Rear drum",
  manual: "H151F",
  automatic: "A442F",
  rearDiff: "Rear diff",
  frontAxle: "Front axle",
  knuckle: "Knuckle",
  hub: "Front hub",
  axles: "Axle shafts",
  chassis: "Frame",
  brakes: "Front discs",
  wheels: "Wheels",
};

export function Modes({
  project, count, build,
  building,
  planning,
  change,
}: {
  project?: () => void;
  count: number;
  build: () => void;
  building: boolean;
  planning: boolean;
  change: (plan: boolean) => void;
}) {
  const host = document.getElementById("truck-modes");
  return (
    host &&
    createPortal(
      <div className={s.modes} role="group" aria-label="Truck mode">
        <button aria-pressed={!planning&&!building} onClick={() => change(false)}>
          <Box />
          Explore
        </button>
        <button onClick={build} aria-pressed={building}>
          <SlidersHorizontal />
          Build
        </button>
        <button aria-pressed={planning&&!building} onClick={() => change(true)}>
          <ClipboardList />
          Work
        </button>
        {project && <button className={s.project} onClick={project}>My Project <span>{count}</span></button>}
      </div>,
      host,
    )
  );
}

export function TruckDock({
  part,
  category,
  locate,
  inspect,
}: {
  part: Part | null;
  category: SystemName;
  locate: (site: Site) => void;
  inspect: (id: Part) => void;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const lastCategory = useRef(category);
  const [edges, setEdges] = useState({ start: true, end: false });
  const [cursor, setCursor] = useState<Part>(part ?? locations[0]);
  useEffect(() => {
    const el = rail.current!;
    function update() {
      const start = el.scrollLeft < 1;
      const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
      setEdges((old) =>
        old.start === start && old.end === end ? old : { start, end },
      );
    }
    function wheel(event: WheelEvent) {
      if (
        event.ctrlKey ||
        event.shiftKey ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY)
      )
        return;
      const delta =
        event.deltaY *
        (event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? el.clientWidth
            : 1);
      if (
        delta < 0
          ? el.scrollLeft < 1
          : el.scrollLeft + el.clientWidth >= el.scrollWidth - 1
      )
        return;
      event.preventDefault();
      el.scrollLeft += delta;
    }
    const resize = new ResizeObserver(update);
    resize.observe(el);
    el.addEventListener("scroll", update);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      resize.disconnect();
      el.removeEventListener("scroll", update);
      el.removeEventListener("wheel", wheel);
    };
  }, []);

  function reveal(id: Part, align = false) {
    const el = rail.current!;
    const item = el.children[locations.indexOf(id)] as HTMLElement;
    const left = item.offsetLeft;
    if (align || left < el.scrollLeft) el.scrollLeft = left;
    else if (left + item.offsetWidth > el.scrollLeft + el.clientWidth)
      el.scrollLeft = left + item.offsetWidth - el.clientWidth;
  }
  useEffect(() => {
    const browsing =
      lastCategory.current !== category &&
      (!part || category !== parts[part][0]);
    lastCategory.current = category;
    const target = browsing
      ? locations.find((id) => parts[id][0] === category)
      : part;
    if (target) reveal(target, browsing);
  }, [part, category]);

  function page(direction: number) {
    const el = rail.current!;
    const gap = parseFloat(getComputedStyle(el).columnGap);
    el.scrollBy({
      left: direction * (el.clientWidth + gap),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  function move(event: KeyboardEvent<HTMLDivElement>) {
    const index = locations.indexOf(cursor);
    const next =
      event.key === "ArrowRight"
        ? index + 1
        : event.key === "ArrowLeft"
          ? index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? locations.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    event.stopPropagation();
    const item = rail.current!.children[next] as HTMLButtonElement | undefined;
    item?.focus({ preventScroll: true });
  }

  return (
    <nav className={s.dock} aria-label="Quick locations">
      <button
        className={s.card}
        data-location="truck"
        aria-label="Find Truck"
        aria-pressed={!part}
        onClick={() => {
          locate({ part: null });
          rail.current!.scrollLeft = 0;
          setCursor(locations[0]);
        }}
      >
        <Image
          src="/workspace/truck.webp"
          alt=""
          width={128}
          height={74}
          unoptimized
        />
        Truck
      </button>
      <button
        className={s.page}
        aria-label="Previous assemblies"
        disabled={edges.start}
        onClick={() => page(-1)}
      >
        <ChevronLeft size={19} />
      </button>
      <div
        className={s.rail}
        ref={rail}
        role="group"
        aria-label="Assemblies"
        onKeyDown={move}
      >
        {locations.map((id) => {
          const [system, full] = parts[id];
          const name = captions[id] ?? full;
          return (
            <button
              key={id}
              className={s.card}
              data-location={id}
              title={system + " · " + full}
              aria-label={"Find " + name}
              aria-pressed={part === id}
              tabIndex={cursor === id ? 0 : -1}
              onFocus={(e) => {
                setCursor(id);
                if (e.currentTarget.matches(":focus-visible")) reveal(id);
              }}
              onClick={() =>
                frequent.includes(id) ? locate({ part: id }) : inspect(id)
              }
            >
              <Image
                src={"/workspace/" + id + ".webp"}
                alt=""
                width={128}
                height={74}
                unoptimized
                draggable={false}
              />
              {name}
            </button>
          );
        })}
      </div>
      <button
        className={s.page}
        aria-label="Next assemblies"
        disabled={edges.end}
        onClick={() => page(1)}
      >
        <ChevronRight size={19} />
      </button>
    </nav>
  );
}

export function HolderSelector({
  cylinder,
  choose,
  planned,
}: {
  cylinder?: number;
  planned?: number[];
  choose: (n: number) => void;
}) {
  return (
    <div className={s.cylinders} role="group" aria-label="Holder position">
      {cylinders.map((n) => (
        <button
          key={n}
          data-in-visit={planned?.includes(n) || undefined}
          aria-pressed={n === cylinder}
          onClick={() => choose(n)}
        >
          C{n}
        </button>
      ))}
    </div>
  );
}

export function TruckFocus({
  comparison,
  site,
  planning,
  open,
  solo,
  choose,
  inspect,
  locate,
  hood,
  details,
}: {
  site: Site;
  planning: boolean;
  open: boolean;
  solo: boolean;
  choose: (c: number) => void;
  inspect: () => void;
  locate: (site: Site) => void;
  hood: () => void;
  details: string;
  comparison?: string;
}) {
  const { part, cylinder } = site;
  const holder = part === "injectors";
  const crossover = part === "turbo" && site.component === "intake";
  const label = crossover ? "Turbo crossover pipe" : holder
    ? cylinder
      ? "Injector holder · C" + cylinder
      : "Injector holders"
    : details || (open ? "Engine bay" : "Parts reference");
  return (
    <div className={s.focus}>
      {(open || part) && (
        <div className={s.path} aria-label="Current location">
          <button onClick={() => locate({ part: null })}>Truck</button>
          <ChevronRight />
          <button onClick={() => locate({ part: "engine" })}>Engine bay</button>
          {holder && (
            <>
              <ChevronRight />
              <button onClick={() => locate({ part: "injectors" })}>
                Injectors
              </button>
            </>
          )}
          {!!cylinder && (
            <>
              <ChevronRight />
              <b>C{cylinder}</b>
            </>
          )}
        </div>
      )}
      {planning && part && !holder && !crossover ? <strong role="heading" aria-level={2}>{label}</strong> : <strong>{label}</strong>}
      {crossover && <p>1HD-T · 17113 · Compressed air flows from the turbo outlet across the rocker cover to the intake manifold. The air cleaner hose feeds the compressor inlet.</p>}
      {holder && !planning && (
        <HolderSelector cylinder={cylinder} choose={choose} />
      )}
      {holder && (
        <p>
          {cylinder
            ? "Complete holder · 2201 / 23600 · RM172E FU-18"
            : "Select the cylinder position. The detailed model is shared by all six holders."}
        </p>
      )}
      {!part && comparison && <p>{comparison} · 1HD-T</p>}
      {!part && !comparison && (
        <p>
          1HD-T automatic · Japan · Jan 1992
          <br />
          HDJ81V-RNPEX · Catalog 791140
        </p>
      )}
      {!solo && (
        <div className={s.links}>
          {holder && !planning && (
            <button onClick={inspect}>
              Inspect holder in 3D
            </button>
          )}
          {(!part || part === "engine") && (
            <>
              <button onClick={hood}>Inspect hood panel</button>
              <button
                onClick={() => locate({ part: "turbo", component: "intake" })}
              >
                Intake & upgrade
              </button>
            </>
          )}
        </div>
      )}
      <small>Catalog reference · Verify installed equipment</small>
    </div>
  );
}

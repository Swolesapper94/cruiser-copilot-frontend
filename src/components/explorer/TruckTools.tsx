import Image from "next/image";
import { createPortal } from "react-dom";
import {
  Box,
  ClipboardList,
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

const shortcuts = [
  ["truck", "Truck"],
  ["injectors", "Injectors"],
  ["filter", "Fuel filter"],
  ["pump", "Pump"],
  ["radiator", "Radiator"],
] as const;

export function Modes({
  planning,
  change,
}: {
  planning: boolean;
  change: (plan: boolean) => void;
}) {
  const host = document.getElementById("truck-modes");
  return (
    host &&
    createPortal(
      <div className={s.modes} role="group" aria-label="Truck mode">
        <button aria-pressed={!planning} onClick={() => change(false)}>
          <Box />
          Explore
        </button>
        <button aria-pressed={planning} onClick={() => change(true)}>
          <ClipboardList />
          Work
        </button>
      </div>,
      host,
    )
  );
}

export function TruckDock({
  part,
  locate,
}: {
  part: Part | null;
  locate: (site: Site) => void;
}) {
  return (
    <nav className={s.dock} aria-label="Quick locations">
      {shortcuts.map(([id, name]) => (
        <button
          key={id}
          data-location={id}
          aria-label={"Find " + name}
          aria-pressed={id === "truck" ? !part : part === id}
          onClick={() => locate({ part: id === "truck" ? null : id })}
        >
          <Image
            src={"/workspace/" + id + ".webp"}
            alt=""
            width={128}
            height={74}
            unoptimized
          />
          {name}
        </button>
      ))}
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
}) {
  const { part, cylinder } = site;
  const holder = part === "injectors";
  const label = holder
    ? cylinder
      ? "Injector holder · C" + cylinder
      : "Injector holders"
    : details || (open ? "Engine bay" : "Factory baseline");
  return (
    <div className={s.focus}>
      {(open || part) && (
        <div className={s.path} aria-label="Current location">
          <button onClick={() => locate({ part: null })}>Truck</button>
          <ChevronRight />
          <button onClick={() => locate({ part: "engine" })}>
            Engine bay
          </button>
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
      <strong>{label}</strong>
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
      {!part && (
        <p>
          HDJ81V-RNPEX · Japan · January 1992
          <br />
          1HD-T automatic · Catalog 791140
        </p>
      )}
      {!solo && (
        <div className={s.links}>
          {part && part !== "engine" && !(planning && holder) && (
            <button onClick={inspect}>
              {holder ? "Inspect holder in 3D" : "Inspect assembly"}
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

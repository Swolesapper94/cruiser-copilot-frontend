"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Box,
  SlidersHorizontal,
  ChevronDown,
  GraduationCap,
  Warehouse,
  ClipboardList,
  Activity,
  Route,
  Gauge,
  BookOpen,
  ChevronRight,
} from "lucide-react";
import { Owner } from "./records/Owner";
import s from "./navigation.module.css";

const motion = {
  "Axles & hubs": [
    ["frontAxle", "front-left", "Front differential"],
    ["rearDiff", "rear-left", "Rear differential"],
    ["knuckle", "steer-drive", "Birfield joint"],
    ["hub", "hub-flange", "Front hub"],
    ["rearFull", "full-drive", "Full-floating hub"],
    ["rearSemi", "semi-drive", "Semi-floating hub"],
  ],
  "Suspension & steering": [
    ["frontRide", "frontRide-travel", "Front suspension"],
    ["rearRide", "rearRide-travel", "Rear suspension"],
    ["damper", "damper-stroke", "Shock absorber"],
    ["steerBox", "steering-assist", "Steering box"],
    ["steerPump", "vane-feed", "Steering pump"],
  ],
  "Brakes": [
    ["frontBrake", "front-clamp", "Front caliper"],
    ["rearDisc", "rear-clamp", "Rear disc"],
    ["rearDrum", "shoes", "Rear drum"],
    ["vacuum", "vacuum-drive", "Vacuum pump"],
  ],
  "Engine & electrical": [
    ["bottom", "cycle", "Pistons & crank"],
    ["valvetrain", "valves", "Valvetrain"],
    ["injectors", "needle", "Injectors"],
    ["turbo", "boost", "Turbocharger"],
    ["timing", "synchronize", "Timing drive"],
    ["pump", "cam", "Injection pump"],
    ["alternator", "charge", "Alternator"],
    ["starter", "engage", "Starter"],
  ],
  "Transmission & shafts": [
    ["manual", "first", "H151F manual"],
    ["automatic", "fluid", "A442F automatic"],
    ["transfer", "two", "Transfer case"],
    ["frontProp", "frontProp-drive", "Front driveshaft"],
    ["rearProp", "rearProp-drive", "Rear driveshaft"],
  ],
};
export function Navigation() {
  const path = usePathname();
  const [open, show] = useState(false);
  const practice = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!practice.current?.contains(e.target as Node)) show(false);
    };
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        show(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  return (
    <header className={s.bar}>
      <Link className={s.brand} href="/" aria-label="Cruiser Copilot home">
        <svg aria-hidden="true" width="45" height="26" viewBox="0 0 45 26">
          <path fill="var(--stripe-yellow)" d="M10 1h10L10 25H0z"/>
          <path fill="var(--stripe-orange)" d="M22 1h10L22 25H12z"/>
          <path fill="var(--stripe-red)" d="M34 1h10L34 25H24z"/>
        </svg>
        <span>Cruiser <b>Copilot</b></span>
      </Link>
      <div id="truck-modes" className={s.modes}/>
      <nav aria-label="Main navigation" className={s.nav}>
        <Link className={s.backMode} aria-current={path === "/" ? "page" : undefined} href="/">
          <Box />
          Explore
        </Link>
        <Link className={s.backMode} href="/?build=1">
          <SlidersHorizontal />
          Build
        </Link>
        <Link
          className={s.backMode}
          href="/?work=1"
          aria-current={/^\/(identify|diagnose|repair)/.test(path) ? "page" : undefined}
        >
          <ClipboardList />
          Work
        </Link>
        <div ref={practice}>
          <button ref={button} aria-expanded={open} onClick={() => show(!open)}>
            <BookOpen />
            How it works
            <ChevronDown size={12} />
          </button>
          {open && (
            <div
              className={s.menu}
              onClick={(e) => {
                if ((e.target as HTMLElement).closest("a")) show(false);
              }}
            >
              <small>Explore systems</small>
              <Link
                href="/?assembly=bottom&trace=running"
                onNavigate={(navigation) => {
                  // The live viewer can change mechanisms without leaving this
                  // route. Let it handle repeat visits, with the URL as fallback.
                  const open = new Event("cruiser-running-engine", { cancelable: true });
                  if (!window.dispatchEvent(open)) navigation.preventDefault();
                }}
              >
                <Activity />
                Running 1HD-T
                <ChevronRight />
              </Link>
              <Link href="/?assembly=alternator&view=meter">
                <Gauge />
                Virtual multimeter
                <ChevronRight />
              </Link>
              <Link href="/?view=fuel-flow">
                <Route />
                Fuel flow
                <ChevronRight />
              </Link>
              <Link href="/?assembly=bottom&trace=running&workspace=1&practice=1">
                <GraduationCap />
                Practice a fault
                <ChevronRight />
              </Link>
              <small>Animated systems</small>
              {Object.entries(motion).map(([category, routes])=>(
                <details key={category} name="animated-systems">
                  <summary>{category}</summary>
                  <div>
                    {routes.map(([group, id, label]) => (
                      <Link key={id} href={"/?assembly=" + group + "&trace=" + id}>
                        {label}
                      </Link>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          )}
        </div>
        <Link
          aria-current={path === "/garage" ? "page" : undefined}
          href="/garage"
          aria-label="Garage · Saved sessions"
        >
          <Warehouse />
          Garage
        </Link>
      </nav>
      <div className={s.account}>
        <Owner />
      </div>
    </header>
  );
}

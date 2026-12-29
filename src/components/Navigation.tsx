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
  Wrench,
  ChevronRight,
} from "lucide-react";
import { Owner } from "./records/Owner";
import s from "./navigation.module.css";

const motion = [
  ["bottom", "cycle", "Pistons & crank"],
  ["valvetrain", "valves", "Valvetrain"],
  ["injectors", "needle", "Injectors"],
  ["turbo", "boost", "Turbocharger"],
  ["timing", "synchronize", "Timing drive"],
  ["pump", "cam", "Injection pump"],
  ["alternator", "charge", "Alternator"],
  ["starter", "engage", "Starter"],
  ["manual", "first", "H151F manual"],
  ["automatic", "fluid", "A442F automatic"],
  ["transfer", "two", "Transfer case"],
];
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
          <path fill="#F4BD44" d="M10 1h10L10 25H0z"/>
          <path fill="#EF792B" d="M22 1h10L22 25H12z"/>
          <path fill="#D94128" d="M34 1h10L34 25H24z"/>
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
            <GraduationCap />
            Practice
            <ChevronDown size={12} />
          </button>
          {open && (
            <div
              className={s.menu}
              onClick={(e) => {
                if ((e.target as HTMLElement).closest("a")) show(false);
              }}
            >
              <small>Training · No case records</small>
              <Link href="/?assembly=bottom&trace=running">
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
              <Link href="/repair/proc-injection-pump-timing">
                <Wrench />
                Repair guide preview
                <ChevronRight />
              </Link>
              <small>Animated systems</small>
              <div>
                {motion.map(([group, id, label]) => (
                  <Link key={id} href={"/?assembly=" + group + "&trace=" + id}>
                    {label}
                  </Link>
                ))}
              </div>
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

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Box,
  ChevronDown,
  GraduationCap,
  Warehouse,
  Stethoscope,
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
        <svg
          aria-hidden="true"
          width="44"
          height="29"
          viewBox="0 0 48 30"
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
          strokeLinejoin="round"
        >
          <path d="M2 22V10l2-5 24-1 7 9 9 2 1 7h-4m-10 0H17m-11 0H2M6 13h29M15 5v8m9-8v8M5 2h21" />
          <circle cx="11.5" cy="22" r="5" />
          <circle cx="36" cy="22" r="5" />
          <path d="M41 18h4M5 16h3" />
        </svg>{" "}
        Cruiser Copilot
      </Link>
      <div id="truck-modes" className={s.modes}/>
      <nav aria-label="Main navigation" className={s.nav}>
        <Link aria-current={path === "/" ? "page" : undefined} href="/">
          <Box />
          Explore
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
          href="/identify"
          aria-current={
            /^\/(identify|diagnose|repair)/.test(path) ? "page" : undefined
          }
        >
          <Stethoscope />
          Diagnose
        </Link>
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

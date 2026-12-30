"use client";

import Link from "next/link";
import { useMemo } from "react";
import { CarFront, History } from "lucide-react";
import { useAccount } from "@/lib/client/account";
import { sessionHistory } from "@/lib/client/session-history";
import type { DiagnosticSession } from "@/types";
import {
  diagnosticProfile,
  previousCases,
  relevantWork,
} from "./diagnosticContext";
import { type Garage, useGarage } from "./useGarage";
import s from "./caseContext.module.css";

export function ActiveTruck({
  garage,
  busy,
  onError,
}: {
  garage: Garage;
  busy: boolean;
  onError: (message: string) => void;
}) {
  const truck = garage.record!;
  const { fields, pumpDisputed, deviceDisputed } = useMemo(
    () => diagnosticProfile(truck),
    [truck],
  );
  const details = [
    fields.modelCode ?? truck.family,
    truck.engine,
    fields.transmission,
    truck.month,
    fields.market,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <section className={s.truck} aria-label="Active Garage vehicle">
      <header>
        <CarFront size={17} aria-hidden /> Active Garage vehicle
      </header>
      {garage.state.trucks.length > 1 ? (
        <select
          aria-label="Change vehicle"
          disabled={busy || garage.sync !== "saved"}
          value={truck.id}
          onChange={(e) => {
            try {
              garage.activate(e.currentTarget.value);
            } catch {
              onError("Could not change vehicles. Check Garage and try again.");
            }
          }}
        >
          {garage.state.trucks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      ) : (
        <strong>{truck.name}</strong>
      )}
      <p>{details}</p>
      <details>
        <summary>Case details</summary>
        <p>
          Installed pump ·{" "}
          {pumpDisputed
            ? "Conflicting evidence"
            : (fields.pumpModel ?? "Unverified")}
        </p>
        <p>
          Cold advance ·{" "}
          {deviceDisputed
            ? "Conflicting evidence"
            : (fields.acsdConfiguration ?? "Unverified")}
        </p>
        {fields.modifications.map((label) => (
          <p key={label}>{label}</p>
        ))}
        <p>
          Only recorded details go into the case. Check unresolved equipment
          before using a specification.
        </p>
        <Link href="/garage">Review Garage records</Link>
      </details>
    </section>
  );
}

export function RelatedHistory({
  garage,
  category,
  part,
  sessionId,
  onOpen,
}: {
  garage: Garage;
  category?: string;
  part?: string;
  sessionId?: string;
  onOpen?: () => void;
}) {
  const account = useAccount();
  const truck = garage.record;
  const cases = useMemo(
    () =>
      garage.privateCase && garage.sync === "saved" && truck
        ? previousCases(
            truck.id,
            garage.state.cases,
            sessionHistory(account.history),
            sessionId,
          )
        : [],
    [
      garage.privateCase,
      garage.sync,
      truck,
      garage.state.cases,
      account.history,
      sessionId,
    ],
  );
  const jobs = useMemo(
    () =>
      garage.privateCase && truck ? relevantWork(truck, category, part) : [],
    [garage.privateCase, truck, category, part],
  );
  if (!truck || (!jobs.length && !cases.length)) return null;
  return (
    <details className={s.history}>
      <summary>
        <History size={16} aria-hidden /> Recent history · {truck.name}
      </summary>
      {jobs.length > 0 && (
        <>
          <strong>Related service</strong>
          {jobs.map((e) => (
            <p key={e.id}>
              <time>{e.date}</time> {e.title}
            </p>
          ))}
          <p>
            Check whether the symptom began after this work. Only your answers
            affect the ranking.
          </p>
        </>
      )}
      {cases.length > 0 && <strong>Previous cases</strong>}
      {cases.map((c) => (
        <Link
          prefetch={false}
          key={c.id}
          href={"/diagnose/" + encodeURIComponent(c.id) + "?tab=results"}
        >
          <time>{c.updatedAt.slice(0, 10)}</time>{" "}
          {c.complaint || "Diagnostic case"} ↗
        </Link>
      ))}
      {onOpen && (
        <button type="button" onClick={onOpen}>
          View workshop timeline
        </button>
      )}
    </details>
  );
}

export function CaseHistoryHint({
  session,
  recentWork,
  onOpen,
}: {
  session: DiagnosticSession;
  recentWork: boolean;
  onOpen: () => void;
}) {
  const garage = useGarage(undefined, session.vehicle);
  if (!garage.privateCase || !garage.record) return null;
  const category = session.answers.find(
    (a) => a.questionId === "complaint-category",
  )?.value;
  const last = recentWork && relevantWork(garage.record, category)[0];
  return (
    <div className={s.context}>
      {last && (
        <p>
          Compare the onset with the service on {last.date} · {last.title}
        </p>
      )}
      <RelatedHistory
        garage={garage}
        category={category}
        sessionId={session.id}
        onOpen={onOpen}
      />
    </div>
  );
}

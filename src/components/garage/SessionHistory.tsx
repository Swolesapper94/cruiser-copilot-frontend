"use client";
import { ShopInbox } from "../explorer/QuotePanels";
import { CatalogDesk } from "./CatalogDesk";
import { ReferenceLibrary } from "./ReferenceLibrary";
import { Manuals } from "../records/Owner";
import { Records } from "../records/Records";
import { useGarage } from "../records/useGarage";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { api } from "@/lib/client/api";
import {
  historySnapshot,
  subscribeHistory,
  sessionHistory,
} from "@/lib/client/session-history";

export function SessionHistory() {
  const garage = useGarage();
  const snapshot = useSyncExternalStore(
    subscribeHistory,
    historySnapshot,
    () => "[]",
  );
  const sessions = useMemo(() => sessionHistory(snapshot), [snapshot]);
  // Each fresh case has its own vehicle snapshot. Only the Garage link
  // can group different snapshots under one physical truck.
  const vehicles = new Map<string, { label: string; cases: typeof sessions }>();
  const trucks = new Map(garage.state.trucks.map((t) => [t.id, t]));
  for (const session of sessions) {
    const truck =
      garage.privateCase && garage.sync === "saved" && session.vehicleId
        ? trucks.get(garage.state.cases[session.vehicleId])
        : undefined;
    const key = truck
      ? "truck:" + truck.id
      : "snapshot:" + (session.vehicleId || session.id);
    const group = vehicles.get(key) ?? {
      label: truck ? truck.name + " · " + truck.family : session.vehicle,
      cases: [],
    };
    group.cases.push(session);
    vehicles.set(key, group);
  }
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  return (
    <section className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap justify-between gap-4 items-center">
        <div>
          <p className="label-caps text-practical">Vehicle history</p>
          <h1 className="mt-2 text-3xl">Garage</h1>
        </div>
        {garage.blocked || garage.error ? (
          <button className="btn-primary" disabled>
            {garage.loading ? "Loading Garage…" : "Check Garage access"}
          </button>
        ) : (
          <Link
            className="btn-primary"
            href={garage.record ? "/#diagnosis" : "/identify"}
          >
            Troubleshoot a symptom
          </Link>
        )}
      </div>
      <div>
        <p className="mt-3 text-sm leading-6 text-shop-muted">
          {garage.cloud
            ? "Your truck and cases are available on your signed-in devices."
            : "Guest cases stay in this browser. Sign in to sync across devices."}
        </p>
      </div>
      {garage.cloud && <ShopInbox />}
      <Records garage={garage} standalone />
      <CatalogDesk garage={garage} />
      {garage.cloud && garage.record && (
        <ReferenceLibrary vehicle={garage.record.id} />
      )}
      {garage.cloud && <Manuals />}
      <h2 className="text-xl">Saved cases</h2>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {Array.from(vehicles, ([id, { label, cases }]) => (
        <section key={id} className="panel overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-shop-line bg-shop-raised p-5">
            <h2 className="text-lg [overflow-wrap:anywhere]">{label}</h2>
            <span className="label-caps text-practical">
              {cases.length} {cases.length === 1 ? "case" : "cases"}
            </span>
          </div>
          <ul className="divide-y divide-shop-line">
            {cases.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-4 p-5"
              >
                <div className="min-w-0">
                  <p className="label-caps">{session.stage}</p>
                  <h3 className="mt-2 text-base [overflow-wrap:anywhere]">
                    {session.complaint || "New diagnostic session"}
                  </h3>
                  <p className="mt-2 text-xs text-shop-muted">
                    Updated {new Date(session.updatedAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link
                    className="btn-secondary"
                    href={`/diagnose/${encodeURIComponent(session.id)}`}
                  >
                    Resume
                  </Link>
                  <button
                    className="btn-ghost"
                    disabled={busy !== null}
                    onClick={async () => {
                      if (
                        !window.confirm(
                          "Delete this case including all workshop entries and evidence notes? This cannot be undone.",
                        )
                      )
                        return;
                      setBusy(session.id);
                      setError("");
                      try {
                        await api.deleteSession(session.id);
                      } catch {
                        setError(
                          "Could not delete this session. Check that the backend is running.",
                        );
                      } finally {
                        setBusy(null);
                      }
                    }}
                  >
                    {busy === session.id ? "Deleting…" : "Delete"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!sessions.length && (
        <p className="panel p-6 text-sm text-shop-muted">
          No saved sessions{" "}
          {garage.cloud ? "in this garage" : "in this browser"} yet. Your next
          diagnosis will appear here.
        </p>
      )}
    </section>
  );
}

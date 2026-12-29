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
  const vehicles = new Map<string, typeof sessions>();
  for (const session of sessions) {
    const key = session.vehicleId || session.id;
    const group = vehicles.get(key) ?? [];
    group.push(session);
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
        <Link
          className="btn-primary"
          href={garage.record ? "/#diagnosis" : "/identify"}
        >
          Start a new diagnosis
        </Link>
      </div>
      <div>
        <p className="mt-3 text-sm leading-6 text-shop-muted">
          Resume a case to log work or review earlier checks.{" "}
          {garage.cloud
            ? "Your truck and cases are available on your signed-in devices."
            : "Sign in for your private garage. Guest cases are available only in this browser."}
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
      {Array.from(vehicles, ([id, cases]) => (
        <section key={id} className="panel overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-shop-line bg-shop-raised p-5">
            <h2 className="text-lg">{cases[0].vehicle}</h2>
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

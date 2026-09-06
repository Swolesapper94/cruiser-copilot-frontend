"use client";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { api } from "@/lib/client/api";
import {
  historySnapshot,
  subscribeHistory,
  sessionHistory,
} from "@/lib/client/session-history";

export function SessionHistory() {
  const snapshot = useSyncExternalStore(
    subscribeHistory,
    historySnapshot,
    () => "[]",
  );
  const sessions = useMemo(() => sessionHistory(snapshot), [snapshot]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  return (
    <section className="space-y-6">
      <div>
        <p className="label-caps text-practical">Your workspace</p>
        <h1 className="mt-2 text-3xl">Saved sessions</h1>
        <p className="mt-3 text-sm leading-6 text-shop-muted">
          Resume the sessions you started in this browser. Cross-device accounts
          are not connected yet; keep this browser’s data to retain access.
        </p>
      </div>
      <Link className="btn-primary" href="/">
        Start a new diagnosis
      </Link>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <ul className="space-y-3">
        {sessions.map((session) => (
          <li
            key={session.id}
            className="panel flex flex-wrap items-center justify-between gap-4 p-5"
          >
            <div className="min-w-0">
              <p className="label-caps">
                {session.vehicle} · {session.stage}
              </p>
              <h2 className="mt-2 text-lg">
                {session.complaint || "New diagnostic session"}
              </h2>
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
                      "Delete this diagnostic session and its saved evidence notes? This cannot be undone.",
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
      {!sessions.length && (
        <p className="panel p-8 text-sm text-shop-muted">
          No saved sessions in this browser yet. Your next diagnosis will appear
          here.
        </p>
      )}
    </section>
  );
}

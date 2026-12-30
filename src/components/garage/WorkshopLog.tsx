"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, History } from "lucide-react";
import { api, type SessionPayload } from "@/lib/client/api";
import { sessionHistory } from "@/lib/client/session-history";
import { Records, Entry, TargetOptions } from "../records/Records";
import { startGarageCase } from "../records/startGarageCase";
import { compatible, useGarage } from "../records/useGarage";
import type { RecordEntry } from "../records/record";
import { destination } from "../explorer/graph";
import { timeline } from "@/lib/client/timeline";
import {
  actionKinds,
  type DiagnosticSession,
  type WorkshopAction,
} from "@/types";

export function WorkshopLog({
  openPart,
  session,
  onSave,
}: {
  openPart: (target: string) => void;
  session: DiagnosticSession;
  onSave: (result: SessionPayload) => void;
}) {
  const router = useRouter();
  const [others, setOthers] = useState<DiagnosticSession[]>([]);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const pending = useRef<WorkshopAction | null>(null);
  const garage = useGarage(undefined, session.vehicle);
  const {
    record,
    state: { cases },
  } = garage;
  useEffect(() => {
    let ignore = false;
    const related = sessionHistory().filter(
      (s) =>
        s.id !== session.id &&
        (s.vehicleId === session.vehicle.id ||
          (record && s.vehicleId && cases[s.vehicleId] === record.id)),
    );
    Promise.allSettled(related.map((s) => api.getSession(s.id))).then(
      (results) => {
        if (ignore) return;
        setMissing(results.some((r) => r.status === "rejected"));
        setOthers(
          results.flatMap((r) =>
            r.status === "fulfilled" &&
            (r.value.session.vehicle.id === session.vehicle.id ||
              (record &&
                cases[r.value.session.vehicle.id] === record.id &&
                compatible(record, r.value.session.vehicle)))
              ? [r.value.session]
              : [],
          ),
        );
      },
    );
    return () => {
      ignore = true;
    };
  }, [session.id, session.vehicle.id, cases, record]);
  const linked = garage.privateCase && !!cases[session.vehicle.id];
  const reuse = linked && record?.engine?.toUpperCase() === "1HD-T";
  const needsReview = garage.blocked || garage.error || (linked && !reuse);
  const canMap =
    session.vehicle.series === "80" && session.vehicle.engineCode === "1HD-T";
  const entries: Array<
    | { at: string; local: RecordEntry }
    | {
        at: string;
        kind: string;
        text: string;
        target?: string;
        caseId: string;
        complaint: string;
      }
  > = [
    session,
    ...others.filter(
      (s) =>
        s.vehicle.id === session.vehicle.id ||
        (record &&
          cases[s.vehicle.id] === record.id &&
          compatible(record, s.vehicle)),
    ),
  ].flatMap((s) =>
    timeline(s).map((row) => ({
      ...row,
      caseId: s.id,
      complaint: s.complaint,
    })),
  );
  if (canMap && garage.record) {
    for (const local of garage.record.entries)
      entries.push({ at: local.date ?? "", local });
  }
  // Date-only sources do not claim a time of day. Undated entries come last.
  const timestamp = (at: string) => (at ? Date.parse(at) : -Infinity);
  entries.sort((a, b) => timestamp(b.at) - timestamp(a.at));
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="space-y-4">
        {canMap && <Records standalone garage={garage} follow={openPart} />}
        <form
          className="panel space-y-4 p-5"
          onChange={() => {
            pending.current = null;
            setMessage("");
          }}
          onSubmit={async (event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const data = new FormData(form);
            const note = String(data.get("note")).trim();
            if (!note) {
              setMessage("Describe the work first.");
              return;
            }
            const when = String(data.get("when"));
            if (when && new Date(when).getTime() > Date.now()) {
              setMessage("Choose a time in the past.");
              return;
            }
            pending.current ??= {
              id: crypto.randomUUID(),
              kind: data.get("kind") as WorkshopAction["kind"],
              note,
              target: String(data.get("target") ?? "") || undefined,
              occurredAt: (when ? new Date(when) : new Date()).toISOString(),
              odometerKm: data.get("km") ? Number(data.get("km")) : undefined,
            };
            setBusy(true);
            try {
              onSave(await api.addAction(session.id, pending.current));
              pending.current = null;
              form.reset();
              setMessage("Entry saved.");
            } catch {
              setMessage(
                "Could not verify the save. Retry with the same details.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2 className="flex items-center gap-2 text-lg">
            <Plus className="text-practical" size={18} />
            Log work
          </h2>
          <fieldset disabled={busy} className="min-w-0 space-y-4 text-sm">
            <label className="block">
              Activity
              <select name="kind" className="field mt-1">
                {actionKinds.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            {canMap && (
              <label className="block">
                Link to a part
                <select className="field mt-1" name="target">
                  <option value="">No link</option>
                  <TargetOptions />
                </select>
              </label>
            )}
            <label className="block">
              What happened?
              <textarea
                name="note"
                className="field mt-1"
                rows={3}
                required
                maxLength={2000}
                placeholder="What did you check or change? What was the result?"
              />
            </label>
            <label className="block">
              When · defaults to now
              <input
                className="field mt-1 min-w-0"
                name="when"
                type="datetime-local"
              />
            </label>
            <label className="block">
              Odometer (km) · optional
              <input
                className="field mt-1"
                name="km"
                type="number"
                min="0"
                max="9999999"
                inputMode="numeric"
              />
            </label>
            <button className="btn-primary w-full">Save entry</button>
          </fieldset>
          <p className="text-xs text-shop-muted">
            Entries document this case. They don’t change diagnostic rankings.
          </p>
        </form>
        <p role="status" className="text-sm text-practical">
          {message}
        </p>
        <details className="panel p-5">
          <summary className="cursor-pointer text-sm font-semibold">
            New case for this vehicle
          </summary>
          <form
            className="mt-4 space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const complaint = String(
                new FormData(e.currentTarget).get("complaint"),
              ).trim();
              if (!complaint || busy || needsReview) return;
              setBusy(true);
              try {
                const next = reuse
                  ? await startGarageCase(garage, complaint, false)
                  : (await api.createSession(complaint, session.id)).session;
                router.push("/diagnose/" + next.id);
              } catch {
                setMessage("Could not open the new case.");
                setBusy(false);
              }
            }}
          >
            <p className="text-sm text-shop-muted">
              {needsReview ? <Link href="/garage">Review the linked vehicle and engine in Garage first.</Link> : reuse
                ? "Start a fresh interview using the current Garage details for " + record.name + "."
                : "Reuse this vehicle’s details and start a fresh interview."}
            </p>
            <label className="block text-sm">
              New complaint
              <input
                name="complaint"
                required
                maxLength={4000}
                className="field mt-1"
              />
            </label>
            <button className="btn-secondary" disabled={busy || !!needsReview}>
              Start new case
            </button>
          </form>
        </details>
      </div>
      <section aria-label="Workshop timeline" className="panel min-w-0 p-5">
        <div className="flex items-center gap-2">
          <History size={18} className="text-practical" />
          <h2 className="text-lg">Workshop timeline</h2>
        </div>
        <p className="mt-1 text-xs text-shop-muted">
          Linked cases {garage.cloud ? "in your garage" : "in this browser"} ·
          Latest first
        </p>
        {missing && (
          <p className="text-caution">Some saved cases could not be loaded.</p>
        )}
        <ol className="ml-1 mt-6 border-l border-shop-line">
          {entries.map((entry, i) =>
            "local" in entry ? (
              <li className="pl-5" key={"local-" + entry.local.id}>
                <Entry entry={entry.local} open={openPart} />
              </li>
            ) : (
              <li
                className="relative pb-6 pl-5 last:pb-0 [overflow-wrap:anywhere]"
                key={i}
              >
                <span className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-practical" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="label-caps text-practical">
                    {entry.kind}
                  </span>
                  <time dateTime={entry.at} className="text-xs text-shop-muted">
                    {new Date(entry.at).toLocaleString()}
                  </time>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
                  {entry.text}
                </p>
                {canMap && entry.target && (
                  <button
                    className="text-xs text-practical underline"
                    onClick={() => openPart(entry.target!)}
                  >
                    View {destination(entry.target).name} on map
                  </button>
                )}
                {entry.caseId !== session.id && (
                  <Link
                    className="text-xs text-shop-muted underline"
                    href={"/diagnose/" + entry.caseId}
                  >
                    Open case · {entry.complaint}
                  </Link>
                )}
              </li>
            ),
          )}
        </ol>
      </section>
    </div>
  );
}

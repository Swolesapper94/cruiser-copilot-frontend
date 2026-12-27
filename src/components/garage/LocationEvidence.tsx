"use client";
import { useState } from "react";
import type { Garage } from "../records/useGarage";
import { atSite, positions, withAssertion } from "../records/positionHistory";
import {
  locationAssertion,
  normalizePart,
  type Assertion,
} from "../records/locations";
import { today, downloadRecord } from "../records/record";
import s from "./catalog.module.css";

export function LocationEvidence({
  garage,
  site,
}: {
  garage: Garage;
  site: string;
}) {
  const t = garage.record!;
  const inspection = /^[AB]/.test(site);
  const [show, edit] = useState(false),
    [error, setError] = useState(""),
    [kind, select] = useState(
      inspection ? "inspection/open" : "installed/reported",
    );
  const [scope, decision] = kind.split("/") as [
    Assertion["scope"],
    Assertion["decision"],
  ];
  const rows = positions(t)
    .filter((a) => a.site === site)
    .reverse();
  const current = atSite(t, site, inspection ? "inspection" : "installed");
  const active = atSite(t, site, scope).active;
  const [pending, preview] = useState<{ record: typeof t; entry: Assertion }>();
  const draft = pending?.record === t ? pending.entry : undefined;
  const status = inspection ? current.progress : current.status;
  return (
    <section className={s.card}>
      <h4>
        {inspection ? "Inspection progress" : "Installed at this position"} ·{" "}
        {status}
      </h4>
      {current.last && (
        <p>
          {current.status === "Removed" ? "Removed item · " : ""}
          {current.last.original} · {current.last.date} · {current.last.source}
        </p>
      )}
      {!inspection && (
        <p>
          Proposed ·{" "}
          {atSite(t, site, "proposed").active[0]?.original ?? "None recorded"}
        </p>
      )}
      {!!rows.length && (
        <details>
          <summary>Position history · {rows.length}</summary>
          {rows.map((a) => (
            <p key={a.id}>
              {a.date} · {a.scope} · {a.decision}
              <br />
              {a.original} · {a.source} · {a.locator} · {a.reviewer}
              {a.supersedes.length > 0 ? " · Revised prior evidence" : ""}
            </p>
          ))}
        </details>
      )}
      {!show ? (
        <button onClick={() => edit(true)}>
          {inspection ? "Log inspection progress" : "Add position evidence"}
        </button>
      ) : (
        <form
          key={site}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const original = String(f.get("original") ?? "").trim();
            const a = locationAssertion.safeParse({
              ...Object.fromEntries(f),
              site,
              original,
              field: inspection
                ? "inspection"
                : site.startsWith("mounts.")
                  ? "lowerMount"
                  : "holder",
              id: crypto.randomUUID(),
              normalized: normalizePart(original),
              scope,
              decision,
              supersedes: f.getAll("supersedes"),
            });
            if (!a.success) {
              setError("Check the date, original value and evidence fields.");
              return;
            }
            try {
              withAssertion(t, a.data);
              preview({ record: t, entry: a.data });
              setError("");
            } catch {
              setError(
                "Invalid evidence or history limit reached. No changes made.",
              );
            }
          }}
          onChange={() => preview(undefined)}
        >
          <label>
            Record as
            <select value={kind} onChange={(e) => select(e.target.value)}>
              {inspection ? (
                ["open", "partial", "recorded"].map((k) => (
                  <option key={k} value={"inspection/" + k}>
                    {k}
                  </option>
                ))
              ) : (
                <>
                  <option value="installed/reported">Reported only</option>
                  <option value="installed/verified">Verified installed</option>
                  <option value="installed/removed">Verified removal</option>
                  <option value="installed/conflicting">
                    Conflicting report
                  </option>
                  <option value="installed/photographed">Photographed</option>
                  <option value="proposed/planned">Proposed</option>
                  <option value="proposed/purchased">Purchased</option>
                  <option value="factory/reported">Factory evidence</option>
                  <option value="factory/verified">Verified factory identity</option>
                </>
              )}
            </select>
          </label>
          {scope === "factory" && decision === "verified" && (
            <p className={s.warn}>
              Use position-specific factory evidence. Select any incorrect prior
              claims below to supersede them. Installed history stays separate.
            </p>
          )}
          <label>
            Observation date
            <input name="date" type="date" max={today()} required />
          </label>
          {Object.entries({
            original: inspection ? "Observation" : "Identifier as observed",
            source: "Source",
            locator: "Page, image or report line",
            reviewer: "Reviewed by",
          }).map(([k, l]) => (
            <label key={k}>
              {l}
              <input name={k} required maxLength={180} />
            </label>
          ))}
          {(inspection || decision === "verified" || decision === "removed") &&
            active.map((a) => (
              <label key={a.id}>
                <input type="checkbox" name="supersedes" value={a.id} />{" "}
                Supersede {a.date} · {a.original}
              </label>
            ))}
          <button>Preview entry</button>
          {draft && (
            <div role="status">
              <p>
                {draft.site} · {draft.scope} · {draft.decision} ·{" "}
                {draft.original}
              </p>
              <p>
                Saving adds a position journal to this vehicle
                {t.version === "cruiser.record.1"
                  ? " and upgrades its record to v2"
                  : ""}
                . Older viewers need a v1 export.{" "}
                {garage.cloud
                  ? "Private Garage sync enabled."
                  : "This browser only."}
              </p>
              <button type="button" onClick={() => downloadRecord(t)}>
                Export before changes
              </button>
              <button
                className={s.primary}
                type="button"
                onClick={() => {
                  try {
                    garage.put(withAssertion(t, draft), true);
                    preview(undefined);
                    edit(false);
                  } catch {
                    setError(
                      "The record changed or cannot be saved. Reopen and retry.",
                    );
                  }
                }}
              >
                Save position entry
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              preview(undefined);
              edit(false);
            }}
          >
            Cancel
          </button>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
      {garage.cloud && <small>Private sync · {garage.sync}</small>}
    </section>
  );
}

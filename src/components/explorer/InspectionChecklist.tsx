import { useState } from "react";
import { ChevronDown, ArrowRight, Search } from "lucide-react";
import { labelOf, type FactoryReference } from "./catalogProfiles";
import { inspectionHints, labels } from "./equipmentLabels";
import type { Option } from "./fuelBook";
import { systems } from "./graph";
import type { reviewEquipment } from "./variantComparison";
import s from "./variants.module.css";

type Report = ReturnType<typeof reviewEquipment>;
const label = (key: string) => labels[key as Option] ?? key;

// The checklist receives the public comparison only. Every Try action goes
// back to the same temporary controls used by the side-by-side preview.
export function InspectionChecklist({
  report,
  a,
  b,
  profileId,
  select,
  trial,
}: {
  report: Report;
  a: FactoryReference;
  b: FactoryReference;
  profileId: string;
  select: (id: string) => void;
  trial: (key: string, value?: number) => void;
}) {
  const [query, search] = useState("");
  const side = a.id === profileId ? "left" : "right";
  const { checks, unresolved } = report.inspection[side];
  const term = query.trim().toLowerCase();
  const items = checks.filter((q) =>
    [label(q.key), ...q.outcomes.map((o) => o.label)].some((v) =>
      v.toLowerCase().includes(term),
    ),
  );
  return (
    <section aria-label="Inspection checklist" className={s.checklist}>
      <h3>Inspection checklist</h3>
      <p>
        Choose one reference. Use existing photos, labels or a shop report.
        Leave uncertain equipment unknown.
      </p>
      <div
        role="group"
        aria-label="Inspection reference"
        className={s.checkSides}
      >
        {[a, b].map((p, i) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={p.id === profileId}
            aria-label={"Inspect " + labelOf(p)}
            onClick={() => {
              select(p.id);
              search("");
            }}
          >
            <span>
              {i === 0 ? "Left" : "Right"} · {p.model}
            </span>
            <strong>
              {report.inspection[i === 0 ? "left" : "right"].unresolved}{" "}
              unresolved
            </strong>
          </button>
        ))}
      </div>
      {checks.length === 0 ? (
        <p role="status">
          {unresolved
            ? "No further options are available for these drawings."
            : "No more drawing checks on this side. Physical fitment remains unverified."}
        </p>
      ) : (
        <>
          <div className={s.search}>
            <Search size={17} />
            <input
              type="search"
              aria-label="Find an equipment check"
              placeholder="Find a check or an option"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          <div className={s.checkHeading}>
            <strong>
              {term ? items.length + " of " : ""}
              {checks.length} {checks.length === 1 ? "check" : "checks"}
            </strong>
            <span>Minimum resolved</span>
          </div>
          <p>
            Ranked by how many drawings any answer settles on this side. Counts
            include exclusions and can overlap.
          </p>
          {items.length === 0 && <p role="status">No matching checks.</p>}
          {items.map((q) => {
            const missing = side === "left" ? "missingA" : "missingB";
            const affected = report.rows.filter((row) =>
              row[missing].includes(q.key),
            );
            const pages = new Set<string>();
            for (const row of affected) {
              const source =
                systems[row.assembly as keyof typeof systems].sources[0];
              if (source) pages.add(source.manual + " " + source.printedPage);
            }
            return (
              <details
                key={profileId + ":" + q.key}
                onToggle={(event) => {
                  const panel = event.currentTarget;
                  const bottom = panel
                    .closest("dialog")
                    ?.getBoundingClientRect().bottom;
                  if (
                    panel.open &&
                    bottom &&
                    panel.getBoundingClientRect().bottom > bottom
                  )
                    panel.scrollIntoView({ block: "start" });
                }}
              >
                <summary>
                  <span>{label(q.key)}</span>
                  <b>
                    {q.minimum} of {q.affected}
                  </b>
                  <ChevronDown size={16} />
                </summary>
                <div className={s.checkBody}>
                  <strong>What to check</strong>
                  <p>
                    {inspectionHints[q.key as Option] ??
                      "Check the component marking and matching equipment documentation with the shop."}
                  </p>
                  <p>
                    Assembly references ·{" "}
                    {pages.size ? [...pages].join(", ") : "Page unknown"}
                  </p>
                  {q.dependsOn.length > 0 && (
                    <p>May also need · {q.dependsOn.map(label).join(", ")}</p>
                  )}
                  <strong>
                    Preview on {side === "left" ? a.model : b.model} ·{" "}
                    {side === "left" ? "Left" : "Right"}
                  </strong>
                  {q.outcomes.length ? (
                    q.outcomes.map((outcome) => (
                      <button
                        type="button"
                        key={outcome.value}
                        className={s.answer}
                        aria-label={
                          "Try " +
                          outcome.label +
                          " on " +
                          (side === "left" ? "left" : "right")
                        }
                        onClick={() => trial(q.key, outcome.value)}
                      >
                        <span>
                          {outcome.label}
                          <small>
                            {outcome.shown} shown · {outcome.excluded} excluded
                            · {outcome.pending} pending
                          </small>
                        </span>
                        <ArrowRight size={17} />
                      </button>
                    ))
                  ) : (
                    <p>Matching options unavailable. Keep this check open.</p>
                  )}
                  <button
                    type="button"
                    className={s.viewCheck}
                    onClick={() => trial(q.key)}
                  >
                    View drawings without choosing
                  </button>
                </div>
              </details>
            );
          })}
        </>
      )}
    </section>
  );
}

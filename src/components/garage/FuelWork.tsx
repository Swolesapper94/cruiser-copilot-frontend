import { PumpSection } from "../explorer/PumpSection";
import { pumpIds, type PumpId } from "../explorer/pumpParts";
import fuel from "../explorer/fuel.json";
import { period } from "./fitmentReview";
import type { Profile } from "../explorer/fuelBook";
import type { Sheet } from "./catalogReview";
import type { TruckRecord } from "../records/record";
import { comparison } from "../records/record";
import {
  filterView,
  tankView,
  tubesView,
  assemblyView,
  pumpView,
  controlView,
  circuits,
  uniqueSites,
  dateGate,
  reviewAlternatives,
  reviewedSite,
  siteGate,
  screenSite,
  changedInterface,
  headBoxes,
  type PickSite,
} from "./fuelSites";
import s from "./catalog.module.css";
type Navigator = {
  go: (p: PickSite) => void;
  link: (t: string) => React.ReactNode;
};
// Resolve reverse links against the open edition only. Repeated seals,
// alternative dates and inset references must keep their own box.
function drawings(sheets: Sheet[], go: Navigator["go"]) {
  return (feature: string) =>
    sheets
      .filter((d) => [pumpView, controlView].includes(d.id) && !d.archived)
      .flatMap((d) =>
        d.rows.flatMap((r) =>
          r.boxes.flatMap((_, box) => {
            const item = reviewedSite(d, r.code, box);
            if (item?.feature !== feature) return [];
            return [
              {
                label: "Drawing " + r.code + " · box " + (box + 1),
                open: () => go({ id: d.id, code: r.code, box }),
              },
            ];
          }),
        ),
      );
}
export function FuelWork({
  go,
  link,
  job,
  choose,
  profile,
  sheets,
  trial,
  compare,
  modified,
  toggle,
  close,
  truck,
}: Navigator & {
  job: string;
  choose: (job: string) => void;
  profile: Profile;
  sheets: Sheet[];
  trial: Profile;
  compare: (v: Profile) => void;
  modified: boolean;
  toggle: (v: boolean) => void;
  close: () => void;
  truck: TruckRecord;
}) {
  const reports = truck.entries.filter((e) =>
    e.targets.some((t) => /^(filter|lines|tank|pipes|pump)(\.|$)/.test(t)),
  );
  const joined = uniqueSites([...circuits.Feed, ...circuits.Return]);
  return (
    <section className={s.stack}>
      <div className={s.card}>
        <div className={s.bar}>
          {Object.keys(circuits).map((j) => (
            <button key={j} aria-pressed={job === j} onClick={() => choose(j)}>
              {j}
            </button>
          ))}
          <button onClick={close}>Return to drawing</button>
        </div>
        <h3>
          {job === "Filter service"
            ? "One filter element"
            : job + " · trace connections"}
        </h3>
        <p className={s.warn}>
          Planning only · no order or service cleared. Counts describe exposure.
          Check installed hardware, packaging and the applicable manual.
        </p>
        <small>
          A4 ·{" "}
          {modified
            ? "Modified head · recheck interfaces"
            : profile.heater === "0"
              ? "Heated comparison"
              : profile.heater === "1"
                ? "Standard comparison"
                : "Heater unknown"}{" "}
          ·{" "}
          {profile.tanks === "0"
            ? "Main only comparison"
            : profile.tanks === "1"
              ? "Auxiliary routing unverified"
              : profile.tanks === "2"
                ? "Modified system · trace installed routing"
                : "Tank layout unknown"}
        </small>
        <details open={modified || Object.keys(trial).length > 0 || undefined}>
          <summary>Compare equipment · temporary</summary>
          <p>
            These choices apply to this drawing review only. They leave factory
            data, Garage entries and the running model unchanged.
          </p>
          <div className={s.grid}>
            {(["heater", "tanks", "transmission", "acsd"] as const).map((k) => (
              <label key={k}>
                {
                  {
                    heater: "Filter heater",
                    tanks: "Tank layout",
                    transmission: "Gearbox",
                    acsd: "Cold start",
                  }[k]
                }
                <select
                  value={profile[k] ?? ""}
                  onChange={(e) => compare({ ...trial, [k]: e.target.value })}
                >
                  <option value="">Unknown</option>
                  {fuel.options[k].map((v, i) => (
                    <option key={i} value={i}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className={s.bar}>
            <button aria-pressed={modified} onClick={() => toggle(!modified)}>
              Modified filter head
            </button>
            <button
              onClick={() => {
                compare({});
                toggle(false);
              }}
            >
              Reset comparison
            </button>
          </div>
          {modified && (
            <small>
              Head and hose fitment withheld. Record port sizes, adapter, seal
              and switch.
            </small>
          )}
          {profile.transmission === "0" && (
            <small>
              Manual comparison outside this automatic baseline. Confirm an
              independent application.
            </small>
          )}
        </details>
        {(job === "Feed" || job === "Return") && (
          <details>
            <summary>
              Combined route · {joined.length} distinct drawing positions
            </summary>
            <p>
              Feed and return share the frame assembly and tank tube set. This
              counts drawing positions only.
            </p>
            <div className={s.bar}>
              {joined.map((l) => (
                <button
                  key={l.site.id + l.site.code}
                  onClick={() => go(l.site)}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </details>
        )}
        {job === "Pump internals" && (
          <>
            <small>
              A2 · Pump tag pending. Check calibration suffix, voltage, PCS,
              ACSD and both sides of linkage. No training selection can confirm
              installation.
            </small>
            <PumpSection
              drawings={drawings(sheets, go)}
              initial="feed"
              withoutCold={profile.acsd === "1"}
            />
          </>
        )}
        <details>
          <summary>Related Garage reports · {reports.length}</summary>
          {reports.map((r) => (
            <p key={r.id}>
              {r.date} · {r.kind} · {r.title}
              <small>{r.source}</small>
            </p>
          ))}
        </details>
        <div className={s.bar}>
          {[
            filterView,
            tankView,
            tubesView,
            assemblyView,
            pumpView,
            controlView,
          ].map((id, i) => {
            const d = sheets.find((s) => s.id === id)!;
            return (
              <button
                key={id}
                onClick={() =>
                  go({
                    id,
                    code: [
                      "23303",
                      "77017B",
                      "77251B",
                      "22100",
                      "22104",
                      "22540",
                    ][i],
                    box: 0,
                  })
                }
              >
                {d.group} · p. {d.catalog_page}
              </button>
            );
          })}
        </div>
      </div>
      {job === "Return" && (
        <div className={s.card}>
          <h4>Pump overflow branch</h4>
          <p>
            RM172E FU-2–3 shows pump recirculation. Verify the junction
            physically before selecting fittings.
          </p>
          <div className={s.bar}>
            {[
              "pump.body",
              "lines.overflow",
              "lines.overflowSeals",
              "lines.bypass",
              "lines.return",
            ].map(link)}
          </div>
        </div>
      )}
      <div className={s.grid}>
        {circuits[job].map(({ label, site, basis, quantity, review }, i) => (
          <div key={label} className={s.card}>
            <small>
              {String(i + 1).padStart(2, "0")} · {basis}
            </small>
            <h4>
              {label}
              {quantity ? " × " + quantity : ""}
            </h4>
            <p>{review}</p>
            {job === "Pump internals" && (
              <small>
                {siteGate(
                  reviewedSite(
                    sheets.find((d) => d.id === site.id)!,
                    site.code,
                    site.box,
                  )!,
                  profile,
                )}
              </small>
            )}
            {site.code === "23301A" ? (
              headBoxes(profile).map((box) => (
                <button key={box} onClick={() => go({ ...site, box })}>
                  23301A · {box === 0 ? "Heated head" : "Standard head"}
                </button>
              ))
            ) : (
              <button onClick={() => go(site)}>{site.code} · Drawing</button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
export function SiteReview({
  sheets,
  current,
  d,
  profile,
  truck,
  month,
  conflict,
  modified,
  temporary,
  go,
  open,
}: Omit<Navigator, "link"> & {
  sheets: Sheet[];
  current: PickSite;
  d: Sheet;
  profile: Profile;
  truck: TruckRecord;
  month: string;
  conflict: boolean;
  modified: boolean;
  temporary: boolean;
  open: () => void;
}) {
  const site = reviewedSite(d, current.code, current.box);
  if (!site) return null;
  const pump = d.id.startsWith("22");
  const rows = reviewAlternatives(d, current.code, current.box, month, profile);
  const date = dateGate(site, month);
  const parent = site.targets
    .map((t) => t.split("."))
    .find(([g, k]) => g === "pump" && pumpIds.includes(k as PumpId))?.[1] as
    PumpId | undefined;
  const changed = changedInterface(d.id, site, profile, modified);
  const boundary =
    date === "boundary" || rows.some((r) => period(r, month) === "Boundary");
  const distinct = [...new Set(rows.map((x) => x.part_number))];
  const { label: status, excluded } = screenSite(site, profile, changed);
  const outside =
    date === "excluded" || conflict || excluded || profile.transmission === "0";
  const concerns = truck.entries.filter(
    (e) =>
      e.kind === "conflict" &&
      e.targets.some((t) =>
        site.targets.some((k) => t === k || k.startsWith(t + ".")),
      ),
  );
  const installed =
    site.scope === "part" && site.targets[0]
      ? comparison(truck, site.targets[0])
      : undefined;
  return (
    <>
      <small>
        {site.scope === "part"
          ? "Component link"
          : site.scope === "pointer"
            ? "Cross-reference"
            : "Related assembly only"}{" "}
        · {d.id} · box {current.box + 1}
      </small>
      <p>{site.detail}</p>
      {site.source && <small>{site.source}</small>}
      <small>
        {pump
          ? "A2 · Verify pump tag and equipment"
          : "A4 · Verify head and plumbing"}{" "}
        ·{" "}
        {conflict
          ? "Profile mismatch"
          : changed && profile.tanks === "1" && d.id !== filterView
            ? "Auxiliary tank · verify installed routing"
            : status}
      </small>
      {temporary && (
        <small>Temporary equipment comparison · no changes saved</small>
      )}
      {concerns.length > 0 && (
        <small className={s.warn}>
          Review {concerns.length} related Garage conflict(s) before relying on
          this assembly.
        </small>
      )}
      {outside ? (
        <p className={s.warn}>
          {date === "excluded"
            ? "Outside build period"
            : "Equipment or profile conflict"}{" "}
          · historical comparison only
        </p>
      ) : boundary ? (
        <p className={s.warn}>
          Changeover month · verify frame split or original markings.
        </p>
      ) : null}
      {!outside &&
        !rows.length &&
        d.rows.some(
          (r) => r.code === current.code && r.candidates.length > 0,
        ) &&
        site.scope !== "pointer" && (
          <small>No matching row for this date and equipment.</small>
        )}
      {parent && (
        <PumpSection
          drawings={drawings(sheets, go)}
          initial={parent}
          feature={site.feature}
          withoutCold={profile.acsd === "1"}
        />
      )}
      {!outside && distinct.length > 0 && (
        <p>
          {distinct.length > 1 ? "Competing rows" : "Period reference"} ·{" "}
          {distinct.join(" / ")}
          <small>
            Check equipment, market, supersession and frame break separately. No
            selection made.
          </small>
        </p>
      )}
      {installed && (
        <small>
          Garage node · {installed.status}
          {installed.actual ? " · " + installed.actual.part : ""}. A node entry
          cannot verify this drawing position.
        </small>
      )}
      <div className={s.bar}>
        {site.jump?.code === "23301A"
          ? headBoxes(profile).map((box) => (
              <button key={box} onClick={() => go({ ...site.jump!, box })}>
                Follow to {box === 0 ? "heated" : "standard"} head
              </button>
            ))
          : site.jump && (
              <button onClick={() => go(site.jump!)}>
                Follow to {site.jump.code}
              </button>
            )}
        <button onClick={open}>Review {pump ? "pump" : "route"}</button>
      </div>
    </>
  );
}

"use client";
import {
  driveView,
  drivePlates,
  driveSite,
  transferContexts,
  controlHolds,
} from "./driveReview";
import {
  clusterPlate,
  relayPlate,
  socketPlate,
  electricalSite,
} from "./electricalReview";
import { FuelWork, SiteReview } from "./FuelWork";
import {
  reviewedSite,
  filterView,
  tubesView,
  pumpView,
  controlView,
} from "./fuelSites";
import { useMemo, useRef, useState, useEffect } from "react";
import { BookOpen, Box, Undo2, ZoomIn, ZoomOut, X, Layers } from "lucide-react";
import { destination } from "../explorer/graph";
import { linkedEquipment, type Profile } from "../explorer/fuelBook";
import { atSite, holderSite } from "../records/positionHistory";
import type { Garage } from "../records/useGarage";
import { CalloutOverlay, readOwnerAtlas } from "./ReferenceLibrary";
import { targetURL, normalise } from "./referenceIndex";
import {
  readEdition,
  counts,
  reconcile,
  ownerLinks,
  linkSummary,
  type Edition,
  type Sheet,
} from "./catalogReview";
import { baseline, mountReview, period } from "./fitmentReview";
import {
  catalogueLine,
  cylinders,
  injectorSite,
  mountSheet,
  nozzleSheet,
  serviceChecks,
} from "./injectorReview";
import { holderJob, station } from "./holderJob";
import type { FuelBook } from "../explorer/fuelBook";
import { serviceDrawings, type ServiceInput } from "../explorer/servicePlan";
import { ServiceReview } from "./ServicePlanner";
import { useAccount } from "../../lib/client/account";
import { LocationEvidence } from "./LocationEvidence";
import css from "./reference.module.css";
import s from "./catalog.module.css";

type Props = {
  garage: Garage;
  profile?: Profile;
  book?: FuelBook;
  follow?: (target: string) => void;
};
type Panel = "Drawing" | "Build" | "Fuel review" | "Holder job" | "Inspection" | "Service plan";
type Pick = { id: string; code: string; box: number };
const initial = { id: nozzleSheet, code: "23600", box: 1 };

export function CatalogDesk(props: Props) {
  const t = props.garage.record;
  if (!t || t.family !== "HDJ81") return null;
  return <Shelf key={t.id + "-" + props.garage.cloud} {...props} />;
}
function Shelf(props: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [opened, load] = useState<Edition | null>(),
    [error, fail] = useState(false);
  const [away, leave] = useState(false);
  const [visible, display] = useState(false);
  const truck = props.garage.record!;
  const owner = useAccount();
  const pack = opened === undefined && props.garage.cloud && owner.preview &&
    owner.library?.photos.vehicle === truck.id ? owner.edition : opened;
  return (
    <>
      <button
        type="button"
        className={s.launch}
        onClick={() => {
          leave(false);
          display(true);
          ref.current?.showModal();
        }}
      >
        {away ? <Undo2 size={16} /> : <BookOpen size={16} />}
        {away
          ? "Return to drawing"
          : pack
            ? "Factory atlas · " + pack.vehicle.production_month
            : "Private factory atlas"}
      </button>
      <dialog className={s.desk} ref={ref} aria-label="Factory evidence" data-service-desk=""
        onClose={e => { if (e.target === e.currentTarget) display(false); }}>
        <div className={s.head}>
          <div>
            <small>Private · {truck.name}</small>
            <h2>
              {pack
                ? pack.vehicle.production_month +
                  " · " +
                  pack.vehicle.model_code
                : "Factory evidence"}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close factory atlas"
            onClick={() => ref.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        {!pack ? (
          <div className={s.view}>
            <div className={s.card}>
              <h3>Open a reviewed catalog</h3>
              <p>
                Choose your private .cruiser-atlas.json file for the selected
                vehicle. It stays in memory. Opening a catalog leaves your
                Garage record unchanged.
              </p>
              <label>
                Private atlas file
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.currentTarget.value = "";
                    if (!file) return;
                    try {
                      if (file.size > 24000000) throw Error();
                      load(
                        await readEdition(await file.arrayBuffer(), truck.id),
                      );
                      fail(false);
                    } catch {
                      fail(true);
                    }
                  }}
                />
              </label>
              {error && (
                <p role="alert">
                  File or vehicle mismatch. Select the original vehicle and its
                  reviewed file.
                </p>
              )}
            </div>
          </div>
        ) : (
          <Review
            visible={visible}
            pack={pack}
            {...props}
            close={() => {
              leave(true);
              ref.current?.close();
            }}
            unload={() => {
              load(null);
              ref.current?.close();
            }}
          />
        )}
      </dialog>
    </>
  );
}

function Review({
  visible,
  pack,
  garage,
  book,
  profile = {},
  follow,
  close,
  unload,
}: Props & { visible: boolean; pack: Edition; close: () => void; unload: () => void }) {
  const truck = garage.record!;
  const [currentLinks, setCurrentLinks] =
    useState<ReturnType<typeof ownerLinks>>();
  const [reading, progress] = useState<"idle" | "loading" | "unavailable">(
    "idle",
  );
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  async function compareLibrary() {
    if (!garage.cloud) return;
    request.current?.abort();
    const ctrl = new AbortController();
    request.current = ctrl;
    progress("loading");
    try {
      const atlas = await readOwnerAtlas(truck.id, ctrl.signal);
      if (!atlas) throw Error();
      setCurrentLinks(ownerLinks(atlas, truck.id));
      progress("idle");
    } catch {
      if (!ctrl.signal.aborted) {
        setCurrentLinks(undefined);
        progress("unavailable");
      }
    }
  }
  const prior = currentLinks?.prior ?? pack.prior;
  const sheets = useMemo(() => reconcile(pack, prior), [pack, prior]);
  const summary = useMemo(() => linkSummary(sheets, prior), [sheets, prior]);
  const [panel, tab] = useState<Panel>("Drawing"),
    [n, cylinder] = useState(2),
    [side, hand] = useState<"Left" | "Right">("Right");
  const [current, pick] = useState<Pick>(initial);
  const [back, remember] = useState<Pick>();
  const [trial, compare] = useState<Profile>({});
  const [plan, setPlan] = useState<ServiceInput>();
  const [modified, toggle] = useState(false);
  const comparisonProfile = { ...profile, ...trial };
  const [job, chooseJob] = useState("Filter service");
  const [term, search] = useState("");
  const [all, scope] = useState(false),
    [archive, include] = useState(false);
  const [lift, raised] = useState(false);
  const v = pack.vehicle,
    build = baseline(pack, truck, profile);
  const d = sheets.find((x) => x.id === current.id)!;
  const c = d.rows.find((r) => r.code === current.code);
  const drive = driveSite(
    d,
    current.code,
    current.box,
    profile,
    v.production_month,
    pack,
    build.filter || build.mismatch,
  );
  const electrical = electricalSite(d, current.code, current.box, profile);
  const fuelSite = reviewedSite(d, current.code, current.box);
  const nozzle = d.id === nozzleSheet,
    mount = d.id === mountSheet && c?.code === "52204B";
  const site = nozzle ? holderSite(n) : mount ? "mounts.two" + side : "";
  const holderState = station(truck, site, build.holder);
  const installed = holderState.installed;
  const holder =
    nozzle && c ? injectorSite(d.id, c.labelKey, current.box, n) : undefined;
  const body = mount
    ? mountReview(
        c,
        side,
        v.production_month,
        lift || profile.bodyLift === "1",
        build.mismatch || build.filter,
        truck,
      )
    : undefined;
  const lead = c && nozzle ? catalogueLine(pack, c) : undefined;
  const [sheet, setSheet] = useState("A3");
  function inspect(id: string) {
    setSheet(id);
    page("Inspection");
  }
  const task = pack.queue.find((x) => x.id === sheet)!;
  const list = sheets.filter(
    (x) =>
      (archive || !x.archived) &&
      (!term ||
        normalise(
          [
            x.subject,
            x.id,
            ...x.rows.flatMap((r) => [
              r.code,
              ...r.candidates.map((y) => y.part_number),
            ]),
          ].join("|"),
        ).includes(normalise(term))),
  );
  const view = useRef<HTMLDivElement>(null);
  function page(p: Panel) {
    if (p === "Service plan" && !plan) {
      const holders = all ? [...cylinders] : [n];
      const context = panel === "Drawing" && serviceDrawings.find((ref) => ref.id === d.id);
      setPlan(context && !d.archived
        ? context.family === "radiator" ? {radiator:true} : {intercooler:true}
        : panel === "Holder job" || (panel === "Drawing" && nozzle)
        ? {holders} : d.id === filterView ? {filter:true}
        : [pumpView,controlView,"2202-0002"].includes(d.id) ? {pump:"inspect"} : {});
    }
    tab(p);
    if (view.current) view.current.scrollTop = 0;
  }
  function go(where: Pick) {
    if (current.id !== where.id) remember(current);
    pick(where);
    include(!!sheets.find((x) => x.id === where.id)?.archived);
    search("");
    page("Drawing");
  }
  function jump(id: string) {
    go({
      id,
      code:
        id === nozzleSheet
          ? "23600"
          : id === mountSheet
            ? "52204B"
            : (sheets.find((x) => x.id === id)?.rows[0]?.code ?? ""),
      box: id === nozzleSheet ? 1 : 0,
    });
  }
  function link(t: string) {
    const label = destination(t).name;
    if (
      !linkedEquipment(profile, t) ||
      ((panel === "Fuel review" || panel === "Service plan" || (panel === "Drawing" && fuelSite)) &&
        !linkedEquipment(comparisonProfile, t))
    )
      return <small key={t}>{label} · equipment conflict</small>;
    return follow ? (
      <button
        key={t}
        onClick={() => {
          close();
          follow(t);
        }}
      >
        <Box size={16} />
        {label}
      </button>
    ) : (
      <a key={t} href={targetURL(t)} target="_blank" rel="noreferrer">
        <Box size={16} />
        {label} ↗
      </a>
    );
  }
  const holderTabs = (
    <div className={s.stack}>
      <div
        className={s.bar + " " + s.numbers}
        role="group"
        aria-label="Cylinder position"
      >
        {cylinders.map((i) => (
          <button
            key={i}
            aria-pressed={n === i}
            aria-label={"Cylinder " + i}
            onClick={() => cylinder(i)}
          >
            {i}
          </button>
        ))}
      </div>
      <small>
        Cylinder {n} · {holderSite(n)} · pipes.line{n}
      </small>
    </div>
  );
  const jumpButtons = (
    <div className={s.bar}>
      <button onClick={() => go({ id: filterView, code: "23303", box: 0 })}>
        2302 · Filter
      </button>
      <button onClick={() => go({ id: tubesView, code: "77277A", box: 0 })}>
        7751 · Return
      </button>
      <button onClick={() => go({ id: pumpView, code: "22104", box: 0 })}>
        2203 · Pump
      </button>
      <button onClick={() => go({ id: controlView, code: "22542", box: 0 })}>
        Boost
      </button>
      <button onClick={() => jump("3512-0002")}>3512 · Valve body</button>
      <button onClick={() => jump("3608-0001")}>3608 · Transfer</button>
      <button onClick={() => go({ id: relayPlate, code: "85916P", box: 0 })}>
        8401 · Relays
      </button>
      <button onClick={() => go({ id: clusterPlate, code: "83110", box: 0 })}>
        8301 · Instruments
      </button>
      <button onClick={() => go(initial)}>2201 · Injectors</button>
      <button
        onClick={() => {
          hand("Right");
          jump(mountSheet);
        }}
      >
        5251 · Mounts
      </button>
      {back && (
        <button onClick={() => go(back)}>
          <Undo2 size={15} />
          {back.id}
        </button>
      )}
    </div>
  );
  return (
    <>
      <div className={s.nav}>
        {(
          [
            "Build",
            "Drawing",
            "Holder job",
            "Service plan",
            "Fuel review",
            "Inspection",
          ] as const
        ).map((p) => (
          <button key={p} aria-pressed={panel === p} onClick={() => page(p)}>
            {p}
          </button>
        ))}
      </div>
      <div className={s.view} ref={view}>
        {panel === "Build" && (
          <div className={s.stack}>
            <section className={s.card}>
              <h3>
                Toyota {v.catalog_family} · {v.market}
              </h3>
              <small>
                {pack.edition} · {pack.asOf} · independent frame lookup
              </small>
              <p>
                Proposed factory comparison. Original values stay in the Garage.
                Each reference applies to the build only.
              </p>
              {build.mismatch && (
                <p className={s.warn}>
                  Record differs. Verify the owner source and installed
                  equipment before applying any candidate.
                </p>
              )}
              <div className={s.grid}>
                {build.rows.map((r) => (
                  <div key={r.label} className={s.line}>
                    <strong>
                      {r.label} · {r.expected}
                    </strong>
                    <small>
                      Garage · {r.raw ?? "Unrecorded"}{" "}
                      {r.conflict ? " · Different" : ""}
                    </small>
                  </div>
                ))}
              </div>
              <p>
                Grade listing · {v.grade_as_listed}. Exact grade, trim,
                transmission code, axle code and locks remain open. A catalog
                illustration cannot establish equipment.
              </p>
              {jumpButtons}
            </section>
            <section className={s.card}>
              <h3>Drawing coverage</h3>
              {[false, true].map((a) => {
                const group = sheets.filter((x) => x.archived === a),
                  total = counts(group);
                return (
                  <p key={String(a)}>
                    {a ? "Archive" : "Working set"} · {total.views} drawings ·{" "}
                    {total.unique_artwork} images · {total.codes} labels ·{" "}
                    {total.boxes} boxes · {total.candidate_rows} alternatives ·{" "}
                    {group.filter((x) => x.prior).length} in comparison
                  </p>
                );
              })}
              <h4>
                {currentLinks
                  ? "Signed-in library comparison"
                  : "Offline snapshot comparison"}
              </h4>
              <small>
                Working set and archive combined. Suggestions have not been
                saved.
              </small>
              <div className={s.grid}>
                {Object.entries(summary.results).map(([key, count]) => (
                  <small key={key}>
                    {key} · {count}
                  </small>
                ))}
              </div>
              {summary.unresolved.length > 0 && (
                <p className={s.warn}>
                  Outside the catalog · {summary.unresolved.join(", ")}
                </p>
              )}
              {garage.cloud && (
                <button
                  disabled={reading === "loading"}
                  onClick={compareLibrary}
                >
                  {reading === "loading"
                    ? "Reading library…"
                    : "Compare signed-in atlas"}
                </button>
              )}
              {reading === "unavailable" && (
                <p role="alert">
                  Current atlas unavailable or incompatible. Showing the offline
                  snapshot.
                </p>
              )}
              {currentLinks && (
                <button onClick={() => setCurrentLinks(undefined)}>
                  Return to offline snapshot
                </button>
              )}
              <details>
                <summary>
                  Conflicting Garage reports ·{" "}
                  {truck.entries.filter((e) => e.kind === "conflict").length}
                </summary>
                {truck.entries
                  .filter((e) => e.kind === "conflict")
                  .map((e) => (
                    <div key={e.id} className={s.line}>
                      <strong>{e.title}</strong>
                      <small>
                        {e.date} · {e.source}
                      </small>
                      <p>{e.note}</p>
                      <div className={s.bar}>{e.targets.map(link)}</div>
                    </div>
                  ))}
              </details>
              <details>
                <summary>Original export notes · historical</summary>
                {pack.usage.map((x) => (
                  <p key={x}>{x}</p>
                ))}
              </details>
              <button onClick={unload}>Close and clear private atlas</button>
            </section>
          </div>
        )}
        {panel === "Inspection" && (
          <div className={s.grid}>
            <section className={s.card}>
              <h3>Inspection backlog</h3>
              <small>
                Progress only. A completed field never verifies equipment.
              </small>
              {pack.queue.map((q) => (
                <button
                  key={q.id}
                  aria-pressed={sheet === q.id}
                  onClick={() => setSheet(q.id)}
                >
                  {q.id} · {q.name} ·{" "}
                  {atSite(truck, q.id, "inspection").progress}
                </button>
              ))}
            </section>
            <div className={s.stack}>
              <section className={s.card}>
                <h3>
                  {task.id} · {task.name}
                </h3>
                <p>{task.ask}</p>
                <p>{task.guidance}</p>
                <small>
                  Review fields · {task.fields_to_review.join(", ")}
                </small>
                <div className={s.bar}>
                  {task.related_catalog_groups.map((g) => {
                    const line = sheets.find(
                      (x) => !x.archived && x.group === g,
                    );
                    return (
                      line && (
                        <button key={g} onClick={() => jump(line.id)}>
                          {g}
                        </button>
                      )
                    );
                  })}
                </div>
                <small>
                  Existing leads ·{" "}
                  {(currentLinks?.leads ?? pack.inspectionLeads)
                    .filter((x) =>
                      x.groups.some((g) =>
                        task.related_catalog_groups.includes(g),
                      ),
                    )
                    .map((x) => x.id)
                    .join(", ") || "Review owner records"}
                </small>
              </section>
              <LocationEvidence key={sheet} garage={garage} site={sheet} />
            </div>
          </div>
        )}
        {panel === "Drawing" && (
          <div className={s.columns}>
            <section className={s.card + " " + s.figure}>
              {jumpButtons}
              <div className={s.bar}>
                <label>
                  Search drawings
                  <input
                    type="search"
                    placeholder="Group, code or part"
                    value={term}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
                <button
                  aria-pressed={archive}
                  onClick={() => include(!archive)}
                >
                  Include archive
                </button>
              </div>
              <select
                aria-label="Catalog drawing"
                value={list.includes(d) ? d.id : ""}
                onChange={(e) => {
                  if (e.target.value) jump(e.target.value);
                }}
              >
                <option disabled value="">
                  {list.length} results · choose drawing
                </option>
                {list.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.archived ? "Archive" : "p. " + x.catalog_page} · {x.id} ·{" "}
                    {x.subject}
                  </option>
                ))}
              </select>
              <Art key={d.id} pack={pack} d={d} current={current} pick={pick} />
            </section>
            <div className={s.stack} key={d.id}>
              <section className={s.card}>
                <h3>{d.subject}</h3>
                <small>
                  {d.id} ·{" "}
                  {d.archived
                    ? "Archive · " + d.status
                    : "Catalog p. " + d.catalog_page}{" "}
                  ·{" "}
                  <a
                    href={
                      pack.original.split("#")[0] + "#page=" + d.source_page
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    Original p. {d.source_page} ↗
                  </a>
                </small>
                <small>
                  {d.applicability} {d.option} · {d.rows.length} labels ·{" "}
                  {d.rows.reduce((a, b) => a + b.boxes.length, 0)} positions on
                  paper
                </small>
                {d.archived && (
                  <p className={s.warn}>
                    Outside this build selection. Keep for comparison only.
                  </p>
                )}
                {d.prior && (
                  <small>
                    {currentLinks ? "Signed-in atlas" : "Atlas snapshot"} ·{" "}
                    {d.prior.period} · {Object.keys(d.prior.links).length} prior
                    links
                  </small>
                )}
                {pack.checks[d.id] && <small>{pack.checks[d.id]}</small>}
                {d.rows.length > 0 ? (
                  <label>
                    Callout and box
                    <select
                      value={current.code + "." + current.box}
                      onChange={(e) => {
                        const [code, box] = e.target.value.split(".");
                        pick({ ...current, code, box: Number(box) });
                      }}
                    >
                      {d.rows.flatMap((r) =>
                        Array.from(
                          { length: Math.max(1, r.boxes.length) },
                          (_, i) => (
                            <option
                              key={r.code + "." + i}
                              value={r.code + "." + i}
                            >
                              {r.code} ·{" "}
                              {r.boxes.length ? "box " + (i + 1) : "no box"} ·{" "}
                              {reviewedSite(d, r.code, i)?.title ??
                                injectorSite(d.id, r.labelKey, i, n)?.title ??
                                r.kind}
                            </option>
                          ),
                        ),
                      )}
                    </select>
                  </label>
                ) : (
                  <p>No callouts in this source. Drawing retained.</p>
                )}
                {driveView(d.id) && (
                  <>
                    <div className={s.bar}>
                      {drivePlates
                        .filter((k) =>
                          k.startsWith(d.group === "3512" ? "35" : "36"),
                        )
                        .map((k) => (
                          <button
                            key={k}
                            aria-pressed={k === d.id}
                            onClick={() => jump(k)}
                          >
                            {driveView(k)?.[0]}
                          </button>
                        ))}
                      <button onClick={() => inspect("A5")}>Inspect A5</button>
                    </div>
                    {d.group === "3512" ? (
                      <details>
                        <summary>Case, pickup and pan joints · locked</summary>
                        <p>
                          Early hydraulic reference only. Later electronic
                          controls need separate documentation. Internal set
                          hardware and case bolts have different counts.
                        </p>
                        {pack.valveJoints?.map(
                          ([joint, count, source, note], i) => (
                            <div className={s.line} key={joint}>
                              <strong>
                                {joint} · {count}
                              </strong>
                              <small>RM184E · {source}</small>
                              <p>{note}</p>
                              <div className={s.bar}>
                                {[
                                  ["gaskets", "case"],
                                  ["bodyBolts", "valve"],
                                  ["strainer", "pickupSeal", "pickupBolts"],
                                  ["pan", "panSeal", "panBolts"],
                                  ["drain", "pan"],
                                ][i].map((k) => link("automatic." + k))}
                              </div>
                            </div>
                          ),
                        ) ?? (
                          <small>
                            Open the extended private edition for the reviewed
                            joint quantities.
                          </small>
                        )}
                      </details>
                    ) : (
                      <details>
                        <summary>Transfer mechanism index · comparison</summary>
                        <p>
                          Full-time and part-time layouts differ. HF2AV appears
                          at assembly level. Its later housing and gear drawings
                          remain archived.
                        </p>
                        {Object.entries(transferContexts)
                          .filter(
                            ([, [group, source]]) =>
                              group === d.group &&
                              !(
                                (source.includes("HF2A") &&
                                  d.option === "HF1A") ||
                                (source.includes("HF1A") && d.option === "HF2A")
                              ),
                          )
                          .map(([k, [, source]]) => (
                            <div key={k} className={s.line}>
                              {link("transfer." + k)}
                              <small>{source}</small>
                            </div>
                          ))}
                        <p>
                          Control evidence open ·{" "}
                          {controlHolds
                            .map((k) => destination(k).name)
                            .join(", ")}
                          . Verify the actuator and applicable wiring
                          separately.
                        </p>
                      </details>
                    )}
                  </>
                )}
                {nozzle && holderTabs}
                {mount && (
                  <>
                    <div className={s.bar}>
                      {(["Right", "Left"] as const).map((k) => (
                        <button
                          key={k}
                          aria-pressed={k === side}
                          onClick={() => hand(k)}
                        >
                          {k} · No. 2 lower
                        </button>
                      ))}
                    </div>
                    <button aria-pressed={lift} onClick={() => raised(!lift)}>
                      Compare modified stack
                    </button>
                  </>
                )}
              </section>
              {c && (
                <section className={s.card} key={c.code + current.box}>
                  <h3>
                    {c.code} ·{" "}
                    {fuelSite?.title ??
                      holder?.title ??
                      (mount ? "Lower cushion" : c.kind)}
                  </h3>
                  <small>
                    Automatic mapping · {c.status}
                    {holder ? " · " + holder.classification : ""}
                    {c.prior ? " · prior " + c.prior : ""}
                    {c.contextFamily ? " · family " + c.contextFamily : ""}
                  </small>
                  {!c.rectangles[current.box] && (
                    <p className={s.warn}>
                      Overlay withheld. Original geometry needs review.
                    </p>
                  )}
                  {electrical && (
                    <>
                      <small>
                        {electrical.excluded
                          ? "Variant excluded"
                          : "Drawing context only"}{" "}
                        · Verify the face, lid, fitted options and matching
                        electrical manual. No pinout or fuse rating inferred.
                      </small>
                      <div className={s.bar}>
                        <button onClick={() => inspect(electrical.prompt)}>
                          Inspect {electrical.prompt}
                        </button>
                        {d.id === clusterPlate && (
                          <button onClick={() => jump(socketPlate)}>
                            Lamp layout
                          </button>
                        )}
                        {d.id === socketPlate && (
                          <button onClick={() => jump(clusterPlate)}>
                            Instrument faces
                          </button>
                        )}
                      </div>
                    </>
                  )}
                  {drive && (
                    <>
                      <strong>
                        {drive.title} · {drive.variant}
                      </strong>
                      <small>
                        {drive.status} ·{" "}
                        {drive.source.startsWith("AT-") ||
                        drive.source.startsWith("TF-")
                          ? "RM184E · "
                          : ""}
                        {drive.source}
                      </small>
                      {drive.hardware && (
                        <p>
                          Mark {drive.hardware.mark} · {drive.hardware.kind} ×{" "}
                          {drive.hardware.quantity} · drawing total. Length
                          unlisted.
                        </p>
                      )}
                      {d.id === "3512-0008" && pack.valveTable && (
                        <details>
                          <summary>Set hardware index</summary>
                          <div className={s.bar}>
                            {Object.entries(pack.valveTable).map(
                              ([code, h]) => (
                                <button
                                  key={code}
                                  aria-pressed={code === c.code}
                                  onClick={() => go({ id: d.id, code, box: 0 })}
                                >
                                  {h.mark} · {h.kind} × {h.quantity}
                                </button>
                              ),
                            )}
                          </div>
                        </details>
                      )}
                      <small>
                        {drive.inPeriod.length} rows mention HDJ81 within or at
                        the period boundary. Grade, equipment and frame breaks
                        remain open.
                      </small>
                      <p className={s.warn}>
                        {drive.blocker}. Order and service locked.
                      </p>
                    </>
                  )}
                  {fuelSite && (
                    <SiteReview
                      sheets={sheets}
                      current={current}
                      d={d}
                      profile={comparisonProfile}
                      modified={modified}
                      temporary={modified || Object.keys(trial).length > 0}
                      truck={truck}
                      conflict={build.mismatch || build.filter}
                      month={v.production_month}
                      go={go}
                      open={() => {
                        chooseJob(
                          d.id.startsWith("22")
                            ? "Pump internals"
                            : d.id === filterView
                              ? "Filter service"
                              : current.code === "77277A" ||
                                  current.code === "77255F"
                                ? "Return"
                                : "Feed",
                        );
                        page("Fuel review");
                      }}
                    />
                  )}
                  {holder && (
                    <>
                      <p>{holder.reason}</p>
                      {holder.stack && <p>{holder.stack}</p>}
                      <small>{holder.source}</small>
                    </>
                  )}
                  {nozzle && c.code === "23600" && (
                    <>
                      <strong>
                        Factory candidate ·{" "}
                        {holderState.candidate ?? "Withheld"}
                      </strong>
                      <p>
                        Current · {installed.status} {installed.last?.original}
                      </p>
                      <p className={s.warn}>
                        A3 · {holderState.blocker}. Order and service locked.
                        Loose photos cannot establish position.
                      </p>
                    </>
                  )}
                  {nozzle && (build.filter || !build.eligible) && (
                    <p className={s.warn}>
                      Configuration conflict. Catalog rows remain historical
                      references.
                    </p>
                  )}
                  {lead && (
                    <small>
                      Original example · {lead.part_number} ·{" "}
                      {lead.catalog_quantity} per engine ·{" "}
                      {lead.quantity_source}
                    </small>
                  )}
                  {body && (
                    <>
                      <strong>
                        Factory candidate · {body.candidate ?? "Withheld"}
                      </strong>
                      <p className={s.warn}>
                        A7 · {body.reason}. Confirm marks, spacers, repairs and
                        side.
                      </p>
                    {body.discrepancy && (
                      <p className={s.warn}>
                        Verified installation differs from every applicable {side.toLowerCase()} mount row.
                        Check substitution and stack history. Factory evidence is unchanged.
                      </p>
                    )}
                      {body.rows.map((r) => (
                        <p key={r.period + r.application}>
                          {r.part_number} · {r.period} · {r.application}
                        </p>
                      ))}
                    </>
                  )}
                  {c.kind === "Group reference" &&
                    !fuelSite?.jump &&
                    sheets
                      .filter((x) => x.group === c.code && !x.archived)
                      .map((x) => (
                        <button key={x.id} onClick={() => jump(x.id)}>
                          Group {x.group} · p. {x.catalog_page}
                        </button>
                      ))}
                  <div className={s.bar}>
                    {(
                      electrical?.targets ??
                      drive?.targets ??
                      fuelSite?.targets ??
                      holder?.targets ??
                      (mount
                        ? ["mounts.two" + side]
                        : c.target
                          ? [c.target]
                          : (c.choices ?? []))
                    ).map(link)}
                  </div>
                  {nozzle &&
                    ["23760", "23770", "23770B", "23770C"].includes(c.code) && (
                      <div className={s.bar}>
                        <button
                          onClick={() =>
                            go({ id: tubesView, code: "77277A", box: 0 })
                          }
                        >
                          Follow to 77277A
                        </button>
                        <button
                          onClick={() => {
                            chooseJob("Return");
                            page("Fuel review");
                          }}
                        >
                          Return plumbing
                        </button>
                      </div>
                    )}
                  {nozzle && (
                    <div className={s.bar}>
                      {link("pipes.line" + n)}
                      <button onClick={() => page("Holder job")}>
                        <Layers size={16} />
                        Review holder job
                      </button>
                    </div>
                  )}
                  <details>
                    <summary>Raw alternatives · {c.candidates.length}</summary>
                    <p>
                      Periods include printed boundary months. Verify
                      application, equipment and frame breaks separately.
                    </p>
                    {c.candidates.map((r, i) => (
                      <p key={i}>
                        {r.part_number} · {period(r, v.production_month)}
                        <small>
                          {r.period} · {r.application}
                        </small>
                      </p>
                    ))}
                    {!c.candidates.length && (
                      <p>No row supplied. This cannot demonstrate absence.</p>
                    )}
                  </details>
                  {d.owner_reference_ids.length > 0 && (
                    <small>
                      Photo leads · {d.owner_reference_ids.join(", ")}
                    </small>
                  )}
                </section>
              )}
              {site && (
                <div className={s.stack}>
                  <strong>
                    {nozzle
                      ? "A3 · Complete holder at cylinder " + n
                      : "A7 · " + side + " No. 2 lower mount"}
                  </strong>
                  <button onClick={() => inspect(nozzle ? "A3" : "A7")}>
                    Open inspection · {nozzle ? "A3" : "A7"}
                  </button>
                  {nozzle && c?.code !== "23600" ? (
                    <small>
                      Position evidence applies to the complete holder only.
                      Internal parts need independent evidence.
                    </small>
                  ) : (
                    <LocationEvidence key={site} site={site} garage={garage} />
                  )}
                </div>
              )}
            </div>
          </div>
        )}
        {plan && (
          <div hidden={panel !== "Service plan"}>
          <ServiceReview opened={visible && panel === "Service plan"} edition={pack} profile={comparisonProfile} truck={truck} cloud={garage.cloud} book={book}
            selection={plan} set={setPlan} sheets={sheets} go={go} openSheet={jump} link={link} inspection={inspect}
            modified={modified} candidate={build.holder} />
          </div>
        )}
        {panel === "Fuel review" && (
          <FuelWork
            job={job}
            choose={chooseJob}
            profile={comparisonProfile}
            trial={trial}
            compare={compare}
            modified={modified}
            toggle={toggle}
            go={go}
            link={link}
            truck={truck}
            sheets={sheets}
            close={() => page("Drawing")}
          />
        )}
        {panel === "Holder job" && (
          <div className={s.stack}>
            {holderTabs}
            <div className={s.bar}>
              <button aria-pressed={!all} onClick={() => scope(false)}>
                Cylinder {n}
              </button>
              <button aria-pressed={all} onClick={() => scope(true)}>
                All six
              </button>
              <button onClick={() => page("Drawing")}>
                <Undo2 size={16} />
                Return to drawing
              </button>
            </div>
            <Job
              pack={pack}
              sheet={sheets.find((x) => x.id === nozzleSheet)!}
              n={n}
              all={all}
              garage={garage}
              candidate={build.holder}
              book={book}
              go={go}
              link={link}
            />
          </div>
        )}
      </div>
    </>
  );
}

function Art({
  pack,
  d,
  current,
  pick,
}: {
  pack: Edition;
  d: Sheet;
  current: Pick;
  pick: (c: Pick) => void;
}) {
  const [zoom, set] = useState(1);
  const focus = useRef<SVGRectElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const at = d.rows.findIndex((r) => r.code === current.code);
  const calls = useMemo(
    () =>
      d.rows.map((r) => ({
        ...r,
        boxes: r.rectangles.map((b) =>
          b
            ? ([b[0], b[1], b[0] + b[2], b[1] + b[3]] as [
                number,
                number,
                number,
                number,
              ])
            : ([0, 0, 0, 0] as [number, number, number, number]),
        ),
      })),
    [d],
  );
  function center() {
    const a = area.current,
      box = focus.current;
    if (!a || !box) return;
    const t = box.getBoundingClientRect(),
      r = a.getBoundingClientRect();
    a.scrollBy({
      left: t.left + t.width / 2 - r.left - r.width / 2,
      top: t.top + t.height / 2 - r.top - r.height / 2,
    });
  }
  return (
    <>
      <div className={s.bar}>
        <button
          aria-label="Zoom out drawing"
          disabled={zoom <= 1}
          onClick={() => set(zoom - 1)}
        >
          <ZoomOut size={17} />
        </button>
        <button onClick={center}>Find {current.code || "drawing"}</button>
        <button
          aria-label="Zoom in drawing"
          disabled={zoom >= 5}
          onClick={() => set(zoom + 1)}
        >
          <ZoomIn size={17} />
        </button>
      </div>
      <div ref={area} className={s.art}>
        <div className={css.canvas} style={{ width: zoom * 100 + "%" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            width={d.width}
            height={d.height}
            alt={d.subject + " · " + d.id}
            src={
              "data:image/png;base64," + pack.images[d.source_drawing_sha256]
            }
          />
          <CalloutOverlay
            calls={calls}
            width={d.width}
            height={d.height}
            at={at}
            box={current.box}
            individual
            describe={(i, box) =>
              reviewedSite(d, d.rows[i].code, box)?.title ??
              injectorSite(d.id, d.rows[i].labelKey, box, 1)?.title
            }
            selected={focus}
            pick={(i, box) => pick({ id: d.id, code: d.rows[i].code, box })}
          />
        </div>
      </div>
    </>
  );
}

function Job({
  pack,
  sheet,
  n,
  all,
  garage,
  candidate,
  book,
  go,
  link,
}: {
  pack: Edition;
  sheet: Sheet;
  n: number;
  all: boolean;
  garage: Garage;
  candidate?: string;
  book?: FuelBook;
  go: (p: Pick) => void;
  link: (t: string) => React.ReactNode;
}) {
  const job = holderJob(sheet, garage.record!, n, all, candidate, book);
  return (
    <>
      <div className={s.card}>
        <h3>Complete holder · preparation only</h3>
        <p className={s.warn}>
          Service locked · confirm applicable JP procedure, installed equipment
          and set contents. No order or repair recorded.
        </p>
        <p>
          Factory candidate · {job.assemblies.every((a) => a.candidate)
            ? candidate : "Withheld · review each position"} · {job.sites.length}{" "}
          selected
        </p>
        {job.assemblies.map(
          ({ site, installed, blocker, catalog, proposed, candidate: part }) => (
            <div className={s.line} key={site}>
              <strong>
                {site} · {installed.status} {installed.last?.original}
              </strong>
              <small>
                Catalog · {catalog} · {part ?? "Withheld"} · Order blocked · Service locked
              </small>
              <p>{blocker}</p>
              {proposed.map((p) => (
                <small key={p.id}>
                  {p.decision} · {p.original} · {p.date}
                </small>
              ))}
            </div>
          ),
        )}
        <small>
          Quantities describe parts exposed by the procedure. Packaging,
          supersession and renewal are independent. Zero lines cleared for
          order.
        </small>
      </div>
      <div className={s.grid}>
        {job.lines.map((l) => {
          const example = l.row && catalogueLine(pack, l.row);
          return (
            <div className={s.card} key={l.title}>
              <h4>
                {l.title} × {l.qty}
              </h4>
              <small>{l.basis}</small>
              <p>{l.blocker}</p>
              {l.bindings.map((key) => (
                <small key={key}>RM172E · {key} · locked</small>
              ))}
              {example && (
                <small>
                  {example.part_number} · {example.catalog_quantity} per engine
                  · {example.quantity_source}
                </small>
              )}
              {l.code ? (
                <button
                  onClick={() => go({ id: nozzleSheet, code: l.code, box: 0 })}
                >
                  {l.code} · Drawing
                </button>
              ) : (
                link("pipes.unions")
              )}
            </div>
          );
        })}
      </div>
      <section className={s.card}>
        <details>
          <summary>
            Excluded from separate ordering · {job.excluded.length}
          </summary>
          {job.excluded.map((c) => {
            const note = injectorSite(sheet.id, c.labelKey, 0, n);
            return (
              <p key={c.code}>
                {c.code} · {note?.title} ·{" "}
                {note?.classification === "internal"
                  ? "Internal service only. "
                  : ""}
                {note?.reason}
              </p>
            );
          })}
        </details>
        <h3>Joint evidence · RM172E</h3>
        {job.evidence.map((j) => (
          <details key={j.key} className={s.line}>
            <summary>
              {j.title} ·{" "}
              {j.inScope ? j.sites.length + " positions" : "internal only"} ·
              locked
            </summary>
            <small>
              {j.locator} · {j.key}
            </small>
            <p>{j.condition}</p>
            <small>
              {j.located
                ? "Private reference located. Verify JP applicability and fitted hardware."
                : "Matching private reference unavailable."}{" "}
              Original units · kg-cm, ft-lb, N·m. No service clearance.
            </small>
            <div className={s.bar}>
              {[...new Set(j.sites.flatMap((x) => x.stack))].map(link)}
            </div>
            {j.sites.map((x) => (
              <small key={x.site}>
                Cylinder {x.c} · {x.stack.join(" → ")}
              </small>
            ))}
            <div className={s.bar}>
              {sheet.rows
                .filter((r) => j.labels.some((k) => k === r.labelKey))
                .flatMap((r) =>
                  r.boxes.map((_, box) => (
                    <button
                      key={r.code + "." + box}
                      onClick={() => go({ id: sheet.id, code: r.code, box })}
                    >
                      {injectorSite(sheet.id, r.labelKey, box, n)?.title}
                    </button>
                  )),
                )}
            </div>
          </details>
        ))}
        <details>
          <summary>Service sequence and checks</summary>
          {serviceChecks.map(([k, p, text]) => (
            <p key={k}>
              {text}
              <small>
                {p} · {k}
              </small>
            </p>
          ))}
        </details>
        <p>
          Review only. No matching shop list or pressure report verified. Use a
          diesel specialist for bench work.
        </p>
      </section>
    </>
  );
}

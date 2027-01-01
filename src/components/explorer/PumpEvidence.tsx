"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import {
  BookOpen,
  Factory,
  ScanLine,
  ClipboardList,
  ArrowRight,
  Gauge,
  X,
} from "lucide-react";
import type { Garage } from "../records/useGarage";
import {
  comparison,
  byDate,
  eventSchema,
  today,
  type RecordEntry,
} from "../records/record";
import { units } from "../records/benchReading";
import type { Profile } from "./fuelBook";
import { destination } from "./graph";
import {
  allowsRow,
  benchPoint,
  evidence,
  measure,
  pointLabel,
  pumpTest,
  readPumpBook,
  seriesKey,
  sourceName,
  testKeys,
  type BenchPoint,
  type LayerKey,
  type PumpBook,
  type TestKey,
} from "./pumpBench";
import s from "./pumpEvidence.module.css";
import { IsolatedStand } from "./VirtualStand";

export const evidenceIcons = {
  factory: Factory,
  installed: ScanLine,
  calibration: BookOpen,
  measured: ClipboardList,
};
type Library = {
  garage?: Garage;
  profile: Profile;
  book?: PumpBook;
  error?: string;
  load?: (file?: File) => void;
};
const LibraryContext = createContext<Library>({ profile: {} });
export function PumpLibrary({
  garage,
  profile,
  children,
}: {
  garage: Garage;
  profile: Profile;
  children: ReactNode;
}) {
  const [pack, setPack] = useState<{
    cloud: boolean;
    book?: PumpBook;
    error?: string;
  }>();
  const cloud = garage.cloud;
  const eligible = !profile.engine || profile.engine === "0";
  const [retry, reload] = useState(0);
  useEffect(() => {
    if (!cloud || !eligible) return;
    const controller = new AbortController();
    fetch("/api/garage/pump-reference", {
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw Error("Missing edition");
        return res.arrayBuffer();
      })
      .then((b) => readPumpBook(b))
      .then((book) => {
        if (!controller.signal.aborted) setPack({ cloud, book });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setPack({
            cloud,
            error:
              "Private reference unavailable. Retry or open your reviewed file.",
          });
      });
    return () => controller.abort();
  }, [cloud, eligible, retry]);
  async function load(file?: File) {
    if (!file) {
      reload((n) => n + 1);
      return;
    }
    try {
      if (file.size > 150000) throw Error("File size");
      setPack({
        cloud,
        book: await readPumpBook(await file.arrayBuffer(), true),
      });
    } catch {
      setPack({
        cloud,
        error:
          "Choose the original 1HD-T-pump-data.json. This file could not be verified.",
      });
    }
  }
  return (
    <LibraryContext.Provider
      value={{
        garage,
        profile,
        ...(eligible && pack?.cloud === cloud ? pack : {}),
        load,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}
function Access() {
  const { garage, error, load } = useContext(LibraryContext);
  if (!garage || !load)
    return <p>Open the vehicle map to study private references.</p>;
  return (
    <div className={s.access}>
      <p role="status">
        {error ??
          (garage.cloud
            ? "Loading private references…"
            : "Sign in for the Garage library or select a verified 1HD-T pump reference from this device.")}
      </p>
      {garage.cloud && error && <button onClick={() => load()}>Retry</button>}
      {(!garage.cloud || error) && (
        <details>
          <summary>Use a local reference file</summary>
          <label>
          Open private reference
          <input
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              if (file) load(file);
              e.currentTarget.value = "";
            }}
          />
          </label>
        </details>
      )}
    </div>
  );
}
type Apply = (b: BenchPoint) => void;
function referenceNote(status: string, rpm: number | null) {
  if (status === "unverified_copy")
    return "Third-party test copy. Suffix and revision unconfirmed.";
  if (status === "application_required")
    return "Installed timing only. Confirm the applicable manual edition before use.";
  if (status === "plan_required")
    return "Internal setting only. Confirm the exact pump test plan.";
  if (status === "step_specific_do_not_merge_with_FU82")
    return "Adjustment stage only. Keep separate from the outlet delivery check.";
  if (status === "labelled_graph_point")
    return "Single graph point below the simulated speed range.";
  if (rpm && (rpm < 450 || rpm > 1800))
    return "Outside the running engine’s speed range.";
  return "Reference only. No motion mapping for this check.";
}
function Picker({
  origin,
  apply,
  explore,
  active,
}: {
  origin: string;
  apply?: Apply;
  explore?: (k: string) => void;
  active?: BenchPoint;
}) {
  const { book, profile } = useContext(LibraryContext);
  const [test, choose] = useState<TestKey>(
    active?.row.test ?? pumpTest(origin),
  );
  const [series, select] = useState(active ? seriesKey(active.row) : "");
  const [index, pick] = useState<number | undefined>(undefined);
  if (!book) return <Access />;
  const allowed = book.observations.filter((r) => allowsRow(r, profile));
  const options = allowed.filter((r) => r.test === test);
  const groups = [...new Map(options.map((r) => [seriesKey(r), r])).entries()];
  const list = options.filter((r) => seriesKey(r) === series);
  const r =
    index === undefined
      ? (list.find((row) => row === active?.row) ??
        list.find((row) => benchPoint(book, row, profile)) ??
        list[0])
      : list[index];
  const b = r && benchPoint(book, r, profile);
  const item = evidence.tests[test];
  const context = r && book.stand_context[r.source];
  const held = book.held_out.filter((x) => x.source === r?.source);
  return (
    <div className={s.picker}>
      <label>
        Measurement
        <select
          value={test}
          onChange={(e) => {
            choose(e.target.value as TestKey);
            select("");
            pick(undefined);
          }}
        >
          {testKeys.map((k) => (
            <option
              key={k}
              value={k}
              disabled={!allowed.some((r) => r.test === k)}
            >
              {evidence.tests[k].label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Source &amp; variant
        <select
          value={series}
          onChange={(e) => {
            select(e.target.value);
            pick(undefined);
          }}
        >
          <option value="">Choose a reference</option>
          {groups.map(([k, row]) => (
            <option key={k} value={k}>
              {sourceName(row)} · {row.variant}
            </option>
          ))}
        </select>
      </label>
      {r && (
        <>
          <label>
            Test point
            <select
              value={list.indexOf(r)}
              onChange={(e) => pick(+e.target.value)}
            >
              {list.map((x, i) => (
                <option key={i} value={i}>
                  {pointLabel(x)}
                </option>
              ))}
            </select>
          </label>
          <div className={s.result} aria-live="polite">
            <small>
              {sourceName(r)} · {r.location}
            </small>
            <strong>{measure(r)}</strong>
            {r.variant.startsWith("Others") && (
              <span>
                {r.source === "RM172E"
                  ? "This table separates Europe from Others."
                  : "This table separates the Philippine variant from Others."}{" "}
                Keep each manual’s group separate.
              </span>
            )}
            {r.boost_kPa != null && (
              <span>
                Bench pressure as printed. No conversion to manifold boost.
              </span>
            )}
            {r.condition && <span>{r.condition}</span>}
            {r.max_variation_cc != null && (
              <span>Max variation {r.max_variation_cc} cc</span>
            )}
            {r.max_spread_cc != null && (
              <span>Max spread {r.max_spread_cc} cc</span>
            )}
            {r.hysteresis_max_mm != null && (
              <span>Hysteresis ≤ {r.hysteresis_max_mm} mm</span>
            )}
            {r.hysteresis_strictly_below_mm != null && (
              <span>Hysteresis &lt; {r.hysteresis_strictly_below_mm} mm</span>
            )}
            {r.lever && <span>Lever · {r.lever}</span>}
          </div>
          {b && apply ? (
            <>
              <button className={s.action} onClick={() => apply(b)}>
                <Gauge size={16} />
                Run at {b.rpm} engine rpm
              </button>
              <p>
                Uses the range midpoint for relative{" "}
                {b.channel === "timer"
                  ? "piston travel"
                  : b.channel === "pressure"
                    ? "case pressure"
                    : "delivery"}
                . One test point, with no interpolation.
              </p>
            </>
          ) : (
            <p className={s.warn}>{referenceNote(r.status, r.pump_rpm)}</p>
          )}
          <IsolatedStand
            key={series + "-" + list.indexOf(r)}
            book={book}
            row={r}
            profile={profile}
          />
          {context && r.pump_rpm != null && (
            <details>
              <summary>Test conditions</summary>
              <p>
                {context.reference} · Pipe ID × OD × length{" "}
                {context.pipe_mm_ID_OD_length.join(" × ")} mm
              </p>
              <p>
                Opening pressure{" "}
                {context.opening_kPa
                  ? context.opening_kPa.join("–") + " kPa"
                  : context.opening_kgf_cm2?.join("–") + " kgf/cm²"}
              </p>
              <p>
                {context.nozzle} test nozzle · Standard fuel{" "}
                {context.standard_fuel_C.join("–")} °C · Feed{" "}
                {context.feed_kPa != null
                  ? context.feed_kPa + " kPa"
                  : context.feed_kgf_cm2 + " kgf/cm²"}
                . Use the specified temperature for cold checks.
              </p>
            </details>
          )}
          {held.length > 0 && (
            <details>
              <summary>Withheld in this source · {held.length}</summary>
              {held.map((x) => (
                <p key={x.location}>
                  {x.location} · {x.reason}
                </p>
              ))}
            </details>
          )}
        </>
      )}
      {explore && (
        <div className={s.links}>
          <button onClick={() => explore(item.part)}>
            {destination(item.part).name}
            <ArrowRight />
          </button>
          {"check" in item && (
            <button onClick={() => explore("check:" + item.check)}>
              Related test <ArrowRight />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function BenchControl({
  origin,
  active,
  apply,
  clear,
  open,
}: {
  origin: string;
  active?: BenchPoint;
  apply: Apply;
  clear: () => void;
  open: () => void;
}) {
  const [editing, edit] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const showPoint = () =>
    requestAnimationFrame(() => {
      button.current?.focus({ preventScroll: true });
      button.current?.scrollIntoView({ block: "start" });
    });
  const { profile } = useContext(LibraryContext);
  if (profile.engine && profile.engine !== "0") return null;
  return (
    <div className={s.wrap}>
      <button
        className={s.trigger}
        ref={button}
        aria-expanded={editing}
        onClick={() => edit(!editing)}
      >
        <BookOpen size={16} />
        {active ? "Change test point" : "Advanced simulation · Pump reference"}
        <span aria-hidden="true">{editing ? "−" : "+"}</span>
      </button>
      {active && (
        <div className={s.pin} role="status">
          <strong>
            {evidence.tests[active.row.test].label} · {measure(active.row)}
          </strong>
          <small>
            {sourceName(active.row)} · {active.row.variant} ·{" "}
            {active.row.location}
          </small>
          <span>{pointLabel(active.row)} · Training only</span>
          <span>
            {active.channel === "delivery"
              ? "Bench delivery imposed as the healthy reference. Turbo boost shown separately."
              : "The healthy model uses the reference midpoint."}
          </span>
          <button onClick={clear}>
            <X size={14} />
            Release point
          </button>
        </div>
      )}
      {editing && (
        <div className={s.inner}>
          <p>Optional technician tool. Compare the 1HD-T simulation with reviewed bench data. The standard engine runs without a file.</p>
          <Picker
            origin={origin}
            active={active}
            apply={(b) => {
              apply(b);
              edit(false);
              showPoint();
            }}
          />
          <button
            onClick={() => {
              edit(false);
              open();
            }}
          >
            View pump evidence <ArrowRight />
          </button>
        </div>
      )}
    </div>
  );
}
function FactoryRows() {
  const { book } = useContext(LibraryContext);
  const [code, set] = useState("");
  if (!book) return <Access />;
  const codes = new Map(book.catalogue.map((x) => [x.example_catalogue, x]));
  return (
    <>
      <label>
        Catalogue examples
        <select value={code} onChange={(e) => set(e.target.value)}>
          <option value="">Choose a model code</option>
          {[...codes].map(([k, x]) => (
            <option key={k} value={k}>
              {k} · {x.market} {x.transmission}
            </option>
          ))}
        </select>
      </label>
      {book.catalogue
        .filter((x) => x.example_catalogue === code)
        .map((x) => (
          <div className={s.result} key={x.toyota}>
            <small>
              {x.row_from
                ? [x.row_from, x.row_through].join(" – ")
                : (x.model_window?.join(" – ") ?? "Dates unknown")}{" "}
              {x.high_altitude_label && " · High altitude"}
            </small>
            <strong>{x.toyota}</strong>
            <span>{x.denso_family ?? "DENSO family unresolved"}</span>
            {x.note && <p>{x.note}</p>}
          </div>
        ))}
      {code && (
        <p>
          ToyoDIY 22-02 · DENSO TVZ97-03 §5. # leaves the last digit open.
          Catalogue dates can extend beyond a trim. No fitted part or BACS
          equipment is inferred.
        </p>
      )}
    </>
  );
}
type ReadingKey = keyof typeof units;
function NewEntry({
  layer,
  garage,
}: {
  layer: "measured" | "factory" | "installed";
  garage: Garage;
}) {
  const [editing, set] = useState(false),
    [error, fail] = useState("");
  const [test, choose] = useState<ReadingKey>("timer_piston_travel");
  const measured = layer === "measured",
    unit = units[test],
    truck = garage.record;
  if (!truck) return <p>Choose a vehicle in My vehicles to record evidence.</p>;
  if (!editing)
    return (
      <button onClick={() => set(true)}>
        {measured
          ? "Record bench reading"
          : layer === "factory"
            ? "Add factory evidence"
            : "Record fitted pump"}
      </button>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const proof = eventSchema.safeParse({
          id: crypto.randomUUID(),
          kind: measured
            ? "bench"
            : layer === "installed"
              ? "fitted"
              : "factory",
          targets: [measured ? evidence.tests[test].part : "pump"],
          date: f.get("date"),
          part: f.get("part"),
          source: f.get("source"),
          title: measured
            ? evidence.tests[test].label
            : evidence.layers[layer].label,
          setup: f.get("setup") || undefined,
          reading: measured
            ? {
                test,
                unit,
                rpm: Number(f.get("rpm")),
                value: Number(f.get("value")),
                plan: f.get("plan"),
                conditions: f.get("conditions"),
                ...(unit === "cc"
                  ? {
                      outlet: Number(f.get("outlet")),
                      strokes: Number(f.get("strokes")),
                    }
                  : {}),
              }
            : undefined,
        });
        if (!proof.success) {
          fail("Check the source, dates, identifier and test fields.");
          return;
        }
        try {
          garage.put(
            { ...truck, entries: [proof.data, ...truck.entries] },
            true,
          );
          fail("");
          set(false);
        } catch {
          fail(
            "The record changed or is unavailable. Reopen the garage to retry.",
          );
        }
      }}
    >
      <p>
        {garage.cloud ? "Private garage" : "This browser"} · {truck.name}
      </p>
      <label>
        {measured ? "Test date" : "Verification date"}
        <input name="date" type="date" required max={today()} />
      </label>
      <label>
        {layer === "factory" ? "Factory part number" : "Full pump ID / suffix"}
        <input name="part" required maxLength={80} />
      </label>
      <label>
        Source
        <input
          name="source"
          required
          maxLength={180}
          placeholder={
            measured
              ? "Shop report"
              : layer === "factory"
                ? "Frame-specific build record"
                : "Installed pump tag"
          }
        />
      </label>
      {measured ? (
        <>
          <label>
            Measured quantity
            <select
              value={test}
              onChange={(e) => choose(e.target.value as ReadingKey)}
            >
              {(Object.keys(units) as ReadingKey[]).map((k) => (
                <option key={k} value={k}>
                  {evidence.tests[k].label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Plan and revision
            <input name="plan" required maxLength={100} />
          </label>
          <label>
            Pump rpm
            <input type="number" min="1" max="20000" name="rpm" required />
          </label>
          {unit === "cc" && (
            <>
              <label>
                Outlet (1–6)
                <input type="number" name="outlet" min="1" max="6" required />
              </label>
              <label>
                Measuring strokes
                <input
                  type="number"
                  name="strokes"
                  min="1"
                  max="100000"
                  required
                />
              </label>
            </>
          )}
          <label>
            Reading ({unit})
            <input
              key={test}
              name="value"
              type="number"
              step="any"
              min="0"
              max="10000000"
              required
            />
          </label>
          <label>
            Conditions
            <input
              name="conditions"
              maxLength={100}
              required
              placeholder="Fuel temp, lever and boost"
            />
          </label>
        </>
      ) : (
        <label>
          Setup as documented
          <input name="setup" maxLength={140} />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <button className={s.action} type="submit">
        Save evidence
      </button>
      <button type="button" onClick={() => set(false)}>
        Cancel
      </button>
    </form>
  );
}
function RecordCard({
  item,
  explore,
}: {
  item: RecordEntry;
  explore: (k: string) => void;
}) {
  const r = item.reading;
  return (
    <div className={s.result}>
      <small>
        {item.date} · {item.part}
      </small>
      <strong>{item.title}</strong>
      <span>{item.source}</span>
      {item.setup && <span>{item.setup}</span>}
      {r && (
        <>
          <strong>
            {r.value} {r.unit}
            {r.strokes
              ? " / " + r.strokes + " strokes · outlet " + r.outlet
              : ""}
          </strong>
          <span>
            {r.rpm} pump rpm · {r.conditions}
          </span>
          <span>{r.plan}</span>
          <button onClick={() => explore(item.targets[0])}>
            {destination(item.targets[0]).name}
            <ArrowRight />
          </button>
        </>
      )}
    </div>
  );
}
export function EvidencePanel({
  active,
  layer,
  origin,
  explore,
  apply,
}: {
  active?: BenchPoint;
  layer: LayerKey;
  origin: string;
  explore: (k: string) => void;
  apply?: Apply;
}) {
  const { garage } = useContext(LibraryContext);
  const truck = garage?.record;
  const match = truck && comparison(truck, "pump");
  const readings =
    truck?.entries
      .filter((x) => x.kind === "bench" && x.reading)
      .sort(byDate) ?? [];
  const entries =
    truck?.entries
      .filter(
        (e) =>
          e.targets[0] === "pump" &&
          (layer === "factory"
            ? e.kind === "factory"
            : e.kind === "fitted" || e.kind === "removed"),
      )
      .sort(byDate) ?? [];
  const resolved = layer === "factory" ? match?.built : match?.actual;
  return (
    <div className={s.wrap}>
      <div className={s.inner}>
        {layer === "calibration" ? (
          <>
            <p>
              Choose a manual and variant for training. Your installed test plan
              stays unconfirmed.
            </p>
            <Picker
              origin={origin}
              active={active}
              apply={apply}
              explore={explore}
            />
          </>
        ) : (
          <>
            {layer === "measured" ? (
              <>
                <p>
                  {readings.length
                    ? "Reported values · No automatic verdict"
                    : "No bench readings recorded. Simulated results stay separate."}
                </p>
              </>
            ) : (
              <>
                <p>
                  {layer === "factory"
                    ? "Factory pump · " +
                      (resolved?.part ??
                        (entries.length
                          ? "Conflicting records"
                          : "Build unconfirmed"))
                    : resolved?.kind === "removed"
                      ? "Removal recorded"
                      : resolved
                        ? "Fitted · " + resolved.part
                        : entries.length
                          ? "Conflicting records"
                          : "Pump tag pending"}
                </p>
                {match && <p>{match.status} · No test plan assigned</p>}
                {layer === "factory" && <FactoryRows />}
                {layer === "installed" && (
                  <p>
                    Use the complete DENSO number including the last digit. A
                    family or catalogue match cannot identify the installed
                    calibration.
                  </p>
                )}
              </>
            )}
            {garage && <NewEntry key={layer} layer={layer} garage={garage} />}
            {garage?.cloud && <small>Private sync · {garage.sync}</small>}
            {(layer === "measured" ? readings : entries).map((e) => (
              <RecordCard key={e.id} item={e} explore={explore} />
            ))}
          </>
        )}
      </div>
    </div>
  );
}

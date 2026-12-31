"use client";
import { RecallReview } from "./RecallReview";
import { LocationEvidence } from "../garage/LocationEvidence";
import { separateJournal } from "./positionHistory";
import {
  useImperativeHandle,
  type Ref,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Download,
  FileUp,
  History,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { destination, systems } from "../explorer/graph";
import { ids } from "../explorer/parts";
import { compatible, type Garage } from "./useGarage";
import {
  today,
  comparison,
  within,
  byDate,
  searchable,
  families,
  version,
  relations,
  verification,
  recordSchema,
  eventSchema,
  downloadRecord,
  type TruckRecord,
  type RecordEntry,
  type Relation,
} from "./record";
import s from "./records.module.css";

export function TargetOptions() {
  return (
    <>
      {ids.map((id) => (
        <optgroup label={systems[id].name} key={id}>
          <option value={id}>{systems[id].name} · assembly</option>
          {systems[id].parts.map((p) => (
            <option key={p.id} value={id + "." + p.id}>
              {p.name}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}
export function mapHref(target: string) {
  const d = destination(target);
  return "/?assembly=" + d.assembly + (d.id ? "&component=" + d.id : "");
}
function Comparison({ truck, target }: { truck: TruckRecord; target: string }) {
  const { status, built, actual, ambiguous } = comparison(truck, target);
  return (
    <div className={s.compare}>
      <div>
        <BookOpen size={14} />
        <span>Factory build</span>
        <b>
          {built?.part ?? "Unverified"}
          {built?.setup && <small>{built.setup}</small>}
        </b>
      </div>
      <div>
        <CheckCircle2 size={14} />
        <span>On this truck</span>
        <b>
          {actual?.kind === "fitted"
            ? actual.part
            : actual?.kind === "removed"
              ? "Removed"
              : "Unverified"}
          {actual?.setup && <small>{actual.setup}</small>}
        </b>
      </div>
      {(actual || built || ambiguous) && (
        <strong>
          {status}
          {actual?.date && " · " + actual.date}
          {status === "Same identifier" && target.startsWith("pump") && (
            <small>Check calibration separately.</small>
          )}
        </strong>
      )}
    </div>
  );
}
function VehicleForm({
  truck,
  submit,
  cancel,
}: {
  truck?: TruckRecord;
  submit: (r: TruckRecord) => void;
  cancel: () => void;
}) {
  const [message, fail] = useState("");
  return (
    <form
      className={s.form}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const field = (k: string) =>
          String(data.get(k) ?? "")
            .trim()
            .toUpperCase() || undefined;
        const parsed = recordSchema.safeParse({
          version: truck?.version ?? version,
          ...(truck?.version === "cruiser.record.2"
            ? { positions: truck.positions }
            : {}),
          id: truck?.id ?? crypto.randomUUID(),
          name: data.get("name"),
          family: truck?.family ?? data.get("family"),
          year: field("year") ? Number(field("year")) : undefined,
          model: field("model"),
          engine: field("engine"),
          month: field("month"),
          market: field("market"),
          entries: truck?.entries ?? [],
        });
        if (!parsed.success)
          return fail("Check the family prefix, plate code, dates and name.");
        submit(parsed.data);
      }}
    >
      <h3>{truck ? "Vehicle details" : "Add a Land Cruiser"}</h3>
      <p>
        Use one profile per truck. Leave missing details blank. A model year
        cannot determine the build month.
      </p>
      <label>
        Vehicle name
        <input required name="name" maxLength={72} defaultValue={truck?.name} />
      </label>
      <label>
        Frame family
        <select
          name="family"
          disabled={!!truck}
          defaultValue={truck?.family ?? ""}
          required
        >
          <option value="">Select family</option>
          {families.map((f) => (
            <option key={f.prefix} value={f.prefix}>
              {f.name} · {f.examples}
            </option>
          ))}
        </select>
      </label>
      <label>
        Full model code
        <input
          name="model"
          defaultValue={truck?.model}
          maxLength={40}
          placeholder="From manufacturer’s plate"
        />
      </label>
      <label>
        Model year
        <input
          name="year"
          type="number"
          min="1950"
          max="2100"
          defaultValue={truck?.year}
        />
      </label>
      <label>
        Build month
        <input
          name="month"
          type="month"
          defaultValue={truck?.month}
          placeholder="YYYY-MM"
        />
      </label>
      <label>
        Market
        <input name="market" maxLength={40} defaultValue={truck?.market} />
      </label>
      <label>
        Installed engine code
        <input
          name="engine"
          maxLength={32}
          defaultValue={truck?.engine}
          placeholder="Leave unknowns blank"
        />
      </label>
      <p>
        Only the 1HD-T manual is available for fuel comparisons. Other engines
        can use the history and component map.
      </p>
      {message && <p role="alert">{message}</p>}
      <button type="button" onClick={cancel}>
        Cancel
      </button>
      <button className={s.primary}>Save vehicle</button>
    </form>
  );
}

function EvidenceForm({
  site,
  target,
  save,
  cancel,
}: {
  site?: string;
  target: string;
  save: (e: RecordEntry) => void;
  cancel: () => void;
}) {
  const [kind, choose] = useState<Relation>("service");
  const [message, fail] = useState("");
  const proof = verification(kind);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const parsed = eventSchema.safeParse({
      kind,
      id: crypto.randomUUID(),
      targets: [data.get("target")],
      site:
        kind === "service" && data.get("target") === "injectors.holder"
          ? site
          : undefined,
      date: data.get("date") || undefined,
      title: data.get("title"),
      note: data.get("note") || undefined,
      part: data.get("part") || undefined,
      setup: data.get("setup") || undefined,
      source: data.get("source"),
      odometer: data.get("distance")
        ? { value: Number(data.get("distance")), unit: data.get("unit") }
        : undefined,
    });
    if (parsed.success) save(parsed.data);
    else fail("Check your date, part, description and source.");
  }
  return (
    <form className={s.form} onSubmit={submit}>
      <h3>Record evidence</h3>
      {site && (
        <p>
          {site} · Work recorded on this holder applies only to this cylinder.
          Use Add position evidence in its history for verified installation or
          removal. Other entries describe the part generally.
        </p>
      )}
      <label>
        Linked part
        <select required name="target" defaultValue={target}>
          <option value="">Choose a part</option>
          <TargetOptions />
        </select>
      </label>
      <label>
        Relationship
        <select
          value={kind}
          onChange={(e) => choose(e.target.value as Relation)}
        >
          {Object.entries(relations)
            .filter(([k]) => k !== "bench" && k !== "recall")
            .map(([k, t]) => (
              <option value={k} key={k}>
                {t}
              </option>
            ))}
        </select>
      </label>
      <p>
        {kind === "factory"
          ? "Use a build sheet or frame-specific parts listing. Enter the date you verified it."
          : proof
            ? "Use a readable tag, direct inspection or completed work order. Enter the date you verified the change."
            : "This entry adds history only. Orders, plans and observations cannot establish fitment."}
      </p>
      <label>
        Part number or code
        <input name="part" required={proof} maxLength={80} />
      </label>
      <label>
        Event date
        <input
          name="date"
          type="date"
          max={today()}
          required={proof || (!!site && kind === "service")}
        />
      </label>
      {(kind === "factory" || kind === "fitted") && (
        <label key={kind} className={s.wide}>
          Configuration or calibration
          <input
            name="setup"
            maxLength={140}
            placeholder="Optional · as documented, including units and test conditions"
          />
        </label>
      )}
      <label>
        Odometer
        <input type="number" step="any" min="0" max={9999999} name="distance" />
      </label>
      <label>
        Unit
        <select name="unit">
          <option>km</option>
          <option>mi</option>
        </select>
      </label>
      <label className={s.wide}>
        Description
        <input required maxLength={150} name="title" />
      </label>
      <label className={s.wide}>
        Evidence source
        <input
          required
          maxLength={180}
          name="source"
          placeholder="Document, photo or inspection reference"
        />
      </label>
      <label className={s.wide}>
        Notes
        <textarea maxLength={1000} name="note" rows={2} />
      </label>
      {message && <p role="alert">{message}</p>}
      <button type="button" onClick={cancel}>
        Cancel
      </button>
      <button className={s.primary}>Save evidence</button>
    </form>
  );
}
export function Entry({
  entry,
  open,
  remove,
}: {
  entry: RecordEntry;
  open: (t: string) => void;
  remove?: () => void;
}) {
  const e = entry;
  return (
    <article className={s.entry}>
      <div className={s.line}>
        <span data-kind={e.kind}>{relations[e.kind]}</span>
        <small>
          {e.date || "Date unknown"}
          {e.odometer
            ? " · " +
              e.odometer.value.toLocaleString("en-US") +
              " " +
              e.odometer.unit
            : ""}
        </small>
      </div>
      <h4>
        {e.title} {e.part && <code>{e.part}</code>}
      </h4>
      {e.site && <small>{e.site}</small>}
      {e.reading && (
        <p>
          {e.reading.value} {e.reading.unit}
          {e.reading.strokes
            ? " / " +
              e.reading.strokes +
              " strokes · outlet " +
              e.reading.outlet
            : ""}{" "}
          · {e.reading.rpm} pump rpm
          <br />
          {e.reading.plan} · {e.reading.conditions}
        </p>
      )}
      {e.setup && (
        <p>
          <b>Configuration</b> · {e.setup}
        </p>
      )}
      {e.note && <p>{e.note}</p>}
      <div className={s.chips}>
        {e.targets.map((t) => (
          <button key={t} onClick={() => open(t)}>
            <Link2 size={13} />
            {destination(t).name}
            <ChevronRight size={13} />
          </button>
        ))}
      </div>
      <footer>
        <span>{e.source}</span>
        {e.links?.map((l) => (
          <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">
            {l.label} ↗
          </a>
        ))}
        {remove && (
          <button aria-label={"Delete entry " + e.title} onClick={remove}>
            <Trash2 size={14} />
          </button>
        )}
      </footer>
    </article>
  );
}
export type HistoryAccess = {
  open: (target: string, site?: string, recalls?: boolean) => void;
};
type Props = {
  access?: Ref<HistoryAccess>;
  position?: string;
  garage: Garage;
  target?: string;
  follow?: (target: string) => void;
  standalone?: boolean;
  importKit?: (data: unknown) => Promise<void>;
  kitOpen?: boolean;
  confirmVehicleChange?: boolean;
};
export function Records({
  access,
  position,
  garage,
  target = "",
  follow,
  standalone,
  importKit,
  kitOpen,
  confirmVehicleChange,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const { state, record: r, vehicle } = garage;
  const [screen, show] = useState<
    "list" | "new" | "edit" | "evidence" | "recalls"
  >("list");
  const [where, locate] = useState<{ truck: string; site: string }>();
  const [scope, filter] = useState("");
  const site =
    where?.truck === r?.id && scope === "injectors.holder"
      ? where?.site
      : undefined;
  const [term, search] = useState("");
  const [error, fail] = useState("");
  const rows = [...(r?.entries ?? [])].sort(byDate);
  const related = rows.filter(
    (e) => within(e, target) && (!position || !e.site || position === e.site),
  );
  const shown = rows.filter(
    (e) =>
      (!site || !e.site || e.site === site) &&
      within(e, scope) &&
      searchable(e).includes(term.trim().toLowerCase()),
  );
  useImperativeHandle(access, () => ({
    open: (target, position, recalls) => {
      open(target, "", position);
      if (recalls && r) show("recalls");
    },
  }));
  function open(where: string, q = "", position?: string) {
    locate(r && position ? { truck: r.id, site: position } : undefined);
    show("list");
    filter(where);
    search(q);
    fail("");
    dialog.current?.showModal();
  }
  function write(fn: () => void) {
    try {
      fn();
      fail("");
      show("list");
      search("");
    } catch (e) {
      fail(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "Could not save this record. Check the file and vehicle details.",
      );
    }
  }
  function visit(t: string) {
    dialog.current?.close();
    if (follow) follow(t);
    else {
      if (r && garage.state.active !== r.id) garage.activate(r.id);
      window.location.assign(mapHref(t));
    }
  }
  const warning = garage.error
    ? "Garage data could not be read. Writes are blocked."
    : garage.cloud && garage.sync === "failed"
      ? "Unsaved changes. Keep this tab open and retry from the main menu."
      : garage.cloud && garage.sync === "conflict"
        ? "Another device saved changes first. Export this record before reloading."
        : garage.temporary
          ? "Storage unavailable. Export before closing."
          : "";
  return (
    <div className={s.hub} data-full={!!standalone}>
      <button
        disabled={garage.blocked}
        className={s.trigger}
        onClick={() => open(target, "", position)}
        aria-label={r ? "Open vehicle records" : "My vehicles"}
      >
        <Truck size={18} />
        <span>
          <b>{r?.name ?? "My vehicles"}</b>
          <small>
            {r
              ? (target ? related.length + " linked · " : "") +
                rows.length +
                " records"
              : "Create or import a private profile"}
          </small>
        </span>
        <ChevronRight size={16} />
      </button>
      {warning && <p role="alert">{warning}</p>}
      {r && target && (
        <>
          {!position && <Comparison truck={r} target={target} />}
          {related.slice(0, 2).map((e) => (
            <button
              key={e.id}
              className={s.quick}
              onClick={() => open(target, e.part ?? e.title, position)}
            >
              <b>{relations[e.kind]}</b>
              <span>{e.part ?? e.title}</span>
              <ChevronRight size={13} />
            </button>
          ))}
          <button className={s.more} onClick={() => open(target, "", position)}>
            <History size={14} />
            Part history · {related.length}
          </button>
        </>
      )}
      {r && !target && !standalone && (
        <div className={s.chips}>
          {[
            ...new Set(
              rows.flatMap((e) => e.targets.map((t) => t.split(".")[0])),
            ),
          ].map((g) => (
            <button key={g} onClick={() => visit(g)}>
              {destination(g).name} · {rows.filter((e) => within(e, g)).length}
            </button>
          ))}
        </div>
      )}
      <dialog ref={dialog} className={s.dialog} aria-label="Vehicle records">
        <header>
          <div>
            <small>
              PRIVATE GARAGE &nbsp; / &nbsp;{" "}
              {garage.cloud
                ? garage.sync === "saved"
                  ? "SAVED"
                  : garage.sync === "saving"
                    ? "SAVING…"
                    : "UNSAVED"
                : "THIS BROWSER"}
            </small>
            <h2>{r?.name ?? "My vehicles"}</h2>
          </div>
          <button
            aria-label="Close vehicle records"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </header>
        <div className={s.body} key={screen + ":" + r?.id}>
          {warning && <p role="alert">{warning}</p>}
          {error && <p role="alert">{error}</p>}
          {screen === "new" || screen === "edit" ? (
            <VehicleForm
              key={screen + r?.id}
              truck={screen === "edit" ? r : undefined}
              submit={(t) =>
                write(() => {
                  garage.put(t, screen === "edit");
                  filter("");
                })
              }
              cancel={() => show("list")}
            />
          ) : screen === "recalls" && r ? (
            <RecallReview
              truck={r}
              target={scope}
              site={site}
              back={() => show("list")}
              save={(e) => {
                garage.put({ ...r, entries: [e, ...r.entries] }, true);
              }}
            />
          ) : screen === "evidence" && r ? (
            <EvidenceForm
              key={r.id}
              target={scope}
              site={site}
              cancel={() => show("list")}
              save={(ev) =>
                write(() => {
                  garage.put({ ...r, entries: [ev, ...r.entries] }, true);
                  filter(ev.targets[0]);
                })
              }
            />
          ) : (
            <>
              <div className={s.tools}>
                <select
                  aria-label="Active vehicle"
                  value={r?.id ?? ""}
                  onChange={(e) =>
                    write(() => {
                      if(confirmVehicleChange&&!window.confirm("Switch vehicles? The current draft will close. Export your shop request first to keep its details."))return;
                      garage.activate(e.target.value);
                      locate(undefined);
                      filter("");
                    })
                  }
                >
                  <option value="">Reference only</option>
                  {state.trucks.map((t) => (
                    <option
                      key={t.id}
                      value={t.id}
                      disabled={!!vehicle && !compatible(t, vehicle)}
                    >
                      {t.name} · {t.family}
                    </option>
                  ))}
                </select>
                <button onClick={() => show("new")}>
                  <Plus size={15} />
                  New
                </button>
                <input
                  hidden
                  ref={upload}
                  type="file"
                  accept=".json"
                  aria-label="Vehicle JSON"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    try {
                      if (file.size > (importKit ? 24000000 : 4000000))
                        throw Error();
                      const parsed = JSON.parse(await file.text());
                      if (
                        importKit &&
                        parsed?.version === "cruiser.private.1"
                      ) {
                        try {
                          await importKit(parsed);
                          filter("");
                          locate(undefined);
                          search("");
                          fail("");
                        } catch {
                          fail(
                            "Could not open this private kit. Check the reference service, the selected vehicle and the file.",
                          );
                        }
                        return;
                      }
                      if (file.size > 4000000) throw Error();
                      const data = recordSchema.parse(parsed);
                      write(() => {
                        garage.put(data);
                        filter("");
                      });
                    } catch {
                      fail(
                        "Invalid vehicle file. Check the format, dates, source links and component IDs.",
                      );
                    }
                  }}
                />
                <button onClick={() => upload.current?.click()}>
                  <FileUp size={15} />
                  Import
                </button>
                {r && (
                  <>
                    <button onClick={() => downloadRecord(r)}>
                      <Download size={15} />
                      Export
                    </button>
                    {(r.version === "cruiser.record.2" ||
                      r.entries.some((e) => e.site || e.recall)) && (
                      <details>
                        <summary>Legacy export</summary>
                        <p>
                          Use Export first to keep the full position journal. A
                          v1 copy omits position evidence, position-specific
                          work and recall reviews. It leaves your Garage
                          unchanged.
                        </p>
                        <button
                          onClick={() =>
                            downloadRecord(separateJournal(r).legacy)
                          }
                        >
                          Download v1 copy
                        </button>
                      </details>
                    )}
                    <button onClick={() => show("edit")}>
                      <Pencil size={14} />
                      Details
                    </button>
                    <button
                      aria-label="Delete vehicle"
                      onClick={() => {
                        if (
                          confirm(
                            garage.cloud
                              ? "Delete this profile and its entries on all signed-in devices? Saved cases remain."
                              : "Delete this local profile and all its entries? Saved cases remain.",
                          )
                        )
                          write(() => garage.remove(r.id));
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
              <p>
                {garage.cloud
                  ? "Changes to vehicle records sync across your signed-in devices. Export saves a separate file on this device."
                  : vehicle
                    ? "Choosing a profile links it to this case vehicle on this device. Profiles with a different chassis or engine are disabled."
                    : "Records stay in this browser. Export a backup before changing devices or clearing storage."}
              </p>
              {importKit && (
                <p role="status">
                  {kitOpen
                    ? "Private kit open. Photos and reference tables stay in this view. Reimport after reloading to restore them. Existing history edits are preserved."
                    : "Import accepts a vehicle record or a private kit with photos and reference tables. The file stays on this device."}
                </p>
              )}
              {r ? (
                <>
                  <div className={s.tools}>
                    <button onClick={() => show("recalls")}>
                      Review recalls
                    </button>
                    {site && (
                      <strong>Holder · C{site.slice(-1)} history</strong>
                    )}
                  </div>
                  {site && (
                    <LocationEvidence key={site} garage={garage} site={site} />
                  )}
                  <div className={s.summary}>
                    <div>
                      <small>FRAME FAMILY</small>
                      <strong>
                        {r.family}
                        {r.year ? " · " + r.year : ""}
                      </strong>
                    </div>
                    <div>
                      <small>MODEL PLATE</small>
                      <strong>{r.model || "Pending"}</strong>
                    </div>
                    <div>
                      <small>BUILD MONTH</small>
                      <strong>{r.month || "Pending"}</strong>
                    </div>
                    <div>
                      <small>INSTALLED ENGINE / MARKET</small>
                      <strong>
                        {r.engine || "Unknown"} · {r.market || "Unknown"}
                      </strong>
                    </div>
                  </div>
                  <p className={s.notice}>
                    Manual values are for comparison. Only a sourced factory or
                    fitment entry sets a part identifier. History never changes
                    diagnostic scores.
                  </p>
                  <div className={s.tools}>
                    <label>
                      <Search size={15} />
                      <input
                        type="search"
                        aria-label="Search records"
                        placeholder="Part, number or work"
                        value={term}
                        onChange={(e) => search(e.target.value)}
                      />
                    </label>
                    <select
                      aria-label="Filter records by part"
                      value={scope}
                      onChange={(e) => {
                        filter(e.target.value);
                        locate(undefined);
                        search("");
                      }}
                    >
                      <option value="">All components</option>
                      <TargetOptions />
                    </select>
                    <button
                      className={s.primary}
                      onClick={() => show("evidence")}
                    >
                      <Plus size={16} />
                      Add evidence
                    </button>
                  </div>
                  {site && (
                    <p>
                      General part records are context only. They cannot
                      identify this cylinder.
                    </p>
                  )}
                  {scope && !site && (
                    <>
                      <Comparison truck={r} target={scope} />
                      <button className={s.more} onClick={() => visit(scope)}>
                        View {destination(scope).name} on map{" "}
                        <ChevronRight size={14} />
                      </button>
                    </>
                  )}
                  <div className={s.line}>
                    <h3>
                      <History size={17} />
                      Vehicle history · {shown.length}
                    </h3>
                    {(scope || term) && (
                      <button
                        onClick={() => {
                          filter("");
                          locate(undefined);
                          search("");
                        }}
                      >
                        Show all records
                      </button>
                    )}
                  </div>
                  {!shown.length && (
                    <p>
                      No records here yet. Add evidence to connect work to a
                      part.
                    </p>
                  )}
                  {shown.map((e, i) => (
                    <div key={e.id}>
                      {!e.date && (i === 0 || shown[i - 1].date) && (
                        <h3>Undated records</h3>
                      )}
                      <Entry
                        entry={e}
                        open={visit}
                        remove={
                          e.site || e.recall
                            ? undefined
                            : () => {
                                if (
                                  confirm("Delete this entry from this truck?")
                                )
                                  write(() =>
                                    garage.put(
                                      {
                                        ...r,
                                        entries: r.entries.filter(
                                          (a) => a.id !== e.id,
                                        ),
                                      },
                                      true,
                                    ),
                                  );
                              }
                        }
                      />
                    </div>
                  ))}
                </>
              ) : (
                <div className={s.empty}>
                  <ClipboardList size={30} />
                  <h3>Start a vehicle record</h3>
                  <p>
                    Add an HDJ80 or HDJ81, or import a private .cruiser.json
                    file. The same model can have different pumps, injectors and
                    build dates.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}

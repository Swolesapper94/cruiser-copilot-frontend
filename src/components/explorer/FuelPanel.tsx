import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  SlidersHorizontal,
  Route,
  ClipboardCheck,
} from "lucide-react";
import { api } from "../../lib/client/api";
import type { PumpDiagnostics } from "../../types/pump";
import { PumpAtlas } from "./PumpAtlas";
import { destination, systems } from "./graph";
import { PartIcon, type Follow } from "./Connections";
import { injectorCandidates } from "./catalogue";
import fuel from "./fuel.json";
import {
  linkedEquipment,
  electrical,
  coachSystem,
  coachRoutes,
  circuitRoutes,
  bodySystem,
  checks,
  format,
  optionKeys,
  holderWindow,
  type Option,
  readFuelBook,
  requirements,
  restriction,
  showValues,
  type Profile,
  type FuelBook,
  type FuelFact,
  type Mode,
} from "./fuelBook";
import s from "./atlas.module.css";

const symptomNames: Record<string, string> = fuel.symptoms;
const labels: Record<Option, string> = {
  opticsType: "Front lamps",
  beamCircuit: "Beam switching",
  daylight: "Daytime lights",
  levelling: "Levelling",
  foglamp: "Rear fog lamp",
  taildoor: "Rear wiper layout",
  oilDisplay: "Oil indication",
  climatePanel: "HVAC control head",
  fanType: "Blower regulation",
  rearCool: "Rear cooling",
  rearHeat: "Rear heating",
  glassHeat: "Heated glass",
  windows: "Door windows",
  doorLocks: "Central locking",
  mirrorDrive: "Mirror drive",
  aerial: "Antenna",
  frameEarth: "Frame bonding",
  gateType: "Rear closure",
  quarterType: "Cargo quarter glass",
  roofType: "Roof opening",
  seatDrive: "Front seat slide",
  thirdRow: "Third row",
  beltType: "Belt at this position",
  extension: "Wheel opening",
  moulding: "Side moulding",
  bodyLift: "Body supports",
  fasciaSide: "Dash orientation",
  cranking: "Starting circuit",
  charging: "Alternator voltage",
  celltype: "Battery construction",
  outputclass: "Alternator rating",
  brushstyle: "Alternator brush design",
  preheattype: "Preheat design",
  trim: "Suspension height",
  tyreclass: "Tyre group",
  frontbar: "Front stabilizer",
  rearbar: "Rear stabilizer",
  assist: "Steering assist",
  brakebuild: "Brake design",
  padmarket: "Front pad market",
  rearend: "Rear axle design",
  rearbrake: "Rear service brake",
  loadvalve: "Brake load valve",
  manualcode: "Manual gearbox code",
  autocode: "Automatic gearbox version",
  transfercase: "Transfer type",
  rearcarrier: "Rear differential",
  pto: "Power take-off",
  model: "Japanese model code",
  carrier: "Front differential",
  coupling: "Front hub type",
  engine: "Engine",
  chassis: "Chassis",
  tanks: "Tank layout",
  heater: "Filter heater",
  cluster: "Instrument cluster",
  transmission: "Gearbox",
  nozzle: "Nozzle history",
  market: "Pump market",
  bacs: "Boost compensation",
  hac: "Altitude compensation",
  acsd: "Cold start device",
  volts: "Stop solenoid",
};
// Mounted only for an authenticated, applicable check. A keyed instance
// drops the previous check's rows immediately on selection or logout.
function PrivateRows({ check }: { check: string }) {
  const [rows, store] = useState<FuelFact[] | null>(null);
  useEffect(() => {
    const cancel = new AbortController();
    fetch("/api/garage/reference/" + encodeURIComponent(check), {
      cache: "no-store",
      signal: cancel.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw Error();
        const data = await response.json();
        if (
          !Array.isArray(data.rows) ||
          !data.rows.every(
            (r: FuelFact) =>
              r.check === check &&
              Array.isArray(r.values) &&
              r.values.every(Number.isFinite),
          )
        )
          throw Error();
        if (!cancel.signal.aborted) store(data.rows);
      })
      .catch(() => {
        if (!cancel.signal.aborted) store([]);
      });
    return () => cancel.abort();
  }, [check]);
  if (!rows) return <p role="status">Checking your private manual…</p>;
  if (!rows.length)
    return (
      <p role="status">
        No verified rows available. Check the linked manual page and confirm the
        edition.
      </p>
    );
  return (
    <div className={s.rows}>
      <h4>Private {checks[check].sources[0].manual} · Reference only</h4>
      {rows.map((r) => (
        <div className={s.row} key={r.id}>
          <div>
            <strong>{r.quantity}</strong>
            <span>{r.sources.join(" / ")}</span>
          </div>
          <b>{format(r)}</b>
          <small>{r.condition}</small>
        </div>
      ))}
    </div>
  );
}
type Props = {
  cloud?: boolean;
  engineLocked?: boolean;
  target: string;
  follow: Follow;
  profile: Profile;
  configure: (p: Profile) => void;
  book?: FuelBook;
  load: (b?: FuelBook) => void;
  offline?: PumpDiagnostics;
};
export function FuelPanel({
  cloud = false,
  engineLocked,
  target,
  follow,
  profile,
  configure,
  book,
  load,
  offline,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [tab, view] = useState<"modes" | "tests" | "options" | "flow">("modes");
  const previousTab = useRef<typeof tab>("modes");
  const period = holderWindow(profile);
  const axle = /^(frontAxle|knuckle|hub)(\.|$)/.test(target);
  const electric = electrical(target);
  const coach = coachSystem(target);
  const running = coach
    ? "Body & interior"
    : electric
      ? "Electrical"
      : /^(frontRide|rearRide)(\.|$)/.test(target)
        ? "Suspension"
        : /^(steerPump|steerBox|column)(\.|$)/.test(target)
          ? "Steering"
          : /^(pedal|vacuum|bias|frontBrake|rearDisc|rearDrum|brakePipes)(\.|$)/.test(
                target,
              )
            ? "Brake"
            : "";
  const scoped =
    !!running ||
    /^(manual|automatic|transfer|rearDiff|locks|rearFull|rearSemi|atCooler|frontProp|rearProp|supports)(\.|$)/.test(target);
  const mechanical =
    scoped ||
    axle ||
    /^(bottom|timing|oil|valvetrain|engine|turbo|radiator|exhaust|airBox|throttle|exhaustMounts)(\.|$)/.test(
      target,
    );
  const label = scoped
    ? running || "Drivetrain"
    : axle
      ? "Front axle"
      : mechanical
        ? "Engine & systems"
        : "Fuel system";
  const candidate = injectorCandidates(profile);
  const [scope, focus] = useState(target);
  const [query, search] = useState("");
  const [symptom, narrow] = useState("");
  const [chosen, pick] = useState("");
  const [error, fail] = useState("");
  const [pump, setPump] = useState<PumpDiagnostics | undefined>(offline);
  const [pumpMode, inspect] = useState("");
  const [open, toggle] = useState(false);
  // Keep the local equipment first without hiding cross-system comparisons.
  const priority = new Set<string>([
    "engine",
    "chassis",
    ...(coach
      ? [
          "gateType",
          "quarterType",
          "roofType",
          "seatDrive",
          "thirdRow",
          "beltType",
          "extension",
          "moulding",
          "bodyLift",
          "fasciaSide",
          "windows",
          "doorLocks",
          "taildoor",
          "rearCool",
          "model",
        ]
      : bodySystem(target)
        ? [
            "cluster",
            "oilDisplay",
            "opticsType",
            "beamCircuit",
            "daylight",
            "levelling",
            "foglamp",
            "taildoor",
            "climatePanel",
            "fanType",
            "rearCool",
            "rearHeat",
            "glassHeat",
            "windows",
            "doorLocks",
            "mirrorDrive",
            "aerial",
            "frameEarth",
          ]
        : electric
          ? [
              "cranking",
              "charging",
              "outputclass",
              "brushstyle",
              "preheattype",
              "celltype",
            ]
          : []),
  ]);
  const versions = optionKeys.filter((k) => profile[k]);
  const matches = (m: Mode, part: string) =>
    m.parts.some(
      (p) =>
        !part ||
        (linkedEquipment(profile, p) &&
          (p === part || p.startsWith(part + "."))),
    );
  const modes = fuel.modes.filter(
    (m) =>
      m.parts.some((p) => linkedEquipment(profile, p)) &&
      m.direct.some(
        (id) => !restriction(profile, checks[id].requires).conflict,
      ),
  );
  const terms = query.toLowerCase().trim();
  const filtered = modes.filter(
    (m) => matches(m, scope) && (!symptom || m.observations.includes(symptom)),
  );
  const ids = new Set(
    filtered.flatMap((m) => [...m.direct, ...m.alternatives]),
  );
  const valid = (id: string) =>
    !restriction(profile, checks[id].requires).conflict;
  const testText = (id: string) =>
    [
      checks[id].name,
      checks[id].tool,
      ...checks[id].sources.map((p) => p.printedPage),
      ...(book?.facts.filter((f) => f.check === id).map((f) => f.quantity) ??
        []),
    ].join(" ");
  const hits =
    tab === "tests"
      ? [...ids]
          .filter(
            (id) => valid(id) && testText(id).toLowerCase().includes(terms),
          )
          .sort(
            (a, b) =>
              Number(checks[b].name.toLowerCase().startsWith(terms)) -
              Number(checks[a].name.toLowerCase().startsWith(terms)),
          )
          .map((id) => ({
            id,
            name: checks[id].name,
            sub: checks[id].sources[0].printedPage + " · " + checks[id].tool,
          }))
      : filtered
          .filter((m) =>
            [
              m.name,
              ...m.parts.map((p) => destination(p).name),
              ...m.observations.map((o) => symptomNames[o]),
              ...m.direct.map(testText),
            ]
              .join(" ")
              .toLowerCase()
              .includes(terms),
          )
          .map((m) => ({
            id: m.id,
            name: m.name,
            sub: destination(m.parts[0]).name,
          }));
  const selected = hits.find((h) => h.id === chosen) ?? hits[0];
  const mode =
    tab === "modes" ? modes.find((m) => m.id === selected?.id) : undefined;
  const check = tab === "tests" && selected ? checks[selected.id] : undefined;
  const chassisCheck = check
    ? check.sources[0].manual === "RM184E"
    : bodySystem(target) || axle || (scoped && !electric);
  const cross = fuel.pumpModes.find((p) => p.id === pumpMode);
  const rowList =
    book?.facts.filter(
      (r) =>
        r.check === selected?.id && !restriction(profile, r.requires).conflict,
    ) ?? [];
  const limited = scope && destination(scope).name;
  const localCount = modes.filter((m) => matches(m, target)).length;
  // Use the graph's direct checks. Alternatives stay in the diagnostic
  // panel, where the evidence for competing explanations is visible.
  const direct = target.includes(".")
    ? [
        ...new Set(
          modes.filter((m) => matches(m, target)).flatMap((m) => m.direct),
        ),
      ].filter(valid)
    : [];
  function show(next: typeof tab, checkId = "") {
    previousTab.current = "modes";
    view(next);
    pick(checkId);
    search("");
    narrow("");
    focus(localCount || scoped ? target : "");
    fail("");
    inspect("");
    toggle(true);
    dialog.current?.showModal();
  }
  function jump(next: "modes" | "tests", id = "") {
    view(next);
    focus("");
    search("");
    narrow("");
    pick(id);
  }
  async function reference() {
    if (pump) return pump;
    const data = (await api.pumpReference()).diagnostics;
    if (!data || data.version !== fuel.pumpVersion) throw Error();
    setPump(data);
    return data;
  }
  function part(p: string) {
    if (!linkedEquipment(profile, p)) return null;
    const { assembly, id, name } = destination(p);
    return (
      <button
        key={p}
        className={s.partLink}
        onClick={() => {
          dialog.current?.close();
          follow(assembly, id);
        }}
      >
        <PartIcon group={assembly} id={id} />
        {name}
        <ArrowRight size={13} />
      </button>
    );
  }
  function testLink(id: string) {
    if (!valid(id)) return null;
    return (
      <button key={id} className={s.jump} onClick={() => jump("tests", id)}>
        {checks[id].name} → <small>{checks[id].sources[0].printedPage}</small>
      </button>
    );
  }
  return (
    <>
      <button className={s.open} onClick={() => show("modes")}>
        <ClipboardCheck size={16} />
        {target.startsWith("pump")
          ? "Wider fuel system"
          : scoped
            ? label + " tests & specs"
            : axle
              ? "Axle tests & specs"
              : mechanical
                ? "Engine tests & specs"
                : "Fuel tests & specs"}
        <ArrowRight size={16} />
      </button>
      <div className={s.shortcuts}>
        <button onClick={() => show("flow")}>
          <Route size={14} /> {mechanical ? "System paths" : "Fuel paths"}
        </button>
        <button onClick={() => show("options")}>
          <SlidersHorizontal size={14} /> Variants {versions.length || ""}
        </button>
      </div>
      {direct.length > 0 && (
        <div className={s.quick}>
          <h4>Linked checks</h4>
          {direct.map((id) => (
            <button key={id} onClick={() => show("tests", id)}>
              <span>{checks[id].name}</span>
              <small>{checks[id].sources[0].printedPage}</small>
              <ArrowRight size={13} />
            </button>
          ))}
        </div>
      )}
      {requirements(target).length > 0 && (
        <p className={s.conditional}>
          Conditional · {restriction(profile, requirements(target)).label}
        </p>
      )}
      <dialog
        ref={dialog}
        className={s.modal}
        aria-label={label + " diagnostics"}
        onClose={() => toggle(false)}
      >
        {open &&
          (cross && pump ? (
            <PumpAtlas
              graph={pump}
              profile={profile}
              initialMode={cross.id}
              initialFacts={book?.pumpFacts}
              onPick={(id) => {
                dialog.current?.close();
                follow("pump", id);
              }}
              onClose={() => inspect("")}
            />
          ) : (
            <div className={s.atlas}>
              <header className={s.header}>
                <div>
                  <h4>1HD-T · Reference</h4>
                  <strong>{label}</strong>
                </div>
                <div className={s.actions}>
                  {!offline && (
                    <>
                      <input
                        hidden
                        type="file"
                        aria-label="Local fuel JSON"
                        accept=".json"
                        ref={input}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          try {
                            if (file.size > 3000000) throw Error();
                            const graph = await reference();
                            load(readFuelBook(await file.text(), graph));
                            fail("");
                          } catch {
                            load();
                            fail(
                              "File rejected. Check the API and choose the matching LC80 fuel JSON.",
                            );
                          }
                        }}
                      />
                      <button
                        onClick={() => (book ? load() : input.current?.click())}
                      >
                        {book ? "Unload JSON" : "Load JSON"}
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => {
                      if (tab === "options") {
                        if (scope && !linkedEquipment(profile, scope))
                          focus("");
                        view(previousTab.current);
                      } else {
                        previousTab.current = tab;
                        view("options");
                      }
                    }}
                  >
                    {tab === "options" ? "Done" : "Variants"}
                  </button>
                  <button
                    className={s.close}
                    aria-label="Close diagnostics"
                    onClick={() => dialog.current?.close()}
                  >
                    ×
                  </button>
                </div>
              </header>
              <div role="status" className={s.notice}>
                {error ||
                  (profile.engine === "1" && !chassisCheck
                    ? "Engine mismatch. Engine values are hidden."
                    : (mechanical
                        ? cloud
                          ? "Private manual · "
                          : chassisCheck
                            ? "RM184E reference · "
                            : "RM172E reference · "
                        : book
                          ? book.facts.length + " fuel records · "
                          : "Use LC80-fuel.json locally for values · ") +
                      (versions.length ? versions.length + " filters · " : "") +
                      "Vehicle unverified. Compare only.")}
              </div>
              {tab === "options" ? (
                <article className={s.article}>
                  <h4>Comparison only · Current tab</h4>
                  <h2>Compare equipment variants</h2>
                  <p>
                    Leave unknowns open to compare labelled alternatives.
                    Choices filter the drawing and manual tables. They never
                    match a vehicle, change a case or authorise a repair.
                  </p>
                  <div className={s.options}>
                    {optionKeys
                      .slice()
                      .sort(
                        (a, b) =>
                          Number(priority.has(b)) - Number(priority.has(a)),
                      )
                      .map((k) => (
                        <label key={k}>
                          {labels[k]}
                          <select
                            disabled={
                              (k === "engine" && engineLocked) ||
                              (k === "outputclass" &&
                                !!profile.charging &&
                                profile.charging !== "0") ||
                              (k === "manualcode" &&
                                profile.transmission === "1") ||
                              (k === "autocode" && profile.transmission === "0")
                            }
                            value={profile[k] ?? ""}
                            onChange={(e) =>
                              configure({
                                ...profile,
                                [k]: e.target.value,
                                ...(k === "charging"
                                  ? { outputclass: "" }
                                  : k === "transmission"
                                    ? { manualcode: "", autocode: "" }
                                    : e.target.value && k === "manualcode"
                                      ? { transmission: "0", autocode: "" }
                                      : e.target.value && k === "autocode"
                                        ? { transmission: "1", manualcode: "" }
                                        : {}),
                              })
                            }
                          >
                            <option value="">Unconfirmed</option>
                            {fuel.options[k].map((v, i) => (
                              <option value={String(i)} key={v}>
                                {k === "tyreclass" && i === 0
                                  ? "31×10.50R15 6PRLT, 265/75R15 or 9.00-15 6PRLT"
                                  : v}
                              </option>
                            ))}
                          </select>
                        </label>
                      ))}
                    <label>
                      Production month
                      <input
                        type="month"
                        placeholder="YYYY-MM"
                        value={profile.month ?? ""}
                        onChange={(e) =>
                          configure({ ...profile, month: e.target.value })
                        }
                      />
                    </label>
                  </div>
                  {coach ? (
                    <div className={s.warn}>
                      Compare the layout at the inspected position. Check both
                      the original build and the hardware present. Keep insecure
                      seats and restraints out of use. Have a specialist inspect
                      structural or anchorage damage.
                    </div>
                  ) : electric ? (
                    <div className={s.warn}>
                      {bodySystem(target)
                        ? "Match the control head, connector faces, steering side and market. Ground paths describe function. Confirm splice and stud locations on the actual vehicle. Rear heating and rear cooling are independent."
                        : "Identify the starter and alternator from their own labels. A 24 V start changeover can coexist with 12 V charging. Confirm the preheat timer and relay layout separately. Harness colours and cavities are illustrative. Use the matching wiring diagram for the actual truck."}
                    </div>
                  ) : running ? (
                    <div className={s.warn}>
                      These drawings cover the early RM184E layout. Confirm the
                      installed hardware separately. A lift changes the
                      relationship between the axle and the brake load valve.
                      Revised brakes, ABS and conversions need the corresponding
                      supplement. Never drive with suspected brake failure or
                      loss of steering control.
                    </div>
                  ) : (
                    <>
                      <h3>Japanese catalogue · Nozzle holder</h3>
                      {!profile.model || !profile.month ? (
                        <p>
                          Use the full plate code and production month. The 1992
                          holder listing changes in August and again in October.
                          Seat, pump and filter changes have their own dates.
                        </p>
                      ) : period ? (
                        <p>
                          Group 22-01 candidate window · {period[0]} to{" "}
                          {period[1]}. Check the fitted holder and confirm the
                          parts listing by frame before using any service value.
                        </p>
                      ) : (
                        <p>
                          No supported holder window for this combination. Check
                          the chassis, market, gearbox and build month. Do not
                          extrapolate beyond the listed dates.
                        </p>
                      )}
                      {candidate && (
                        <div className={s.candidates}>
                          <strong>Japan · Catalogue candidates</strong>
                          <p>
                            Holder set <b>{candidate.holder}</b>
                          </p>
                          <p>
                            Capsule <b>{candidate.capsule}</b>
                          </p>
                          <p>
                            Nozzle seat <b>{candidate.seat}</b>
                          </p>
                          <small>
                            Reference only. Fitted parts, supersessions and
                            calibration require independent confirmation.
                          </small>
                        </div>
                      )}
                      {period && (
                        <div className={s.chips}>
                          {Object.entries(fuel.catalogue.groups).map(
                            ([id, name]) => (
                              <a
                                key={id}
                                target="_blank"
                                rel="noreferrer"
                                href={
                                  "https://www.toyodiy.com/parts/p_J_1992_TOYOTA_LAND+CRUISER_" +
                                  fuel.options.model[Number(profile.model)] +
                                  "_" +
                                  id +
                                  ".html"
                                }
                              >
                                ToyoDIY · {id.slice(0, 2)}-{id.slice(2)} {name}{" "}
                                ↗
                              </a>
                            ),
                          )}
                        </div>
                      )}
                      <div className={s.warn}>
                        RM172E and RM184E do not establish HDJ81V fitment. For
                        HDJ81V, confirm the build month, fitted pump, nozzle and
                        market wiring. HDJ80 heater relay data is excluded on
                        other chassis. Modified tank or nozzle selections
                        withhold the corresponding manual values.
                      </div>
                      <p>
                        Optional hardware is shown for comparison in isolated
                        views. Confirm the relevant options to show it on the
                        full truck. The 1PZ, 1HZ, 1HD-FT and later injection
                        systems require separate references.
                      </p>
                    </>
                  )}
                  <button className={s.jump} onClick={() => configure({})}>
                    Clear comparisons
                  </button>
                  <button
                    className={s.jump}
                    onClick={() => dialog.current?.close()}
                  >
                    Return to the model →
                  </button>
                </article>
              ) : tab === "flow" ? (
                <article className={s.article}>
                  <h4>System links · Select a part to inspect</h4>
                  <h2>
                    {running
                      ? label + " paths"
                      : mechanical
                        ? "Power, oil and mechanical paths"
                        : "From tank to cylinder"}
                  </h2>
                  <p>
                    {mechanical
                      ? "Follow each chain by component. These connections describe how the parts work together. Use the matching manual for service order."
                      : "The pump draws through the filter. The two return paths carry excess fuel back to the tank. No electric lift pump or transfer arrangement is assumed."}
                  </p>
                  {(coach
                    ? coachRoutes(profile)
                    : electric
                      ? circuitRoutes(profile)
                      : fuel.routes.filter(
                          (r) =>
                            !r.parts.some(coachSystem) &&
                            r.parts.every((p) => linkedEquipment(profile, p)) &&
                            (!running ||
                              r.parts.some((p) =>
                                /^(frontRide|rearRide|steerPump|steerBox|pedal|vacuum|bias|frontBrake|rearDisc|rearDrum)\./.test(
                                  p,
                                ),
                              )),
                        )
                  )
                    .sort(
                      (a, b) =>
                        Number(
                          b.parts.some((p) =>
                            p.startsWith(target.split(".")[0] + "."),
                          ),
                        ) -
                        Number(
                          a.parts.some((p) =>
                            p.startsWith(target.split(".")[0] + "."),
                          ),
                        ),
                    )
                    .map((r) => (
                      <div key={r.name}>
                        <h3>{r.name}</h3>
                        <div className={s.chips}>{r.parts.map(part)}</div>
                      </div>
                    ))}
                  {!running && (
                    <>
                      <h3>Individual cylinder pipes</h3>
                      <div className={s.chips}>
                        {systems.pipes.parts
                          .filter((p) => p.id.startsWith("line"))
                          .map((p) => part("pipes." + p.id))}
                      </div>
                    </>
                  )}
                  <button className={s.jump} onClick={() => jump("modes")}>
                    All failure modes →
                  </button>
                </article>
              ) : (
                <div className={s.body}>
                  <aside className={s.sidebar}>
                    <div className={s.filters}>
                      <div className={s.tabs}>
                        {(["modes", "tests"] as const).map((t) => (
                          <button
                            key={t}
                            aria-pressed={tab === t}
                            onClick={() => {
                              view(t);
                              pick("");
                              search("");
                            }}
                          >
                            {t === "modes" ? "Failure modes" : "Tests & specs"}
                          </button>
                        ))}
                      </div>
                      <input
                        type="search"
                        aria-label={
                          scoped
                            ? "Search " + label.toLowerCase() + " diagnostics"
                            : axle
                              ? "Search axle diagnostics"
                              : mechanical
                                ? "Search engine diagnostics"
                                : "Search fuel diagnostics"
                        }
                        placeholder="Find a test, symptom or page"
                        value={query}
                        onChange={(e) => {
                          search(e.target.value);
                          pick("");
                        }}
                      />
                      <div className={s.drop}>
                        <select
                          aria-label={
                            scoped
                              ? label + " component"
                              : axle
                                ? "Axle component"
                                : mechanical
                                  ? "Engine component"
                                  : "Fuel component"
                          }
                          value={scope}
                          onChange={(e) => {
                            focus(e.target.value);
                            pick("");
                          }}
                        >
                          <option value="">All systems</option>
                          {(
                            [
                              "tank",
                              "lines",
                              "filter",
                              "pump",
                              "pipes",
                              "injectors",
                              "engine",
                              "bottom",
                              "timing",
                              "oil",
                              "battery",
                              "starter",
                              "startControl",
                              "changeover",
                              "alternator",
                              "glow",
                              "preheat",
                              "distribution",
                              "harness",
                              "frontRide",
                              "rearRide",
                              "steerPump",
                              "steerBox",
                              "pedal",
                              "vacuum",
                              "bias",
                              "frontBrake",
                              "rearDisc",
                              "rearDrum",
                              "manual",
                              "automatic",
                              "transfer",
                              "rearDiff",
                              "locks",
                              "frontAxle",
                              "knuckle",
                              "hub",
                              "valvetrain",
                              "turbo",
                              "radiator",
                              "exhaust",
                              "grille",
                            ] as const
                          ).map((g) => (
                            <optgroup key={g} label={systems[g].name}>
                              <option value={g}>{systems[g].name} · All</option>
                              {systems[g].parts
                                .filter(
                                  (p) =>
                                    linkedEquipment(profile, g + "." + p.id) &&
                                    modes.some((m) =>
                                      m.parts.includes(g + "." + p.id),
                                    ),
                                )
                                .map((p) => (
                                  <option key={p.id} value={g + "." + p.id}>
                                    {p.name}
                                  </option>
                                ))}
                            </optgroup>
                          ))}
                        </select>
                        <select
                          aria-label={
                            scoped
                              ? label + " symptom"
                              : axle
                                ? "Axle symptom"
                                : mechanical
                                  ? "Engine symptom"
                                  : "Fuel symptom"
                          }
                          value={symptom}
                          onChange={(e) => {
                            narrow(e.target.value);
                            pick("");
                          }}
                        >
                          <option value="">All symptoms</option>
                          {Object.entries(symptomNames).map(([id, v]) => (
                            <option key={id} value={id}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className={s.meta}>
                        <span>
                          {hits.length}{" "}
                          {hits.length === 1 ? "result" : "results"}
                        </span>
                        <button onClick={() => view("flow")}>Fuel paths</button>
                        <button onClick={() => jump(tab)}>Show all</button>
                      </div>
                      {selected && (
                        <select
                          className={s.compact}
                          aria-label={
                            mechanical
                              ? "Choose diagnostic result"
                              : "Choose fuel result"
                          }
                          value={selected.id}
                          onChange={(e) => pick(e.target.value)}
                        >
                          {hits.map((h) => (
                            <option key={h.id} value={h.id}>
                              {h.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <div className={s.list} key={tab + symptom + scope + query}>
                      {hits.map((h) => (
                        <button
                          key={h.id}
                          aria-pressed={h.id === selected.id}
                          onClick={() => pick(h.id)}
                        >
                          <small>{h.sub}</small>
                          {h.name}
                        </button>
                      ))}
                    </div>
                  </aside>
                  <article key={selected?.id} className={s.article}>
                    {!selected ? (
                      <>
                        <h2>No matches</h2>
                        {scoped && !localCount && (
                          <p>
                            There are no matching checks for the selected
                            equipment. Review Variants or the relevant workshop
                            supplement.
                          </p>
                        )}
                        <button className={s.jump} onClick={() => jump(tab)}>
                          Show all results
                        </button>
                      </>
                    ) : mode ? (
                      <>
                        <h4>{limited || label} · Possible cause</h4>
                        <h2>{mode.name}</h2>
                        <div className={s.chips}>
                          {mode.observations.map((id) => (
                            <button
                              className={s.partLink}
                              key={id}
                              onClick={() => {
                                jump("modes", mode.id);
                                narrow(id);
                              }}
                            >
                              {symptomNames[id]}
                            </button>
                          ))}
                        </div>
                        <div className={s.evidence}>
                          <section>
                            <h4>What supports it</h4>
                            <p>{mode.supports}</p>
                          </section>
                          <section>
                            <h4>What else to check</h4>
                            <p>{mode.alternative}</p>
                          </section>
                        </div>
                        <h3>Direct checks</h3>
                        {mode.direct.map(testLink)}
                        {mode.alternatives.some(valid) && (
                          <>
                            <h3>Alternative checks</h3>
                            {mode.alternatives.map(testLink)}
                          </>
                        )}
                        <h3>Inspect on the model</h3>
                        <div className={s.chips}>{mode.parts.map(part)}</div>
                        {mode.pumpModes.length > 0 && (
                          <>
                            <h3>Linked pump diagnoses</h3>
                            {mode.pumpModes.map((id) => (
                              <button
                                key={id}
                                className={s.jump}
                                onClick={async () => {
                                  try {
                                    await reference();
                                    inspect(id);
                                  } catch {
                                    fail(
                                      "Pump catalogue unavailable. Try the offline viewer.",
                                    );
                                  }
                                }}
                              >
                                {fuel.pumpModes.find((p) => p.id === id)?.name}{" "}
                                →
                              </button>
                            ))}
                          </>
                        )}
                        <p className={s.foot}>
                          These paths are workshop hypotheses. A symptom alone
                          cannot establish a failed component.
                        </p>
                      </>
                    ) : check ? (
                      <>
                        <h4>
                          {check.sources[0].manual} · {check.setting}
                        </h4>
                        <h2>{check.name}</h2>
                        <div className={s.safety}>
                          {
                            fuel.settings[
                              check.setting as keyof typeof fuel.settings
                            ]
                          }
                        </div>
                        <div className={s.tool}>{check.tool}</div>
                        <p>{check.observe}</p>
                        {check.caution && (
                          <div className={s.warn}>{check.caution}</div>
                        )}
                        {check.requires.length > 0 && (
                          <p>
                            Only for{" "}
                            {restriction(profile, check.requires).label}
                          </p>
                        )}
                        <div className={s.pages}>
                          {check.sources.map((p) =>
                            cloud ? (
                              <a
                                key={p.printedPage}
                                href={
                                  "/api/garage/files/" +
                                  (p.manual === "RM172E"
                                    ? "engine"
                                    : "chassis") +
                                  "#page=" +
                                  p.pdfPage
                                }
                                target="_blank"
                                rel="noreferrer"
                              >
                                {p.manual} · {p.printedPage} · PDF {p.pdfPage}
                              </a>
                            ) : (
                              <span key={p.printedPage}>
                                {p.manual} · {p.printedPage} · PDF {p.pdfPage}
                              </span>
                            ),
                          )}
                        </div>
                        {!showValues(profile, selected.id) ? (
                          <div className={s.warn}>
                            Values withheld for the selected configuration.
                            Obtain a matching supplement.
                          </div>
                        ) : restriction(profile, check.requires).pending &&
                          selected.id === "boostPressure" ? (
                          <p className={s.conditional}>
                            Set the gearbox in Variants before using the manual
                            transmission test.
                          </p>
                        ) : restriction(profile, check.requires).pending &&
                          /^(AT|MT|TF|SA|SR|BR|ST|CH|AC|BE|BO)-/.test(
                            check.sources[0].printedPage,
                          ) &&
                          fuel.referenceChecks.includes(selected.id) ? (
                          <p className={s.conditional}>
                            Select {restriction(profile, check.requires).label}{" "}
                            in Variants to compare the private values.
                          </p>
                        ) : rowList.length > 0 ? (
                          <div className={s.rows}>
                            <h4>Manual data · Unmatched</h4>
                            {rowList.map((r) => (
                              <div className={s.row} key={r.id}>
                                <div>
                                  <strong>{r.quantity}</strong>
                                  <span>{r.sources.join(" / ")}</span>
                                </div>
                                {r.requires.length > 0 && (
                                  <h4>
                                    {restriction(profile, r.requires).label}
                                  </h4>
                                )}
                                {r.kind === "options" ? (
                                  <details>
                                    <summary>
                                      {r.values.length} listed sizes
                                    </summary>
                                    <b>{format(r)}</b>
                                  </details>
                                ) : (
                                  <b>{format(r)}</b>
                                )}
                                <small>{r.condition}</small>
                              </div>
                            ))}
                          </div>
                        ) : fuel.referenceChecks.includes(selected.id) ? (
                          cloud ? (
                            <PrivateRows
                              key={selected.id}
                              check={selected.id}
                            />
                          ) : (
                            <p>
                              Sign in to your private garage to compare the
                              {check.sources[0].manual} figures.
                            </p>
                          )
                        ) : mechanical ? (
                          <p>
                            Use the inspection criteria and the cited manual
                            procedure.
                          </p>
                        ) : (
                          <p>
                            {book
                              ? "Use the observation criteria above. No matching numerical row."
                              : "Load your private LC80-fuel.json to see available values."}
                          </p>
                        )}
                        <h3>Related failure modes</h3>
                        {modes
                          .filter(
                            (m) =>
                              m.direct.includes(selected.id) ||
                              m.alternatives.includes(selected.id),
                          )
                          .map((m) => (
                            <button
                              key={m.id}
                              className={s.jump}
                              onClick={() => jump("modes", m.id)}
                            >
                              {m.name} →{" "}
                              <small>
                                {m.direct.includes(selected.id)
                                  ? "Direct"
                                  : "Alternative"}
                              </small>
                            </button>
                          ))}
                      </>
                    ) : null}
                  </article>
                </div>
              )}
            </div>
          ))}
      </dialog>
    </>
  );
}

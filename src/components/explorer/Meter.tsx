"use client";
import {
  useRef,
  useState,
  useLayoutEffect,
  useEffect,
  type RefObject,
} from "react";
import {
  X,
  RotateCcw,
  RotateCw,
  Network,
  ClipboardPlus,
  GraduationCap,
  Cable,
  ArrowRight,
  Unplug,
} from "lucide-react";
import type { scene } from "./scene";
import { meterModel } from "./meterModels";
import { randomFault, sample, type Lesson, type Leads } from "./meterLogic";
import { format, type FuelBook, type FuelFact, type Profile } from "./fuelBook";
import s from "./meter.module.css";
import w from "./wiring.module.css";

type Props = {
  orbit: React.ReactNode;
  lesson: Lesson;
  options: Lesson[];
  choose: (id: string) => void;
  engineRef: RefObject<ReturnType<typeof scene> | null>;
  profile: Profile;
  book?: FuelBook;
  cloud: boolean;
  close: () => void;
  study: () => void;
  diagram?: () => void;
  inspect: () => void;
};
const leadNames = ["Red", "Black"];
function Probes({
  lesson,
  engineRef,
  profile,
  leads,
  touch,
}: { leads: Leads; touch: (name: string) => void } & Pick<
  Props,
  "lesson" | "profile" | "engineRef"
>) {
  const field = useRef<HTMLDivElement>(null);
  const [yaw, turn] = useState(0);
  const [pins, set] = useState<
    Record<string, { x: number; y: number; bx: number; by: number }>
  >({});
  const points = Array.from(new Set(lesson.rows.flatMap((r) => r.pair)));
  const move = useRef<(a: number) => void>(() => {});
  useLayoutEffect(() => {
    const host = field.current,
      engine = engineRef.current;
    if (!host || !engine) return;
    const geometry = meterModel(lesson.model);
    const stage = engine.mountOntology(host, profile, 0, {
      meshes: geometry.tracks.map((t) => t.mesh),
      project(locate, width, height) {
        const next: typeof pins = {};
        for (const pin of geometry.pins) {
          const p = locate(pin.position);
          const x = width / 2 + p.x,
            y = height / 2 - p.y;
          const pad = pin.name.length > 3 ? 38 : 22;
          next[pin.name] = {
            x,
            y,
            bx: Math.max(pad, Math.min(width - pad, x + pin.dx * width)),
            by: Math.max(23, Math.min(height - 23, y + pin.dy * height)),
          };
        }
        set(next);
      },
    });
    move.current = (a) => {
      const pose = { ...geometry.pose, yaw: geometry.pose.yaw + a };
      stage.update(pose, pose, false);
    };
    return () => {
      stage.dispose();
      geometry.dispose();
      move.current = () => {};
    };
  }, [engineRef, profile, lesson]);
  useLayoutEffect(() => move.current(yaw), [yaw, profile, lesson]);
  return (
    <>
      <div
        ref={field}
        className={s.field}
        role="group"
        aria-label="Probe the 3D part"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("button")) return;
          const rect = event.currentTarget.getBoundingClientRect();
          const distance = (p: (typeof pins)[string]) =>
            Math.hypot(
              event.clientX - rect.left - p.x,
              event.clientY - rect.top - p.y,
            );
          const near = Object.entries(pins).sort(
            (a, b) => distance(a[1]) - distance(b[1]),
          )[0];
          if (near && distance(near[1]) <= 17) touch(near[0]);
        }}
      >
        <div data-viewport="" className={s.canvas} aria-hidden="true" />
        <div data-model={lesson.target} className={s.model} />
        <svg aria-hidden="true" width="100%" height="100%">
          {points.map((n) => {
            const p = pins[n];
            return (
              p && (
                <g key={n}>
                  <line
                    x1={p.x}
                    y1={p.y}
                    x2={p.bx}
                    y2={p.by}
                    stroke="#bde6e0"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="4"
                    fill="#fffce7"
                    stroke="#152e2b"
                    strokeWidth="2"
                  />
                </g>
              )
            );
          })}
          {leads.map((n, i) => {
            const p = pins[n];
            if (!p) return null;
            const x = i ? 32 : 86,
              tipX = p.x + (i ? -16 : 16),
              tipY = p.y - 29;
            const wire =
              "M " +
              x +
              " 0 C " +
              x +
              " " +
              Math.max(27, p.y - 34) +
              " " +
              (tipX + (i ? -48 : 48)) +
              " " +
              (tipY - 79) +
              " " +
              tipX +
              " " +
              tipY;
            const color = i ? "#1d2227" : "#e54d40";
            return (
              <g key={i} fill="none" strokeLinecap="round">
                <path
                  d={wire}
                  stroke={i ? "#99b6b9" : "#421b17"}
                  strokeWidth="6"
                />
                <path d={wire} stroke={color} strokeWidth="4" />
                <line
                  x1={tipX}
                  y1={tipY}
                  x2={p.x}
                  y2={p.y}
                  stroke="#f5ecd9"
                  strokeWidth="3"
                />
                <line
                  x1={tipX}
                  y1={tipY}
                  x2={(tipX + p.x) / 2}
                  y2={(tipY + p.y) / 2}
                  stroke={color}
                  strokeWidth="10"
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="6"
                  stroke={color}
                  strokeWidth="3"
                />
              </g>
            );
          })}
        </svg>
        {points.map((n) => {
          const p = pins[n];
          return (
            <button
              key={n}
              className={s.pin}
              style={p ? { left: p.bx, top: p.by } : { visibility: "hidden" }}
              aria-label={"Terminal " + n}
              aria-pressed={leads.includes(n)}
              data-lead={leads.indexOf(n)}
              onClick={() => touch(n)}
            >
              {n}
            </button>
          );
        })}
      </div>
      <div className={s.pose}>
        <span>Illustrative terminal view</span>
        <button
          aria-label="Rotate part left"
          disabled={yaw <= -0.32}
          onClick={() => turn(yaw - 0.16)}
        >
          <RotateCcw size={14} />
        </button>
        <button
          aria-label="Rotate part right"
          disabled={yaw >= 0.32}
          onClick={() => turn(yaw + 0.16)}
        >
          <RotateCw size={14} />
        </button>
      </div>
    </>
  );
}

function ColdReference({
  lesson,
  cloud,
  book,
}: Pick<Props, "lesson" | "book" | "cloud">) {
  const [rows, store] = useState<FuelFact[]>([]);
  const check = lesson.check;
  useEffect(() => {
    if (!cloud) return;
    const cancel = new AbortController();
    fetch("/api/garage/reference/" + check, {
      signal: cancel.signal,
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        if (!cancel.signal.aborted && Array.isArray(data.rows))
          store(data.rows);
      })
      .catch(() => {});
    return () => cancel.abort();
  }, [check, cloud]);
  const row = (cloud ? rows : (book?.facts ?? [])).find(
    (r) =>
      r.check === check &&
      r.quantity === "Cold field resistance" &&
      r.kind === "range" &&
      r.unit === "Ω" &&
      r.values.length === 2 &&
      r.values.every(Number.isFinite),
  );
  return row ? <p>Cold specification · {format(row)} · CH-12</p> : null;
}
export function Meter({
  orbit,
  lesson,
  options,
  choose,
  engineRef,
  profile,
  book,
  cloud,
  close,
  study,
  diagram,
  inspect,
}: Props) {
  const states = [...new Set(lesson.rows.map((r) => r.state))];
  const [condition, switchTo] = useState(states[0]);
  const [mode, dial] = useState(lesson.mode);
  const [leads, place] = useState<Leads>(["", ""]);
  const [active, arm] = useState(1);
  const [fault, setFault] = useState(-1);
  const [result, grade] = useState("");
  const [retry, again] = useState(false);
  const [guess, pick] = useState("");
  const [log, record] = useState<string[]>([]);
  const practice = fault >= 0,
    blind = practice && !result;
  const current = sample(lesson, leads, mode, condition, fault);
  const note = current.value
    ? [condition, leads.join(" ↔ "), current.value].join(" · ")
    : "";
  function reset() {
    place(["", ""]);
    arm(1);
  }
  function start(index: number) {
    reset();
    again(false);
    grade("");
    pick("");
    record([]);
    switchTo(states[0]);
    dial(lesson.mode);
    setFault(index);
  }
  function touch(n: string) {
    const next: Leads = [...leads];
    if (next[1 - active] === n) next[1 - active] = "";
    next[active] = n;
    place(next);
    arm(1 - active);
  }
  if (orbit) return orbit;
  return (
    <div className={s.meter}>
      <header>
        <div>
          <small>Electrical training · RM172E</small>
          <h2>Virtual multimeter</h2>
        </div>
        <button aria-label="Close multimeter" onClick={close}>
          <X size={17} />
        </button>
      </header>
      <div className={s.picker}>
        <select
          aria-label="Test station"
          value={lesson.id}
          disabled={blind}
          onChange={(e) => choose(e.target.value)}
        >
          {options.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
        {practice ? (
          <button onClick={() => start(-1)}>End case</button>
        ) : (
          lesson.faults.length > 0 && (
            <button onClick={() => start(randomFault(lesson))}>
              <GraduationCap size={16} /> Blind fault
            </button>
          )
        )}
      </div>
      <div className={s.work}>
        <div className={s.instrument}>
          <div className={s.console}>
            <div className={s.display} role="status" aria-label="Meter reading">
              <small>
                {mode} · {practice ? "Fault simulation" : "Healthy reference"}
              </small>
              <strong data-empty={!current.value}>
                {current.value ?? current.message}
              </strong>
            </div>
            <div className={s.dial}>
              {["Ω", "DC V"].map((v) => (
                <button
                  aria-pressed={mode === v}
                  key={v}
                  onClick={() => dial(v)}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div className={s.leads}>
            {[1, 0].map((i) => (
              <button
                key={i}
                aria-pressed={i === active}
                aria-label={leadNames[i] + " lead"}
                onClick={() => arm(i)}
              >
                <i data-lead={i} />
                {leadNames[i]}
                {leads[i] ? " · " + leads[i] : ""}
              </button>
            ))}
            <button aria-label="Clear leads" onClick={reset}>
              <Unplug size={15} />
            </button>
          </div>
          <Probes
            lesson={lesson}
            engineRef={engineRef}
            profile={profile}
            leads={leads}
            touch={touch}
          />
          <div className={s.switches}>
            {states.map((state) => (
              <button
                key={state}
                aria-pressed={condition === state}
                onClick={() => switchTo(state)}
              >
                {state}
              </button>
            ))}
            <button
              disabled={!note || log.includes(note)}
              onClick={() => record([note, ...log])}
            >
              <ClipboardPlus size={15} /> Log
            </button>
          </div>
        </div>
        <div className={s.side}>
          <div className={w.label}>
            {blind
              ? "Unknown electrical fault"
              : practice
                ? result
                : "Bench setup"}
          </div>
          {practice && !blind && (
            <>
              <h3>{lesson.faults[fault].name}</h3>
              <p>{lesson.faults[fault].why}</p>
            </>
          )}
          <p>{lesson.setup}</p>
          {blind ? (
            <div className={s.guess}>
              <select
                aria-label="Electrical diagnosis"
                value={guess}
                onChange={(e) => {
                  pick(e.target.value);
                  again(false);
                }}
              >
                <option value="">Choose a diagnosis</option>
                {lesson.faults.map((f, i) => (
                  <option value={String(i)} key={i}>
                    {f.name}
                  </option>
                ))}
              </select>
              <div>
                <button
                  disabled={!guess || (!log.length && !note)}
                  onClick={() => {
                    if (Number(guess) === fault) grade("Correct diagnosis");
                    else again(true);
                  }}
                >
                  Check diagnosis
                </button>
                <button onClick={() => grade("Answer revealed")}>Reveal</button>
              </div>
              {retry && (
                <p role="status">
                  Try another test. Compare both states or check a second pair.
                </p>
              )}
            </div>
          ) : (
            <>
              {practice && (
                <button onClick={() => start(randomFault(lesson, fault))}>
                  Next fault <ArrowRight size={14} />
                </button>
              )}
              <div className={s.key}>Expected on a healthy part</div>
              {lesson.rows.map((r, i) => (
                <div
                  className={s.row}
                  data-current={current.index === i}
                  key={i}
                >
                  <span>
                    {r.pair.join(" ↔ ")}
                    {r.state !== "Isolated" && " · " + r.state}
                  </span>
                  <b>{r.expected}</b>
                </div>
              ))}
              {lesson.model === "rotor" && (
                <ColdReference lesson={lesson} book={book} cloud={cloud} />
              )}
            </>
          )}
          {log.length > 0 && (
            <div className={s.log}>
              <div className={s.key}>Bench log · temporary</div>
              {log.map((l) => (
                <p key={l}>{l}</p>
              ))}
            </div>
          )}
          {!blind && (
            <div className={s.links}>
              <button onClick={study}>
                <Network size={15} /> Test &amp; ontology
              </button>
              {diagram && (
                <button onClick={diagram}>
                  <Cable size={15} /> Diagram
                </button>
              )}
              <button onClick={inspect}>
                Open in 3D <ArrowRight size={14} />
              </button>
            </div>
          )}
          <div className={s.pages}>
            {lesson.sources.map((r) =>
              cloud ? (
                <a
                  key={r.pdfPage}
                  target="_blank"
                  rel="noreferrer"
                  href={"/api/garage/files/engine#page=" + r.pdfPage}
                >
                  {r.printedPage} · PDF {r.pdfPage}
                </a>
              ) : (
                <span key={r.pdfPage}>
                  {r.printedPage} · PDF {r.pdfPage}
                </span>
              ),
            )}
          </div>
        </div>
      </div>
      <footer>
        Simulation only · HDJ80 reference
        {profile.chassis === "1" ? " · HDJ81V fitment unverified" : ""}. Verify
        the installed variant. Never measure resistance on a powered circuit or
        bridge a relay. Practice stays out of your garage history.
      </footer>
    </div>
  );
}

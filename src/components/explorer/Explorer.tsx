"use client";
import { useState, useRef, useEffect, type ReactNode } from "react";
import {
  Box,
  Layers,
  RotateCcw,
  Minus,
  Plus,
  Search,
  ArrowRight,
  Focus,
  ChevronRight,
  Scan,
} from "lucide-react";
import { PumpPanel, PumpList } from "./PumpPanel";
import { pumpParts, type PumpId } from "./pumpParts";
import { ids, parts, type Part } from "./parts";
import styles from "./explorer.module.css";
import type { scene } from "./scene";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";

const symptoms: Record<string, string> = {
  "Hard to start": "hard-start",
  "Will not start": "wont-start",
  Smoke: "smoke",
  "Fluid leak": "leak",
  "Noise or vibration": "noise",
  Overheating: "overheating",
  "Warning light": "warning-light",
  "Loss of power": "power-loss",
  Other: "other",
};
function StartCase({
  part,
  component,
}: {
  part: Part | null;
  component: PumpId | null;
}) {
  const [model, setModel] = useState("");
  const router = useRouter();
  const [symptom, setSymptom] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <form
      className={styles.start}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
          const { session } = await api.createSession(
            [
              symptom,
              part ? "Selected area: " + parts[part][1] : "",
              component ? "Viewed component: " + pumpParts[component] : "",
              notes.trim(),
            ]
              .filter(Boolean)
              .join(" · "),
          );
          await api.patchVehicle(session.id, {
            manufacturer: "Toyota",
            modelName: "Land Cruiser",
            series: "80",
            engineCode: "1HD-T",
            ...(model ? { modelCode: model } : {}),
            modifications: [],
          });
          await api.answer(session.id, "complaint-category", symptoms[symptom]);
          router.push(
            "/diagnose/" + session.id + (part ? "?assembly=" + part : ""),
          );
        } catch {
          setBusy(false);
          setError("Could not start the case. Check the API connection.");
        }
      }}
    >
      <h3>Start a diagnosis</h3>
      <label>
        Vehicle model
        <select value={model} onChange={(e) => setModel(e.target.value)}>
          <option value="">80 Series · unconfirmed</option>
          <option>HDJ80</option>
          <option>HDJ81V</option>
        </select>
      </label>
      <label>
        Observed symptom
        <select
          required
          value={symptom}
          onChange={(e) => setSymptom(e.target.value)}
        >
          <option value="" disabled>
            Choose a symptom
          </option>
          {Object.keys(symptoms).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        Observations
        <textarea
          rows={2}
          maxLength={1800}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="What changed, and when?"
        />
      </label>
      <p>
        {!symptom ||
        ["Hard to start", "Will not start", "Smoke"].includes(symptom)
          ? "The interview checks starting and smoke symptoms."
          : "This symptom can be recorded for handoff. Guided tests cover starting and smoke only."}
      </p>
      <button disabled={busy} className={styles.primary}>
        {busy ? "Opening…" : "Diagnose " + (model || "80 Series") + " · 1HD-T"}
        <ArrowRight size={16} />
      </button>
      <a href="/identify">Use another vehicle</a>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
export function Explorer({
  children,
  initial = null,
  openPump = false,
}: {
  children?: ReactNode;
  initial?: Part | null;
  openPump?: boolean;
}) {
  const [selected, select] = useState<Part | null>(initial);
  const [amount, setAmount] = useState(initial ? 85 : 78);
  const [solo, isolate] = useState(openPump);
  const [detail, setDetail] = useState(openPump ? 100 : 0);
  const [component, setComponent] = useState<PumpId | null>(null);
  const [closeup, setCloseup] = useState(false);
  const pumpView = solo && selected === "pump";
  const inspector = useRef<HTMLElement>(null);
  const pickComponent = (id: PumpId | null) => {
    setComponent(id);
    if (!id) setCloseup(false);
    inspector.current?.scrollTo({ top: 0 });
  };
  const showSlider =
    !closeup ||
    component === "delivery" ||
    component === "feed" ||
    component === "boost" ||
    component === "solenoid";
  const position = solo ? detail : amount;
  const change = solo ? setDetail : setAmount;
  const [query, search] = useState("");
  const [state, setState] = useState("Building the model…");
  const host = useRef<HTMLDivElement>(null),
    engine = useRef<ReturnType<typeof scene> | null>(null);
  const pick = (p: Part) => {
    select(p);
    if (solo) setDetail(p === "pump" ? 100 : 0);
  };
  const reveal = (id: PumpId | null) => {
    if (id && detail < 65 && !closeup) setDetail(100);
    pickComponent(id);
  };
  const toggleIsolation = () => {
    setCloseup(false);
    setComponent(null);
    setDetail(selected === "pump" ? 100 : 0);
    isolate(!solo);
    inspector.current?.scrollTo({ top: 0 });
  };
  useEffect(() => {
    let mounted = true;
    import("./scene")
      .then(({ scene }) => {
        if (!mounted || !host.current) return;
        engine.current = scene(host.current, select, pickComponent);
        setState("");
      })
      .catch(() => {
        if (mounted)
          setState("3D needs WebGL 2. Use the assembly list to continue.");
      });
    return () => {
      mounted = false;
      engine.current?.dispose();
      engine.current = null;
    };
  }, []);
  useEffect(() => {
    engine.current?.update(selected, position, solo, component, closeup);
  }, [selected, position, solo, state, component, closeup]);
  const visible = ids.filter((id) =>
    parts[id]
      .slice(0, 3)
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  const current = selected && parts[selected];
  const reset = () => {
    select(null);
    isolate(false);
    search("");
    setAmount(0);
    engine.current?.reset();
  };
  return (
    <section aria-label="Live vehicle map" className={styles.explorer}>
      <aside className={styles.list}>
        {pumpView ? (
          <PumpList active={component} pick={reveal} back={toggleIsolation} />
        ) : (
          <>
            <label>
              <Search size={16} />
              <input
                type="search"
                placeholder="Search assemblies"
                aria-label="Search assemblies"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <div className={styles.group}>
              <button aria-pressed={!selected} onClick={reset}>
                <Box size={16} />
                Whole truck
              </button>
              {visible.map((id, i) => (
                <div key={id}>
                  {(!i || parts[id][0] !== parts[visible[i - 1]][0]) && (
                    <h4>{parts[id][0]}</h4>
                  )}
                  <button
                    aria-pressed={id === selected}
                    onClick={() => pick(id)}
                  >
                    {parts[id][1]}
                    <ChevronRight size={14} />
                  </button>
                </div>
              ))}
              {!visible.length && <p>No matching assemblies</p>}
            </div>
          </>
        )}
      </aside>
      <div className={styles.stage}>
        <div className={styles.top}>
          <span>{pumpView ? "1HD-T · VE pump" : "Live vehicle map"}</span>
          <span>
            {pumpView
              ? "RM172E · Not to scale"
              : (solo && current ? current[1] : "80 Series") + " · Schematic"}
          </span>
        </div>
        <div ref={host} className={styles.canvas} />
        {state && <span className={styles.canvas}>{state}</span>}
        {pumpView && component && !state && (
          <button
            className={styles.closeup}
            aria-pressed={closeup}
            onClick={() => {
              if (closeup && detail < 65) setDetail(100);
              setCloseup(!closeup);
            }}
          >
            {closeup ? <Scan size={15} /> : <Focus size={15} />}
            {closeup ? "Back to pump" : "Inspect " + pumpParts[component]}
          </button>
        )}
        <div className={styles.tools}>
          <button
            aria-label="Zoom in"
            onClick={() => engine.current?.zoom(1.22)}
          >
            <Plus />
          </button>
          <button
            aria-label="Zoom out"
            onClick={() => engine.current?.zoom(1 / 1.22)}
          >
            <Minus />
          </button>
          <button
            aria-label="Reset view"
            onClick={() => engine.current?.reset()}
          >
            <RotateCcw />
          </button>
        </div>
        <div className={styles.bottom}>
          <span>
            {solo
              ? closeup
                ? component === "delivery" || component === "head"
                  ? "FU-41 · Outlet positions A–F · Drag to rotate"
                  : "Drag to rotate · Scroll to zoom"
                : pumpView
                  ? "Drag to rotate · Select a component"
                  : "Drag to rotate · Separate components below"
              : "Drag to rotate · Scroll to zoom · Select a part"}
          </span>
          {showSlider && (
            <div className={styles.slider}>
              <button
                title="Assemble"
                aria-label={solo ? "Assemble components" : "Assemble truck"}
                onClick={() => change(0)}
              >
                <Box />
              </button>
              <input
                type="range"
                aria-label="Assembly separation"
                value={position}
                onChange={(e) => change(+e.target.value)}
              />
              <button
                title="Explode"
                aria-label={solo ? "Explode components" : "Explode truck"}
                onClick={() => change(100)}
              >
                <Layers />
              </button>
              <output>{position}%</output>
            </div>
          )}
        </div>
      </div>
      <aside className={styles.inspector} ref={inspector}>
        {pumpView ? (
          <PumpPanel active={component} pick={reveal} />
        ) : (
          <div className={styles.info}>
            <h4>{current ? current[0] : "Vehicle overview"}</h4>
            <h2>{current ? current[1] : "Land Cruiser 80"}</h2>
            <p>
              {current
                ? current[2] + "."
                : "Select an assembly to explore its components, or start with a symptom."}
            </p>
            {current && (
              <>
                <button className={styles.inspect} onClick={toggleIsolation}>
                  {solo ? <Scan size={16} /> : <Focus size={16} />}
                  {solo ? "Show whole truck" : "Isolate assembly"}
                </button>
                <p className={styles.prompt}>{current[4]}</p>
              </>
            )}
          </div>
        )}
        {children ?? (
          <StartCase part={selected} component={pumpView ? component : null} />
        )}
      </aside>
    </section>
  );
}

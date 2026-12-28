"use client";
import { useState, useRef, useEffect, type ReactNode } from "react";
import { ArrowRight, Stethoscope } from "lucide-react";
import { parts, type Part } from "./parts";
import { partDetail } from "./graph";
import { GarageProvider } from "../repair/GarageControls";
import { VehicleMap } from "./VehicleMap";
import styles from "./explorer.module.css";
import { useRouter } from "next/navigation";
import type { Garage } from "../records/useGarage";
import type { DiagnosticSession } from "../../types";
import { api } from "@/lib/client/api";

const noStart = "Cranks normally but won’t start";
const symptoms: Record<string, string> = {
  "Hard to start": "hard-start",
  [noStart]: "wont-start",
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
  visual,
  garage,
  part,
  component,
}: {
  visual?: boolean;
  garage: Garage;
  part: Part | null;
  component: string | null;
}) {
  const truck = garage.record;
  const [model, setModel] = useState(truck?.family ?? "");
  const [confirmed, setConfirmed] = useState(false);
  const router = useRouter();
  const [symptom, setSymptom] = useState(visual ? noStart : "");
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (visual) form.current?.scrollIntoView({ block: "center" });
  }, [visual]);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (truck?.engine && truck.engine.toUpperCase() !== "1HD-T")
    return (
      <p className={styles.prompt}>
        Fuel diagnosis requires a 1HD-T. This truck is saved for history and
        schematic browsing.
      </p>
    );
  return (
    <form
      id="diagnosis"
      ref={form}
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
              component && part
                ? "Viewed component: " + partDetail(part, component)?.name
                : "",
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
            ...(model === "HDJ80" || model === "HDJ81"
              ? { frameFamily: model }
              : model
                ? { modelCode: model }
                : {}),
            modifications: [],
          });
          if (truck) garage.link(session.vehicle.id);
          await api.answer(session.id, "complaint-category", symptoms[symptom]);
          if (symptom === noStart) {
            await api.answer(session.id, "cranking-speed", "normal");
            await api.answer(session.id, "does-it-start", "never-starts");
          }
          router.push(
            "/diagnose/" + session.id + (part ? "?assembly=" + part : ""),
          );
        } catch {
          setBusy(false);
          setError("Could not start the case. Check the API connection.");
        }
      }}
    >
      <h3>
        <Stethoscope size={18} />
        Start a diagnosis
      </h3>
      {!visual && (
        <button
          className={styles.symptom}
          type="button"
          disabled={garage.loading}
          aria-pressed={symptom === noStart}
          onClick={() => setSymptom(noStart)}
        >
          Cranks but won’t start <ArrowRight size={14} />
        </button>
      )}
      <label>
        Vehicle model
        <select
          disabled={garage.loading || !!truck}
          value={model}
          onChange={(e) => setModel(e.target.value)}
        >
          <option value="">80 Series · unconfirmed</option>
          <option>HDJ80</option>
          <option>HDJ81</option>
          <option>HDJ81V</option>
        </select>
      </label>
      {truck && (
        <label>
          <input
            type="checkbox"
            required
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
          />{" "}
          Confirm 1HD-T and link this case to {truck.name}. The frame family and
          engine go with the complaint.{" "}
          {garage.cloud
            ? "This case will be saved in your private garage."
            : "Your records stay in this browser."}
        </label>
      )}
      <label>
        Observed symptom
        <select
          required
          disabled={garage.loading}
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
          disabled={garage.loading}
          rows={2}
          maxLength={1800}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="What changed, and when?"
        />
      </label>
      <p>
        {symptom === noStart
          ? "Start a 3D inspection using RM172E, EM-6 and EM-7. Only choose this if it turns over at normal speed and never fires. If unsure, select Will not start."
          : !symptom ||
              ["Hard to start", "Will not start", "Smoke"].includes(symptom)
            ? "The interview checks starting and smoke symptoms."
            : "This symptom can be recorded for handoff. Guided tests cover starting and smoke only."}
      </p>
      <button
        disabled={garage.blocked || busy || (!!truck && !confirmed)}
        className={styles.primary}
      >
        {busy
          ? "Opening…"
          : symptom === noStart
            ? "Start visual diagnosis"
            : "Diagnose " + (model || "80 Series") + " · 1HD-T"}
        <ArrowRight size={16} />
      </button>
      <a href="/identify">Use another vehicle</a>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
export function Explorer(props: {
  initialNoStart?: boolean;
  renderMark?: (target: string) => ReactNode;
  session?: DiagnosticSession;
  children?: ReactNode;
  initial?: Part | null;
  openAssembly?: boolean;
  initialOntology?: boolean;
  initialDrive?:
    boolean | "metering" | "governor" | "boost" | "timer" | "running" | "cold";
  initialWorkspace?: boolean;
  initialMeter?: boolean;
  initialMotion?: string;
  initialPractice?: boolean;
  initialComponent?: string | null;
  startAssembled?: boolean;
  startSection?: boolean;
  initialCylinder?: number;
  initialSubset?: string;
  initialBody?: string;
  initialPanel?: string;
  initialSide?: string;
  initialElevation?: string;
}) {
  return (
    <GarageProvider>
      <VehicleMap
        {...props}
        renderCase={
          props.session
            ? undefined
            : (part, component, garage) => (
                <StartCase
                  key={
                    (garage.record?.id ?? "generic") +
                    String(props.initialNoStart)
                  }
                  visual={props.initialNoStart}
                  garage={garage}
                  part={part}
                  component={component}
                />
              )
        }
      />
    </GarageProvider>
  );
}

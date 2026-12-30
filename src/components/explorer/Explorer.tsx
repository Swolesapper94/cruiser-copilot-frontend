"use client";
import { useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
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
  const recordOnly = !!symptom &&
    !["hard-start", "wont-start", "smoke"].includes(symptoms[symptom]);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (truck?.engine && truck.engine.toUpperCase() !== "1HD-T")
    return (
      <p className={styles.prompt}>
        Fuel diagnosis requires a 1HD-T. You can still browse the truck and record its history.{" "}
        <a href="/identify">Identify another vehicle</a>
      </p>
    );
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
          ? "Use only for normal cranking with no ignition. If unsure, select Will not start. RM172E · EM-6–7."
          : recordOnly
            ? "Save this symptom for a shop. No guided checks are available for it."
            : "Guided checks cover starting and smoke. Other symptoms can be saved for a shop."}
      </p>
      <button
        disabled={garage.blocked || busy || (!!truck && !confirmed)}
        className={styles.primary}
      >
        {busy
          ? "Opening…"
          : symptom === noStart
            ? "Start visual diagnosis"
            : recordOnly
              ? "Record symptom · 1HD-T"
              : "Diagnose " + (model || "80 Series") + " · 1HD-T"}
        <ArrowRight size={16} />
      </button>
      <a href="/identify">Identify another vehicle</a>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
export function Explorer(props: {
  initialNoStart?: boolean;
  initialWork?: boolean;
  initialBuild?: boolean;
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
  initialConfiguration?: string;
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

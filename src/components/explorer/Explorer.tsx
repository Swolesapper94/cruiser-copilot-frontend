"use client";
import { useState, type ReactNode } from "react";
import { ArrowRight, Stethoscope } from "lucide-react";
import { parts, type Part } from "./parts";
import { partDetail } from "./graph";
import { VehicleMap } from "./VehicleMap";
import styles from "./explorer.module.css";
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
  component: string | null;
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
      <h3>
        <Stethoscope size={18} />
        Start a diagnosis
      </h3>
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
export function Explorer(props: {
  children?: ReactNode;
  initial?: Part | null;
  openAssembly?: boolean;
  initialComponent?: string | null;
}) {
  return (
    <VehicleMap
      {...props}
      renderCase={(part, component) => (
        <StartCase part={part} component={component} />
      )}
    />
  );
}

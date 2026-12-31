"use client";
import { useRef, useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { parts, type Part } from "./parts";
import { partDetail } from "./graph";
import { GarageProvider } from "../repair/GarageControls";
import { VehicleMap } from "./VehicleMap";
import styles from "./explorer.module.css";
import { useRouter } from "next/navigation";
import type { Garage } from "../records/useGarage";
import type { DiagnosticSession } from "../../types";
import { ActiveTruck, RelatedHistory } from "../records/CaseContext";
import { startGarageCase } from "../records/startGarageCase";
import { api } from "@/lib/client/api";

const noStart = "Cranks normally but won’t start";
const guided = (category:string) => ["hard-start", "wont-start", "smoke"].includes(category);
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
  part: viewedPart,
  component: viewedComponent,
}: {
  visual?: boolean;
  garage: Garage;
  part: Part | null;
  component: string | null;
}) {
  const truck = garage.record;
  const fromGarage = !!(garage.privateCase && truck);
  const needsConfirmation = !!truck && (!fromGarage || !truck.engine);
  const submitting = useRef(false);
  const [model, setModel] = useState(truck?.family ?? "");
  const [confirmed, setConfirmed] = useState(false);
  const router = useRouter();
  const [symptom, setSymptom] = useState(visual ? noStart : "");
  const recordOnly =
    !!symptom &&
    !guided(symptoms[symptom]);
  const [notes, setNotes] = useState("");
  // Browsing must never reassign a pending complaint to another component.
  const [pinned, pin] = useState<{part:Part|null;component:string|null}>();
  const viewed = {part:viewedPart,component:viewedComponent};
  const {part,component} = pinned ?? viewed;
  function place(p: Part | null, id: string | null) {
    return p ? [parts[p][1], partDetail(p,id)?.name].filter(Boolean).join(" / ") : "Whole truck";
  }
  function keepLocation() { if (!pinned) pin(viewed); }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (garage.error || (garage.blocked && !garage.loading))
    return (
      <p role="alert" className={styles.prompt}>
        Check Garage access before starting a case.
      </p>
    );
  if (truck?.engine && truck.engine.toUpperCase() !== "1HD-T")
    return (
      <div className={styles.start}>
        {fromGarage && (
          <ActiveTruck garage={garage} busy={busy} onError={setError} />
        )}
        <p className={styles.prompt}>
          Fuel diagnosis requires a 1HD-T. You can still browse the truck and
          record its history.
        </p>
        <a href="/identify?another=1">Identify another vehicle</a>
        {error && <p role="alert">{error}</p>}
      </div>
    );
  return (
    <form
      className={styles.start}
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          busy ||
          submitting.current ||
          garage.blocked ||
          (needsConfirmation && !confirmed)
        )
          return;
        submitting.current = true;
        setBusy(true);
        setError("");
        try {
          const complaint = [
            symptom,
            part ? "Selected area: " + parts[part][1] : "",
            component && part
              ? "Viewed component: " + partDetail(part, component)?.name
              : "",
            notes.trim(),
          ]
            .filter(Boolean)
            .join(" · ");
          const answers: [string, string][] = [
            ["complaint-category", symptoms[symptom]],
          ];
          if (symptom === noStart)
            answers.push(
              ["cranking-speed", "normal"],
              ["does-it-start", "never-starts"],
            );
          let id: string;
          if (fromGarage) {
            const session = await startGarageCase(
              garage,
              complaint,
              confirmed,
              answers,
            );
            id = session.id;
          } else {
            const { session } = await api.createSession(complaint);
            id = session.id;
            await api.patchVehicle(id, {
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
            if (truck) await garage.link(session.vehicle.id);
            for (const [question, value] of answers)
              await api.answer(id, question, value);
          }
          router.push("/diagnose/" + id + (part ? "?assembly=" + part : ""));
        } catch {
          submitting.current = false;
          setBusy(false);
          setError(
            fromGarage
              ? "Case link not confirmed. Review saved cases and the active vehicle in Garage before retrying."
              : "Could not start the case. Check the API connection.",
          );
        }
      }}
    >
      {fromGarage ? (
        <ActiveTruck garage={garage} busy={busy} onError={setError} />
      ) : (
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
      )}
      {truck && needsConfirmation && (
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
          disabled={garage.loading || busy}
          value={symptom}
          onChange={(e) => { keepLocation(); setSymptom(e.target.value); }}
        >
          <option value="" disabled>
            Choose a symptom
          </option>
          {[true,false].map(hasGuide=><optgroup key={String(hasGuide)} label={hasGuide?"Guided checks":"Record for a shop"}>
            {Object.keys(symptoms).filter(s=>guided(symptoms[s])===hasGuide).map(s=><option key={s}>{s}</option>)}
          </optgroup>)}
        </select>
      </label>
      {symptom==="Will not start" && <div className={styles.caseTarget}>
        <strong>Does the engine crank normally?</strong>
        <button type="button" disabled={busy} onClick={()=>setSymptom(noStart)}>Yes, it cranks normally</button>
        <span>If no or unsure, continue without recording normal cranking.</span>
      </div>}
      <label>
        Observations
        <textarea
          disabled={garage.loading || busy}
          rows={2}
          maxLength={1800}
          value={notes}
          onChange={(e) => { keepLocation(); setNotes(e.target.value); }}
          placeholder="What changed, and when?"
        />
      </label>
      <div className={styles.caseTarget} aria-label="Case location" role="group">
        {symptom && <span>{truck?.name || model || "80 Series · unconfirmed"} · 1HD-T · {symptom}</span>}
        <strong>Related location · {place(part,component)}</strong>
        {pinned && (part !== viewedPart || component !== viewedComponent) && viewedPart &&
          <button type="button" disabled={busy} onClick={()=>pin(viewed)}>Use {place(viewedPart,viewedComponent)} instead</button>}
        {part && <button type="button" disabled={busy} onClick={()=>pin({part:null,component:null})}>Use whole truck</button>}
      </div>
      <p>
        {symptom === noStart
          ? "Use only for normal cranking with no ignition. If unsure, select Will not start. RM172E · EM-6–7."
          : recordOnly
            ? "Save this symptom for a shop. No guided checks are available for it."
            : "Guided checks cover starting and smoke. Other symptoms can be saved for a shop."}
      </p>
      <button
        disabled={
          garage.blocked ||
          busy ||
          (needsConfirmation && !confirmed) ||
          (fromGarage && garage.sync !== "saved")
        }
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
      {fromGarage && (
        <>
          <p>
            {garage.sync === "saved"
              ? "Saves a private case for " + truck.name + "."
              : garage.sync === "saving"
                ? "Saving Garage changes…"
                : "Resolve Garage sync before starting a case."}
          </p>
          <RelatedHistory
            garage={garage}
            category={symptoms[symptom]}
            part={part ?? undefined}
          />
        </>
      )}
      <a href="/identify?another=1">Identify another vehicle</a>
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
                    String(props.initialNoStart) +
                    (garage.privateCase ? ":signed" : ":local")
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

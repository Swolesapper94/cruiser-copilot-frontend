"use client";

import { BatteryCharging, Cable, Network, ScanLine } from "lucide-react";
import type { Profile } from "./fuelBook";
import type { Run } from "./instrumentSignals";
import { instrumentCase } from "./clusterSignals";
import { ClusterFace } from "./ClusterFace";
import s from "./referenceLab.module.css";

export function ClusterPanel({
  profile,
  id,
  choose,
  run,
  inspect,
  explore,
  trace,
}: {
  profile: Profile;
  id: string;
  choose: (id: string) => void;
  run: Run;
  inspect: (key: string) => void;
  explore: (key: string) => void;
  trace: (part: string, branch: string) => void;
}) {
  const reading = instrumentCase(profile, run, id);
  if (!reading)
    return (
      <p>
        Cluster comparison needs the diesel tachometer layout and an engine run
        outside the pump stand.
      </p>
    );
  const { selected, path, charge, oil, coolant } = reading;
  return (
    <section className={s.cluster} aria-label="Engine-linked cluster">
      <div className={s.cap}>
        <strong>Combination meter</strong>
        <small>Training face</small>
      </div>
      <ClusterFace reading={reading} inspect={inspect} />
      <div className={s.outputs} aria-live="polite">
        <span data-lit={charge === "On"}>
          <BatteryCharging size={14} />
          Charge lamp · {charge}
        </span>
        <span>
          {oil
            ? "Oil · " + oil
            : coolant
              ? "Temp · " + coolant
              : "Senders · unknown"}
        </span>
      </div>
      <select
        aria-label="Cluster exercise"
        value={selected.id}
        onChange={(e) => choose(e.target.value)}
      >
        {reading.cases.map((c) => (
          <option value={c.id} key={c.id}>
            {c.label}
          </option>
        ))}
      </select>
      <p>{selected.note}</p>
      <div className={s.links}>
        <button onClick={() => trace(selected.part, path.id)}>
          <Cable size={14} />
          Trace
        </button>
        <button onClick={() => explore(selected.part)}>
          <Network size={14} />
          Links
        </button>
        <button onClick={() => inspect(selected.part)}>
          <ScanLine size={14} />
          Part
        </button>
      </div>
      <small>
        {path.sources[0].manual} ·{" "}
        {path.sources.map((x) => x.printedPage).join(" / ")}
        {charge !== "Unknown" && selected.id !== "lamp" ? " · RM172E CH-6" : ""}
      </small>
      <p>
        Symbolic scale. Receiver checks are separate key-on examples. Pausing
        playback does not switch off the engine.
      </p>
    </section>
  );
}

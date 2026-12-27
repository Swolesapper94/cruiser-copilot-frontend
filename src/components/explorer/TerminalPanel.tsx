import { useState } from "react";
import { ArrowRight, Box, Network } from "lucide-react";
import { checks, type Profile } from "./fuelBook";
import { terminalPaths } from "./circuitData";
import { destination } from "./graph";
import s from "./wiring.module.css";

export function TerminalPanel({ branch, profile, target, cloud, inspect, explore }: {
  branch: string;
  profile: Profile;
  target: string;
  cloud: boolean;
  inspect: (target: string) => void;
  explore: (target: string) => void;
}) {
  const paths = terminalPaths(profile, branch);
  const [selection, choose] = useState("");
  const [index, focus] = useState<number>();
  const path = paths.find((p) => p.id === selection) ?? paths[0];
  if (!path) return null;
  const point = (index === undefined ? undefined : path.points[index]) ??
    path.points.find((p) => p.target === target) ?? path.points[0];
  const check = checks[path.check];
  return (
    <details className={s.terminals}>
      <summary>Terminals &amp; checks · {paths.length} references</summary>
      <label>
        <span>Inspect a connection</span>
        <select aria-label="Terminal reference" value={path.id}
          onChange={(e) => { choose(e.target.value); focus(undefined); }}>
          {paths.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      <p>{path.kind} · {path.applicable.label} · {path.applicable.pending ? "Equipment unknown" : "Comparison only"}</p>
      <div className={s.points} role="group" aria-label="Terminal points">
        {path.points.map((p, i) => (
          <button type="button" key={i} aria-pressed={p === point} onClick={() => focus(i)}>
            <b>{p.mark}</b> {p.label}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <strong>{destination(point.target).name} · {point.mark}</strong>
        <p>{path.note}</p>
        <div className={s.actions}>
          <button type="button" onClick={() => inspect(point.target)}><Box size={16}/> Locate in 3D <ArrowRight size={14}/></button>
          <button type="button" onClick={() => explore(point.target)}><Network size={16}/> Terminal ontology</button>
        </div>
      </div>
      {check && <p><b>{check.name}</b> · {check.observe} {check.caution}</p>}
      <div className={s.pages}>
        {path.sources.map(({manual, printedPage, pdfPage}) => {
          const file = manual === "RM172E" ? "engine" : manual === "RM184E" ? "chassis" : "";
          const label = manual + " " + printedPage + " · PDF " + pdfPage;
          return cloud && file
            ? <a key={label} href={"/api/garage/files/" + file + "#page=" + pdfPage}
                target="_blank" rel="noreferrer">{label}</a>
            : <span key={label}>{label}</span>;
        })}
      </div>
      <p>Functional labels only. Japanese connector faces, splice IDs and ground locations need matched evidence. Never bridge a relay or interlock.</p>
    </details>
  );
}

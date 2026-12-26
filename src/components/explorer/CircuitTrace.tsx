import { useState } from "react";
import { ChevronLeft, ChevronRight, Cable } from "lucide-react";
import { connections, destination, systems } from "./graph";
import { electrical, circuitRoutes, type Profile } from "./fuelBook";
import type { Follow } from "./Connections";
import styles from "./explorer.module.css";

// A trace is a walkthrough of actual graph edges. A change in the comparison
// profile invalidates any path that now contains a conflicting component.
export function CircuitTrace({
  target,
  profile,
  follow,
}: {
  target: string;
  profile: Profile;
  follow: Follow;
}) {
  const [name, choose] = useState("");
  const paths = circuitRoutes(profile);
  const route = paths.find((r) => r.name === name && r.parts.includes(target));
  if (!electrical(target) && !route) return null;
  const index = route?.parts.indexOf(target) ?? -1;
  const point = (next: string) => {
    const { assembly, id } = destination(next);
    follow(assembly, id);
  };
  const assembly = target.split(".")[0];
  const current = destination(target);
  const step = (offset: number) => {
    const next = route?.parts[index + offset];
    if (!next) return null;
    const d = destination(next);
    const direction = offset < 0 ? "Previous" : "Next";
    const edge = connections(current.assembly, current.id).find(
      (e) => e.target === next,
    );
    return (
      <button
        type="button"
        aria-label={direction + " connection · " + d.name}
        onClick={() => point(next)}
      >
        {offset < 0 ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        <span>
          <small>
            {edge?.relation} · {systems[d.assembly].name}
          </small>
          {d.name}
        </span>
      </button>
    );
  };
  const touches = (parts: string[]) =>
    parts.some((k) => k.startsWith(assembly + "."));
  return (
    <div className={styles.trace}>
      <label className={styles.subassembly}>
        <Cable size={16} /> Trace a circuit
        <select
          value={route?.name ?? ""}
          onChange={(e) => {
            const path = paths.find((r) => r.name === e.target.value);
            choose(path?.name ?? "");
            if (path && !path.parts.includes(target)) point(path.parts[0]);
          }}
        >
          <option value="">Choose a path</option>
          {paths
            .sort((a, b) => Number(touches(b.parts)) - Number(touches(a.parts)))
            .map((r) => (
              <option key={r.name}>{r.name}</option>
            ))}
        </select>
      </label>
      {route && (
        <>
          <div
            className={styles.traceProgress}
            aria-label={"Step " + (index + 1) + " of " + route.parts.length}
          >
            {route.parts.map((node, i) => (
              <button
                type="button"
                key={node}
                title={destination(node).name}
                aria-label={"Step " + (i + 1) + " · " + destination(node).name}
                aria-current={i === index ? "step" : undefined}
                onClick={() => {
                  if (node !== target) point(node);
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>
          {step(-1)}
          {step(1)}
        </>
      )}
    </div>
  );
}

import { useState } from "react";
import { ChevronLeft, ChevronRight, Cable, Route } from "lucide-react";
import { connections, destination, systems } from "./graph";
import {
  electrical,
  coachSystem,
  coachRoutes,
  circuitRoutes,
  type Profile,
} from "./fuelBook";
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
  const [comparison, compare] = useState("");
  const bodyPaths = coachRoutes(profile);
  const body =
    coachSystem(target) ||
    bodyPaths.some((p) => p.name === name && p.parts.includes(target));
  const paths = body ? bodyPaths : circuitRoutes(profile);
  const route = paths.find((r) => r.name === name && r.parts.includes(target));
  if (!electrical(target) && !body && !route) return null;
  const shared = (other: string[]) =>
    route?.parts.filter((part) => other.includes(part)) ?? [];
  const related = route
    ? paths
        .filter((p) => p !== route && shared(p.parts).length > 0)
        .sort((a, b) => shared(b.parts).length - shared(a.parts).length)
    : [];
  const second = related.find((p) => p.name === comparison);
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
        {body ? <Route size={16} /> : <Cable size={16} />}{" "}
        {body ? "Trace a body path" : "Trace a circuit"}
        <select
          value={route?.name ?? ""}
          onChange={(e) => {
            const path = paths.find((r) => r.name === e.target.value);
            compare("");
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
          {related.length > 0 && (
            <>
              <label className={styles.subassembly}>
                Compare shared parts
                <select
                  value={second?.name ?? ""}
                  onChange={(e) => compare(e.target.value)}
                >
                  <option value="">Choose another path</option>
                  {related.map((r) => (
                    <option key={r.name} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
              {second && (
                <div className={styles.shared}>
                  <small>
                    {body
                      ? "Both paths use these parts in the reference model. Check the fitted hardware before assuming a common fault."
                      : "Shared in the reference model. Check actual wiring before assuming a common fault."}
                  </small>
                  {shared(second.parts).map((k) => (
                    <button
                      type="button"
                      key={k}
                      aria-label={"Shared part · " + destination(k).name}
                      aria-pressed={k === target}
                      onClick={() => {
                        if (k !== target) point(k);
                      }}
                    >
                      {destination(k).name}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const common = shared(second.parts);
                      choose(second.name);
                      compare(route.name);
                      if (!common.includes(target)) point(common[0]);
                    }}
                  >
                    Follow {second.name} →
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

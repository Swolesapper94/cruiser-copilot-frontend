"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  ChevronRight,
  ChevronLeft,
  Flag,
  ListChecks,
  LockKeyhole,
} from "lucide-react";
import {
  GarageProvider,
  GarageBar,
  useGarage,
  useGarageCommands,
} from "../repair/GarageControls";
import { serviceOperations, type ServiceReview } from "../explorer/servicePlan";
import type { Draft } from "../explorer/sourcing";
import type { Finding } from "./ServicePlanner";
import s from "./catalog.module.css";
import t from "./technician.module.css";

type Task = ServiceReview["tasks"][number];
type Row = Draft["sites"][number];
type Stage = { name: string; tasks: Task[] };

// Group adjacent tasks for navigation. Never reorder prerequisites, infer
// an opening, or combine distinct verification steps in the service graph.
function stageName(task: Task) {
  if (task.id.startsWith("injectors.holder@")) return "Holder positions";
  switch (task.id) {
    case "access":
    case "return":
      return "Shared access";
    case "drain":
    case "element":
    case "switch":
      return "Filter and switch";
    case "cold":
    case "pump-access":
    case "pipes":
      return "Pump access";
    case "radiator-fit":
    case "cooler-route":
      return "Cooling connections";
    default:
      return task.title;
  }
}
export function stagesFor(plan: ServiceReview) {
  const stages: Stage[] = [];
  for (const task of plan.tasks) {
    const name = stageName(task);
    const last = stages.at(-1);
    if (last && last.name === name && last.tasks[0].family === task.family)
      last.tasks.push(task);
    else stages.push({ name, tasks: [task] });
  }
  return stages;
}

function StageControls({
  text,
  move,
  children,
}: {
  text: string;
  move: (delta: number) => boolean;
  children: ReactNode;
}) {
  const api = useGarage();
  useGarageCommands("stage", (cmd) => {
    if (cmd === "next stage" || cmd === "next step") return move(1);
    if (cmd === "previous stage" || cmd === "previous step") return move(-1);
    if (cmd === "read stage" || cmd === "read step") {
      api?.read(text);
      return true;
    }
    return false;
  });
  return (
    <div className={t.inner} data-gloves={api?.gloves}>
      <div className={t.title}>
        <strong>
          <ListChecks size={18} /> Stage review
        </strong>
        <GarageBar compact stages readStep={text} />
      </div>
      {children}
    </div>
  );
}

type Props = {
  plan: ServiceReview;
  draft: Draft;
  active: boolean;
  finding?: Finding;
  review: (id: string) => void;
  show: (id: string) => void;
  link: (target: string) => ReactNode;
};

export function Technician({
  plan,
  draft,
  active,
  finding,
  review,
  show,
  link,
}: Props) {
  const [selected, pick] = useState("");
  const [flags, save] = useState<string[]>([]);
  const [position, locate] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const stages = stagesFor(plan);
  const index = Math.max(
    0,
    stages.findIndex((stage) =>
      stage.tasks.some((task) => task.id === selected),
    ),
  );
  const stage = stages[index];
  const sites = draft.sites;
  // Flags are private, visit-local reminders, never mechanic decisions.
  // Removed or reconfigured sites must not resurrect an old reminder.
  const scope = (r: Row) =>
    JSON.stringify([
      r.id,
      r.slot.rule,
      r.equipment,
      r.review?.scope,
      r.review?.revision,
    ]);
  const flagged = sites.filter((row) => flags.includes(scope(row)));
  if (flagged.length !== flags.length) save(flagged.map(scope));
  if (selected && !plan.tasks.some((task) => task.id === selected)) pick("");
  const rows = sites.filter((row) =>
    stage?.tasks.some((task) => row.slot.owners.includes(task.id)),
  );
  if (position && !rows.some((row) => scope(row) === position)) locate("");
  if (!active || !stage) return null;
  const family = stage.tasks[0].family;
  const issues = Object.values(plan.holds).filter((h) => h.family === family);
  const stepTitles = stage.tasks.map((task) => task.title);
  const tools = [
    ...new Set(
      stage.tasks.flatMap((task) => [...task.tools, ...task.materials]),
    ),
  ];
  const text = [
    "Planning only. Service locked.",
    ...stepTitles,
    ...issues.map((i) => i.reason),
  ].join(" ");
  const choose = (i: number) => {
    if (!stages[i]) return false;
    pick(stages[i].tasks[0].id);
    top.current?.scrollIntoView({ block: "nearest" });
    return true;
  };
  const currentRow = rows.find((r) => scope(r) === position);
  function siteRow(row: Row) {
    const name = row.slot.title + " · " + row.slot.place;
    const key = scope(row);
    const marked = flags.includes(key);
    return (
      <div key={key} className={t.row}>
        <div>
          <strong>{name}</strong>
          <small>{row.slot.rule}</small>
          <small>{row.slot.refs.join(" · ")}</small>
          {row.note && <small className={t.caution}>{row.note}</small>}
        </div>
        <div className={t.actions}>
          {row.review && (
            <button
              aria-label={"Review " + name}
              onClick={() => review(row.id)}
            >
              Review
            </button>
          )}
          <button
            aria-label={(marked ? "Unflag " : "Flag ") + name}
            aria-pressed={marked}
            onClick={() =>
              save(marked ? flags.filter((v) => v !== key) : [...flags, key])
            }
          >
            <Flag size={16} />
            {marked ? "Flagged" : "Flag"}
          </button>
        </div>
      </div>
    );
  }
  return (
    <section
      aria-label="Technician workflow"
      className={s.card + " " + t.stages}
    >
      <GarageProvider>
        <StageControls move={(n) => choose(index + n)} text={text}>
          <div ref={top} className={t.controls}>
            <button
              aria-label="Previous stage"
              disabled={!index}
              onClick={() => choose(index - 1)}
            >
              <ChevronLeft />
            </button>
            <select
              aria-label="Work stage"
              value={index}
              onChange={(e) => choose(Number(e.target.value))}
            >
              {stages.map((item, i) => (
                <option key={item.tasks[0].id} value={i}>
                  {i + 1} / {stages.length} · {item.name}
                </option>
              ))}
            </select>
            <button
              aria-label="Next stage"
              disabled={index === stages.length - 1}
              onClick={() => choose(index + 1)}
            >
              <ChevronRight />
            </button>
          </div>
          <div className={t.lock}>
            <LockKeyhole size={16} />
            <span>
              Planning only. Service, calibration and ordering locked.
            </span>
          </div>
          <div key={stage.tasks[0].id} className={t.content}>
            <small>
              {serviceOperations[family].name} ·{" "}
              {serviceOperations[family].intent}
            </small>
            {family === "filter" && (
              <small>
                Head · {plan.configuration.head} · Transfer ·{" "}
                {plan.configuration.transfer}. Review options in Scope.
              </small>
            )}
            {stage.tasks.map((task) => (
              <div key={task.id} className={t.task}>
                <button onClick={() => show(task.id)}>
                  {task.title}
                  <ChevronRight size={16} />
                </button>
                {task.parents.length > 0 && (
                  <small>
                    Requires{" "}
                    {task.parents
                      .map(
                        (id) =>
                          plan.tasks.find((t) => t.id === id)?.title ?? id,
                      )
                      .join(", ")}
                  </small>
                )}
                <small>{task.sources.join(" · ")}</small>
              </div>
            ))}
            {tools.length > 0 && (
              <p>Tools and materials · {tools.join(" · ")}</p>
            )}
            {issues.length > 0 && (
              <details className={s.warn}>
                <summary>Open checks · {issues.length}</summary>
                {issues.map((h) => (
                  <p key={h.reason}>{h.reason}</p>
                ))}
              </details>
            )}
            {family === "radiator" && (
              <p className={s.warn}>
                Removal pages and actual cooler routing required. Never open a
                hot cooling system.
              </p>
            )}
            {family === "intercooler" && (
              <p className={s.warn}>
                Proposed only. Obtain the applicable kit instructions and verify
                clearances.
              </p>
            )}
            {family === "pump" &&
              finding?.repair &&
              stage.tasks.some((task) => task.id === "timing-before") && (
                <div>
                  {finding.repair.blocked && (
                    <p className={s.warn}>{finding.repair.blocked}</p>
                  )}
                  <a
                    href={
                      "/repair/" +
                      encodeURIComponent(finding.repair.id) +
                      "?sessionId=" +
                      encodeURIComponent(finding.sessionId)
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    View case timing guide · {finding.repair.completed}/
                    {finding.repair.total}
                  </a>
                </div>
              )}
            {!!rows.length && (
              <details>
                <summary>Positions and exceptions · {rows.length}</summary>
                <p>
                  Flag exceptions only. Each decision still needs its own
                  evidence.
                </p>
                {rows.length > 1 && (
                  <select
                    aria-label="Find position"
                    value={currentRow?.id ?? ""}
                    onChange={(e) => {
                      const row = rows.find((r) => r.id === e.target.value);
                      locate(row ? scope(row) : "");
                    }}
                  >
                    <option value="">All positions</option>
                    {rows.map((row) => (
                      <option key={row.id} value={row.id}>
                        {row.slot.place} · {row.slot.title}
                      </option>
                    ))}
                  </select>
                )}
                {(currentRow ? [currentRow] : rows).map(siteRow)}
              </details>
            )}
            <details>
              <summary>Locate in 3D</summary>
              <div className={s.bar}>
                {[...new Set(stage.tasks.flatMap((task) => task.targets))].map(
                  link,
                )}
              </div>
            </details>
          </div>
          {flagged.length > 0 && (
            <details>
              <summary>Visit follow-ups · {flagged.length}</summary>
              {flagged.map(siteRow)}
            </details>
          )}
          <small>Factory reference · {plan.baseline}</small>
          <small>
            Stage navigation never completes a repair. Flags stay in this draft
            and clear on reload.
          </small>
        </StageControls>
      </GarageProvider>
    </section>
  );
}

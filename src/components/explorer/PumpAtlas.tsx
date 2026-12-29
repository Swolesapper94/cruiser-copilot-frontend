import { useRef, useState } from "react";
import type {
  PumpDiagnostics,
  PumpFact,
  PumpPage,
  PumpMode,
} from "../../types/pump";
import { pumpIds, pumpParts, partNumber, type PumpId } from "./pumpParts";
import { pumpRows, type Profile } from "./fuelBook";
import { context, reading, readPumpBook } from "./pumpBook";
import s from "./atlas.module.css";

const roles = {
  direct: "Direct check",
  effect: "Downstream effect",
  alternative: "Alternative cause",
  context: "Related reference",
};
const setting = {
  vehicle: "On vehicle",
  inspection: "Bench inspection",
  stand: "Test stand",
};
function Pages({ pages }: { pages: PumpPage[] }) {
  return (
    <div className={s.pages}>
      {pages.map((p) => (
        <span key={p.printedPage}>
          {p.printedPage} · PDF {p.pdfPage}
        </span>
      ))}
    </div>
  );
}

type Reference = { graph: PumpDiagnostics; facts: PumpFact[] };
function Check({
  id,
  graph: g,
  facts,
  expanded = false,
  role,
  standalone = false,
}: {
  id: string;
  expanded?: boolean;
  role?: keyof typeof roles;
  standalone?: boolean;
} & Reference) {
  const check = g.checks[id];
  const warnings = g.warnings.filter((w) => w.check === id);
  const rows = facts
    .filter((row) => row.check === id)
    .sort((a, b) => Number(a.unit === "N·m") - Number(b.unit === "N·m"));
  const body = (
    <div className={s.inside}>
      <div className={s.tool}>{[check.tool, ...check.units].join(" · ")}</div>
      <p>{check.observe}</p>
      <p>{check.caution}</p>
      {warnings.map((w) => (
        <div key={w.issue} className={s.warn}>
          <b>Source discrepancy</b> · {w.issue}
          <Pages pages={w.sources} />
        </div>
      ))}
      <div className={s.safety}>{g.settings[check.setting]}</div>
      {check.prerequisites.map((dep) => (
        <Check key={dep} id={dep} graph={g} facts={facts} />
      ))}
      {rows.length > 0 && (
        <div className={s.rows}>
          <h4>Manual data · Unmatched</h4>
          {rows.map((f) => (
            <div key={f.id} className={s.row}>
              <div>
                <strong>{f.quantity}</strong>
                <span>{f.sources.join(" / ")}</span>
              </div>
              <b>{reading(f)}</b>
              <small>{context(f)}</small>
            </div>
          ))}
        </div>
      )}
      {check.relatedTests.length > 0 && (
        <p>Case tests · {check.relatedTests.map((t) => t.name).join(" · ")}</p>
      )}
      <Pages pages={check.sources} />
    </div>
  );
  if (standalone) return <div className={s.standalone}>{body}</div>;
  return (
    <details open={expanded} className={s.check}>
      <summary>
        <span>
          {check.name}
          {role && <small className={s.role}>{roles[role]}</small>}
        </span>
        <small>
          {setting[check.setting]}
          {warnings.length > 0 && <em>Review</em>}
        </small>
      </summary>
      {body}
    </details>
  );
}
function Mode({
  mode: m,
  graph: g,
  facts,
  pick,
}: { mode: PumpMode; pick?: (id: PumpId) => void } & Reference) {
  const group = m.group as PumpId;
  return (
    <>
      <div className={s.meta}>
        <h4>
          {partNumber(group)} / {pumpParts[group]} · {m.part}
        </h4>
        {pick && <button onClick={() => pick(group)}>Show in 3D</button>}
      </div>
      <h2>{m.name}</h2>
      <p>{m.observations.map((o) => g.symptoms[o]).join(" · ")}</p>
      {m.option && <p className={s.warn}>Only where fitted · {m.option}</p>}
      <div className={s.evidence}>
        <section>
          <h4>What supports it</h4>
          {m.supports}
        </section>
        <section>
          <h4>What else fits</h4>
          {m.alternative}
        </section>
      </div>
      {!!m.sites?.length && (
        <p>
          FU-41 · Record each outlet separately (
          {m.sites.map((s) => s.site).join(", ")}). Letters identify physical
          positions on the head.
        </p>
      )}
      <h3>Diagnostic checks</h3>
      {m.checks.map((id, i) => (
        <Check
          id={id}
          graph={g}
          facts={facts}
          key={id}
          role={m.checkRoles?.[id]}
          expanded={i === 0}
        />
      ))}
      <div className={s.foot}>
        <b>Component map</b> ·{" "}
        {[m.topic.system, m.topic.component, m.topic.hypothesis, m.id]
          .filter(Boolean)
          .join(" / ")}
        <p>
          The failure links and interpretation are workshop hypotheses. They do
          not score the case.
        </p>
        {m.branches.length > 0 && (
          <>
            Related Toyota troubleshooting branches
            <Pages pages={m.branches} />
          </>
        )}
      </div>
    </>
  );
}
type Props = {
  graph: PumpDiagnostics;
  initial?: PumpId | null;
  initialFacts?: PumpFact[];
  profile?: Profile;
  initialMode?: string;
  onPick?: (id: PumpId) => void;
  onClose?: () => void;
};
export function PumpAtlas({
  graph: g,
  initial,
  initialFacts,
  profile,
  initialMode,
  onPick,
  onClose,
}: Props) {
  const [group, setGroup] = useState<string>(initial ?? "");
  const [symptom, setSymptom] = useState("");
  const [query, setQuery] = useState("");
  const [chosen, choose] = useState(initialMode ?? "");
  const [tests, setTests] = useState(false);
  const [allFacts, setFacts] = useState<PumpFact[]>(initialFacts ?? []);
  const facts = profile ? pumpRows(profile, allFacts) : allFacts;
  const [error, setError] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const search = query.toLowerCase().trim();
  const matching = g.modes.filter(
    (m) =>
      (!profile || m.id !== "pcs-link") &&
      (!group || m.group === group) &&
      (!symptom || m.observations.includes(symptom)),
  );
  const relevant = new Set(
    matching.flatMap((m) =>
      m.checks.flatMap((id) => [id, ...g.checks[id].prerequisites]),
    ),
  );
  const checkText = (id: string) =>
    [
      id,
      g.checks[id].name,
      g.checks[id].tool,
      ...g.checks[id].units,
      ...g.checks[id].sources.map((p) => p.printedPage),
      ...g.checks[id].relatedTests.map((t) => t.name),
      ...facts
        .filter((f) => f.check === id)
        .map((f) => f.quantity + " " + f.scope),
    ].join(" ");
  const hits = tests
    ? Object.entries(g.checks)
        .filter(
          ([id]) =>
            relevant.has(id) && checkText(id).toLowerCase().includes(search),
        )
        .map(([id, c]) => ({
          id,
          name: c.name,
          subtitle: setting[c.setting] + " · " + c.sources[0].printedPage,
        }))
    : matching
        .filter((m) =>
          [
            m.id,
            m.name,
            m.option,
            m.part,
            m.topic.component,
            pumpParts[m.group as PumpId],
            ...m.observations.map((o) => g.symptoms[o]),
            ...m.checks.map(checkText),
          ]
            .join(" ")
            .toLowerCase()
            .includes(search),
        )
        .map((m) => ({
          id: m.id,
          name: m.name,
          subtitle: partNumber(m.group as PumpId) + " · " + m.part,
        }));
  const selected = hits.find((h) => h.id === chosen) ?? hits[0];
  const mode = !tests && g.modes.find((m) => m.id === selected?.id);
  function clear() {
    setGroup("");
    setSymptom("");
    setQuery("");
    choose("");
  }
  function changeView(next: boolean) {
    setTests(next);
    setQuery("");
    choose("");
  }
  return (
    <div className={s.atlas}>
      <header className={s.header}>
        <div>
          <h4>1HD-T / RM172E</h4>
          <strong>Injection pump</strong>
        </div>
        <div className={s.actions}>
          {!initialFacts && (
            <>
              <input
                ref={file}
                type="file"
                hidden
                aria-label="Local reference JSON"
                accept=".json"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  try {
                    if (f.size > 3000000) throw Error();
                    setFacts(readPumpBook(await f.text(), g));
                    setError(false);
                  } catch {
                    setError(true);
                    setFacts([]);
                  }
                }}
              />
              <button
                onClick={() => {
                  if (allFacts.length) setFacts([]);
                  else file.current?.click();
                }}
              >
                {allFacts.length ? "Clear local data" : "Load local JSON"}
              </button>
            </>
          )}
          {onClose && (
            <button
              aria-label="Close pump diagnostics"
              className={s.close}
              onClick={onClose}
            >
              ×
            </button>
          )}
        </div>
      </header>
      <div role="status" className={s.notice}>
        {error
          ? "File rejected. Choose a matching 1HD-T RM172E reference JSON."
          : profile?.engine === "1"
            ? "Engine mismatch. Pump data hidden. Reference only."
            : allFacts.length
              ? facts.length +
                (facts.length !== allFacts.length
                  ? " of " + allFacts.length
                  : "") +
                " local records · Vehicle and pump unverified. Reference only."
              : "Vehicle and pump unverified. Values stay locked for diagnosis. Load a private reference file to browse the tables locally."}
      </div>
      <div className={s.body}>
        <aside className={s.sidebar}>
          <div className={s.filters}>
            <div className={s.tabs}>
              <button aria-pressed={!tests} onClick={() => changeView(false)}>
                Failure modes
              </button>
              <button aria-pressed={tests} onClick={() => changeView(true)}>
                Tests &amp; specs
              </button>
            </div>
            <input
              type="search"
              placeholder="Search parts, tests or pages"
              aria-label="Search pump diagnostics"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                choose("");
              }}
            />
            <div className={s.drop}>
              <select
                aria-label="Pump group"
                value={group}
                onChange={(e) => {
                  setGroup(e.target.value);
                  choose("");
                }}
              >
                <option value="">All components</option>
                {pumpIds.map((id) => (
                  <option value={id} key={id}>
                    {pumpParts[id]}
                  </option>
                ))}
              </select>
              <select
                aria-label="Pump symptom"
                value={symptom}
                onChange={(e) => {
                  setSymptom(e.target.value);
                  choose("");
                }}
              >
                <option value="">All symptoms</option>
                {Object.entries(g.symptoms).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div className={s.meta}>
              <small>
                {hits.length} {tests ? "check" : "mode"}
                {hits.length !== 1 ? "s" : ""}
              </small>
              <button onClick={clear}>Reset filters</button>
            </div>
            {selected && (
              <select
                className={s.compact}
                aria-label="Choose result"
                value={selected.id}
                onChange={(e) => choose(e.target.value)}
              >
                {hits.map((h) => (
                  <option value={h.id} key={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div
            className={s.list}
            key={[tests, group, symptom, query].join(":")}
          >
            {hits.map((h) => (
              <button
                key={h.id}
                aria-pressed={selected.id === h.id}
                onClick={() => choose(h.id)}
              >
                <small>{h.subtitle}</small>
                {h.name}
              </button>
            ))}
          </div>
        </aside>
        <article key={selected?.id} className={s.article}>
          {!selected ? (
            <>
              <h2>No matches</h2>
              <p>Try another symptom or reset the filters.</p>
            </>
          ) : mode ? (
            <Mode mode={mode} graph={g} facts={facts} pick={onPick} />
          ) : (
            <>
              <h4>RM172E · {setting[g.checks[selected.id].setting]}</h4>
              <h2>{selected.name}</h2>
              <Check id={selected.id} graph={g} facts={facts} standalone />
              <h3>Related failure modes</h3>
              {matching
                .filter((m) =>
                  m.checks.some(
                    (id) =>
                      id === selected.id ||
                      g.checks[id].prerequisites.includes(selected.id),
                  ),
                )
                .map((m) => (
                  <button
                    key={m.id}
                    className={s.jump}
                    onClick={() => {
                      changeView(false);
                      choose(m.id);
                    }}
                  >
                    {pumpParts[m.group as PumpId]} · {m.name} →
                  </button>
                ))}
            </>
          )}
        </article>
      </div>
    </div>
  );
}

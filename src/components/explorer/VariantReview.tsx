import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  SlidersHorizontal,
  ClipboardList,
  Box,
  ChevronDown,
  Columns2,
  Search,
  X,
} from "lucide-react";
import { labelOf, type FactoryReference } from "./catalogProfiles";
import {
  TrialAssembly,
  type TrialFocus,
  type TrialViewer,
} from "./TrialAssembly";
import { InspectionChecklist } from "./InspectionChecklist";
import { labels } from "./equipmentLabels";
import { requirements, restriction, type Option } from "./fuelBook";
import fuel from "./fuel.json";
import { systems } from "./graph";
import { parts as assemblies, type Part } from "./parts";
import {
  compareVariants,
  reviewEquipment,
  type DrawingStatus,
} from "./variantComparison";
import s from "./variants.module.css";

type Props = {
  viewer: TrialViewer;
  profiles: FactoryReference[];
  release: string;
  active?: FactoryReference;
  openRegistry: () => void;
  inspect: (p: FactoryReference, alias: string) => void;
};
const filters = {
  different: "Differences",
  shared: "Shared",
  unresolved: "Unresolved",
  excluded: "Excluded",
};
type Target = { alias?: string; side?: "a" | "b"; list?: boolean };
type Filter = keyof typeof filters;
type Row = ReturnType<typeof compareVariants>["rows"][number];

export function VariantReview(props: Props) {
  const [opened, open] = useState(false);
  return (
    <>
      <button
        className={s.trigger}
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          props.openRegistry();
          open(true);
        }}
      >
        <Columns2 size={16} /> Compare factory drawings
      </button>
      {opened && <Comparison {...props} close={() => open(false)} />}
    </>
  );
}

function Comparison({
  viewer,
  profiles,
  release,
  active,
  inspect,
  close,
}: Props & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  const first =
    active ?? profiles.find((p) => p.options.transmission === 0) ?? profiles[0];
  const other =
    profiles.find(
      (p) =>
        p.options.transmission === (first.options.transmission === 1 ? 0 : 1),
    ) ?? profiles.find((p) => p.id !== first.id)!;
  const [pair, setPair] = useState([first.id, other.id]);
  const [category, filter] = useState<Filter>("different");
  const [term, search] = useState("");
  const [target, review] = useState<Target>();
  const check = (alias?: string, side?: "a" | "b", list = false) => {
    dialog.current?.scrollTo(0, 0);
    review({ alias, side, list });
  };
  const [a, b] = pair.map((id) => profiles.find((p) => p.id === id));
  const result = useMemo(
    () => (a && b ? compareVariants(systems, requirements, a, b) : null),
    [a, b],
  );

  function picker(profile: FactoryReference, index: number) {
    return (
      <div className={s.profile}>
        <select
          aria-label={index === 0 ? "Left variant" : "Right variant"}
          value={profile.id}
          onChange={(e) => {
            setPair(pair.map((id, i) => (index === i ? e.target.value : id)));
            review(undefined);
            filter("different");
          }}
        >
          {profiles.map((p) => (
            <option key={p.id} value={p.id} disabled={p.id === pair[1 - index]}>
              {labelOf(p)}
            </option>
          ))}
        </select>
        <strong>
          {profile.model} ·{" "}
          {profile.options.transmission === undefined
            ? "Gearbox unknown"
            : fuel.options.transmission[profile.options.transmission]}{" "}
          <ChevronDown size={16} />
        </strong>
        <span>
          {[
            profile.market ?? "Market unknown",
            profile.trim,
            profile.month ?? "Date unknown",
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </div>
    );
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Compare factory drawings"
      className={s.review}
      onCancel={close}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header>
        <div>
          <span>Land Cruiser 80 · 1HD-T</span>
          <h2>Compare factory drawings</h2>
        </div>
        <button type="button" onClick={close} aria-label="Close comparison">
          <X size={21} />
        </button>
      </header>
      {a && b && result ? (
        <>
          <div className={s.pair}>
            {picker(a, 0)}
            <button
              type="button"
              aria-label="Swap variants"
              onClick={() => setPair([b.id, a.id])}
            >
              <ArrowLeftRight size={18} />
            </button>
            {picker(b, 1)}
          </div>
          {target ? (
            <EquipmentReview
              viewer={viewer}
              key={JSON.stringify([
                release,
                ...[a, b].sort((p, q) => p.id.localeCompare(q.id)),
              ])}
              a={a}
              b={b}
              base={result}
              target={target}
              back={() => {
                review(undefined);
                dialog.current?.scrollTo(0, 0);
              }}
            />
          ) : (
            <>
              <p className={s.note}>
                Reference drawings only. Verify the gearbox code on the plate
                and check fitted parts before ordering.
              </p>
              <div
                className={s.filters}
                role="group"
                aria-label="Drawing filters"
              >
                {(Object.keys(filters) as Filter[]).map(
                  (key) =>
                    (key !== "excluded" || result.counts[key] > 0) && (
                      <button
                        type="button"
                        key={key}
                        aria-pressed={category === key}
                        onClick={() => filter(key)}
                      >
                        <b>{result.counts[key]}</b>
                        {filters[key]}
                      </button>
                    ),
                )}
              </div>
              {category === "unresolved" && result.counts.unresolved > 0 && (
                <div className={s.reviewActions}>
                  <button
                    type="button"
                    className={s.reviewTrigger}
                    onClick={() => check()}
                  >
                    <SlidersHorizontal size={16} /> Review equipment
                  </button>
                  <button
                    type="button"
                    className={s.reviewTrigger}
                    onClick={() => check(undefined, undefined, true)}
                  >
                    <ClipboardList size={16} /> Inspection checklist
                  </button>
                </div>
              )}
              <div className={s.search}>
                <Search size={17} />
                <input
                  type="search"
                  aria-label="Find a drawing"
                  value={term}
                  onChange={(e) => search(e.target.value)}
                  placeholder="Find an assembly or part in this group"
                />
              </div>
              <Drawings
                key={JSON.stringify([pair, category, term])}
                rows={result.rows}
                category={category}
                term={term.trim().toLowerCase()}
                a={a}
                b={b}
                check={check}
                inspect={(profile, alias) => {
                  close();
                  inspect(profile, alias);
                }}
              />
            </>
          )}
        </>
      ) : (
        <p className={s.note} role="status">
          The catalog changed. Reopen to choose current references.
        </p>
      )}
    </dialog>
  );
}

function Drawings({
  rows,
  category,
  term,
  a,
  b,
  ...actionProps
}: {
  rows: Row[];
  category?: Filter;
  term: string;
  a: FactoryReference;
  b: FactoryReference;
} & (
  | {
      check: (alias: string, side: "a" | "b") => void;
      inspect: Props["inspect"];
    }
  | {
      preview: (row: Row, side: "a" | "b") => React.ReactNode;
    }
)) {
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    if (category && row.category !== category) continue;
    const system = systems[row.assembly as keyof typeof systems];
    if (
      term &&
      ![row.name, row.alias, system.name].some((v) =>
        v.toLowerCase().includes(term),
      )
    )
      continue;
    const group = groups.get(row.assembly) ?? [];
    group.push(row);
    groups.set(row.assembly, group);
  }
  // Surface the biggest assembly changes before individual hardware.
  const ordered = Array.from(groups);
  if (category === "different")
    ordered.sort((left, right) => right[1].length - left[1].length);

  function action(row: Row, profile: FactoryReference, status: DrawingStatus) {
    const side = profile === a ? "a" : "b";
    if ("preview" in actionProps) return actionProps.preview(row, side);
    if (status === "unknown")
      return (
        <button
          type="button"
          aria-label={`Check ${row.name} for ${labelOf(profile)}`}
          onClick={() => actionProps.check(row.alias, side)}
        >
          Check
        </button>
      );
    if (status !== "reference")
      return (
        <span className={s.status} data-state={status}>
          Excluded
        </span>
      );
    return (
      <button
        type="button"
        aria-label={`Open ${row.name} for ${labelOf(profile)}`}
        onClick={() => actionProps.inspect(profile, row.alias)}
      >
        <Box size={15} /> Open
      </button>
    );
  }
  function line(row: Row) {
    return (
      <div className={s.row} key={row.alias}>
        <div>
          <strong>{row.name}</strong>
          <small>
            {row.rules.length
              ? "Requires " + restriction({}, row.rules).label
              : "No equipment restriction listed"}
          </small>
        </div>
        {action(row, a, row.a)}
        {action(row, b, row.b)}
      </div>
    );
  }
  return (
    <div className={s.results}>
      <div className={s.heading}>
        <span>Drawing / requirement</span>
        <span>{a.model === b.model ? "Left" : a.model}</span>
        <span>{a.model === b.model ? "Right" : b.model}</span>
      </div>
      {groups.size === 0 && (
        <p className={s.note} role="status">
          No matching drawings in this group.
        </p>
      )}
      {ordered.map(([id, entries]) => {
        const system = systems[id as keyof typeof systems];
        const source = system.sources[0];
        const parent = entries.find((r) => r.alias === id);
        const parts = entries.filter((r) => r !== parent);
        return (
          <section key={id} aria-label={system.name}>
            <div className={s.source}>
              <span>{parent ? assemblies[id as Part][0] : system.name}</span>
              <span>
                {source
                  ? source.manual + " " + source.printedPage
                  : "Page unknown"}
              </span>
            </div>
            {parent && line(parent)}
            {parts.length > 0 &&
              (parent && !term ? (
                <details>
                  <summary>
                    {parts.length} component{" "}
                    {parts.length === 1 ? "drawing" : "drawings"}
                  </summary>
                  {parts.map(line)}
                </details>
              ) : (
                parts.map(line)
              ))}
          </section>
        );
      })}
    </div>
  );
}

// This subtree only receives public data. Discard it on exit or a new pair.
// Key the temporary choices by profile so swapping columns preserves identity.
function EquipmentReview({
  viewer,
  a,
  b,
  base,
  target,
  back,
}: {
  a: FactoryReference;
  b: FactoryReference;
  viewer: TrialViewer;
  base: ReturnType<typeof compareVariants>;
  target: Target;
  back: () => void;
}) {
  const [choices, setChoices] = useState<Map<string, Record<string, number>>>(
    () => new Map(),
  );
  const [key, choose] = useState("");
  const [list, showList] = useState(!!target.list);
  const [profileId, select] = useState(target.side === "b" ? b.id : a.id);
  const focusTrial = useRef<TrialFocus | null>(null);
  const listTrigger = useRef<HTMLButtonElement>(null);
  const report = useMemo(
    () =>
      reviewEquipment(
        base,
        fuel.options,
        a,
        b,
        choices.get(a.id),
        choices.get(b.id),
      ),
    [a, b, base, choices],
  );
  const initial = report.rows.find((r) => r.alias === target.alias);
  const first = target.side === "a" ? initial?.missingA : initial?.missingB;
  const question =
    report.questions.find(
      (q) => q.key === (key || first?.[0] || initial?.keys[0]),
    ) ?? report.questions[0];
  const control = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    const element = list ? listTrigger.current : control.current;
    element?.closest("dialog")?.scrollTo(0, 0);
    element?.focus({ preventScroll: true });
  }, [list]);
  if (!question)
    return (
      <button type="button" onClick={back}>
        Back to drawings
      </button>
    );
  const name = (field: string) => labels[field as Option] ?? field;
  const rows = report.rows.filter((r) => r.keys.includes(question.key));
  const byAlias = new Map(rows.map((r) => [r.alias, r]));
  const total = Array.from(choices.values()).reduce(
    (n, c) => n + Object.keys(c).length,
    0,
  );
  function update(id: string, value: string, field = question.key) {
    const next = new Map(choices);
    const values = { ...next.get(id) };
    if (value === "") delete values[field];
    else values[field] = Number(value);
    next.set(id, values);
    setChoices(next);
    select(id);
  }
  const trials = ([a, b] as const).flatMap((profile, i) => {
    const answers = choices.get(profile.id);
    if (!answers || answers[question.key] === undefined) return [];
    return [
      { profile, side: i === 0 ? ("a" as const) : ("b" as const), answers },
    ];
  });
  function picker(p: FactoryReference, side: "left" | "right") {
    const options = question[side];
    const fixed = p.options[question.key];
    const value = choices.get(p.id)?.[question.key];
    const label = (side === "left" ? "Left" : "Right") + " · " + p.model;
    return (
      <label>
        {label}
        {options.length ? (
          <span className={s.choice}>
            <span aria-hidden="true">
              {options.find((o) => o.value === value)?.label ?? "Unknown"}
              <ChevronDown size={15} />
            </span>
            <select
              aria-label={label + " · " + name(question.key)}
              value={value ?? ""}
              onChange={(e) => update(p.id, e.target.value)}
            >
              <option value="">Unknown</option>
              {options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </span>
        ) : (
          <strong>
            {fixed === undefined
              ? "No check needed"
              : fuel.options[question.key as Option][fixed] + " · Reference"}
          </strong>
        )}
        <span className={s.sideCount} aria-live="polite">
          {report.inspection[side].unresolved} unresolved on {side}
        </span>
      </label>
    );
  }
  function status(row: Row, side: "a" | "b") {
    const info = byAlias.get(row.alias)!;
    const missing = side === "a" ? info.missingA : info.missingB;
    return (
      <div className={s.outcome} data-state={row[side]}>
        {row[side] === "unknown" ? (
          missing.map((k) =>
            k === question.key ? (
              <span key={k}>Unknown</span>
            ) : (
              <button
                key={k}
                type="button"
                onClick={() => {
                  choose(k);
                  control.current?.focus();
                  control.current?.scrollIntoView({ block: "center" });
                }}
              >
                {name(k)}
              </button>
            ),
          )
        ) : row[side] === "excluded" ? (
          "Excluded"
        ) : !viewer.state && trials.some((entry) => entry.side === side) ? (
          <button
            type="button"
            className={s.reveal}
            aria-label={`Preview ${row.name} in 3D on ${side === "a" ? "left" : "right"}`}
            onClick={() =>
              focusTrial.current?.((side === "a" ? a : b).id, row.alias)
            }
          >
            <Box size={14} /> 3D
          </button>
        ) : (
          "Shown"
        )}
      </div>
    );
  }
  return (
    <>
      <section className={s.trial} aria-label="Equipment preview">
        <div className={s.trialBar}>
          <button
            ref={listTrigger}
            type="button"
            onClick={() => (list ? showList(false) : back())}
          >
            <ArrowLeft size={16} />{" "}
            {list ? "Equipment preview" : "Back to drawings"}
          </button>
          <button
            type="button"
            disabled={!total}
            onClick={() => setChoices(new Map())}
          >
            Reset all{total ? " (" + total + ")" : ""}
          </button>
        </div>
        {list ? (
          <InspectionChecklist
            report={report}
            a={a}
            b={b}
            profileId={profileId}
            select={select}
            trial={(field, value) => {
              choose(field);
              if (value !== undefined) update(profileId, String(value), field);
              showList(false);
            }}
          />
        ) : (
          <>
            <div className={s.checkTitle}>
              <h3>Equipment preview</h3>
              <button type="button" onClick={() => showList(true)}>
                <ClipboardList size={16} /> Inspection checklist
              </button>
            </div>
            <p>
              Try equipment on either side. Returning to drawings clears your
              choices. Fitment stays unverified.
            </p>
            <select
              ref={control}
              aria-label="Equipment check"
              value={question.key}
              onChange={(e) => choose(e.target.value)}
            >
              {report.questions.map((q) => (
                <option key={q.key} value={q.key}>
                  {[a, b].some((p) => choices.get(p.id)?.[q.key] !== undefined)
                    ? "• "
                    : ""}
                  {name(q.key)} · {q.count}{" "}
                  {q.count === 1 ? "drawing" : "drawings"}
                </option>
              ))}
            </select>
            <div className={s.trialPair}>
              {picker(a, "left")}
              {picker(b, "right")}
            </div>
            {!!trials.length && (
              <TrialAssembly
                key={JSON.stringify([question.key, ...Array.from(choices)])}
                focusRef={focusTrial}
                viewer={viewer}
                base={base}
                report={report}
                field={question.key}
                entries={trials}
                active={profileId}
                select={select}
              />
            )}
            <div className={s.impact} role="status">
              <strong>
                This group ·{" "}
                {rows.filter((r) => r.category === "unresolved").length} of{" "}
                {rows.length} unresolved
              </strong>
              <span>
                Across both references · {report.counts.unresolved} of{" "}
                {base.counts.unresolved} still unresolved
              </span>
              <span>
                {report.counts.different} differences · {report.counts.shared}{" "}
                shared · {report.counts.excluded} excluded on both
              </span>
            </div>
          </>
        )}
      </section>
      {!list && <Drawings a={a} b={b} term="" rows={rows} preview={status} />}
    </>
  );
}

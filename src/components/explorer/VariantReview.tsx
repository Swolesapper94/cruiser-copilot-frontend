import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Box,
  ChevronDown,
  Columns2,
  Search,
  X,
} from "lucide-react";
import { labelOf, type FactoryReference } from "./catalogProfiles";
import { requirements, restriction } from "./fuelBook";
import fuel from "./fuel.json";
import { systems } from "./graph";
import { parts as assemblies, type Part } from "./parts";
import { compareVariants, type DrawingStatus } from "./variantComparison";
import s from "./variants.module.css";

type Props = {
  profiles: FactoryReference[];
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
        <Columns2 size={16} /> Compare variants
      </button>
      {opened && <Comparison {...props} close={() => open(false)} />}
    </>
  );
}

function Comparison({
  profiles,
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
      aria-label="Compare variants"
      className={s.review}
      onCancel={close}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header>
        <div>
          <span>Land Cruiser 80 · 1HD-T</span>
          <h2>Compare variants</h2>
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
          <p className={s.note}>
            Reference drawings only. Verify the gearbox code on the plate and
            check fitted parts before ordering.
          </p>
          <div className={s.filters} role="group" aria-label="Drawing filters">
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
            inspect={(profile, alias) => {
              close();
              inspect(profile, alias);
            }}
          />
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
  inspect,
}: {
  rows: Row[];
  category: Filter;
  term: string;
  a: FactoryReference;
  b: FactoryReference;
  inspect: Props["inspect"];
}) {
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    if (row.category !== category) continue;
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
    if (status !== "reference")
      return (
        <span className={s.status} data-state={status}>
          {status === "unknown" ? "Check" : "Excluded"}
        </span>
      );
    return (
      <button
        type="button"
        aria-label={`Open ${row.name} for ${labelOf(profile)}`}
        onClick={() => inspect(profile, row.alias)}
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

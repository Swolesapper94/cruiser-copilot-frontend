"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Box,
  FileImage,
  Images,
  LockKeyhole,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { leaveGarage, useAccount } from "../../lib/client/account";
import { destination, systems } from "../explorer/graph";
import { linkedEquipment, type Profile } from "../explorer/fuelBook";
import {
  calloutIndex,
  matchScope,
  normalise,
  referenceIndex,
  related,
  searchable,
  targetURL,
  type Atlas,
  type Entry,
} from "./referenceIndex";
import { indexCallouts } from "./callouts";
import css from "./reference.module.css";

type Props = {
  vehicle: string;
  target?: string;
  follow?: (target: string) => void;
  profile?: Profile;
};
const path = "/api/garage/atlas";
// Read the raw validated links before deriving any additional suggestions.
export async function readOwnerAtlas(vehicle: string, signal: AbortSignal) {
  const response = await fetch(path, {
    cache: "no-store",
    credentials: "same-origin",
    redirect: "error",
    signal: AbortSignal.any([signal, AbortSignal.timeout(25000)]),
  });
  if (response.status === 401) {
    if (!signal.aborted) leaveGarage();
    return;
  }
  if (response.status === 404) return;
  if (!response.ok) throw Error("Atlas unavailable");
  const result = referenceIndex.parse(await response.json());
  if (!signal.aborted && result.vehicle === vehicle) return result;
}
export function ReferenceLibrary(props: Props) {
  const account = useAccount();
  if (
    account.phase !== "signed" ||
    account.library?.photos.vehicle !== props.vehicle
  )
    return null;
  return <PrivateShelf key={props.vehicle} {...props} />;
}
function PrivateShelf(props: Props) {
  const [atlas, set] = useState<Atlas>();
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const [open, show] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    async function load() {
      const result = await readOwnerAtlas(props.vehicle, ctrl.signal);
      if (result && !ctrl.signal.aborted) set(indexCallouts(result));
    }
    load().catch(() => {
      if (!ctrl.signal.aborted) fail(true);
    });
    return () => ctrl.abort();
  }, [props.vehicle, attempt]);
  if (failed)
    return (
      <button
        className={css.launch}
        onClick={() => {
          fail(false);
          retry(attempt + 1);
        }}
      >
        Private references unavailable · Retry
      </button>
    );
  if (!atlas) return null;
  const focus = props.target || "";
  const exact = atlas.items.filter((p) => matchScope(p, focus));
  const family = focus.split(".")[0];
  const scope = exact.length
    ? focus
    : atlas.items.some((p) => matchScope(p, family))
      ? family
      : "";
  const linked =
    scope === focus ? exact : atlas.items.filter((p) => matchScope(p, scope));
  const photos = linked.filter((v) => v.kind === "photo").length;
  return (
    <>
      <button type="button" className={css.launch} onClick={() => show(true)}>
        <Images size={19} />
        <span>
          <strong>
            {scope
              ? scope === focus
                ? "Linked references"
                : "Assembly references"
              : "Reference library"}
          </strong>
          <small>
            {photos} {photos === 1 ? "photo" : "photos"} ·{" "}
            {linked.length - photos}{" "}
            {linked.length - photos === 1 ? "diagram" : "diagrams"}
            {!scope && focus ? " · All systems" : ""}
          </small>
        </span>
        <LockKeyhole size={14} />
      </button>
      {open && (
        <Browser
          key={focus}
          {...props}
          scope={scope}
          atlas={atlas}
          close={() => show(false)}
        />
      )}
    </>
  );
}
type BrowserProps = Props & { scope: string; atlas: Atlas; close: () => void };
function Browser({ scope, atlas, profile, follow, close }: BrowserProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [filter, narrow] = useState(scope);
  const [query, search] = useState("");
  const [category, choose] = useState("");
  const [id, pick] = useState("");
  const [link, connect] = useState<Entry>();

  const term = normalise(query);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const indexed = useMemo(
    () => atlas.items.map((p) => ({ p, text: searchable(p) })),
    [atlas],
  );
  const result = indexed
    .filter(
      ({ p, text }) =>
        matchScope(p, filter) &&
        (!category || p.category === category) &&
        (!link || related(link, p)) &&
        text.includes(term),
    )
    .map(({ p }) => p);
  const item = result.find((p) => p.id === id) ?? result[0];
  const pos = result.indexOf(item);
  const categories = Array.from(new Set(atlas.items.map((v) => v.category)));
  function reset(next: string) {
    narrow(next);
    choose("");
    search("");
    pick("");
    connect(undefined);
  }
  function cross(next: Entry) {
    reset("");
    connect(next);
  }
  function go(t: string) {
    if (follow) {
      close();
      follow(t);
    } else window.location.assign(targetURL(t));
  }
  return (
    <dialog
      className={css.dialog}
      ref={ref}
      onCancel={close}
      aria-label="Private reference library"
    >
      <div className={css.layout}>
        <div className={css.header}>
          <LockKeyhole size={16} />
          <strong>Private references</strong>
          <a href={atlas.collection} target="_blank" rel="noreferrer">
            Drive <ArrowUpRight size={14} />
          </a>
          <button aria-label="Close references" onClick={close}>
            <X size={18} />
          </button>
        </div>
        <div className={css.tools}>
          <label className={css.search}>
            <Search size={17} />
            <input
              aria-label="Search private references"
              placeholder="Part, number or callout"
              type="search"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                pick("");
              }}
            />
          </label>
          <select
            aria-label="Reference category"
            value={category}
            onChange={(e) => {
              choose(e.target.value);
              pick("");
            }}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <div className={css.filters}>
            {scope && (
              <button
                aria-pressed={filter === scope}
                onClick={() => reset(scope)}
              >
                {destination(scope).name}
              </button>
            )}
            <button aria-pressed={!filter && !link} onClick={() => reset("")}>
              All references
            </button>
            {link && (
              <button
                onClick={() => {
                  reset("");
                  pick(link.id);
                }}
              >
                Back to {link.id}
              </button>
            )}
          </div>
        </div>
        <div className={css.body}>
          <div className={css.results}>
            <span>
              {result.length} {link ? "related to " + link.id : "results"}
            </span>
            <select
              value={item?.id ?? ""}
              aria-label="Reference results"
              onChange={(e) => pick(e.target.value)}
            >
              {result.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.id} · {v.title}
                </option>
              ))}
            </select>
            <div className={css.list}>
              {result.map((v) => (
                <button
                  key={v.id}
                  aria-pressed={v === item}
                  onClick={() => pick(v.id)}
                >
                  <small>
                    {v.id} · {v.category}
                  </small>
                  {v.title}
                </button>
              ))}
            </div>
          </div>
          {item ? (
            <div className={css.viewer} key={item.id}>
              <div className={css.bar}>
                <button
                  aria-label="Previous reference"
                  disabled={pos === 0}
                  onClick={() => pick(result[pos - 1].id)}
                >
                  ‹
                </button>
                <strong>{item.title}</strong>
                <button
                  aria-label="Next reference"
                  disabled={pos === result.length - 1}
                  onClick={() => pick(result[pos + 1].id)}
                >
                  ›
                </button>
              </div>
              <Detail
                entry={item}
                focus={filter}
                term={term}
                go={go}
                profile={profile}
                cross={
                  atlas.items.some((v) => related(item, v))
                    ? () => cross(item)
                    : undefined
                }
              />
            </div>
          ) : (
            <div className={css.empty}>
              No matching references.{" "}
              <button onClick={() => reset("")}>Clear filters</button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}

function Detail({
  entry: p,
  focus,
  go,
  term,
  cross,
  profile,
}: {
  entry: Entry;
  focus: string;
  term: string;
  go: (t: string) => void;
  cross?(): void;
  profile?: Profile;
}) {
  const [selection, select] = useState<{ term: string; at: number }>();
  const [zoom, scale] = useState(1);
  const [err, error] = useState(false);
  const [marks, toggle] = useState(true);
  const [review, setReview] = useState(false);
  const linked =
    p.kind === "diagram" ? p.callouts.filter((c) => !!c.target).length : 0;
  const at =
    selection?.term === term
      ? selection.at
      : p.kind === "diagram"
        ? term
          ? calloutIndex(p, term)
          : p.callouts.findIndex((c) => !!focus && c.target === focus)
        : -1;
  const call = p.kind === "diagram" ? p.callouts[at] : undefined;
  const selected = useRef<SVGRectElement>(null);
  useEffect(() => {
    if (at >= 0)
      selected.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [at, zoom, marks]);
  function jump(t: string, exact = false) {
    const d = destination(t);
    const disabled = !!profile && !linkedEquipment(profile, t);
    return (
      <button
        key={t}
        className={css.node}
        disabled={disabled}
        onClick={() => go(t)}
      >
        <Box size={14} />
        <span>
          <small>
            {disabled
              ? "Unavailable for this variant"
              : exact
                ? "Callout → 3D"
                : d.id
                  ? systems[d.assembly].name
                  : "Assembly"}
          </small>
          {d.name}
        </span>
      </button>
    );
  }
  return (
    <div className={css.split}>
      <div className={css.visual}>
        <div className={css.actions}>
          <span>
            {p.id} · {p.category}
          </span>
          {p.kind === "diagram" && (
            <button onClick={() => toggle(!marks)} aria-pressed={marks}>
              Callouts
            </button>
          )}
          <button
            aria-label="Zoom out"
            disabled={zoom <= 1}
            onClick={() => scale(zoom - 1)}
          >
            <ZoomOut size={16} />
          </button>
          <button
            aria-label="Zoom in"
            disabled={zoom >= 5}
            onClick={() => scale(zoom + 1)}
          >
            <ZoomIn size={16} />
          </button>
        </div>
        <div className={css.image}>
          {err ? (
            <p>
              Could not open this private image. Check your sign-in and reload.
            </p>
          ) : (
            <div className={css.canvas} style={{ width: zoom * 100 + "%" }}>
              {/* Keep owner media on the authenticated route, outside the image optimizer. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt={p.title}
                width={p.kind === "diagram" ? p.width : undefined}
                height={p.kind === "diagram" ? p.height : undefined}
                onLoad={() =>
                  selected.current?.scrollIntoView({
                    block: "nearest",
                    inline: "nearest",
                  })
                }
                src={path + "/" + p.asset}
                onError={() => error(true)}
                referrerPolicy="no-referrer"
              />
              {p.kind === "diagram" && marks && (
                <CalloutOverlay
                  calls={p.callouts}
                  width={p.width}
                  height={p.height}
                  at={at}
                  selected={selected}
                  review={review}
                  pick={(i) => select({ term, at: i })}
                />
              )}
            </div>
          )}
        </div>
      </div>
      <div className={css.notes}>
        {p.kind === "diagram" ? (
          <>
            <strong className={css.warning}>
              {p.period === "outside_1992"
                ? "Outside 1992 · comparison only"
                : p.period === "check_build_month"
                  ? "Check build month"
                  : "Overlaps 1992 · verify options"}
            </strong>
            <p>
              Page {p.page} · {p.note}
            </p>
            <div className={css.coverage}>
              <span>
                {linked} / {p.callouts.length} codes linked
              </span>
              <button
                type="button"
                aria-pressed={review}
                disabled={linked === p.callouts.length}
                onClick={() => {
                  setReview(!review);
                  select({
                    term,
                    at: review ? -1 : p.callouts.findIndex((c) => !c.target),
                  });
                  toggle(true);
                }}
              >
                {review ? "Show all" : "Review unlinked"}
              </button>
            </div>
            <label>
              Drawing callout
              <select
                aria-label="Drawing callout"
                value={at}
                onChange={(e) => {
                  select({ term, at: Number(e.target.value) });
                  toggle(true);
                }}
              >
                <option value={-1}>Select a code on the drawing</option>
                {p.callouts.map((c, i) =>
                  review && c.target ? null : (
                    <option key={i} value={i}>
                      {c.code} ·{" "}
                      {c.target
                        ? destination(c.target).name
                        : c.choices
                          ? "Multiple matches"
                          : c.family
                            ? "Related group"
                            : "Drawing only"}
                    </option>
                  ),
                )}
              </select>
            </label>
            {call && (
              <div className={css.match}>
                <strong>{call.code}</strong>
                {call.target ? (
                  <>
                    {jump(call.target, true)}
                    <p>
                      {call.catalogue
                        ? "Catalogue group and code"
                        : "Library link"}{" "}
                      · Confirm the installed part separately.
                    </p>
                  </>
                ) : call.choices ? (
                  <>
                    <p>
                      Shared code · compare the alternatives before choosing a
                      side or position.
                    </p>
                    {call.choices.map((t) => jump(t))}
                  </>
                ) : call.family ? (
                  <>
                    <p>Related group only · exact component unresolved.</p>
                    {jump(call.family)}
                  </>
                ) : (
                  <p>
                    Drawing only · no verified component link. See the diagram
                    links below.
                  </p>
                )}
                <p>
                  {call.candidates.length
                    ? "Catalogue candidates · verify build month and equipment"
                    : "No candidate part number for this callout."}
                </p>
                {call.candidates.map((v, i) => (
                  <div className={css.part} key={i}>
                    <b>{v.part_number}</b>
                    <br />
                    {v.period}
                    <br />
                    {v.application}
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <strong className={css.warning}>
              {[
                "Restoration comparison",
                "Unconfirmed vehicle",
                "Service reference",
              ].includes(p.category)
                ? "Reference only · fitment unverified"
                : "Photo evidence · configuration may vary"}
            </strong>
            <p>{p.note}</p>
          </>
        )}
        <h3>{p.kind === "diagram" ? "Diagram links" : "Related parts"}</h3>
        {p.targets.map((t) => jump(t))}
        {cross && (
          <button className={css.cross} onClick={cross}>
            <FileImage size={15} />
            Related {p.kind === "diagram" ? "photos" : "diagrams"}
          </button>
        )}
        <a href={p.url} target="_blank" rel="noreferrer">
          Original in Drive <ArrowUpRight size={13} />
        </a>
      </div>
    </div>
  );
}

export function CalloutOverlay({
  calls,
  width,
  height,
  at,
  selected,
  review = false,
  pick,
  box = 0,
  describe,
  individual = false,
}: {
  calls: import("./referenceIndex").Drawing["callouts"];
  width: number;
  height: number;
  at: number;
  selected: import("react").RefObject<SVGRectElement | null>;
  review?: boolean;
  pick: (i: number, box: number) => void;
  box?: number;
  describe?: (index: number, box: number) => string | undefined;
  individual?: boolean;
}) {
  return (
    <svg viewBox={"0 0 " + width + " " + height} aria-label="Drawing callouts">
      {calls.map((c, i) =>
        c.boxes.map(
          ([x, y, r, b], n) =>
            r > x &&
            b > y && (
              <rect
                key={i + "-" + n}
                ref={i === at && n === box ? selected : undefined}
                aria-label={"Callout " + c.code}
                x={x}
                y={y}
                width={r - x}
                height={b - y}
                data-active={i === at && (!individual || n === box)}
                data-match={
                  c.target
                    ? "component"
                    : c.family || c.choices
                      ? "group"
                      : "open"
                }
                display={review && c.target ? "none" : undefined}
                onClick={() => pick(i, n)}
              >
                <title>
                  {c.code} ·{" "}
                  {describe?.(i, n) ??
                    (c.target
                      ? destination(c.target).name
                      : c.choices
                        ? "Multiple matches"
                        : c.family
                          ? "Related to " + destination(c.family).name
                          : "Drawing only")}
                </title>
              </rect>
            ),
        ),
      )}
    </svg>
  );
}

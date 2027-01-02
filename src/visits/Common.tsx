"use client";
import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  Box,
  Check,
  Copy as CopyIcon,
  Search,
  Plus,
} from "lucide-react";
import { systems, destination } from "../components/explorer/graph";
import { VisitModel } from "../components/explorer/VisitModel";
import { defaultBody, type BodyKey } from "../components/explorer/dimensions";
import {
  actions,
  priorities,
  catalogItem,
  keys,
  nameOf,
  toLine,
  usd,
  totals,
  type Item,
  type Basis,
  type PublicRow,
  type PublicVisit,
  latest,
  stage,
} from "./model";
import s from "./visits.module.css";
const names = [...keys].map((key) => {
  const d = destination(key),
    a = systems[d.assembly].name;
  return {
    key,
    label: d.id ? a + " / " + d.name : d.name,
    search: (
      key +
      " " +
      a +
      " " +
      d.name +
      " " +
      nameOf(catalogItem(key, "Inspect"))
    )
      .toLowerCase()
      .replaceAll("lh ", "left ")
      .replaceAll("rh ", "right "),
  };
});
const quick = [
  "rearFull.leftInner",
  "filter.can",
  "grille.bumper",
  "radiator.core",
  "airBox.inlet",
];
export function SearchParts({
  pick,
  suggestions = true,
}: {
  suggestions?: boolean;
  pick: (key: string) => void;
}) {
  const [q, set] = useState("");
  const words = q.trim().toLowerCase().split(/\s+/);
  const matches = names
    .filter((n) => words.every((t) => n.search.includes(t)))
    .sort(
      (a, b) => Number(quick.includes(b.key)) - Number(quick.includes(a.key)),
    )
    .slice(0, 20);
  return (
    <div className={s.search}>
      <label>
        <Search size={16} /> Find a part or assembly
        <input
          type="search"
          aria-label="Find a part or assembly"
          placeholder="Fuel filter, bumper, left rear bearing…"
          value={q}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {q.trim() ? (
        <div className={s.options}>
          {matches.map((n) => (
            <button
              key={n.key}
              onClick={() => {
                pick(n.key);
                set("");
              }}
            >
              {n.label}
              <ArrowRight size={14} />
            </button>
          ))}
          {!matches.length && (
            <p>
              No matches. Try an assembly name or describe your concern in the
              visit notes.
            </p>
          )}
        </div>
      ) : (
        suggestions && (
          <div className={s.row}>
            {quick.slice(0, 3).map((k) => (
              <button className={s.chip} key={k} onClick={() => pick(k)}>
                {nameOf(catalogItem(k, "Inspect"))}
              </button>
            ))}
          </div>
        )
      )}
    </div>
  );
}
export function ActionPicker({
  target,
  add,
  cancel,
}: {
  target: string;
  add: (i: Item) => void;
  cancel: () => void;
}) {
  const [a, set] = useState<Item["action"]>(
    target === "filter.can"
      ? "Replace"
      : target === "grille.bumper" || target === "airBox.inlet"
        ? "Upgrade"
        : "Inspect",
  );
  const [note, write] = useState("");
  const item = catalogItem(target, a);
  return (
    <div className={s.panel}>
      <div className={s.between}>
        <h3>{nameOf(item)}</h3>
        <button className={s.link} onClick={cancel}>
          Cancel
        </button>
      </div>
      <div className={s.row}>
        {actions.map((v) => (
          <button
            className={s.chip}
            key={v}
            aria-pressed={a === v}
            onClick={() => set(v)}
          >
            {v}
          </button>
        ))}
      </div>
      <label>
        Concern or request
        <input
          value={note}
          placeholder="Describe the issue or desired work"
          maxLength={480}
          onChange={(e) => write(e.target.value)}
        />
      </label>
      <button className={s.primary} onClick={() => add({ ...item, note })}>
        <Plus size={16} />
        Add to project
      </button>
    </div>
  );
}
export function Priority({
  value,
  change,
}: {
  value: Item["priority"];
  change: (p: Item["priority"]) => void;
}) {
  return (
    <label>
      Priority
      <select
        value={value}
        onChange={(e) => change(e.target.value as Item["priority"])}
      >
        {priorities.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
export function Vehicle({
  items,
  focus,
  onPick,
  body = defaultBody,
  children,
}: {
  items: Item[];
  focus: string;
  onPick?: (key: string) => void;
  body?: BodyKey;
  children?: ReactNode;
}) {
  const item = items.find((i) => i.key === focus),
    build = item?.build;
  const ref = focus && !build ? focus : "";
  return (
    <section className={s.vehicle}>
      <div className={s.between}>
        <span className={s.kicker}>
          <Box size={15} />{" "}
          {focus
            ? item
              ? nameOf(item)
              : destination(focus).name
            : "Land Cruiser 80"}
        </span>
        {focus && onPick && (
          <button className={s.link} onClick={() => onPick("")}>
            Whole truck
          </button>
        )}
      </div>
      <VisitModel
        lines={items.map(toLine)}
        reference={ref}
        body={body}
        onPick={onPick}
      />
      <div className={s.foot}>
        {children ||
          "Drag to rotate · Select a line to explore the 3D reference"}
      </div>
    </section>
  );
}
export function Total({
  rows,
  basis,
  label,
}: {
  rows: PublicRow[];
  basis: Basis;
  label: string;
}) {
  const n = totals(rows, basis);
  return (
    <div className={s.total}>
      {[
        ["Parts", usd(n.part)],
        ["Labor", usd(n.labor)],
        [
          "Estimated tax · " +
            (basis.tax / 100).toFixed(2) +
            "% on " +
            (basis.taxLabor ? "parts and labor" : "parts"),
          usd(n.tax),
        ],
        [label, n.pending ? "Pricing incomplete" : usd(n.total)],
      ].map(([k, v]) => (
        <div key={k} className={s.between}>
          <span>{k}</span>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  );
}
export function Copy({ text, label }: { text: string; label: string }) {
  const [notice, set] = useState("");
  return (
    <>
      <button
        className={s.btn}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            set("Copied");
            setTimeout(() => set(""), 2400);
          } catch {
            set("manual");
          }
        }}
      >
        {notice === "Copied" ? <Check size={15} /> : <CopyIcon size={15} />}
        {notice === "Copied" ? notice : label}
      </button>
      {notice === "manual" && (
        <input readOnly value={text} onFocus={(e) => e.target.select()} />
      )}
    </>
  );
}
export function Phase({ label }: { label: string }) {
  const tone = ["Completed", "Closed"].includes(label)
    ? "done"
    : ["In progress", "Selections received", "Selected"].includes(label)
      ? "work"
      : ["Deferred", "All deferred", "Optional"].includes(label)
        ? "muted"
        : ["Request received", "Requested"].includes(label)
          ? "new"
          : "wait";
  return (
    <span className={s.tag} data-tone={tone}>
      {label}
    </span>
  );
}
export function Status({ v }: { v: PublicVisit }) {
  const q = latest(v);
  return (
    <div className={s.between}>
      <small>
        Visit #{v.id.slice(0, 6).toUpperCase()} {q ? " · Rev " + q.number : ""}
      </small>
      <Phase label={stage(v)} />
    </div>
  );
}
export function Thread({
  v,
  customer,
  onSend,
  initial = "",
  about = "",
}: {
  v: PublicVisit;
  customer?: boolean;
  onSend: (text: string, about: string) => Promise<boolean>;
  initial?: string;
  about?: string;
}) {
  const [msg, set] = useState(initial),
    [busy, sending] = useState(false),
    [delivered, confirm] = useState(false),
    [reviewing, review] = useState(!!initial);
  return (
    <section className={s.panel} id="messages">
      <div className={s.between}>
        <h3>{customer ? "Ask Goode’s Offroad" : "Conversation"}</h3>
        <small>
          {v.messages.length} {v.messages.length === 1 ? "message" : "messages"}
        </small>
      </div>
      {!v.messages.length && (
        <p>
          {customer
            ? "Only the question you send here goes to the shop. Your chat with Jess stays private."
            : "Questions from the customer will appear here."}
        </p>
      )}
      {v.messages.map((m, i) => (
        <div
          className={s.message}
          key={i}
          data-self={!!customer === (m.from === "Customer")}
        >
          <small>
            {m.from} · {m.revision ? "Rev " + m.revision : "Request"} ·{" "}
            {new Date(m.at).toLocaleString()}
          </small>
          {m.about && <strong>{m.about}</strong>}
          <div>{m.text}</div>
        </div>
      ))}
      {delivered &&
        v.messages.at(-1)?.from === (customer ? "Customer" : "Shop") && (
          <p role="status" className={s.success}>
            {customer
              ? "Question sent to Goode’s Offroad. Their reply will appear here."
              : "Reply sent to the customer."}
          </p>
        )}
      {!v.closed && (
        <>
          {reviewing && (
            <p className={s.callout}>
              Review your question before sending it to Goode’s Offroad. Nothing
              has been sent yet.
            </p>
          )}
          <label>
            {customer ? "Question for the shop" : "Reply to customer"}
            {reviewing && about ? " · " + about : ""}
            <textarea
              maxLength={500}
              value={msg}
              onChange={(e) => {
                confirm(false);
                set(e.target.value);
              }}
              placeholder={
                customer
                  ? "Will the inspection fee apply to any repair?"
                  : "Write a reply…"
              }
            />
          </label>
          <button
            className={s.btn}
            disabled={busy || !msg.trim()}
            onClick={async () => {
              sending(true);
              try {
                if (await onSend(msg, reviewing ? about : "")) {
                  review(false);
                  set("");
                  confirm(true);
                }
              } finally {
                sending(false);
              }
            }}
          >
            {customer ? "Send question to shop" : "Send reply"}{" "}
            <ArrowRight size={15} />
          </button>
        </>
      )}
    </section>
  );
}

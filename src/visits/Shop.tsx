"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, Plus, RefreshCw, Trash2 } from "lucide-react";
import {
  actions,
  amount,
  blankWish,
  example,
  identity,
  latest,
  stage,
  suggested,
  titleOf,
  wishReference,
  totals,
  usd,
  type Draft,
  type Item,
  type Row,
  type Visit,
  type Wish,
  inInbox,
  needsReply,
  lineStage,
  type Workspace,
} from "./model";
import {
  call,
  customerURL,
  fresh,
  importList,
  intakeURL,
  watchVisits,
  operator,
} from "./client";
import {
  ActionPicker,
  Copy,
  Priority,
  SearchParts,
  Phase,
  Status,
  Thread,
  Total,
  Vehicle,
} from "./Common";
import {
  findProduct,
  reference,
  observed,
} from "../components/explorer/shopQuote";
import { Jess } from "../components/explorer/Jess";
import type { Command } from "./store";
import s from "./visits.module.css";

const err = (e: unknown) => (e instanceof Error ? e.message : "Sync failed");
const tabs = ["Inbox", "Projects", "History"];
function Field({
  label,
  n,
  onChange,
  whole = false,
  max = 9999999,
}: {
  label: string;
  n: number | null;
  onChange: (n: number | null) => void;
  whole?: boolean;
  max?: number;
}) {
  const format = (v: number | null) =>
    v === null ? "" : whole ? String(v) : (v / 100).toFixed(2);
  const [edit, set] = useState<string | null>(null);
  return (
    <label>
      {label}
      <input
        inputMode={whole ? "numeric" : "decimal"}
        placeholder="To quote"
        value={edit ?? format(n)}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={() => set(null)}
        onChange={(e) => {
          const v = e.target.value;
          if (!v) {
            set("");
            onChange(null);
            return;
          }
          if ((whole ? /^[1-9]\d{0,2}$/ : /^\d{1,5}(\.\d{0,2})?$/).test(v)) {
            const next = Math.round(Number(v) * (whole ? 1 : 100));
            if (next <= max) {
              set(v);
              onChange(next);
            }
          }
        }}
      />
    </label>
  );
}
async function resize(file: File) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10000000)
    throw Error("Use a JPG, PNG or WebP under 10 MB.");
  const img = await createImageBitmap(file);
  try {
    const c = document.createElement("canvas"),
      ratio = Math.min(1, 640 / Math.max(img.width, img.height));
    c.width = Math.round(img.width * ratio);
    c.height = Math.round(img.height * ratio);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const out = c.toDataURL("image/jpeg", 0.64);
    if (out.length > 105000) throw Error("Use a smaller photo.");
    return out;
  } finally {
    img.close();
  }
}
function Lines({
  d,
  update,
  pick,
  editing,
  edit,
}: {
  d: Draft;
  update: (d: Draft) => void;
  pick: (k: string) => void;
  editing: number;
  edit: (i: number) => void;
}) {
  const [why, set] = useState("");
  return (
    <>
      {d.rows.map((r, i) => {
        const change = (delta: Partial<Row>) => {
          const rows = d.rows.slice();
          rows[i] = { ...r, ...delta };
          update({ ...d, rows });
        };
        const a = amount(r, d),
          p = findProduct(r.item.build?.product),
          base = suggested(r.item, r.rate);
        const label = p
          ? reference(p) === null
            ? "Supplier price unavailable or expired"
            : "Supplier · " + p.brand + " · " + observed
          : base.unit !== null
            ? "Sample shop pricing"
            : "Manual pricing required";
        return (
          <section className={s.item} key={i}>
            <button
              className={s.line}
              aria-expanded={editing === i}
              onClick={() => {
                edit(editing === i ? -1 : i);
                pick(r.item.key);
              }}
            >
              <div>
                <strong>{titleOf(r.item)}</strong>
                <small>
                  {r.item.priority} ·{" "}
                  {a.pending
                    ? "Needs pricing"
                    : usd(a.part) + " parts + " + usd(a.labor) + " labor"}
                </small>
              </div>
              <b>{a.pending ? "Edit" : usd(a.total)}</b>
            </button>
            <div
              className={s.expand}
              data-open={editing === i}
              aria-hidden={editing !== i}
              inert={editing !== i}
            >
              <div className={s.editBody}>
                <div>
                  {r.item.note && <p className={s.callout}>{r.item.note}</p>}
                  <div className={s.fields}>
                    <label>
                      Action
                      <select
                        disabled={!!r.item.build}
                        value={r.item.action}
                        onChange={(e) => {
                          const item = {
                            ...r.item,
                            action: e.target.value as Item["action"],
                          };
                          change({
                            ...suggested(item, r.rate),
                            internal: r.internal,
                            photo: r.photo,
                            sharePhoto: r.sharePhoto,
                          });
                        }}
                      >
                        {actions.map((a) => (
                          <option key={a}>{a}</option>
                        ))}
                      </select>
                    </label>
                    <Priority
                      value={r.item.priority}
                      change={(priority) =>
                        change({ item: { ...r.item, priority } })
                      }
                    />
                    <Field
                      label="Quantity"
                      whole
                      max={100}
                      n={r.qty}
                      onChange={(qty) => change({ qty: qty ?? 1 })}
                    />
                    <Field
                      label="Selling price each · $"
                      n={r.unit}
                      onChange={(unit) => change({ unit })}
                    />
                    <Field
                      label="Labor hours"
                      max={100000}
                      n={r.hours}
                      onChange={(hours) =>
                        change({
                          hours,
                          labor:
                            hours === null
                              ? null
                              : Math.round((hours * r.rate) / 100),
                        })
                      }
                    />
                    <Field
                      label="Hourly rate · $"
                      n={r.rate}
                      onChange={(rate) =>
                        change({
                          rate: rate ?? 0,
                          labor:
                            r.hours === null
                              ? r.labor
                              : rate === null
                                ? null
                                : Math.round((r.hours * rate) / 100),
                        })
                      }
                    />
                    <Field
                      label="Labor charge · $"
                      n={r.labor}
                      onChange={(labor) => change({ hours: null, labor })}
                    />
                    <div>
                      <small>Estimated tax</small>
                      <b>{a.pending ? "Pending" : usd(a.tax)}</b>
                    </div>
                  </div>
                  <small>
                    {label}
                    {r.unit !== base.unit ? " · Shop override" : ""}
                    {r.hours === null ? " · Flat labor" : ""}. Changing action
                    resets suggested pricing.
                  </small>
                  <label>
                    Customer explanation
                    <textarea
                      maxLength={600}
                      value={r.info}
                      onChange={(e) => change({ info: e.target.value })}
                    />
                  </label>
                  <details>
                    <summary>Private notes and inspection photo</summary>
                    <label>
                      Internal technician notes
                      <textarea
                        maxLength={600}
                        value={r.internal}
                        onChange={(e) => change({ internal: e.target.value })}
                      />
                    </label>
                    <label>
                      Sample photo only
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f)
                            try {
                              change({
                                photo: await resize(f),
                                sharePhoto: false,
                              });
                              set("");
                            } catch (e) {
                              set(err(e));
                            }
                        }}
                      />
                    </label>
                    {r.photo && (
                      <>
                        <Image
                          unoptimized
                          width={640}
                          height={480}
                          alt="Inspection"
                          className={s.photo}
                          src={r.photo}
                        />
                        <label className={s.check}>
                          <input
                            type="checkbox"
                            checked={r.sharePhoto}
                            onChange={(e) =>
                              change({ sharePhoto: e.target.checked })
                            }
                          />
                          Include this photo in the customer estimate
                        </label>
                        <button
                          className={s.link}
                          onClick={() =>
                            change({ photo: undefined, sharePhoto: false })
                          }
                        >
                          Remove photo
                        </button>
                      </>
                    )}
                    {why && <p>{why}</p>}
                  </details>
                  <div className={s.between}>
                    <button
                      className={s.link}
                      onClick={() => {
                        update({
                          ...d,
                          rows: d.rows.filter((_, j) => j !== i),
                        });
                        edit(-1);
                        pick("");
                      }}
                    >
                      <Trash2 size={15} /> Remove
                    </button>
                    <button className={s.btn} onClick={() => edit(-1)}>
                      Done editing
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}
function Editor({
  summary,
  note,
  onDirty,
  v,
  send,
  busy,
}: {
  summary: string;
  onDirty: (dirty: boolean) => void;
  note: (v: string) => void;
  v: Visit;
  send: (c: Command) => Promise<boolean>;
  busy: boolean;
}) {
  const [d, set] = useState(v.draft),
    [dirty, modify] = useState(false),
    [checked, confirm] = useState(false),
    [editing, edit] = useState(-1),
    [key, focus] = useState(""),
    [target, pick] = useState(""),
    [error, warn] = useState(""),
    [editingQuote, revise] = useState(v.dirty);
  const q = latest(v),
    decision = q?.decision;
  const shop = operator(),
    base = { shop, id: v.id, version: v.version };
  const locked = !!v.started || !!v.closed;
  const showDraft = editingQuote && !locked;
  const pending =
    totals(d.rows, d).pending ||
    d.rows.length === 0 ||
    d.rows.some((r) => !r.info.trim());
  const link = customerURL(v.access);
  function update(next: Draft) {
    set(next);
    modify(true);
    confirm(false);
    warn("");
  }
  function select(k: string) {
    focus(k);
    pick(k);
    warn("");
  }
  function add(item: Item) {
    if (d.rows.length >= 32) {
      warn("This demo supports up to 32 items.");
      return;
    }
    const i = d.rows.findIndex((r) => identity(r.item) === identity(item));
    if (i >= 0) {
      edit(i);
      pick("");
      warn("This action is already in the estimate. Edit the existing line.");
      return;
    }
    update({ ...d, rows: [...d.rows, suggested(item, d.rate)] });
    edit(d.rows.length);
    pick("");
  }
  useEffect(() => {
    onDirty(dirty);
    if (!dirty) return;
    const before = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, [dirty, onDirty]);
  const selected = decision?.selected ?? [];
  const display = showDraft ? d.rows : (q?.rows ?? d.rows);
  return (
    <div className={s.grid}>
      <div className={s.sticky}>
        <Vehicle
          items={display.map((r) => r.item)}
          focus={key}
          body={v.wish.body}
          onPick={showDraft ? select : focus}
        >
          {showDraft
            ? "Click or right-click a part to add work. Search also works on mobile."
            : "Select any component to view it."}
        </Vehicle>
        <Jess reference={wishReference(v.wish)} current={key} onShow={focus} />
        <section className={s.panel}>
          <small>
            Original request · {v.wish.vehicle} · Airbags {v.wish.airbags}
          </small>
          {v.wish.items.map((i) => (
            <p key={identity(i)}>
              {titleOf(i)}
              {i.note ? " — " + i.note : ""}
            </p>
          ))}
          {v.wish.notes && <strong>{v.wish.notes}</strong>}
        </section>
      </div>
      <div className={s.stack}>
        <section className={s.panel}>
          <Status v={v} />
          <h2>{v.wish.label}</h2>
          {q && (
            <div className={s.item}>
              <div className={s.between}>
                <b>Published revision {q.number}</b>
                <b>
                  {decision
                    ? (v.closed ? "Final" : "Selected") +
                      " · " +
                      usd(decision.total)
                    : usd(totals(q.rows, q).total)}
                </b>
              </div>
              <small>
                {q.viewed
                  ? "Viewed " + new Date(q.viewed).toLocaleString()
                  : "Awaiting first view"}{" "}
                · Link only
              </small>
              <div className={s.row}>
                <a
                  className={s.primary}
                  target="_blank"
                  rel="noopener"
                  href={link}
                >
                  View customer estimate ↗
                </a>
                <Copy label="Copy private link" text={link} />
              </div>
              <details>
                <summary>Preview text and email</summary>
                <p>
                  Goode’s Offroad · Your estimate for {v.wish.vehicle} is ready
                  to review. Open your private link to compare items and ask
                  questions.
                </p>
                <Copy
                  label="Copy message"
                  text={
                    "Goode’s Offroad · Your estimate is ready to review. " +
                    link
                  }
                />
                <p>No email or text is sent.</p>
              </details>
            </div>
          )}
          {showDraft && (
            <>
              <div className={s.between}>
                <h3>
                  Estimate · {d.rows.length}{" "}
                  {d.rows.length === 1 ? "item" : "items"}
                </h3>
                <small>{dirty ? "Unsaved changes" : "Private draft"}</small>
              </div>
              <SearchParts pick={select} />
              {target && (
                <ActionPicker
                  key={target}
                  target={target}
                  add={add}
                  cancel={() => pick("")}
                />
              )}
              {error && <p role="alert">{error}</p>}
              <Lines
                d={d}
                update={update}
                editing={editing}
                edit={edit}
                pick={focus}
              />
              <details>
                <summary>
                  Pricing settings · {usd(d.rate)}/hr · {d.tax / 100}% tax
                </summary>
                <div className={s.fields}>
                  <Field
                    label="Default rate · $/hr"
                    n={d.rate}
                    onChange={(rate) => update({ ...d, rate: rate ?? 0 })}
                  />
                  <Field
                    label="Tax rate · %"
                    n={d.tax}
                    max={10000}
                    onChange={(tax) => update({ ...d, tax: tax ?? 0 })}
                  />
                </div>
                <button
                  className={s.link}
                  onClick={() =>
                    update({
                      ...d,
                      rows: d.rows.map((r) =>
                        r.hours === null
                          ? r
                          : {
                              ...r,
                              rate: d.rate,
                              labor: Math.round((r.hours * d.rate) / 100),
                            },
                      ),
                    })
                  }
                >
                  Apply rate to all hourly items
                </button>
                <label className={s.check}>
                  <input
                    type="checkbox"
                    checked={d.taxLabor}
                    onChange={(e) =>
                      update({ ...d, taxLabor: e.target.checked })
                    }
                  />
                  Tax labor as well as parts
                </label>
              </details>
              <Total rows={d.rows} basis={d} label="Estimate total" />
              <small>
                Sample shop rates and tax. Check all supplier listings and
                fitment. Missing prices must be entered before publishing.
              </small>
              <details>
                <summary>Review customer-facing work</summary>
                {d.rows.map((r, i) => (
                  <div key={i} className={s.item}>
                    <b>{titleOf(r.item)}</b>
                    <p>{r.info}</p>
                    {r.sharePhoto && r.photo && (
                      <Image
                        unoptimized
                        width={640}
                        height={480}
                        className={s.photo}
                        src={r.photo}
                        alt="Shared inspection"
                      />
                    )}
                  </div>
                ))}
              </details>
              <label className={s.check}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => confirm(e.target.checked)}
                />
                I reviewed fitment, prices, sample tax and the customer-facing
                information.
                {q
                  ? " A new revision will require a new customer decision."
                  : ""}
              </label>
              <div className={s.row}>
                <button
                  className={s.btn}
                  disabled={busy || !d.rows.length}
                  onClick={() => send({ ...base, op: "save", draft: d })}
                >
                  Save draft
                </button>
                <button
                  className={s.primary}
                  disabled={busy || pending || !checked}
                  onClick={() =>
                    send({ ...base, op: "publish", draft: d, reviewed: true })
                  }
                >
                  {q
                    ? "Publish revision " + (q.number + 1)
                    : "Publish estimate"}{" "}
                  <ArrowRight size={16} />
                </button>
              </div>
              {q && !v.dirty && (
                <button
                  className={s.link}
                  onClick={() => {
                    set(v.draft);
                    modify(false);
                    revise(false);
                    confirm(false);
                  }}
                >
                  Discard edits
                </button>
              )}
            </>
          )}
          {!showDraft && q && (
            <>
              <h3>
                {v.closed
                  ? "Visit summary"
                  : decision
                    ? "Customer decisions"
                    : "Published work"}
              </h3>
              <table className={s.workLines} aria-label="Service breakdown">
                <thead>
                  <tr>
                    <th scope="col">Service</th>
                    <th scope="col">Status</th>
                    <th scope="col">{decision ? "Included" : "With tax"}</th>
                  </tr>
                </thead>
                <tbody>
                  {q.rows.map((r, i) => {
                    const a = amount(r, q);
                    const included = !decision || selected.includes(i);
                    return (
                      <tr key={i}>
                        <th scope="row">
                          <button
                            className={s.projectLink}
                            onClick={() => focus(r.item.key)}
                          >
                            {titleOf(r.item)}
                          </button>
                          <small>
                            {usd(a.part)} parts · {usd(a.labor)} labor ·{" "}
                            {usd(a.tax)} tax
                          </small>
                        </th>
                        <td>
                          <Phase label={lineStage(v, i)} />
                          {v.started &&
                            !v.closed &&
                            included &&
                            !v.done.includes(i) && (
                              <button
                                className={s.btn}
                                disabled={busy}
                                onClick={() =>
                                  send({ ...base, op: "finishItem", index: i })
                                }
                              >
                                Mark complete
                              </button>
                            )}
                        </td>
                        <td>{included ? usd(a.total) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <Total
                rows={decision ? selected.map((i) => q.rows[i]) : q.rows}
                basis={q}
                label={
                  v.closed
                    ? "Final total"
                    : decision
                      ? "Selected total"
                      : "Published total"
                }
              />
              {!locked && (
                <button className={s.btn} onClick={() => revise(true)}>
                  Revise estimate
                </button>
              )}
              {decision && !locked && selected.length > 0 && (
                <button
                  className={s.primary}
                  disabled={busy}
                  onClick={() => send({ ...base, op: "start" })}
                >
                  Start selected work · Demo
                </button>
              )}
              {decision && !v.closed && (v.started || !selected.length) && (
                <>
                  <label>
                    Visit summary for customer
                    <textarea
                      maxLength={500}
                      disabled={busy}
                      value={summary}
                      onChange={(e) => note(e.target.value)}
                    />
                  </label>
                  <button
                    className={s.primary}
                    disabled={busy || v.done.length !== selected.length}
                    onClick={() => send({ ...base, op: "close", summary })}
                  >
                    Close demo visit
                  </button>
                </>
              )}
              {v.closed && <p>{v.summary || "Visit closed."}</p>}
            </>
          )}
          {v.quotes.length > 1 && (
            <details>
              <summary>Revision history</summary>
              {v.quotes.map((r) => (
                <p key={r.number}>
                  Rev {r.number} · {usd(totals(r.rows, r).total)} ·{" "}
                  {r.decision
                    ? usd(r.decision.total) + " selected"
                    : "No decision"}
                </p>
              ))}
            </details>
          )}
        </section>
        <Thread
          v={v}
          onSend={(text, about) =>
            send({
              ...base,
              op: "reply",
              text,
              about,
              revision: q?.number ?? 0,
            })
          }
        />
      </div>
    </div>
  );
}
export function Shop() {
  const [summary, note] = useState(""),
    [desk, set] = useState<Workspace>(),
    [current, choose] = useState(""),
    [tab, show] = useState("Projects"),
    [readError, readFailure] = useState(""),
    [error, report] = useState(""),
    [busy, wait] = useState(false),
    [unsaved, dirty] = useState(false),
    [draft, make] = useState<Wish>(),
    [target, pick] = useState(""),
    [nonce, renew] = useState(fresh);
  const seq = useRef(0);
  async function refresh() {
    const request = ++seq.current;
    try {
      const r = await call({ op: "desk", shop: operator() });
      if (request === seq.current) {
        set(r.desk);
        readFailure("");
        try {
          localStorage.setItem("cruiser.visit.ownIntake", r.desk!.intake);
        } catch {}
      }
    } catch (e) {
      if (request === seq.current) readFailure(err(e));
    }
  }
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const route = location.hash.slice(1);
      if (route === "inbox") show("Inbox");
      else if (route === "history") show("History");
      else choose(route);
      void refresh();
    });
    const stop = watchVisits(refresh);
    return () => {
      cancelAnimationFrame(frame);
      stop();
    };
  }, []);
  async function send(cmd: Command) {
    if (busy) return false;
    wait(true);
    report("");
    seq.current++;
    try {
      const r = await call(cmd);
      seq.current++;
      // A failed close must keep the draft note available for retry.
      if (cmd.op === "close") note("");
      if (r.desk) set(r.desk);
      else await refresh();
      if (r.id) {
        open(r.id);
        make(undefined);
        renew(fresh());
      }
      return true;
    } catch (e) {
      report(err(e));
      return false;
    } finally {
      wait(false);
    }
  }
  function listPath(page: string) {
    return (
      location.pathname + (page === "Projects" ? "" : "#" + page.toLowerCase())
    );
  }
  function open(id: string, backTo = tab) {
    show(backTo);
    note("");
    choose(id);
    history.replaceState(
      null,
      "",
      id ? location.pathname + "#" + id : listPath(backTo),
    );
    window.scrollTo(0, 0);
  }
  const visit = desk?.visits.find((v) => v.id === current);
  const backTo = visit?.closed ? "History" : tab;
  const inbox = desk?.visits.filter(inInbox) ?? [];
  const priority = (v: Visit) => (needsReply(v) ? 2 : !latest(v) ? 1 : 0);
  const visible = desk?.visits
    .filter((v) =>
      tab === "History" ? !!v.closed : tab === "Inbox" ? inInbox(v) : !v.closed,
    )
    .sort((a, b) =>
      tab === "History"
        ? (b.closed ?? "").localeCompare(a.closed ?? "")
        : priority(b) - priority(a) ||
          (b.messages.at(-1)?.at ?? b.at).localeCompare(
            a.messages.at(-1)?.at ?? a.at,
          ),
    );
  function create(w: Wish) {
    make(w);
    renew(fresh());
    pick("");
    report("");
  }
  return (
    <div className={s.root}>
      <div className={s.bar}>
        <div>
          <span className={s.brand}>
            Goode’s <i>Offroad</i>
          </span>
          <small>Shop workspace</small>
        </div>
        <div className={s.row}>
          {visit && (
            <button
              className={s.btn}
              onClick={() =>
                document
                  .getElementById("messages")
                  ?.scrollIntoView({ block: "center" })
              }
            >
              {needsReply(visit) ? "Reply to customer" : "Conversation"} ·{" "}
              {visit.messages.length}
            </button>
          )}
          <a
            className={s.link}
            href="/visit-guide"
            target="_blank"
            rel="noopener"
          >
            Test plan
          </a>
          <button
            className={s.btn}
            onClick={() => {
              report("");
              void refresh();
            }}
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>
      {(error || readError) && (
        <p className={s.warning} role="alert">
          {error || readError}
        </p>
      )}
      {visit || draft ? (
        <button
          className={s.link}
          onClick={() => {
            if (
              (draft || unsaved || summary.trim()) &&
              !window.confirm(
                "Return to " + backTo + "? Unsaved edits will be lost.",
              )
            )
              return;
            make(undefined);
            dirty(false);
            open("", backTo);
          }}
        >
          <ChevronLeft size={16} />
          {backTo}
        </button>
      ) : null}
      {current && current !== "inbox" && !visit && desk && (
        <p className={s.warning} role="status">
          This request belongs to another workspace. Open Inbox in the browser
          that created the intake link.
        </p>
      )}
      {visit ? (
        <Editor
          summary={summary}
          onDirty={dirty}
          note={note}
          key={visit.id + "." + visit.version}
          v={visit}
          busy={busy}
          send={send}
        />
      ) : !desk ? (
        <p>Connecting to your private test workspace…</p>
      ) : draft ? (
        <div className={s.grid}>
          <Vehicle
            items={draft.items}
            focus={target}
            onPick={pick}
            body={draft.body}
          >
            Click a part to start the project.
          </Vehicle>
          <div className={s.panel}>
            <h2>New visit</h2>
            <label>
              Project or sample customer
              <input
                maxLength={60}
                value={draft.label}
                onChange={(e) => make({ ...draft, label: e.target.value })}
              />
            </label>
            <label>
              Vehicle
              <input
                maxLength={100}
                value={draft.vehicle}
                onChange={(e) =>
                  make({
                    ...draft,
                    vehicle: e.target.value,
                    reference: undefined,
                  })
                }
              />
            </label>
            <label>
              Airbags
              <select
                value={draft.airbags}
                onChange={(e) =>
                  make({ ...draft, airbags: e.target.value as Wish["airbags"] })
                }
              >
                {["unknown", "yes", "no"].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <SearchParts pick={pick} />
            {target && (
              <ActionPicker
                target={target}
                key={target}
                cancel={() => pick("")}
                add={(i) => {
                  if (draft.items.length >= 32) {
                    report("This demo supports up to 32 items.");
                    return;
                  }
                  if (draft.items.some((x) => identity(x) === identity(i))) {
                    report("Already included.");
                    return;
                  }
                  make({ ...draft, items: [...draft.items, i] });
                  pick("");
                }}
              />
            )}
            {draft.items.map((i, n) => (
              <div className={s.between} key={identity(i)}>
                <div>
                  <b>{titleOf(i)}</b>
                  <small>{i.priority}</small>
                  {i.note && <p>{i.note}</p>}
                </div>
                <button
                  onClick={() =>
                    make({
                      ...draft,
                      items: draft.items.filter((_, j) => j !== n),
                    })
                  }
                >
                  Remove
                </button>
              </div>
            ))}
            <p>{draft.notes}</p>
            <button
              className={s.primary}
              disabled={
                busy ||
                draft.items.length > 32 ||
                !draft.items.length ||
                !draft.label.trim() ||
                !draft.vehicle.trim()
              }
              onClick={() =>
                send({ op: "create", shop: operator(), wish: draft, nonce })
              }
            >
              Create estimate draft
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className={s.hero}>
            <div>
              <small>Goode’s Offroad</small>
              <h1>Shop projects</h1>
              <p>
                Find incoming requests and messages in Inbox. Projects includes
                walk-ins.
              </p>
            </div>
            <div className={s.row}>
              <button className={s.primary} onClick={() => create(blankWish())}>
                <Plus size={16} />
                New visit
              </button>
              <button className={s.btn} onClick={() => create(example())}>
                Sample visit
              </button>
            </div>
          </div>
          <div className={s.workspace}>
            <section className={s.panel}>
              <div className={s.row}>
                {tabs.map((t) => (
                  <button
                    className={s.chip}
                    aria-pressed={tab === t}
                    key={t}
                    aria-label={t}
                    onClick={() => {
                      show(t);
                      void refresh();
                      history.replaceState(null, "", listPath(t));
                    }}
                  >
                    {t}
                    {t === "Inbox" && " · " + inbox.length}
                  </button>
                ))}
              </div>
              {!visible?.length && (
                <p>
                  {tab === "Inbox"
                    ? "Owner requests and conversations appear here. For another browser, send the owner your intake link first."
                    : tab === "History"
                      ? "Closed visits will appear here."
                      : "Ready for the first request."}
                </p>
              )}
              {!!visible?.length && (
                <table className={s.queue}>
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th>Status</th>
                      <th>Latest activity</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((v) => {
                      const q = latest(v),
                        m = v.messages.at(-1);
                      return (
                        <tr key={v.id}>
                          <td>
                            <button
                              className={s.projectLink}
                              onClick={() => open(v.id)}
                            >
                              {v.wish.label} ↗
                            </button>
                            <small>
                              #{v.id.slice(0, 6).toUpperCase()} ·{" "}
                              {v.wish.vehicle}
                            </small>
                          </td>
                          <td>
                            <Phase label={stage(v)} />
                            {needsReply(v) && (
                              <small className={s.replyFlag}>
                                Reply needed
                              </small>
                            )}
                          </td>
                          <td>
                            {m && !v.closed ? (
                              <button
                                className={s.threadLink}
                                onClick={() => {
                                  open(v.id);
                                  requestAnimationFrame(() =>
                                    document
                                      .getElementById("messages")
                                      ?.scrollIntoView({ block: "center" }),
                                  );
                                }}
                              >
                                {m.from} · {m.text}
                              </button>
                            ) : (
                              <span>
                                {v.closed
                                  ? v.done.length +
                                    " completed · " +
                                    ((q?.rows.length ?? 0) - v.done.length) +
                                    " deferred"
                                  : q
                                    ? "Revision " + q.number
                                    : (v.origin === "counter"
                                        ? "Walk-in"
                                        : "Owner list") +
                                      " · " +
                                      v.wish.items.length +
                                      " items"}
                              </span>
                            )}
                            <small>
                              {new Date(
                                v.closed ?? m?.at ?? q?.issued ?? v.at,
                              ).toLocaleString()}
                            </small>
                          </td>
                          <td>
                            {q
                              ? usd(
                                  q.decision?.total ?? totals(q.rows, q).total,
                                )
                              : "—"}
                            <small>
                              {v.closed
                                ? "Final"
                                : q?.decision
                                  ? "Selected"
                                  : q
                                    ? "Quoted"
                                    : "To price"}
                            </small>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </section>
            <section className={s.panel}>
              <h3>Receive an owner list</h3>
              <p>
                Open the owner list here or copy its link to another device.
                Requests will arrive in this workspace.
              </p>
              <div className={s.row}>
                <a
                  href={intakeURL(desk.intake)}
                  className={s.btn}
                  target="_blank"
                  rel="noopener"
                >
                  Open owner list ↗
                </a>
                <Copy label="Copy intake link" text={intakeURL(desk.intake)} />
              </div>
              <label>
                Import an owner’s digital copy
                <input
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file)
                      try {
                        create(await importList(file));
                      } catch (e) {
                        report(err(e));
                      }
                  }}
                />
              </label>
              <p>
                Use fictional data only. Shop access is tied to this browser.
                The private demo store expires after 30 days of inactivity.
              </p>
            </section>
          </div>
        </>
      )}
      <p className={s.foot}>
        Independent demonstration · Simulated work only · No purchases, real
        messages or charges.
      </p>
    </div>
  );
}

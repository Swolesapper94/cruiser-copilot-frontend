"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Box, MessageCircle, RefreshCw, Printer, Check } from "lucide-react";
import {
  amount,
  lineStage,
  latest,
  titleOf,
  wishReference,
  totals,
  usd,
  type PublicVisit,
} from "./model";
import { watchVisits, call } from "./client";
import { Phase, Thread, Total, Vehicle, Status } from "./Common";
import { Jess } from "../components/explorer/Jess";
import type { Command } from "./store";
import s from "./visits.module.css";
function jump(id: string) {
  requestAnimationFrame(() => {
    const section = document.getElementById(id);
    const field = section?.querySelector("textarea");
    if (id === "messages" && field) {
      field.focus({ preventScroll: true });
      field.scrollIntoView({ block: "center" });
    } else section?.scrollIntoView({ block: "start" });
  });
}
function Summary({
  v,
  send,
  busy,
}: {
  v: PublicVisit;
  send: (cmd: Command) => Promise<boolean>;
  busy: boolean;
}) {
  const q = latest(v),
    decision = q?.decision;
  const [picks, pick] = useState<number[]>([]),
    [focus, set] = useState(""),
    [review, show] = useState(false),
    [agreed, check] = useState(false),
    [draft, forward] = useState({ id: 0, initial: "", about: "" });
  const selected = decision?.selected ?? picks;
  const rows = q?.rows ?? [],
    chosen = rows.filter((r, i) => selected.includes(i)),
    items = q ? rows.map((r) => r.item) : v.wish.items;
  const total = q ? totals(chosen, q).total : 0;
  const estimate = q
    ? {
        revision: q.number,
        tax: { rate: q.tax, labor: q.taxLabor },
        lines: rows.map((r, i) => ({
          key: r.item.key,
          title: titleOf(r.item),
          note:
            r.info +
            (r.item.action === "Inspect"
              ? " Inspection does not include replacement."
              : ""),
          part: amount(r, q).part,
          labor: r.labor,
          selected: selected.includes(i),
        })),
      }
    : undefined;
  const requested = rows.flatMap((r, i) =>
    r.item.priority === "Requested" ? [i] : [],
  );
  const prior = v.quotes.at(-2);
  function preview(key: string) {
    set(key);
    jump("vehicle");
  }
  function choose(next: number[]) {
    pick(next);
    show(false);
    check(false);
  }
  const access = location.hash.slice(1);
  return (
    <>
      <div className={s.hero}>
        <div>
          <small>
            {v.wish.label} · {v.wish.vehicle}
          </small>
          <h1>
            {v.closed
              ? "Your visit summary"
              : v.started
                ? "Your service is underway"
                : decision
                  ? "Your choices"
                  : q
                    ? "Your estimate"
                    : "Your request"}
          </h1>
          <p>
            {v.closed
              ? "Check completed and deferred items below, then print your summary."
              : q
                ? "Review each item and explore the proposed work in 3D."
                : "Your list reached the test shop. The estimate will appear here when published."}
          </p>
        </div>
        <div className={s.row}>
          <Jess
            key={selected.join()}
            reference={wishReference(v.wish)}
            current={focus}
            estimate={estimate}
            onShow={preview}
            onForward={
              v.closed
                ? undefined
                : (initial, about) => {
                    forward({ initial, about, id: draft.id + 1 });
                    jump("messages");
                  }
            }
          />
          <button className={s.btn} onClick={() => jump("messages")}>
            <MessageCircle size={16} />
            {v.closed
              ? "Conversation"
              : v.messages.at(-1)?.from === "Shop"
                ? "Read shop reply"
                : "Ask the shop"}{" "}
            · {v.messages.length}
          </button>
        </div>
      </div>
      <div className={s.grid}>
        <div className={s.sticky} id="vehicle">
          <Vehicle body={v.wish.body} items={items} focus={focus} onPick={set}>
            Illustrative model · Viewing a part never selects work
          </Vehicle>
          <div className={s.panel}>
            <Status v={v} />
            {v.summary && (
              <p>
                <strong>Shop note</strong>
                <br />
                {v.summary}
              </p>
            )}
            {v.wish.notes && <p>{v.wish.notes}</p>}
            {v.wish.items.map(
              (i) =>
                i.note && (
                  <small key={titleOf(i)}>
                    {titleOf(i)} · {i.note}
                  </small>
                ),
            )}
          </div>
        </div>
        <div className={s.stack}>
          {v.revising && (
            <div className={s.callout} role="status">
              <strong>The shop is updating this estimate.</strong>
              <p>
                The last published prices are shown for reference. Review the
                new revision when it arrives.
              </p>
            </div>
          )}
          {prior && q && (
            <div className={s.callout}>
              {!v.closed && (
                <>
                  <b>Updated estimate · Revision {q.number}</b>
                  <p>
                    The full estimate changed from{" "}
                    {usd(totals(prior.rows, prior).total)} to{" "}
                    {usd(totals(q.rows, q).total)}.{" "}
                    {decision
                      ? "Your latest decision is shown below."
                      : "Please review again. Earlier selections do not carry over."}
                  </p>
                </>
              )}
              <details>
                <summary>Previous revisions</summary>
                {v.closed && (
                  <p>
                    Revision {q.number} · {usd(totals(q.rows, q).total)} quoted
                    before selections
                  </p>
                )}
                {v.quotes.slice(0, -1).map((old) => (
                  <div key={old.number}>
                    <b>
                      Revision {old.number} ·{" "}
                      {old.decision
                        ? usd(old.decision.total) + " selected"
                        : "No decision"}
                    </b>
                    {old.rows.map((r, i) => (
                      <p key={i}>
                        {titleOf(r.item)} · {usd(amount(r, old).total)} ·{" "}
                        {r.info}
                      </p>
                    ))}
                  </div>
                ))}
              </details>
            </div>
          )}
          <section className={s.panel}>
            <div className={s.between}>
              <h2>
                {q
                  ? decision
                    ? "Your services"
                    : "Proposed work"
                  : "Requested items"}
              </h2>
              <small>
                {items.length} {items.length === 1 ? "item" : "items"}
              </small>
            </div>
            {!q ? (
              v.wish.items.map((i, n) => (
                <button
                  key={n}
                  className={s.line}
                  onClick={() => preview(i.key)}
                >
                  {titleOf(i)}
                  <Box size={17} />
                </button>
              ))
            ) : (
              <>
                {rows.map((r, i) => {
                  const a = amount(r, q),
                    yes = selected.includes(i);
                  return (
                    <article key={i} className={s.item} data-selected={yes}>
                      <div className={s.between}>
                        <Phase label={lineStage(v, i)} />
                        <strong>{usd(a.total)}</strong>
                      </div>
                      <h3>{titleOf(r.item)}</h3>
                      <p>{r.info}</p>
                      {r.item.action === "Inspect" && (
                        <small>
                          Inspection only. Additional work needs a separate
                          decision.
                        </small>
                      )}
                      {r.photo && (
                        <Image
                          unoptimized
                          width={640}
                          height={480}
                          className={s.photo}
                          src={r.photo}
                          alt={"Inspection · " + titleOf(r.item)}
                        />
                      )}
                      <small>
                        {r.qty > 1 ? r.qty + " × " + usd(r.unit!) + " · " : ""}
                        Parts {usd(a.part)} · Labor {usd(a.labor)} · Tax{" "}
                        {usd(a.tax)}
                      </small>
                      <div className={s.between}>
                        <button
                          className={s.link}
                          onClick={() => preview(r.item.key)}
                        >
                          <Box size={16} />
                          {r.item.build ? "Compare in 3D" : "See in 3D"}
                        </button>
                        {!decision && !v.revising && (
                          <button
                            className={s.chip}
                            aria-label={
                              (yes ? "Remove " : "Select ") + titleOf(r.item)
                            }
                            aria-pressed={yes}
                            onClick={() =>
                              choose(
                                yes
                                  ? selected.filter((j) => j !== i)
                                  : [...picks, i],
                              )
                            }
                          >
                            {yes ? <Check size={15} /> : null}
                            {yes ? "Selected" : "Select"}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
                {!decision && !v.revising && (
                  <div className={s.row}>
                    <button className={s.btn} onClick={() => choose(requested)}>
                      Select requested only
                    </button>
                    <button className={s.link} onClick={() => choose([])}>
                      Defer all
                    </button>
                  </div>
                )}
                {!decision && (
                  <div className={s.between}>
                    <span>Full estimate</span>
                    <b>{usd(totals(rows, q).total)}</b>
                  </div>
                )}
                <Total
                  rows={chosen}
                  basis={q}
                  label={v.closed ? "Final total" : "Selected total"}
                />
                {v.revising ? null : !decision ? (
                  !review ? (
                    <button className={s.primary} onClick={() => show(true)}>
                      Review {selected.length ? "my choices" : "deferral"}
                    </button>
                  ) : (
                    <div className={s.item}>
                      <h3>Review decision</h3>
                      {rows.map((r, i) => (
                        <p key={i}>
                          {selected.includes(i) ? "Selected" : "Deferred"} ·{" "}
                          {titleOf(r.item)}
                        </p>
                      ))}
                      <label className={s.check}>
                        <input
                          type="checkbox"
                          checked={agreed}
                          onChange={(e) => check(e.target.checked)}
                        />
                        Confirm {selected.length} selected{" "}
                        {selected.length === 1 ? "item" : "items"} for{" "}
                        {usd(total)} in the demo. No actual work or payment is
                        authorized.
                      </label>
                      <button
                        className={s.primary}
                        disabled={!agreed || busy}
                        onClick={() =>
                          send({
                            op: "decide",
                            access,
                            selected,
                            revision: q.number,
                            total,
                            confirmed: true,
                          })
                        }
                      >
                        Confirm in demo · {usd(total)}
                      </button>
                      <button
                        className={s.link}
                        onClick={() => {
                          show(false);
                          check(false);
                        }}
                      >
                        Back to choices
                      </button>
                    </div>
                  )
                ) : (
                  <p role="status" className={s.callout}>
                    {v.closed ? "Visit closed." : "Decision recorded."}{" "}
                    {v.closed
                      ? v.done.length + " completed"
                      : selected.length + " selected"}{" "}
                    · {rows.length - selected.length} deferred ·{" "}
                    {usd(decision.total)}. No payment collected.
                  </p>
                )}
              </>
            )}
            <button className={s.link} onClick={() => window.print()}>
              <Printer size={16} /> Print summary
            </button>
          </section>
          <Thread
            key={draft.id}
            v={v}
            customer
            initial={draft.initial}
            about={draft.about}
            onSend={(text, about) =>
              send({ op: "ask", access, text, about, revision: q?.number ?? 0 })
            }
          />
        </div>
      </div>
    </>
  );
}
export function Portal() {
  const [v, read] = useState<PublicVisit>(),
    [error, report] = useState(""),
    [readError, warn] = useState(""),
    [busy, wait] = useState(false);
  const seq = useRef(0);
  async function refresh() {
    const access = location.hash.slice(1),
      n = ++seq.current;
    if (!/^[a-f0-9]{32}\.[a-f0-9]{32}$/.test(access)) {
      warn("Open the private link on your estimate to see your visit.");
      return;
    }
    try {
      const data = await call({ op: "open", access });
      if (n === seq.current) {
        warn("");
        read(data.visit);
      }
    } catch (e) {
      if (n === seq.current) warn((e as Error).message);
    }
  }
  useEffect(() => {
    const frame = requestAnimationFrame(() => void refresh());
    const stop = watchVisits(refresh);
    const change = () => location.reload();
    window.addEventListener("hashchange", change);
    return () => {
      cancelAnimationFrame(frame);
      stop();
      window.removeEventListener("hashchange", change);
    };
  }, []);
  async function send(cmd: Command) {
    if (busy) return false;
    wait(true);
    report("");
    seq.current++;
    try {
      const result = await call(cmd);
      seq.current++;
      warn("");
      read(result.visit);
      return true;
    } catch (e) {
      report((e as Error).message);
      void refresh();
      return false;
    } finally {
      wait(false);
    }
  }
  return (
    <main className={s.root}>
      <div className={s.bar}>
        <div>
          <span className={s.brand}>
            Goode’s <i>Offroad</i>
          </span>
          <small>Service estimate</small>
        </div>
        <button
          className={s.btn}
          onClick={() => {
            report("");
            void refresh();
          }}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>
      {(error || readError) && (
        <p role="alert" className={s.warning}>
          {error || readError}
        </p>
      )}
      {v ? (
        <Summary
          key={v.id + "." + v.quotes.length}
          v={v}
          send={send}
          busy={busy}
        />
      ) : (
        !error && !readError && <p>Opening your estimate…</p>
      )}
      <footer className={s.foot}>
        Goode’s Offroad · Independent demonstration · Sample USD prices and tax
        · Powered by Cruiser Copilot
      </footer>
    </main>
  );
}

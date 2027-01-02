"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Copy, Download, Printer } from "lucide-react";
import { chapters } from "./reviewSteps";
import s from "./guide.module.css";
const options = ["Not run", "Pass", "Fail", "Skip"] as const;
type Result = { status: string; note: string };
const empty = { status: options[0], note: "" };
const allSteps = chapters.flatMap((c) => c.steps);
const followUp = new Set([
  "locate",
  "trace",
  "motion",
  "variant",
  "conflict",
  "checks",
  "safe",
  "frame",
  "work",
  "pack",
  "send",
  "intake",
  "edit",
  "publish",
  "compare",
  "cost",
  "advisor",
  "decide",
  "revise",
  "finish",
  "reconcile",
]);
const changed = chapters.map((ch) => ({
  ...ch,
  steps: ch.steps.filter((t) => followUp.has(t.id)),
}));
const rerunSteps = changed.flatMap((ch) => ch.steps);
const num = (n: number) => String(n).padStart(2, "0");
function localPortal() {
  try {
    const u = new URL(
      localStorage.getItem("cruiser.visit.last") ??
        localStorage.getItem("cruiser.visit.last.jp91spare") ??
        "",
    );
    if (
      u.origin === location.origin &&
      u.pathname === "/customer/estimate" &&
      /^#[a-f0-9]{32}\.[a-f0-9]{32}$/.test(u.hash)
    )
      return u.pathname + u.hash;
  } catch {}
  return "/workshop";
}
export function Guide({ live }: { live: boolean }) {
  const [rerun, select] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      select(new URLSearchParams(location.search).has("retest")),
    );
    return () => cancelAnimationFrame(frame);
  }, []);
  return <Checklist key={String(rerun)} live={live} rerun={rerun} />;
}
function Checklist({ live, rerun }: { live: boolean; rerun: boolean }) {
  const key = rerun ? "cruiser.review.handoffs.v1" : "cruiser.review.v2";
  const steps = rerun ? rerunSteps : allSteps;
  const sections = rerun ? changed : chapters;
  const count = (status: string, results: Record<string, Result>) =>
    steps.filter((t) => results[t.id]?.status === status).length;
  const [records, set] = useState<Record<string, Result>>({}),
    [storage, mark] = useState("Loading notes…"),
    [portal, link] = useState("/workshop"),
    [message, notify] = useState(""),
    [manual, show] = useState("");
  const env = live ? "Live" : "Preview";
  useEffect(() => {
    const refresh = () => link(localPortal());
    const frame = requestAnimationFrame(() => {
      refresh();

      try {
        const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
        set(
          Object.fromEntries(
            steps.flatMap(({ id }) => {
              const r = saved?.[id];
              return options.includes(r?.status) && typeof r.note === "string"
                ? [[id, r]]
                : [];
            }),
          ),
        );
        mark("Saved in this browser");
      } catch {
        mark("Storage unavailable · save a copy");
      }
    });
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [steps, key]);
  function update(id: string, values: Partial<Result>) {
    const next = { ...records, [id]: { ...(records[id] ?? empty), ...values } };
    set(next);
    notify("");
    show("");
    try {
      localStorage.setItem(key, JSON.stringify(next));
      mark("Saved in this browser");
    } catch {
      mark("Storage unavailable · save a copy");
    }
  }
  const passed = count("Pass", records),
    failed = count("Fail", records),
    skipped = count("Skip", records),
    done = passed + failed + skipped;
  const summary = done + " of " + steps.length + " reviewed",
    totals =
      passed + " passed · " + failed + " failed · " + skipped + " skipped";
  function report() {
    return [
      "Cruiser Copilot | " + env + (rerun ? " handoff retest" : " site review"),
      location.host + " · " + new Date().toLocaleDateString(),
      summary,
      totals,
      "",
      ...steps.map(({ id, title }, i) => {
        const r = records[id] ?? empty;
        return (
          num(allSteps.indexOf(steps[i]) + 1) +
          ". " +
          title +
          " [" +
          r.status +
          "]" +
          (r.note.trim() ? "\n" + r.note.trim() : "")
        );
      }),
    ].join("\n");
  }
  async function copy() {
    const text = report();
    try {
      await navigator.clipboard.writeText(text);
      notify("Copied · paste in chat");
      show("");
    } catch {
      show(text);
      notify("Select and copy the text below");
    }
  }
  function save() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([report()], { type: "text/plain;charset=utf-8" }),
    );
    a.download =
      "Cruiser-Copilot-review-" +
      new Date().toISOString().slice(0, 10) +
      ".txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    notify("Notes exported");
  }
  return (
    <main className={s.guide}>
      <header className={s.hero}>
        <div className={s.wrap}>
          <div className={s.brand}>
            <div>
              <i aria-hidden="true" />
              <b>CRUISER</b> COPILOT <small>{env}</small>
            </div>
            <a href="/" target="_blank" rel="noopener">
              Open site <ArrowUpRight />
            </a>
          </div>
          <h1>
            {rerun
              ? "Jess and shop handoffs"
              : "From first question to final estimate"}
          </h1>
          <p>
            Test Jess, build a project and walk through a visit on both sides of
            the counter. Open any test title in a new tab. Use fictional details
            only. Goode’s Offroad is a demo workspace.{" "}
            {rerun &&
              "Original test numbers are preserved. Retest notes are saved separately."}
          </p>
        </div>
      </header>
      <div className={s.toolbar}>
        <div className={s.wrap}>
          <div className={s.progress}>
            <div>
              <strong>{summary}</strong>
              <progress
                value={done}
                max={steps.length}
                aria-label="Review progress"
              />
            </div>
            <span>{totals}</span>
          </div>
          <div className={s.actions}>
            <div>
              <button onClick={copy}>
                <Copy />
                Copy results
              </button>
              <button onClick={save}>
                <Download />
                Save notes
              </button>
              <button onClick={() => window.print()}>
                <Printer />
                Print
              </button>
            </div>
            <small role="status">{message || storage}</small>
          </div>
          {manual && (
            <textarea
              aria-label="Results to copy"
              value={manual}
              readOnly
              onFocus={(e) => e.target.select()}
            />
          )}
        </div>
      </div>
      <div className={s.wrap}>
        <nav>
          <a href={rerun ? "/visit-guide" : "/visit-guide?retest=1"}>
            {rerun ? "All 29 tests" : "Retest changes"}
          </a>
          {sections.map((c) => (
            <a key={c.id} href={"#" + c.id}>
              {c.tab}
            </a>
          ))}
        </nav>
        {sections.map((c, i) => (
          <section key={c.id} id={c.id}>
            <div className={s.title}>
              <span>{num(i + 1)}</span>
              <h2>{c.title}</h2>
              <small>About {c.minutes} min</small>
            </div>
            <p>{c.hint}</p>
            <div className={s.sheet}>
              {c.steps.map((t) => {
                const r = records[t.id] ?? empty;
                return (
                  <article key={t.id} data-status={r.status}>
                    <span className={s.number}>
                      {r.status === "Pass" ? (
                        <Check />
                      ) : (
                        num(allSteps.indexOf(t) + 1)
                      )}
                    </span>
                    <h3>
                      <a
                        target="_blank"
                        rel="noopener noreferrer"
                        href={t.href === "customer" ? portal : t.href}
                      >
                        {t.title}
                        <ArrowUpRight />
                      </a>
                    </h3>
                    <select
                      aria-label={"Result for " + t.title}
                      value={r.status}
                      onChange={(e) => update(t.id, { status: e.target.value })}
                    >
                      {options.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                    <div className={s.body}>
                      <b>{t.path}</b>
                      {t.question && <q>{t.question}</q>}
                      <p>{t.expected}</p>
                    </div>
                    <textarea
                      aria-label={"Notes for " + t.title}
                      placeholder="Notes or steps to reproduce"
                      value={r.note}
                      rows={2}
                      onChange={(e) => update(t.id, { note: e.target.value })}
                    />
                    <div className={s.paper}>
                      <strong>{r.status}</strong> {r.note}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
        <footer>
          Choose <b>Copy results</b> and paste the report back into chat.
          Comments stay in this browser until you share them. Use <b>Not run</b>{" "}
          to uncheck a test.
        </footer>
      </div>
    </main>
  );
}

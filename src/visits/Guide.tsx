"use client";
import { type MouseEvent, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Copy, Download, Printer } from "lucide-react";
import { chapters, type Role } from "./reviewSteps";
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
const visitSections = chapters.filter(
  (c) => c.id === "shop" || c.id === "customer",
);
const visitSteps = visitSections.flatMap((c) => c.steps);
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
  return "";
}
function lastRequest() {
  const customer = localPortal();
  try {
    const id = localStorage.getItem("cruiser.visit.last.shop") ?? "";
    if (customer && /^[a-f0-9]{32}$/.test(id)) return { customer, id };
  } catch {}
  return { customer, id: "" };
}
type Mode = "all" | "retest" | "visit";
export function Guide({ live }: { live: boolean }) {
  const [mode, select] = useState<Mode>("all");
  useEffect(() => {
    const param = new URLSearchParams(location.search).get("retest");
    const frame = requestAnimationFrame(() =>
      select(param === "visit" ? "visit" : param === null ? "all" : "retest"),
    );
    return () => cancelAnimationFrame(frame);
  }, []);
  return <Checklist key={mode} live={live} mode={mode} />;
}
function Checklist({ live, mode }: { live: boolean; mode: Mode }) {
  const rerun = mode !== "all";
  const visitOnly = mode === "visit";
  const key = rerun ? "cruiser.review.handoffs.v1" : "cruiser.review.v2";
  const savedSteps = rerun ? rerunSteps : allSteps;
  const steps = visitOnly ? visitSteps : savedSteps;
  const sections = visitOnly ? visitSections : rerun ? changed : chapters;
  const tabs = useRef<Partial<Record<Role, Window>>>({});
  // Keep unsaved work in the original tab. Never navigate a different visit
  // or a tab that has left this preview.
  function switchTab(event: MouseEvent<HTMLAnchorElement>, role?: Role) {
    if (
      !role ||
      event.button ||
      event.altKey ||
      event.shiftKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const url = new URL(event.currentTarget.href);
    if (url.origin !== location.origin || url.pathname === location.pathname)
      return;
    const tab = tabs.current[role];
    try {
      if (
        tab &&
        !tab.closed &&
        tab.location.origin === url.origin &&
        tab.location.pathname === url.pathname &&
        (role === "Owner"
          ? new URL(tab.location.href).searchParams.get("visit") === "project"
          : tab.location.hash === url.hash)
      ) {
        tab.focus();
        event.preventDefault();
        return;
      }
    } catch {
      /* A tab may have navigated to another origin. */
    }
    const next = window.open("", "_blank");
    if (!next) return;
    next.opener = null;
    next.location.replace(url.href);
    tabs.current[role] = next;
    event.preventDefault();
  }
  const count = (status: string, results: Record<string, Result>) =>
    steps.filter((t) => results[t.id]?.status === status).length;
  const [records, set] = useState<Record<string, Result>>({}),
    [storage, mark] = useState("Loading notes…"),
    [request, link] = useState({ customer: "", id: "" }),
    [message, notify] = useState(""),
    [manual, show] = useState("");
  const env = live ? "Live" : "Preview";
  useEffect(() => {
    const refresh = () => link(lastRequest());
    const frame = requestAnimationFrame(() => {
      refresh();

      try {
        const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
        set(
          Object.fromEntries(
            savedSteps.flatMap(({ id }) => {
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
  }, [savedSteps, key]);
  function destination(role: Role, id: string) {
    if (role === "Owner") return "/?visit=project";
    if (role === "Customer") return request.customer || "#test-send";
    return (
      "/workshop#" + (id === "intake" || !request.id ? "inbox" : request.id)
    );
  }
  function update(id: string, values: Partial<Result>) {
    const next = { ...records, [id]: { ...(records[id] ?? empty), ...values } };
    set(next);
    notify("");
    show("");
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
      localStorage.setItem(key, JSON.stringify({ ...saved, [id]: next[id] }));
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
            {visitOnly
              ? "One visit, from request to pickup"
              : rerun
                ? "Jess and shop handoffs"
                : "From first question to final estimate"}
          </h1>
          <p>
            {visitOnly
              ? "Start at #18 and follow one request through #29. Keep these tabs in the same browser on this preview. "
              : "Test Jess, build a project and walk through a visit on both sides of the counter. Open each test from its title. "}
            Goode’s Offroad is a demo workspace. Use fictional details only.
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
          <a
            href={
              visitOnly ? "/visit-guide?retest=1" : "/visit-guide?retest=visit"
            }
          >
            {visitOnly ? "All 21 retests" : "Start at #18"}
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
            {c.id === "shop" && request.id && (
              <p className={s.receipt} role="status">
                Last request in this browser ·{" "}
                <strong>#{request.id.slice(0, 6).toUpperCase()}</strong> · Match
                this number in the shop.
              </p>
            )}
            <div className={s.sheet}>
              {c.steps.map((t) => {
                const r = records[t.id] ?? empty;
                const role = t.route?.[0][0];
                const href = role ? destination(role, t.id) : t.href;
                const blocked = href.startsWith("#");
                return (
                  <article
                    key={t.id}
                    id={"test-" + t.id}
                    data-status={r.status}
                  >
                    <span className={s.number}>
                      {num(allSteps.indexOf(t) + 1)}
                    </span>
                    <h3>
                      <a
                        target={blocked ? undefined : "_blank"}
                        rel="noopener noreferrer"
                        href={href}
                        onClick={(e) => switchTab(e, role)}
                      >
                        <span className={s.mobileNumber}>
                          {num(allSteps.indexOf(t) + 1)} ·{" "}
                        </span>
                        {t.title}
                        {!blocked && <ArrowUpRight />}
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
                      {blocked && (
                        <p className={s.notice}>
                          No customer link yet.{" "}
                          <a href="#test-send">Send the request in #19</a>, then
                          publish in #22.
                        </p>
                      )}
                      {t.route ? (
                        t.route.map(([who, ...actions], group) => {
                          const url = destination(who, t.id);
                          return (
                            <div className={s.path} key={group}>
                              <a
                                className={s.role}
                                data-role={who}
                                href={url}
                                target={
                                  url.startsWith("#") ? undefined : "_blank"
                                }
                                rel="noopener noreferrer"
                                onClick={(e) => switchTab(e, who)}
                              >
                                {who}
                                {!url.startsWith("#") && (
                                  <ArrowUpRight size={13} />
                                )}
                              </a>
                              <ol>
                                {actions.map((action) => (
                                  <li key={action}>{action}</li>
                                ))}
                              </ol>
                            </div>
                          );
                        })
                      ) : (
                        <b>{t.path}</b>
                      )}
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

"use client";
import { useState, type FormEvent } from "react";
import { Clock3 } from "lucide-react";
import {
  emptyLabor,
  laborExercise,
  estimateLabor,
  rateSchema,
  sharingSchema,
  timeSchema,
  type LaborBook,
  type LaborGraph,
  type Sharing,
  type Rate,
  type TimeEntry,
} from "../explorer/labor";
import {
  currencyCodes,
  minor,
  units,
  type Draft,
} from "../explorer/sourcing";
import type { ServiceReview } from "../explorer/servicePlan";
import s from "./catalog.module.css";
import styles from "./sourcing.module.css";

const sharingNames = {
  intake: "Intake access and closure",
  holders: "Holder opening and closure",
  nozzles: "Six nozzle ends",
  identity: "Pump identification",
};
const names: Record<string, string> = {
  filter: "Fuel filter",
  inspect: "Pump inspection",
  replace: "Pump replacement",
  radiator: "Radiator",
  intercooler: "Intercooler proposal",
};
const job = (id: string) => names[id] ?? "C" + id.split("@")[1];
const duration = (n: number | null) => (n === null ? "On hold" : n + " min");
const formatCharge = (n: number | null, c: Rate["currency"] | null) =>
  n === null
    ? "On hold"
    : c
      ? new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: c,
        }).format(n / 10 ** units(c))
      : n === 0
        ? "0"
        : "On hold";
type Proof = TimeEntry | Rate | Sharing;
function citation(p: Proof) {
  return [
    p.kind,
    p.source,
    "rev " + p.revision,
    p.reviewer,
    p.reviewed,
    p.reason,
  ].join(" · ");
}
function Entry({
  graph,
  book,
  date,
  save,
}: {
  graph: LaborGraph;
  book: LaborBook;
  date: string;
  save: (b: LaborBook) => void;
}) {
  const [choice, choose] = useState("shop");
  const [status, note] = useState("");
  const skills = Array.from(new Set(book.times.map((t) => t.skill)));
  const current = graph.rows.find((r) => choice === "time:" + r.task.id);
  const group = graph.groups.find((id) => choice === "review:" + id);
  const time =
    current && book.times.find((t) => t.covers.includes(current.task.id));
  const rate = book.rates.find((r) => r.target === choice);
  const review = book.reviews.find((r) => r.group === group);
  const previous = time ?? review ?? rate;
  const target = choice.startsWith("task:") ? choice.slice(5) : "";
  const blocked = (id: string) => id === "radiator" || (id === "proposal" && !graph.plan.study);
  const peers = graph.rows.filter(
    (r) =>
      current &&
      r !== current &&
      current.jobs.join() === r.jobs.join() &&
      !blocked(r.task.id),
  );
  const expired = rate && (rate.effective > date || rate.expires < date);
  const cleared = {
    times: book.times.filter((t) => t !== time),
    reviews: book.reviews.filter((r) => r !== review),
    rates: book.rates.filter((r) => r !== rate),
  };
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const get = (key: string) => String(data.get(key) ?? "").trim();
    const number = (key: string) => (get(key) ? Number(get(key)) : NaN);
    const proof = {
      kind: get("kind"),
      source: get("source"),
      revision: get("revision"),
      reviewer: get("reviewer"),
      reviewed: get("reviewed"),
      reason: get("reason"),
    };
    try {
      if (proof.reviewed > date) throw Error();
      if (current) {
        const covers = [current.task.id, ...data.getAll("covers").map(String)];
        if (
          (time && time.covers[0] !== current.task.id) ||
          cleared.times.some((t) => t.covers.some((id) => covers.includes(id)))
        ) {
          note(
            "Edit the original time entry or remove the conflicting coverage first.",
          );
          return;
        }
        cleared.times.push(
          timeSchema.parse({
            ...proof,
            covers,
            scope: graph.scopeFor(covers),
            minutes: number("minutes"),
            crew: number("crew"),
            waiting: number("waiting"),
            skill: get("skill"),
            resources: get("resources"),
            billable: get("billing") === "yes",
            qualified: data.has("qualified"),
            equipped: data.has("equipped"),
          }),
        );
      } else if (group) {
        const continuous = get("opening") === "yes",
          split = continuous && (group === "nozzles" || group === "intake");
        if (split && !(number("openMinutes") > 0 && number("closeMinutes") > 0))
          throw Error();
        cleared.reviews.push(
          sharingSchema.parse({
            ...proof,
            group,
            scope: graph.reviewScope(group),
            continuous,
            openMinutes: split ? number("openMinutes") : 0,
            closeMinutes: split ? number("closeMinutes") : 0,
          }),
        );
      } else {
        const currency = get("currency") as Rate["currency"];
        const effective = get("effective"),
          expires = get("expires");
        if (expires < effective) throw Error();
        cleared.rates.push(
          rateSchema.parse({
            ...proof,
            target: choice,
            scope: graph.rateScope(choice),
            hourlyMinor: minor(get("amount"), currency),
            effective,
            expires,
            currency,
          }),
        );
      }
      save(cleared);
      note("Evidence applied to this visit only.");
    } catch {
      note(
        "Check all fields, whole minutes, dates, currency precision and evidence. Previous draft retained.",
      );
    }
  }
  return (
    <details className={styles.block}>
      <summary>Enter time, rates or shared work</summary>
      <label>
        Evidence for
        <select
          value={choice}
          onChange={(e) => {
            choose(e.target.value);
            note("");
          }}
        >
          <option value="shop">Shop hourly rate</option>
          {graph.groups.map((k) => (
            <option key={k} value={"review:" + k}>
              Review · {sharingNames[k]}
            </option>
          ))}
          {graph.rows.map(({ task: t }) => (
            <option
              key={t.id}
              value={"time:" + t.id}
              disabled={blocked(t.id)}
            >
              Time · {t.title}
            </option>
          ))}
          {skills.map((k) => (
            <option key={k} value={"skill:" + k}>
              Skill rate · {k}
            </option>
          ))}
          {graph.rows.map(({ task: t }) => (
            <option
              key={t.id}
              value={"task:" + t.id}
              disabled={blocked(t.id)}
            >
              Rate · {t.title}
            </option>
          ))}
        </select>
      </label>
      <form
        key={choice + JSON.stringify(previous)}
        onSubmit={submit}
        autoComplete="off"
        className={styles.editor}
      >
        {current ? (
          <>
            <small>
              {current.task.sources.join(" · ")} ·{" "}
              {current.task.tools.join(", ") || "Review equipment"}
            </small>
            <div className={s.grid}>
              <label>
                Active minutes per technician
                <input
                  name="minutes"
                  type="number"
                  min={1}
                  required
                  defaultValue={time?.minutes}
                />
              </label>
              <label>
                Technicians
                <input
                  name="crew"
                  type="number"
                  min={1}
                  required
                  defaultValue={time?.crew}
                />
              </label>
              <label>
                Waiting minutes
                <input
                  name="waiting"
                  type="number"
                  min={0}
                  required
                  defaultValue={time?.waiting}
                />
              </label>
              <label>
                Bill active effort
                <select
                  name="billing"
                  required
                  defaultValue={time ? (time.billable ? "yes" : "no") : ""}
                >
                  <option value="">Choose</option>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </label>
              <label>
                Required skill
                <input name="skill" required defaultValue={time?.skill} />
              </label>
              <label>
                Additional tools or resources
                <input
                  name="resources"
                  required
                  defaultValue={time?.resources}
                />
              </label>
            </div>
            {!!peers.length && (
              <details>
                <summary>Other steps included in this time</summary>
                <small>
                  One time, crew and rate covers the checked steps. The other
                  steps keep their prerequisites.
                </small>
                {peers.map(({ task: t }) => (
                  <label key={t.id} className={styles.check}>
                    <input
                      type="checkbox"
                      name="covers"
                      value={t.id}
                      defaultChecked={time?.covers.includes(t.id)}
                    />
                    {t.title}
                  </label>
                ))}
              </details>
            )}
            <label className={styles.check}>
              <input
                type="checkbox"
                name="qualified"
                defaultChecked={time?.qualified}
              />
              Qualified crew confirmed
            </label>
            <label className={styles.check}>
              <input
                type="checkbox"
                name="equipped"
                defaultChecked={time?.equipped}
              />
              Tools and resources confirmed
            </label>
          </>
        ) : group ? (
          <>
            <label>
              Work occurrence
              <select
                name="opening"
                defaultValue={review ? (review.continuous ? "yes" : "no") : ""}
                required
              >
                <option value="">Needs review</option>
                <option value="yes">One continuous visit</option>
                <option value="no">Separate openings</option>
              </select>
            </label>
            {(group === "nozzles" || group === "intake") && (
              <>
                <small>
                  Attribute only the portion already covered by holder work.
                  Keep pump ends, reconnection and separate checks.
                </small>
                <label>
                  Shared opening minutes
                  <input
                    type="number"
                    name="openMinutes"
                    min={0}
                    defaultValue={review?.openMinutes}
                  />
                </label>
                <label>
                  Shared closure minutes
                  <input
                    type="number"
                    name="closeMinutes"
                    min={0}
                    defaultValue={review?.closeMinutes}
                  />
                </label>
              </>
            )}
          </>
        ) : (
          <>
            <small>
              Per billable technician-hour. A task rate takes priority over a
              skill rate, then the shop rate.{" "}
              {target && "For bundled work, use the first billed step."}
            </small>
            <div className={s.grid}>
              <label>
                Hourly charge
                <input
                  name="amount"
                  inputMode="decimal"
                  required
                  defaultValue={
                    rate
                      ? (rate.hourlyMinor / 10 ** units(rate.currency)).toFixed(
                          units(rate.currency),
                        )
                      : ""
                  }
                />
              </label>
              <label>
                Rate currency
                <select
                  name="currency"
                  defaultValue={rate?.currency ?? ""}
                  required
                >
                  <option value="">Choose</option>
                  {currencyCodes.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              <label>
                Effective from
                <input
                  name="effective"
                  type="date"
                  required
                  defaultValue={rate?.effective}
                />
              </label>
              <label>
                Effective through
                <input
                  name="expires"
                  type="date"
                  required
                  defaultValue={rate?.expires}
                />
              </label>
            </div>
            {expired && <p>Outside the current pricing date.</p>}
          </>
        )}
        <div className={s.grid}>
          <label>
            Labor source type
            <select name="kind" defaultValue={previous?.kind ?? ""} required>
              <option value="">Choose</option>
              <option value="shop">Shop estimate or rate card</option>
              <option value="licensed">Licensed reference</option>
              <option value="observed">Observed actual</option>
            </select>
          </label>
          <label>
            Source and locator
            <input name="source" required defaultValue={previous?.source} />
          </label>
          <label>
            Evidence revision
            <input name="revision" required defaultValue={previous?.revision} />
          </label>
          <label>
            Reviewed by
            <input name="reviewer" required defaultValue={previous?.reviewer} />
          </label>
          <label>
            Reviewed on
            <input
              type="date"
              name="reviewed"
              max={date}
              required
              defaultValue={previous?.reviewed}
            />
          </label>
          <label>
            Basis or change reason
            <input name="reason" required defaultValue={previous?.reason} />
          </label>
        </div>
        <div className={s.bar}>
          <button className={s.primary} type="submit">
            Apply labor evidence
          </button>
          {previous && (
            <button
              type="button"
              onClick={() => {
                save(cleared);
                note("Entry removed.");
              }}
            >
              Remove entry
            </button>
          )}
        </div>
      </form>
      <small role="status">{status}</small>
    </details>
  );
}

export function Labor({
  visible,
  summary,
  plan,
  graph, active, save, calculated, training, override, changeRate,
  draft,
  show,
}: {
  visible: boolean;
  summary?: boolean;
  plan: ServiceReview;
  graph: LaborGraph;
  active: LaborBook;
  save: (book:LaborBook)=>void;
  calculated: ReturnType<typeof estimateLabor>;
  training: boolean;
  override: boolean;
  changeRate: (premium:boolean)=>void;
  draft: Draft;
  show: (id: string) => void;
}) {
  const [local, toggle] = useState(false);
  const [localRate, change] = useState(false);
  const exercise = training || local;
  const premium = training ? override : localRate;
  const special = training ? changeRate : change;
  const book = local ? laborExercise(graph, draft.date) : active;
  const c5 = "task:injectors.holder@5";
  const showRate =
    exercise && book.times.some((t) => t.covers.includes("injectors.holder@5"));
  if (local && premium && !showRate) special(false);
  if (local && showRate && premium)
    book.rates.push({
      ...book.rates[0],
      target: c5,
      scope: graph.rateScope(c5),
      hourlyMinor: 15000,
    });
  const {
    combined: r,
    comparisons,
    separate,
    savedMinutes,
    savings,
  } = local ? estimateLabor(graph, book, draft.date) : calculated;
  const cost = (amount: number | null) => formatCharge(amount, r.currency);
  const title = (id: string) =>
    plan.tasks.find((t) => t.id === id.split("#")[0])?.title ?? id;
  const entries = [...book.reviews, ...book.rates];
  return (
    <section className={s.card + " " + styles.wrap} aria-label="Labor planning">
      <div className={styles.top}>
        <h3>
          <Clock3 size={19} /> Labor
        </h3>
        <span>{exercise ? "Synthetic exercise" : "Private draft"}</span>
      </div>
      <div className={styles.stats} aria-live="polite">
        <div>
          <strong>{duration(r.minutes)}</strong>
          <small>Technician effort</small>
        </div>
        <div>
          <strong>{cost(r.charge)}</strong>
          <small>Labor charge</small>
        </div>
        <div>
          <strong>
            {draft.landed
              ? formatCharge(draft.landed.amount, draft.landed.currency)
              : "On hold"}
          </strong>
          <small>Parts landed</small>
        </div>
      </div>
      <small>
        {draft.date} · Pricing date from Parts. No customer parts price, wages
        or completion time. Ordering, calibration and service locked.
      </small>
      <div hidden={summary}>
      <div className={s.bar}>
        {!training && <button aria-pressed={exercise} onClick={() => toggle(!exercise)}>
          {exercise ? "Return to private labor" : "Try labor example"}
        </button>}
        {showRate && (
          <button aria-pressed={premium} onClick={() => special(!premium)}>
            {premium ? "Restore C5 rate" : "Try C5 at $150/h"}
          </button>
        )}
        {!exercise && !!(entries.length + book.times.length) && (
          <button onClick={() => save(emptyLabor())}>Clear labor</button>
        )}
      </div>
      {exercise ? (
        <p className={styles.example}>
          Fictional times and rates only. Choose the original intake, standard
          filter and switch transfer Yes. One continuous holder visit at $120/h,
          one technician. Parts stay independent.
        </p>
      ) : (
        <Entry
          key={JSON.stringify([graph.rows.map((r) => r.binding), graph.groups])}
          graph={graph}
          book={active}
          date={draft.date}
          save={save}
        />
      )}
      </div>
      {/* Keep editing state across tabs. Render procedure text only in the active review. */}
      {visible && (
        <>
          {r.charge === null && (
            <small>
              Known effort · {r.knownMinutes} min{" "}
              {Object.entries(r.partial).map(
                ([code, n]) =>
                  " · " + formatCharge(n, code as Rate["currency"]),
              )}
              . Check flagged steps below.
            </small>
          )}
          {r.billed !== null && (
            <small>
              {r.billed} billable min · {r.waiting} waiting min excluded. No
              simultaneous work assumed.
            </small>
          )}
          {[...r.holds, ...r.resources].map((text, i) => (
            <p key={i}>{text}</p>
          ))}
          <h4>One visit vs separate visits</h4>
          <p>
            Separate · {duration(separate.minutes)} · {cost(separate.charge)}
            <br />
            Saved together · {duration(savedMinutes)} · {cost(savings)}
          </p>
          <small>
            Add compares the current visit with the same visit without that job.
            Remove reverses the difference. Separate visits repeat common work.
          </small>
          {comparisons.map((c) => (
            <details key={c.job}>
              <summary>
                {job(c.job)} · add {duration(c.extraMinutes)} ·{" "}
                {cost(c.increment)}
              </summary>
              <p>
                Alone · {duration(c.standalone.minutes)} ·{" "}
                {formatCharge(c.standalone.charge, c.standalone.currency)}
                <br />
                Remove ·{" "}
                {duration(
                  c.extraMinutes === null ? null : -c.extraMinutes,
                )} · {cost(c.increment === null ? null : -c.increment)}
              </p>
              {!!c.covered.length && (
                <small>
                  Already covered · {c.covered.map(title).join(", ")}
                </small>
              )}
              <small>Additional steps · {c.added.map(title).join(", ")}</small>
              {c.standalone.lines.map((l) => (
                <small key={l.id}>
                  {l.task.title} · {duration(l.minutes)} ·{" "}
                  {formatCharge(l.charge, l.rate?.currency ?? null)}
                </small>
              ))}
            </details>
          ))}
          <h4>Work sequence</h4>
          <small>
            Each billed line rounds half up to the currency’s smallest unit.
            Shared work requires a review.
          </small>
          {r.lines.map((l, i) => (
            <details key={l.id}>
              <summary>
                {i + 1}. {l.task.title} ·{" "}
                {l.included
                  ? "Included"
                  : duration(l.minutes) +
                    " · " +
                    formatCharge(l.charge, l.rate?.currency ?? null)}
                {l.shared ? " · shared" : ""}
                {l.blocking ? " · " + l.blocking : ""}
              </summary>
              <small>
                {l.contributors.map(job).join(" + ")} · {l.task.id}
              </small>
              {l.task.parents.length > 0 && (
                <p>After · {l.task.parents.map(title).join(", ")}</p>
              )}
              {l.included ? (
                <p>Covered by {title(l.included)}</p>
              ) : (
                l.entry && (
                  <>
                    <p>
                      ({l.entry.minutes} active − {l.deduction} shared) ×{" "}
                      {l.entry.crew} tech · {duration(l.minutes)} ·{" "}
                      {l.entry.waiting} waiting
                    </p>
                    <p>
                      {l.billed} billable min{" "}
                      {l.rate &&
                        "× " +
                          formatCharge(l.rate.hourlyMinor, l.rate.currency) +
                          "/h ÷ 60"}
                    </p>
                    <small>
                      {l.entry.skill} · {l.entry.resources} ·{" "}
                      {citation(l.entry)}
                    </small>
                    {l.rate && (
                      <small>
                        {l.rate.target} · {citation(l.rate)}
                      </small>
                    )}
                  </>
                )
              )}
              <small>
                {[...l.task.tools, ...l.task.materials, ...l.task.sources].join(
                  " · ",
                )}
              </small>
              <button onClick={() => show(l.task.id)}>
                Step · {l.task.title}
              </button>
            </details>
          ))}
          <details>
            <summary>Rates and shared work · {entries.length}</summary>
            {entries.map((e, i) => (
              <p key={i}>
                {"target" in e
                  ? e.target +
                    " · " +
                    formatCharge(e.hourlyMinor, e.currency) +
                    "/h · " +
                    e.effective +
                    " – " +
                    e.expires
                  : sharingNames[e.group] +
                    " · " +
                    (e.continuous ? "Continuous" : "Separate")}
                <small>{citation(e)}</small>
              </p>
            ))}
          </details>
          <details>
            <summary>
              Service evidence still required · {Object.keys(plan.holds).length}
            </summary>
            {Object.values(plan.holds).map((h) => (
              <p key={h.reason}>
                {h.needs} · {h.reason}
              </p>
            ))}
          </details>
        </>
      )}
    </section>
  );
}

import { useState, type FormEvent } from "react";
import { reviewHistory, reviewKey, type Facts } from "../explorer/recalls";
import { destination } from "../explorer/graph";
import {
  eventSchema,
  recordSchema,
  today,
  type RecordEntry,
  type TruckRecord,
} from "./record";
import s from "./records.module.css";

const labels = {
  potential: "Potential match",
  open: "Confirmed open",
  negative: "Not applicable",
  remedy: "Remedy documented",
};
function locationName(target?: string, site?: string) {
  if (site) return "Injector holder · C" + site.slice(-1);
  return target ? destination(target).name : "Whole vehicle";
}

export function RecallReview({
  truck,
  target,
  site,
  save,
  back,
}: {
  truck: TruckRecord;
  target: string;
  site?: string;
  save: (entry: RecordEntry) => void;
  back: () => void;
}) {
  const [edit, setEdit] = useState(false),
    [error, fail] = useState("");
  const [kind, choose] = useState<Facts["finding"]>("potential");
  const history = reviewHistory(truck);
  const [link, setLink] = useState("");
  const remedy = kind === "remedy";
  const links = history.rows.filter(
    (r) =>
      !r.prior &&
      r.facts.campaign &&
      (remedy ? r.facts.finding === "open" : r.facts.finding !== "remedy"),
  );
  const selectedLink = links.find((r) => r.event.id === link);
  const describe = ({ event, facts }: (typeof links)[number]) =>
    [
      locationName(event.targets[0], event.site),
      facts.campaign, facts.issuer, facts.market, event.date, event.source,
    ].join(" · ");
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const read = (key: string) => String(data.get(key) ?? "").trim();
    const linked = links.find((x) => x.event.id === read("link"));
    const selected = read("scope") === "selected";
    const campaign = linked?.facts.campaign || read("campaign") || undefined;
    const review = eventSchema.safeParse({
      id: crypto.randomUUID(),
      kind: "recall",
      title: [labels[kind], campaign].filter(Boolean).join(" · "),
      source: read("source"),
      date: read("date"),
      targets: linked ? linked.event.targets : selected ? [target] : [],
      site: linked ? linked.event.site : selected ? site : undefined,
      recall: {
        truck: truck.id,
        finding: kind,
        campaign,
        issuer: linked?.facts.issuer ?? read("issuer"),
        market: linked?.facts.market ?? read("market"),
        basis: read("basis"),
        reviewer: read("reviewer"),
        issued: read("issued"),
        authoritative: data.has("authoritative"),
        exact: data.has("exact"),
        covered: data.has("covered"),
        remedies: remedy ? linked?.event.id : undefined,
        completion: read("completion") || undefined,
        supersedes: !remedy ? linked?.event.id : undefined,
      },
    });
    if (!review.success)
      return fail(
        "Check dates, source and vehicle match. Use Potential match for incomplete or non-Japanese coverage. Omit frame numbers.",
      );
    const entry = review.data;
    if (history.rows.some((x) => reviewKey(x.event) === reviewKey(entry)))
      return fail("Already recorded. No duplicate added.");
    if (
      !recordSchema.safeParse({ ...truck, entries: [entry, ...truck.entries] })
        .success
    )
      return fail(
        "Check the linked finding, date order and record limit. Nothing changed.",
      );
    try {
      save(entry);
      fail("");
      setEdit(false);
      setLink("");
      choose("potential");
    } catch {
      fail(
        "Record changed or unavailable. Reopen the latest record before saving.",
      );
    }
  }
  return (
    <section className={s.campaign} aria-label="Recall review">
      <div className={s.line}>
        <h3>Recall review</h3>
        <button onClick={back}>Back to history</button>
      </div>
      <div className={s.notice}>
        <strong>{history.state}</strong>
        <p>{history.next}</p>Manual review only · No vehicle identifier is sent
        to a manufacturer.
      </div>
      {!edit && !history.rows.length && (
        <div className={s.steps}>
          <h3>What to check</h3>
          <ol>
            <li>
              <strong>Vehicle identity</strong> Match the exact truck to the
              market covered. Keep frame numbers out of the form.
            </li>
            <li>
              <strong>Source and date</strong> Record the issuer, reference and
              scope of the result. Use Potential match if the evidence is
              incomplete.
            </li>
            <li>
              <strong>Campaign status</strong> Link a dated completion record to
              an open finding. A service entry alone cannot close it.
            </li>
          </ol>
        </div>
      )}
      {edit ? (
        <form className={s.form} onSubmit={submit} autoComplete="off">
          <label>
            Finding
            <select
              value={kind}
              onChange={(e) => {
                choose(e.target.value as Facts["finding"]);
                setLink("");
                fail("");
              }}
            >
              {Object.entries(labels).map(([k, text]) => (
                <option key={k} value={k}>
                  {text}
                </option>
              ))}
            </select>
          </label>
          {kind !== "potential" && (
            <label>
              {remedy ? "Open finding" : "Correct an earlier finding"}
              <select
                key={kind}
                name="link"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                required={remedy}
              >
                <option value="">
                  {remedy
                    ? "Choose documented open finding"
                    : "Independent result"}
                </option>
                {links.map((item, index) => (
                  <option value={item.event.id} key={item.event.id}>
                    {index + 1}. {describe(item)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {selectedLink && (
            <div className={s.wide} role="status">
              <strong>{remedy ? "Completing" : "Correcting"} · </strong>
              {describe(selectedLink)}
              <p>{selectedLink.facts.basis} · {selectedLink.facts.reviewer}</p>
            </div>
          )}
          {remedy ? (
            <label>
              Completion evidence
              <input name="completion" required maxLength={180} />
            </label>
          ) : link ? null : (
            <>
              <label>
                Coverage
                <select name="scope">
                  <option value="vehicle">Whole vehicle</option>
                  {target && (
                    <option value="selected">
                      {locationName(target, site)}
                    </option>
                  )}
                </select>
              </label>
              <label>
                Issuer or manufacturer
                <input name="issuer" required maxLength={180} />
              </label>
              <label>
                Market checked
                <input
                  name="market"
                  required
                  maxLength={48}
                  placeholder="Country or market code"
                />
              </label>
              <label>
                Campaign ID
                <input
                  name="campaign"
                  required={kind === "open"}
                  maxLength={90}
                />
              </label>
            </>
          )}
          <label>
            {remedy ? "Completion date" : "Result date"}
            <input type="date" max={today()} name="issued" required />
          </label>
          <label>
            Review date
            <input
              type="date"
              name="date"
              defaultValue={today()}
              max={today()}
              required
            />
          </label>
          <label>
            Reviewer
            <input name="reviewer" maxLength={180} required />
          </label>
          <label>
            Source reference
            <input name="source" maxLength={180} required />
          </label>
          <label className={s.wide}>
            Vehicle match basis · omit frame numbers
            <input name="basis" maxLength={180} required />
          </label>
          <p>
            Corrections and remedies use the linked campaign’s issuer, market
            and target. Use Potential match for gaps in identity, authority or
            coverage.
          </p>
          {Object.entries({
            authoritative: "Authoritative result",
            exact: "Exact truck matched",
            covered: "Market and scope covered",
          }).map(([id, label]) => (
            <label className={s.attest} key={id}>
              <input
                type="checkbox"
                name={id}
                required={
                  kind !== "potential" && (!remedy || id !== "authoritative")
                }
              />
              {label}
            </label>
          ))}
          {error && <p role="alert">{error}</p>}
          <button className={s.primary}>Save recall review</button>
          <button
            type="button"
            onClick={() => {
              setEdit(false);
              setLink("");
              choose("potential");
              fail("");
            }}
          >
            Cancel
          </button>
        </form>
      ) : (
        <button className={s.primary} onClick={() => setEdit(true)}>
          Record recall review
        </button>
      )}
      {history.rows.map(({ event: e, facts: r, state }) => (
        <article className={s.entry} key={e.id}>
          <div className={s.line}>
            <strong>{state}</strong>
            <small>
              {locationName(e.targets[0], e.site)}
            </small>
          </div>
          <h4>
            {r.campaign ?? "Scoped search"} · {labels[r.finding]}
          </h4>
          <p>
            {r.issuer} · {r.market} · {r.issued} · {e.source}
          </p>
          <p>
            {r.authoritative ? "Authoritative source" : "Authority unconfirmed"}{" "}
            · {r.exact ? "Exact truck" : "Identity pending"} ·{" "}
            {r.covered ? "Scope checked" : "Coverage pending"}
          </p>
          <p>
            {r.basis} · Reviewed {e.date} by {r.reviewer}
          </p>
          {r.completion && <p>Completion · {r.completion}</p>}
          {(r.remedies || r.supersedes) && (
            <p>
              {r.remedies ? "Remedies" : "Corrects"} ·{" "}
              {
                history.rows.find(
                  (x) => x.event.id === (r.remedies ?? r.supersedes),
                )?.event.source
              }
            </p>
          )}
        </article>
      ))}
    </section>
  );
}

"use client";

import { useState } from "react";
import {
  compareVisit,
  customerDraft,
  emptySale,
  jobName,
  pinVisit,
  restoreVisit,
  type Estimate,
  type Pinned,
  type Pricing,
  type Sale,
  type Visit,
} from "../explorer/estimate";
import { currencyCodes, units } from "../explorer/sourcing";
import { CustomerPreview } from "./CustomerPreview";
import s from "./catalog.module.css";
import css from "./estimate.module.css";

const held = "On hold";
export const amount = (
  n: number | null,
  code: Estimate["code"] | undefined,
  delta = false,
) =>
  !code || n === null
    ? held
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: code,
        signDisplay: delta ? "exceptZero" : "auto",
      }).format(n / 10 ** units(code));
const number = (n: number | null, delta = false) =>
  n === null ? held : (delta && n > 0 ? "+" : "") + n;
type FieldsProps = {
  label: string;
  value: string;
  set: (v: string) => void;
  date?: boolean;
  options?: readonly string[] | Record<string, string>;
};
function Field({ label, value, set, date, options }: FieldsProps) {
  return (
    <label>
      {label}
      {options ? (
        <select
          autoComplete="off"
          value={value}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">Choose…</option>
          {Object.entries(options).map(([k, v]) => (
            <option key={k} value={Array.isArray(options) ? v : k}>
              {v}
            </option>
          ))}
        </select>
      ) : (
        <input
          autoComplete="off"
          type={date ? "date" : "text"}
          maxLength={200}
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      )}
    </label>
  );
}
type Evidence = Pick<
  Sale,
  "currency" | "source" | "revision" | "reviewer" | "effective" | "expires"
>;
function Proof({
  value,
  update,
}: {
  value: Evidence;
  update: (v: Partial<Evidence>) => void;
}) {
  return (
    <>
      <Field
        label="Currency"
        options={currencyCodes}
        value={value.currency}
        set={(currency) => update({ currency })}
      />
      <Field
        label="Source"
        value={value.source}
        set={(source) => update({ source })}
      />
      <Field
        label="Source revision"
        value={value.revision}
        set={(revision) => update({ revision })}
      />
      <Field
        label="Reviewer"
        value={value.reviewer}
        set={(reviewer) => update({ reviewer })}
      />
      <Field
        label="Effective"
        date
        value={value.effective}
        set={(effective) => update({ effective })}
      />
      <Field
        label="Expires"
        date
        value={value.expires}
        set={(expires) => update({ expires })}
      />
    </>
  );
}
function PolicyEditor({
  pricing,
  save,
}: {
  pricing: Pricing;
  save: (v: Pricing) => void;
}) {
  const p = pricing.policy;
  const change = (values: Partial<typeof p>) =>
    save({ ...pricing, policy: { ...p, ...values } });
  return (
    <details>
      <summary>Pricing and charges · private policy</summary>
      <p>
        Use a documented amount or explicitly exclude each adjustment. Tax
        applies once to customer parts, labor, passed freight and fees after
        discount. Supplier tax stays private.
      </p>
      <div className={s.grid + " " + css.form}>
        <Proof value={p} update={change} />
        <Field
          label="Policy and tax basis"
          value={p.basis}
          set={(basis) => change({ basis })}
        />
        <Field
          label="Shipment freight"
          value={p.freight}
          set={(freight) => change({ freight })}
          options={{
            absorb: "Shop absorbs",
            pass: "Pass freight through once",
          }}
        />
        {(
          [
            ["feeMode", "fee", "Fee"],
            ["discountMode", "discount", "Discount"],
            ["taxMode", "taxBps", "Tax"],
          ] as const
        ).map(([mode, key, title]) => (
          <div key={key}>
            <Field
              label={title + " treatment"}
              value={p[mode]}
              set={(m) => change({ [mode]: m, [key]: "" })}
              options={{
                excluded: "Excluded",
                amount: "Specify, including zero",
              }}
            />
            {p[mode] === "amount" && (
              <Field
                label={
                  title +
                  (key === "taxBps" ? " in basis points (100 = 1%)" : " amount")
                }
                value={p[key]}
                set={(n) => change({ [key]: n })}
              />
            )}
          </div>
        ))}
        <label className={css.check}>
          <input
            type="checkbox"
            checked={p.laborOnly}
            onChange={(e) => change({ laborOnly: e.target.checked })}
          />
          Confirmed labor-only pump inspection
        </label>
      </div>
    </details>
  );
}
function SaleEditor({
  line,
  value,
  save,
  estimate,
}: {
  line: Estimate["lines"][number];
  value: Sale;
  save: (next: Sale) => void;
  estimate: Estimate;
}) {
  const update = (patch: Partial<Sale>) => save({ ...value, ...patch });
  return (
    <details>
      <summary>
        <span className={css.item}>
          {line.title} · {line.places.join(", ")}{" "}
          <span>
            {line.quantity} {line.unit || "required"} ·{" "}
            {amount(line.amount, estimate.code)}
          </span>
        </span>
      </summary>
      <p>
        {line.part.brand} · {line.part.number} · rev {line.part.revision}
      </p>
      <p>
        {estimate.operations
          .filter((op) => line.jobs.includes(op.task))
          .map((op) => op.title)
          .join(" / ")}
      </p>
      <p>
        {line.required} {line.kit ? "kits" : "loose"} · {line.packs ?? "?"}{" "}
        packs of {line.pack ?? "?"} · {line.spare} spare
        {!!line.covered &&
          " · " + line.covered + " other positions supplied by kit"}
        {line.extras.map((e) => (
          <span key={e.part}>
            {" "}
            · {e.quantity} extra in kit ({e.part})
          </span>
        ))}
      </p>
      {line.reason && <p className={s.warn}>{line.reason}</p>}
      <div className={s.grid + " " + css.form}>
        <Field
          label="Customer treatment"
          options={{
            sell: "Selling price",
            included: "Included",
            waived: "Waived",
          }}
          value={value.mode}
          set={(mode) =>
            update({ mode, price: mode === "sell" ? value.price : "" })
          }
        />
        <Field
          label="Selling unit"
          options={{ each: "Each", pack: "Full pack" }}
          value={value.unit}
          set={(unit) => update({ unit })}
        />
        {value.mode === "sell" && (
          <Field
            label="Price per selling unit"
            value={value.price}
            set={(price) => update({ price })}
          />
        )}
        {!!(line.spare || line.extras.length) && (
          <Field
            label="Surplus"
            value={value.extras}
            set={(extras) => update({ extras })}
            options={{
              retain: "Retain at shop",
              include: "Include without charge",
              bill: "Charge supplied quantity",
            }}
          />
        )}
        <Field
          label="Inclusion, waiver or surplus basis"
          value={value.reason}
          set={(reason) => update({ reason })}
        />
        <Proof value={value} update={update} />
      </div>
    </details>
  );
}
type Comparison = ReturnType<typeof compareVisit>;
function ComparisonTable({
  a,
  b,
  diff,
}: {
  a?: Estimate;
  b: Estimate;
  diff?: Comparison;
}) {
  type Metric = keyof Comparison["delta"];
  function row(title: string, key: Metric) {
    if (!a && b[key] === null && key !== "total") return null;
    const render = (m: Estimate, n: number | null, delta = false) =>
      key === "minutes" || key === "units"
        ? number(n, delta)
        : amount(
            n,
            key === "landed"
              ? (m.landedCode ?? m.code)
              : key === "charge"
                ? m.laborCode
                : m.code,
            delta,
          );
    return (
      <tr>
        <th scope="row">{title}</th>
        {a && <td>{render(a, a[key])}</td>}
        <td>{render(b, b[key])}</td>
        {diff && <td>{diff.valid ? render(b, diff.delta[key], true) : "—"}</td>}
      </tr>
    );
  }
  return (
    <table aria-label="Visit totals" className={css.summary}>
      <thead>
        <tr>
          <th>Visit</th>
          {a && <th>A · pin</th>}
          <th>B · edit</th>
          {a && <th>B − A</th>}
        </tr>
      </thead>
      <tbody>
        {row("Units", "units")}
        {row("Shop only", "landed")}
        {row("Customer parts", "parts")}
        {row("Tech min", "minutes")}
        {row("Labor", "charge")}
        {row("Freight", "freight")}
        {row("Fee", "fee")}
        {row("Discount¹", "discount")}
        {row("Tax", "tax")}
      </tbody>
      <tfoot>{row("Customer total", "total")}</tfoot>
    </table>
  );
}
type Props = {
  value: Estimate;
  input: Visit;
  asOf: string;
  active: boolean;
  startExample?: () => void;
  restore: (v: Visit) => void;
  save: (v: Pricing) => void;
  tab: (section: string) => void;
};
export function EstimatePanel({
  value: b,
  input,
  asOf,
  active,
  restore,
  save,
  tab,
  startExample,
}: Props) {
  const [pin, setPin] = useState<Pinned>();
  const [preview, show] = useState<"A" | "B">();
  const [failed, fail] = useState(false);
  const fingerprint = JSON.stringify([
    b,
    asOf,
    input.work,
    input.selection,
    input.pricing,
  ]);
  const [version, revise] = useState({ number: 1, fingerprint });
  if (fingerprint !== version.fingerprint) {
    revise({ number: version.number + 1, fingerprint });
    if (failed) fail(false);
  }
  if (preview && (!active || fingerprint !== version.fingerprint))
    show(undefined);
  if (!active) return null;
  const a = pin?.summary;
  const diff = pin ? compareVisit(pin, b, asOf, input) : undefined;
  const conflicts = diff?.conflicts ?? [];
  const pricing = input.pricing;
  const cash = (n: number | null) => amount(n, b.laborCode);
  const draft =
    preview === "A" && pin
      ? customerDraft(pin.summary, "A", pin.revision, asOf, !!conflicts.length)
      : preview
        ? customerDraft(b, "B", version.number, asOf)
        : undefined;
  const unresolved = b.lines.filter((l) => l.reason);
  const issues = b.errors.filter(
    (h) => !unresolved.some((l) => h.reason.endsWith(l.reason)),
  );
  function openPin() {
    setPin(pinVisit(input, version.number, asOf));
    revise({ ...version, number: version.number + 1 });
    fail(false);
    show(undefined);
  }
  return (
    <section className={s.card + " " + css.sheet} aria-label="Visit estimate">
      <div className={css.header}>
        <h3>Draft estimate · Work not authorized</h3>
        {startExample && (
          <button onClick={startExample}>Try estimate example</button>
        )}
      </div>
      {draft && (
        <CustomerPreview
          key={preview}
          draft={draft}
          close={() => show(undefined)}
        />
      )}
      <div className={css.scope}>
        {a && (
          <div>
            <strong>A · revision {pin!.revision}</strong> ·{" "}
            {a.jobs.map(jobName).join(", ")}
            <small>
              Priced {a.date} · valid through {a.expires ?? "pending"}{" "}
              {conflicts.length ? "· Stale basis" : ""}
            </small>
          </div>
        )}
        <div>
          <strong>B · revision {version.number}</strong> ·{" "}
          {b.jobs.map(jobName).join(", ") || "Select work in Scope"}
          <small>
            Pricing date {b.date} · earliest expiry {b.expires ?? "pending"} ·{" "}
            {b.expired ? "Expired" : b.priced ? "Priced" : "Incomplete"}
          </small>
        </div>
      </div>
      {!b.priced && b.jobs.length > 0 && !a && <div className={css.scope}>
        <strong>Awaiting a quote</strong>
        <span>Verify the equipment, confirm parts and labor, then review charges and dates. Missing prices stay out of the total.</span>
        <div className={s.bar}>{["Scope", "Parts", "Labor"].map(section =>
          <button key={section} onClick={() => tab(section)}>Review {section.toLowerCase()}</button>)}</div>
      </div>}
      <h3>Compare estimates</h3>
      <p>Pin the current estimate as A, then change the plan to compare the two totals.</p>
      <div className={s.bar}>
        <button
          className={s.primary}
          disabled={!b.jobs.length}
          onClick={openPin}
        >
          {pin ? "Recalculate and replace A" : "Pin as A"}
        </button>
        {pin && (
          <button
            disabled={!!conflicts.length}
            onClick={() => {
              try {
                restore(restoreVisit(pin, input, asOf));
                show(undefined);
              } catch {
                fail(true);
              }
            }}
          >
            Restore A
          </button>
        )}
        {pin && <button onClick={() => show("A")}>Preview A</button>}
        <button disabled={!b.jobs.length} onClick={() => show("B")}>
          Preview B
        </button>
      </div>
      {failed && (
        <p className={s.warn}>
          Original evidence no longer matches. Recheck the visit before pinning
          a new revision.
        </p>
      )}
      {diff && !diff.valid && (
        <p className={s.warn}>
          Difference withheld. {conflicts.join(" ") || "Complete both options."}{" "}
          Reconcile the basis or recalculate and replace A.
        </p>
      )}
      {!b.jobs.length ? (
        <button onClick={() => tab("Scope")}>Select service work</button>
      ) : (
        <>
          <ComparisonTable a={a} b={b} diff={diff} />
          {(a || b.discount !== null || b.landed !== null) && <small>
            {(a || b.discount !== null) && "¹ Discount is deducted. "}
            {(a || b.landed !== null) && "Shop only shows landed cost. "}
            {a && "The difference compares this visit with A, excluding any separate-order assumptions."}
          </small>}
          <p className={css.status}>
            {b.known !== null && <>Known selling lines {amount(b.known, b.code)} · </>}
            {b.knownMinutes > 0 && <>{b.knownMinutes} known technician minutes · </>}
            {b.available ? "Supply confirmed" : "Supply pending"} ·{" "}
            {b.equipped ? "Tools confirmed" : "Tools pending"} ·{" "}
            {b.qualified ? "Skills confirmed" : "Skills pending"}
          </p>
          {diff && (
            <div className={css.scope}>
              <strong>
                {diff.changes.join(" · ") || "Same requested work"}
              </strong>
              {diff.quantities.map((q, i) => (
                <span key={i}>
                  {q.name} · {q.positions.join(", ")} · {q.before} → {q.after}
                </span>
              ))}
            </div>
          )}
          {(b.minutes !== null || !!a) && <div className={css.scope}>
            <strong>Labor · combined vs separate</strong>
            <span>
              Separate visits · {number(b.separate.minutes)} min ·{" "}
              {cash(b.separate.charge)}
            </span>
            <span>
              Shared labor saved · {number(b.savedMinutes)} min ·{" "}
              {cash(b.savings)}
            </span>
            {!!b.shared.length && (
              <p>Counted once in this visit · {b.shared.join(" / ")}</p>
            )}
            {b.comparisons.map((c) => (
              <span key={c.job}>
                {jobName(c.job)} · {cash(c.alone)} alone · {number(c.minutes)}{" "}
                min and {cash(c.increment)} incremental
              </span>
            ))}
            <small>
              Shared work is already reflected in combined labor. No further
              deduction applies.
            </small>
          </div>}
          <strong>Checks before relying on B</strong>
          {b.laborOnly && (
            <p>Confirmed inspection only. No replacement demand.</p>
          )}
          {(["Scope", "Parts", "Labor", "Estimate"] as const).map((section) => {
            const gaps = issues.filter((e) => e.section === section);
            if (!gaps.length) return null;
            return (
              <details key={section}>
                <summary className={css.hold}>
                  {section} · {gaps.length} unresolved
                </summary>
                {section !== "Estimate" && (
                  <button onClick={() => tab(section)}>
                    Review {section.toLowerCase()}
                  </button>
                )}
                {gaps.map((e, i) => (
                  <p key={i}>{e.reason}</p>
                ))}
              </details>
            );
          })}
          <details>
            <summary>
              Fitment, equipment and service checks ·{" "}
              {b.checks.length + b.resources.length}
            </summary>
            {[...b.checks, ...b.resources].map((h, i) => (
              <p key={i}>{h}</p>
            ))}
            <p>
              Confirm applicability and installed hardware with the mechanic. No
              authorization to order, service or calibrate.
            </p>
          </details>
          <PolicyEditor pricing={pricing} save={save} />
          <div className={css.header}>
            <strong>Selling prices · {unresolved.length} unresolved</strong>
            <button onClick={() => tab("Parts")}>
              Offers and pricing date
            </button>
          </div>
          {b.lines.map((l) => (
            <SaleEditor
              key={l.part.id}
              line={l}
              estimate={b}
              value={pricing.prices[l.scope] ?? emptySale()}
              save={(v) =>
                save({
                  ...pricing,
                  prices: { ...pricing.prices, [l.scope]: v },
                })
              }
            />
          ))}
        </>
      )}
    </section>
  );
}

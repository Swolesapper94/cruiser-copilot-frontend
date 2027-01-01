"use client";
import { useRef, useState } from "react";
import {
  Box,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Check,
  Link2,
  Plus,
  Store,
  Trash2,
} from "lucide-react";
import { defaultBody, bodies, type BodyKey } from "./dimensions";
import { keyOf, type Line } from "./shopQuote";
import { usd } from "./shopDraft";
import {
  linePrice,
  price,
  quoteLine,
  sampleProject,
  subtotal,
  title,
  type ServiceLine,
} from "./visit";
import { Jess } from "./Jess";
import { destination } from "./graph";
import { buildSites, type Slot } from "./buildChoices";
import { VisitModel } from "./VisitModel";
import s from "./visit.module.css";

const sample = sampleProject();
const example = sample.map((l) => quoteLine(l, true));
type Step = "intake" | "price" | "customer" | "review" | "receipt";

export function ShopVisit({
  lines,
  body,
  customer,
  back,
  scroll,
}: {
  lines: Line[];
  body: BodyKey;
  customer: boolean;
  back: () => void;
  scroll: () => void;
}) {
  const [step, setStep] = useState<Step>(customer ? "customer" : "intake");
  const [shop, brand] = useState("Goode’s Offroad");
  const [name, rename] = useState("Alex Rivera");
  const [rows, setRows] = useState(example);
  const [own, fromOwner] = useState(false);
  const [revision, revise] = useState(1);
  const [focus, select] = useState("");
  const preview = useRef<HTMLElement>(null);
  const [reference, lookUp] = useState("");
  function targetOf(line: Line) {
    return line.kind === "build" ? buildSites[line.slot as Slot]?.targets[0] ?? "" : line.target;
  }
  function showPart(id: string) {
    lookUp("");
    select(id);
    if (window.matchMedia("(max-width: 850px)").matches)
      preview.current?.scrollIntoView({ block: "nearest" });
  }
  const [later, defer] = useState<string[]>([]);
  const [copied, copy] = useState("");
  const [checked, check] = useState(false);
  const [rate, setRate] = useState("125");
  const active = rows.find((r) => keyOf(r.line) === focus);
  const chosen = rows.filter((r) => !later.includes(keyOf(r.line)));
  const subtotalAll = subtotal(rows),
    total = subtotal(chosen);
  const selectedBody = own ? body : defaultBody;
  const vehicle = own ? bodies[body].label : "1992 HDJ81 · 1HD-T automatic";
  const sampleOnly =
    !own &&
    shop === "Goode’s Offroad" &&
    name === "Alex Rivera" &&
    JSON.stringify(rows) === JSON.stringify(example) &&
    revision === 1;
  const available = sample.filter(
    (l) => !rows.some((r) => keyOf(l) === keyOf(r.line)),
  );
  function next(to: Step) {
    setStep(to);
    scroll();
    copy("");
    if (to === "customer") { select(""); lookUp(""); }
  }
  function load(source: "owner" | "blank" | "sample") {
    fromOwner(source === "owner");
    rename(source === "sample" ? "Alex Rivera" : "");
    revise(1);
    check(false);
    defer([]);
    select("");
    setRows(
      source === "owner"
        ? lines.map((l) => quoteLine(l))
        : source === "sample"
          ? example
          : [],
    );
    next("price");
  }
  function edit(next: ServiceLine[]) {
    setRows(next);
    check(false);
    defer([]);
    revise((n) => n + 1);
  }
  function toggle(key: string) {
    defer((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }
  async function copySample() {
    // A demo URL contains no customer data, proposal payload, rate or token.
    const link = location.origin + "/?visit=customer";
    try {
      await navigator.clipboard.writeText(link);
      copy("Sample link copied. Decisions stay on the viewing device.");
    } catch {
      copy(link);
    }
  }
  const heading = {
    intake: "Create a customer estimate",
    price: "Price the visit",
    customer: "Your Land Cruiser",
    review: "Check your selection",
    receipt: "Customer response",
  }[step];
  const front = rows.find((r) => keyOf(r.line) === "front");
  const customerScreen = step === "customer" || step === "review";
  const shopBadge = shop.trim() || "Shop preview";
  return (
    <>
      <div className={s.heading}>
        <div>
          <small>
            {step === "intake"
              ? "Service desk"
              : shopBadge + "  /  Estimate 1048  ·  Revision " + revision}
          </small>
          <h2>{heading}</h2>
          <p>
            {step === "intake"
              ? "Start a visit at the counter or review a request from the owner."
              : [name.trim(), vehicle].filter(Boolean).join("  /  ")}
          </p>
        </div>
        {step === "intake" ? (
          <button className={s.btn} onClick={back}>
            <ArrowLeft /> My Project
          </button>
        ) : step === "price" ? (
          <button className={s.btn} onClick={() => next("intake")}>
            <ArrowLeft /> Service desk
          </button>
        ) : step === "customer" && !customer ? (
          <button className={s.btn} onClick={() => next("price")}>
            <ArrowLeft /> Edit estimate
          </button>
        ) : step === "review" ? (
          <button className={s.btn} onClick={() => next("customer")}>
            <ArrowLeft /> Review in 3D
          </button>
        ) : null}
      </div>
      {step === "intake" && (
        <div className={s.split}>
          <section className={s.card}>
            <small>Walk-in or phone call</small>
            <h3>New visit</h3>
            <div className={s.mini}>
              <VisitModel body={defaultBody} lines={sample} />
            </div>
            <p>
              Try Alex Rivera’s 1992 HDJ81 with a rear wheel noise, filter
              service and front bumper upgrade. All prices are examples.
            </p>
            <button className={s.primary} onClick={() => load("sample")}>
              Load the sample visit <ArrowRight />
            </button>
            <button className={s.btn} onClick={() => load("blank")}>
              <Plus /> Start a blank HDJ81 estimate
            </button>
          </section>
          <section className={s.card}>
            <div className={s.between}>
              <small>Inbox preview</small>
              <span className={s.badge}>{lines.length} selected</span>
            </div>
            <h3>Owner project</h3>
            {lines.length ? (
              <>
                <p>{bodies[body].label} · This browser only</p>
                {lines.map((l) => (
                  <div key={keyOf(l)} className={s.item}>
                    <strong>{title(l)}</strong>
                    {l.kind === "inspection" && <p>{l.symptom}</p>}
                  </div>
                ))}
                <button className={s.primary} onClick={() => load("owner")}>
                  Use owner project <ArrowRight />
                </button>
              </>
            ) : (
              <>
                <p>
                  There’s no owner project yet. Build a request here to test the
                  shop handoff, or start with a walk-in.
                </p>
                <button className={s.btn} onClick={back}>
                  Create owner project <ArrowRight />
                </button>
              </>
            )}
            <details className={s.setup}>
              <summary>
                <Store /> Shop settings
              </summary>
              <label>
                Display name
                <input
                  maxLength={60}
                  value={shop}
                  onChange={(e) => brand(e.target.value)}
                />
              </label>
              <label>
                Hourly labor rate · USD
                <input
                  inputMode="decimal"
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                />
              </label>
              <p>
                Used for new service packages. The sample visit has fixed
                example prices. These settings stay in this preview.
              </p>
            </details>
          </section>
        </div>
      )}
      {step === "price" && (
        <div className={s.split}>
          <section className={s.card}>
            <small>Private worksheet · USD</small>
            <label>
              Customer display name
              <input
                maxLength={55}
                placeholder="Optional"
                value={name}
                onChange={(e) => {
                  rename(e.target.value);
                  check(false);
                }}
              />
            </label>
            {rows.map((row, i) => {
              const id = keyOf(row.line);
              return (
                <div key={id} className={s.item}>
                  <div className={s.between}>
                    <button className={s.textBtn} onClick={() => showPart(id)}>
                      {title(row.line)}
                    </button>
                    <button
                      aria-label={"Remove " + title(row.line)}
                      onClick={() => {
                        edit(rows.filter((r) => r !== row));
                        select("");
                      }}
                    >
                      <Trash2 />
                    </button>
                  </div>
                  {own && row.line.kind === "inspection" && (
                    <p>{row.line.symptom}</p>
                  )}
                  <div className={s.prices}>
                    {(["parts", "labor"] as const).map((k) => (
                      <label key={k}>
                        {k === "parts" ? "Parts" : "Labor"}
                        <input
                          aria-label={title(row.line) + " " + k}
                          inputMode="decimal"
                          maxLength={9}
                          value={row[k]}
                          placeholder="To quote"
                          onChange={(e) =>
                            edit(
                              rows.map((r, n) =>
                                i === n ? { ...r, [k]: e.target.value } : r,
                              ),
                            )
                          }
                        />
                      </label>
                    ))}
                    <strong>{usd(linePrice(row))}</strong>
                  </div>
                </div>
              );
            })}
            {!!available.length && !own && (
              <div className={s.quick}>
                <small>Add a service package</small>
                {available.map((l) => (
                  <button
                    className={s.btn}
                    key={keyOf(l)}
                    onClick={() => {
                      const row = quoteLine(l, true),
                        hourly = price(rate);
                      const hours =
                        l.kind === "build"
                          ? 3
                          : l.target === "filter.can"
                            ? 0.68
                            : 1;
                      edit([
                        ...rows,
                        {
                          ...row,
                          labor:
                            hourly === null
                              ? ""
                              : (Math.round(hourly * hours) / 100).toFixed(2),
                        },
                      ]);
                      select(keyOf(l));
                    }}
                  >
                    <Plus /> {title(l)}
                  </button>
                ))}
              </div>
            )}
            <p>
              Enter 0 for a confirmed no-charge item. Blank or invalid prices
              stay pending.
            </p>
          </section>
          <section className={s.card} ref={preview}>
            <div className={s.mini}>
              <VisitModel
                body={selectedBody}
                lines={rows.map((r) => r.line)}
                selected={active?.line}
              />
            </div>
            <div className={s.between}>
              <strong>Subtotal before tax</strong>
              <h3>{rows.length ? usd(subtotalAll) : "Empty"}</h3>
            </div>
            <p>
              Confirm vehicle fit, availability, freight and tax before issuing
              a real estimate.{" "}
              {front?.line.kind === "build" &&
                front.line.product === "arb-3411050" &&
                "This bumper excludes vehicles with airbags."}
            </p>
            {subtotalAll === null && (
              <p role="status">
                Complete the parts and labor amounts before previewing.
              </p>
            )}
            <button
              className={s.primary}
              disabled={!rows.length || subtotalAll === null}
              onClick={() => next("customer")}
            >
              Preview customer link <ArrowRight />
            </button>
            {sampleOnly && (
              <button className={s.btn} onClick={copySample}>
                <Link2 /> Copy sample customer link
              </button>
            )}
            {copied && <p role="status">{copied}</p>}
            <p>
              Edited estimates remain in this session. Only the fictional
              example has a shareable preview link.
            </p>
          </section>
        </div>
      )}
      {step === "customer" && (
        <div className={s.split}>
          <section className={s.visual} ref={preview}>
            <VisitModel
              body={selectedBody}
              lines={rows.map((r) => r.line)}
              selected={active?.line}
              reference={reference}
            />
            <div className={s.caption}>
              <Box />
              {reference ? destination(reference).name : active ? title(active.line) : "Proposed work"}
              <span>Drag to rotate</span>
            </div>
            <p>
              {reference ? "HDJ81 reference only. Your estimate is unchanged." : active?.reason ??
                "Select an item to see the component or compare the proposed equipment with the original truck."}
            </p>
          </section>
          <section className={s.card}>
            <Jess
              key={JSON.stringify([revision, focus, reference, later])}
              current={reference || (active ? targetOf(active.line) : "")}
              estimate={{ revision, lines: rows.map(row => ({
                key: targetOf(row.line), title: title(row.line), note: row.reason,
                part: price(row.parts), labor: price(row.labor), selected: !later.includes(keyOf(row.line))
              })) }}
              onShow={target => {
                const row = rows.find(r => targetOf(r.line) === target);
                showPart(row ? keyOf(row.line) : "");
                if (!row) lookUp(target);
              }}
            />
            <small>Proposed services · USD</small>
            {rows.map(({ line, ...rest }) => (
              <button
                key={keyOf(line)}
                className={s.pick}
                aria-pressed={focus === keyOf(line)}
                onClick={() => showPart(keyOf(line))}
              >
                <span>
                  {title(line)}
                  {later.includes(keyOf(line)) && <em>Deferred</em>}
                </span>
                <strong>{usd(linePrice({ line, ...rest }))}</strong>
                <ChevronRight />
              </button>
            ))}
            <div className={s.between}>
              <strong>Selected before tax</strong>
              <h3>{usd(total)}</h3>
            </div>
            <button
              className={s.primary}
              onClick={() => {
                check(false);
                next("review");
              }}
            >
              Review selection <ArrowRight />
            </button>
            {front && (
              <button
                className={s.btn}
                onClick={() => {
                  toggle("front");
                  check(false);
                  next("review");
                }}
              >
                {later.includes("front") ? "Include bumper" : "Defer bumper"}
              </button>
            )}
          </section>
        </div>
      )}
      {(step === "review" || step === "receipt") && (
        <div className={s.split}>
          <section className={s.card}>
            <small>
              {step === "review"
                ? "Choose items to include"
                : "Service advisor · Example response"}
            </small>
            {rows.map((row) => {
              const id = keyOf(row.line),
                include = !later.includes(id);
              return (
                <div className={s.item} key={id}>
                  <div className={s.between}>
                    <strong>{title(row.line)}</strong>
                    <b>{usd(linePrice(row))}</b>
                  </div>
                  {step === "review" ? (
                    <label className={s.check}>
                      <input
                        type="checkbox"
                        checked={include}
                        onChange={() => toggle(id)}
                        aria-label={"Include " + title(row.line)}
                      />
                      {include ? "Included" : "Deferred"}
                    </label>
                  ) : (
                    <span className={s.badge}>
                      {include ? "Approved in demo" : "Deferred"}
                    </span>
                  )}
                </div>
              );
            })}
          </section>
          <section className={s.dark}>
            <small>Selected subtotal · Before tax</small>
            <h3 aria-live="polite">{usd(total)}</h3>
            <strong>
              {chosen.length} of {rows.length} items included
            </strong>
            <p>
              {later.length > 0
                ? "Deferred items remain on the estimate for later review."
                : "All proposed items are included."}{" "}
              An inspection never includes a replacement.
            </p>
            {step === "review" ? (
              <button
                className={s.primary}
                onClick={() => {
                  check(true);
                  next("receipt");
                }}
              >
                Preview confirmation <ArrowRight />
              </button>
            ) : (
              <>
                {checked && (
                  <p>
                    <Check /> Example decision recorded for revision {revision}{" "}
                    in this preview.
                  </p>
                )}
                <button className={s.primary} onClick={() => next("customer")}>
                  Reopen customer view
                </button>
                {!customer && (
                  <button className={s.textBtn} onClick={() => next("price")}>
                    Back to estimate
                  </button>
                )}
              </>
            )}
          </section>
        </div>
      )}
      <p className={s.foot}>
        {customerScreen ? "Customer preview" : "Workshop preview"} · No message,
        order or authorization is sent. Closing this preview discards the sample
        visit.
      </p>
    </>
  );
}

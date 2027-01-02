"use client";
import { useState, useRef } from "react";
import { Printer, Download, Trash2, ArrowRight, Store } from "lucide-react";
import {
  actions,
  blankWish,
  example,
  fromLine,
  identity,
  nameOf,
  requestSchema,
  type Wish,
  type Item,
} from "./model";
import { type Line } from "../components/explorer/shopQuote";
import {
  bodies,
  defaultBody,
  type BodyKey,
} from "../components/explorer/dimensions";
import { Vehicle, Priority, SearchParts, ActionPicker, Copy } from "./Common";
import {
  fresh,
  customerURL,
  operator,
  download,
  requestText,
  call,
  importList,
} from "./client";
import { printList } from "./printList";
import s from "./visits.module.css";
export type Choices = {
  extra: Item[];
  restored?: Pick<Wish, "vehicle" | "airbags" | "reference">;
  edits: Record<string, Item>;
  label: string;
  notes: string;
};
export const initialChoices = (): Choices => ({
  extra: [],
  edits: {},
  label: "My Land Cruiser",
  notes: "",
});
export function OwnerList({
  reference,
  quick,
  body,
  lines,
  remove,
  choices: c,
  save,
  build,
  share,
  airbags,
  vehicle,
}: {
  reference: import("@/lib/jess/reference").ReferenceSelection;
  quick: { bearing?(): void; filter?(): void; bumper?(): void };
  body: BodyKey;
  lines: Line[];
  remove: (l: Line) => void;
  choices: Choices;
  save: (next: Choices) => void;
  build: () => void;
  share?: () => void;
  airbags: Wish["airbags"];
  vehicle: string;
}) {
  const [key, pick] = useState(""),
    [focus, view] = useState(""),
    [msg, notice] = useState(""),
    [busy, wait] = useState(false);
  const [sent, receipt] = useState<{
    url: string;
    id: string;
    data: string;
    paired: boolean;
  }>();
  const confirmation = useRef<HTMLElement>(null);
  const [intake, pair] = useState(
    () => new URLSearchParams(location.hash.slice(1)).get("inbox") || "",
  );
  const [confirm, review] = useState(false);
  const [nonce, renew] = useState(fresh);
  const base = lines.map(fromLine),
    items = base.map((i) =>
      c.edits[identity(i)]
        ? { ...i, ...c.edits[identity(i)], build: i.build }
        : i,
    );
  const extras = c.extra.filter(
    (i) => !base.some((t) => identity(t) === identity(i)),
  );
  const wish: Wish = {
    ...blankWish(),
    reference: (!vehicle && c.restored?.reference) || reference,
    body,
    vehicle:
      vehicle ||
      c.restored?.vehicle ||
      (body === defaultBody ? blankWish().vehicle : bodies[body].label),
    label: c.label,
    airbags: airbags === "unknown" ? (c.restored?.airbags ?? airbags) : airbags,
    items: [...items, ...extras],
    notes: c.notes,
  };
  const valid = requestSchema.safeParse(wish).success;
  const [stored, stash] = useState(() => {
    try {
      return !!localStorage.getItem("cruiser.wishlist." + body);
    } catch {
      return false;
    }
  });
  function change(next: Partial<Choices>) {
    save({ ...c, ...next });
    notice("");
    review(false);
    renew(fresh());
  }
  function select(k: string) {
    pick(k);
    view(k);
  }
  function add(i: Item) {
    if (wish.items.some((t) => identity(t) === identity(i))) {
      notice("Already on your list. You can edit that line below.");
      return;
    }
    if (wish.items.length >= 32) {
      notice("The demo supports up to 32 items.");
      return;
    }
    change({ extra: [...c.extra, i] });
    pick("");
  }
  function update(idx: number, i?: Item) {
    const original = wish.items[idx];
    if (
      i &&
      wish.items.some((t, n) => n !== idx && identity(t) === identity(i))
    ) {
      notice("This action is already on your list.");
      return;
    }
    if (idx < base.length) {
      const edits = { ...c.edits },
        id = identity(base[idx]);
      if (i) edits[id] = i;
      else {
        delete edits[id];
        remove(lines[idx]);
      }
      change({ edits, extra: c.extra.filter((t) => identity(t) !== id) });
    } else
      change({
        extra: c.extra.flatMap((t) => (t === original ? (i ? [i] : []) : [t])),
      });
    if (!i) view("");
  }
  function restore(w: Wish) {
    if (w.body !== body) {
      notice("Choose the same vehicle reference before loading this list.");
      return;
    }
    if (wish.items.length) {
      notice("Start with an empty project before loading another list.");
      return;
    }
    change({
      extra: w.items,
      label: w.label,
      notes: w.notes,
      restored: {
        vehicle: w.vehicle,
        airbags: w.airbags,
        reference: w.reference,
      },
    });
    notice("List loaded. Review vehicle details before sharing.");
  }
  function intakeFromHere() {
    try {
      return localStorage.getItem("cruiser.visit.ownIntake");
    } catch {
      return "";
    }
  }
  async function submit() {
    if (!valid || busy) return;
    wait(true);
    notice("");
    try {
      const destination = intake.trim();
      const inbox = destination
        ? destination.split("#inbox=").at(-1)!
        : (await call({ op: "desk", shop: operator() })).desk!.intake;
      const result = await call({ op: "request", wish, intake: inbox, nonce });
      const url = customerURL(result.access!);
      const paired = !destination || inbox === intakeFromHere();
      receipt({
        url,
        id: result.id!,
        data: JSON.stringify(wish),
        paired,
      });
      review(false);
      renew(fresh());
      requestAnimationFrame(() => {
        confirmation.current?.focus({ preventScroll: true });
        confirmation.current?.scrollIntoView({ block: "center" });
      });
      try {
        localStorage.removeItem("cruiser.visit.last.shop");
        localStorage.setItem("cruiser.visit.last", url);
        if (paired) localStorage.setItem("cruiser.visit.last.shop", result.id!);
        localStorage.setItem("cruiser.visit.last." + body, url);
      } catch {}
    } catch (e) {
      notice((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const unchanged = sent?.data === JSON.stringify(wish);
  const [prior] = useState(() => {
    try {
      const u = localStorage.getItem("cruiser.visit.last." + body);
      return u?.startsWith(location.origin + "/customer/estimate#") ? u : "";
    } catch {
      return "";
    }
  });
  return (
    <div className={s.root} data-owner="true">
      <div className={s.between}>
        <div>
          <small>Owner · {wish.vehicle}</small>
          <h2>My Project</h2>
        </div>
        <a
          className={s.btn}
          href="/workshop#inbox"
          target="_blank"
          rel="noopener"
        >
          <Store size={17} />
          Shop workspace
        </a>
      </div>
      <section className={s.counter} aria-label="Project actions">
        <div>
          <h3>Take to the counter</h3>
          <small>
            {wish.items.length
              ? (wish.label || "My Project") +
                " · " +
                wish.items.length +
                (wish.items.length === 1 ? " item" : " items")
              : "Add a part below or try a three-item sample."}
          </small>
        </div>
        <div className={s.row}>
          {!wish.items.length && (
            <button
              className={s.btn}
              onClick={() =>
                restore({
                  ...example(),
                  body,
                  vehicle: wish.vehicle,
                  airbags: wish.airbags,
                })
              }
            >
              Load sample list
            </button>
          )}
          <button
            className={s.btn}
            disabled={!valid}
            onClick={() => {
              try {
                printList(wish);
              } catch (e) {
                notice((e as Error).message);
              }
            }}
          >
            <Printer size={15} />
            Print / Save PDF
          </button>
          <button
            className={s.btn}
            disabled={!valid}
            onClick={() => download(wish)}
          >
            <Download size={15} />
            Take a digital copy
          </button>
          {!unchanged && !confirm && (
            <button
              className={s.primary}
              disabled={!valid}
              onClick={() => {
                notice("");
                review(true);
              }}
            >
              Request a quote <ArrowRight size={16} />
            </button>
          )}
        </div>
      </section>
      {unchanged && sent ? (
        <section
          className={s.receipt}
          ref={confirmation}
          role="status"
          tabIndex={-1}
        >
          <h3>Request #{sent.id.slice(0, 6).toUpperCase()} received</h3>
          <p>Goode’s Offroad · {wish.items.length} items · Awaiting estimate</p>
          <p>
            {sent.paired
              ? "Find this request in Shop workspace → Inbox in this browser."
              : "This request went to the workspace that issued the intake link. Its Inbox is available in that shop’s browser."}
          </p>
          <a
            className={s.primary}
            target="_blank"
            rel="noopener"
            href={sent.url}
          >
            Track my visit ↗
          </a>
          <Copy text={sent.url} label="Copy private customer link" />
          {sent.paired && (
            <a
              className={s.btn}
              target="_blank"
              rel="noopener"
              href={"/workshop#" + sent.id}
            >
              Open request as shop ↗
            </a>
          )}
          {sent.paired && (
            <a
              className={s.btn}
              href="/workshop#inbox"
              target="_blank"
              rel="noopener"
            >
              Open shop Inbox ↗
            </a>
          )}
        </section>
      ) : confirm ? (
        <div className={s.item}>
          <h3>Goode’s Offroad · Request estimate</h3>
          <p>
            Share {wish.items.length}{" "}
            {wish.items.length === 1 ? "item" : "items"}, project name, vehicle
            reference, airbag status ({wish.airbags}) and notes for an estimate.
            Photos, Garage history and prices stay private. No real shop
            receives this demo.
          </p>
          <label>
            Shop intake link (optional)
            <input
              placeholder="Use this browser’s demo shop"
              value={intake}
              onChange={(e) => pair(e.target.value)}
            />
          </label>
          <p>
            {intake
              ? "Using the linked test workspace."
              : "This request goes to Shop workspace → Inbox in this browser. To reach a shop on another device, paste its intake link above."}
          </p>
          <button
            className={s.primary}
            disabled={busy || !valid}
            onClick={submit}
          >
            {busy ? "Sending…" : "Send to Goode’s Offroad"}
          </button>
          {msg && (
            <p role="status" className={s.warning}>
              {msg}
            </p>
          )}
          <button className={s.link} onClick={() => review(false)}>
            Cancel
          </button>
        </div>
      ) : null}
      {!valid && !!wish.items.length && (
        <p>Check the project name and remove duplicate entries.</p>
      )}

      <div className={s.grid}>
        <div className={s.sticky}>
          <Vehicle items={wish.items} focus={focus} body={body} onPick={select}>
            Select a part on the truck or search the reference. Changes here
            never authorize work.
          </Vehicle>
        </div>
        <div className={s.stack}>
          <section className={s.panel}>
            <div className={s.between}>
              <h3>What would you like done?</h3>
              <span className={s.tag}>
                {wish.items.length} {wish.items.length === 1 ? "item" : "items"}
              </span>
            </div>
            <SearchParts pick={select} suggestions={false} />
            {key && (
              <ActionPicker
                key={key}
                target={key}
                add={add}
                cancel={() => pick("")}
              />
            )}
            <div className={s.between}>
              <button className={s.link} onClick={build}>
                Customize in Build <ArrowRight size={14} />
              </button>
            </div>
            {((quick.bearing &&
              !wish.items.some((t) => t.key === "rearFull.leftInner")) ||
              (quick.filter &&
                !wish.items.some((t) => t.key === "filter.can")) ||
              (quick.bumper &&
                !wish.items.some((t) => t.build?.slot === "front"))) && (
              <section aria-label="Quick additions from Work and Build">
                <strong>Quick additions from Work and Build</strong>
                <div className={s.row}>
                  {quick.bearing &&
                    !wish.items.some((t) => t.key === "rearFull.leftInner") && (
                      <button className={s.btn} onClick={quick.bearing}>
                        Left rear bearing inspection
                      </button>
                    )}
                  {quick.filter &&
                    !wish.items.some((t) => t.key === "filter.can") && (
                      <button className={s.btn} onClick={quick.filter}>
                        Add fuel filter service
                      </button>
                    )}
                  {quick.bumper &&
                    !wish.items.some((t) => t.build?.slot === "front") && (
                      <button className={s.btn} onClick={quick.bumper}>
                        Add ARB Deluxe bumper
                      </button>
                    )}
                  <small>
                    These choices update your service plan and build. Check
                    bumper compatibility before ordering.
                  </small>
                </div>
              </section>
            )}
            {msg && !confirm && (
              <p role="status" className={s.warning}>
                {msg}
              </p>
            )}
            {wish.items.map((i, n) => (
              <div key={n} className={s.item}>
                <div className={s.between}>
                  <button
                    className={s.link}
                    onClick={() => {
                      pick("");
                      view(i.key);
                    }}
                  >
                    {n + 1}. {nameOf(i)}
                  </button>
                  <button
                    className={s.link}
                    aria-label={"Remove " + nameOf(i)}
                    onClick={() => update(n)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className={s.fields}>
                  <label>
                    Requested action
                    <select
                      value={i.action}
                      disabled={!!i.build}
                      onChange={(e) =>
                        update(n, {
                          ...i,
                          action: e.target.value as Item["action"],
                        })
                      }
                    >
                      {actions.map((a) => (
                        <option key={a}>{a}</option>
                      ))}
                    </select>
                  </label>
                  <Priority
                    value={i.priority}
                    change={(priority) => update(n, { ...i, priority })}
                  />
                </div>
                <label>
                  What you noticed or want
                  <textarea
                    rows={2}
                    maxLength={480}
                    placeholder="Optional details for the mechanic"
                    value={i.note}
                    onChange={(e) => update(n, { ...i, note: e.target.value })}
                  />
                </label>
              </div>
            ))}
            {!wish.items.length && (
              <p>
                Search for a service item above. Parts from Build and service
                requests from Work also appear here.
              </p>
            )}
          </section>
          <section className={s.panel}>
            <label>
              Project name
              <input
                maxLength={60}
                value={c.label}
                onChange={(e) => change({ label: e.target.value })}
              />
            </label>
            <label>
              Other requests and visit notes
              <textarea
                maxLength={600}
                placeholder="Anything else your mechanic should know?"
                value={c.notes}
                onChange={(e) => change({ notes: e.target.value })}
              />
            </label>
            <p>
              Shop demo. Use sample information and leave out personal details.
            </p>
            <div className={s.row}>
              {valid && <Copy text={requestText(wish)} label="Copy request" />}
              <button
                className={s.btn}
                disabled={!valid}
                onClick={() => {
                  try {
                    localStorage.setItem(
                      "cruiser.wishlist." + body,
                      JSON.stringify(wish),
                    );
                    stash(true);
                    notice(
                      "Saved on this browser. Load it from an empty project.",
                    );
                  } catch {
                    notice("Use a digital copy instead.");
                  }
                }}
              >
                Save on device
              </button>
              {stored && (
                <button
                  className={s.link}
                  onClick={() => {
                    const data = requestSchema.safeParse(
                      JSON.parse(
                        localStorage.getItem("cruiser.wishlist." + body) ||
                          "null",
                      ),
                    );
                    if (data.success) restore(data.data);
                  }}
                >
                  Load saved list
                </button>
              )}
            </div>
            <small>
              Copy your list for text or email, or save it here for later.
            </small>
            {share &&
              !extras.length &&
              !Object.keys(c.edits).length &&
              !c.notes && (
                <button className={s.link} onClick={share}>
                  Review sharing options
                </button>
              )}
            <details>
              <summary>Bring a file or use another shop</summary>
              <label>
                Import a Cruiser project
                <input
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f)
                      try {
                        restore(await importList(f));
                      } catch (err) {
                        notice((err as Error).message);
                      }
                  }}
                />
              </label>
            </details>
            {prior && !sent && (
              <a href={prior} target="_blank" rel="noopener" className={s.link}>
                Track previous request ↗
              </a>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

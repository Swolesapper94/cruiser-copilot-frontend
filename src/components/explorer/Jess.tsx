"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MessageCircle, ArrowRight, X, Box } from "lucide-react";
import { askJess, type Estimate, type Reply } from "@/lib/jessClient";
import { questions } from "@/lib/jess/examples";
import { baseReference, type ReferenceSelection } from "@/lib/jess/reference";
import { JESS_PROMPT } from "@/lib/jessPrompt";
import { destination } from "./graph";
import s from "./jess.module.css";

export function Jess({
  current,
  reference = baseReference,
  label = "Vehicle reference",
  onView,
  guide,
  onShow,
  estimate,
  onForward,
  onAdd,
}: {
  reference?: ReferenceSelection;
  label?: string;
  guide?: boolean;
  onView?: (
    key: string,
    action: "assemble" | "explode" | "motion",
    route?: string,
  ) => void;
  onAdd?: (target: string) => void;
  onForward?: (question: string, about: string) => void;
  current: string;
  onShow: (key: string) => void;
  estimate?: Estimate;
}) {
  const [open, setOpen] = useState(false);
  const [draft, write] = useState("");
  const [history, record] = useState<{ question: string; reply: Reply }[]>([]);
  const [pending, wait] = useState(false);
  const [error, fail] = useState("");
  const [copy, status] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const last = history.at(-1);
  const [tour, travel] = useState<{ keys: string[]; step: number }>();
  const [lastSelection, rememberSelection] = useState(current);
  const context =
    current !== lastSelection ? current : last?.reply.key || current;
  useEffect(() => {
    if (!guide) return;
    const url = new URL(location.href),
      id = url.searchParams.get("ask");
    if (!id || !Object.hasOwn(questions, id)) return;
    const frame = requestAnimationFrame(() => {
      write(questions[id]);
      setOpen(true);
      const next = new URL(location.href);
      next.searchParams.delete("ask");
      window.history.replaceState(window.history.state, "", next);
    });
    return () => cancelAnimationFrame(frame);
  }, [guide]);

  function follow(keys: string[], step: number) {
    dialog.current?.close();
    travel({ keys, step });
    onShow(keys[step]);
  }
  function view(action: "assemble" | "explode" | "motion") {
    const r = last?.reply;
    if (!r) return;
    dialog.current?.close();
    travel(undefined);
    if (action === "motion" && r.animation)
      onView?.(r.animation.assembly, action, r.animation.id);
    else onView?.(r.key, action);
  }
  async function send(q: string, part = context) {
    q = q.trim();
    if (lock.current || !q) return;
    lock.current = true;
    wait(true);
    fail("");
    status("");
    try {
      rememberSelection(current);
      const reply = await askJess(q, part, estimate, reference);
      record((h) => [...h.slice(-7), { question: q, reply }]);
      write("");
    } catch {
      fail("Jess couldn’t reach the lookup service. Try again in a moment.");
    } finally {
      wait(false);
      lock.current = false;
    }
  }

  const examples = estimate
    ? [
        "What does the fuel filter do?",
        "How much without the bumper?",
        "Does the bearing inspection cover replacement?",
      ]
    : [
        "Show me the fuel filter",
        "Where is the thermostat?",
        "How does the alternator work?",
      ];
  return (
    <>
      <button type="button" className={s.trigger} onClick={() => setOpen(true)}>
        <MessageCircle size={16} />
        Ask Jess
      </button>
      {tour && (
        <div className={s.tour} aria-label="Jess route">
          <span>
            Jess · {tour.step + 1} of {tour.keys.length}
          </span>
          <strong>{destination(tour.keys[tour.step]).name}</strong>
          <div>
            <button
              disabled={!tour.step}
              onClick={() => follow(tour.keys, tour.step - 1)}
            >
              Back
            </button>
            {tour.step < tour.keys.length - 1 && (
              <button onClick={() => follow(tour.keys, tour.step + 1)}>
                Next part →
              </button>
            )}
            <button onClick={() => travel(undefined)}>End tour</button>
          </div>
        </div>
      )}
      {open &&
        createPortal(
          <dialog
            ref={(el) => {
              dialog.current = el;
              if (el && !el.open) el.showModal();
            }}
            className={s.panel}
            aria-label="Ask Jess"
            onClose={() => setOpen(false)}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <header>
              <div>
                <strong>Ask Jess</strong>
                <small>
                  {estimate ? "Customer estimate" : "Reference"} ·{" "}
                  {last?.reply.reference ?? label}
                </small>
              </div>
              <button
                aria-label="Close Jess"
                onClick={() => dialog.current?.close()}
              >
                <X size={20} />
              </button>
            </header>
            <section>
              {!last && (
                <p>
                  What would you like to know about{" "}
                  {estimate
                    ? "the proposed work or a part"
                    : "your Land Cruiser"}
                  ?
                </p>
              )}
              <div aria-live="polite">
                {history.length > 1 && (
                  <details>
                    <summary>Earlier questions ({history.length - 1})</summary>
                    {history.slice(0, -1).map(({ question, reply }, i) => (
                      <p key={i}>
                        <b>{question}</b>
                        <br />
                        {reply.body}
                      </p>
                    ))}
                  </details>
                )}
                {last && (
                  <>
                    <h3>{last.question}</h3>
                    <p>{last.reply.body}</p>
                    <small>
                      {last.reply.engine} · {last.reply.source}
                    </small>
                    {last.reply.unconfirmed?.length ? (
                      <p className={s.caution}>
                        Comparison only. Verify{" "}
                        {last.reply.unconfirmed.join(", ")}.
                      </p>
                    ) : null}
                    {last.reply.walk && (
                      <div className={s.walk}>
                        <strong>{last.reply.walk.title}</strong>
                        {last.reply.walk.steps.map((line, i) => (
                          <p key={i}>{line}</p>
                        ))}
                        <ol>
                          {last.reply.walk.keys.map((k, i) => (
                            <li key={i}>
                              <button
                                onClick={() => follow(last.reply.walk!.keys, i)}
                              >
                                {i + 1} · {destination(k).name}
                              </button>
                            </li>
                          ))}
                        </ol>
                        <button
                          className={s.primary}
                          onClick={() => follow(last.reply.walk!.keys, 0)}
                        >
                          Walk through in 3D
                        </button>
                      </div>
                    )}
                    {last.reply.topics?.map((topic, i) => (
                      <details
                        className={s.fact}
                        key={topic.name}
                        open={i === 0}
                      >
                        <summary>{topic.name}</summary>
                        <p>{topic.observations.join(" · ")}</p>
                        {topic.supports && <p>{topic.supports}</p>}
                        {!!topic.checks.length && (
                          <p>
                            <strong>Shop checks</strong>
                            <br />
                            {topic.checks.join(" · ")}
                          </p>
                        )}
                        {!!topic.alternatives.length && (
                          <p>
                            <strong>Other checks</strong>
                            <br />
                            {topic.alternatives.join(" · ")}
                          </p>
                        )}
                      </details>
                    ))}
                    {last.reply.key && (
                      <button
                        className={s.primary}
                        onClick={() => {
                          dialog.current?.close();
                          onShow(last.reply.key);
                        }}
                      >
                        <Box size={17} /> Show in 3D
                      </button>
                    )}
                    {onView && last.reply.key && (
                      <div className={s.choices}>
                        <button onClick={() => view("explode")}>
                          Explode assembly
                        </button>
                        <button onClick={() => view("assemble")}>
                          Assemble
                        </button>
                      </div>
                    )}
                    {onView && last.reply.animation && (
                      <button
                        className={s.primary}
                        onClick={() => view("motion")}
                      >
                        Watch {last.reply.animation.label}
                      </button>
                    )}
                    {!onView && last.reply.animation && (
                      <a
                        className={s.primary}
                        target="_blank"
                        rel="noopener"
                        href={
                          "/?configuration=" +
                          encodeURIComponent(reference.profile ?? "") +
                          "&assembly=" +
                          encodeURIComponent(last.reply.animation.assembly) +
                          "&trace=" +
                          encodeURIComponent(last.reply.animation.id)
                        }
                      >
                        Watch {last.reply.animation.label} ↗
                      </a>
                    )}
                    {!!(
                      last.reply.sources?.length || last.reply.lookups?.length
                    ) && (
                      <details
                        className={s.fact}
                        key={history.length + "refs"}
                        open={last.reply.intent === "manual"}
                      >
                        <summary>
                          Sources and lookups · {last.reply.sources.length}{" "}
                          references
                        </summary>
                        {last.reply.lookups.length > 0 && (
                          <p>{last.reply.lookups.join(" → ")}</p>
                        )}
                        {last.reply.sources.map((ref) => (
                          <p key={ref.label}>
                            <strong>{ref.label}</strong>
                            <br />
                            {ref.pages
                              .map(
                                (p) =>
                                  p.manual +
                                  " " +
                                  p.printedPage +
                                  " (PDF " +
                                  p.pdfPage +
                                  ")",
                              )
                              .join(" · ")}
                            {ref.note && (
                              <>
                                <br />
                                {ref.note}
                              </>
                            )}
                          </p>
                        ))}
                        <small>Reference index · {last.reply.release}</small>
                      </details>
                    )}
                    {onAdd && last.reply.key.includes(".") && (
                      <button
                        onClick={() => {
                          dialog.current?.close();
                          onAdd(last.reply.key);
                        }}
                      >
                        Add to My Project
                      </button>
                    )}
                    {onForward && (
                      <button
                        onClick={() => {
                          dialog.current?.close();
                          onForward(
                            last.question,
                            last.reply.key
                              ? destination(last.reply.key).name
                              : "Estimate",
                          );
                        }}
                      >
                        Review question for the shop →
                      </button>
                    )}
                    {!onForward && last.reply.handoff && (
                      <button
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(last.question);
                            status(
                              "Copied. Paste it into a message to your shop.",
                            );
                          } catch {
                            status("Select the question above to copy it.");
                          }
                        }}
                      >
                        Copy question for the shop
                      </button>
                    )}
                    {copy && <small>{copy}</small>}
                  </>
                )}
                {pending && <p>Checking the reference…</p>}
                {error && <p>{error}</p>}
              </div>
              <div className={s.choices}>
                {last?.reply.related.map((key) => (
                  <button
                    disabled={pending}
                    key={key}
                    onClick={() => send("What does this part do?", key)}
                  >
                    {destination(key).name}
                  </button>
                ))}
                {(context
                  ? ["What does it connect to?", "What does it do?"]
                  : examples
                ).map((q) => (
                  <button key={q} disabled={pending} onClick={() => send(q)}>
                    {q}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void send(draft);
                }}
              >
                <input
                  aria-label="Ask Jess a question"
                  placeholder="Ask about a part…"
                  value={draft}
                  maxLength={400}
                  onChange={(e) => write(e.target.value)}
                />
                <button
                  type="submit"
                  aria-label="Send question"
                  disabled={pending || !draft.trim()}
                >
                  <ArrowRight size={20} />
                </button>
              </form>
              <small>
                Questions and reference IDs may go to OpenAI. Omit personal
                details. Verify fitted parts and repairs with your shop.
              </small>
              <details>
                <summary>View Jess’s instructions</summary>
                <p>{JESS_PROMPT}</p>
              </details>
            </section>
          </dialog>,
          document.body,
        )}
    </>
  );
}

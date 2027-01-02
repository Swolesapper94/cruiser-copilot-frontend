"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MessageCircle, ArrowRight, X, Box } from "lucide-react";
import { askJess, type Estimate, type Reply } from "@/lib/jessClient";
import { questions } from "@/lib/jess/examples";
import { baseReference, type ReferenceSelection } from "@/lib/jess/reference";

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
  variants,
  tourHost,
  onCue,
}: {
  variants?: { id: string; label: string }[];
  tourHost?: HTMLElement | null;
  onCue?: (key?: string, onDismiss?: () => void) => void;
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
  const mountDialog = useCallback((el: HTMLDialogElement | null) => {
    dialog.current = el;
    if (el && !el.open) el.showModal();
  }, []);
  const lock = useRef(false);
  const last = history.at(-1);
  const feed = useRef<HTMLElement>(null);
  const cueRef = useRef(onCue);
  useEffect(() => {
    cueRef.current = onCue;
  }, [onCue]);
  useEffect(() => () => cueRef.current?.(), []);
  const [sentText, displayQuestion] = useState("");
  useEffect(() => {
    if (!open) return;
    const area = feed.current;
    if (!area) return;
    const scroll = requestAnimationFrame(() => {
      const msg = area.querySelector<HTMLElement>("[data-current]");
      area.scrollTop = msg ? msg.offsetTop - 12 : 0;
    });
    return () => cancelAnimationFrame(scroll);
  }, [open, last, pending, error]);
  const [highlight, highlightPart] = useState("");
  const clearHighlight = useCallback(() => {
    highlightPart("");
    cueRef.current?.();
  }, []);
  useEffect(() => {
    if (!highlight || open) return;
    function dismiss(event: KeyboardEvent) {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        document.querySelector("dialog[open]")
      )
        return;
      if (
        event.target instanceof Element &&
        event.target.closest("input,textarea,select,[contenteditable]")
      )
        return;
      clearHighlight();
    }
    window.addEventListener("keydown", dismiss);
    return () => window.removeEventListener("keydown", dismiss);
  }, [highlight, open, clearHighlight]);
  function showPart(key: string) {
    onShow(key);
    if (onCue) {
      highlightPart(key);
      onCue(key, () => highlightPart(""));
    }
  }
  function endTour() {
    travel(undefined);
    clearHighlight();
  }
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
    showPart(keys[step]);
  }
  function view(action: "assemble" | "explode" | "motion") {
    const r = last?.reply;
    if (!r) return;
    dialog.current?.close();
    endTour();
    if (action === "motion" && r.animation)
      onView?.(r.animation.assembly, action, r.animation.id);
    else onView?.(r.key, action);
  }
  async function send(q: string, part = context) {
    q = q.trim();
    if (lock.current || !q) return;
    lock.current = true;
    displayQuestion(q);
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

  const examples: string[] = estimate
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
  const suggestions: string[] =
    context && !estimate && !last?.reply.handoff
      ? ["What does it connect to?", "What does it do?"]
      : examples;
  return (
    <>
      <button type="button" className={s.trigger} onClick={() => setOpen(true)}>
        <MessageCircle size={16} />
        Ask Jess
      </button>
      {highlight &&
        !tour &&
        tourHost &&
        createPortal(
          <div className={s.tour}>
            <strong>{destination(highlight).name}</strong>
            <button onClick={clearHighlight} title="Clear highlight (Esc)">
              Clear highlight
            </button>
          </div>,
          tourHost,
        )}
      {tour &&
        (tourHost || typeof document !== "undefined") &&
        createPortal(
          <div className={s.tour} aria-label="Jess route">
            <span aria-live="polite">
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
                <button
                  className={s.next}
                  onClick={() => follow(tour.keys, tour.step + 1)}
                >
                  Next part →
                </button>
              )}
              {highlight && (
                <button onClick={clearHighlight} title="Clear highlight (Esc)">
                  Clear highlight
                </button>
              )}
              <button onClick={endTour}>End tour</button>
            </div>
          </div>,
          tourHost ?? document.body,
        )}
      {open &&
        createPortal(
          <dialog
            ref={mountDialog}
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
                  {last?.reply.reference ??
                    (estimate
                      ? "Your estimate · Rev " + estimate.revision
                      : label)}
                </small>
              </div>
              <button
                aria-label="Close Jess"
                onClick={() => dialog.current?.close()}
              >
                <X size={20} />
              </button>
            </header>
            <section ref={feed}>
              {!last && !pending && (
                <p className={s.hello}>
                  {estimate
                    ? "Which part of your estimate would you like to go over?"
                    : "What would you like to find or understand?"}
                </p>
              )}
              {variants && variants.length > 1 && (
                <details className={s.variant}>
                  <summary>Change vehicle reference</summary>
                  {variants.map((v) => (
                    <a
                      key={v.id}
                      target="_blank"
                      rel="noopener"
                      href={"/?configuration=" + encodeURIComponent(v.id)}
                      aria-current={
                        v.id === reference.profile ? "true" : undefined
                      }
                    >
                      {v.label}
                    </a>
                  ))}
                  <small>
                    Opening another reference starts a new conversation.
                  </small>
                </details>
              )}
              <div aria-live="polite">
                {history
                  .slice(0, pending ? history.length : -1)
                  .map(({ question, reply }, i) => (
                    <div key={i}>
                      <p className={s.question}>{question}</p>
                      <p className={s.answer}>{reply.body}</p>
                    </div>
                  ))}
                {pending && (
                  <p data-current className={s.question}>
                    {sentText}
                  </p>
                )}
                {last && !pending && (
                  <>
                    <p data-current className={s.question}>
                      {last.question}
                    </p>
                    <p className={s.answer}>{last.reply.body}</p>
                    {onForward && (
                      <button
                        className={last.reply.handoff ? s.primary : s.forward}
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
                        <details>
                          <summary>{last.reply.walk.keys.length} stops</summary>
                          <ol>
                            {last.reply.walk.keys.map((k, i) => (
                              <li key={i}>
                                <button
                                  onClick={() =>
                                    follow(last.reply.walk!.keys, i)
                                  }
                                >
                                  {i + 1} · {destination(k).name}
                                </button>
                              </li>
                            ))}
                          </ol>
                        </details>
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
                    {last.reply.key && !last.reply.walk && (
                      <button
                        className={s.primary}
                        onClick={() => {
                          dialog.current?.close();
                          travel(undefined);
                          showPart(last.reply.key);
                        }}
                      >
                        <Box size={17} /> Show in 3D
                      </button>
                    )}
                    {onView && last.reply.key && !last.reply.walk && (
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
                    {!!last.reply.sources?.length && (
                      <details
                        className={s.fact}
                        key={history.length + "refs"}
                        open={last.reply.intent === "manual"}
                      >
                        <summary>Sources · {last.reply.sources.length}</summary>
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
                {pending && <p className={s.answer}>Checking…</p>}
                {error && <p>{error}</p>}
              </div>
              <div className={s.choices}>
                {!pending &&
                  last?.reply.related
                    .slice(0, last.reply.intent === "clarify" ? 6 : 2)
                    .map((key) => (
                      <button
                        disabled={pending}
                        key={key}
                        onClick={() => send("What does this part do?", key)}
                      >
                        {destination(key).name}
                      </button>
                    ))}
                {!pending &&
                  suggestions.map((q: string) => (
                    <button
                      key={q}
                      disabled={pending}
                      onClick={(e) => send(e.currentTarget.value)}
                      value={q}
                    >
                      {q}
                    </button>
                  ))}
              </div>
            </section>
            <footer>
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
                Leave personal details out of chat.{" "}
                {onForward
                  ? "Only questions you send to the shop are shared with it."
                  : "Verify fitted equipment with your shop."}
              </small>
            </footer>
          </dialog>,
          document.body,
        )}
    </>
  );
}

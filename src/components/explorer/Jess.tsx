"use client";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MessageCircle, ArrowRight, X, Box } from "lucide-react";
import { askJess, type Estimate, type Reply } from "@/lib/jessClient";
import { JESS_PROMPT } from "@/lib/jessPrompt";
import { destination } from "./graph";
import s from "./jess.module.css";

export function Jess({
  current,
  onShow,
  estimate,
  onForward,
  onAdd,
}: {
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
  const context = last?.reply.key || current;
  async function send(q: string, part = context) {
    q = q.trim();
    if (lock.current || !q) return;
    lock.current = true;
    wait(true);
    fail("");
    status("");
    try {
      const reply = await askJess(q, part, estimate);
      record((h) => [...h.slice(-7), { question: q, reply }]);
      write("");
    } catch {
      fail("Jess couldn’t reach the lookup service. Try again in a moment.");
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  if (process.env.NEXT_PUBLIC_JESS_PREVIEW === "off") return null;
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
                  {estimate ? "Customer estimate" : "Explore"} · HDJ81 reference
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
                    {"animation" in last.reply && last.reply.animation && (
                      <a
                        className={s.primary}
                        target="_blank"
                        rel="noopener"
                        href={
                          "/?assembly=" +
                          encodeURIComponent(last.reply.animation.assembly) +
                          "&trace=" +
                          encodeURIComponent(last.reply.animation.id)
                        }
                      >
                        Watch {last.reply.animation.label} ↗
                      </a>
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

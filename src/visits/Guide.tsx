"use client";
import { useState } from "react";
import s from "./visits.module.css";
const steps = [
  [
    "01 · Owner",
    "Build a list",
    "Open My Project and choose Load sample list to match the totals below. Add a note. Try Print / Save PDF, Copy request for email or text, and Take a digital copy for shop import. These actions keep the list with you.",
  ],
  [
    "02 · Owner",
    "Send it for pricing",
    "Choose Request a quote, review the destination and send to Goode’s Offroad. A private tracking link should appear. Keep it open in a second tab. For another device start with the shop’s intake link.",
  ],
  [
    "03 · Shop",
    "Open the received visit",
    "Select Open as shop or open the shop workspace in this browser. Refresh Projects. The three requests and the note should be present. Try importing the downloaded copy separately for an in-person visit.",
  ],
  [
    "04 · Estimate",
    "Check the shop math",
    "If the catalog price has expired, use $1,499.95 as the sample bumper price. Open the filter, change its price to $50 and see the total update. Restore $45. Add a private note. Review and publish the sample. Expect $2,257.41 including tax.",
  ],
  [
    "05 · Customer",
    "Open the private portal",
    "Open customer portal in a new tab or refresh the tracking link. Confirm the shop note is absent. Compare the bumper, then view the filter exploded. No items start selected.",
  ],
  [
    "06 · Jess",
    "Explore the work",
    "Ask Jess “What does the fuel filter do?” and “What does it connect to?” Try Show in 3D. Ask “How much without the bumper?” Expect $258.71 with the sample pricing.",
  ],
  [
    "07 · Conversation",
    "Ask the service advisor",
    "Ask whether the inspection fee counts toward a repair. Review the question before sending it to the shop. Reply in the shop inbox, then refresh the customer tab. Only the forwarded question should appear.",
  ],
  [
    "08 · Revision",
    "Check the decision rules",
    "Select requested only. Review and confirm in the demo. Before starting work, revise the filter to $50 and publish again. The new revision requires a fresh decision. Expect $264.13 for requested work. Restore $45 in another revision if desired.",
  ],
  [
    "09 · Shop",
    "Complete the visit",
    "Confirm the final selection on the customer side. Refresh the shop. Start selected work. Mark the two selected services complete, add a note and close the demo. The bumper must stay deferred.",
  ],
  [
    "10 · Customer",
    "Reconcile the summary",
    "Refresh the portal and verify two completed services, one deferred upgrade, the closing note and the same amount. In the shop, return to Projects and choose History to reopen the closed visit.",
  ],
];
export function Guide() {
  const [done, mark] = useState<string[]>([]);
  return (
    <div className={s.root}>
      <div className={s.bar}>
        <div>
          <span className={s.brand}>
            Goode’s <i>Offroad</i>
          </span>
          <small>Integrated preview · Manual review</small>
        </div>
        <strong>{done.length} / 10 checked</strong>
      </div>
      <div className={s.hero}>
        <div>
          <h1>One visit, two screens</h1>
          <p>
            Keep this checklist open. Use fictional details. This preview saves
            visits but sends no real messages, payments or work orders.
          </p>
        </div>
      </div>
      <div className={s.row}>
        <a
          className={s.primary}
          target="_blank"
          rel="noopener"
          href="/?visit=project"
        >
          Open My Project ↗
        </a>
        <a className={s.btn} target="_blank" rel="noopener" href="/workshop">
          Open shop workspace ↗
        </a>
        <a className={s.btn} target="_blank" rel="noopener" href="/">
          Explore with Jess ↗
        </a>
        <button className={s.link} onClick={() => mark([])}>
          Reset checks
        </button>
      </div>
      <p>
        Customer access is specific to each visit. Use the private link
        generated at step 2 or 4. Both tabs refresh automatically while visible,
        or use Refresh.
      </p>
      <div className={s.grid}>
        {steps.map(([k, title, desc]) => (
          <section className={s.item} key={k} data-selected={done.includes(k)}>
            <small>{k}</small>
            <label className={s.check}>
              <input
                type="checkbox"
                checked={done.includes(k)}
                onChange={(e) =>
                  mark(
                    e.target.checked
                      ? [...done, k]
                      : done.filter((i) => i !== k),
                  )
                }
              />
              <strong>{title}</strong>
            </label>
            <p>{desc}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

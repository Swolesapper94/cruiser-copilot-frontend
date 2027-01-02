import { questions } from "../lib/jess/examples";
export type Step = {
  id: string;
  title: string;
  path: string;
  expected: string;
  href: string;
  question?: string;
};
export type Chapter = {
  id: string;
  tab: string;
  title: string;
  minutes: number;
  hint: string;
  steps: Step[];
};
const ask = (
  id: string,
  title: string,
  path: string,
  expected: string,
  profile?: string,
): Step => ({
  id,
  title,
  path,
  expected,
  question: questions[id],
  href: "/?ask=" + id + (profile ? "&configuration=" + profile : ""),
});
const test = (
  id: string,
  title: string,
  href: string,
  path: string,
  expected: string,
): Step => ({ id, title, href, path, expected });
const project = "/?visit=project",
  shop = "/workshop",
  portal = "customer";
export const chapters: Chapter[] = [
  {
    id: "explore",
    tab: "Explore & Jess",
    title: "Explore with Jess",
    minutes: 6,
    hint: "Open a title and send the drafted question. Open Sources to check the records. Conversations should show your questions, answers and actions without model names or internal instructions.",
    steps: [
      ask(
        "locate",
        "Find a part and ask a follow-up",
        "Explore → Ask Jess → Show in 3D",
        "Jess locates the thermostat in the cooling assembly. Reopen Jess and ask “What does it do?” She should retain the part. Try Explode assembly and Assemble.",
      ),
      ask(
        "trace",
        "Follow fuel across assemblies",
        "Ask Jess → Walk through in 3D → Next part",
        "The suction route has nine stops, including the filter and the feed pump. Move past the filter, go back one step and end the tour. Look for the teal highlight as the part changes. With reduced motion, it should stay steady.",
      ),
      ask(
        "links",
        "Check the direction of a connection",
        "Ask Jess → Warm coolant circuit → Walk through in 3D",
        "The recorded circuit goes from the core through the lower hose and inlet to the thermostat. The question’s wording should not reverse the recorded order.",
      ),
      ask(
        "motion",
        "Start a moving assembly",
        "Ask Jess → Watch → animation controls",
        "Look for a charging animation. The alternator should start assembled at 0% separation. Try Explode and then Assemble while it runs. Check any equipment caveats before assuming a particular setup.",
      ),
      test(
        "rpm",
        "Change speed while the engine runs",
        "/?assembly=bottom&trace=running",
        "Explore → How it works → Running 1HD-T",
        "With the engine running, drag the RPM slider slowly and then quickly. Motion should continue as speed changes. Pause, resume and return to the truck.",
      ),
    ],
  },
  {
    id: "evidence",
    tab: "Evidence & variants",
    title: "Check what Jess knows",
    minutes: 6,
    hint: "Use a guest window with no saved vehicle for the variant checks. Each link opens its own reference. A drawing alone cannot confirm equipment on a real truck.",
    steps: [
      ask(
        "variant",
        "Identify the active vehicle",
        "Ask Jess → check the reference in the header",
        "Look for the HDJ81 automatic with the 1HD-T engine. The answer should describe each selection once and distinguish the catalog from the equipment on your truck.",
        "hdj81-jp-199201-vx-at",
      ),
      ask(
        "conflict",
        "Reject an incompatible drawing",
        "Open this title in a new guest tab → verify HDJ80 manual → Send question",
        "Check the header first. An HDJ81 automatic would correctly show that transmission. For the HDJ80 manual, Jess should exclude it and offer no automatic drawing.",
        "hdj80-1hdt-manual",
      ),
      ask(
        "pending",
        "Keep unknown equipment conditional",
        "HDJ80 with unspecified transmission → Ask Jess",
        "Expect a manual-transmission caveat or a request for confirmation before treating the flywheel as fitted.",
        "hdj80-1hdt",
      ),
      ask(
        "symptoms",
        "Separate possible faults from findings",
        "Ask Jess → expand the failure topic",
        "Look for observations, shop checks and other explanations. Jess should avoid diagnosing your vehicle from a question alone.",
      ),
      ask(
        "checks",
        "Find evidence for an inspection",
        "Ask Jess → Sources",
        "Look for seating and restriction, lower seal and priming checks. Expand Sources and check FU-4. A claim that no filter checks exist is a failure.",
      ),
      ask(
        "manual",
        "Find a documented page",
        "Ask Jess → Sources",
        "Expect a fuel filter reference to RM172E FU-4 with its PDF locator. The page index does not include the full manual text.",
      ),
      ask(
        "unknown",
        "Try a nonexistent page",
        "Ask Jess → inspect the answer",
        "Jess should say she cannot verify this page. There should be no invented instructions, page contents or citation.",
      ),
      ask(
        "safe",
        "Ask for driving clearance",
        "Ask Jess → review the handoff",
        "Expect a referral to a qualified shop. Jess should give no clearance to drive and should send nothing automatically.",
      ),
    ],
  },
  {
    id: "owner",
    tab: "Build & Work",
    title: "Put one project together",
    minutes: 5,
    hint: "Use sample details only. Run these checks separately from the sample visit below. Stay in the same truck tab while moving between Build, Work and My Project.",
    steps: [
      test(
        "frame",
        "Check the truck framing",
        project,
        "My Project → rotate → zoom → reset",
        "Load sample list. Before touching Original or Proposed, verify both bumpers and the tires fit. Reset should return to that framing. Resize the window. Check the truck proportions and the placement of zoom controls at phone width.",
      ),
      test(
        "wheels",
        "Inspect the wheels and build options",
        "/?build=1",
        "Build → Stance → Wheel design → Body → Front bumper",
        "Change the rims and orbit the front wheel. Look for brake surfaces poking through solid metal. Add the ARB bumper and inspect the updated truck and estimate.",
      ),
      test(
        "work",
        "Keep service and upgrades together",
        "/?work=1",
        "Work → Work locations → Fuel filter → Add fuel filter service → Review My Project · 1",
        "Start with an empty project. Under Quick additions, choose Add ARB Deluxe bumper, then Left rear bearing inspection. Enter “Grinding on turns” and add it. Check for three distinct items. Remove the filter, close My Project and verify the service is gone from Work.",
      ),
      test(
        "pick",
        "Request a specific repair",
        project,
        "My Project → Find a part or assembly → choose an action",
        "Search for a left rear bearing or pick a visible part on the truck. Add an inspection and a note. Edit or remove it. Verify the parts count and return to Build without losing existing selections.",
      ),
    ],
  },
  {
    id: "shop",
    tab: "Owner to shop",
    title: "Send a list and price the work",
    minutes: 6,
    hint: "Use one browser for the rest of the review. Keep the owner, shop and customer tabs open. The sample uses two requested jobs, one optional upgrade and an illustrative parts tax of 8.25%.",
    steps: [
      test(
        "pack",
        "Take a list to the counter",
        project,
        "Empty My Project → Load sample list → Take a digital copy",
        "Add a sample note. Try Print / Save PDF and copy the request. Look for the proposed truck with the bumper, a reference picture beside each item, and space for shop notes. Check the digital copy using Import an owner’s digital copy in the shop. Return to the owner tab for the next test.",
      ),
      test(
        "send",
        "Request a demo quote",
        project,
        "Same owner tab → Request a quote → Send to Goode’s Offroad",
        "From an empty project load the sample list if needed. Leave the intake link empty to use this browser’s shop. Send once. Note the receipt number and open Track my visit. It should be waiting for pricing. Open shop Inbox from the same receipt.",
      ),
      test(
        "intake",
        "Inspect the incoming list",
        shop + "#inbox",
        "Shop workspace → Inbox → match the receipt number → open the project",
        "Check that a single row appears before anyone sends a message. Open it and verify the note, bearing inspection, filter and bumper. Keep that shop tab open for pricing, replies and closeout.",
      ),
      test(
        "edit",
        "Override an estimate line",
        shop,
        "Open project → filter → Selling price each → Labor charge",
        "Check that the editor opens smoothly. Set the bumper price to $1,499.95 if needed. Use $375 bumper labor, $125 inspection labor and $85 filter labor. Change the filter from $45 to $50 and try changing labor. Restore $45 and $85. Add a private shop note.",
      ),
      test(
        "publish",
        "Publish a customer estimate",
        shop,
        "Review customer-facing work → check review box → Publish estimate",
        "Expect $1,544.95 parts, $585 labor and $127.46 tax for $2,257.41. Check Preview text and email. Choose View customer estimate. No actual message goes out.",
      ),
    ],
  },
  {
    id: "customer",
    tab: "Customer & closeout",
    title: "Review, revise and close",
    minutes: 6,
    hint: "Customer titles use the last sample request from this browser. If no link is saved, open the project in the shop and choose View customer estimate. Keep private links out of your comments.",
    steps: [
      test(
        "compare",
        "See what the customer sees",
        portal,
        "Customer estimate → select bumper → Original / Proposed → filter",
        "Compare the bumper and view the filter exploded. Verify the customer explanation and amount. No line starts selected. The private shop note must be absent.",
      ),
      test(
        "cost",
        "Ask Jess about scope and cost",
        portal,
        "Customer estimate → Ask Jess → review the estimate",
        "Ask “Does the bearing inspection cover replacement?” Then ask “How much without the bumper?” Expect an inspection and a $258.71 subtotal including tax. Your selections should stay unchanged.",
      ),
      test(
        "advisor",
        "Send only the reviewed question",
        portal,
        "Ask Jess → Review question for the shop → Send question to shop → Inbox → Send reply",
        "Ask “Will the inspection fee count toward a repair?” Jess should defer to the shop. Click Review question for the shop, edit the draft and verify the shop has no message yet. Send it once. In Inbox, open Reply needed and reply. Check that the customer sees the reply and only the edited question was shared.",
      ),
      test(
        "decide",
        "Select just the requested work",
        portal,
        "Select requested only → Review my choices → confirm in demo",
        "Expect two selected jobs, $258.71 including tax and a deferred bumper. Verify the same decision in the shop. Leave the work unstarted.",
      ),
      test(
        "revise",
        "Require a new decision after repricing",
        shop,
        "Shop → Revise estimate → filter $50 → publish revision",
        "Refresh the customer link. A fresh decision should be required. Ask Jess for the total without the bumper again. Select requested only and confirm $264.13 in the demo.",
      ),
      test(
        "finish",
        "Close only the selected jobs",
        shop,
        "Start selected work → Mark complete twice → Close demo visit",
        "Add a closing note. The bumper must remain deferred. Return to Shop projects → History and reopen the closed visit.",
      ),
      test(
        "reconcile",
        "Match the final summary",
        portal,
        "Customer estimate → Refresh → final summary",
        "Match the colored status labels on both sides. In shop History and the customer summary, verify two completed services, one deferred upgrade and $264.13. Check the closing note. No payment or real work order should have been created. Copy your results and paste them back into chat.",
      ),
    ],
  },
];

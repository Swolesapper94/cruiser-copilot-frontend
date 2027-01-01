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
    hint: "Open a title and send the drafted question. Look under Sources and lookups for the records behind the answer. Note whether you see GPT or reference search.",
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
        "The suction route has nine stops, including the filter and the feed pump. Move past the filter, go back one step and end the tour. The selected part should follow you.",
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
        "Look for a charging animation. Confirm the alternator opens and plays. Check any equipment caveats before assuming a particular setup.",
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
        "Ask Jess → View Jess’s instructions",
        "Verify the automatic HDJ81 catalog reference and selected equipment. The instructions describe how to use records. The vehicle details belong in the answer, outside the fixed instructions.",
        "hdj81-jp-199201-vx-at",
      ),
      ask(
        "conflict",
        "Reject an incompatible drawing",
        "Manual HDJ80 → Ask Jess",
        "Jess should flag the automatic transmission as excluded, with no button leading to an incompatible assembly.",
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
        "Ask Jess → Sources and lookups",
        "Verify filter inspection topics, cautions and printed or PDF page references. Check the distinction between service checks and assembly references.",
      ),
      ask(
        "manual",
        "Find a documented page",
        "Ask Jess → Sources and lookups",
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
        "At rest and after reset, both bumpers and all visible tires fit in the viewer. Resize the window. Check the truck proportions and the placement of zoom controls at phone width.",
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
        "Work → Fuel filter → add service → My Project",
        "Check the job labels at narrow widths. In My Project open Quick additions from Work and Build. Add the bumper if absent and a left rear bearing inspection. Enter “Grinding on turns”. Verify three distinct requests. Remove the filter and check that Work updates.",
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
        "Add a sample note. Try Print / Save PDF and copy the request. Check the digital copy using Import an owner’s digital copy in the shop. Return to the owner tab for the next test.",
      ),
      test(
        "send",
        "Request a demo quote",
        project,
        "Same owner tab → Request a quote → Send to Goode’s Offroad",
        "From an empty project load the sample list if needed. Verify the destination and submit once. Open Track my visit and Open as shop. The customer should see a waiting state until publication.",
      ),
      test(
        "intake",
        "Inspect the incoming list",
        shop,
        "Shop projects → Projects → open the owner’s request",
        "Confirm the note, rear bearing inspection, filter replacement and bumper upgrade arrived once. You can also start a separate walk-in with Sample visit → Create estimate draft.",
      ),
      test(
        "edit",
        "Override an estimate line",
        shop,
        "Open project → filter → Selling price each → Labor charge",
        "Set the bumper price to $1,499.95 if needed. Use $375 bumper labor, $125 inspection labor and $85 filter labor. Change the filter from $45 to $50 and try changing labor. Restore $45 and $85. Add a private shop note.",
      ),
      test(
        "publish",
        "Publish a customer estimate",
        shop,
        "Review customer-facing work → check review box → Publish estimate",
        "Expect $1,544.95 parts, $585 labor and $127.46 tax for $2,257.41. Check Preview text and email. Open the private customer portal. No actual message goes out.",
      ),
    ],
  },
  {
    id: "customer",
    tab: "Customer & closeout",
    title: "Review, revise and close",
    minutes: 6,
    hint: "Customer titles use the last sample request from this browser. If no link is saved, open the project in the shop and choose Open customer portal. Keep private links out of your comments.",
    steps: [
      test(
        "compare",
        "See what the customer sees",
        portal,
        "Customer portal → select bumper → Original / Proposed → filter",
        "Compare the bumper and view the filter exploded. Verify the customer explanation and amount. No line starts selected. The private shop note must be absent.",
      ),
      test(
        "cost",
        "Ask Jess about scope and cost",
        portal,
        "Customer portal → Ask Jess → review the estimate",
        "Ask “Does the bearing inspection cover replacement?” Then ask “How much without the bumper?” Expect an inspection and a $258.71 subtotal including tax. Your selections should stay unchanged.",
      ),
      test(
        "advisor",
        "Send only the reviewed question",
        portal,
        "Ask Jess → Review question for the shop → send → shop Inbox",
        "Ask “Will the inspection fee count toward a repair?” Review the handoff. Send a demo reply from the shop and refresh the customer tab. Verify the shop received only the forwarded question.",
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
        "Customer portal → Refresh → final summary",
        "Confirm two completed services, one deferred upgrade, $264.13 and the closing note. No payment or real work order should have been created. Copy your results and paste them back into chat.",
      ),
    ],
  },
];

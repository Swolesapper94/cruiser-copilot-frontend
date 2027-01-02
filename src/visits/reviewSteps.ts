import { questions } from "../lib/jess/examples";
export type Role = "Owner" | "Shop" | "Customer";
type Route = [Role, string, ...string[]];
export type Step = {
  route?: Route[];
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
const project = "/?visit=project";
function visit(
  id: string,
  title: string,
  route: Route[],
  expected: string,
): Step {
  const role = route[0][0];
  const href =
    role === "Owner" ? project : role === "Shop" ? "/workshop" : "customer";
  return { id, title, route, href, expected, path: "" };
}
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
        "Jess locates the thermostat in the cooling assembly. Click the empty background or Clear highlight to stop the teal highlight. Reopen Jess and ask “What does it do?” She should retain the part. Try Explode assembly and Assemble.",
      ),
      ask(
        "trace",
        "Follow fuel across assemblies",
        "Ask Jess → Walk through in 3D → Next part",
        "The suction route has nine stops, including the filter and the feed pump. Move past the filter, go back one step, then try Clear highlight → Next part → End tour. Look for the teal highlight as the part changes. With reduced motion, it should stay steady.",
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
    hint: "Start with the three-item sample so the prices below match. Keep the checklist open. Click a test title or a colored role to open that tab again.",
    steps: [
      visit(
        "pack",
        "Take a list to the counter",
        [
          [
            "Owner",
            "My Project → Load sample list at the top. Look for Alex Rivera and 3 items.",
            "Take to the counter → Print / Save PDF. Cancel the print dialog to inspect the sheet. Close the sheet tab and keep My Project open.",
          ],
        ],
        "The sheet shows the proposed truck, a picture for each item and room for notes. Take a digital copy downloads a file for the shop. You can skip that file for this walkthrough.",
      ),
      visit(
        "send",
        "Request a demo quote",
        [
          [
            "Owner",
            "In the same My Project tab, click Request a quote at the top.",
            "Leave Shop intake link blank → Send to Goode’s Offroad once. Keep the receipt open.",
          ],
        ],
        "Look for “Request #… received” and “Awaiting estimate”. Use that six-character number in the next step. If you already have a receipt, continue without sending again.",
      ),
      visit(
        "intake",
        "Inspect the incoming list",
        [
          [
            "Shop",
            "Open the Shop link here or choose Open shop Inbox on the receipt.",
            "Inbox → match your request number → click Alex Rivera in that row.",
          ],
        ],
        "One request should show the left rear bearing inspection, fuel filter replacement and optional bumper. If it’s missing, check the preview address and browser profile, then click Refresh.",
      ),
      visit(
        "edit",
        "Override an estimate line",
        [
          [
            "Shop",
            "In that request, click Replace · Fuel filter → Selling price each. Change $45 to $50, check the total, then restore $45. Leave Labor charge at $85.",
            "Private notes and inspection photo → Internal technician notes → type “Counter test” → Done editing.",
            "Open the bumper row → enter $1,499.95 if blank → check $375 labor → Done editing.",
          ],
        ],
        "Check $125 labor for the inspection. Keep this tab open through #22 so the edits stay in your draft.",
      ),
      visit(
        "publish",
        "Publish a customer estimate",
        [
          [
            "Shop",
            "Below the estimate total, open Review customer-facing work → check “I reviewed fitment…” → Publish estimate.",
            "Open Preview text and email. For #23 use the Customer link in this guide or View customer estimate in the shop.",
          ],
        ],
        "Look for $1,544.95 parts, $585 labor and $127.46 tax, totaling $2,257.41. No real text or email goes out.",
      ),
    ],
  },
  {
    id: "customer",
    tab: "Customer & closeout",
    title: "Review, revise and close",
    minutes: 7,
    hint: "Follow the colored roles in order, using the same request. If the customer is still waiting for pricing, finish #22 and click Refresh. Keep private links out of your notes.",
    steps: [
      visit(
        "compare",
        "See what the customer sees",
        [
          [
            "Customer",
            "Proposed work → bumper → Compare in 3D → switch between Original and Proposed.",
            "Under the fuel filter, click See in 3D. Leave Select untouched.",
          ],
        ],
        "The truck should change with the bumper choice. Verify the filter view and cost breakdown. No jobs should be selected and “Counter test” should be private.",
      ),
      visit(
        "cost",
        "Ask Jess about scope and cost",
        [
          [
            "Customer",
            "Ask Jess → type “Does the bearing inspection cover replacement?” → Send question.",
            "In the same chat ask “How much without the bumper?” → Send question.",
          ],
        ],
        "Expect inspection only, with a total of $258.71 including tax without the bumper. No selection should change.",
      ),
      visit(
        "advisor",
        "Send only the reviewed question",
        [
          [
            "Customer",
            "Ask Jess → “Will the inspection fee count toward a repair?” → Send question. Jess should refer you to the shop.",
            "Review question for the shop → change the draft to “Can you credit the bearing inspection fee?” → Send question to shop.",
          ],
          [
            "Shop",
            "Reply to customer → enter “We’ll confirm at check-in.” → Send reply.",
          ],
          ["Customer", "Read shop reply → check the conversation."],
        ],
        "The thread should contain only the edited question and the shop reply. The rest of the Jess chat stays private.",
      ),
      visit(
        "decide",
        "Select just the requested work",
        [
          [
            "Customer",
            "Below the last item, click Select requested only → Review my choices.",
            "Check “Confirm 2 selected items…” → Confirm in demo · $258.71.",
          ],
        ],
        "The inspection and filter are selected and the bumper is deferred. Leave the work unstarted so the shop can revise the estimate.",
      ),
      visit(
        "revise",
        "Require a new decision after repricing",
        [
          [
            "Shop",
            "Revise estimate → Replace · Fuel filter → Selling price each → change $45 to $50 → Done editing.",
            "Check “I reviewed fitment…” again → Publish revision 2.",
          ],
          [
            "Customer",
            "Refresh → check that the earlier decision cleared. Select requested only → Review my choices → check the confirmation box → Confirm in demo · $264.13.",
          ],
        ],
        "Revision 2 requires a fresh decision. The new total for the same two jobs is $264.13.",
      ),
      visit(
        "finish",
        "Close only the selected jobs",
        [
          [
            "Shop",
            "After the new decision appears, click Start selected work · Demo.",
            "Mark complete on the bearing inspection and filter. Enter “Ready for pickup” in Visit summary for customer → Close demo visit.",
          ],
        ],
        "Only the two selected jobs can be completed. The bumper stays deferred.",
      ),
      visit(
        "reconcile",
        "Match the final summary",
        [
          [
            "Shop",
            "Click History at the top of the closed visit → find the same request number → open Alex Rivera.",
          ],
          [
            "Customer",
            "Refresh → Your visit summary. Compare it with the shop’s closed visit.",
          ],
        ],
        "Both sides should show two completed jobs, one deferred bumper, $264.13 and “Ready for pickup”. Return to this checklist → Copy results → paste into chat.",
      ),
    ],
  },
];

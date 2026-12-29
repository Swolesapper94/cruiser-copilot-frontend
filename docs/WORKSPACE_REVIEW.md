# Cruiser Copilot workspace review

**December 2026** · Product and interface review of the 80 Series workspace. These findings come from following routes in the application, reviewing the source and exercising representative tasks in Chromium. They are design judgments. We have no usage data showing how often owners use any particular tool.

## Decision

Give the truck three modes. Explore answers “What is this?”, Build answers “What would I change?” and Work answers “What needs attention?” A diagnosis is one way of starting work. A person who knows the part can skip the symptom interview.

The previous Diagnose link opened vehicle identification. The inspector offered a second route to case creation. Removing the link costs a step for a frequent diagnostician. Keep a [direct troubleshooting link](https://cruiser-copilot.vercel.app/#diagnosis), preserve saved case URLs and put the symptom control first in Work. Identification stays available for other vehicles.

## What changed

| Surface | Owner's path | Decision |
| --- | --- | --- |
| Explore | Find a part → isolate → separate components | Keep the view, part relationships, source references and inspection action. Remove the second vehicle heading and duplicate training shortcuts. Label the visual body and the mechanical parts reference separately. Neither establishes what is installed on a customer's truck. |
| Build | Parts → Compare → Cost → Review request | Keep the stock comparison, supplier links, draft and shop delivery controls. Use the same header and visual treatment as the map. Provide a [direct entry](https://cruiser-copilot.vercel.app/?build=1) from the other pages. |
| Work | [Service plan](https://cruiser-copilot.vercel.app/?work=1) or Troubleshoot a symptom | Make the interview optional. A mode change keeps an unsent symptom on the same vehicle. Move fictional prices and training scenarios under Practice examples. Keep plan holds and the draft warning visible. |
| Identify and case | Identify another vehicle → interview → checks, results, evidence and history | Keep vehicle identification and case routes. The quick form is for the 80 Series 1HD-T. Guided intake covers hard starts, no-starts and smoke. The other choices create a record for handoff. The normal-cranking shortcut requires that specific observation. |
| Garage | My vehicles, saved cases, or the owner's Shop inbox | Keep the distinction between guest history and signed-in records. Resume cases in place. The symptom action uses the current vehicle if present or opens identification. |
| Repair | Procedure → safety checks → steps → outcome | Keep safety messages, equipment requirements, locked specifications and evidence beside the applicable steps. |
| How it works | Running engine, virtual meter, fuel flow, practice faults and system animations | Keep simulated work out of real case history. One menu provides the repeatable demonstrations. |
| Evidence review | Footer → Evidence review | Keep the reviewer tool separate from the three truck modes. Its access control is unchanged. |
| Limited graphics | Assembly list or existing catalog renders | Show a labeled stock or assembly image if WebGL 2 is unavailable. A still cannot demonstrate separation, a moving part or installed equipment. |

## What to simplify next

1. **Give the customer a single request to review.** Build → Cost and Work → Review service work use separate estimates. Let a user explicitly bring selected service items into the shop request with their vehicle, source, uncertainty and labor overlap intact. Show the added lines before accepting. Block fictional examples and private shop costs. Keep inspection, proposed replacement and authorized work distinct. Test that adding a part in both places cannot silently double the total.
2. **Make vehicle identity obvious.** Show the active Garage vehicle once. Keep a separate, clearly labeled comparison body and make it explicit when copying a profile into My truck. Switching the comparison body must leave the active record and estimate untouched. An actual vehicle change must recheck compatibility.
3. **Shorten the service and sourcing panels.** Show location, action, status and next step first. Put supplier provenance, historical pricing and secondary identifiers one level deeper. Keep unresolved fitment, safety, tax, freight and labor gaps visible wherever a user can make a decision.
4. **Separate owner and shop tasks inside Garage.** Lead owners back to their truck or last case. Give shops a dedicated inbox view. Keep receipts, invitation codes and owner records out of public build URLs.

Before another round of cuts, ask an owner and a shop advisor to locate a rear wheel bearing, compare a bumper, record an unusual noise, resume a no-start case and prepare a request without sending it. Track the first wrong turn and ask which vehicle, parts and prices they expect the shop to see. A fast task with the wrong answer still needs redesign.

## Art direction

The [1992 Land Cruiser brochure](https://importarchive.com/brochure/toyotalandcruiser1992_01) informed the warm paper, dark trim, uppercase model name and restrained technical captions. The three small stripes are a separate nod to [Toyota's yellow, orange and red racing graphics](https://pressroom.toyota.com/?generate_pdf=75114). All colors below are interface choices. No factory paint codes or exact period typeface are claimed.

| Use | Value |
| --- | --- |
| Header / dark pages | Charcoal `#252321` |
| Work surfaces | Ivory `#FFFDF8`, linen `#F5F0E6`, sand `#EAE1D3` |
| Primary text and captions | Ink `#2C2924`, brown `#6D6255` |
| Selected controls | Brick `#A4331F`, amber `#FFBD60` with dark text |
| Type | [Archivo](https://github.com/google/fonts/tree/main/ofl/archivo), variable width and weight. A heavier, wider setting for the model name, regular mixed case for controls, tabular numerals for costs. |

The Latin subset is served locally with its [SIL Open Font License](../public/type/OFL.txt). The visual references are external links. The application uses its own stripe mark, existing models and existing product renders. Electrical diagrams, evidence states and warnings keep distinct meanings independent of the decorative palette.

See [shop workflow](shop-workspace.md), [truck controls](TRUCK_WORKSPACE.md) and [earlier mobile research](UX_REVIEW.md) for implementation context.

# Earlier site review

For current navigation, see the [workspace review](WORKSPACE_REVIEW.md). The screenshots and measurements below describe an earlier version.

The biggest obstacle was choosing where to start. A person trying to solve a starting problem had to sort through the same links as someone studying engine motion. Once inside a case, the next question shared a long page with possible causes, missing vehicle fields, evidence entry and citations.

The redesign gives those tasks separate destinations. It keeps the truck central and makes it possible to work on one question at a time without losing access to the evidence behind it.

| Earlier phone layout | Current phone layout |
| --- | --- |
| ![The old navigation and several shortcuts above the truck](ux/explore-before.jpg) | ![A compact task bar, truck, part search and Systems button](ux/explore-after.jpg) |

## Where to start

| Intent | Path | What changed |
| --- | --- | --- |
| Find a physical part | Explore → Systems or Find a part → assembly → part | The phone shows the model first. Browse systems without scrolling through a whole truck inventory. Desktop keeps the system list and part information beside the model. |
| Understand a connection | Select a part → View component map → Links, Faults or Tests | The existing exploded models remain available. Electrical bench checks can open the relevant test, part or supported circuit. |
| See the engine work | Practice → Running 1HD-T or Fuel flow | Animation shortcuts share one menu. The home inspector highlights just the running engine and the meter. |
| Trace an electrical issue | Practice → Virtual multimeter, or an electrical assembly → Wiring diagrams → Test on bench | Select a station, compare conditions and log readings. Blind fault hides the explanation until the exercise ends. The log is temporary. |
| Work a real complaint | Diagnose → identify the vehicle, or Explore → Start a diagnosis | On phones the first identification question comes before the vehicle illustration. The specific no-start shortcut requires normal cranking. If speed is unknown use the general interview. |
| Continue a case | Garage → Saved cases → Resume | Checks keeps the work in progress. Results contains the suggested test, possible causes, source conflicts and citations. Evidence accepts observations and missing fitment details. History shows work on that vehicle. |
| Carry out a guided repair | Open an available procedure → checklist → record outcome | Physical warnings precede the checklist. Expand Locate the work area for orientation. The procedure still respects specification locks. |
| Access private material | Sign in → Garage | The account stays accessible in the header. A signed-in owner with a provisioned vehicle can reach its reference library and manuals. Comparing a reference body does not update the vehicle record. |
| Review incoming evidence | Footer → Evidence review | The reviewer tool has its own entry point away from everyday diagnosis. Reviewer access still requires a key. |

## What changed on a phone

Measured in CSS pixels in Chromium with a 390 × 844 viewport, reduced motion and a guest profile. The comparison uses the same cold-start complaint, unresolved fitment fields and four interview answers. These are page heights, not completion times. The current Checks view occupies less space because the other views open separately.

| View | Before | After |
| --- | ---: | ---: |
| Explorer home | 5,131 | 1,819 |
| Start of the 3D canvas from the top of home | 373 | 169 |
| First interview question and surrounding page | 10,423 | 2,576 |
| Case after answering four questions | 11,234 | 2,984 |
| Repair page | 6,888 | 6,081 |

| Earlier interview | Current Checks view |
| --- | --- |
| ![The first screen shows the truck above the interview](ux/interview-before.jpg) | ![The first question follows visible safety messages and compact source warnings](ux/interview-after.jpg) |

The first question is now visible on the initial screen. The separate Results view measures 4,399 pixels and Evidence measures 2,387 pixels. This example uses the local demo case library, which has placeholder citations. The warning applies to that case library. The electrical training stations use separate RM172E checks. Electrical results remain qualitative. Testing a signal in training cannot validate any physical measurement or authorize a repair.

## What still deserves attention

1. **Long procedures.** The repair checklist still requires substantial scrolling. A useful next experiment is a Resume current step control with a short list of completed steps. Keep warnings, locked values and the full checklist accessible.
2. **Evidence density.** Results holds the largest amount of reading. Test a compact source list that opens at the cited passage and keeps disagreements visible before any value is used.
3. **Equipment uncertainty.** People may mistake a reference configuration for their truck. In a usability session ask them to identify the installed starting system and explain which information is still unverified. A bench result models a selected circuit. It cannot identify the wiring installed on a vehicle.
4. **Real workshop use.** Test the target sizes and performance on a phone in daylight. Ask a first-time user to find a relay, distinguish an open coil from contacts that fail to close, return to the relevant circuit, then resume a real case. Check where they hesitate and whether they can explain which observations were saved.

## Review boundaries

The review used scripted guest journeys, screenshot inspection at 390 × 844 and 1,380 × 930, and a local synthetic case for diagnosis and repair. It covered the public entry points for sign-in and evidence review. Private files and real repair records were excluded. Production checks used read-only guest actions. Actual owner workflows, low-end hardware, Safari and a moderated mechanic study remain to be tested.

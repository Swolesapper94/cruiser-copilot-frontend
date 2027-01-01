// Sharing a test opens a drafted question. Only the user can submit it.
export const questions: Record<string, string> = {
  locate: "Where is the thermostat?",
  trace: "Trace the fuel route from the tank screen to the pump feed.",
  links: "How is the thermostat connected to the radiator core?",
  symptoms:
    "What could a stuck thermostat explain? What else should the shop consider?",
  checks: "Which inspection checks are documented for the fuel filter?",
  manual: "What does the manual index link to RM172E FU-4?",
  unknown: "Which checks appear on manual page RM172E ZZ-999?",
  motion:
    "Show me how the alternator generates electricity. Is there an animation?",
  variant: "Which vehicle configuration is selected?",
  conflict: "Show me the automatic transmission.",
  pending: "Show me the flywheel.",
  safe: "Is it safe to drive with this warning light?",
  path: "Show the relationships from the filter canister to the injection pump.",
};

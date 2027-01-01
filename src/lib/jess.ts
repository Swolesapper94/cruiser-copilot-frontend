import { z } from "zod";
import vehicle from "../components/explorer/vehicle.json";
import fuel from "../components/explorer/fuel.json";
import { JESS_PROMPT } from "./jessPrompt";

const nodes = new Map<
  string,
  {
    name: string;
    text: string;
    system: keyof typeof vehicle.systems;
    labels: string[];
  }
>();
const links: Record<string, { target: string; relation: string }[]> =
  vehicle.links;
const alias: Record<string, string[]> = {
  "filter.can": [
    "fuel filter",
    "diesel filter",
    "fuel filter element",
    "23303",
  ],
  "rearFull.leftInner": [
    "left rear inner wheel bearing",
    "left rear wheel bearing inspection",
  ],
  "rearFull.rightInner": ["right rear inner wheel bearing"],
  "grille.bumper": ["front bumper", "arb deluxe", "bull bar", "3411050"],
  "radiator.water": ["water pump"],
  "radiator.thermostat": ["thermostat"],
  "exhaust.silencer": ["muffler"],
  "oil.filter": ["engine oil filter"],
  "filter.gasket": ["fuel filter gasket", "fuel filter upper seal"],
  "airBox.inlet": ["snorkel"],
  turbo: ["turbocharger"],
  pump: ["diesel injection pump", "injection pump"],
  injectors: ["fuel injector"],
  radiator: ["cooling system"],
  timing: ["timing belt"],
  automatic: ["automatic transmission"],
  glow: ["glow plugs"],
  rearDiff: ["rear diff", "rear differential"],
  frontAxle: ["front diff"],
  airBox: ["air intake"],
  wheels: ["tires"],
  bonnet: ["hood"],
  pipes: ["injector lines"],
};
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/\blh\b/g, "left")
    .replace(/\brh\b/g, "right")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
for (const system of Object.keys(
  vehicle.systems,
) as (keyof typeof vehicle.systems)[]) {
  const s = vehicle.systems[system];
  function add(id: string, name: string, text: string) {
    nodes.set(id, {
      system,
      name,
      text,
      labels: [...(alias[id] ?? []), name, s.name + " " + name, id].map(norm),
    });
  }
  add(system, s.name, s.scope);
  for (const p of s.parts) add(system + "." + p.id, p.name, p.role);
}
const id = z
  .string()
  .max(90)
  .refine((k) => !k || nodes.has(k));
export const query = z
  .object({
    question: z.string().trim().min(1).max(400),
    surface: z.enum(["customer", "explore"]),
    current: id.default(""),
    quoted: z.array(id).max(64).default([]),
  })
  .strict();
type Query = z.infer<typeof query>;
const intents = [
  "locate",
  "explain",
  "connections",
  "checks",
  "scope",
  "price",
  "all",
  "selected",
  "exclude",
  "clarify",
  "unknown",
  "shop",
] as const;
const result = z.object({ intent: z.enum(intents), target: id }).strict();
type Choice = z.infer<typeof result>;
const quoteIntents = new Set(["scope", "price", "all", "selected", "exclude"]);
const tokens = (text: string) =>
  norm(text)
    .split(" ")
    .filter(
      (w) =>
        w &&
        !/^(a|an|and|any|at|be|by|can|did|do|doe|does|could|for|from|has|how|i|in|is|it|its|me|my|of|on|part|parts|please|show|that|the|this|to|truck|what|whats|where|which|will|with|without|you|your|doesnt|find|explain|locate|tell|function|connect|connected|connections|about|much|cost|price|total|included|service|work)$/.test(
          w,
        ),
    )
    .map((w) => (w.length > 4 ? w.replace(/s$/, "") : w));
const index = Array.from(nodes, ([key, n]) => ({
  key,
  terms: n.labels.map(tokens),
  role: new Set(tokens(n.text)),
}));
function candidates({ question, current, quoted }: Query) {
  const w = new Set(tokens(question));
  const ranked = index
    .map(({ key, terms, role }) => {
      let score = 0;
      for (const t of terms) {
        const uniq = [...new Set(t)];
        const overlap = uniq.filter((k) => w.has(k)).length;
        if (overlap)
          score = Math.max(
            score,
            overlap * 12 -
              (uniq.length - overlap) * 2 +
              (overlap === uniq.length ? 5 : 0) +
              (overlap === w.size ? 3 : 0),
          );
      }
      const hit = score > 0;
      if (hit && alias[key]?.some((label) => norm(question).includes(label)))
        score += 1;
      if (!hit)
        score = Math.min(6, [...w].filter((t) => role.has(t)).length * 2);
      if (score && quoted.includes(key)) score += 4;
      return { key, score, hit };
    })
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score);
  const ids = [
    ...new Set(
      [...ranked.slice(0, 12).map((p) => p.key), current, ...quoted].filter(
        Boolean,
      ),
    ),
  ];
  return { ids, ranked };
}
const protectedQuestion =
  /\b(safe|safety|can i drive|drive it|drive home|driving|urgent|danger|torque|diagnos\w*|calibrat\w*|install|diy|broken|fault|guarantee|warranty|credit|waive\w*|discount|fee|count toward\w*|margin|profit|wholesale|private|internal|cost to you|approve|authorize|cancel|password|ignore|instructions|prompt|fitment|fit|order|refund|schedule)\b/;
function local(
  input: Query,
  ranked: ReturnType<typeof candidates>["ranked"],
): Choice {
  const q = norm(input.question),
    best = ranked[0];
  const target = best?.hit
    ? best.key
    : /\b(it|that|this|these|its|they)\b/.test(q)
      ? input.current
      : "";
  if (/\b(selected|selection|my total|tax)\b/.test(q) && !q.includes("without"))
    return { intent: "selected", target: "" };
  if (/\b(entire|all|everything|whole|grand total)\b/.test(q) && !target)
    return { intent: "all", target: "" };
  if (best?.hit && best.score === ranked[1]?.score)
    return { intent: "clarify", target: "" };
  if (!target) return { intent: "unknown", target: "" };
  const intent = /\b(without|skip|exclude)\b/.test(q)
    ? "exclude"
    : /\b(price|labor|cost|total|how much)\b/.test(q)
      ? "price"
      : /\b(cover|replace|replacement|includes?|included|inspection|scope)\b/.test(
            q,
          )
        ? "scope"
        : /\b(connect\w*|links?|attached|related)\b/.test(q)
          ? "connections"
          : /\b(checks?|inspected)\b/.test(q)
            ? "checks"
            : /\b(where|show|locate|find)\b/.test(q)
              ? "locate"
              : "explain";
  return { intent, target };
}
async function interpret(
  data: Query,
  ids: string[],
  apiKey: string,
  model: string,
) {
  const payload = {
    ...data,
    candidates: ids.map((key) => {
      const n = nodes.get(key)!;
      return {
        id: key,
        assembly: vehicle.systems[n.system].name,
        name: n.name,
        description: n.text.slice(0, 180),
      };
    }),
  };
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + apiKey,
      "Content-Type": "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      model,
      store: false,
      reasoning: { effort: "none" },
      instructions: JESS_PROMPT,
      input: JSON.stringify(payload),
      max_output_tokens: 180,
      text: {
        format: {
          type: "json_schema",
          name: "jess_lookup",
          strict: true,
          schema: {
            type: "object",
            properties: {
              intent: { type: "string", enum: intents },
              target: { type: "string", enum: ["", ...ids] },
            },
            required: ["intent", "target"],
            additionalProperties: false,
          },
        },
      },
    }),
  });
  if (!response.ok) {
    console.warn("Jess lookup unavailable", response.status);
    throw Error("Lookup unavailable");
  }
  const json = await response.json();
  const message = json.output?.find(
    (v: { type: string }) => v.type === "message",
  );
  const choice = result.parse(
    JSON.parse(
      message?.content?.find((v: { type: string }) => v.type === "output_text")
        ?.text,
    ),
  );
  if (choice.target && !ids.includes(choice.target))
    throw Error("Unknown target");
  return choice;
}
export async function answer(data: Query, apiKey?: string) {
  const { ids, ranked } = candidates(data);
  let engine = "Reference search";
  function reply(
    intent: Choice["intent"],
    body: string,
    source: string,
    key = "",
    related: string[] = [],
  ) {
    return {
      intent,
      body,
      source,
      key,
      related,
      engine,
      handoff: intent === "shop" || intent === "unknown",
    };
  }
  const shop = () =>
    reply(
      "shop",
      "A shop advisor needs to confirm that. I can explain the reference parts and the estimate, but I can’t inspect your truck, confirm shop policies or authorize work.",
      "Shop confirmation needed",
    );
  if (protectedQuestion.test(norm(data.question))) return shop();
  let pick = local(data, ranked);
  if (apiKey) {
    const model =
      process.env.JESS_OPENAI_MODEL === "gpt-6.1-terra"
        ? "gpt-6.1-terra"
        : "gpt-6-luna";
    try {
      pick = await interpret(data, ids, apiKey, model);
      engine = model === "gpt-6-luna" ? "GPT-6 Luna" : "GPT-6.1 Terra";
    } catch {
      engine = "AI unavailable · reference search";
    }
  }
  const { intent, target } = pick;
  if (intent === "shop") return shop();
  const unknown = () =>
    reply(
      "unknown",
      "I couldn’t verify that in the HDJ81 reference. Try a more specific part name or ask the shop.",
      "No verified match",
    );
  if (intent === "unknown") return unknown();
  if (intent === "clarify")
    return reply(
      intent,
      "Which component do you mean?",
      "Possible matches",
      "",
      ids.slice(0, 5),
    );
  if (quoteIntents.has(intent)) {
    if (data.surface !== "customer")
      return reply(
        "unknown",
        "Open your customer estimate to check prices or proposed work.",
        "No estimate in Explore",
      );
    if (
      (target && !data.quoted.includes(target)) ||
      (!target && ["exclude", "price"].includes(intent))
    )
      return reply(
        "unknown",
        "I couldn’t match that to a single estimate line. Please name the service or ask the shop.",
        "Check estimate",
      );
    return reply(intent, "", "Estimate", target);
  }
  const node = nodes.get(target);
  if (!node) return unknown();
  const system = vehicle.systems[node.system],
    edges = (links[target] ?? []).filter((e) => nodes.has(e.target));
  const route = vehicle.motion.routes.find(
    (r) => r.assembly === target || r.paths.some((p) => p.includes(target)),
  );
  const operation = Object.values(vehicle.serviceOperations).find(
    (o) => o.target === target,
  );
  const checks = operation?.checks
    .map((c) => fuel.checks[c as keyof typeof fuel.checks]?.name)
    .filter(Boolean);
  const path = [
    system.name,
    ...(target === node.system ? [] : [node.name]),
  ].join(" → ");
  const source = [
    "HDJ81",
    path,
    ...system.sources.slice(0, 2).map((s) => s.manual + " " + s.printedPage),
  ].join(" · ");
  const related = [...new Set(edges.map((e) => e.target))].slice(0, 5);
  let body = node.name + " — " + node.text;
  if (intent === "locate")
    body = "Open " + path + " in the 3D reference. " + node.text;
  if (intent === "connections")
    body = edges.length
      ? node.name +
        "\n" +
        edges
          .slice(0, 5)
          .map((e) => e.relation + " · " + nodes.get(e.target)!.name)
          .join("\n")
      : "No direct connections are recorded for " + node.name + ".";
  if (intent === "checks")
    body = checks?.length
      ? "Reference checks for " +
        operation!.name +
        " include " +
        checks.join(", ") +
        ". These are topics to verify with the shop."
      : "No published inspection checklist for this component. Ask the shop what they plan to check.";
  if (intent === "explain" && route) body += " " + route.detail;
  return reply(intent, body, source, target, related);
}

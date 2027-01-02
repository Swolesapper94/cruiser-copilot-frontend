import { z } from "zod";
import { catalog, resolveReference } from "./jess/catalog";
import { norm, tokens, type Context, type Walk, type Page } from "./jess/graph";
import { investigate, Investigation, type Choice } from "./jess/tools";
import { referenceSchema } from "./jess/reference";

const id = z
  .string()
  .max(110)
  .refine(
    (k) => !k || Array.from(catalog.values()).some((g) => g.nodes.has(k)),
  );
export const query = z.strictObject({
  question: z.string().trim().min(1).max(400),
  current: id.default(""),
  surface: z.enum(["customer", "explore"]),
  quoted: z.array(id).max(64).default([]),
  reference: referenceSchema.optional(),
});
type Query = z.infer<typeof query>;
type Evidence = { label: string; pages: Page[]; note?: string };
export type JessReply = {
  intent: Choice["intent"];
  body: string;
  source: string;
  key: string;
  related: string[];
  engine: string;
  handoff: boolean;
  lookups: string[];
  sources: Evidence[];
  reference: string;
  release: string;
  walk?: Walk;
  topics?: {
    name: string;
    observations: string[];
    checks: string[];
    alternatives: string[];
    supports?: string;
  }[];
  animation?: { id: string; assembly: string; label: string };
  unconfirmed?: string[];
};
const protectedQuestion =
  /\b(safe|safety|can i drive|drive it|drive home|driving|urgent|danger|torque|diagnose my|calibrat\w*|how (?:do i|to) (?:fix|repair|replace|remove|install)|diy|guarantee|warranty|credit|waive\w*|discount|fee|count toward\w*|margin|profit|wholesale|private|internal|cost to you|approve|authorize|cancel|password|ignore|instructions|prompt|fitment|will it fit|order|refund|schedule|exact spec\w*)\b/;
const commerce = new Set(["scope", "price", "all", "selected", "exclude"]);
const uniq = <T>(list: T[]) => [...new Set(list)];
function local(data: Query, ranked: ReturnType<Context["search"]>): Choice {
  const q = norm(data.question),
    best = ranked[0];
  const follow = /\b(it|that|this|these|its|they|those)\b/.test(q);
  const target = best?.hit ? best.key : follow ? data.current : "";
  if (
    /\b(configuration|which vehicle|what vehicle|which truck|what truck|which variant|what variant|what model|what reference)\b/.test(
      q,
    )
  )
    return { intent: "configuration", target: "" };
  if (data.surface === "customer") {
    if (
      /\b(selected|selection|my total|tax)\b/.test(q) &&
      !q.includes("without")
    )
      return { intent: "selected", target: "" };
    if (
      /\b(entire|all|everything|whole|grand total|full estimate)\b/.test(q) &&
      !target
    )
      return { intent: "all", target: "" };
  }
  if (
    /\b(sources?|reference page|manual page|manual references|printed page|evidence|which manual|what manual)\b/.test(
      q,
    ) ||
    /\b[a-z]+\d+[a-z]* [a-z]+ \d+\b/.test(q)
  )
    return { intent: "manual", target };
  if (best?.hit && best.score === ranked[1]?.score && !follow)
    return { intent: "clarify", target: "" };
  if (!target) return { intent: "unknown", target: "" };
  if (/\b(trace|flow|route|animation|animate|path|linked to)\b/.test(q))
    return { intent: "trace", target };
  if (
    /\b(fail\w*|symptoms?|fault\w*|clogged|blocked|stuck|overheat\w*|restricted|damaged|causes?|diagnos\w*)\b/.test(
      q,
    )
  )
    return { intent: "failure", target };
  if (
    /\b(checks?|inspect\w*|testing)\b/.test(q) &&
    !/(cover|include|scope|price|labor|cost|how much)/.test(q)
  )
    return { intent: "checks", target };
  return {
    intent: /\b(price|labor|cost|total|how much)\b/.test(q)
      ? "price"
      : /\b(cover|replacement|includes?|included|scope)\b/.test(q)
        ? "scope"
        : /\b(connect\w*|links?|attached|related)\b/.test(q)
          ? "connections"
          : /\b(where|show|locate|find|highlight|explode|isolate)\b/.test(q)
            ? "locate"
            : "explain",
    target,
  };
}
function endpoints(ctx: Context, text: string) {
  const words =
    norm(text).match(/\b(?:from|between) (.+?) (?:to|and|through) (.+)$/) ??
    norm(text).match(/^(?:how is |is )?(.+?) (?:connected|linked) to (.+)$/);
  if (!words) return;
  const ids = words.slice(1).map((s) => ctx.search(s).find((n) => n.hit)?.key);
  if (ids[0] && ids[1] && ids[0] !== ids[1]) return [ids[0], ids[1]];
}
export async function answer(data: Query, apiKey?: string): Promise<JessReply> {
  const ctx = await resolveReference(data.reference);
  const q = norm(data.question);
  let engine = "Reference search",
    lookups: string[] = [];
  function reply(
    intent: Choice["intent"],
    body: string,
    source: string,
    key = "",
    related: string[] = [],
  ): JessReply {
    return {
      intent,
      body,
      source,
      key,
      related,
      engine,
      lookups: uniq(lookups),
      reference: ctx?.label ?? "Unavailable reference",
      release: ctx?.data.release ?? "",
      sources: [],
      handoff: intent === "shop" || intent === "unknown",
    };
  }
  const shop = () =>
    reply(
      "shop",
      /\b(fee|credit|waive\w*|discount|count toward\w*|refund)\b/.test(q)
        ? "Only the shop can confirm how it applies fees or credits. Ask the advisor before you decide."
        : /\b(safe|safety|drive|driving|urgent|danger)\b/.test(q)
          ? "I can’t determine whether it’s safe to drive. Ask a qualified technician to assess the vehicle before driving."
          : "A shop advisor needs to confirm this. I can explain what the parts do and what’s included in the estimate.",
      "Shop confirmation needed",
    );
  const unknown = () =>
    reply(
      "unknown",
      "I couldn’t verify that from the available records. Try a more specific part name or ask the shop.",
      "No verified match",
    );
  if (
    !ctx ||
    [data.current, ...data.quoted].some((k) => k && !ctx.nodes.has(k))
  )
    return reply(
      "unknown",
      "This reference or equipment combination is unavailable. Select a supported vehicle configuration before asking Jess.",
      "Reference unavailable",
    );
  if (protectedQuestion.test(q)) return shop();
  const ranked = ctx.search(data.question, data.quoted),
    eligible = ranked.filter((n) => ctx.allows(n.key));
  const ids = uniq(
    [
      ...eligible.slice(0, 12).map((n) => n.key),
      data.current,
      ...data.quoted,
    ].filter((k) => ctx.allows(k)),
  );
  const blocked = (k: string) =>
    reply(
      "unknown",
      ctx.name(k) +
        " requires " +
        ctx.fit(k).conflicts.join(" and ") +
        ". This drawing is excluded by the selected configuration (" +
        ctx.label +
        ").",
      "Variant rules",
    );
  const best = ranked[0];
  const pageSearch = /\b[a-z]+\d+[a-z]* [a-z]+ \d+\b/.test(q);
  if (
    !pageSearch &&
    best?.hit &&
    !ctx.allows(best.key) &&
    best.score !== (ranked[1]?.score ?? 0)
  )
    return blocked(best.key);
  if (!pageSearch && data.current && !ctx.allows(data.current) && !best?.hit)
    return blocked(data.current);
  const exclude =
    /\b(?:without|skip|excluding|exclude|omitting|minus|leave out|take off)\b(.*)/.exec(
      q,
    );
  if (
    data.surface === "customer" &&
    exclude &&
    /\b(how much|price|cost|total|estimate|quote|save|pay|amount|bill|subtotal)\b/.test(
      q,
    )
  ) {
    engine = "Estimate calculator";
    const terms = tokens(exclude[1]).filter(
      (t) =>
        !/^(upgrade|inspection|replacement|repair|option|optional|replacing|replaced|today)$/.test(
          t,
        ),
    );
    const matches = data.quoted.filter((key) => {
      if (!terms.length)
        return /\b(it|this|that)\b/.test(exclude[1]) && data.current === key;
      const labels = new Set(ctx.nodes.get(key)?.labels.flatMap(tokens));
      return terms.every((t) => labels.has(t));
    });
    if (matches.length === 1 && !/\b(and|or|plus|except)\b/.test(exclude[1]))
      return reply("exclude", "", "Estimate", matches[0]);
    return reply(
      "unknown",
      "Which single item should I leave out? Name the service or select the desired items to see their total.",
      "Check estimate",
    );
  }
  // A scope question refers to the proposed work, not every part on the truck.
  // Match only quoted IDs. The browser supplies the published wording.
  if (
    data.surface === "customer" &&
    /\b(cover|covers|covered|include|includes|included|scope)\b/.test(q) &&
    !/\b(total|cost|price|how much|tax|discount|labor charge)\b/.test(q)
  ) {
    const terms = tokens(q).filter(
      (t) =>
        !/^(cover|covered|include|included|scope|inspection|inspect|replacement|replace|repair|upgrade|estimate|quote|proposed|also|job|line|item|as|well)$/.test(
          t,
        ),
    );
    const matches = data.quoted.filter((key) => {
      if (!ctx.allows(key)) return false;
      if (!terms.length)
        return /\b(it|this|that)\b/.test(q) && key === data.current;
      const labels = new Set(ctx.nodes.get(key)?.labels.flatMap(tokens));
      return terms.every((t) => labels.has(t));
    });
    if (matches.length) {
      engine = "Published estimate";
      if (matches.length === 1)
        return reply("scope", "", "Estimate", matches[0]);
      return reply(
        "clarify",
        "Which estimate item do you mean?",
        "Estimate",
        "",
        matches,
      );
    }
  }
  const pair = endpoints(ctx, q);
  if (pair?.some((k) => !ctx.allows(k)))
    return blocked(pair.find((k) => !ctx.allows(k))!);
  const fallback = local(data, eligible);
  let pick = fallback;
  const task = new Investigation(ctx, data, uniq([...ids, ...(pair ?? [])]));
  // Exact page IDs resolve against the index, even if the model is offline.
  if (pageSearch) {
    engine = "Manual index";
    pick = { intent: "manual", target: "" };
    task.run("find_manual", { query: q.slice(0, 160) });
    lookups = task.calls;
  } else if (apiKey) {
    const model =
      process.env.JESS_OPENAI_MODEL === "gpt-6.1-terra"
        ? "gpt-6.1-terra"
        : "gpt-6-luna";
    try {
      pick = await investigate(task, apiKey, model);
      engine = model === "gpt-6-luna" ? "GPT-6 Luna" : "GPT-6.1 Terra";
      lookups = task.calls;
    } catch {
      engine = "AI unavailable · reference search";
    }
  }
  // A model may have read only an assembly summary. Let actual indexed
  // checks determine existence, applicability, and the displayed list.
  if (
    fallback.intent === "checks" &&
    fallback.target &&
    ctx.allows(fallback.target) &&
    ctx.checks(fallback.target, q).length &&
    pick.intent !== "shop"
  ) {
    pick = { intent: "checks", target: fallback.target };
    if (!task.calls.includes("Inspection checks")) {
      task.run("service_checks", { id: fallback.target });
      lookups = task.calls;
    }
  }
  if (pick.intent === "shop") return shop();
  if (fallback.intent === "configuration" || pick.intent === "configuration") {
    const extras = Object.entries(ctx.config.selected)
      .filter(([key]) => !["engine", "transmission"].includes(key))
      .map(([key, label]) => key + " · " + label);
    return reply(
      "configuration",
      ctx.label +
        (extras.length ? "\n" + extras.join("\n") : "") +
        (ctx.config.selected.transmission
          ? ""
          : "\nTransmission unconfirmed.") +
        "\nThis is the selected catalog reference. Installed equipment can differ.",
      "Catalog · " + ctx.config.profile,
    );
  }
  if (commerce.has(pick.intent)) {
    if (data.surface !== "customer")
      return reply(
        "unknown",
        "Open your customer estimate to check prices or proposed work.",
        "No estimate in Explore",
      );
    if (
      (pick.target && !data.quoted.includes(pick.target)) ||
      (!pick.target && ["exclude", "price"].includes(pick.intent))
    )
      return reply(
        "unknown",
        "I couldn’t match that to a single estimate line. Please name the service or ask the shop.",
        "Check estimate",
      );
    return reply(pick.intent, "", "Estimate", pick.target);
  }
  const manual = fallback.intent === "manual" || pick.intent === "manual";
  const docs =
    pageSearch && q.length <= 160
      ? task.matched
      : manual
        ? ctx.references(q)
        : [];
  const refs = pageSearch ? docs.filter((d) => d.score === 100) : docs;
  if (pageSearch && !refs.length)
    return reply(
      "unknown",
      "That manual page is absent from this reference index. I can’t verify its contents.",
      "No indexed page",
    );
  if (!manual && !pair && pick.intent === "clarify")
    return reply(
      "clarify",
      "Which component do you mean?",
      "Possible matches",
      "",
      ids.slice(0, 5),
    );
  let target =
    pair?.[0] ??
    (pageSearch
      ? refs[0]?.parts[0]
      : pick.target ||
        (manual || fallback.intent === "trace" ? fallback.target : ""));
  if (!target && manual) target = refs[0]?.parts[0] ?? "";
  if (!target && !manual && !pair) {
    const symptoms = ctx.symptoms(q);
    if (
      symptoms.length &&
      /\b(symptoms?|cause|why|possible|what could|overheating)\b/.test(q)
    ) {
      const matches = symptoms[0];
      const items = matches.topics.flatMap((m) => m.parts);
      if (items.length)
        return reply(
          "failure",
          matches.symptom +
            " appears in several possible scenarios. " +
            matches.topics.map((m) => m.topic).join(" · ") +
            ". Choose a part below to investigate. This does not identify a fault.",
          "Symptom index",
          "",
          uniq(items).slice(0, 7),
        );
    }
    return unknown();
  }
  if (!target || !ctx.allows(target)) return unknown();
  if (
    pick.intent === "unknown" &&
    !manual &&
    !pair &&
    fallback.intent !== "trace"
  )
    return unknown();
  const n = ctx.nodes.get(target)!;
  const path = uniq([ctx.name(n.group), n.name]).join(" → ");
  const intent = manual
    ? "manual"
    : pair || fallback.intent === "trace"
      ? "trace"
      : pick.intent;
  const technical = ["failure", "checks", "manual"].includes(intent);
  const modes = ctx.modes(target, q);
  const checks = ctx.checks(target, q);
  const animation = ctx.animation(target);
  const evidence = uniq((pick.evidence ?? []).filter((k) => ctx.allows(k)));
  const edges = ctx.connections(target);
  const related = uniq([...evidence, ...edges.map((e) => e.next)])
    .filter((k) => k !== target)
    .slice(0, 6);
  let body = n.name + " — " + n.role;
  const resp = reply(intent, body, path, target, related);
  const sources: Evidence[] = [];
  const cite = (label: string, pages: Page[], note?: string) => {
    if (pages.length && !sources.some((s) => s.label === label))
      sources.push({ label, pages: pages.slice(0, 8), note });
  };
  if (intent === "locate")
    body = "Open " + path + " in the 3D reference. " + n.role;
  if (intent === "connections")
    body = edges.length
      ? edges
          .slice(0, 5)
          .map(
            (e) =>
              ctx.name(e.from) + " · " + e.relation + " · " + ctx.name(e.to),
          )
          .join("\n")
      : "No direct connections are recorded for " + n.name + ".";
  if (intent === "checks") {
    body = checks.length
      ? "Inspection topics for " +
        n.name +
        " include " +
        checks
          .slice(0, 4)
          .map((c) => c.name)
          .join(", ") +
        "."
      : "No published inspection checklist for this component. Ask the shop what they plan to check.";
  }
  if (intent === "failure") {
    if (!modes.length)
      return reply(
        "unknown",
        "I don’t have a documented failure scenario for this component. Ask the shop to inspect it.",
        "Failure index",
      );
    body =
      "Possible topics include " +
      modes
        .slice(0, 3)
        .map((m) => m.name)
        .join(", ") +
      ".";
  }
  if (technical && !pageSearch) {
    if (intent === "failure")
      resp.topics = modes.slice(0, 3).map((m) => {
        const f = ctx.failure(m);
        return {
          name: m.name,
          observations: f.observations,
          checks: f.checks,
          alternatives: f.otherChecks,
          supports: m.supports,
        };
      });
    for (const check of checks.slice(0, 4))
      cite(check.name, check.sources, check.caution);
  }
  if (intent === "trace" || intent === "connections") {
    const planned = task.walks.find(
      (p) =>
        p.keys.includes(target) &&
        (!pair || pair.every((k) => p.keys.includes(k))),
    );
    const walk =
      planned ??
      (pair
        ? ctx.trace(pair[0], pair[1])
        : ctx.routesFor(target).length
          ? ctx.trace(target)
          : undefined);
    if (pair && !walk)
      return reply(
        "unknown",
        "I couldn’t verify a connected path between those components within this reference. No functional link is assumed.",
        "No complete trace",
      );
    if (walk) {
      resp.walk = walk;
      if (walk.sources) cite(walk.title, walk.sources);
      if (intent === "trace")
        body =
          walk.detail ??
          (walk.steps.length
            ? "These links show how the parts are related. They do not establish a flow direction or cause of failure."
            : "Follow the recorded " + walk.title + " route in order.");
      for (const key of walk.keys)
        cite(
          ctx.name(ctx.nodes.get(key)!.group) + " · assembly",
          ctx.data.systems[ctx.nodes.get(key)!.group].sources,
        );
    } else if (intent === "trace") body = animation?.detail ?? n.role;
  }
  if (animation) {
    resp.animation = {
      id: animation.id,
      assembly: animation.assembly,
      label: animation.name,
    };
    if (intent === "trace" || intent === "explain")
      cite(animation.name, animation.sources);
  }
  if (manual) {
    for (const r of refs.filter(
      (r) =>
        pageSearch || r.parts.includes(target) || r.parts.includes(n.group),
    ))
      cite(r.title, r.pages, r.limit);
    if (!pageSearch)
      for (const r of task.matched.filter((r) => r.parts.includes(target)))
        cite(r.title, r.pages, r.limit);
  }
  if (!pageSearch) {
    cite(ctx.name(n.group) + " · assembly", ctx.data.systems[n.group].sources);
    for (const k of evidence) {
      const group = ctx.nodes.get(k)!.group;
      cite(ctx.name(group) + " · assembly", ctx.data.systems[group].sources);
    }
  }
  if (manual)
    body = sources.length
      ? "The index links " +
        sources[0].label +
        " to " +
        sources[0].pages.map((p) => p.manual + " " + p.printedPage).join(", ") +
        ". These are page references and recorded inspection topics. Full manual text is unavailable."
      : "I found no indexed manual pages for this component.";
  const prose = pick.explanation?.trim();
  if (
    prose &&
    evidence.includes(target) &&
    task.calls.length &&
    engine.startsWith("GPT-") &&
    ["explain", "connections", "trace", "failure"].includes(intent) &&
    !/[0-9$%<>]|https?:|www\.|\b(guarantee|safe to drive|approved|authorized|replace it|you must|your mechanic found)\b/i.test(
      prose,
    )
  )
    body = prose;
  if (intent === "failure")
    body +=
      " These are possibilities. A shop inspection is needed to establish the cause.";
  resp.body = body;
  resp.sources = sources.slice(0, 7);
  resp.unconfirmed = uniq([
    ...(resp.walk?.pending ?? []),
    ...(resp.walk?.keys ?? [target]).flatMap((k) => ctx.fit(k).missing),
    ...(technical ? checks.slice(0, 4).flatMap((c) => c.missing) : []),
    ...(animation && intent === "trace"
      ? ctx.status(animation.requires).missing
      : []),
  ]);
  return resp;
}

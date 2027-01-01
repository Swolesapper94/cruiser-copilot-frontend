import { z } from "zod";
import { JESS_PROMPT } from "../jessPrompt";
import type { Context, Walk } from "./graph";

export const intents = [
  "locate",
  "explain",
  "trace",
  "connections",
  "failure",
  "checks",
  "manual",
  "configuration",
  "price",
  "all",
  "selected",
  "scope",
  "exclude",
  "unknown",
  "shop",
  "clarify",
] as const;
const result = z.strictObject({
  intent: z.enum(intents),
  target: z.string(),
  explanation: z.string().max(730).optional(),
  evidence: z.array(z.string()).max(10).optional(),
});
export type Choice = z.infer<typeof result>;
export type Question = {
  question: string;
  current: string;
  quoted: string[];
  surface: "explore" | "customer";
};
function tool(name: string, description: string, args: Record<string, string>) {
  return {
    type: "function",
    name,
    description,
    strict: true,
    parameters: {
      type: "object",
      properties: Object.fromEntries(
        Object.entries(args).map(([k, d]) => [
          k,
          { type: "string", description: d },
        ]),
      ),
      required: Object.keys(args),
      additionalProperties: false,
    },
  };
}
const part = { id: "Exact component or assembly ID from this vehicle" };
const words = { query: "Short search terms or a manual and printed page" };
export const tools = [
  tool(
    "vehicle_configuration",
    "Look up active reference, selected options and graph coverage.",
    {},
  ),
  tool(
    "search_components",
    "Search all assemblies and components by name, synonym, function or ID.",
    words,
  ),
  tool(
    "read_component",
    "Get role, recorded links, relevant routes and sources.",
    part,
  ),
  tool(
    "trace_connections",
    "Find an ordered reference path or a chain of recorded links. Prefer specific endpoints. Use an empty destination to trace a route containing the source.",
    {
      from: "Source ID",
      to: "Destination ID or empty string",
      route: "Exact route name or empty string",
    },
  ),
  tool(
    "failure_modes",
    "Look up possible effects, supporting evidence and alternative explanations for this part.",
    part,
  ),
  tool(
    "find_by_symptom",
    "Search documented symptoms across systems. Use a short symptom name.",
    words,
  ),
  tool(
    "service_checks",
    "Get relevant inspection topics, cautions and manual references for a component.",
    part,
  ),
  tool(
    "find_manual",
    "Find indexed manual pages and their associated assemblies and inspection topics.",
    words,
  ),
  tool(
    "find_animation",
    "Find a compatible 3D animation, paths and source references.",
    part,
  ),
];
const labels: Record<string, string> = {
  vehicle_configuration: "Vehicle configuration",
  search_components: "Component search",
  read_component: "Component and links",
  trace_connections: "Relationship trace",
  failure_modes: "Failure scenarios",
  find_by_symptom: "Symptom lookup",
  service_checks: "Inspection checks",
  find_manual: "Manual index",
  find_animation: "Motion reference",
};
export class Investigation {
  calls: string[] = [];
  walks: Walk[] = [];
  known = new Set<string>();
  matched: ReturnType<Context["references"]> = [];
  constructor(
    readonly ctx: Context,
    readonly data: Question,
    initial: string[],
  ) {
    for (const id of initial) if (ctx.allows(id)) this.known.add(id);
  }
  run(name: string, raw: unknown) {
    const tool = tools.find((t) => t.name === name);
    if (!tool) throw Error("Unknown lookup");
    const args = z.record(z.string(), z.string().max(160)).parse(raw);
    if (
      Object.keys(args).length !== tool.parameters.required.length ||
      !tool.parameters.required.every((k) => Object.hasOwn(args, k))
    )
      throw Error("Invalid lookup parameters");
    const ctx = this.ctx,
      { query, id, from, to, route } = args;
    const remember = (k: string) => {
      if (ctx.allows(k) && this.known.size < 160) this.known.add(k);
    };
    const missing = {
      error:
        "Unknown or excluded for this reference. Search for an eligible target or ask for clarification.",
    };
    if (
      [id, from, to].some((k) => k && !ctx.allows(k)) ||
      ("id" in args && !id) ||
      ("from" in args && !from)
    )
      return missing;
    this.calls.push(labels[name]);
    if (id) remember(id);
    switch (name) {
      case "vehicle_configuration":
        return {
          ...ctx.config,
          assemblies: Object.keys(ctx.data.systems).length,
        };
      case "search_components":
        return ctx
          .search(query, this.data.quoted)
          .filter((n) => ctx.allows(n.key))
          .slice(0, 9)
          .map((n) => {
            remember(n.key);
            return ctx.brief(n.key);
          });
      case "read_component": {
        const record = ctx.describe(id);
        ctx
          .connections(id)
          .slice(0, 18)
          .forEach((e) => remember(e.next));
        return record;
      }
      case "trace_connections": {
        const path = ctx.trace(from, to, 6, route);
        if (!path)
          return {
            error:
              "No matching documented route or relationship chain in the allowed search depth.",
          };
        this.walks.push(path);
        return {
          ...path,
          components: path.keys.map((k) => {
            remember(k);
            return [k, ctx.name(k)];
          }),
        };
      }
      case "failure_modes":
        return ctx
          .modes(id, this.data.question)
          .slice(0, 5)
          .map((m) => {
            const topic = ctx.failure(m);
            topic.parts.forEach(remember);
            return topic;
          });
      case "find_by_symptom": {
        const matches = ctx.symptoms(query);
        for (const m of matches)
          for (const t of m.topics) t.parts.forEach(remember);
        return matches;
      }
      case "service_checks":
        return ctx
          .checks(id, this.data.question)
          .slice(0, 5)
          .map((c) => ({
            name: c.name,
            observe: c.observe.slice(0, 320),
            limit: c.caution,
            sources: c.sources.slice(0, 4),
            unconfirmed: c.missing,
          }));
      case "find_manual": {
        const refs = ctx.references(query);
        for (const r of refs) r.parts.forEach(remember);
        this.matched.push(...refs);
        return refs;
      }
      case "find_animation": {
        const r = ctx.animation(id);
        if (!r) return { error: "No verified motion example" };
        remember(r.assembly);
        return {
          name: r.name,
          assembly: r.assembly,
          detail: r.detail,
          sources: r.sources.slice(0, 4),
          pending: ctx.status(r.requires).missing,
        };
      }
    }
  }
}
export async function investigate(
  task: Investigation,
  key: string,
  model: string,
) {
  const { ctx, data } = task;
  const input: unknown[] = [
    {
      role: "user",
      content: JSON.stringify({
        question: data.question,
        current: ctx.allows(data.current) ? data.current : "",
        quoted: data.quoted.filter((k) => ctx.allows(k)),
        surface: data.surface,
        configuration: ctx.config,
        candidates: [...task.known].map((id) => ({ id, name: ctx.name(id) })),
      }),
    },
  ];
  const signal = AbortSignal.timeout(23000);
  let budget = 5;
  for (let round = 0; round < 3; round++) {
    const canCall = round < 2 && budget > 0;
    const allowed = ["", ...task.known];
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key,
      },
      cache: "no-store",
      signal,
      body: JSON.stringify({
        model,
        store: false,
        reasoning: { effort: "none" },
        instructions: JESS_PROMPT,
        input,
        ...(canCall
          ? { tools, tool_choice: round === 0 ? "required" : "auto" }
          : {}),
        max_output_tokens: 650,
        text: {
          format: {
            type: "json_schema",
            name: "vehicle_lookup",
            strict: true,
            schema: {
              type: "object",
              properties: {
                intent: { type: "string", enum: intents },
                target: { type: "string", enum: allowed },
                explanation: { type: "string" },
                evidence: {
                  type: "array",
                  items: { type: "string", enum: allowed },
                },
              },
              required: ["intent", "target", "explanation", "evidence"],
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
    const calls = json.output.filter(
      (v: { type: string }) => v.type === "function_call",
    );
    if (calls.length) {
      if (!canCall || calls.length > 10) throw Error("Tool limit");
      for (const call of calls) {
        const { arguments: args, call_id, name } = call;
        if (
          typeof args !== "string" ||
          args.length > 1400 ||
          typeof name !== "string" ||
          typeof call_id !== "string"
        )
          throw Error("Invalid tool request");
        input.push({ type: "function_call", name, call_id, arguments: args });
        const out =
          budget-- > 0
            ? task.run(name, JSON.parse(args))
            : { error: "Tool budget exhausted" };
        input.push({
          type: "function_call_output",
          call_id,
          output: JSON.stringify(out),
        });
      }
      continue;
    }
    const message = json.output.find(
      (v: { type: string }) => v.type === "message",
    );
    const choice = result.parse(
      JSON.parse(
        message?.content?.find(
          (v: { type: string }) => v.type === "output_text",
        )?.text,
      ),
    );
    if (
      !allowed.includes(choice.target) ||
      choice.evidence?.some((k) => !task.known.has(k))
    )
      throw Error("Unrecognized evidence");
    return choice;
  }
  throw Error("No final answer");
}

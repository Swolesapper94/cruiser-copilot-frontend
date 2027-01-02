import assert from "node:assert/strict";
import { answer, query } from "../src/lib/jess";
import { renderEstimate } from "../src/lib/jessClient";
import { JESS_PROMPT } from "../src/lib/jessPrompt";
import vehicle from "../src/components/explorer/vehicle.json";
import { cruiser, library } from "../src/lib/jess/catalog";
import { questions } from "../src/lib/jess/examples";
import registry from "../src/components/explorer/configurationRegistry.json";
import { POST } from "../src/app/jess/ask/route";

async function test() {
  const keys = Object.entries(vehicle.systems).flatMap(([system, s]) => [
    system,
    ...s.parts.map((p) => system + "." + p.id),
  ]);
  const set = new Set(keys);
  const quoted = ["filter.can", "rearFull.leftInner", "grille.bumper"];
  const ask = (question: string, current = "", customer = false) =>
    answer(
      query.parse({
        question,
        current,
        surface: customer ? "customer" : "explore",
        quoted: customer ? quoted : [],
      }),
    );
  for (const key of keys) {
    const r = await answer(
      query.parse({
        surface: "explore",
        question: "What does it do?",
        current: key,
        reference: { pack: cruiser.id, profile: "" },
      }),
    );
    assert.equal(r.key, key);
    assert.ok(r.body);
    assert.ok(r.related.every((k) => set.has(k)));
  }
  console.log(keys.length, "verified component and assembly lookups");
  assert.equal((await ask("Show me the fuel filter")).key, "filter.can");
  assert.equal((await ask("Where is the water pump?")).key, "radiator.water");
  assert.equal(
    (await ask("Where is the thermostat?")).key,
    "radiator.thermostat",
  );
  assert.equal(
    (await ask("What does it connect to?", "filter.can")).intent,
    "connections",
  );
  assert.equal(
    (await ask("Is it safe to drive?", "filter.can")).intent,
    "shop",
  );
  assert.equal(
    (await ask("Will the inspection fee count toward a repair?", "", true))
      .intent,
    "shop",
  );
  assert.equal(
    (await ask("Does the bearing inspection cover replacement?", "", true))
      .intent,
    "scope",
  );
  assert.equal((await ask("Show me a bearing")).intent, "clarify");
  assert.equal((await ask("xyzzy abczzz", "filter.can")).intent, "unknown");
  const run = (id: string, profile?: string) =>
    answer(
      query.parse({
        question: questions[id],
        surface: "explore",
        reference: { pack: cruiser.id, profile },
      }),
    );
  const walk = await run("trace");
  assert.equal(walk.walk?.keys.length, 9);
  assert.ok(walk.walk?.keys.includes("filter.can"));
  const checks = await run("checks");
  assert.match(checks.body, /seating and restriction/i);
  assert.ok(
    checks.sources.some((s) => s.pages.some((p) => p.printedPage === "FU-4")),
  );
  const variant = await run("variant");
  assert.equal(variant.body.match(/Automatic/gi)?.length, 1);
  assert.ok((await run("symptoms")).topics?.[0].observations.length);
  assert.equal((await run("motion")).animation?.id, "charge");
  assert.equal((await run("manual")).sources[0]?.pages[0].printedPage, "FU-4");
  assert.equal((await run("unknown")).sources.length, 0);
  assert.equal((await run("unknown")).source, "No indexed page");
  assert.match((await run("conflict", "hdj80-1hdt-manual")).body, /excluded/);
  assert.ok(
    (await run("pending", "hdj80-1hdt")).unconfirmed?.includes("Manual"),
  );
  assert.equal((await run("pending")).key, "");
  assert.equal(
    (await run("pending", "hdj80-1hdt-manual")).key,
    "bottom.flywheel",
  );
  assert.equal(
    (await run("pending", "missing")).source,
    "Reference unavailable",
  );
  const other = library([
    {
      id: "sample",
      label: "Different vehicle",
      engine: "E",
      release: "test",
      profiles: [{ id: "base", model: "New", options: {} }],
      defaultProfile: "base",
      options: {},
      restrictions: {},
      systems: {
        unit: {
          name: "Unit",
          scope: "",
          sources: [],
          parts: ["one", "two", "three"].map((id) => ({
            id,
            name: id,
            role: "role",
          })),
        },
      },
      links: {
        "unit.one": [{ relation: "New relation", target: "unit.two" }],
        "unit.three": [{ relation: "Another relation", target: "unit.two" }],
      },
      routes: [],
      animations: [],
      circuits: [],
      symptoms: {},
      modes: [],
      checks: {},
      operations: [],
    },
  ])
    .get("sample")!
    .resolve()!;
  assert.deepEqual(other.trace("unit.one", "unit.three")?.steps, [
    "one · New relation · two",
    "three · Another relation · two",
  ]);
  assert.equal(other.allows("filter.can"), false);
  assert.doesNotMatch(
    JESS_PROMPT,
    /Cruiser 80|HDJ81|1HD-T|New relation|filter\.can/,
  );
  const estimate = {
    revision: 1,
    lines: quoted.map((key, i) => ({
      key,
      title: key,
      part: [4500, 0, 149995][i],
      labor: [8500, 12500, 37500][i],
      selected: i !== 2,
      note: "customer note",
    })),
    tax: { rate: 825, labor: false },
  };
  const sub = await ask("How much without the bumper?", "", true);
  assert.equal(sub.intent, "exclude");
  assert.match(renderEstimate(sub, estimate).body, /\$258\.71/);
  assert.match(
    renderEstimate({ ...sub, intent: "all", key: "" }, estimate).body,
    /\$2,257\.41/,
  );
  assert.match(
    renderEstimate(sub, { ...estimate, tax: undefined }).body,
    /\$255\.00 before tax/,
  );
  estimate.lines[0].part = 5000;
  assert.match(renderEstimate(sub, estimate).body, /\$264\.13/);
  const data = query.parse({
    question: "Where is the thermostat?",
    surface: "explore",
  });
  assert.ok(!query.safeParse({ ...data, customer: "Alex" }).success);
  assert.ok(!query.safeParse({ ...data, current: "__proto__" }).success);
  const call = (origin: string, body: string) =>
    POST(
      new Request("https://test.example/jess/ask", {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body,
      }),
    );
  assert.equal((await call("https://wrong.example", "{}")).status, 403);
  assert.equal((await call("https://test.example", "{}")).status, 400);
  assert.equal(
    (await call("https://test.example", "x".repeat(6100))).status,
    413,
  );
  const publicReply = await (
    await call(
      "https://test.example",
      JSON.stringify({ ...data, question: questions.safe }),
    )
  ).json();
  assert(!("engine" in publicReply) && publicReply.handoff);
  const real = globalThis.fetch;
  const origin = process.env.CRUISER_API_ORIGIN;
  try {
    process.env.CRUISER_API_ORIGIN = "https://catalog.example";
    const extra = {
      ...registry.profiles.find((p) => p.id === "hdj80-1hdt-manual")!,
      id: "new-configuration",
    };
    globalThis.fetch = async (url, init) => {
      assert.equal(url, "https://catalog.example/api/catalog/v1/registry");
      assert.equal(init?.body, undefined);
      return Response.json({ ...registry, profiles: [extra] });
    };
    assert.equal((await run("pending", extra.id)).key, "bottom.flywheel");
    assert.equal((await run("conflict", extra.id)).source, "Variant rules");
    globalThis.fetch = async () =>
      Response.json({
        ...registry,
        viewerRevision: "mismatch",
        profiles: [extra],
      });
    assert.equal(
      (await run("pending", extra.id)).source,
      "Reference unavailable",
    );
  } finally {
    globalThis.fetch = real;
    if (origin === undefined) delete process.env.CRUISER_API_ORIGIN;
    else process.env.CRUISER_API_ORIGIN = origin;
  }
  try {
    let called = 0;
    globalThis.fetch = async (url, init) => {
      assert.equal(url, "https://api.openai.com/v1/responses");
      const req = JSON.parse(String(init?.body));
      assert.equal(req.store, false);
      assert.equal(req.instructions, JESS_PROMPT);
      const target = called++ === 0 ? "radiator.thermostat" : "fake.target";
      return Response.json({
        output: [
          {
            type: "message",
            content: [
              {
                type: "output_text",
                text: JSON.stringify({ intent: "locate", target }),
              },
            ],
          },
        ],
      });
    };
    const quote = {
      surface: "customer" as const,
      current: "filter.can",
      quoted,
    };
    const scope = await answer(
      { ...quote, question: "Does the bearing inspection cover replacement?" },
      "mock",
    );
    assert.equal(scope.intent, "scope");
    assert.equal(scope.key, "rearFull.leftInner");
    const scopeText = renderEstimate(scope, estimate).body;
    assert.match(scopeText, /rearFull.leftInner/);
    assert.doesNotMatch(scopeText, /filter.can|grille.bumper/);
    const ambiguous = await answer(
      {
        ...quote,
        quoted: [...quoted, "rearFull.rightInner"],
        question: "Does the bearing inspection cover replacement?",
      },
      "mock",
    );
    assert.equal(ambiguous.intent, "clarify");
    assert.deepEqual(ambiguous.related, [
      "rearFull.leftInner",
      "rearFull.rightInner",
    ]);
    const without = await answer(
      { ...quote, question: "How much without the bumper?" },
      "mock",
    );
    assert.equal(without.engine, "Estimate calculator");
    assert.match(renderEstimate(without, estimate).body, /\$264\.13/);
    assert.equal(
      (
        await answer(
          { ...quote, question: "Total excluding the filter and bumper?" },
          "mock",
        )
      ).intent,
      "unknown",
    );
    assert.equal(
      (
        await answer(
          { ...quote, question: "What is the total without the radiator?" },
          "mock",
        )
      ).intent,
      "unknown",
    );
    assert.equal(called, 0);
    const r = await answer(data, "mock");
    assert.equal(r.key, "radiator.thermostat");
    assert.match(r.engine, /^GPT-/);
    assert.equal(
      (await answer(data, "mock")).engine,
      "AI unavailable · reference search",
    );
    assert.equal(called, 2);
    const passes: Record<string, unknown>[] = [];
    globalThis.fetch = async (_, init) => {
      const body = JSON.parse(String(init?.body));
      passes.push(body);
      if (passes.length === 1)
        return Response.json({
          output: [
            {
              type: "function_call",
              name: "trace_connections",
              arguments: JSON.stringify({
                from: "tank.screen",
                to: "pump.feed",
                route: "",
              }),
              call_id: "abc",
            },
          ],
        });
      return Response.json({
        output: [
          {
            type: "message",
            content: [
              {
                type: "output_text",
                text: JSON.stringify({
                  intent: "trace",
                  target: "tank.screen",
                  evidence: ["tank.screen", "lines.union"],
                  explanation: "This path includes the filter.",
                }),
              },
            ],
          },
        ],
      });
    };
    const trace = await answer({ ...data, question: questions.trace }, "mock");
    assert.equal(passes.length, 2);
    assert.match(
      JSON.stringify(passes[1].input),
      /function_call_output.*lines.union/,
    );
    assert.equal(trace.engine, "GPT-6 Luna");
    assert.ok(trace.lookups.includes("Relationship trace"));
    assert.equal(trace.walk?.keys.length, 9);
    globalThis.fetch = async () =>
      Response.json({
        output: [
          {
            type: "message",
            content: [
              {
                type: "output_text",
                text: JSON.stringify({
                  intent: "explain",
                  target: "filter",
                  evidence: ["filter"],
                  explanation: "No inspection records exist.",
                }),
              },
            ],
          },
        ],
      });
    const inspected = await answer(
      { ...data, question: questions.checks },
      "mock",
    );
    assert.match(inspected.body, /seating and restriction/i);
    assert.doesNotMatch(inspected.body, /No inspection records/);
    assert.equal(inspected.intent, "checks");
  } finally {
    globalThis.fetch = real;
  }
  console.log(
    "Lookup, totals, guardrails, request boundaries and mocked provider checks passed",
  );
}
void test();

import assert from "node:assert/strict";
import { answer, query } from "../src/lib/jess";
import { renderEstimate } from "../src/lib/jessClient";
import { JESS_PROMPT } from "../src/lib/jessPrompt";
import vehicle from "../src/components/explorer/vehicle.json";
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
    const r = await ask("What does it do?", key);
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
  const real = globalThis.fetch;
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
  } finally {
    globalThis.fetch = real;
  }
  console.log(
    "Lookup, totals, guardrails, request boundaries and mocked provider checks passed",
  );
}
void test();

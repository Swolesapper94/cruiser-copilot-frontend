import assert from "node:assert/strict";
import { commands, transact, type Storage } from "../src/visits/store";
import {
  example,
  inInbox,
  needsReply,
  lineStage,
  totals,
  latest,
  requestSchema,
  stage,
} from "../src/visits/model";
import { importList, requestText } from "../src/visits/client";

async function check() {
  const data = new Map<
    string,
    NonNullable<Awaited<ReturnType<Storage["read"]>>>
  >();
  let serial = 0;
  const storage: Storage = {
    async read(key) {
      return structuredClone(data.get(key));
    },
    async write(key, value, etag) {
      assert.equal(data.get(key)?.etag, etag);
      data.set(key, structuredClone({ data: value, etag: String(++serial) }));
    },
  };
  const run = (arg: unknown) => transact(commands.parse(arg), storage);
  const shop = "a".repeat(32),
    nonce = "b".repeat(32);
  const desk = async () => (await run({ op: "desk", shop })).desk!;
  const intake = (await desk()).intake;
  const wish = example();
  const copy = requestText(wish);
  assert.match(copy, /Inspect · Left rear inner bearing/);
  assert.match(copy, /Left rear wheel noise/);
  assert.match(copy, /Optional/);
  assert.match(copy, /does not authorize/);
  assert.doesNotMatch(copy, /https?:|\$|internal|access/);
  assert.deepEqual(
    await importList(new File([JSON.stringify(wish)], "demo.json")),
    wish,
  );
  await assert.rejects(importList(new File(["{}"], "bad.json")));
  assert(
    !requestSchema.safeParse({ ...wish, items: [wish.items[0], wish.items[0]] })
      .success,
  );
  const req = { op: "request", intake, nonce, wish };
  const { id, access } = await run(req);
  assert(id && access);
  assert.equal((await run(req)).id, id);
  await assert.rejects(
    run({ ...req, wish: { ...wish, label: "Other user" } }),
    /changed/,
  );
  assert.equal((await desk()).visits.length, 1);
  const open = async () => (await run({ op: "open", access })).visit!;
  assert.equal(stage(await open()), "Request received");
  await assert.rejects(run({ op: "open", access: intake }), /expired/);
  await assert.rejects(run({ ...req, intake: access }), /expired/);
  const v = (await desk()).visits[0];
  assert(inInbox(v));
  assert(inInbox({ ...v, origin: undefined }));
  assert.equal(v.messages.length, 0);
  assert(!needsReply(v));
  assert(!("origin" in (await open())));
  const draft = v.draft;
  // Fix the supplier example for the arithmetic test even after its reference expires.
  draft.rows[2].unit = 149995;
  draft.rows[1].internal = "private memo 339";
  draft.rows[1].photo = "data:image/jpeg;base64,AAAA";
  const base = { id, shop, version: 0 };
  const pub = { ...base, op: "publish", reviewed: true, draft };
  assert(!commands.safeParse({ ...pub, reviewed: false }).success);
  const incomplete = structuredClone(draft);
  incomplete.rows[0].labor = null;
  await assert.rejects(run({ ...pub, draft: incomplete }), /Complete pricing/);
  await run(pub);
  const portal = await open();
  assert(
    !/"access"|"draft"|"internal"|"hours"|"rate"|private memo 339|data:image/.test(
      JSON.stringify(portal),
    ),
  );
  const q = latest(portal)!;
  assert.equal(totals(q.rows, q).total, 225741);
  assert.equal(stage(portal), "Viewed");
  await assert.rejects(run(pub), /changed/);
  await run({
    op: "ask",
    access,
    revision: 1,
    text: "Credit toward repair?",
    about: "Bearing",
  });
  assert(needsReply((await desk()).visits[0]));
  await run({
    ...base,
    op: "reply",
    version: 1,
    revision: 1,
    text: "We will review.",
    about: "Bearing",
  });
  assert.deepEqual(
    (await open()).messages.map((m) => m.from),
    ["Customer", "Shop"],
  );
  assert(!needsReply((await desk()).visits[0]));
  assert(inInbox((await desk()).visits[0]));
  const choose = {
    op: "decide",
    access,
    revision: 1,
    selected: [0, 1],
    total: 25871,
    confirmed: true,
  };
  await assert.rejects(run({ ...choose, total: 1 }), /published/);
  await assert.rejects(run({ ...choose, selected: [0, 0, 1] }), /selected/);
  await run(choose);
  await assert.rejects(run(choose), /decision/);
  draft.rows[1].unit = 5000;
  draft.rows[1].sharePhoto = true;
  await run({ ...base, op: "save", version: 2, draft });
  assert.equal(stage(await open()), "Shop is revising");
  assert.equal(latest(await open())!.rows[1].unit, 4500);
  await assert.rejects(run({ ...base, op: "start", version: 3 }), /selection/);
  await run({ ...pub, version: 3 });
  assert.equal(latest(await open())!.rows[1].photo, draft.rows[1].photo);
  assert.equal(latest(await open())!.decision, undefined);
  await assert.rejects(run(choose), /revision/);
  await run({ ...choose, revision: 2, total: 26413 });
  await run({ ...base, op: "start", version: 5 });
  await assert.rejects(run({ ...pub, version: 6 }), /locked/);
  const finish = { ...base, op: "finishItem", version: 6, index: 0 };
  await assert.rejects(run({ ...finish, index: 2 }), /selected/);
  await run(finish);
  const close = {
    ...base,
    op: "close",
    version: 7,
    summary: "Filter replaced.",
  };
  await assert.rejects(run(close), /Complete/);
  await run({ ...finish, version: 7, index: 1 });
  await run({ ...close, version: 8 });
  const result = await open();
  assert.equal(stage(result), "Closed");
  assert.deepEqual(result.done, [0, 1]);
  assert.deepEqual(
    [0, 1, 2].map((i) => lineStage(result, i)),
    ["Completed", "Completed", "Deferred"],
  );
  assert(!inInbox((await desk()).visits[0]));
  assert.equal(result.quotes[0].decision?.total, 25871);
  assert.equal(latest(result)?.decision?.total, 26413);
  await assert.rejects(run({ ...pub, version: 9 }), /closed/);
  const second = await run({ op: "create", shop, nonce: "c".repeat(32), wish });
  assert(!inInbox((await desk()).visits.find((v) => v.id === second.id)!));
  await run({ ...pub, id: second.id });
  await run({ ...choose, access: second.access, selected: [], total: 0 });
  await run({ ...close, id: second.id, version: 2, summary: "All deferred" });
  assert.equal((await open()).summary, "Filter replaced.");
  console.log(
    "Visit checks passed. Verified imports, private data, pricing, messages, revisions, partial selection, deferral and closeout.",
  );
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

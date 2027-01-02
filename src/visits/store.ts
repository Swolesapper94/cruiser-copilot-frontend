import { z } from "zod";
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  createHash,
} from "node:crypto";
import { get, put, head } from "@vercel/blob";
import {
  requestSchema,
  draftSchema,
  newDraft,
  projectRow,
  latest,
  totals,
  type Workspace,
  type Visit,
  type PublicVisit,
} from "./model";

const id = z.string().regex(/^[a-f0-9]{32}$/);
const access = z.string().regex(/^[a-f0-9]{32}\.[a-f0-9]{32}$/);
const admin = { shop: id };
const mutation = { ...admin, id, version: z.number().int().nonnegative() };
const message = {
  text: z.string().trim().min(1).max(500),
  about: z.string().trim().max(125),
  revision: z.number().int().nonnegative(),
};
const ix = z.number().int().min(0).max(31);
export const commands = z.discriminatedUnion("op", [
  z.strictObject({ op: z.literal("desk"), ...admin }),
  z.strictObject({
    op: z.literal("request"),
    intake: access,
    wish: requestSchema,
    nonce: id,
  }),
  z.strictObject({
    op: z.literal("create"),
    ...admin,
    wish: requestSchema,
    nonce: id,
  }),
  z.strictObject({ op: z.literal("save"), ...mutation, draft: draftSchema }),
  z.strictObject({
    op: z.literal("publish"),
    ...mutation,
    draft: draftSchema,
    reviewed: z.literal(true),
  }),
  z.strictObject({ op: z.literal("reply"), ...mutation, ...message }),
  z.strictObject({ op: z.literal("open"), access }),
  z.strictObject({ op: z.literal("ask"), access, ...message }),
  z.strictObject({
    op: z.literal("decide"),
    access,
    revision: z.number().int().positive(),
    selected: z.array(ix).max(32),
    total: z.number().int().nonnegative(),
    confirmed: z.literal(true),
  }),
  z.strictObject({ op: z.literal("start"), ...mutation }),
  z.strictObject({ op: z.literal("finishItem"), ...mutation, index: ix }),
  z.strictObject({
    op: z.literal("close"),
    ...mutation,
    summary: z.string().trim().max(500),
  }),
]);
export type Command = z.infer<typeof commands>;
type RecordBook = Workspace & { nonces: Record<string, string> };
export type Output = {
  desk?: Workspace;
  visit?: PublicVisit;
  access?: string;
  id?: string;
};
export class VisitError extends Error {
  constructor(
    message: string,
    public status = 409,
  ) {
    super(message);
  }
}
const random = () => randomBytes(16).toString("hex");
const hash = (text: string) =>
  createHash("sha256").update(text).digest("hex").slice(0, 32);
function publicVisit(v: Visit): PublicVisit {
  const { id, wish, at, quotes, messages, started, closed, done, summary } = v;
  return {
    id,
    wish,
    at,
    quotes,
    messages,
    started,
    closed,
    done,
    summary,
    revising: !!quotes.length && v.dirty,
  };
}
const deny = () =>
  new VisitError("This preview link is invalid or expired.", 404);
export type Storage = {
  read: (
    path: string,
  ) => Promise<{ data: RecordBook; etag: string } | undefined>;
  write: (path: string, data: RecordBook, etag?: string) => Promise<void>;
};
export async function transact(
  cmd: Command,
  storage: Storage,
): Promise<Output> {
  const now = new Date().toISOString();
  const address =
    "shop" in cmd
      ? hash(cmd.shop)
      : ("intake" in cmd ? cmd.intake : cmd.access).split(".")[0];
  const path = "visit-preview/v1/" + address + ".bin";
  const entry = await storage.read(path);
  if (!entry && cmd.op !== "desk") throw deny();
  const book: RecordBook = entry?.data ?? {
    intake: address + "." + random(),
    visits: [],
    nonces: {},
  };
  const desk = () => ({ intake: book.intake, visits: book.visits });
  const save = () => storage.write(path, book, entry?.etag);
  if (cmd.op === "desk") {
    if (!entry) await save();
    return { desk: desk() };
  }
  if (cmd.op === "request" || cmd.op === "create") {
    if (cmd.op === "request" && cmd.intake !== book.intake) throw deny();
    const prior = book.visits.find((v) => v.id === book.nonces[cmd.nonce]);
    if (prior) {
      if (JSON.stringify(prior.wish) !== JSON.stringify(cmd.wish))
        throw new VisitError("This request changed. Reopen the list.");
      return { id: prior.id, access: prior.access };
    }
    if (book.visits.length >= 36)
      throw new VisitError("This test workspace is full.");
    const v: Visit = {
      origin: cmd.op === "request" ? "owner" : "counter",
      id: random(),
      access: address + "." + random(),
      at: now,
      wish: cmd.wish,
      draft: newDraft(cmd.wish),
      quotes: [],
      messages: [],
      version: 0,
      dirty: true,
      done: [],
    };
    book.nonces[cmd.nonce] = v.id;
    book.visits.unshift(v);
    await save();
    return { access: v.access, id: v.id };
  }
  const v = book.visits.find((v) =>
    "access" in cmd ? v.access === cmd.access : v.id === cmd.id,
  );
  if (!v) throw deny();
  const q = latest(v);
  if (cmd.op === "open") {
    if (q && !q.viewed) {
      q.viewed = now;
      await save();
    }
    return { visit: publicVisit(v) };
  }
  if (v.closed) throw new VisitError("This visit is closed.");
  if ("version" in cmd && v.version !== cmd.version)
    throw new VisitError(
      "This visit changed. Refresh the visit and review before retrying.",
    );
  if ("revision" in cmd && cmd.revision !== (q?.number ?? 0))
    throw new VisitError(
      "The estimate has changed. Review the latest revision first.",
    );
  switch (cmd.op) {
    case "ask":
    case "reply":
      if (v.messages.length >= 80)
        throw new VisitError("The demo thread is full.");
      v.messages.push({
        from: cmd.op === "ask" ? "Customer" : "Shop",
        at: now,
        revision: cmd.revision,
        text: cmd.text,
        about: cmd.about,
      });
      break;
    case "save":
    case "publish": {
      if (v.started) throw new VisitError("In-progress work is locked.");
      v.draft = cmd.draft;
      v.dirty = true;
      if (cmd.op === "publish") {
        if (v.quotes.length >= 12)
          throw new VisitError(
            "This test visit has reached its revision limit.",
          );
        if (
          totals(cmd.draft.rows, cmd.draft).pending ||
          cmd.draft.rows.some((r) => !r.info)
        )
          throw new VisitError(
            "Complete pricing and explanations before sharing.",
          );
        if (
          v.wish.airbags === "yes" &&
          cmd.draft.rows.some((r) => r.item.build?.product === "arb-3411050")
        )
          throw new VisitError("The ARB bumper excludes trucks with airbags.");
        v.quotes.push({
          number: v.quotes.length + 1,
          issued: now,
          rows: cmd.draft.rows.map(projectRow),
          tax: cmd.draft.tax,
          taxLabor: cmd.draft.taxLabor,
        });
        v.dirty = false;
        v.done = [];
      }
      v.version++;
      break;
    }
    case "decide": {
      if (!q || q.decision || v.started || v.dirty)
        throw new VisitError(
          "A decision was recorded or the shop is revising the estimate. Check the latest status.",
        );
      const indexes = [...new Set(cmd.selected)].sort((a, b) => a - b);
      if (
        indexes.length !== cmd.selected.length ||
        indexes.some((i) => !q.rows[i])
      )
        throw new VisitError("Check your selected services.");
      const total = totals(
        indexes.map((i) => q.rows[i]),
        q,
      ).total;
      if (cmd.total !== total)
        throw new VisitError(
          "The confirmed amount must match the published prices.",
        );
      q.decision = { selected: indexes, at: now, total };
      v.version++;
      break;
    }
    case "start":
      if (!q?.decision?.selected.length || v.dirty || v.started)
        throw new VisitError("A current selection is required.");
      v.started = now;
      v.version++;
      break;
    case "finishItem":
      if (
        !v.started ||
        !q?.decision?.selected.includes(cmd.index) ||
        v.done.includes(cmd.index)
      )
        throw new VisitError("Only selected items can be completed once.");
      v.done.push(cmd.index);
      v.version++;
      break;
    case "close":
      if (
        !q?.decision ||
        v.dirty ||
        q.decision.selected.some((i) => !v.done.includes(i))
      )
        throw new VisitError("Complete each selected item first.");
      v.closed = now;
      v.summary = cmd.summary;
      v.version++;
      break;
  }
  await save();
  return "shop" in cmd ? { desk: desk() } : { visit: publicVisit(v) };
}
// A dedicated private Blob, encrypted with the branch secret. Only encrypted payloads leave this function.
export function persistent(): Storage {
  const secret =
    process.env.VERCEL_ENV === "production"
      ? process.env.VISIT_LIVE_KEY
      : process.env.VISIT_PREVIEW_KEY;
  if (!secret || !/^[0-9a-f]{64}$/.test(secret))
    throw new VisitError("Shared preview storage is unavailable.", 503);
  const key = Buffer.from(secret, "hex");
  // Read the identity representation. Compressed GET responses may include a
  // weak HTTP validator, while conditional writes require the storage ETag.
  const fetchRecord = (path: string) =>
    get(path, {
      access: "private",
      useCache: false,
      headers: { "Accept-Encoding": "identity" },
    });
  let original: Buffer | undefined;
  return {
    async read(path) {
      const data = await fetchRecord(path);
      if (!data) return;
      if (!data.stream || !data.blob.etag)
        throw new VisitError("Storage read interrupted.", 503);
      const bytes = Buffer.from(await new Response(data.stream).arrayBuffer());
      original = bytes;
      const decipher = createDecipheriv(
        "aes-256-gcm",
        key,
        bytes.subarray(0, 12),
      );
      decipher.setAAD(Buffer.from(path));
      decipher.setAuthTag(bytes.subarray(12, 28));
      return {
        data: JSON.parse(
          Buffer.concat([
            decipher.update(bytes.subarray(28)),
            decipher.final(),
          ]).toString(),
        ) as RecordBook,
        etag: data.blob.etag,
      };
    },
    async write(path, book, etag) {
      const raw = JSON.stringify(book);
      if (Buffer.byteLength(raw) > 3000000)
        throw new VisitError(
          "This preview workspace is full. Reduce the photo sizes or use another test desk.",
        );
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, iv);
      cipher.setAAD(Buffer.from(path));
      const body = Buffer.concat([cipher.update(raw), cipher.final()]);
      const encrypted = Buffer.concat([iv, cipher.getAuthTag(), body]);
      const commit = (match?: string) =>
        put(path, encrypted, {
          access: "private",
          addRandomSuffix: false,
          ttlDays: 30,
          ...(match
            ? { ifMatch: match, allowOverwrite: true }
            : { allowOverwrite: false }),
        });
      try {
        await commit(etag?.replace(/^W\//, ""));
      } catch (e) {
        if (
          !etag ||
          !original ||
          !(e instanceof Error) ||
          !/precondition|already exists/i.test(e.message)
        )
          throw e;
        // Obtain the API's canonical validator. Never retry over a different
        // record, even when another write raced between HEAD and GET.
        const meta = await head(path);
        const current = await fetchRecord(path);
        if (
          !meta.etag ||
          !current?.stream ||
          !original.equals(
            Buffer.from(await new Response(current.stream).arrayBuffer()),
          )
        )
          throw e;
        await commit(meta.etag);
      }
    },
  };
}

import { commands, persistent, transact, VisitError } from "@/visits/store";
export const runtime = "nodejs";
const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
let minute = 0,
  writes = 0;
export async function POST(req: Request) {
  if (
    process.env.VERCEL_ENV !== "production" &&
    process.env.VERCEL_ENV !== "preview" &&
    process.env.NODE_ENV !== "development"
  )
    return reply({}, 404);
  const url = new URL(req.url),
    origin =
      (process.env.VERCEL ? "https:" : url.protocol) +
      "//" +
      (req.headers.get("host") ?? url.host);
  if (
    req.headers.get("origin") !== origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return reply({}, 403);
  if (!req.body || Number(req.headers.get("content-length")) > 1700000)
    return reply({}, 413);
  let cmd;
  try {
    const reader = req.body.getReader();
    const chunks = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 1700000) {
        await reader.cancel();
        return reply({}, 413);
      }
      chunks.push(value);
    }
    cmd = commands.parse(JSON.parse(Buffer.concat(chunks).toString()));
  } catch {
    return reply(
      {
        error:
          "Check the vehicle, notes and line amounts. Use no more than 32 distinct items.",
      },
      400,
    );
  }
  try {
    if (cmd.op !== "desk" && cmd.op !== "open") {
      const now = Math.floor(Date.now() / 60000);
      if (now !== minute) {
        minute = now;
        writes = 0;
      }
      if (++writes > 80)
        return reply(
          { error: "The demo is busy. Try again in a minute." },
          429,
        );
    }
    try {
      return reply(await transact(cmd, persistent()));
    } catch (e) {
      // Two tabs may stamp the first view simultaneously. Read the latest
      // record once. Never replay a customer decision or shop mutation.
      if (
        cmd.op === "open" &&
        e instanceof Error &&
        /precondition|already exists/i.test(e.message)
      )
        return reply(await transact(cmd, persistent()));
      throw e;
    }
  } catch (e) {
    if (e instanceof VisitError) return reply({ error: e.message }, e.status);
    if (e instanceof Error && /precondition|already exists/i.test(e.message))
      return reply({ error: "The visit changed. Refresh and retry." }, 409);
    console.warn(
      "Visit storage unavailable",
      e instanceof Error ? e.name : "unavailable",
    );
    return reply(
      { error: "The visit could not sync. Retry in a moment." },
      503,
    );
  }
}

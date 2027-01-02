import { answer, query } from "@/lib/jess";
export const maxDuration = 30;
// Bound paid lookups per instance and caller. Retain counts for one minute only.
const usage = new Map<string, number>();
let minute = 0,
  requests = 0;
export async function POST(req: Request) {
  const error = (status: number) => new Response(null, { status });

  const origin = req.headers.get("origin");
  // Next can report localhost in req.url even when served on a preview alias.
  const url = new URL(req.url);
  const protocol = process.env.VERCEL ? "https:" : url.protocol;
  const host = req.headers.get("host") ?? url.host;
  if (
    !origin ||
    protocol + "//" + host !== origin ||
    !/^application\/json(?:;|$)/i.test(req.headers.get("content-type") ?? "")
  )
    return error(403);
  if (!req.body || Number(req.headers.get("content-length")) > 6000)
    return error(413);
  const tick = Math.floor(Date.now() / 60000);
  if (minute !== tick) {
    minute = tick;
    usage.clear();
    requests = 0;
  }
  if (++requests > 40) return error(429);
  const client =
    req.headers.get("x-vercel-forwarded-for") ??
    req.headers.get("x-real-ip") ??
    "local";
  const count = (usage.get(client) ?? 0) + 1;
  usage.set(client, count);
  let input;
  try {
    const reader = req.body.getReader(),
      decoder = new TextDecoder();
    let bytes = 0,
      raw = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > 6000) {
        await reader.cancel();
        return error(413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    input = query.parse(JSON.parse(raw + decoder.decode()));
  } catch {
    return error(400);
  }
  const result = await answer(
    input,
    count <= 12 ? process.env.JESS_OPENAI_API_KEY : undefined,
  );
  return Response.json(
    { ...result, engine: undefined },
    {
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}

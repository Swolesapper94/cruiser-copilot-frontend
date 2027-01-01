import { answer, query } from "@/lib/jess";
export const maxDuration = 15;
// Supplemental per-instance throttle for the protected preview. No persistent chat logs.
let minute = 0,
  requests = 0;
export async function POST(req: Request) {
  const error = (status: number) => new Response(null, { status });
  if (process.env.VERCEL_ENV === "production") return error(404);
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
    requests = 0;
  }
  if (++requests > 40) return error(429);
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
  return Response.json(await answer(input, process.env.JESS_OPENAI_API_KEY), {
    headers: { "Cache-Control": "private, no-store" },
  });
}

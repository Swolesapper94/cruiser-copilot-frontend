// One foreground command for a production preview with the sibling API.
// The browser always uses the Next.js same-origin /api rewrite.
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const frontend = fileURLToPath(new URL("../", import.meta.url));
const backend = resolve(
  frontend,
  process.env.CRUISER_BACKEND_DIR || "../cruiser-copilot-backend",
);
const next = resolve(frontend, "node_modules/next/dist/bin/next");
const api = resolve(backend, "src/server.ts");
if (![next, api, resolve(frontend, ".next/BUILD_ID")].every(existsSync)) {
  throw new Error(
    "Install both apps and run npm run build:preview first. Check CRUISER_BACKEND_DIR.",
  );
}
const children = new Set();
let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill("SIGTERM");
}
function start(cwd, args, settings) {
  const child = spawn(process.execPath, args, {
    cwd,
    stdio: "inherit",
    env: { ...process.env, ...settings },
  });
  children.add(child);
  child.on("error", (error) => {
    console.error(error);
    stop(1);
  });
  child.on("exit", (code) => {
    children.delete(child);
    stop(code ?? 1);
  });
}
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => stop(0));
start(backend, ["--import", "tsx", api], { PORT: "4000", HOST: "127.0.0.1" });
// Wait for the API before opening the preview port. Otherwise the very
// first assembly request after wake can race the TypeScript server.
const deadline = Date.now() + 30_000;
while (!stopping) {
  try {
    const response = await fetch("http://127.0.0.1:4000/health", {
      signal: AbortSignal.timeout(1000),
    });
    if (response.ok && (await response.json()).ok) break;
  } catch {
    // Connection refused is expected during startup.
  }
  if (Date.now() >= deadline) {
    console.error("The backend did not become healthy on port 4000.");
    stop(1);
    break;
  }
  await wait(150);
}
if (!stopping)
  start(frontend, [next, "start", "-H", "0.0.0.0", "-p", "3000"], {
    NEXT_PUBLIC_API_BASE_URL: "",
  });

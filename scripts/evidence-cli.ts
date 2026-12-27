import { createSnapshot, verifySnapshot } from "./evidence";

async function main() {
  if (process.env.CI || process.env.VERCEL) throw Error();
  const [action, ...args] = process.argv.slice(2);
  if (action === "verify" && (args.length === 1 || args.length === 2)) {
    return verifySnapshot(args[0], args[1]);
  }
  if (action === "freeze" && args.length === 3) {
    return createSnapshot(args[0], args[1], args[2]);
  }
  throw Error();
}

main().then((result) => {
  console.log("Integrity verified for", result.names.length, "files");
  console.log("SHA-256 of inventory", result.digest);
  console.log("Technical acceptance requires check:private.");
}).catch(() => {
  console.error("Snapshot unavailable or invalid. Check release, file set and pin locally.");
  process.exitCode = 1;
});

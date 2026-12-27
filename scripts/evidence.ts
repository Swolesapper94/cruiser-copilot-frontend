// Private, local files only. Content integrity is independent of technical
// approval. The version label is descriptive, the checksum pins the contents.
import { createHash } from "node:crypto";
import { constants, createReadStream } from "node:fs";
import { chmod, copyFile, lstat, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";

const roles = new Set([
  "owner.html", "owner.cruiser.json", "engine.pdf", "chassis.pdf",
  "illustrated-parts.pdf", "transmission.pdf", "atlas.json",
  "review.cruiser-atlas.json", "Review_baseline.json",
  "fuel-specs.json", "pump-review.json",
]);
const sha = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");

async function folder(path: string) {
  if (!(await lstat(path)).isDirectory()) throw Error("Expected a regular folder");
  return (await readdir(path)).sort();
}

async function inventory(directory: string) {
  const names = await folder(directory);
  if (!names.length || (names.includes("owner.html") && names.includes("owner.cruiser.json")))
    throw Error("Empty or ambiguous selection");
  const hashes: string[] = [];
  for (const name of names) {
    if (!roles.has(name)) throw Error("Unexpected evidence name");
    const path = join(directory, name);
    const info = await lstat(path);
    if (!info.isFile() || info.size === 0) throw Error("Invalid input");
    const hash = createHash("sha256");
    for await (const bytes of createReadStream(path)) hash.update(bytes);
    hashes.push(hash.digest("hex") + "  " + name + "\n");
  }
  const manifest = hashes.join("");
  return { names, manifest, digest: sha(manifest) };
}

export async function verifySnapshot(root: string, pin?: string) {
  const path = resolve(root);
  const direct = /^files-[0-9a-f]{64}$/.test(basename(path));
  const matches = direct ? [basename(path)] : (await folder(path)).filter((n) => n.startsWith("files-"));
  if (matches.length !== 1) throw Error("One release required");
  const directory = direct ? path : join(path, matches[0]);
  const result = await inventory(directory);
  if (matches[0] !== "files-" + result.digest || (pin !== undefined && result.digest !== pin))
    throw Error("Content mismatch");
  if (!direct && (await folder(path)).includes("SHA256SUMS")) {
    const sums = join(path,"SHA256SUMS");
    const stat = await lstat(sums);
    if (!stat.isFile() || stat.size > 4096 || await readFile(sums,"utf8") !== result.manifest)
      throw Error("Manifest mismatch");
  }
  return { ...result, directory };
}

// Do not merge evidence paths from the workstation with a selected release.
export function replayInputs(snapshot: Awaited<ReturnType<typeof verifySnapshot>>) {
  const file = (name: string) => snapshot.names.includes(name)
    ? join(snapshot.directory, name) : undefined;
  return {
    P: file("owner.html") ?? file("owner.cruiser.json"),
    A: file("atlas.json"),
    CATALOG_REVIEW: file("review.cruiser-atlas.json"),
    W: file("Review_baseline.json") ? snapshot.directory : undefined,
    CRUISER_FUEL_REVIEW: file("fuel-specs.json"),
    PUMP_REVIEW: file("pump-review.json"),
    CRUISER_ENGINE_PDF: file("engine.pdf"),
    CRUISER_CHASSIS_PDF: file("chassis.pdf"),
  };
}

export async function createSnapshot(version: string, source: string, parent: string) {
  if (!/^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version))
    throw Error("Expected a version label");
  const before = await inventory(source);
  await folder(parent);
  const root = join(parent, version);
  await mkdir(root, { mode: 0o700 }); // no overwrites, even on retry
  const sub = join(root, "files-" + before.digest);
  await mkdir(sub, { mode: 0o700 });
  for (const name of before.names) {
    const to = join(sub, name);
    await copyFile(join(source, name), to, constants.COPYFILE_EXCL);
    await chmod(to, 0o600);
  }
  await writeFile(join(root, "SHA256SUMS"), before.manifest, {flag:"wx",mode:0o600});
  return verifySnapshot(root, before.digest);
}

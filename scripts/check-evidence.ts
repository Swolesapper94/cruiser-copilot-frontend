import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rename, rm, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createSnapshot, replayInputs, verifySnapshot } from "./evidence";

async function test() {
  // Create our own temporary fixtures. Never probe environment-supplied files.
  const home = await mkdtemp(join(process.cwd(),"out","test-evidence-"));
  const source = join(home,"staging");
  const root = join(home,"v1.0.0");
  try {
    await mkdir(source);
    await assert.rejects(createSnapshot("v1.0.0",source,home));
    await writeFile(join(source,"engine.pdf"),"abc");
    await assert.rejects(createSnapshot("../v1.0.0",source,home));
    const first = await createSnapshot("v1.0.0",source,home);
    assert.equal(first.digest,"12a00b3517ceab1a46f92e5c45eeca8ff948fef73d9b89fd90694e412e0751ee");
    assert.equal(first.manifest,await readFile(join(root,"SHA256SUMS"),"utf8"));
    await assert.rejects(createSnapshot("v1.0.0",source,home));
    await assert.rejects(verifySnapshot(root,"0".repeat(64)));
    const inputs = replayInputs(await verifySnapshot(first.directory,first.digest));
    assert.equal(inputs.CRUISER_ENGINE_PDF,join(first.directory,"engine.pdf"));
    assert.equal(inputs.A,undefined);
    const environment = Object.assign({P:"old",W:"old",CRUISER_FUEL_REVIEW:"old"},inputs);
    assert.equal(environment.P,undefined);
    assert.equal(environment.W,undefined);
    assert.equal(environment.CRUISER_FUEL_REVIEW,undefined);
    await writeFile(join(source,"engine.pdf"),"changed");
    await verifySnapshot(root);
    await writeFile(join(root,"SHA256SUMS"),"changed");
    await assert.rejects(verifySnapshot(root));
    await writeFile(join(root,"SHA256SUMS"),first.manifest);
    await writeFile(join(first.directory,"engine.pdf"),"abd");
    await assert.rejects(verifySnapshot(root));
    for (const name of ["atlas.json","owner.html","review.cruiser-atlas.json","Review_baseline.json",
      "fuel-specs.json","pump-review.json","chassis.pdf","illustrated-parts.pdf","transmission.pdf"])
      await writeFile(join(source,name),"fixture");
    const second=await createSnapshot("v1.1.0",source,home);
    assert(second.digest!==first.digest);
    const all = replayInputs(second);
    assert.equal(second.names.length,10);
    assert(Object.values(all).every((value)=>value?.startsWith(second.directory)));
    await writeFile(join(source,"owner.cruiser.json"),"duplicate");
    await assert.rejects(createSnapshot("v1.2.0",source,home));
    await rm(join(source,"owner.cruiser.json"));
    await writeFile(join(source,"unrelated.txt"),"irrelevant");
    await assert.rejects(createSnapshot("v1.2.0",source,home));
    const parts = join(second.directory,"illustrated-parts.pdf");
    await rename(parts,join(home,"spare"));
    await assert.rejects(verifySnapshot(second.directory));
    if (process.platform !== "win32") {
      await symlink(join(home,"spare"),parts);
      await assert.rejects(verifySnapshot(second.directory));
    }
    console.log("PASS portable evidence integrity, role isolation, missing files and version protection");
  } finally {
    await rm(home,{recursive:true,force:true});
  }
}
void test();

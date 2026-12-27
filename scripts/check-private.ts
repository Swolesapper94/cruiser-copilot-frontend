// Optional local replay. No Drive credentials, production API or remote writes.
// Child output may contain fixture values. Return only the name and outcome.
import { spawnSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { readOwnerInput } from "./privateSources";
import { replayInputs, verifySnapshot } from "./evidence";
import { readEdition } from "../src/components/garage/catalogReview";
import { referenceIndex } from "../src/components/garage/referenceIndex";

async function run() {
  if (process.env.CI || process.env.VERCEL || !process.env.npm_execpath) {
    console.error("Run through npm on a private workstation.");
    process.exitCode = 1;
    return;
  }
  const args = process.argv.slice(2);
  const paths: NodeJS.ProcessEnv = { ...process.env };
  if (args.length) {
    try {
      if (args.length > 2 || !args[0]) throw Error();
      const release = await verifySnapshot(args[0], args[1]);
      Object.assign(paths, replayInputs(release));
      console.log("PASS snapshot integrity", release.names.length, "files");
    } catch {
      console.error("FAIL release integrity. No evidence was parsed.");
      process.exitCode = 1;
      return;
    }
  }
  const backend = paths.B ? resolve(paths.B) : resolve("../cruiser-copilot-backend");
  paths.B = backend;
  const folder = args.length ? undefined : join(backend, "data/manuals");
  const available = (path?:string) => {
    try {
      if (!path) return false;
      const file = statSync(path);
      return file.isFile() && file.size > 0;
    } catch { return false; }
  };
  function report(title:string, status:"PASS"|"FAIL"|"MISSING"|"BLOCKED") {
    console.log(status, title);
    if (status !== "PASS") process.exitCode = 1;
  }
  async function check<T>(title:string, path:string|undefined, read:(p:string)=>T|Promise<T>) {
    if (!path || !available(path)) { report(title,"MISSING"); return; }
    try {
      const result = await read(path);
      report(title,"PASS");
      return result;
    } catch { report(title,"FAIL"); }
  }
  const parse = (p:string) => JSON.parse(readFileSync(p,"utf8"));
  const owner = await check("P · owner record schema",paths.P,p=>readOwnerInput(readFileSync(p,"utf8")));
  const atlas = await check("A · atlas schema",paths.A,p=>referenceIndex.parse(parse(p)));
  const bound = !!owner && !!atlas && owner.id === atlas.vehicle;
  report("Owner and atlas identity", !owner || !atlas ? "BLOCKED" : bound ? "PASS" : "FAIL");
  const edition = paths.CATALOG_REVIEW;
  let trusted = false;
  if (!available(edition)) report("CATALOG_REVIEW · reviewed edition","MISSING");
  else if (!owner) report("Reviewed edition and owner binding","BLOCKED");
  else {
    trusted = !!await check("Reviewed edition digest and owner binding",edition,
      p=>readEdition(Uint8Array.from(readFileSync(p)).buffer,owner.id));
  }
  const benchmark = await check("W · original benchmark structure",paths.W && join(paths.W,"Review_baseline.json"), p=>{
    const b = parse(p).benchmark;
    if (!b?.unfiltered || !b.january || !b.archived) throw Error();
    return true;
  });
  const fuel = await check("Reviewed fuel file structure",paths.CRUISER_FUEL_REVIEW || (folder && join(folder,"fuel-specs.json")),p=>{
    const facts = parse(p).fuel.facts;
    if (!Array.isArray(facts) || !facts.length) throw Error();
    return true;
  });
  function child(title:string, ready:boolean, args:string[], cwd = process.cwd(), more = {}) {
    if (!ready) { report(title,"BLOCKED"); return; }
    const result=spawnSync(process.execPath,[process.env.npm_execpath!,...args],{
      cwd,env:{...paths,...more},stdio:"ignore",timeout:180000,
    });
    report(title,result.status===0 ? "PASS":"FAIL");
  }
  child("January catalog and service replay",!!(bound && trusted && benchmark && fuel),["run","check:catalog"]);
  const pump = available(paths.PUMP_REVIEW);
  if (!pump) report("PUMP_REVIEW · reviewed bench edition","MISSING");
  child("Private pump bench",pump,["run","check:bench"]);
  const engine = paths.CRUISER_ENGINE_PDF || (folder && join(folder,"engine.pdf"));
  const chassis = paths.CRUISER_CHASSIS_PDF || (folder && join(folder,"chassis.pdf"));
  if (!available(engine)) report("Engine PDF","MISSING");
  if (!available(chassis)) report("Chassis PDF","MISSING");
  const workshop = join(backend,"src/lib/knowledge/workshop.test.ts");
  const paired = available(workshop) &&
    parse(join(backend,"package.json")).name === "@cruiser-copilot/backend";
  if (!paired) report("B · companion backend tests","MISSING");
  child("Private manual stream replay",paired && available(engine) && available(chassis),
    ["test","--","src/lib/knowledge/workshop.test.ts"],backend,{
      CRUISER_ENGINE_PDF: engine && resolve(engine),
      CRUISER_CHASSIS_PDF: chassis && resolve(chassis),
    });
  if (process.exitCode) console.error("Incomplete private acceptance. See docs/JANUARY_ACCEPTANCE.md.");
}
void run().catch(()=>{ console.error("Local verification could not finish."); process.exitCode=1; });

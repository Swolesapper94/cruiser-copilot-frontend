// Run as two clean client processes. No network, browser profile or real tokens.
import assert from "node:assert/strict";
import { api, API_CONTRACT_VERSION } from "../src/lib/client/api";
import { sessionHistory } from "../src/lib/client/session-history";

async function check(signed: boolean) {
  process.env.NEXT_PUBLIC_API_BASE_URL = "";
  const memory = new Map<string, string>();
  Object.assign(globalThis, { window: {
    localStorage: {
      getItem: (k:string) => memory.get(k) ?? null,
      setItem: (k:string, v:string) => memory.set(k, v),
      removeItem: (k:string) => memory.delete(k),
    },
    dispatchEvent: () => true,
  } });
  const session = { id:"example", vehicle:{id:"demo",series:"80",engineCode:"1HD-T"},
    complaint:"Synthetic", stage:"vehicle", updatedAt:"2026-01-01" };
  const token = "synthetic-only";
  let reply: unknown, status = 200;
  globalThis.fetch = async (url, init) => {
    if (url === "/api/garage") return Response.json(signed ?
      {signedIn:true, fleet:{trucks:[]}, until:1, version:"sample", history:[]} :
      {signedIn:false});
    if (String(url).includes("/library") || String(url).includes("/assemblies/"))
      return Response.json({}, {status:404});
    const headers = new Headers(init?.headers);
    assert.equal(headers.get("X-Cruiser-Garage"), signed ? "1" : null);
    assert.equal(headers.get("authorization"), signed || init?.method === "POST" ? null : "Bearer " + token);
    return status === 204 ? new Response(null, {status}) : Response.json(reply,{status});
  };

  assert.equal(API_CONTRACT_VERSION, "2026-09-06");
  reply = {session, contractVersion:"incompatible"};
  await assert.rejects(api.createSession(), {message:"api_contract_mismatch",status:502});
  assert.equal(sessionHistory().length,0);
  assert.equal(memory.size,0);
  if (!signed) {
    reply = {session};
    await assert.rejects(api.createSession(), {message:"session_token_missing",status:502});
  }
  reply = {session, contractVersion:API_CONTRACT_VERSION,
    ...(signed ? {accountCase:true} : {sessionAccessToken:token})};
  await api.createSession();
  assert.equal(memory.has("cruiser-copilot:session:example"), !signed);
  assert.equal(memory.has("cruiser-copilot:history"), !signed);
  reply = {session:{...session,complaint:"Unversioned"}};
  await api.getSession(session.id);
  assert.equal(sessionHistory()[0].complaint,"Unversioned");
  reply = {session, contractVersion:"newer"};
  await assert.rejects(api.getSession(session.id), {message:"api_contract_mismatch"});
  await assert.rejects(api.getProcedure("sample",session.id), {message:"api_contract_mismatch"});
  assert.equal(sessionHistory()[0].complaint,"Unversioned");
  reply = {procedure:{id:"sample"}, completedStepIds:[], specificationLocked:true};
  assert.equal((await api.getProcedure("sample",session.id)).specificationLocked,true);
  status = 409;
  reply = {error:{code:"procedure_step_blocked"}};
  await assert.rejects(api.getProcedure("sample",session.id),{message:"procedure_step_blocked",status:409});
  status = 204;
  await api.deleteSession(session.id);
  assert.deepEqual(sessionHistory(), []);
  assert.equal(memory.has("cruiser-copilot:session:example"),false);
  if (signed) assert.equal(memory.size,0);
  console.log("Diagnostic transport passed", signed ? "account" : "guest");
}
void check(process.argv.includes("--account"));

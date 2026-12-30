import { accountSnapshot, refreshAccount } from "@/lib/client/account";
import { api } from "@/lib/client/api";
import type { Garage } from "./useGarage";
import { diagnosticProfile } from "./diagnosticContext";

// Re-read the private fleet before a new case. Never attach an old selection
// to a different truck, or continue as a guest when account access changes.
export async function startGarageCase(
  garage: Garage,
  complaint: string,
  confirmed: boolean,
  answers: [string, string][] = [],
) {
  const truck = garage.record;
  const until = accountSnapshot().until;
  if (
    !garage.privateCase ||
    !truck ||
    garage.error ||
    (truck.engine ? truck.engine.toUpperCase() !== "1HD-T" : !confirmed)
  )
    throw Error("Verify the Garage vehicle and engine.");
  function assertScope() {
    const a = accountSnapshot();
    if (
      a.phase !== "signed" ||
      a.preview ||
      a.offline ||
      a.until <= Date.now() ||
      !garage.matchesSnapshot() ||
      a.sync !== "saved"
    )
      throw Error("Garage changed. Check the active truck and retry.");
  }
  assertScope();
  await refreshAccount();
  assertScope();
  const { fields } = diagnosticProfile(truck);
  const { session, accountCase } = await api.createSession(complaint);
  assertScope();
  if (!accountCase) throw Error("Private case unavailable.");
  const id = session.id;
  await api.patchVehicle(id, {
    manufacturer: "Toyota",
    modelName: "Land Cruiser",
    series: "80",
    engineCode: "1HD-T",
    ...fields,
  });
  for (const [question, value] of answers) {
    assertScope();
    await api.answer(id, question, value);
  }
  assertScope();
  await garage.link(session.vehicle.id);
  const saved = accountSnapshot();
  if (
    saved.phase !== "signed" ||
    saved.preview ||
    saved.until !== until ||
    saved.sync !== "saved" ||
    saved.until <= Date.now() ||
    JSON.parse(saved.fleet).cases[session.vehicle.id] !== truck.id
  )
    throw Error("Case link unconfirmed.");
  return session;
}

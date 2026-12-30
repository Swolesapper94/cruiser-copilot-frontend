"use client";
import { useMemo, useSyncExternalStore } from "react";
import { useAccount, saveFleet, accountSnapshot } from "../../lib/client/account";
import { z } from "zod";
import { plateCode, recordSchema, type TruckRecord } from "./record";
import type { Vehicle } from "../../types";

const storage = z
  .strictObject({
    active: z.string(),
    trucks: z.array(recordSchema).max(50),
    cases: z.record(z.string().regex(/^[\w-]{1,100}$/), z.string()),
  })
  .refine((s) => new Set(s.trucks.map((r) => r.id)).size === s.trucks.length);
type Fleet = z.infer<typeof storage>;
const update = "cruiser-record-change";
function subscribe(fn: () => void) {
  window.addEventListener("storage", fn);
  window.addEventListener(update, fn);
  return () => {
    window.removeEventListener("storage", fn);
    window.removeEventListener(update, fn);
  };
}
const memory = new Map<string, string>();
function read(key: string) {
  if (memory.has(key)) return memory.get(key)!;
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}
export function compatible(r: TruckRecord, vehicle: Vehicle) {
  const codes = [vehicle.modelCode, vehicle.chassisCode]
    .map(plateCode)
    .filter(Boolean);
  const model = plateCode(r.model);
  return (
    (vehicle.series === "unknown" || vehicle.series === "80") &&
    (!vehicle.frameFamily || vehicle.frameFamily === r.family) &&
    codes.every(
      (code) =>
        code?.startsWith(r.family) &&
        (!model ||
          code === r.family ||
          code === model ||
          code === model.split("-")[0]),
    ) &&
    (!r.engine ||
      vehicle.engineCode === "unknown" ||
      vehicle.engineCode === r.engine.toUpperCase())
  );
}
// A browser explicitly associates private records with a case vehicle UUID.
// A shared name, model, year or frame prefix never joins two histories.
function decode(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
export function useGarage(seed?: TruckRecord, vehicle?: Vehicle) {
  const key = "cruiser-copilot:garage:v1" + (seed ? ":" + seed.id : "");
  const account = useAccount();
  const cloud = !seed && account.phase === "signed";
  const blocked =
    !seed &&
    (typeof window === "undefined" || window.location.protocol !== "file:") &&
    ["loading", "error"].includes(account.phase);
  const local = useSyncExternalStore(
    subscribe,
    () => (cloud || blocked ? "" : read(key)),
    () => "",
  );
  const snap = cloud ? account.fleet : local;
  const initial = useMemo<Fleet>(
    () => ({ active: seed?.id ?? "", trucks: seed ? [seed] : [], cases: {} }),
    [seed],
  );
  const parsed = useMemo(
    () => (snap ? storage.safeParse(decode(snap)) : null),
    [snap],
  );
  const error = parsed && !parsed.success;
  const state = parsed?.data ?? initial;
  const activeId = vehicle ? state.cases[vehicle.id] : state.active;
  const record = state.trucks.find(
    (r) => r.id === activeId && (!vehicle || compatible(r, vehicle)),
  );
  function save(next: Fleet) {
    if (error) throw Error("Unreadable vehicle records. No data replaced.");
    if (blocked) throw Error("Wait for garage access and try again.");
    if (cloud) return saveFleet(JSON.stringify(storage.parse(next)), snap);
    if (read(key) !== snap)
      throw Error("The garage changed in another tab. Reopen and retry.");
    const data = JSON.stringify(storage.parse(next));
    try {
      localStorage.setItem(key, data);
      memory.delete(key);
    } catch {
      memory.set(key, data);
    }
    window.dispatchEvent(new Event(update));
  }
  function activate(id: string, trucks = state.trucks) {
    if (
      id &&
      !trucks.some((r) => r.id === id && (!vehicle || compatible(r, vehicle)))
    )
      throw Error("Vehicle mismatch");
    save({
      trucks,
      active: vehicle ? state.active : id,
      cases: vehicle ? { ...state.cases, [vehicle.id]: id } : state.cases,
    });
  }
  function put(raw: unknown, editing = false) {
    const r = recordSchema.parse(raw);
    const existing = state.trucks.find((t) => t.id === r.id);
    if (existing && (!editing || existing.id !== record?.id))
      throw Error(
        "Already imported. Select the existing truck to keep your edits.",
      );

    activate(r.id, [r, ...state.trucks.filter((t) => t.id !== r.id)]);
  }
  function remove(id: string) {
    save({
      active: id === state.active ? "" : state.active,
      trucks: state.trucks.filter((t) => t.id !== id),
      cases: Object.fromEntries(
        Object.entries(state.cases).filter(([, v]) => v !== id),
      ),
    });
  }
  function link(id: string) {
    if (account.preview) return; // Practice cases never attach to the recovered record.
    if (record) return save({ ...state, cases: { ...state.cases, [id]: record.id } });
  }
  return {
    state,
    record,
    activate,
    put,
    remove,
    link,
    vehicle,
    error,
    cloud,
    privateCase: cloud && !account.preview,
    matchesSnapshot: () => {
      const latest = accountSnapshot();
      return cloud && latest.fleet === snap && latest.version === account.version &&
        latest.until === account.until;
    },
    blocked,
    loading: blocked && account.phase === "loading",
    library:
      cloud && record && account.library?.photos.vehicle === record.id
        ? account.library
        : undefined,
    sync: account.sync,
    temporary: !cloud && memory.has(key),
  };
}
export type Garage = ReturnType<typeof useGarage>;

"use client";
import { useSyncExternalStore } from "react";
import { readPrivateKit } from "../../components/records/privateKit";
import type { TruckRecord } from "../../components/records/record";
import { readEdition, type Edition } from "../../components/garage/catalogReview";
import type { PumpReference } from "../../types/pump";

// No private response, password or session credential goes into web storage.
type Library = ReturnType<typeof readPrivateKit>;
type State = {
  phase: "loading" | "guest" | "signed" | "error";
  fleet: string;
  version: string;
  history: string;
  until: number;
  sync: "saved" | "saving" | "failed" | "conflict";
  preview?: boolean;
  edition?: Edition;
  library?: Library;
  libraryError?: boolean;
  offline?: boolean;
};
const initial: State = {
  phase: "loading",
  fleet: "",
  history: "[]",
  version: "",
  until: 0,
  sync: "saved",
};
let state = initial;
const listeners = new Set<() => void>();
export const accountSnapshot = () => state;
export function subscribeAccount(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function useAccount() {
  return useSyncExternalStore(subscribeAccount, accountSnapshot, () => initial);
}
function set(changes: Partial<State>) {
  state = { ...state, ...changes };
  listeners.forEach((fn) => fn());
}
export function updateHistory(history: string) {
  if (state.phase === "signed") set({ history });
}
const endpoint = "/api/garage";
const base = {
  cache: "no-store",
  credentials: "same-origin",
  redirect: "error",
} as const;
export function submitAccount(
  path: "login" | "logout" | "fleet",
  body: unknown,
) {
  return fetch(endpoint + "/" + path, {
    ...base,
    method: path === "fleet" ? "PUT" : "POST",
    headers: { "Content-Type": "application/json", "X-Cruiser-Garage": "1" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25000),
  });
}
async function json(path: string) {
  const response = await fetch(path, {
    ...base,
    signal: AbortSignal.timeout(18000),
  });
  if (!response.ok) throw Error("Unavailable");
  return response.json();
}
export async function confirmLogin() {
  return (await json(endpoint)).signedIn === true;
}
export function leaveGarage() {
  document.documentElement.style.visibility = "hidden";
  window.location.replace("/");
}
let libraryPending = false;
async function loadLibrary(trucks: TruckRecord[]) {
  if (libraryPending) return;
  libraryPending = true;
  try {
    const [data, pump] = await Promise.all([
      json(endpoint + "/library"),
      json("/api/assemblies/1hd-t/injection-pump") as Promise<PumpReference>,
    ]);
    const record = trucks.find((t) => t.id === data.photos.vehicle);
    if (!record || state.phase !== "signed") return;
    if (!pump.diagnostics) throw Error("Missing graph");
    const library = readPrivateKit(
      {
        version: "cruiser.private.1",
        record,
        photos: data.photos,
        reference: data.reference,
      },
      pump.diagnostics,
      true,
    );
    set({ library, libraryError: false });
    if (state.preview) {
      const response = await fetch(endpoint + "/review", { ...base, signal: AbortSignal.timeout(60000) });
      if (!response.ok) throw Error("Review unavailable");
      const edition = await readEdition(await response.arrayBuffer(), record.id);
      if (state.preview && state.library === library) set({ edition });
    }
  } catch {
    set({ libraryError: true });
  } finally {
    libraryPending = false;
  }
}
let pending: Promise<void> | undefined;
async function refresh() {
  // A separate-origin development API can only run guest cases.
  if (process.env.NEXT_PUBLIC_API_BASE_URL !== "") {
    set({ phase: "guest" });
    return;
  }
  const previous = state;
  try {
    const data = await json(endpoint);
    if (data.signedIn === false) {
      if (state.phase === "signed") return leaveGarage();
      set({ phase: "guest" });
      return;
    }
    if (
      data.signedIn !== true ||
      !data.version ||
      !data.until ||
      !Array.isArray(data.history) ||
      !Array.isArray(data.fleet?.trucks)
    )
      throw Error("Invalid account");
    if (state.phase === "guest") return leaveGarage();
    // A delayed refresh cannot replace a local edit or a newer write.
    if (
      state.sync === "saved" &&
      previous.sync === "saved" &&
      state.version === previous.version
    ) {
      set({
        phase: "signed",
        preview: data.preview === true,
        until: data.until,
        version: data.version,
        offline: false,
        fleet: JSON.stringify(data.fleet),
        history:
          state.history === previous.history
            ? JSON.stringify(data.history)
            : state.history,
      });
    }
    if (!state.library) void loadLibrary(data.fleet.trucks);
  } catch {
    if (state.phase === "signed") set({ offline: true });
    else if (state.phase !== "guest") set({ phase: "error" });
  }
}
export function refreshAccount() {
  return (pending ??= refresh().finally(() => {
    pending = undefined;
  }));
}
export async function usingAccount() {
  if (state.phase === "loading" || state.phase === "error")
    await refreshAccount();
  if (state.phase === "error") throw Error("Could not verify sign-in.");
  return state.phase === "signed" && !state.preview;
}
async function flush() {
  if (state.sync === "saving" || state.phase !== "signed") return;
  set({ sync: "saving" });
  try {
    while (true) {
      const { fleet, version } = state;
      const result = await submitAccount("fleet", {
        fleet: JSON.parse(fleet),
        version,
      });
      if (result.status === 401) return leaveGarage();
      if (result.status === 409) {
        // The first write may have arrived even if the response was lost.
        const latest = await json(endpoint);
        if (JSON.stringify(latest.fleet) !== fleet) {
          set({ sync: "conflict" });
          return;
        }
        set({ version: latest.version });
      } else {
        if (!result.ok) throw Error("Save failed");
        set({ version: (await result.json()).version });
      }
      if (fleet === state.fleet) break;
    }
    set({ sync: "saved", offline: false });
  } catch {
    set({ sync: "failed" });
  }
}
export function retrySave() {
  if (state.sync === "failed") void flush();
}
export function saveFleet(fleet: string, previous: string) {
  if (state.preview) throw Error("Read-only preview. No vehicle records were saved.");
  if (
    state.phase !== "signed" ||
    state.fleet !== previous ||
    state.sync === "conflict"
  )
    throw Error("Garage changed. Reopen the latest version before editing.");
  if (fleet === previous) return;
  if (new Blob([fleet]).size > 1900000)
    throw Error("Garage too large. Export a backup before editing.");
  set({ fleet });
  return flush();
}

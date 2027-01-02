import type { Command, Output } from "./store";
import { requestSchema, type Wish, titleOf } from "./model";
export const fresh = () => crypto.randomUUID().replaceAll("-", "");
const key = "cruiser.visit.preview.desk.v1";
export function operator() {
  const prev = localStorage.getItem(key);
  if (prev && /^[a-f0-9]{32}$/.test(prev)) return prev;
  const next = fresh();
  localStorage.setItem(key, next);
  return next;
}
export const customerURL = (access: string) =>
  location.origin + "/customer/estimate#" + access;
export const intakeURL = (intake: string) =>
  location.origin + "/?visit=project#inbox=" + intake;
export async function call(request: Command): Promise<Output> {
  const r = await fetch("/visits/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    cache: "no-store",
    signal: AbortSignal.timeout(17000),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok || !data)
    throw new Error(
      data?.error ??
        "Cannot sync this preview. Check your connection and try again.",
    );
  if (request.op !== "desk" && request.op !== "open") notifyVisits();
  return data;
}
// Refresh on return from a different role, and notify open tabs without sharing
// visit tokens, customer details or shop credentials between windows.
const updateKey = "cruiser.visit.refresh";
export function notifyVisits() {
  try {
    localStorage.setItem(updateKey, fresh());
  } catch {}
}
export function watchVisits(refresh: () => Promise<void>) {
  const sync = () => {
    if (!document.hidden) void refresh();
  };
  const storage = (e: StorageEvent) => {
    if (e.key === updateKey) sync();
  };
  window.addEventListener("storage", storage);
  document.addEventListener("visibilitychange", sync);
  const timer = setInterval(sync, 12000);
  return () => {
    window.removeEventListener("storage", storage);
    document.removeEventListener("visibilitychange", sync);
    clearInterval(timer);
  };
}
export function download(w: Wish) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(requestSchema.parse(w), null, 2)], {
      type: "application/json",
    }),
  );
  a.download =
    "Cruiser-Project-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export async function importList(file: File) {
  if (file.size > 120000)
    throw new Error("Choose a Cruiser project file under 120 KB.");
  try {
    return requestSchema.parse(JSON.parse(await file.text()));
  } catch {
    throw new Error("Choose a valid Cruiser project JSON file.");
  }
}
export function requestText(w: Wish) {
  const wish = requestSchema.parse(w);
  return [
    "Service request · " + wish.label,
    wish.vehicle + " · Airbags " + wish.airbags,
    "",
    ...wish.items.map(
      (item, index) =>
        index +
        1 +
        ". " +
        titleOf(item) +
        " (" +
        item.priority +
        ")" +
        (item.note ? "\n" + item.note : ""),
    ),
    wish.notes && "Visit notes · " + wish.notes,
    "",
    "Please quote parts, labor and tax separately. This request does not authorize work or purchases.",
  ]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}

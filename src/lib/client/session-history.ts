"use client";
import { accountSnapshot, subscribeAccount, updateHistory } from "./account";
import type { DiagnosticSession } from "@/types";

const KEY = "cruiser-copilot:history";
export interface SessionSummary {
  id: string;
  complaint: string;
  vehicle: string;
  vehicleId?: string;
  updatedAt: string;
  stage: string;
}
export function historySnapshot(): string {
  const account = accountSnapshot();
  if (account.phase !== "guest") return account.history;
  try {
    return typeof window === "undefined"
      ? "[]"
      : (window.localStorage.getItem(KEY) ?? "[]");
  } catch {
    return "[]";
  }
}
export function subscribeHistory(listener: () => void) {
  const unsubscribe = subscribeAccount(listener);
  window.addEventListener("storage", listener);
  window.addEventListener("cruiser-history", listener);
  return () => {
    unsubscribe();
    window.removeEventListener("storage", listener);
    window.removeEventListener("cruiser-history", listener);
  };
}
export function sessionHistory(raw = historySnapshot()): SessionSummary[] {
  try {
    const entries: unknown = JSON.parse(raw);
    return Array.isArray(entries)
      ? entries.filter(
          (entry): entry is SessionSummary =>
            entry &&
            typeof entry.id === "string" &&
            typeof entry.complaint === "string" &&
            typeof entry.vehicle === "string" &&
            typeof entry.updatedAt === "string" &&
            typeof entry.stage === "string",
        )
      : [];
  } catch {
    return [];
  }
}
export function rememberSession(session: DiagnosticSession) {
  try {
    const summary: SessionSummary = {
      id: session.id,
      vehicleId: session.vehicle.id,
      complaint: session.complaint,
      vehicle: [
        session.vehicle.series === "unknown"
          ? "Series unknown"
          : `${session.vehicle.series} Series`,
        session.vehicle.engineCode,
      ].join(" · "),
      updatedAt: session.updatedAt,
      stage: session.stage,
    };
    const entries = [
      summary,
      ...sessionHistory().filter((entry) => entry.id !== session.id),
    ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    if (accountSnapshot().phase !== "guest")
      return updateHistory(JSON.stringify(entries));
    window.localStorage.setItem(KEY, JSON.stringify(entries));
    window.dispatchEvent(new Event("cruiser-history"));
  } catch {
    /* History is optional; storage failure must not fail an API action. */
  }
}
export function forgetSession(id: string) {
  if (accountSnapshot().phase !== "guest")
    return updateHistory(
      JSON.stringify(sessionHistory().filter((e) => e.id !== id)),
    );
  window.localStorage.removeItem(`cruiser-copilot:session:${id}`);
  window.localStorage.setItem(
    KEY,
    JSON.stringify(sessionHistory().filter((entry) => entry.id !== id)),
  );
  window.dispatchEvent(new Event("cruiser-history"));
}

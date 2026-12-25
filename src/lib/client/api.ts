"use client";

import { usingAccount, leaveGarage } from "./account";
import { forgetSession, rememberSession } from "./session-history";

import type {
  Citation,
  DiagnosticSession,
  DiagnosticUpdate,
  Procedure,
  SafetyGate,
  WorkshopAction,
} from "@/types";

export interface SessionPayload {
  contractVersion: string;
  sessionAccessToken?: string;
  accountCase?: boolean;
  session: DiagnosticSession;
  update: DiagnosticUpdate;
}

export interface ProcedurePayload {
  contractVersion: string;
  procedure: Procedure;
  citations: Citation[];
  specificationLocked: boolean;
  safetyGates: SafetyGate[];
  completedStepIds: string[];
}

/**
 * The backend is a separate service/repo. Point this at wherever it is
 * running — see `.env.example`.
 */
const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000"
).replace(/\/$/, "");
export const API_CONTRACT_VERSION = "2026-09-06";

function tokenKey(sessionId: string): string {
  return `cruiser-copilot:session:${sessionId}`;
}

function sessionToken(sessionId: string): string | undefined {
  if (typeof window === "undefined") return undefined;
  return window.localStorage.getItem(tokenKey(sessionId)) ?? undefined;
}

function rememberSessionToken(sessionId: string, token: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(tokenKey(sessionId), token);
}

class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  path: string,
  init?: RequestInit & { json?: unknown; sessionId?: string },
): Promise<T> {
  const { json, sessionId, ...rest } = init ?? {};
  const headers = new Headers(rest.headers);
  if (json) headers.set("content-type", "application/json");
  const signed =
    (path.startsWith("/api/sessions") || path.startsWith("/api/procedures")) &&
    (await usingAccount());
  if (signed) headers.set("X-Cruiser-Garage", "1");
  const accessToken =
    !signed && sessionId ? sessionToken(sessionId) : undefined;
  if (accessToken) headers.set("authorization", `Bearer ${accessToken}`);
  const response = await fetch(`${signed ? "" : API_BASE_URL}${path}`, {
    ...rest,
    headers,
    body: json ? JSON.stringify(json) : rest.body,
    cache: "no-store",
  });

  if (signed && response.status === 401) leaveGarage();
  if (!response.ok) {
    let code = `http_${response.status}`;
    try {
      const body = (await response.json()) as { error?: { code?: string } };
      code = body.error?.code ?? code;
    } catch {
      // Response had no JSON body. The status code is enough.
    }
    throw new ApiError(code, response.status);
  }

  if (response.status === 204) return undefined as T;
  const payload = (await response.json()) as T & { contractVersion?: string };
  if (
    payload.contractVersion !== undefined &&
    payload.contractVersion !== API_CONTRACT_VERSION
  ) {
    throw new ApiError("api_contract_mismatch", 502);
  }
  const sessionPayload = payload as Partial<SessionPayload>;
  if (sessionPayload.session) rememberSession(sessionPayload.session);
  return payload;
}

export const api = {
  pumpReference: () =>
    request<import("@/types/pump").PumpReference>(
      "/api/assemblies/1hd-t/injection-pump",
    ),

  pumpCatalogue: (model: string, month: string) =>
    request<{ candidate: import("@/types/pump").PumpCandidate | null }>(
      "/api/assemblies/1hd-t/injection-pump/catalogue?" +
        new URLSearchParams({ model, month }),
    ),
  createSession: async (complaint?: string, sourceId?: string) => {
    const payload = await request<SessionPayload>(
      sourceId ? `/api/sessions/${sourceId}/cases` : "/api/sessions",
      {
        sessionId: sourceId,
        method: "POST",
        json: { complaint },
      },
    );
    if (payload.accountCase) return payload;
    if (!payload.sessionAccessToken)
      throw new ApiError("session_token_missing", 502);
    rememberSessionToken(payload.session.id, payload.sessionAccessToken);
    return payload;
  },

  getSession: (id: string) =>
    request<SessionPayload>(`/api/sessions/${id}`, { sessionId: id }),

  deleteSession: async (id: string) => {
    try {
      await request<void>(`/api/sessions/${id}`, {
        method: "DELETE",
        sessionId: id,
      });
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 404)) throw error;
    }
    forgetSession(id);
  },

  patchVehicle: (id: string, patch: Record<string, unknown>) =>
    request<SessionPayload>(`/api/sessions/${id}/vehicle`, {
      method: "PATCH",
      json: patch,
      sessionId: id,
    }),

  answer: (id: string, questionId: string, value: string, freeText?: string) =>
    request<SessionPayload>(`/api/sessions/${id}/answers`, {
      method: "POST",
      json: { questionId, value, freeText },
      sessionId: id,
    }),

  addEvidence: (id: string, evidence: Record<string, unknown>) =>
    request<SessionPayload>(`/api/sessions/${id}/evidence`, {
      method: "POST",
      json: evidence,
      sessionId: id,
    }),

  analyze: (id: string) =>
    request<SessionPayload>(`/api/sessions/${id}/analyze`, {
      method: "POST",
      sessionId: id,
    }),

  setStep: (id: string, stepId: string, completed: boolean) =>
    request<SessionPayload>(`/api/sessions/${id}/steps`, {
      method: "POST",
      json: { stepId, completed },
      sessionId: id,
    }),

  addAction: (id: string, action: WorkshopAction) =>
    request<SessionPayload>(`/api/sessions/${id}/actions`, {
      method: "POST",
      json: action,
      sessionId: id,
    }),

  recordOutcome: (id: string, outcome: Record<string, unknown>) =>
    request<SessionPayload>(`/api/sessions/${id}/outcome`, {
      method: "POST",
      json: outcome,
      sessionId: id,
    }),

  getProcedure: (procedureId: string, sessionId?: string) =>
    request<ProcedurePayload>(
      `/api/procedures/${encodeURIComponent(procedureId)}${
        sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : ""
      }`,
      { sessionId },
    ),
};

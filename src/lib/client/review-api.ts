"use client";
import type {
  EvaluationReport,
  ReviewDocument,
  ReviewQueue,
} from "@/types/review";

const base = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000"
).replace(/\/$/, "");

export class ReviewApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(
  token: string,
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch(`${base}/api/ingestion${path}`, {
    method,
    cache: "no-store",
    headers: {
      authorization: `Bearer ${token}`,
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new ReviewApiError(
      response.status,
      result.error?.code ?? "request_failed",
    );
  }
  return response.json() as Promise<T>;
}

export const reviewApi = {
  evaluate: (token: string) => request<EvaluationReport>(token, "/evaluation"),
  queue: (token: string) => request<ReviewQueue>(token, "/status"),
  document: (token: string, id: string) =>
    request<ReviewDocument>(token, `/documents/${encodeURIComponent(id)}`),
  import: (token: string, extraction: unknown) =>
    request<{
      ok: boolean;
      document_id?: string;
      duplicate: boolean;
      errors: Array<{ message: string }>;
    }>(token, "/extractions", "POST", extraction),
  decide: (token: string, id: string, decision: unknown) =>
    request<ReviewDocument>(
      token,
      `/documents/${encodeURIComponent(id)}/review`,
      "POST",
      decision,
    ),
};

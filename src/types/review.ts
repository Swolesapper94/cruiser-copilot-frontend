export interface ReviewSummary {
  documentId: string;
  documentTitle: string;
  canonicalUrl: string;
  revision: string;
  state: "pending" | "approved" | "rejected" | "withdrawn";
  sourceKind: string;
  authorityTier: number;
  claims: number;
  chunks: number;
  importedAt: string;
  duplicateDocumentIds: string[];
  published: boolean;
}
export interface ReviewDocument extends ReviewSummary {
  extraction: {
    source: { name: string; base_url: string };
    snapshot: { retrieved_at: string; content_hash: string };
    document: {
      title: string;
      document_number?: string | null;
      edition?: string | null;
    };
  };
  normalized: {
    applicability: Array<{
      id: string;
      series: string[];
      engineCodes: string[];
      modelCodes: string[];
      markets: string[];
      yearStart?: number;
      yearEnd?: number;
      pumpModels: string[];
      acsdStates: string[];
      completeness: string;
    }>;
    claims: Array<{
      id: string;
      subject: string;
      objectText: string;
      claimBasis: string;
      sourceQuote: string;
      sourceBlockIds: string[];
      applicabilityId?: string;
    }>;
    blocks: Array<{
      id: string;
      text: string;
      ocrDerived: boolean;
      rawLocator: Record<string, unknown>;
    }>;
    procedureFragments: Array<{
      id: string;
      title: string;
      steps: Array<{
        stepOrder: number;
        instruction: string;
        sourceBlockIds: string[];
      }>;
    }>;
  };
  flags: Array<{ kind: string; severity: number; message: string }>;
  warnings: Array<{ code: string; message: string }>;
  quality: Array<{ caseLocalId: string; score: number; gaps: string[] }>;
  history: Array<{
    id: string;
    reviewer: string;
    decision: string;
    note: string;
    at: string;
    revision: string;
    rights?: { basis: string; reference: string };
  }>;
}
export interface ReviewQueue {
  persistent: boolean;
  documents: ReviewSummary[];
}

export interface EvaluationReport {
  kind: string;
  realWorldCases: number;
  total: number;
  passed: number;
  limitation: string;
  results: Array<{
    id: string;
    description: string;
    passed: boolean;
    failures: string[];
  }>;
}

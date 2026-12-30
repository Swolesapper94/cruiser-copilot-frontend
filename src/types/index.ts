// Keep the original client names, derived from the two public response roots.
// Requests, local imports and UI constants are independent of response types.
import type { ProcedurePayload, SessionPayload } from "./diagnostic.generated";

export type DiagnosticSession = SessionPayload["session"];
export type DiagnosticUpdate = SessionPayload["update"];
export type Procedure = ProcedurePayload["procedure"];
export type ProcedureStep = Procedure["steps"][number];
export type Vehicle = DiagnosticSession["vehicle"];
export type Series = Vehicle["series"];
export type EngineCode = Vehicle["engineCode"];
export type AcsdConfiguration = NonNullable<Vehicle["acsdConfiguration"]>;
export type IdentificationConfidence = Vehicle["identificationConfidence"];
export type SessionStage = DiagnosticSession["stage"];
export type Outcome = NonNullable<DiagnosticSession["outcome"]>;
export type DiagnosticAnswer = DiagnosticSession["answers"][number];
export type EvidenceItem = DiagnosticSession["evidence"][number];
export type EvidenceType = EvidenceItem["type"];
export type CaptureConditions = NonNullable<EvidenceItem["captureConditions"]>;
export type Question = NonNullable<DiagnosticUpdate["nextQuestion"]>;
export type VisualFocus = Question["visualFocus"];
export type Hypothesis = DiagnosticUpdate["hypotheses"][number];
export type HypothesisStatus = Hypothesis["status"];
export type EvidenceLink = Hypothesis["rationale"][number];
export type PartLocation = NonNullable<Hypothesis["location"]>;
export type RecommendedTest = NonNullable<DiagnosticUpdate["recommendedTest"]>;
export type RepairProgress = NonNullable<DiagnosticUpdate["repairs"]>[number];
export type Guide = NonNullable<DiagnosticUpdate["guide"]>;
export type VisualRoute = NonNullable<Guide["visual"]>;
export type SafetyGate = DiagnosticUpdate["safetyGates"][number];
export type SourceConflict = DiagnosticUpdate["sourceConflicts"][number];
export type Citation = DiagnosticUpdate["citations"][number];
export type SourceType = Citation["sourceType"];

/** Fields that must be known before an exact specification may be selected. */
export const APPLICABILITY_FIELDS = [
  "manufacturer",
  "modelName",
  "submodel",
  "series",
  "modelCode",
  "productionYear",
  "productionDate",
  "market",
  "engineCode",
  "pumpModel",
  "emissionsConfiguration",
  "acsdConfiguration",
] as const;

export type ApplicabilityField = (typeof APPLICABILITY_FIELDS)[number];

export type LicenseStatus =
  "owned" | "licensed" | "permission_granted" | "unknown";

export interface SourceDocument {
  id: string;
  sourceType: SourceType;
  title: string;
  manufacturer?: string;
  documentNumber?: string;
  revision?: string;
  publicationDate?: string;
  url?: string;
  authorityLevel: number;
  licenseStatus: LicenseStatus;
  isPlaceholder: boolean;
}

export interface SourcePassage {
  id: string;
  sourceDocumentId: string;
  text: string;
  pageNumber?: number;
  section?: string;
  postNumber?: string;
  manufacturers: string[];
  modelNames: string[];
  submodels: string[];
  modelCodes: string[];
  engineCodes: string[];
  markets: string[];
  yearStart?: number;
  yearEnd?: number;
  pumpModels: string[];
  acsdStates: AcsdConfiguration[];
  emissionsConfigurations: string[];
  diagramRef?: string;
  keywords: string[];
  specificationSubject?: string;
  specificationValue?: string;
}

export const actionKinds = [
  "Inspection",
  "Test",
  "Repair",
  "Skipped",
  "Follow-up",
  "Note",
] as const;
export type InspectionState = "clear" | "concern" | "uncertain" | "reopened";
export interface WorkshopAction {
  inspection?: { flow: string; check: string; state: InspectionState; cylinders?: number[] };
  target?: string;
  id: string;
  kind: (typeof actionKinds)[number];
  note: string;
  occurredAt: string;
  odometerKm?: number;
}

export interface ModelExplanation {
  explanation: string;
  citedCitationIds: string[];
  observations: string[];
  reportedConflicts: string[];
  missingApplicabilityFields: string[];
}

export interface MediaObservationOutput {
  observations: string[];
  observationLimit: string;
  isDiagnosis: false;
}

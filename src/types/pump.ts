export interface PumpReference {
  id: "1hd-t/injection-pump";
  status: "reference-only";
  engineCode: "1HD-T";
  manual: string;
  diagnostics?: PumpDiagnostics;
  components: {
    id: string;
    role: string;
    failureModeIds?: string[];
    sources: { printedPage: string; pdfPage: number }[];
    topics: {
      topic: string;
      component: string;
      hypothesis?: string;
      testIds: string[];
    }[];
    links: { relation: string; target: string }[];
  }[];
  catalogue: {
    code: string;
    transmission: string;
  }[];
}

export interface PumpCandidate {
  from: string;
  to: string;
  source: string;
  number: string | null;
}

export interface PumpPage {
  printedPage: string;
  pdfPage: number;
}
export interface PumpCheck {
  name: string;
  setting: "vehicle" | "inspection" | "stand";
  tool: string;
  observe: string;
  caution: string;
  sources: PumpPage[];
  units: string[];
  prerequisites: string[];
  relatedTests: { id: string; name: string }[];
}
export interface PumpMode {
  id: string;
  group: string;
  part: string;
  name: string;
  topic: {
    topic: string;
    system: string;
    component: string;
    hypothesis?: string;
    testIds: string[];
  };
  observations: string[];
  checks: string[];
  checkRoles: Record<string, "direct" | "effect" | "alternative" | "context">;
  sites: { id: string; site: string; source: PumpPage }[];
  supports: string;
  alternative: string;
  branches: PumpPage[];
  option?: string;
}
export interface PumpDiagnostics {
  version: string;
  specificationLocked: true;
  symptoms: Record<string, string>;
  settings: Record<string, string>;
  checks: Record<string, PumpCheck>;
  modes: PumpMode[];
  warnings: { check: string; issue: string; sources: PumpPage[] }[];
}
export interface PumpFact {
  applicability?: Record<string, boolean | string | number>;
  id: string;
  check: string;
  quantity: string;
  unit: string;
  kind:
    | "nominal"
    | "range"
    | "maximum"
    | "minimum"
    | "code"
    | "options"
    | "aboveQ"
    | "plusQ"
    | "tolerance";
  values: (number | string)[];
  scope: string;
  condition: string;
  sources: string[];
  pumpRpm?: number;
  fuelC?: number;
  boostKPa?: number;
  spreadMax?: number;
  strokes?: number;
}

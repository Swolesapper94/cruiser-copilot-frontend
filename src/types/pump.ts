export interface PumpReference {
  id: "1hd-t/injection-pump";
  status: "reference-only";
  engineCode: "1HD-T";
  manual: string;
  components: {
    id: string;
    role: string;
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

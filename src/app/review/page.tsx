import type { Metadata } from "next";
import { EvidenceReview } from "@/components/review/EvidenceReview";
export const metadata: Metadata = {
  title: "Evidence review · Cruiser Copilot",
  robots: { index: false, follow: false },
};
export default function ReviewPage() {
  return <EvidenceReview />;
}

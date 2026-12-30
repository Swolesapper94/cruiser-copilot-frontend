import { DiagnosisEntry } from "@/components/vehicle/DiagnosisEntry";
import Link from "next/link";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ another?: string }>;
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="label-caps text-practical">
          Land Cruiser · 70 & 80 Series
        </p>
        <Link
          href="/garage"
          className="text-sm text-shop-muted hover:text-practical"
        >
          Continue with a saved vehicle →
        </Link>
      </div>
      <DiagnosisEntry another={(await searchParams).another === "1"} />
    </div>
  );
}

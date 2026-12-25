import { VehicleWizard } from "@/components/vehicle/VehicleWizard";
import Link from "next/link";

export default function HomePage() {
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
      <VehicleWizard />
    </div>
  );
}

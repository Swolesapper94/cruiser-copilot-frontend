"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useGarage } from "../records/useGarage";
import { VehicleWizard } from "./VehicleWizard";

export function DiagnosisEntry({ another }: { another: boolean }) {
  const garage = useGarage();
  const router = useRouter();
  const reuse = !another && garage.privateCase && !!garage.record;
  useEffect(() => {
    if (reuse) router.replace("/#diagnosis");
  }, [reuse, router]);
  if (garage.loading || reuse) return <p role="status">Opening Garage…</p>;
  if (garage.blocked || garage.error)
    return (
      <p role="alert">
        Check your <Link href="/garage">Garage</Link> before starting a case.
      </p>
    );
  return <VehicleWizard />;
}

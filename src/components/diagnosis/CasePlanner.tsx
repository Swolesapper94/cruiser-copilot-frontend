"use client";

import type {
  DiagnosticSession,
  Guide,
  RepairProgress,
  VisualRoute,
} from "@/types";
import { useAccount } from "@/lib/client/account";
import { serviceOperations } from "../explorer/servicePlan";
import { ServicePlanner } from "../garage/ServicePlanner";
import { referenceProfile } from "../records/record";
import { useGarage } from "../records/useGarage";

// Only the explicit case association may supply private equipment or history.
// A matching model, an active Garage truck or words in a note are insufficient.
export function CasePlanner({
  session,
  route,
  guide,
  follow,
  repairs,
  busy,
  displayed,
}: {
  session: DiagnosticSession;
  route: VisualRoute;
  guide: Guide;
  follow: (target: string) => void;
  repairs?: RepairProgress[];
  busy: boolean;
  displayed: string;
}) {
  const vehicle = session.vehicle;
  const garage = useGarage(undefined, vehicle);
  const owner = useAccount();
  const truck = garage.record;
  const comparison = route.comparison;
  const step = guide.steps.find((s) => s.check === route.current);
  const action = session.actions?.find((a) => a.id === comparison?.findingId);
  const site = route.sites[route.current];
  if (
    route.phase !== "hold" ||
    site?.state !== "concern" ||
    !step ||
    !comparison ||
    !action ||
    action.target !== step.target ||
    action.inspection?.check !== step.check ||
    action.inspection.flow !== guide.id ||
    action.inspection.state !== "concern"
  )
    return null;
  if (
    garage.blocked ||
    garage.error ||
    (garage.state.cases[vehicle.id] && !truck)
  )
    return (
      <p role="status">
        Verify the linked Garage vehicle before opening a plan.
      </p>
    );

  const { family } = comparison;
  const positions = action.inspection.cylinders ?? [];
  const reference = referenceProfile(truck);
  const mismatch = !!(
    (vehicle.frameFamily && vehicle.frameFamily !== "HDJ81") ||
    [vehicle.modelCode, vehicle.chassisCode].some(
      (c) => c && !/^HDJ81(?:V(?:-RNPEX)?)?$/i.test(c.trim()),
    ) ||
    (vehicle.market && !/^(JP|Japan)$/i.test(vehicle.market.trim())) ||
    (vehicle.productionYear && vehicle.productionYear !== 1992) ||
    (vehicle.productionDate && !vehicle.productionDate.startsWith("1992-01")) ||
    (vehicle.transmission &&
      !/^(AT|auto|automatic|A442F)$/i.test(vehicle.transmission.trim()))
  );
  const scope = JSON.stringify([
    session.id,
    vehicle,
    action.id,
    garage.cloud,
    owner.phase,
    owner.until,
    truck?.id,
    truck?.model,
    truck?.engine,
    truck?.month,
    truck?.market,
  ]);
  const label =
    family === "holder"
      ? positions.length
        ? "Compare " + positions.map((c) => "C" + c).join(" + ") + " holders"
        : "Compare holder service"
      : family === "pump"
        ? "Review pump inspection"
        : "Compare filter service";

  return (
    <div hidden={displayed !== route.current}>
      <ServicePlanner
        key={scope}
        target={serviceOperations[family].target}
        follow={follow}
        profile={{
          ...reference,
          engine: reference.engine ?? "0",
          acsd:
            vehicle.acsdConfiguration === "present"
              ? "0"
              : vehicle.acsdConfiguration === "absent"
                ? "1"
                : undefined,
        }}
        truck={truck}
        cloud={garage.cloud}
        disabled={busy}
        finding={{
          family,
          label,
          positions,
          mismatch,
          sessionId: session.id,
          vehicleId: vehicle.id,
          title: step.label,
          note: action.note,
          source: site.manual + " · " + site.printedPage,
          repair:
            family === "pump"
              ? repairs?.find((p) => p.id === "proc-injection-pump-timing")
              : undefined,
        }}
      />
    </div>
  );
}

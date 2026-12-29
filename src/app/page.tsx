import { FuelFlowDemo } from "@/components/explorer/FuelFlow";
import { ScanLine } from "lucide-react";
import Link from "next/link";
import { Explorer } from "@/components/explorer/Explorer";
import { ids } from "@/components/explorer/parts";
import { systems, partDetail } from "@/components/explorer/graph";
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{
    workspace?: string;
    practice?: string;
    symptom?: string;
    assembly?: string;
    component?: string;
    view?: string;
    trace?: string;
    cylinder?: string;
    focus?: string;
    shell?: string;
    elevation?: string;
    panel?: string;
    side?: string;
  }>;
}) {
  const query = await searchParams;
  if (query.view === "fuel-flow") return <FuelFlowDemo />;
  const assembly = ids.find((id) => id === query.assembly) ?? null;
  const component = assembly
    ? (partDetail(assembly, query.component ?? null)?.id ?? null)
    : null;
  const practice =
    assembly === "bottom" &&
    query.trace === "running" &&
    query.practice === "1";
  const drive =
    assembly === "pump" &&
    (query.view === "running" || query.view === "cold"
      ? query.view
      : query.view === "timer"
        ? "timer"
        : query.view === "boost"
          ? "boost"
          : query.view === "governor"
            ? "governor"
            : query.view === "metering"
              ? "metering"
              : query.view === "drive");
  return (
    <>
      <div className="vehicle-title">
        <h1>
          Land Cruiser <span>80 Series</span>
        </h1>
        <span>HDJ80 / HDJ81 · 1HD-T</span>
        <small>
          {ids.length} assemblies ·{" "}
          {Object.values(systems)
            .reduce((sum, a) => sum + a.parts.length, 0)
            .toLocaleString("en-US")}{" "}
          component groups · Illustrative models
        </small>
        <Link
          href="/?symptom=no-start"
          scroll={false}
          aria-label="Visual diagnosis · Cranks but won’t start"
        >
          <ScanLine size={16} />
          Cranks but won’t start
        </Link>
      </div>
      <Explorer
        key={
          (practice ? "case-" : "") +
          (query.trace ?? "") +
          "-" +
          (query.view === "meter" ? "meter" : drive ? query.view : "") +
          (query.workspace === "1" ? "workspace" : "")
        }
        initialPractice={practice}
        initialDrive={drive}
        initialWorkspace={query.workspace === "1"}
        initialMeter={!!assembly && query.view === "meter"}
        initialNoStart={query.symptom === "no-start"}
        initial={assembly}
        initialMotion={query.trace}
        initialOntology={
          !!assembly && (query.view === "map" || query.view === "ontology")
        }
        initialSubset={query.focus}
        initialPanel={query.panel}
        initialSide={query.side}
        initialBody={query.shell}
        initialElevation={query.elevation}
        openAssembly={!!assembly}
        initialComponent={component}
        startAssembled={!!assembly && query.view === "assembled"}
        initialCylinder={
          (assembly === "valvetrain" || assembly === "bottom" || assembly === "injectors") &&
          /^[1-6]$/.test(query.cylinder ?? "")
            ? Number(query.cylinder)
            : 0
        }
        startSection={assembly === "injectors" && query.view === "cutaway"}
      />
    </>
  );
}

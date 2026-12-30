import { FuelFlowDemo } from "@/components/explorer/FuelFlow";
import { Explorer } from "@/components/explorer/Explorer";
import { ids } from "@/components/explorer/parts";
import { partDetail } from "@/components/explorer/graph";
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{
    workspace?: string;
    practice?: string;
    symptom?: string;
    work?: string;
    build?: string;
    assembly?: string;
    component?: string;
    view?: string;
    trace?: string;
    cylinder?: string;
    configuration?: string;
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
      <h1 className="sr-only">Land Cruiser 80 Series</h1>
      <Explorer
        key={
          (query.configuration ?? "") + "-" +
          (practice ? "case-" : "") +
          (query.trace ?? "") +
          "-" +
          (query.view === "meter" ? "meter" : drive ? query.view : "") +
          (query.workspace === "1" ? "workspace" : "")
        }
        initialConfiguration={typeof query.configuration === "string" && /^[a-zA-Z0-9_-]{1,90}$/.test(query.configuration) ? query.configuration : undefined}
        initialPractice={practice}
        initialDrive={drive}
        initialWorkspace={query.workspace === "1"}
        initialMeter={!!assembly && query.view === "meter"}
        initialWork={query.work === "1"}
        initialBuild={query.build === "1" && query.workspace !== "1" && query.work !== "1" && query.symptom !== "no-start"}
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
          (assembly === "valvetrain" || assembly === "bottom" || assembly === "injectors" || (assembly === "pump" && component === "delivery")) &&
          /^[1-6]$/.test(query.cylinder ?? "")
            ? Number(query.cylinder)
            : 0
        }
        startSection={assembly === "injectors" && query.view === "cutaway"}
      />
    </>
  );
}

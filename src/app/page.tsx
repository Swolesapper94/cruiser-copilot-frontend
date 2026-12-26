import { Explorer } from "@/components/explorer/Explorer";
import { ids } from "@/components/explorer/parts";
import { systems, partDetail } from "@/components/explorer/graph";
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{
    assembly?: string;
    component?: string;
    view?: string;
    cylinder?: string;
    focus?: string;
    shell?: string;
    elevation?: string;
    panel?: string;
    side?: string;
  }>;
}) {
  const query = await searchParams;
  const assembly = ids.find((id) => id === query.assembly) ?? null;
  const component = assembly
    ? (partDetail(assembly, query.component ?? null)?.id ?? null)
    : null;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">
          Toyota Land Cruiser{" "}
          <span className="text-shop-muted"> / 80 Series</span>
        </h1>
        <span className="text-xs text-shop-muted">
          HDJ80 / HDJ81 · 1HD-T reference · Reference dimensions · Illustrative
          parts · {ids.length} assemblies ·{" "}
          {Object.values(systems).reduce((sum, a) => sum + a.parts.length, 0)}{" "}
          component groups
        </span>
      </div>
      <Explorer
        initial={assembly}
        initialOntology={!!assembly && query.view === "ontology"}
        initialSubset={query.focus}
        initialPanel={query.panel}
        initialSide={query.side}
        initialBody={query.shell}
        initialElevation={query.elevation}
        openAssembly={!!assembly}
        initialComponent={component}
        startAssembled={!!assembly && query.view === "assembled"}
        initialCylinder={
          (assembly === "valvetrain" || assembly === "bottom") &&
          /^[1-6]$/.test(query.cylinder ?? "")
            ? Number(query.cylinder)
            : 0
        }
        startSection={assembly === "injectors" && query.view === "cutaway"}
      />
    </>
  );
}

import { Explorer } from "@/components/explorer/Explorer";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ assembly?: string }>;
}) {
  const pump = (await searchParams).assembly === "pump";
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">
          Toyota Land Cruiser{" "}
          <span className="text-shop-muted"> / 80 Series</span>
        </h1>
        <span className="text-xs text-shop-muted">
          1HD-T diesel · Illustrative geometry · 17 assemblies
        </span>
      </div>
      <Explorer initial={pump ? "pump" : null} openPump={pump} />
    </>
  );
}

import { RepairWorkspace } from "@/components/repair/RepairWorkspace";

export default async function RepairPage({
  params,
  searchParams,
}: {
  params: Promise<{ procedureId: string }>;
  searchParams: Promise<{ sessionId?: string; demo?: string }>;
}) {
  const [{ procedureId }, { sessionId, demo }] = await Promise.all([
    params,
    searchParams,
  ]);

  return (
    <RepairWorkspace
      key={
        procedureId +
        "-" +
        (sessionId ?? "preview") +
        (demo === "timing" ? "-timing" : "")
      }
      demo={
        !sessionId &&
        procedureId === "proc-injection-pump-timing" &&
        demo === "timing"
      }
      procedureId={procedureId}
      sessionId={sessionId}
    />
  );
}

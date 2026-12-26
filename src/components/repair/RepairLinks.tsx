import Link from "next/link";
import { Wrench, ChevronRight } from "lucide-react";
import type { SessionPayload } from "@/lib/client/api";
export function RepairLinks({
  payload,
  startedOnly = false,
}: {
  payload: SessionPayload;
  startedOnly?: boolean;
}) {
  const { session, update } = payload;
  const items = update.repairs?.filter((p) =>
    startedOnly
      ? p.completed > 0
      : p.id !== update.recommendedTest?.procedureId,
  );
  if (!items?.length) return null;
  return (
    <section className="panel p-4 space-y-2" aria-label="Repair guides">
      <h2 className="label-caps flex items-center gap-2">
        <Wrench size={16} />
        Repair guides
      </h2>
      {items.map((p) => (
        <Link
          key={p.id}
          className="flex gap-3 items-center justify-between rounded-lg p-3 border border-shop-line bg-shop-deep"
          href={
            "/repair/" +
            encodeURIComponent(p.id) +
            "?sessionId=" +
            encodeURIComponent(session.id)
          }
        >
          <span className="text-sm">
            <strong className="text-practical">
              {p.completed
                ? p.current
                  ? "Resume repair"
                  : "Review repair"
                : "Browse procedure"}
            </strong>{" "}
            · {p.completed}/{p.total}
            <span className="block mt-1">{p.title}</span>
            {p.blocked && (
              <span className="text-xs text-caution block mt-1">
                {p.blocked}
              </span>
            )}
          </span>
          <ChevronRight size={20} className="shrink-0" />
        </Link>
      ))}
      {!startedOnly && (
        <p className="text-xs text-shop-muted">
          Reference library for this series and engine. Follow the suggested
          check before choosing a repair.
        </p>
      )}
    </section>
  );
}

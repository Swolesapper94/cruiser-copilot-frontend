import { useState, useEffect } from "react";
import {
  defaultRegistry,
  fetchRegistry,
  labelOf,
  type FactoryReference,
} from "./catalogProfiles";
import type { TrialViewer } from "./TrialAssembly";
import { VariantReview } from "./VariantReview";
import s from "./explorer.module.css";

export function useFactoryReference(
  initial: string | undefined,
  enabled: boolean,
) {
  const [requested, request] = useState(initial ?? "");
  const [registry, load] = useState(defaultRegistry);
  const [opened, open] = useState(!!initial);
  const [status, update] = useState<"local" | "ready" | "offline">("local");
  useEffect(() => {
    if (!opened || !enabled) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6500);
    let live = true;
    fetchRegistry(controller.signal)
      .then((next) => {
        if (live) {
          load(next);
          update("ready");
        }
      })
      .catch(() => {
        if (live) update("offline");
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      live = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [enabled, opened]);
  const selected = enabled
    ? registry.profiles.find((c) => c.id === requested)
    : undefined;
  return {
    enabled,
    profiles: registry.profiles,
    release: registry.release,
    selected,
    requested,
    request,
    open,
    status,
  };
}

export function FactoryPicker({
  viewer,
  state,
  change,
}: {
  viewer: TrialViewer;
  state: ReturnType<typeof useFactoryReference>;
  change: (p?: FactoryReference, alias?: string) => void;
}) {
  if (!state.enabled) return null;
  return (
    <div className={s.referencePicker}>
      {state.profiles.length > 1 && (
        <VariantReview
          viewer={viewer}
          release={state.release}
          profiles={state.profiles}
          active={state.selected}
          inspect={change}
          openRegistry={() => state.open(true)}
        />
      )}
      <label>
        Factory reference
        <select
          aria-label="Factory reference"
          value={state.selected?.id ?? ""}
          onFocus={() => state.open(true)}
          onPointerDown={() => state.open(true)}
          onChange={(e) =>
            change(state.profiles.find((p) => p.id === e.target.value))
          }
        >
          <option value="">All 80 Series options</option>
          {state.profiles.map((c) => (
            <option key={c.id} value={c.id}>
              {labelOf(c)}
            </option>
          ))}
        </select>
      </label>
      {state.requested && !state.selected && state.status !== "local" ? (
        <small role="status">Reference unavailable. Showing all options.</small>
      ) : state.selected ? (
        <small>Body dimensions are a separate comparison.</small>
      ) : null}
      {state.status === "offline" && <small>Using included references</small>}
    </div>
  );
}

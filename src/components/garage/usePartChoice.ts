import { useState } from "react";
import type { Visit } from "../explorer/estimate";
import { confirmPart, type Intent } from "../explorer/partComparison";
import type { Selection, Packet } from "../explorer/sourcing";
import type { ServiceInput } from "../explorer/servicePlan";
import type { ComparisonControls } from "./PartCompare";
import { editJob } from "./workActions";

type Inverse = {
  packet: Packet;
  job?: string;
  pick: Intent;
  previous?: string;
  previousOffer?: string;
  changedOffer: boolean;
  changedPart: boolean;
  after: string;
};
const scope = (w: ServiceInput) => JSON.stringify(w, Object.keys(w).sort());

export function usePartChoice(
  input: Visit,
  set: (s: Selection) => void,
  apply: (w: ServiceInput) => void,
  day: () => string,
): ComparisonControls {
  const [last, remember] = useState<Inverse>();
  const { packet, selection, work } = input;
  const forget = () => remember(undefined);
  // Keep only inverse choices. Do not bring back an inspection, retail policy,
  // pinned visit, old kit allocation or obsolete supplier record.
  const valid =
    last &&
    packet === last.packet &&
    (!last.job || scope(work) === last.after) &&
    (!last.changedPart ||
      selection.choices?.[last.pick.site] === last.pick.part) &&
    (!last.changedOffer ||
      selection.offers?.[last.pick.part] === last.pick.offer);
  if (last && !valid) forget();
  return {
    forget,
    commit(scoped, pick, revision, shared, job) {
      const next = confirmPart(input, scoped, pick, day(), revision, shared);
      if (!next) return false;
      remember({
        packet,
        job,
        pick,
        after: scope(scoped.work),
        previous: selection.choices?.[pick.site],
        previousOffer: selection.offers?.[pick.part],
        changedOffer:
          next.offers?.[pick.part] !== selection.offers?.[pick.part],
        changedPart:
          next.choices?.[pick.site] !== selection.choices?.[pick.site],
      });
      set(next);
      if (job) apply(scoped.work);
      return true;
    },
    undo: valid
      ? () => {
          const choices = { ...selection.choices },
            offers = { ...selection.offers };
          const { site, part } = last.pick;
          if (last.changedPart) {
            if (last.previous === undefined) delete choices[site];
            else choices[site] = last.previous;
          }
          if (last.changedOffer) {
            if (last.previousOffer === undefined) delete offers[part];
            else offers[part] = last.previousOffer;
          }
          set({ ...selection, choices, offers });
          if (last.job) apply(editJob(work, last.job, false));
          forget();
        }
      : undefined,
  };
}

import { useState } from "react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { catalogueReference } from "./catalogue";
import type { Part } from "./parts";
import s from "./partsRequest.module.css";

// The clipboard is a public output. Only allow reviewed, static descriptions
// and the public diagram callout. Never serialize a garage record or offer.
const questions = new Map([
  ["can", "Please verify one spin-on fuel filter element with its upper gasket. Which filter head and heater markings do you need?"],
  ["ring", "Please identify the larger warning switch O-ring beneath the fuel filter. Does the replacement element include it if the switch is transferred?"],
  ["drainRing", "Please identify the small O-ring on the drain plug at the base of the fuel filter switch. This is an identification request only."],
  ["head", "Please identify the fuel filter head. Which markings, connections and heater details should I check?"],
]);

type Props = {
  group: Part;
  piece: string;
  mismatch: boolean;
};

export function PartsRequest({ group, piece, mismatch }: Props) {
  const [result, setResult] = useState<"copied" | "manual">();
  const { supplier, code } = catalogueReference(group, piece);
  const seller = mismatch ? undefined : supplier;
  const question = group === "filter" ? questions.get(piece) : undefined;
  if (!question && !seller) return null;

  // The fixed example number may be a useful question, never a fit claim.
  const request = [
    mismatch
      ? "Toyota Land Cruiser. Please confirm the vehicle application first."
      : "Toyota Land Cruiser. Please check against the January 1992 Japanese HDJ81V-RNPEX catalog, 1HD-T automatic.",
    question,
    !mismatch && code ? "Diagram callout " + code + "." : "",
    seller ? "Is Toyota " + seller.number + " applicable? Please confirm the package, price and availability." : "",
  ].filter(Boolean).join(" ");

  async function copy() {
    try {
      await navigator.clipboard.writeText(request);
      setResult("copied");
    } catch {
      setResult("manual");
    }
  }

  return (
    <section className={s.box} aria-label="Parts counter">
      {seller && (
        <>
          <strong>{seller.contents} · January 1992 example</strong>
          <p>Confirm fit, package contents, price and availability with the seller.</p>
          <a href={seller.url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
            View Toyota {seller.number} on YoshiParts <ArrowUpRight size={15} aria-hidden />
          </a>
        </>
      )}
      {question && (
        <details onToggle={() => setResult(undefined)}>
          <summary>Find a replacement · Check fit with a supplier</summary>
          <p>Optional parts inquiry. Copy this to a seller before ordering. Nothing is sent or added to My Project.</p>
          <p className={s.request}>{request}</p>
          <button type="button" onClick={copy}>
            {result === "copied" ? <Check size={15} /> : <Copy size={15} />}
            Copy parts request
          </button>
          <span role="status">
            {result === "manual" ? "Select and copy the text above." :
              result === "copied" ? "Copied. Nothing was sent." : ""}
          </span>
        </details>
      )}
    </section>
  );
}

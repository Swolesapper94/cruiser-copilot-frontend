import { useMemo } from "react";
import { accessoryReview, wheelReview } from "./clearance";
import type { BodyReference } from "./dimensions";
import type { Build } from "./buildChoices";
import s from "./serviceStudy.module.css";

export function Clearances({build,body,travel}:{build:Build;body:BodyReference;travel:number[]}){
  const kit=useMemo(()=>accessoryReview(body,build),[body,build]);
  const corners=wheelReview(body,build,travel);
  const min=Math.min(...corners.map(c=>c.gap));
  const outer=Math.max(...corners.map(c=>c.outside));
  return <section className={s.clearance} aria-label="Model clearance">
    <strong>Model clearance</strong>
    <p role="status">{min<=0?"Projected arch overlap · "+Math.abs(min)+" mm":"Smallest arch gap · "+min+" mm"}
      {outer>0 && " · Tires extend "+outer+" mm beyond the body"}</p>
    <details>
      <summary>View all four corners</summary>
      <table>
        <thead><tr><th>Wheel</th><th>Gap</th><th>Outside</th></tr></thead>
        <tbody>{corners.map(c=><tr key={c.name}><th>{c.name}</th><td>{c.gap} mm</td><td>{Math.max(0,c.outside)} mm</td></tr>)}</tbody>
      </table>
      <p>Estimated height · {kit.height.toLocaleString("en-US")} mm</p>
      <p>Accessory projection beyond stock · front {kit.front} mm · rear {kit.rear} mm · side {kit.width} mm</p>
      {build.rear>0 && body.spare && <p>Rear bumper replaces the stock carrier in this view. Check spare clearance and hinge travel.</p>}
      {!!(build.front||build.winch) && <p>Confirm chassis brackets, airbag compatibility and fairlead access.</p>}
      {!!(build.roof||build.tent) && <p>Confirm gutter feet, sunroof travel and permitted roof loads.</p>}
      {!!build.side && <p>Confirm slider mounts, exhaust routing and body lift.</p>}
      {!!build.snorkel && <p>Check intake connections and the actual fender cutout.</p>}
      <p>Side projection at the selected travel with steering centered. Negative gaps show overlap. Height uses the level body and stowed equipment. Shop measurements are still required.</p>
    </details>
  </section>
}

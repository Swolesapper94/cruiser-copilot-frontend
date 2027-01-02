import { scene } from "../components/explorer/scene";
import { equipment } from "../components/explorer/visit";
import { destination } from "../components/explorer/graph";
import { toLine, type Wish } from "./model";

// Render a separate view so printing never resets the owner's zoom or selection.
// Reuse one renderer for the whole sheet and dispose it even if a capture fails.
export function illustrate(
  w: Wish,
  truck: HTMLImageElement,
  parts: HTMLImageElement[],
) {
  const host = document.createElement("div");
  host.style.cssText =
    "position:fixed;left:-1500px;top:0;width:580px;height:305px;pointer-events:none";
  host.setAttribute("aria-hidden", "true");
  document.body.append(host);
  let view: ReturnType<typeof scene> | undefined;
  try {
    view = scene(
      host,
      () => {},
      () => {},
      undefined,
      undefined,
      true,
    );
    view.labels(false);
    view.update(
      null,
      0,
      false,
      null,
      false,
      {},
      false,
      false,
      0,
      undefined,
      w.body,
    );
    view.build({
      build: equipment(w.items.map(toLine)),
      compare: false,
      separation: 0,
      travel: [0, 0, 0, 0],
    });
    view.reset();
    truck.src = view.picture();
    truck.alt = "Proposed vehicle";
    view.build(undefined);
    const miniature = document.createElement("canvas");
    miniature.width = 232;
    miniature.height = 122;
    for (const [i, item] of w.items.entries()) {
      const part = destination(item.key);
      view.scrub();
      view.update(
        part.assembly,
        54,
        true,
        part.id ?? null,
        false,
        {},
        false,
        false,
        0,
        undefined,
        w.body,
      );
      view.reset();
      parts[i].src = view.picture(miniature);
    }
  } finally {
    view?.dispose();
    host.remove();
  }
}

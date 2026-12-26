import { useEffect, useEffectEvent, type RefObject } from "react";

// A CSS viewport also works in phone browsers without the Fullscreen API.
// Keep the same canvas, input state and WebGL context while panels move.
export function useWorkspace(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  dismiss: () => void,
) {
  const close = useEffectEvent(dismiss);
  useEffect(() => {
    const root = ref.current;
    if (!root || !active) return;
    const previous = document.activeElement;
    const restore: HTMLElement[] = [];
    for (
      let node: HTMLElement | null = root;
      node && node !== document.body;
      node = node.parentElement
    ) {
      for (const sibling of Array.from(node.parentElement?.children ?? [])) {
        if (
          sibling !== node &&
          sibling instanceof HTMLElement &&
          !sibling.inert &&
          !sibling.matches("script,style,link")
        ) {
          sibling.inert = true;
          restore.push(sibling);
        }
      }
    }
    const escape = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !document.querySelector("dialog[open]")
      )
        close();
    };
    window.addEventListener("keydown", escape);
    root.focus({ preventScroll: true });
    return () => {
      window.removeEventListener("keydown", escape);
      restore.forEach((el) => (el.inert = false));
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, [active, ref]);
}

import { useEffect } from "react";

/**
 * Sizes an inline-block's type so it is exactly as wide as its parent (the big names in the
 * landing and the footer), again on resize and once the fonts are in.
 */
export function useFitWidth(ref, min = 36) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => {
      if (!el.offsetWidth) return;
      const fs = parseFloat(getComputedStyle(el).fontSize) || 100;
      const room = el.parentElement.clientWidth;
      el.style.fontSize = `${Math.max(min, (fs * room) / el.offsetWidth - 0.5).toFixed(1)}px`;
    };
    fit();
    document.fonts?.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(el.parentElement);
    return () => ro.disconnect();
  }, [ref, min]);
}

"use client";

import { useEffect, useState } from "react";

/** Tracks `prefers-reduced-motion: reduce`. CSS is the primary guard; this lets
 *  JS-driven animations (e.g. the score ring) opt into a static render too. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return reduced;
}

"use client";

import { useEffect, useState } from "react";

interface ToastProps {
  message: string;
  tone?: "success" | "error";
  duration?: number;
}

/** Lightweight auto-dismissing toast (entry animation respects reduced-motion). */
export function Toast({ message, tone = "success", duration = 4000 }: ToastProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), duration);
    return () => clearTimeout(timer);
  }, [duration]);

  if (!visible) return null;

  return (
    <output className={`toast ${tone === "error" ? "is-error" : ""}`}>
      {message}
    </output>
  );
}

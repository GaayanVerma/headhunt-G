import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Loose key for comparing a skill chip against a project's tech tag: case and
 * the separators that differ between spellings of the same thing ("Node.js" /
 * "nodejs", "Next-JS" / "Next JS") are ignored, while `+`/`#` are kept so C,
 * C++ and C# stay distinct.
 */
export const techKey = (value: string): string => {
  return value.toLowerCase().replace(/[\s._-]/g, "");
}

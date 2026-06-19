"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { parseFilterParams, type FilterParams } from "@/lib/ui/filter";

/** URL-as-state filter: reads typed params from the URL and writes updates back
 *  to it (no extra client state — the server re-renders the filtered table). */
export function useScoreFilter(): {
  params: FilterParams;
  setFilter: (key: keyof FilterParams, value: string) => void;
} {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const params = parseFilterParams(Object.fromEntries(searchParams.entries()));

  const setFilter = (key: keyof FilterParams, value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  return { params, setFilter };
}

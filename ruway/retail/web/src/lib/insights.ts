"use client";
import { useMemo } from "react";
import { useData } from "./data";
import { detect } from "./detect";
export { detect, type Insight } from "./detect";

export function useInsights() {
  const { data } = useData();
  return useMemo(() => (data ? detect(data) : []), [data]);
}

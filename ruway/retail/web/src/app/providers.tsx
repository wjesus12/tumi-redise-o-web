"use client";
import type { ReactNode } from "react";
import { SettingsProvider } from "@/core/settings";
import { DataProvider } from "@/lib/data";
import { FiltersProvider } from "@/lib/filters";
import { Shell } from "@/components/shell";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SettingsProvider>
      <DataProvider>
        <FiltersProvider>
          <Shell>{children}</Shell>
        </FiltersProvider>
      </DataProvider>
    </SettingsProvider>
  );
}

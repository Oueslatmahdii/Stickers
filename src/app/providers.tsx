"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { useState, type ReactNode } from "react";
import { ToastProvider } from "@/components/common/toast";
import { SearchProvider } from "@/components/search/search-dialog";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: true,
            // Don't poll in background tabs: saves free-tier API quota.
            refetchIntervalInBackground: false,
          },
        },
      }),
  );
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={client}>
        <ToastProvider>
          <SearchProvider>{children}</SearchProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

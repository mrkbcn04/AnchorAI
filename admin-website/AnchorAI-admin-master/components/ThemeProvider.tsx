"use client";

import { ThemeProvider } from "next-themes";
import { usePathname } from "next/navigation";

export function Providers({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange={false}
      // 👇 Forces light mode strictly on the root page ("/")
      forcedTheme={pathname === "/" ? "light" : undefined}
    >
      {children}
    </ThemeProvider>
  );
}
"use client";

import { useEffect, useState } from "react";
import { ToastProvider } from "@/components/shared/ui";
import { usePlatformStore } from "@/store/usePlatformStore";

export function Providers({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const theme = usePlatformStore((s) => s.theme);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.style.colorScheme = theme;
  }, [theme]);

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          Loading Career141…
        </div>
      </div>
    );
  }

  return <ToastProvider>{children}</ToastProvider>;
}

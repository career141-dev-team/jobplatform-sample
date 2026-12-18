"use client";

import { useEffect, useState } from "react";
import { Button, Card, ToastProvider } from "@/components/shared/ui";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { usePlatformStore } from "@/store/usePlatformStore";

/** Shown when GET /auth/me says consentRequired (Google / LinkedIn sign-ups). */
function ConsentScreen() {
  const [agree, setAgree] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [error, setError] = useState("");
  const load = useAuthStore((s) => s.load);
  const signOut = useAuthStore((s) => s.signOut);

  const submit = async () => {
    try {
      await api("/auth/consent", { method: "POST", body: { acceptTerms: true, acceptPrivacy: true, marketingOptIn: marketing } });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your choice.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md space-y-3 p-6">
        <h1 className="text-base font-semibold">One more step</h1>
        <p className="text-xs text-muted-foreground">Please accept the terms and the privacy policy to continue.</p>
        <label className="flex items-start gap-2 text-xs">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5" />I accept the Terms of Service and the Privacy Policy.
        </label>
        <label className="flex items-start gap-2 text-xs">
          <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5" />
          Send me news and offers (optional).
        </label>
        {error && <p className="text-xs text-destructive">{error}</p>}
        <Button className="w-full" disabled={!agree} onClick={submit}>
          Continue
        </Button>
        <button
          type="button"
          className="w-full text-[11px] text-muted-foreground hover:text-foreground"
          onClick={() => signOut().catch(() => setError("Could not sign out. Please try again."))}
        >
          I do not accept: sign out
        </button>
      </Card>
    </div>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const theme = usePlatformStore((s) => s.theme);
  const { ready, user, load } = useAuthStore();

  useEffect(() => {
    setMounted(true);
    void load();
  }, [load]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.style.colorScheme = theme;
  }, [theme]);

  if (!mounted || !ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          Loading Career141…
        </div>
      </div>
    );
  }

  if (user?.consentRequired) return <ConsentScreen />;

  return <ToastProvider>{children}</ToastProvider>;
}

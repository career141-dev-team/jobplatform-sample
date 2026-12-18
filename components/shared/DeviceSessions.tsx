"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/useAuthStore";
import { Button, Card, CardContent, CardHeader, CardTitle, useToast } from "@/components/shared/ui";

interface Device {
  id: string;
  ipAddress: string | null;
  started: string;
  lastAccess: string;
  current: boolean;
}

/** GET /auth/sessions, DELETE /auth/sessions/{id}, POST /auth/logout-all. Same for every role. */
export function DeviceSessions() {
  const [devices, setDevices] = React.useState<Device[]>([]);
  const signOutEverywhere = useAuthStore((s) => s.signOutEverywhere);
  const router = useRouter();
  const { toast } = useToast();

  const load = React.useCallback(() => {
    api<Device[]>("/auth/sessions").then(setDevices).catch(() => setDevices([]));
  }, []);
  React.useEffect(load, [load]);

  const end = async (id: string) => {
    await api(`/auth/sessions/${id}`, { method: "DELETE" }).catch((e: Error) => toast(e.message, "error"));
    load();
  };
  const everywhere = async () => {
    await signOutEverywhere().catch((e: Error) => toast(e.message, "error"));
    router.push("/");
  };

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>Signed-in devices</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {devices.map((d) => (
          <div key={d.id} className="flex items-center justify-between gap-3 rounded-md border border-border p-2.5 text-xs">
            <span>
              {d.ipAddress ?? "Unknown address"} · last active {new Date(d.lastAccess).toLocaleString()}
              {d.current && <b className="ml-2 text-primary">This device</b>}
            </span>
            {!d.current && (
              <Button size="sm" variant="outline" onClick={() => end(d.id)}>
                Sign out
              </Button>
            )}
          </div>
        ))}
        <Button variant="outline" onClick={everywhere}>
          Sign out everywhere
        </Button>
      </CardContent>
    </Card>
  );
}

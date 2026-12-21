"use client";

import * as React from "react";
import { JobAlertsPanel } from "@/components/candidate/JobAlertsPanel";
import { NotificationPrefs } from "@/components/candidate/CandidateSettings";
import { Tabs } from "@/components/shared/ui";

/** Job alerts (saved searches) and notification settings, both on the real API. New notices show in the bell at the top. */
export function CandidateAlerts(_props: { candidate?: unknown }) {
  const [tab, setTab] = React.useState("alerts");
  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Alerts</h1>
        <p className="text-xs text-muted-foreground">Choose which jobs you hear about and how. Application updates arrive in the bell at the top.</p>
      </div>
      <Tabs
        tabs={[
          { id: "alerts", label: "Job alerts" },
          { id: "settings", label: "Notification settings" },
        ]}
        value={tab}
        onChange={setTab}
        className="mb-3"
      />
      {tab === "alerts" ? <JobAlertsPanel /> : <NotificationPrefs />}
    </div>
  );
}

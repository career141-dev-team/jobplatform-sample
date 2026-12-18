"use client";

import * as React from "react";
import { Card, CardContent, EmptyState } from "@/components/shared/ui";
import { Wallet } from "lucide-react";
import { api } from "@/lib/public";
import { useLoad } from "@/lib/public";

interface Money {
  amount: number;
  currency: string;
}
interface Plan {
  code: string;
  name: string;
  description: string;
  price: Money | null; // null = ask us
  validityDays: number | null;
  jobDays: number | null;
  allowances: Record<string, number>;
}
interface Pricing {
  packages: Plan[];
  planOptions: Plan[];
  taxes: { code: string; name: string; rateBasisPoints: number }[];
}

const ALLOWANCE: Record<string, string> = {
  JOB_POST: "job posts",
  CV_DOWNLOAD: "CV downloads",
  CONTACT_VIEW: "contact views",
  BOOST: "boosts",
  SEAT: "team seats",
  AI_CREDIT: "AI credits",
};

// amounts come in minor units (cents)
const money = (m: Money) => `${m.currency} ${(m.amount / 100).toLocaleString("en-LK", { maximumFractionDigits: 2 })}`;

function PlanCard({ plan }: { plan: Plan }) {
  return (
    <Card className="flex flex-col">
      <CardContent className="flex flex-1 flex-col">
        <p className="text-sm font-semibold">{plan.name}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{plan.description}</p>
        <p className="tnum mt-3 text-lg font-semibold">{plan.price ? money(plan.price) : "Contact us"}</p>
        <ul className="mt-3 flex-1 space-y-1 text-xs text-muted-foreground">
          {plan.jobDays ? <li>Each job live for {plan.jobDays} days</li> : null}
          {Object.entries(plan.allowances).map(([k, n]) => (
            <li key={k}>
              {n} {ALLOWANCE[k] ?? k.toLowerCase().replace(/_/g, " ")}
            </li>
          ))}
          {plan.validityDays ? <li>Valid for {plan.validityDays} days</li> : null}
        </ul>
      </CardContent>
    </Card>
  );
}

export default function PricingPage() {
  const res = useLoad(() => api<Pricing>("/pricing"), []);
  const p = res.data;
  const vat = p?.taxes.find((t) => t.code === "VAT");
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
      <h1 className="text-xl font-semibold tracking-tight">Pricing for employers</h1>
      <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
        Candidates never pay. Employers pay for job posts, boosts and CV access.
        {vat ? ` Prices are before ${vat.name} (${vat.rateBasisPoints / 100}%).` : ""}
      </p>
      {res.error ? (
        <Card className="mt-4">
          <EmptyState icon={Wallet} title="Could not load prices" description="The service did not answer. Please try again." />
        </Card>
      ) : !p ? (
        <p className="py-10 text-center text-xs text-muted-foreground">Loading prices…</p>
      ) : (
        <>
          <h2 className="mb-2 mt-6 text-sm font-semibold">Packages</h2>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {p.packages.map((x) => (
              <PlanCard key={x.code} plan={x} />
            ))}
          </div>
          <h2 className="mb-2 mt-8 text-sm font-semibold">Build your own</h2>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {p.planOptions.map((x) => (
              <PlanCard key={x.code} plan={x} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

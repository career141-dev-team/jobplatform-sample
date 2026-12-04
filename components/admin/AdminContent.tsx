"use client";

import * as React from "react";
import { BookOpen, MapPin, Plus, RotateCcw, Save, Tag, Trash2 } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Tabs, Textarea, useToast } from "@/components/shared/ui";

const STORAGE_KEY = "career141-content-config";

interface ContentConfig {
  functions: string[];
  industries: string[];
  provinces: Record<string, string[]>;
  guidance: { id: string; title: string; body: string }[];
}

const defaults: ContentConfig = {
  functions: ["Accounting", "Procurement", "IT & Software", "Automotive", "Banking", "Hospitality", "Marketing"],
  industries: [
    "Transport & Logistics",
    "IT & Software",
    "Automotive",
    "Banking & Finance",
    "Hospitality",
    "Conglomerate",
    "Other",
  ],
  provinces: {
    Western: ["Colombo", "Gampaha", "Kalutara"],
    Central: ["Kandy", "Matale", "Nuwara Eliya"],
    Southern: ["Galle", "Matara", "Hambantota"],
    "North Western": ["Kurunegala", "Puttalam"],
    Northern: ["Jaffna", "Kilinochchi"],
    Eastern: ["Trincomalee", "Batticaloa"],
  },
  guidance: [
    {
      id: "g1",
      title: "Salary transparency",
      body: "Every advert must show a monthly salary range. Reported adverts without a range are reviewed within one business day.",
    },
    {
      id: "g2",
      title: "Application receipts",
      body: "Candidates always receive a confirmation with a submission timestamp and can see the snapshot they submitted.",
    },
    {
      id: "g3",
      title: "Verification wording",
      body: "The verified badge reflects reviewed company registration details. It never implies endorsement of a vacancy.",
    },
  ],
};

export function AdminContent() {
  const { toast } = useToast();
  const [tab, setTab] = React.useState("taxonomy");
  const [config, setConfig] = React.useState<ContentConfig>(defaults);
  const [loaded, setLoaded] = React.useState(false);
  const [functionDraft, setFunctionDraft] = React.useState("");
  const [industryDraft, setIndustryDraft] = React.useState("");
  const [newProvince, setNewProvince] = React.useState("");

  React.useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) setConfig(JSON.parse(stored) as ContentConfig);
    } catch {
      // ignore malformed local demo data
    }
    setLoaded(true);
  }, []);

  const save = (next: ContentConfig) => {
    setConfig(next);
    if (loaded) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // storage unavailable
      }
    }
    toast("Content configuration saved for this demo workspace.", "success");
  };

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Content & taxonomy</h1>
          <p className="text-xs text-muted-foreground">
            Maintain the reference lists used by operations: job functions, industries, locations and candidate guidance.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => save(defaults)}>
          <RotateCcw className="h-3.5 w-3.5" /> Restore defaults
        </Button>
      </div>

      <Tabs
        tabs={[
          { id: "taxonomy", label: "Functions & industries" },
          { id: "locations", label: "Locations" },
          { id: "guidance", label: "Guidance" },
        ]}
        value={tab}
        onChange={setTab}
        className="mb-3"
      />

      {tab === "taxonomy" && (
        <div className="grid gap-3 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5" /> Job functions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {config.functions.map((fn) => (
                <div key={fn} className="flex items-center justify-between rounded border border-border px-2 py-1 text-xs">
                  {fn}
                  <button
                    onClick={() => save({ ...config, functions: config.functions.filter((f) => f !== fn) })}
                    aria-label={`Remove ${fn}`}
                  >
                    <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <Input value={functionDraft} onChange={(e) => setFunctionDraft(e.target.value)} placeholder="Add a function" className="h-8 text-xs" />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (!functionDraft.trim() || config.functions.includes(functionDraft.trim())) return;
                    save({ ...config, functions: [...config.functions, functionDraft.trim()] });
                    setFunctionDraft("");
                  }}
                >
                  <Plus className="h-3 w-3" /> Add
                </Button>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5" /> Industries
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {config.industries.map((ind) => (
                <div key={ind} className="flex items-center justify-between rounded border border-border px-2 py-1 text-xs">
                  {ind}
                  <button
                    onClick={() => save({ ...config, industries: config.industries.filter((i) => i !== ind) })}
                    aria-label={`Remove ${ind}`}
                  >
                    <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <Input value={industryDraft} onChange={(e) => setIndustryDraft(e.target.value)} placeholder="Add an industry" className="h-8 text-xs" />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (!industryDraft.trim() || config.industries.includes(industryDraft.trim())) return;
                    save({ ...config, industries: [...config.industries, industryDraft.trim()] });
                    setIndustryDraft("");
                  }}
                >
                  <Plus className="h-3 w-3" /> Add
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "locations" && (
        <div className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> Provinces and districts
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 md:grid-cols-2">
              {Object.entries(config.provinces).map(([province, districts]) => (
                <div key={province} className="rounded-md border border-border p-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold">{province}</p>
                    <button
                      onClick={() => {
                        const next = { ...config.provinces };
                        delete next[province];
                        save({ ...config, provinces: next });
                      }}
                      aria-label={`Remove ${province}`}
                    >
                      <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">{districts.join(" · ")}</p>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Add a province</CardTitle>
            </CardHeader>
            <CardContent className="flex gap-2">
              <Input value={newProvince} onChange={(e) => setNewProvince(e.target.value)} placeholder="Province name" className="h-8 text-xs" />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  if (!newProvince.trim() || config.provinces[newProvince.trim()]) return;
                  save({ ...config, provinces: { ...config.provinces, [newProvince.trim()]: [] } });
                  setNewProvince("");
                }}
              >
                <Plus className="h-3 w-3" /> Add province
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "guidance" && (
        <div className="space-y-3">
          {config.guidance.map((item) => (
            <Card key={item.id}>
              <CardContent className="space-y-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-3.5 w-3.5 text-primary" />
                  <Input
                    value={item.title}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        guidance: config.guidance.map((g) => (g.id === item.id ? { ...g, title: e.target.value } : g)),
                      })
                    }
                    className="h-8 text-xs font-medium"
                  />
                  <button
                    onClick={() => save({ ...config, guidance: config.guidance.filter((g) => g.id !== item.id) })}
                    aria-label={`Delete ${item.title}`}
                  >
                    <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                  </button>
                </div>
                <Textarea
                  rows={2}
                  value={item.body}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      guidance: config.guidance.map((g) => (g.id === item.id ? { ...g, body: e.target.value } : g)),
                    })
                  }
                />
              </CardContent>
            </Card>
          ))}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setConfig({
                  ...config,
                  guidance: [...config.guidance, { id: `g${Date.now()}`, title: "New guidance", body: "" }],
                })
              }
            >
              <Plus className="h-3 w-3" /> Add guidance article
            </Button>
            <Button size="sm" onClick={() => save(config)}>
              <Save className="h-3 w-3" /> Save guidance
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import {
  ArrowRight,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronsUpDown,
  ClipboardCheck,
  Command,
  Compass,
  CreditCard,
  FileText,
  Gauge,
  Heart,
  Home,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { cn, COUNTRIES, initials } from "@/lib/utils";
import { usePlatformStore } from "@/store/usePlatformStore";
import type { CountryCode, Role } from "@/types";
import { Avatar, Badge, Button, Modal, buttonClass, useToast } from "@/components/shared/ui";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  section?: string;
  counter?: "candidateMessages" | "employerNew" | "employerMessages" | "adminQueue";
};

export const candidateNav: NavItem[] = [
  { href: "/candidate", label: "Overview", icon: Home, section: "Job search" },
  { href: "/candidate/jobs", label: "Find jobs", icon: Search, section: "Job search" },
  { href: "/candidate/saved", label: "Saved jobs", icon: Heart, section: "Job search" },
  { href: "/candidate/companies", label: "Companies", icon: Building2, section: "Job search" },
  { href: "/candidate/applications", label: "Applications", icon: FileText, section: "Applications" },
  { href: "/candidate/messages", label: "Messages", icon: MessageSquare, section: "Applications", counter: "candidateMessages" },
  { href: "/candidate/profile", label: "Profile", icon: UserRound, section: "Account" },
  { href: "/candidate/alerts", label: "Alerts", icon: Bell, section: "Account" },
];

export const employerNav: NavItem[] = [
  { href: "/employer", label: "Overview", icon: LayoutDashboard, section: "Hiring" },
  { href: "/employer/jobs", label: "Jobs", icon: Briefcase, section: "Hiring" },
  { href: "/employer/applications", label: "Applications", icon: Inbox, section: "Hiring", counter: "employerNew" },
  { href: "/employer/search", label: "Candidate search", icon: Search, section: "Hiring" },
  { href: "/employer/messages", label: "Messages", icon: MessageSquare, section: "Insight", counter: "employerMessages" },
  { href: "/employer/analytics", label: "Analytics", icon: BarChart3, section: "Insight" },
  { href: "/employer/company", label: "Company", icon: Building2, section: "Account" },
  { href: "/employer/billing", label: "Billing", icon: CreditCard, section: "Account" },
  { href: "/employer/settings", label: "Settings", icon: Settings, section: "Account" },
];

export const adminNav: NavItem[] = [
  { href: "/admin", label: "Overview", icon: Gauge, section: "Operations" },
  { href: "/admin/verification", label: "Verification", icon: ShieldCheck, section: "Operations", counter: "adminQueue" },
  { href: "/admin/jobs", label: "Jobs", icon: Briefcase, section: "Operations" },
  { href: "/admin/candidates", label: "Candidates", icon: Users, section: "Operations" },
  { href: "/admin/payments", label: "Payments", icon: Wallet, section: "Commerce" },
  { href: "/admin/packages", label: "Packages", icon: Package, section: "Commerce" },
  { href: "/admin/content", label: "Content", icon: FileText, section: "Commerce" },
  { href: "/admin/support", label: "Support", icon: LifeBuoy, section: "Governance" },
  { href: "/admin/matching", label: "Matching quality", icon: ListChecks, section: "Governance" },
  { href: "/admin/access", label: "Access", icon: ClipboardCheck, section: "Governance" },
  { href: "/admin/audit", label: "Audit", icon: Compass, section: "Governance" },
];

const roleLabels: Record<Role, string> = {
  guest: "Guest",
  candidate: "Candidate",
  employer: "Employer",
  admin: "Admin",
};

const standaloneLinks = [
  { href: "/jobs", label: "Find jobs" },
  { href: "/companies", label: "Companies" },
  { href: "/pricing", label: "Pricing" },
  { href: "/auth?intent=employer", label: "For employers" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const store = usePlatformStore();
  const [navOpen, setNavOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [accountOpen, setAccountOpen] = React.useState(false);

  const isCandidate = pathname.startsWith("/candidate");
  const isEmployer = pathname.startsWith("/employer");
  const isAdmin = pathname.startsWith("/admin");
  const inWorkspace = isCandidate || isEmployer || isAdmin;
  const panelNav = isCandidate ? candidateNav : isEmployer ? employerNav : isAdmin ? adminNav : [];
  const company = store.companies.find((c) => c.id === store.session.companyId);
  const candidate = store.candidates.find((c) => c.id === store.session.candidateId);

  const audience = isAdmin ? "admin" : isEmployer ? "employer" : "candidate";
  const recipientId = isAdmin ? "admin" : isEmployer ? store.session.companyId ?? "" : store.session.candidateId ?? "";
  const notifications = store.notifications
    .filter((n) => n.audience === audience && n.recipientId === recipientId)
    .sort((a, b) => +new Date(b.at) - +new Date(a.at));
  const unread = notifications.filter((n) => !n.read).length;

  const counters = React.useMemo(() => {
    const candidateMessages = store.conversations
      .filter((c) => c.candidateId === store.session.candidateId)
      .flatMap((c) => c.messages.filter((m) => m.sender === "employer" && !m.read)).length;
    const companyId = store.session.companyId;
    const employerMessages = store.conversations
      .filter((c) => c.companyId === companyId)
      .flatMap((c) => c.messages.filter((m) => m.sender === "candidate" && !m.read)).length;
    const employerNew = store.applications.filter(
      (a) => a.companyId === companyId && a.stage === "Application Received",
    ).length;
    const adminQueue =
      store.companies.filter((c) => !c.kycComplete || c.missingDetails.length > 0).length +
      store.jobReports.filter((r) => r.status === "Open").length +
      store.invoices.filter((i) => i.status === "Failed").length;
    return { candidateMessages, employerMessages, employerNew, adminQueue };
  }, [store.conversations, store.applications, store.companies, store.jobReports, store.invoices, store.session]);

  React.useEffect(() => {
    setNavOpen(false);
    setNotifOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === "Escape") setPaletteOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isActive = (href: string) => (href.split("/").length === 2 ? pathname === href : pathname.startsWith(href));

  const switchPanel = (role: Role) => {
    if (role === "guest") {
      store.setSession({ role: "guest" });
      router.push("/");
      return;
    }
    if (role === "candidate") {
      store.signInCandidate("cand-kasun");
      router.push("/candidate");
      return;
    }
    if (role === "employer") {
      store.signInEmployer("ceylon-logistics");
      router.push("/employer");
      return;
    }
    store.setSession({ role: "admin", adminId: "adm-1", adminTwoFactorPassed: true });
    router.push("/admin");
  };

  const activityCount = isCandidate
    ? counters.candidateMessages
    : isEmployer
      ? counters.employerNew + counters.employerMessages
      : counters.adminQueue;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-xl backdrop-saturate-150">
        <div className="flex h-14 w-full items-center gap-3 px-3 sm:px-4">
          <button
            className="focus-ring -ml-1 rounded-md p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground lg:hidden"
            onClick={() => setNavOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="h-[18px] w-[18px]" />
          </button>

          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground text-[10px] font-bold tracking-tight text-background">
              C141
            </span>
            <span className="hidden text-[14px] font-semibold tracking-[-0.02em] sm:block">Career141</span>
          </Link>

          {inWorkspace ? (
            <div className="ml-1 hidden min-w-0 items-center gap-2 md:flex">
              <span className="h-4 w-px bg-border" />
              <Breadcrumbs
                trail={[
                  { label: isAdmin ? "Admin" : isEmployer ? company?.name ?? "Employer" : "Job seeker" },
                  { label: currentLabel(panelNav, pathname) },
                ]}
              />
              {store.phase === 2 && (
                <span className="ml-1 rounded border border-accent/25 bg-accent/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent">
                  ATS
                </span>
              )}
            </div>
          ) : (
            <nav className="ml-2 hidden items-center gap-0.5 md:flex">
              {standaloneLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors",
                    pathname.startsWith(link.href.split("?")[0]) && link.href !== "/auth?intent=employer"
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          )}

          <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
            <button
              onClick={() => setPaletteOpen(true)}
              className="focus-ring group hidden h-8 items-center gap-2 rounded-md border border-border bg-card pl-2.5 pr-1.5 text-xs text-muted-foreground transition hover:border-muted-foreground/30 hover:text-foreground sm:flex"
              aria-label="Quick search"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Quick search</span>
              <kbd className="ml-2 flex items-center gap-0.5 rounded border border-border bg-muted px-1 py-0.5 font-sans text-[10px] font-medium text-muted-foreground">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>

            <button
              onClick={() => setPaletteOpen(true)}
              className="focus-ring rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground sm:hidden"
              aria-label="Quick search"
            >
              <Search className="h-4 w-4" />
            </button>

            <div className="relative">
              <select
                aria-label="Country and currency"
                title={COUNTRIES[store.country].label}
                value={store.country}
                onChange={(e) => {
                  store.setCountry(e.target.value as CountryCode);
                  toast(`Salaries and prices now shown in ${COUNTRIES[e.target.value as CountryCode].currency}`, "info");
                }}
                className="h-8 min-w-[78px] appearance-none rounded-full border border-border bg-card pl-2.5 pr-7 text-[11px] font-semibold tracking-[-0.01em] outline-none transition hover:border-muted-foreground/30 focus:ring-2 focus:ring-ring/20"
              >
                {(Object.keys(COUNTRIES) as CountryCode[]).map((code) => (
                  <option key={code} value={code}>
                    {COUNTRIES[code].currency}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground" />
            </div>

            <button
              onClick={() => store.setTheme(store.theme === "dark" ? "light" : "dark")}
              className="focus-ring rounded-md p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              aria-label="Toggle dark mode"
            >
              {store.theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {store.session.role !== "guest" && (
              <div className="relative">
                <button
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    setAccountOpen(false);
                  }}
                  className="focus-ring relative rounded-md p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unread > 0 && (
                    <span className="absolute right-0.5 top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-accent-foreground ring-2 ring-background">
                      {unread}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                    <div className="absolute right-0 z-20 mt-2 w-[min(360px,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-border bg-card shadow-pop animate-slide-up">
                      <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
                        <p className="text-xs font-semibold">Notifications</p>
                        <button
                          className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
                          onClick={() => {
                            store.markNotificationsRead(audience, recipientId);
                            setNotifOpen(false);
                            toast("All notifications marked as read", "info");
                          }}
                        >
                          Mark all read
                        </button>
                      </div>
                      <div className="max-h-[340px] overflow-y-auto">
                        {notifications.slice(0, 7).map((n) => (
                          <Link
                            key={n.id}
                            href={n.href ?? "#"}
                            onClick={() => {
                              store.markNotificationRead(n.id);
                              setNotifOpen(false);
                            }}
                            className={cn(
                              "block border-b border-border/60 px-3.5 py-3 transition last:border-0 hover:bg-muted/50",
                              !n.read && "bg-accent/[0.04]",
                            )}
                          >
                            <div className="flex items-start gap-2.5">
                              <span className={cn("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", n.read ? "bg-border" : "bg-accent")} />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold leading-snug">{n.title}</p>
                                <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">{n.body}</p>
                                <p className="mt-1 text-[10px] tabular-nums text-muted-foreground/70">{relativeTime(n.at)}</p>
                              </div>
                            </div>
                          </Link>
                        ))}
                        {notifications.length === 0 && (
                          <p className="px-3.5 py-8 text-center text-xs text-muted-foreground">Nothing needs your attention.</p>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {store.session.role === "guest" ? (
              <div className="flex items-center gap-1.5">
                <Link href="/auth" className={buttonClass("ghost", "sm", "hidden sm:inline-flex")}>
                  Sign in
                </Link>
                <Link href="/auth?intent=candidate" className={buttonClass("primary", "sm")}>
                  Get started
                </Link>
              </div>
            ) : (
              <div className="relative">
                <button
                  onClick={() => {
                    setAccountOpen((v) => !v);
                    setNotifOpen(false);
                  }}
                  className="focus-ring flex items-center gap-1.5 rounded-full p-0.5 transition hover:bg-muted"
                  aria-label="Account menu"
                >
                  <Avatar
                    name={isAdmin ? "Nadeesha Wijeratne" : isEmployer ? company?.name ?? "Employer" : candidate?.name ?? "Candidate"}
                    color={isEmployer ? company?.logoColor : isAdmin ? "#334155" : "#0f766e"}
                    size="sm"
                    square
                  />
                  <ChevronsUpDown className="hidden h-3 w-3 text-muted-foreground sm:block" />
                </button>
                {accountOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setAccountOpen(false)} />
                    <div className="absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-xl border border-border bg-card shadow-pop animate-slide-up">
                      <div className="border-b border-border px-3.5 py-3">
                        <p className="truncate text-xs font-semibold">
                          {isAdmin ? "Nadeesha Wijeratne" : isEmployer ? company?.name : candidate?.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{roleLabels[store.session.role]} account</p>
                      </div>
                      <Link
                        href="/"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2 px-3.5 py-2.5 text-xs hover:bg-muted"
                      >
                        <Building2 className="h-3.5 w-3.5" /> Public job board
                      </Link>
                      {inWorkspace && (
                        <Link
                          href={isCandidate ? "/candidate/profile" : isEmployer ? "/employer/settings" : "/admin/access"}
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2 px-3.5 py-2.5 text-xs hover:bg-muted"
                        >
                          <Settings className="h-3.5 w-3.5" /> Workspace settings
                        </Link>
                      )}
                      <button
                        onClick={() => {
                          store.signOut();
                          setAccountOpen(false);
                          toast("Signed out. You can still browse as a guest.", "info");
                          router.push("/");
                        }}
                        className="flex w-full items-center gap-2 border-t border-border/70 px-3.5 py-2.5 text-xs text-destructive hover:bg-muted"
                      >
                        <LogOut className="h-3.5 w-3.5" /> Sign out
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex w-full flex-1 items-start">
        {inWorkspace && (
          <aside
            className={cn(
              "sticky top-14 hidden h-[calc(100vh-3.5rem)] shrink-0 flex-col border-r border-border bg-card/60 transition-[width] duration-200 lg:flex",
              collapsed ? "w-[68px]" : "w-[240px]",
            )}
          >
            <nav aria-label="Workspace navigation" className="scrollbar-thin flex-1 overflow-y-auto px-2.5 py-4">
              {panelNav.map((item, index) => {
                const active = isActive(item.href);
                const showHeading = Boolean(item.section && item.section !== panelNav[index - 1]?.section);
                const itemCount = item.counter ? counters[item.counter] : 0;
                return (
                  <React.Fragment key={item.href}>
                    {showHeading &&
                      (collapsed ? (
                        <div className="mx-1 mb-1 mt-4 h-px bg-border first:mt-0" />
                      ) : (
                        <p className={cn("micro-label px-2.5 pb-1.5", index === 0 ? "pt-0" : "pt-5")}>{item.section}</p>
                      ))}
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "group relative flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium transition-colors duration-150",
                        collapsed && "justify-center px-0",
                        active
                          ? "bg-muted text-foreground"
                          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                      )}
                    >
                      {active && (
                        <span className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-accent" />
                      )}
                      <item.icon
                        className={cn("h-[16px] w-[16px] shrink-0", active ? "text-foreground" : "text-muted-foreground/80")}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                      {!collapsed && itemCount > 0 && (
                        <span
                          className={cn(
                            "tnum ml-auto rounded px-1.5 py-0.5 text-[10px] font-semibold",
                            active ? "bg-foreground text-background" : "bg-muted text-muted-foreground",
                          )}
                        >
                          {itemCount}
                        </span>
                      )}
                      {collapsed && itemCount > 0 && (
                        <span className="absolute right-2 top-1.5 h-1.5 w-1.5 rounded-full bg-accent" />
                      )}
                    </Link>
                  </React.Fragment>
                );
              })}
            </nav>

            <div className="border-t border-border p-2.5">
              {!collapsed && (
                <div className="mb-2 rounded-lg border border-border bg-background/60 px-2.5 py-2">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-foreground">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
                    </span>
                    Phase {store.phase} · {store.phase === 2 ? "ATS enabled" : "Core marketplace"}
                  </p>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-muted-foreground">
                    {store.phase === 2 ? "Pipeline stages, interviews and offers are live." : "Switch phase in demo controls."}
                  </p>
                </div>
              )}
              <button
                onClick={() => setCollapsed((v) => !v)}
                className={cn(
                  "flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-[11px] font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground",
                  collapsed && "justify-center px-0",
                )}
                aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
              >
                {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
                {!collapsed && "Collapse"}
              </button>
            </div>
          </aside>
        )}

        <main className={cn("min-w-0 flex-1", inWorkspace && "pb-20")}>{children}</main>
      </div>

      {!inWorkspace && (
        <footer className="border-t border-border bg-card/50 px-4 py-5">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-2 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>© 2027 Career141 · Explainable hiring for Sri Lanka</p>
            <p className="flex items-center gap-2">
              <span>
                {COUNTRIES[store.country].label} · {COUNTRIES[store.country].currency}
              </span>
              <span aria-hidden>·</span>
              <span>All salaries and prices converted</span>
            </p>
          </div>
        </footer>
      )}

      {inWorkspace && (
        <DemoDock
          onOpenPalette={() => setPaletteOpen(true)}
          onSwitch={switchPanel}
          activityCount={activityCount}
          onReset={() => {
            store.resetDemo();
            toast("Demo data restored to the seeded state", "success");
            router.push("/");
          }}
        />
      )}

      {navOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" onClick={() => setNavOpen(false)} />
          <div className="absolute left-0 top-0 flex h-full w-[286px] flex-col border-r border-border bg-card shadow-pop animate-slide-in-right">
            <div className="flex h-14 items-center justify-between border-b border-border px-4">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-foreground text-[10px] font-bold text-background">
                  C141
                </span>
                Career141
              </span>
              <button onClick={() => setNavOpen(false)} aria-label="Close navigation" className="rounded p-1 hover:bg-muted">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="scrollbar-thin flex-1 overflow-y-auto p-2.5">
              {panelNav.length > 0 ? (
                panelNav.map((item, index) => {
                  const active = isActive(item.href);
                  const showHeading = Boolean(item.section && item.section !== panelNav[index - 1]?.section);
                  const itemCount = item.counter ? counters[item.counter] : 0;
                  return (
                    <React.Fragment key={item.href}>
                      {showHeading && (
                        <p className={cn("micro-label px-2.5 pb-1.5", index === 0 ? "pt-0" : "pt-5")}>{item.section}</p>
                      )}
                      <Link
                        href={item.href}
                        onClick={() => setNavOpen(false)}
                        className={cn(
                          "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium",
                          active ? "bg-muted text-foreground" : "text-muted-foreground",
                        )}
                      >
                        <item.icon className="h-4 w-4" /> {item.label}
                        {itemCount > 0 && (
                          <span className="tnum ml-auto rounded bg-background px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            {itemCount}
                          </span>
                        )}
                      </Link>
                    </React.Fragment>
                  );
                })
              ) : (
                <div className="space-y-1">
                  {standaloneLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setNavOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] text-muted-foreground hover:bg-muted"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <div className="border-t border-border p-2.5">
              <p className="micro-label px-2.5 pb-1.5">Demo panel</p>
              <div className="grid grid-cols-2 gap-1">
                {(["guest", "candidate", "employer", "admin"] as Role[]).map((role) => (
                  <button
                    key={role}
                    onClick={() => {
                      switchPanel(role);
                      setNavOpen(false);
                    }}
                    className={cn(
                      "rounded-md border px-2 py-1.5 text-[11px] font-medium",
                      store.session.role === role ? "border-foreground/20 bg-muted text-foreground" : "border-border text-muted-foreground",
                    )}
                  >
                    {roleLabels[role]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Breadcrumbs({ trail }: { trail: { label: string }[] }) {
  return (
    <div className="flex min-w-0 items-center gap-1.5 text-[12px]">
      {trail.map((item, i) => (
        <React.Fragment key={`${item.label}-${i}`}>
          {i > 0 && <ChevronLeft className="h-3 w-3 rotate-180 text-muted-foreground/50" />}
          <span className={cn("truncate", i === trail.length - 1 ? "font-medium text-foreground" : "text-muted-foreground")}>
            {item.label}
          </span>
        </React.Fragment>
      ))}
    </div>
  );
}

function currentLabel(nav: NavItem[], pathname: string) {
  const match = [...nav].sort((a, b) => b.href.length - a.href.length).find((n) => pathname === n.href || pathname.startsWith(`${n.href}/`));
  return match?.label ?? (pathname.split("/").filter(Boolean).pop()?.replace(/-/g, " ") ?? "Overview");
}

function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.round(hrs / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

function DemoDock({
  onOpenPalette,
  onSwitch,
  onReset,
  activityCount,
}: {
  onOpenPalette: () => void;
  onSwitch: (role: Role) => void;
  onReset: () => void;
  activityCount: number;
}) {
  const store = usePlatformStore();
  const [open, setOpen] = React.useState(false);
  const roles: Role[] = ["guest", "candidate", "employer", "admin"];

  return (
    <div className="no-print fixed bottom-3 right-3 z-[85] flex flex-col items-end gap-2">
      {open && (
        <div className="w-[290px] overflow-hidden rounded-xl border border-slate-700/60 bg-slate-900 text-slate-100 shadow-pop animate-slide-up">
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-2.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">Demo controls</p>
              <p className="mt-0.5 text-[10px] text-slate-500">Local data · not a real account</p>
            </div>
            <span className="flex items-center gap-1 text-[10px] text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Live
            </span>
          </div>
          <div className="p-2">
            <div className="grid grid-cols-2 gap-1">
              {roles.map((role) => (
                <button
                  key={role}
                  onClick={() => {
                    onSwitch(role);
                    setOpen(false);
                  }}
                  className={cn(
                    "rounded-md px-2 py-1.5 text-left text-[11px] font-medium transition",
                    store.session.role === role
                      ? "bg-white/10 text-white ring-1 ring-white/15"
                      : "text-slate-400 hover:bg-white/5 hover:text-slate-200",
                  )}
                >
                  {roleLabels[role]}
                </button>
              ))}
            </div>
            <div className="mt-2 flex gap-1">
              {[1, 2].map((p) => (
                <button
                  key={p}
                  onClick={() => store.setPhase(p as 1 | 2)}
                  className={cn(
                    "flex-1 rounded-md border px-2 py-1.5 text-[10px] font-medium transition",
                    store.phase === p
                      ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                      : "border-white/10 text-slate-400 hover:text-slate-200",
                  )}
                >
                  Phase {p}
                  {p === 2 ? " · ATS" : " · Core"}
                </button>
              ))}
            </div>
            <div className="mt-2 flex gap-1">
              <button
                onClick={onOpenPalette}
                className="flex flex-1 items-center justify-center gap-1 rounded-md border border-white/10 px-2 py-1.5 text-[10px] text-slate-300 hover:bg-white/5"
              >
                <Search className="h-3 w-3" /> Search
              </button>
              <button
                onClick={onReset}
                className="flex flex-1 items-center justify-center gap-1 rounded-md border border-white/10 px-2 py-1.5 text-[10px] text-slate-300 hover:bg-white/5"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex h-9 items-center gap-2 rounded-full border border-slate-700/70 bg-slate-900 pl-2.5 pr-3 text-[11px] font-medium text-slate-200 shadow-pop transition hover:bg-slate-800"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
          <Sparkles className="h-3 w-3" />
        </span>
        <span className="hidden sm:inline">Demo</span>
        <span className="text-slate-400">·</span>
        <span>{roleLabels[store.session.role]}</span>
        {activityCount > 0 && (
          <span className="tnum rounded-full bg-white/10 px-1.5 text-[10px] text-slate-300">{activityCount}</span>
        )}
        <ChevronDown className={cn("h-3 w-3 text-slate-500 transition", open && "rotate-180")} />
      </button>
    </div>
  );
}

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const store = usePlatformStore();
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const liveJobs = store.jobs.filter((j) => j.publicationState === "Live");
  const q = query.trim().toLowerCase();
  const jobResults = (q
    ? liveJobs.filter((j) => `${j.title} ${j.location.city} ${j.jobFunction}`.toLowerCase().includes(q))
    : liveJobs.slice(0, 4)
  ).slice(0, 5);

  const navTargets = [
    { label: "Find jobs", href: "/candidate/jobs" },
    { label: "Employer applications", href: "/employer/applications" },
    { label: "Candidate search", href: "/employer/search" },
    { label: "Post a vacancy", href: "/employer/jobs/new" },
    { label: "Admin verification", href: "/admin/verification" },
    { label: "Billing & invoices", href: "/employer/billing" },
  ].filter((n) => !q || n.label.toLowerCase().includes(q));

  if (!open) return null;

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center px-3 pt-[12vh]">
      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick search"
        className="relative z-10 w-full max-w-[560px] overflow-hidden rounded-xl border border-border bg-card shadow-pop animate-slide-up"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-3.5">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") go(jobResults[0] ? `/jobs/${jobResults[0].id}` : "/jobs");
            }}
            placeholder="Search jobs, people or jump to a screen…"
            className="h-11 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/60"
          />
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">Esc</kbd>
        </div>
        <div className="scrollbar-thin max-h-[52vh] overflow-y-auto p-1.5">
          {jobResults.length > 0 && (
            <>
              <p className="micro-label px-2 py-1.5">Vacancies</p>
              {jobResults.map((job) => (
                <button
                  key={job.id}
                  onClick={() => go(`/jobs/${job.id}`)}
                  className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left transition hover:bg-muted"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-md bg-muted text-[10px] font-bold">
                    {initials(job.title)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">{job.title}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {job.location.islandWide ? "Island Wide" : job.location.city} · {job.employmentType}
                    </span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/60" />
                </button>
              ))}
            </>
          )}
          {navTargets.length > 0 && (
            <>
              <p className="micro-label px-2 pb-1.5 pt-2.5">Jump to</p>
              {navTargets.map((item) => (
                <button
                  key={item.href}
                  onClick={() => go(item.href)}
                  className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-[13px] transition hover:bg-muted"
                >
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  {item.label}
                </button>
              ))}
            </>
          )}
          {jobResults.length === 0 && navTargets.length === 0 && (
            <p className="px-3 py-8 text-center text-xs text-muted-foreground">No matches for “{query}”.</p>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-border bg-muted/30 px-3 py-1.5 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Check className="h-3 w-3" /> Search covers live vacancies only
          </span>
          <span>Enter to open</span>
        </div>
      </div>
    </div>
  );
}

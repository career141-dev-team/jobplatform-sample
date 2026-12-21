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
import { cn, COUNTRIES } from "@/lib/utils";
import { usePlatformStore } from "@/store/usePlatformStore";
import { areaOf, useAuthStore } from "@/store/useAuthStore";
import { noticeText, useBell } from "@/lib/candidate";
import { adminCan } from "@/lib/admin";
import type { CountryCode } from "@/types";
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
  { href: "/employer/applications", label: "Applications", icon: Inbox, section: "Hiring" },
  { href: "/employer/messages", label: "Messages", icon: MessageSquare, section: "Hiring" },
  { href: "/employer/company", label: "Company", icon: Building2, section: "Account" },
];

export const adminNav: NavItem[] = [
  { href: "/admin", label: "Overview", icon: Gauge, section: "Operations" },
  { href: "/admin/jobs", label: "Held jobs", icon: Briefcase, section: "Operations" },
  { href: "/admin/candidates", label: "Duplicate CVs", icon: Users, section: "Operations" },
  { href: "/admin/support", label: "Support", icon: LifeBuoy, section: "Support" },
];

const areaLabels = { candidate: "Candidate", employer: "Employer", admin: "Admin" } as const;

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
  const signOutReal = useAuthStore((s) => s.signOut);
  const [navOpen, setNavOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [accountOpen, setAccountOpen] = React.useState(false);

  const isCandidate = pathname.startsWith("/candidate");
  const isEmployer = pathname.startsWith("/employer");
  const isAdmin = pathname.startsWith("/admin");
  const inWorkspace = isCandidate || isEmployer || isAdmin;
  const staffRoles = useAuthStore((s) => s.user?.roles) ?? [];
  const adminMenu = adminNav.filter((n) => n.href === "/admin" || adminCan(staffRoles, n.href.split("/")[2] as "jobs" | "candidates" | "support"));
  const panelNav = isCandidate ? candidateNav : isEmployer ? employerNav : isAdmin ? adminMenu : [];
  // Who is signed in comes from GET /auth/me. Only the candidate's bell and message badge are on the real API; the other areas have no bell yet.
  const authUser = useAuthStore((s) => s.user);
  const company = authUser?.companies?.[0]?.company;
  const who = (isEmployer ? company?.name : authUser?.fullName) || authUser?.email || "";
  const realBell = isCandidate && authUser?.kind === "CANDIDATE";
  const bell = useBell(realBell);
  const notifications = realBell
    ? bell.items.map((n) => {
        const t = noticeText(n);
        return { id: n.id, title: t.title, body: t.body, href: t.href, at: n.createdAt, read: !!n.readAt };
      })
    : [];
  const unread = realBell ? bell.unread : 0;

  const counters = { candidateMessages: realBell ? bell.messages : 0, employerNew: 0, employerMessages: 0, adminQueue: 0 };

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

            {realBell && (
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
                            void bell.markAll();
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
                              void bell.markOne(n.id);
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

            {!authUser ? (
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
                    name={who || "Account"}
                    color={isAdmin ? "#334155" : isEmployer ? "#1d4ed8" : "#0f766e"}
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
                          {who}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{isAdmin ? "Admin" : isEmployer ? "Employer" : "Candidate"} account</p>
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
                          href={isCandidate ? "/candidate/profile" : isEmployer ? "/employer/company" : "/admin"}
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2 px-3.5 py-2.5 text-xs hover:bg-muted"
                        >
                          <Settings className="h-3.5 w-3.5" /> Workspace settings
                        </Link>
                      )}
                      <button
                        onClick={async () => {
                          try {
                            await signOutReal();
                          } catch {
                            toast("Could not sign out. Check your connection and try again.", "error");
                            return;
                          }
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

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const me = useAuthStore((s) => s.user);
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

  const q = query.trim().toLowerCase();

  const navTargets = [
    { label: "Find jobs", href: "/jobs", area: null },
    { label: "My applications", href: "/candidate/applications", area: "candidate" },
    { label: "Employer applications", href: "/employer/applications", area: "employer" },
    { label: "Post a vacancy", href: "/employer/jobs/new", area: "employer" },
    { label: "Held jobs", href: "/admin/jobs", area: "admin" },
  ].filter((n) => (n.area === null || (me && areaOf(me) === n.area)) && (!q || n.label.toLowerCase().includes(q)));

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
              if (e.key === "Enter") go(query.trim() ? `/jobs?q=${encodeURIComponent(query.trim())}` : "/jobs");
            }}
            placeholder="Search jobs, people or jump to a screen…"
            className="h-11 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/60"
          />
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">Esc</kbd>
        </div>
        <div className="scrollbar-thin max-h-[52vh] overflow-y-auto p-1.5">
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
          {navTargets.length === 0 && (
            <p className="px-3 py-8 text-center text-xs text-muted-foreground">No matches for “{query}”.</p>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-border bg-muted/30 px-3 py-1.5 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Check className="h-3 w-3" /> Enter searches live vacancies
          </span>
          <span>Enter to open</span>
        </div>
      </div>
    </div>
  );
}

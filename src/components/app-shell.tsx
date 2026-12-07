"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Award,
  BarChart3,
  Bell,
  ChevronDown,
  Code2,
  FileCheck2,
  FileSpreadsheet,
  FolderGit2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserCheck,
  UserPen,
  Users,
  X,
} from "lucide-react";
import { Navbar, type NavUser } from "@/components/navbar";
import { ThemeToggle } from "@/components/theme-provider";
import { Badge, Button } from "@/components/ui";
import { cn, initials } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  matchView?: string;
  matchPath?: string;
  icon: React.ComponentType<{ className?: string }>;
}

function SidebarContent({
  user,
  onNavigate,
}: {
  user: NavUser;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const isEvaluator = user.role === "COORDINATOR" && user.evaluatorAssigned;
  const currentView = searchParams.get("view") || "overview";

  const coordinatorItems: NavItem[] = [
    { label: "Dashboard", href: "/coordinator/dashboard", matchPath: "/coordinator/dashboard", matchView: "overview", icon: LayoutDashboard },
    { label: "Student Management", href: "/coordinator/dashboard?view=students", matchPath: "/coordinator/dashboard", matchView: "students", icon: Users },
    { label: "Document Verification", href: "/coordinator/dashboard?view=verification", matchPath: "/coordinator/dashboard", matchView: "verification", icon: FileCheck2 },
    { label: "Academic & Analytics", href: "/coordinator/dashboard?view=analytics", matchPath: "/coordinator/dashboard", matchView: "analytics", icon: BarChart3 },
    { label: "Reports & Exports", href: "/coordinator/dashboard?view=reports", matchPath: "/coordinator/dashboard", matchView: "reports", icon: FileSpreadsheet },
    { label: "Settings", href: "/coordinator/dashboard?view=settings", matchPath: "/coordinator/dashboard", matchView: "settings", icon: Settings },
  ];

  const studentItems: NavItem[] = [
    { label: "Dashboard", href: "/my-submission", matchPath: "/my-submission", matchView: "overview", icon: LayoutDashboard },
    { label: "Academic Details", href: "/my-submission?view=academics", matchPath: "/my-submission", matchView: "academics", icon: GraduationCap },
    { label: "Certifications", href: "/my-submission?view=documents", matchPath: "/my-submission", matchView: "documents", icon: Award },
    { label: "Projects & Full Stack", href: "/my-submission?view=projects", matchPath: "/my-submission", matchView: "projects", icon: FolderGit2 },
    { label: "Coding Platforms", href: "/my-submission?view=coding", matchPath: "/my-submission", matchView: "coding", icon: Code2 },
    { label: "Settings", href: "/my-submission?view=settings", matchPath: "/my-submission", matchView: "settings", icon: Settings },
  ];

  function isActiveItem(item: NavItem) {
    if (item.matchPath && pathname !== item.matchPath) return false;
    if (item.matchView) {
      return currentView === item.matchView;
    }
    return pathname === item.href;
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/login", { method: "DELETE" });
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
      onNavigate?.();
    }
  }

  const roleLabel = isEvaluator
    ? "Evaluator Coordinator"
    : user.role === "COORDINATOR"
    ? "Coordinator"
    : "Student";

  return (
    <div className="flex h-full flex-col bg-card">
      {/* Brand header */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
        <Link
          href={isEvaluator ? "/coordinator/dashboard" : "/my-submission"}
          onClick={onNavigate}
          className="flex items-center gap-2.5"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-700 text-white dark:bg-emerald-600">
            <GraduationCap className="h-4 w-4" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold tracking-tight text-foreground leading-none">
              Placement Metrics
            </span>
            <span className="mt-0.5 text-[10px] font-medium text-muted-foreground leading-none">
              SRM School of Computing
            </span>
          </div>
        </Link>
      </div>

      {/* Navigation groups */}
      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4 scrollbar-thin">
        <div>
          <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {isEvaluator ? "Evaluation Workspace" : "Student Workspace"}
          </p>
          <nav className="space-y-0.5">
            {(isEvaluator ? coordinatorItems : studentItems).map((item) => {
              const Icon = item.icon;
              const active = isActiveItem(item);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors",
                    active
                      ? "bg-emerald-50 text-emerald-800 font-semibold dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-muted-foreground"
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Collapsible secondary group for coordinators or quick edit link for students */}
        {isEvaluator ? (
          <div>
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
            >
              <span>Personal Profile</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform",
                  profileOpen && "rotate-180"
                )}
              />
            </button>
            {profileOpen && (
              <nav className="mt-1 space-y-0.5">
                <Link
                  href="/my-submission"
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors",
                    pathname === "/my-submission"
                      ? "bg-emerald-50 text-emerald-800 font-semibold dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <UserCheck className="h-4 w-4 shrink-0" />
                  <span>My Submission</span>
                </Link>
                <Link
                  href="/student/submit"
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors",
                    pathname === "/student/submit"
                      ? "bg-emerald-50 text-emerald-800 font-semibold dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <UserPen className="h-4 w-4 shrink-0" />
                  <span>Update Profile</span>
                </Link>
              </nav>
            )}
          </div>
        ) : (
          <div>
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Profile Actions
            </p>
            <nav className="space-y-0.5">
              <Link
                href="/student/submit"
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors",
                  pathname === "/student/submit"
                    ? "bg-emerald-50 text-emerald-800 font-semibold dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <UserPen className="h-4 w-4 shrink-0" />
                <span>Edit Registration</span>
              </Link>
              <Link
                href="/#matrix"
                onClick={onNavigate}
                className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <BarChart3 className="h-4 w-4 shrink-0" />
                <span>100-Mark Rubric</span>
              </Link>
            </nav>
          </div>
        )}
      </div>

      {/* User Footer */}
      <div className="border-t border-border p-3">
        <div className="flex items-center gap-2.5 rounded-md bg-muted/60 p-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-emerald-700 text-xs font-semibold text-white dark:bg-emerald-600">
            {initials(user.fullName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">
              {user.fullName}
            </p>
            <p className="truncate text-[10px] text-muted-foreground">{roleLabel}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleSignOut}
          disabled={signingOut}
          className="mt-2 w-full justify-start gap-2 text-xs text-muted-foreground hover:text-red-600 dark:hover:text-red-400"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{signingOut ? "Signing out…" : "Sign out"}</span>
        </Button>
      </div>
    </div>
  );
}

export function AppShell({
  user,
  children,
}: {
  user: NavUser | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const isWorkspaceRoute =
    Boolean(user) &&
    (pathname.startsWith("/coordinator") ||
      pathname.startsWith("/my-submission") ||
      pathname.startsWith("/student/submit"));

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!user || !isWorkspaceRoute) return;
    let alive = true;
    fetch("/api/notifications", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => {
        if (alive && b && typeof b.unread === "number") {
          setUnreadCount(b.unread);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user, isWorkspaceRoute, pathname]);

  if (!isWorkspaceRoute || !user) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar user={user} />
        <main className="flex-1">{children}</main>
        <footer className="mt-16 border-t border-border bg-card">
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-700 text-white dark:bg-emerald-600">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    SRM Institute of Science and Technology · School of Computing
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Placement Matrix Evaluation Portal · Batches 2022–2026 &amp; 2023–2027
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <Link href="/#matrix" className="hover:text-foreground">
                  100-Mark Rubric
                </Link>
                <Link href="/student/submit" className="hover:text-foreground">
                  Registration
                </Link>
                <Link href="/login" className="hover:text-foreground">
                  Portal Login
                </Link>
                <Link href="/#contributors" className="hover:text-foreground">
                  Contributors
                </Link>
              </div>
            </div>
            <div className="mt-6 flex flex-col items-start justify-between gap-2 border-t border-border pt-4 text-[11px] text-muted-foreground sm:flex-row sm:items-center">
              <span>
                &copy; {new Date().getFullYear()} SRM School of Computing Placement Cell
              </span>
              <span>placement.computing@srmist.edu.in</span>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  const isEvaluator = user.role === "COORDINATOR" && user.evaluatorAssigned;
  const roleBadge = isEvaluator
    ? "Evaluator"
    : user.role === "COORDINATOR"
    ? "Coordinator"
    : "Student";

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-border md:block">
        <div className="sticky top-0 h-screen">
          <Suspense fallback={<div className="h-full bg-card" />}>
            <SidebarContent user={user} />
          </Suspense>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-64 flex-col border-r border-border bg-card shadow-lg">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="absolute right-3 top-3.5 inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Close navigation drawer"
            >
              <X className="h-4 w-4" />
            </button>
            <Suspense fallback={<div className="h-full bg-card" />}>
              <SidebarContent user={user} onNavigate={() => setDrawerOpen(false)} />
            </Suspense>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-muted md:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">AO1 Cohort</span>
              <span>·</span>
              <span>Batches 2022–2026 &amp; 2023–2027</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href={isEvaluator ? "/coordinator/dashboard?view=settings" : "/my-submission?view=settings"}
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              title="Notifications & alerts"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>

            <ThemeToggle />

            <div className="hidden items-center gap-2 rounded-md border border-border bg-muted/40 px-2.5 py-1 sm:flex">
              <span className="max-w-[140px] truncate text-xs font-medium text-foreground">
                {user.fullName}
              </span>
              <Badge variant="outline" className="text-[10px]">
                {roleBadge}
              </Badge>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

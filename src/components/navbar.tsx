"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  GraduationCap,
  LogOut,
  Menu,
  X,
  LogIn,
  UserPlus,
  LayoutDashboard,
} from "lucide-react";
import { Button } from "@/components/ui";
import { ThemeToggle } from "@/components/theme-provider";

export interface NavUser {
  fullName: string;
  role: string;
  evaluatorAssigned: boolean;
  registerNumber?: string;
  email?: string;
}

export function Navbar({ user }: { user: NavUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/login", { method: "DELETE" });
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
      setMobileOpen(false);
    }
  }

  const isCoordinator = user?.role === "COORDINATOR" && user.evaluatorAssigned;
  const dashboardHref = isCoordinator ? "/coordinator/dashboard" : "/my-submission";

  const navLinks = [
    { href: "/", label: "Overview" },
    { href: "/#matrix", label: "Scoring Rubric" },
    { href: "/#contributors", label: "Team" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-2.5 transition-opacity hover:opacity-90"
          onClick={() => setMobileOpen(false)}
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-700 text-white dark:bg-emerald-600">
            <GraduationCap className="h-4 w-4" />
          </div>
          <div className="flex flex-col text-left">
            <span className="text-sm font-semibold tracking-tight text-foreground leading-none">
              Placement Metrics
            </span>
            <span className="mt-0.5 text-[11px] text-muted-foreground leading-none">
              SRM School of Computing
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Right Actions */}
        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />

          {user ? (
            <div className="flex items-center gap-2">
              <Link href={dashboardHref}>
                <Button size="sm" className="h-8 gap-1.5">
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  <span>Open Portal</span>
                </Button>
              </Link>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSignOut}
                disabled={signingOut}
                className="h-8 gap-1.5 text-muted-foreground hover:text-red-600 dark:hover:text-red-400"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign out</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="outline" size="sm" className="h-8 gap-1.5">
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign in</span>
                </Button>
              </Link>
              <Link href="/student/submit">
                <Button size="sm" className="h-8 gap-1.5">
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Register</span>
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors hover:bg-muted"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-border bg-card p-4 md:hidden">
          <nav className="flex flex-col space-y-1">
            {navLinks.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-3 border-t border-border pt-3">
            {user ? (
              <div className="flex flex-col gap-2">
                <Link href={dashboardHref} onClick={() => setMobileOpen(false)}>
                  <Button className="w-full justify-center gap-1.5">
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    <span>Open Portal ({user.fullName})</span>
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="w-full justify-center gap-1.5 text-red-600 dark:text-red-400"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign out</span>
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full justify-center">
                    Sign in
                  </Button>
                </Link>
                <Link href="/student/submit" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full justify-center">Register</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

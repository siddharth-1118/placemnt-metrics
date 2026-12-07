import type { Metadata } from "next";
import "./globals.css";
import { getSessionUser } from "@/lib/auth";
import { ThemeProvider } from "@/components/theme-provider";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = {
  title: {
    default: "Placement Metrics · SRM School of Computing",
    template: "%s · Placement Metrics",
  },
  description:
    "Official placement evaluation and matrix calculation portal for SRM Institute of Science and Technology, School of Computing.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <ThemeProvider>
          <AppShell
            user={
              user
                ? {
                    fullName: user.fullName,
                    role: user.role,
                    evaluatorAssigned: user.evaluatorAssigned,
                    registerNumber: user.registerNumber,
                    email: user.email,
                  }
                : null
            }
          >
            {children}
          </AppShell>
        </ThemeProvider>
      </body>
    </html>
  );
}

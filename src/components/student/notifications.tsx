"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Bell, BellOff, Info, Loader2 } from "lucide-react";
import { Badge, Button, Card, CardContent } from "@/components/ui";

interface NotificationDto {
  id: string;
  title: string;
  body: string;
  kind: string;
  readAt: string | null;
  createdAt: string;
}

function timeAgo(iso: string): string {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export function NotificationBell() {
  const [items, setItems] = useState<NotificationDto[] | null>(null);
  const [expanded, setExpanded] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) {
        const b = await res.json();
        setItems(b.notifications ?? []);
        if ((b.unread ?? 0) > 0) {
          fetch("/api/notifications", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: "{}",
          }).catch(() => {});
        }
      } else {
        setItems([]);
      }
    } catch {
      setItems([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (items === null) {
    return (
      <Card>
        <CardContent className="flex items-center gap-2 pt-4 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Checking notifications…
        </CardContent>
      </Card>
    );
  }

  const unread = items.filter((n) => !n.readAt);
  const visible = expanded ? items : unread.length > 0 ? unread : items.slice(0, 2);

  if (items.length === 0) return null;

  return (
    <Card className={unread.length > 0 ? "border-amber-300 dark:border-amber-800/60" : undefined}>
      <CardContent className="space-y-3 pt-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            {unread.length > 0 ? (
              <>
                <Bell className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span>Notifications</span>
                <Badge variant="warning">{unread.length} new</Badge>
              </>
            ) : (
              <>
                <BellOff className="h-4 w-4 text-muted-foreground" />
                <span>Recent Notices</span>
              </>
            )}
          </div>
          {items.length > visible.length && (
            <Button variant="ghost" size="sm" onClick={() => setExpanded((v) => !v)}>
              {expanded ? "Show less" : `Show all (${items.length})`}
            </Button>
          )}
        </div>

        <ul className="space-y-2">
          {visible.map((n) => (
            <li
              key={n.id}
              className={`flex items-start gap-2.5 rounded-md border px-3 py-2.5 text-xs ${
                n.kind === "WARNING"
                  ? "border-amber-200 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/30"
                  : "border-border bg-muted/30"
              } ${n.readAt ? "opacity-75" : ""}`}
            >
              {n.kind === "WARNING" ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              ) : (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-foreground">{n.title}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{n.body}</p>
              </div>
              <span className="shrink-0 text-[11px] text-muted-foreground">
                {timeAgo(n.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

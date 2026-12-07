"use client";

import { Code2, ExternalLink } from "lucide-react";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { fmtNumber } from "@/lib/utils";
import type { LeetcodeScrapedData } from "@/lib/types";

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-md border border-border bg-muted/30 p-2.5 text-xs">
      <p className="tnum font-mono text-sm font-bold text-foreground">{value}</p>
      <p className="mt-0.5 text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}

export function LeetcodeCard({ data }: { data: LeetcodeScrapedData }) {
  const diffRows: [string, number, string, string][] = [
    ["Easy", data.solvedEasy, "text-emerald-700 dark:text-emerald-400", "bg-emerald-600"],
    ["Medium", data.solvedMedium, "text-amber-700 dark:text-amber-400", "bg-amber-500"],
    ["Hard", data.solvedHard, "text-red-700 dark:text-red-400", "bg-red-600"],
  ];

  return (
    <Card>
      <CardHeader className="flex-row items-center gap-3 space-y-0 border-b border-border pb-3">
        {data.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={data.avatarUrl}
            alt={data.username}
            className="h-10 w-10 rounded-md border border-border object-cover"
          />
        ) : (
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <Code2 className="h-5 w-5" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <CardTitle className="truncate">{data.name ?? data.username}</CardTitle>
            <Badge variant="success">Synced</Badge>
          </div>
          <a
            href={data.profileUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-700 hover:underline dark:text-emerald-400"
          >
            @{data.username} <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        {data.ranking !== null && (
          <Badge variant="outline" className="tnum font-mono">
            Rank #{fmtNumber(data.ranking)}
          </Badge>
        )}
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat value={fmtNumber(data.solvedTotal)} label="Total Solved" />
          <Stat
            value={data.contestRating !== null ? fmtNumber(Math.round(data.contestRating)) : "—"}
            label="Contest Rating"
          />
          <Stat
            value={data.attendedContests !== null ? fmtNumber(data.attendedContests) : "—"}
            label="Contests"
          />
          <Stat
            value={data.topPercentage !== null ? `Top ${data.topPercentage}%` : "—"}
            label="Percentile"
          />
        </div>

        <div className="rounded-md border border-border bg-muted/20 p-3">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-foreground">Solved by Difficulty</span>
            <span className="tnum font-mono text-[11px] text-muted-foreground">
              {data.solvedTotal} total
            </span>
          </div>
          <div className="flex h-2 overflow-hidden rounded-full bg-muted">
            {data.solvedTotal > 0 &&
              diffRows.map(([label, n, _, bg]) => (
                <span
                  key={label}
                  title={`${label}: ${n}`}
                  className={bg}
                  style={{ width: `${(n / data.solvedTotal) * 100}%` }}
                />
              ))}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px]">
            {diffRows.map(([label, n, textClr]) => (
              <span key={label} className="flex items-center gap-1">
                <span className="text-muted-foreground">{label}:</span>
                <span className={`tnum font-mono font-bold ${textClr}`}>{n}</span>
              </span>
            ))}
          </div>
        </div>

        {data.badges && data.badges.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs font-medium text-foreground">
              Earned Badges ({data.badges.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {data.badges.map((b) => (
                <Badge key={b.name} variant="secondary" className="text-[11px]">
                  {b.name}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

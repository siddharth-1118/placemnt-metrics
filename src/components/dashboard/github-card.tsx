"use client";

import { ExternalLink, Github, GitFork, Star } from "lucide-react";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { fmtNumber } from "@/lib/utils";
import type { GithubScrapedData } from "@/lib/types";

const LEVEL_CLASSES = [
  "bg-muted",
  "bg-emerald-200 dark:bg-emerald-950",
  "bg-emerald-400 dark:bg-emerald-800",
  "bg-emerald-600 dark:bg-emerald-600",
  "bg-emerald-800 dark:bg-emerald-400",
];

function intensity(count: number): number {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 9) return 3;
  return 4;
}

export function ContributionHeatmap({ days }: { days: { date: string; count: number }[] }) {
  if (!days.length) {
    return (
      <p className="text-xs text-muted-foreground">
        Contribution calendar unavailable for this profile.
      </p>
    );
  }
  const first = new Date(days[0].date + "T00:00:00Z");
  const pad = (first.getUTCDay() + 6) % 7;
  const cells: ({ date: string; count: number } | null)[] = [
    ...Array.from({ length: pad }, () => null),
    ...days,
  ];
  const weeks: ({ date: string; count: number } | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  const visibleWeeks = weeks.slice(-53);

  return (
    <div className="overflow-x-auto pb-1 scrollbar-thin">
      <div className="flex gap-[3px]">
        {visibleWeeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-[3px]">
            {Array.from({ length: 7 }, (_, di) => {
              const day = week[di];
              if (!day) return <div key={di} className="h-2.5 w-2.5 bg-transparent" />;
              return (
                <div
                  key={day.date}
                  title={`${day.count} contribution${day.count === 1 ? "" : "s"} on ${day.date}`}
                  className={`h-2.5 w-2.5 rounded-[2px] ${LEVEL_CLASSES[intensity(day.count)]}`}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-[10px] text-muted-foreground">
        <span>Less</span>
        {LEVEL_CLASSES.map((c, i) => (
          <span key={i} className={`h-2.5 w-2.5 rounded-[2px] ${c}`} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}

export function GithubCard({ data }: { data: GithubScrapedData }) {
  const stats = [
    { label: "Repos", value: fmtNumber(data.publicRepos) },
    { label: "Stars", value: fmtNumber(data.totalStars) },
    { label: "Forks", value: fmtNumber(data.totalForks) },
    { label: "1y Commits", value: fmtNumber(data.contributionsLastYear) },
    { label: "Followers", value: fmtNumber(data.followers) },
  ];

  return (
    <Card>
      <CardHeader className="flex-row items-center gap-3 space-y-0 border-b border-border pb-3">
        {data.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={data.avatarUrl}
            alt={data.login}
            className="h-10 w-10 rounded-md border border-border object-cover"
          />
        ) : (
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <Github className="h-5 w-5" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <CardTitle className="truncate">{data.name ?? data.login}</CardTitle>
            <Badge variant="success">Synced</Badge>
          </div>
          <a
            href={data.profileUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-700 hover:underline dark:text-emerald-400"
          >
            @{data.login} <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {stats.map((s) => (
            <div key={s.label} className="rounded-md border border-border bg-muted/30 p-2.5 text-xs">
              <p className="tnum font-mono text-sm font-bold text-foreground">{s.value}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="rounded-md border border-border bg-muted/20 p-3">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-foreground">Contribution Activity (1 Year)</span>
            <span className="tnum font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              {data.contributionsLastYear} commits
            </span>
          </div>
          <ContributionHeatmap days={data.contributionCalendar} />
        </div>

        {data.languages.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs font-medium text-foreground">Top Languages</p>
            <div className="flex h-2 overflow-hidden rounded-full bg-muted">
              {data.languages.map((l, idx) => (
                <span
                  key={l.name}
                  title={`${l.name} · ${l.pct}%`}
                  style={{ width: `${l.pct}%` }}
                  className={
                    idx === 0
                      ? "bg-emerald-700 dark:bg-emerald-500"
                      : idx === 1
                      ? "bg-emerald-500 dark:bg-emerald-400"
                      : idx === 2
                      ? "bg-slate-600 dark:bg-slate-400"
                      : "bg-slate-400 dark:bg-slate-600"
                  }
                />
              ))}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
              {data.languages.map((l) => (
                <span key={l.name}>
                  <strong className="text-foreground">{l.name}</strong> {l.pct}%
                </span>
              ))}
            </div>
          </div>
        )}

        {data.topRepos.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs font-medium text-foreground">Featured Repositories</p>
            <ul className="space-y-1.5">
              {data.topRepos.slice(0, 4).map((r) => (
                <li
                  key={r.name}
                  className="rounded-md border border-border bg-muted/20 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                    >
                      {r.name}
                    </a>
                    <div className="flex items-center gap-2.5 text-muted-foreground">
                      {r.language && (
                        <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                          {r.language}
                        </Badge>
                      )}
                      <span className="tnum flex items-center gap-0.5 text-[11px]">
                        <Star className="h-3 w-3 text-amber-500" /> {fmtNumber(r.stars)}
                      </span>
                      <span className="tnum flex items-center gap-0.5 text-[11px]">
                        <GitFork className="h-3 w-3" /> {fmtNumber(r.forks)}
                      </span>
                    </div>
                  </div>
                  {r.description && (
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                      {r.description}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

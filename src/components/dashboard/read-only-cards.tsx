import { GithubCard } from "@/components/dashboard/github-card";
import { LeetcodeCard } from "@/components/dashboard/leetcode-card";
import { Card, CardContent } from "@/components/ui";
import { fmtNumber } from "@/lib/utils";
import type {
  GithubScrapedData,
  LeetcodeScrapedData,
  ScrapeJob,
  StudentDto,
} from "@/lib/types";

export function ScrapeCards({ s, scrapes }: { s?: StudentDto; scrapes?: ScrapeJob[] }) {
  const scrapeList = s?.scrapes ?? scrapes ?? [];
  const gh = scrapeList.find((x) => x.platform === "GITHUB");
  const lc = scrapeList.find((x) => x.platform === "LEETCODE");
  const ghData = gh?.data && "publicRepos" in gh.data ? (gh.data as GithubScrapedData) : null;
  const lcData = lc?.data && "solvedTotal" in lc.data ? (lc.data as LeetcodeScrapedData) : null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {ghData ? (
        <GithubCard data={ghData} />
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-6 text-center text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">GitHub Profile</p>
            <p className="mt-1">
              {gh?.status === "RUNNING" || gh?.status === "PENDING"
                ? "Fetching GitHub activity…"
                : s?.githubUrl
                ? `Status: ${gh?.error ?? "pending"}`
                : "No GitHub profile URL submitted."}
            </p>
          </CardContent>
        </Card>
      )}
      {lcData ? (
        <LeetcodeCard data={lcData} />
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-6 text-center text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">LeetCode Profile</p>
            <p className="mt-1">
              {lc?.status === "RUNNING" || lc?.status === "PENDING"
                ? "Fetching LeetCode statistics…"
                : s?.leetcodeUrl
                ? `Status: ${lc?.error ?? "pending"}`
                : "No LeetCode profile URL submitted."}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export { fmtNumber };

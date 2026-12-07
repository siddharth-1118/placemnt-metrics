import { ExternalLink, Linkedin, Users } from "lucide-react";
import { Badge, Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";

export interface Contributor {
  name: string;
  role: string;
  photoUrl: string;
  linkedinUrl: string;
  objectPosition?: string;
  bio: string;
}

export const CONTRIBUTORS: Contributor[] = [
  {
    name: "Krish Sharma",
    role: "Frontend Developer",
    photoUrl: "/contributors/krish-sharma.jpg",
    linkedinUrl: "https://www.linkedin.com/in/krishsharma2007/",
    objectPosition: "object-center",
    bio: "Designed and implemented responsive student and coordinator portals, layouts, and UI components.",
  },
  {
    name: "Sai Siddharth",
    role: "Full Stack Developer",
    photoUrl: "/contributors/sai-siddharth.jpg",
    linkedinUrl: "https://www.linkedin.com/in/sai-siddharth-ba0a92369",
    objectPosition: "object-top",
    bio: "Architected the portal backend, scraper pipelines, database schema, scoring logic, and security workflows.",
  },
];

export function ContributorsSection() {
  return (
    <Card>
      <CardHeader className="text-center">
        <div className="mx-auto mb-1">
          <Badge variant="outline" className="gap-1.5">
            <Users className="h-3 w-3 text-emerald-700 dark:text-emerald-400" />
            <span>Engineering Team</span>
          </Badge>
        </div>
        <CardTitle className="text-lg">Project Contributors</CardTitle>
        <CardDescription className="mx-auto max-w-lg">
          Students and engineers behind the SRM Placement Metrics Portal.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="mx-auto mt-2 grid max-w-2xl gap-4 sm:grid-cols-2">
          {CONTRIBUTORS.map((c) => (
            <div
              key={c.name}
              className="flex flex-col justify-between rounded-lg border border-border bg-muted/30 p-5 text-center"
            >
              <div className="flex flex-col items-center">
                <div className="h-20 w-20 overflow-hidden rounded-full border border-border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={c.photoUrl}
                    alt={c.name}
                    className={`h-full w-full object-cover ${c.objectPosition ?? "object-center"}`}
                  />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-foreground">{c.name}</h3>
                <Badge variant="success" className="mt-1 text-[10px]">
                  {c.role}
                </Badge>
                <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">{c.bio}</p>
              </div>

              <div className="mt-4 border-t border-border pt-3">
                <a
                  href={c.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                >
                  <Linkedin className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>LinkedIn Profile</span>
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

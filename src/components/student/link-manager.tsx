"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Plus,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Label,
  Select,
} from "@/components/ui";
import { LINK_CATEGORIES, linkCategoryLabel } from "@/lib/categories";
import type { ProjectLinkDto } from "@/lib/types";

function statusBadge(status: ProjectLinkDto["status"]) {
  if (status === "VERIFIED")
    return (
      <Badge variant="success">
        <CheckCircle2 className="h-3 w-3" />
        <span>Verified</span>
      </Badge>
    );
  if (status === "REJECTED")
    return (
      <Badge variant="destructive">
        <XCircle className="h-3 w-3" />
        <span>Rejected</span>
      </Badge>
    );
  return (
    <Badge variant="warning">
      <Clock className="h-3 w-3" />
      <span>Pending</span>
    </Badge>
  );
}

export function LinkManager({
  initialLinks,
  onChanged,
}: {
  studentId?: string;
  initialLinks?: ProjectLinkDto[];
  onChanged?: () => void;
}) {
  const [links, setLinks] = useState<ProjectLinkDto[]>(initialLinks ?? []);
  const [category, setCategory] = useState(LINK_CATEGORIES[0].key);
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const res = await fetch("/api/documents/list", { cache: "no-store" });
      if (res.ok) {
        const b = await res.json();
        setLinks(b.projectLinks ?? []);
      }
    } catch {
      /* transient */
    }
  }

  async function add() {
    setError(null);
    if (!label.trim()) return setError("Please enter a title or label for the project.");
    try {
      new URL(url.trim());
    } catch {
      return setError("Please enter a valid URL starting with https:// or http://");
    }
    setBusy(true);
    try {
      const res = await fetch("/api/project-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, label: label.trim(), url: url.trim() }),
      });
      const body = await res.json();
      if (!res.ok)
        throw new Error(body?.error ?? body?.fieldErrors?.url ?? "Could not add project link");
      setLabel("");
      setUrl("");
      await load();
      onChanged?.();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/project-links?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Delete failed");
      setLinks((l) => l.filter((x) => x.id !== id));
      onChanged?.();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Card>
      <CardHeader className="border-b border-border">
        <CardTitle>Project, Full-Stack &amp; In-House Links</CardTitle>
        <CardDescription>
          Add deployed web apps, GitHub repositories, Full-Stack (FSD) apps, and UROP/SERI project links for evaluation.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        {error && (
          <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Input Form */}
        <div className="grid gap-3 rounded-lg border border-border bg-muted/25 p-3.5 sm:grid-cols-12">
          <div className="space-y-1 sm:col-span-3">
            <Label className="text-[11px]">Category *</Label>
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full"
            >
              {LINK_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1 sm:col-span-3">
            <Label className="text-[11px]">Project Title *</Label>
            <Input
              placeholder="e.g. E-Commerce FSD App"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>
          <div className="space-y-1 sm:col-span-4">
            <Label className="text-[11px]">Repository or Live URL *</Label>
            <Input
              placeholder="https://github.com/..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="font-mono"
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <Button
              type="button"
              disabled={busy}
              onClick={add}
              className="w-full"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              <span>Add Link</span>
            </Button>
          </div>
        </div>

        {/* Links List */}
        {links.length === 0 ? (
          <EmptyState icon={ExternalLink} title="No project links submitted yet">
            Add your deployed applications, GitHub repositories, or in-house project links above.
          </EmptyState>
        ) : (
          <ul className="space-y-2">
            {links.map((l) => (
              <li
                key={l.id}
                className="flex flex-wrap items-center gap-2.5 rounded-md border border-border bg-card px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-foreground">{l.label}</span>
                    <Badge variant="secondary" className="text-[10px]">
                      {linkCategoryLabel(l.category)}
                    </Badge>
                  </div>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="mt-0.5 inline-flex max-w-full items-center gap-1 font-mono text-[11px] text-emerald-700 hover:underline dark:text-emerald-400"
                  >
                    <span className="truncate">{l.url}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                </div>
                {statusBadge(l.status)}
                {l.status !== "VERIFIED" && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-red-600"
                    aria-label="Remove link"
                    onClick={() => remove(l.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

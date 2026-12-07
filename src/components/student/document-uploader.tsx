"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label } from "@/components/ui";
import { DOC_CATEGORIES, UPLOAD_MAX_BYTES, type CategoryDef } from "@/lib/categories";
import type { DocumentDto } from "@/lib/types";

function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function statusBadge(status: DocumentDto["status"]) {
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

export function DocumentUploader({
  initialDocs,
  onChanged,
}: {
  studentId?: string;
  uploadToken?: string;
  initialDocs?: DocumentDto[];
  onChanged?: () => void;
}) {
  const [docs, setDocs] = useState<DocumentDto[]>(initialDocs ?? []);
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<Record<string, string>>({});
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  async function load() {
    try {
      const res = await fetch("/api/documents/list", { cache: "no-store" });
      if (res.ok) {
        const b = await res.json();
        setDocs(b.documents ?? []);
      }
    } catch {
      /* transient */
    }
  }

  async function upload(category: string) {
    const input = inputRefs.current[category];
    const file = input?.files?.[0];
    if (!file) {
      setError("Please select a file before clicking Upload.");
      return;
    }
    if (file.size > UPLOAD_MAX_BYTES) {
      setError(`"${file.name}" exceeds the 10 MB maximum file size.`);
      return;
    }
    setError(null);
    setUploading(category);
    try {
      const fd = new FormData();
      fd.set("file", file);
      fd.set("category", category);
      if (note[category]?.trim()) fd.set("note", note[category].trim());
      const res = await fetch("/api/documents", { method: "POST", body: fd });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Upload failed");
      input.value = "";
      setNote((n) => ({ ...n, [category]: "" }));
      await load();
      onChanged?.();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(null);
    }
  }

  async function remove(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/documents?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error ?? "Delete failed");
      setDocs((d) => d.filter((x) => x.id !== id));
      onChanged?.();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const byCategory = new Map<string, DocumentDto[]>();
  for (const d of docs) {
    const list = byCategory.get(d.category) ?? [];
    list.push(d);
    byCategory.set(d.category, list);
  }

  const requiredCats = DOC_CATEGORIES.filter((c) => c.required);
  const optionalCats = DOC_CATEGORIES.filter((c) => !c.required);

  function renderCategoryCard(cat: CategoryDef) {
    const mine = byCategory.get(cat.key) ?? [];
    return (
      <Card key={cat.key}>
        <CardContent className="space-y-3 pt-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Label className="text-xs font-semibold text-foreground">{cat.label}</Label>
                {cat.required && (
                  <Badge variant="outline" className="text-[10px]">
                    Required
                  </Badge>
                )}
              </div>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{cat.hint}</p>
            </div>
            <span className="tnum rounded-md border border-border bg-muted/40 px-2 py-0.5 text-[11px] text-muted-foreground">
              {mine.length} uploaded
            </span>
          </div>

          {mine.length > 0 && (
            <ul className="space-y-1.5">
              {mine.map((d) => (
                <li
                  key={d.id}
                  className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/25 px-3 py-2 text-xs"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  <a
                    href={d.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="min-w-0 flex-1 truncate font-medium text-foreground hover:underline"
                    title={d.fileName}
                  >
                    {d.note || d.fileName}
                  </a>
                  <span className="tnum shrink-0 text-[11px] text-muted-foreground">
                    {fmtSize(d.sizeBytes)}
                  </span>
                  {statusBadge(d.status)}
                  {d.status !== "VERIFIED" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-muted-foreground hover:text-red-600"
                      aria-label="Remove"
                      onClick={() => remove(d.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center">
            <Input
              ref={(el) => {
                inputRefs.current[cat.key] = el;
              }}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
              className="h-9 cursor-pointer text-xs file:mr-2.5 file:rounded file:border-0 file:bg-muted file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-foreground sm:max-w-[240px]"
            />
            <Input
              placeholder="Caption (e.g. Sem 6 Consolidated)"
              className="h-9 flex-1 text-xs"
              value={note[cat.key] ?? ""}
              onChange={(e) => setNote((n) => ({ ...n, [cat.key]: e.target.value }))}
            />
            <Button
              type="button"
              size="sm"
              disabled={uploading === cat.key}
              onClick={() => upload(cat.key)}
              className="h-9 shrink-0"
            >
              {uploading === cat.key ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>Upload</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Mandatory Documents Section */}
      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Mandatory Academic Marksheets
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Required for placement verification. Accepted formats: PDF, JPG, PNG, WEBP (max 10 MB).
          </p>
        </div>
        <div className="space-y-3">{requiredCats.map(renderCategoryCard)}</div>
      </div>

      {/* Certifications & Achievements Section */}
      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Certifications, Internships &amp; Achievements
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Upload supporting proofs to earn marks across internships, certifications, hackathons, and SHL.
          </p>
        </div>
        <div className="space-y-3">{optionalCats.map(renderCategoryCard)}</div>
      </div>
    </div>
  );
}

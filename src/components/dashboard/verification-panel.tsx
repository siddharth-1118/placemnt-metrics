"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCheck,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { docCategoryLabel, linkCategoryLabel, auditStudentDocuments } from "@/lib/categories";
import type { DocumentDto, ProjectLinkDto } from "@/lib/types";

function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function StatusBadge({ status }: { status: string }) {
  if (status === "VERIFIED") return <Badge variant="success">Verified</Badge>;
  if (status === "REJECTED") return <Badge variant="destructive">Rejected</Badge>;
  return <Badge variant="warning">Pending</Badge>;
}

async function reviewApi(
  kind: "document" | "link",
  id: string,
  status: "VERIFIED" | "REJECTED",
  note?: string
) {
  const res = await fetch("/api/documents/verify", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, id, status, reviewNote: note }),
  });
  if (!res.ok) {
    const b = await res.json().catch(() => ({}));
    throw new Error(b?.error ?? "Review failed");
  }
}

async function deleteApi(kind: "document" | "link", id: string) {
  const url =
    kind === "document"
      ? `/api/documents?id=${encodeURIComponent(id)}`
      : `/api/project-links?id=${encodeURIComponent(id)}`;
  const res = await fetch(url, { method: "DELETE" });
  if (!res.ok) {
    const b = await res.json().catch(() => ({}));
    throw new Error(b?.error ?? "Delete failed");
  }
}

export function VerificationPanel({
  documents,
  links,
  onChanged,
}: {
  documents: DocumentDto[];
  links: ProjectLinkDto[];
  onChanged?: () => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openDocId, setOpenDocId] = useState<string | null>(null);

  async function act(
    kind: "document" | "link",
    id: string,
    status: "VERIFIED" | "REJECTED",
    note?: string
  ) {
    setError(null);
    setBusyId(id);
    try {
      await reviewApi(kind, id, status, note);
      onChanged?.();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function verifyAllPending() {
    const pendingDocs = documents.filter((d) => d.status === "PENDING");
    const pendingLinks = links.filter((l) => l.status === "PENDING");
    if (pendingDocs.length === 0 && pendingLinks.length === 0) return;

    setError(null);
    setBatchBusy(true);
    try {
      await Promise.all([
        ...pendingDocs.map((d) => reviewApi("document", d.id, "VERIFIED")),
        ...pendingLinks.map((l) => reviewApi("link", l.id, "VERIFIED")),
      ]);
      onChanged?.();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBatchBusy(false);
    }
  }

  async function remove(kind: "document" | "link", id: string, name: string) {
    if (!window.confirm(`Delete “${name}”? The student will be notified to re-upload it.`)) return;
    setError(null);
    setBusyId(id);
    try {
      await deleteApi(kind, id);
      onChanged?.();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  const pendingDocsCount = documents.filter((d) => d.status === "PENDING").length;
  const pendingLinksCount = links.filter((l) => l.status === "PENDING").length;
  const totalPending = pendingDocsCount + pendingLinksCount;
  const audit = auditStudentDocuments(documents);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">
            Documents &amp; Proof Links
          </h3>
          {totalPending > 0 && (
            <Badge variant="warning">{totalPending} awaiting review</Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          {audit.isComplete ? (
            <Badge variant="success">
              <CheckCircle2 className="h-3 w-3" />
              <span>Mandatory Docs Complete</span>
            </Badge>
          ) : (
            <Badge variant="warning">
              <AlertTriangle className="h-3 w-3" />
              <span>{audit.summaryText}</span>
            </Badge>
          )}

          {totalPending > 0 && (
            <Button
              size="sm"
              onClick={verifyAllPending}
              disabled={batchBusy}
              className="h-7 gap-1 px-2.5 text-xs"
            >
              {batchBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCheck className="h-3.5 w-3.5" />
              )}
              <span>Verify All Pending ({totalPending})</span>
            </Button>
          )}
        </div>
      </div>

      {/* Mandatory Marksheets Checklist */}
      <div className="rounded-lg border border-border bg-muted/30 p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-foreground">
            Required Academic Marksheets ({audit.uploadedCount}/{audit.requiredTotal})
          </span>
          {audit.missingCount > 0 && (
            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
              Missing: {audit.missingDocLabels.join(", ")}
            </span>
          )}
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          {audit.checklist.map((item) => (
            <div
              key={item.category}
              className="flex flex-col justify-between rounded-md border border-border bg-card p-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-foreground">{item.label}</span>
                {item.uploaded ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-500" />
                )}
              </div>
              <p className="mt-1 truncate text-[11px] text-muted-foreground">
                {item.fileName || (item.uploaded ? "Uploaded" : "Not uploaded")}
              </p>
              <div className="mt-2">
                {item.uploaded ? (
                  item.status === "VERIFIED" ? (
                    <Badge variant="success" className="text-[10px]">Verified</Badge>
                  ) : (
                    <Badge variant="warning" className="text-[10px]">Pending Review</Badge>
                  )
                ) : (
                  <Badge variant="destructive" className="text-[10px]">Missing</Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          {error}
        </div>
      )}

      {documents.length === 0 && links.length === 0 ? (
        <p className="py-4 text-center text-xs text-muted-foreground">
          No files or project links have been submitted by this student yet.
        </p>
      ) : (
        <div className="space-y-4">
          {documents.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">
                Uploaded Documents ({documents.length})
              </p>
              {documents.map((d) => (
                <div key={d.id} className="rounded-md border border-border bg-card">
                  <div className="flex flex-wrap items-center gap-2 px-3 py-2.5 text-xs">
                    <FileText className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    <button
                      type="button"
                      className="min-w-0 flex-1 truncate text-left font-medium text-foreground hover:underline"
                      onClick={() => setOpenDocId(openDocId === d.id ? null : d.id)}
                      title="Toggle inline preview"
                    >
                      {d.note || d.fileName}
                    </button>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {docCategoryLabel(d.category)}
                    </span>
                    <span className="tnum shrink-0 text-[11px] text-muted-foreground">
                      {fmtSize(d.sizeBytes)}
                    </span>
                    <StatusBadge status={d.status} />
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-[11px]"
                        onClick={() => setOpenDocId(openDocId === d.id ? null : d.id)}
                      >
                        {openDocId === d.id ? "Hide" : "Preview"}
                      </Button>
                      <a
                        href={d.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-card px-2 text-[11px] font-medium text-foreground hover:bg-muted"
                      >
                        <span>Open</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <Button
                        size="icon"
                        className="h-7 w-7"
                        title="Verify document"
                        disabled={busyId === d.id || d.status === "VERIFIED"}
                        onClick={() => act("document", d.id, "VERIFIED")}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="destructive"
                        className="h-7 w-7"
                        title="Reject document"
                        disabled={busyId === d.id || d.status === "REJECTED"}
                        onClick={() => act("document", d.id, "REJECTED", "Proof not acceptable")}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="outline"
                        className="h-7 w-7 text-muted-foreground hover:text-red-600"
                        title="Delete document"
                        disabled={busyId === d.id}
                        onClick={() => remove("document", d.id, d.note || d.fileName)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  {openDocId === d.id && (
                    <div className="border-t border-border bg-muted/20 p-3">
                      {d.mimeType === "application/pdf" ? (
                        <iframe
                          src={d.fileUrl}
                          title={d.fileName}
                          className="h-96 w-full rounded-md border border-border bg-white"
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={d.fileUrl}
                          alt={d.fileName}
                          className="mx-auto max-h-96 rounded-md border border-border"
                        />
                      )}
                    </div>
                  )}
                  {d.reviewNote && (
                    <p className="border-t border-border px-3 py-1.5 text-[11px] text-muted-foreground">
                      Review note: {d.reviewNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {links.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">
                Project &amp; Deployment Links ({links.length})
              </p>
              {links.map((l) => (
                <div
                  key={l.id}
                  className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-card px-3 py-2.5 text-xs"
                >
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  <span className="font-medium text-foreground">{l.label}</span>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noreferrer"
                    className="min-w-0 flex-1 truncate font-mono text-[11px] text-emerald-700 hover:underline dark:text-emerald-400"
                  >
                    {l.url}
                  </a>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {linkCategoryLabel(l.category)}
                  </span>
                  <StatusBadge status={l.status} />
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      size="icon"
                      className="h-7 w-7"
                      title="Verify link"
                      disabled={busyId === l.id || l.status === "VERIFIED"}
                      onClick={() => act("link", l.id, "VERIFIED")}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="destructive"
                      className="h-7 w-7"
                      title="Reject link"
                      disabled={busyId === l.id || l.status === "REJECTED"}
                      onClick={() => act("link", l.id, "REJECTED")}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-7 w-7 text-muted-foreground hover:text-red-600"
                      title="Delete link"
                      disabled={busyId === l.id}
                      onClick={() => remove("link", l.id, l.label)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

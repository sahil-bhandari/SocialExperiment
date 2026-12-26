import { useMemo, useState } from "react";
import { countUniqueHashtags } from "../lib/buffer";
import { hasBlockingErrors } from "../lib/compliance";
import { runRepoAudit, type RepoAuditResult } from "../lib/repoSync";
import type { ContentDraft, ContentKind, DraftStatus, Platform } from "../types";

interface PipelineViewProps {
  drafts: ContentDraft[];
  bridgeAvailable: boolean;
  onOpenDraft: (id: string) => void;
  onUpdateStatus: (id: string, next: DraftStatus) => void;
  onNewDraft: (kind: ContentKind) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

const STAGE_ORDER: { value: DraftStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "audit_passed", label: "Audit Passed" },
  { value: "awaiting_approval", label: "In Review" },
  { value: "approved", label: "Approved" },
  { value: "scheduled", label: "Scheduled" },
  { value: "published", label: "Published" }
];

export function PipelineView({
  drafts,
  bridgeAvailable,
  onOpenDraft,
  onUpdateStatus,
  onNewDraft,
  onDuplicate,
  onDelete
}: PipelineViewProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | DraftStatus>("all");
  const [kindFilter, setKindFilter] = useState<"all" | ContentKind>("all");
  const [platformFilter, setPlatformFilter] = useState<"all" | Platform>("all");
  const [gateNotice, setGateNotice] = useState<string | null>(null);
  const [auditing, setAuditing] = useState(false);
  const [auditResult, setAuditResult] = useState<RepoAuditResult | null>(null);

  async function handleRunAudit() {
    setAuditing(true);
    const res = await runRepoAudit();
    setAuditing(false);
    setAuditResult(res);
  }

  const stageCounts = useMemo(() => {
    const map: Record<DraftStatus, number> = {
      draft: 0,
      audit_passed: 0,
      awaiting_approval: 0,
      approved: 0,
      scheduled: 0,
      published: 0
    };
    for (const d of drafts) map[d.status] += 1;
    return map;
  }, [drafts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return drafts.filter((d) => {
      if (statusFilter !== "all" && d.status !== statusFilter) return false;
      if (kindFilter !== "all" && d.kind !== kindFilter) return false;
      if (platformFilter !== "all" && !d.platforms.includes(platformFilter)) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.topic.toLowerCase().includes(q) ||
        d.caption.toLowerCase().includes(q) ||
        d.hashtags.toLowerCase().includes(q)
      );
    });
  }, [drafts, query, statusFilter, kindFilter, platformFilter]);

  function handleStatusChange(draft: ContentDraft, next: DraftStatus) {
    setGateNotice(null);
    const requiresClean = next === "approved" || next === "scheduled" || next === "published";
    if (requiresClean && hasBlockingErrors({ ...draft, status: next })) {
      setGateNotice(
        `"${draft.title}" has blocking compliance or approval errors. Open it in the Editor under Compliance to resolve them first.`
      );
      return;
    }
    onUpdateStatus(draft.id, next);
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <p className="brand-eyebrow" style={{ marginBottom: 4 }}>CONTENT PIPELINE</p>
          <h1 className="page-title">Manage Posts &amp; Reels</h1>
        </div>
        <div className="header-actions">
          {bridgeAvailable && (
            <button
              type="button"
              className="btn btn-nowrap"
              disabled={auditing}
              onClick={() => void handleRunAudit()}
            >
              {auditing ? "Auditing…" : "Run Repo Audit"}
            </button>
          )}
          <button type="button" className="btn btn-nowrap" onClick={() => onNewDraft("picture")}>
            + New Picture
          </button>
          <button type="button" className="btn btn-primary btn-nowrap" onClick={() => onNewDraft("reel")}>
            + New Reel
          </button>
        </div>
      </div>

      {auditResult && (
        <div className={`toast ${auditResult.errors > 0 ? "error" : ""}`} role="status" style={{ marginBottom: 14 }}>
          <strong>Python Editorial &amp; Copyright Audit:</strong> {auditResult.filesChecked} files checked,{" "}
          {auditResult.errors} errors, {auditResult.notes} notes.
        </div>
      )}

      <div className="stage-strip">
        {STAGE_ORDER.map((s) => (
          <button
            key={s.value}
            type="button"
            className={`stage-card ${statusFilter === s.value ? "active" : ""}`}
            onClick={() => setStatusFilter(statusFilter === s.value ? "all" : s.value)}
          >
            <span className="stage-label">{s.label}</span>
            <strong className="stage-count">{stageCounts[s.value]}</strong>
          </button>
        ))}
      </div>

      {gateNotice && (
        <div className="toast error" role="alert">
          {gateNotice}
        </div>
      )}

      <div className="toolbar">
        <input
          type="search"
          className="search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search titles, topics, captions, or hashtags..."
        />
        <select
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as "all" | ContentKind)}
          aria-label="Filter by format"
        >
          <option value="all">All formats</option>
          <option value="post">Post</option>
          <option value="picture">Picture (4:5)</option>
          <option value="reel">Reel (9:16)</option>
          <option value="short">Short (9:16)</option>
          <option value="video">Video (16:9)</option>
        </select>
        <select
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value as "all" | Platform)}
          aria-label="Filter by channel"
        >
          <option value="all">All channels</option>
          <option value="instagram">Instagram</option>
          <option value="youtube">YouTube</option>
        </select>
        {statusFilter !== "all" && (
          <button type="button" className="chip" onClick={() => setStatusFilter("all")}>
            Clear status
          </button>
        )}
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Title &amp; Topic</th>
              <th>Format</th>
              <th>Channels</th>
              <th>Tags</th>
              <th>Compliance</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="empty-cell">
                  No posts match the current filters.
                </td>
              </tr>
            ) : (
              filtered.map((d) => {
                const blocked = hasBlockingErrors(d);
                const tags = countUniqueHashtags(d);
                return (
                  <tr key={d.id}>
                    <td>
                      <button
                        type="button"
                        className="row-link"
                        onClick={() => onOpenDraft(d.id)}
                      >
                        {d.title || "Untitled"}
                      </button>
                      <div className="row-sub">
                        {d.topic || "No topic"}
                        {d.locationLabel ? ` · ${d.locationLabel}` : ""}
                      </div>
                    </td>
                    <td>
                      <span className="kind-badge">{d.kind.toUpperCase()}</span>
                      {(d.kind === "reel" || d.kind === "short") && (
                        <div className="row-sub">{d.durationSeconds}s</div>
                      )}
                    </td>
                    <td>{d.platforms.join(", ")}</td>
                    <td className={tags > 5 ? "meta-warn" : ""}>{tags}/5</td>
                    <td>
                      <span className={`pill-mini ${blocked ? "err" : "ok"}`}>
                        {blocked ? "Action needed" : "Ready"}
                      </span>
                    </td>
                    <td className="actions-cell">
                      <select
                        className={`status-select ${d.status}`}
                        value={d.status}
                        aria-label={`Status for ${d.title}`}
                        onChange={(e) => handleStatusChange(d, e.target.value as DraftStatus)}
                      >
                        {STAGE_ORDER.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="actions-cell">
                      <div className="row-actions">
                        <button type="button" className="chip" onClick={() => onOpenDraft(d.id)}>
                          Edit
                        </button>
                        <button type="button" className="chip" onClick={() => onDuplicate(d.id)}>
                          Copy
                        </button>
                        <button type="button" className="chip chip-danger" onClick={() => onDelete(d.id)}>
                          Del
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

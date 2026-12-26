import { useEffect, useMemo, useState } from "react";
import { fetchBufferLedger, type BufferLedgerEntry } from "../lib/repoSync";
import type { ContentDraft } from "../types";

interface ScheduleViewProps {
  drafts: ContentDraft[];
  bridgeAvailable: boolean;
  onOpenDraft: (id: string) => void;
}

export function ScheduleView({ drafts, bridgeAvailable, onOpenDraft }: ScheduleViewProps) {
  const [ledger, setLedger] = useState<BufferLedgerEntry[]>([]);

  useEffect(() => {
    if (!bridgeAvailable) return;
    void fetchBufferLedger().then(setLedger);
  }, [bridgeAvailable]);
  const scheduled = useMemo(
    () =>
      drafts
        .filter((d) => d.status === "scheduled")
        .sort((a, b) => (a.scheduledFor || "9999").localeCompare(b.scheduledFor || "9999")),
    [drafts]
  );

  const readyQueue = useMemo(
    () => drafts.filter((d) => d.status === "approved"),
    [drafts]
  );

  const published = useMemo(
    () =>
      drafts
        .filter((d) => d.status === "published")
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [drafts]
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <p className="brand-eyebrow" style={{ marginBottom: 4 }}>QUEUE &amp; CALENDAR</p>
          <h1 className="page-title">Schedule Overview</h1>
        </div>
        <a
          href="https://publish.buffer.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary"
          style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}
        >
          Open Buffer Calendar
        </a>
      </div>

      <div className="schedule-grid">
        <section className="panel-card">
          <div className="meta-line">
            <h2>Scheduled ({scheduled.length})</h2>
          </div>
          {scheduled.length === 0 ? (
            <p className="helper-text">No posts currently scheduled. Move approved posts to Scheduled after queuing in Buffer.</p>
          ) : (
            <div className="schedule-list">
              {scheduled.map((d) => (
                <article key={d.id} className="schedule-item">
                  <div>
                    <div className="schedule-date">
                      {d.scheduledFor ? d.scheduledFor.replace("T", " · ") : "Buffer queue slot"}
                    </div>
                    <strong>{d.title}</strong>
                    <div className="row-sub">
                      {d.kind.toUpperCase()} · {d.platforms.join(", ")}
                      {d.durationSeconds > 0 ? ` · ${d.durationSeconds}s` : ""}
                    </div>
                  </div>
                  <button type="button" className="btn" onClick={() => onOpenDraft(d.id)}>
                    Open
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="panel-card">
          <div className="meta-line">
            <h2>Approved, Ready to Queue ({readyQueue.length})</h2>
          </div>
          {readyQueue.length === 0 ? (
            <p className="helper-text">No approved drafts waiting for scheduling.</p>
          ) : (
            <div className="schedule-list">
              {readyQueue.map((d) => (
                <article key={d.id} className="schedule-item">
                  <div>
                    <span className="pill-mini ok">Approved</span>
                    <div style={{ marginTop: 4 }}>
                      <strong>{d.title}</strong>
                    </div>
                    <div className="row-sub">
                      {d.kind.toUpperCase()} · {d.platforms.join(", ")}
                    </div>
                  </div>
                  <button type="button" className="btn" onClick={() => onOpenDraft(d.id)}>
                    Review
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="panel-card" style={{ marginTop: 18 }}>
        <div className="meta-line">
          <h2>Recently Published ({published.length})</h2>
        </div>
        {published.length === 0 ? (
          <p className="helper-text">No published entries logged yet.</p>
        ) : (
          <div className="schedule-list">
            {published.map((d) => (
              <article key={d.id} className="schedule-item">
                <div>
                  <span className="kind-badge">{d.kind.toUpperCase()}</span>{" "}
                  <strong>{d.title}</strong>
                  <div className="row-sub">
                    {d.platforms.join(", ")} {d.notes ? `· ${d.notes}` : ""}
                  </div>
                </div>
                <button type="button" className="chip" onClick={() => onOpenDraft(d.id)}>
                  View
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {bridgeAvailable && ledger.length > 0 && (
        <section className="panel-card" style={{ marginTop: 18 }}>
          <div className="meta-line">
            <h2>Live Buffer Ledger ({ledger.length})</h2>
            <span className="helper-text">Synced from data/buffer-scheduled.jsonl</span>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Slug</th>
                  <th>Channel</th>
                  <th>Buffer Post ID</th>
                  <th>Due At (UTC)</th>
                  <th>Mode</th>
                </tr>
              </thead>
              <tbody>
                {ledger.slice().reverse().map((row, i) => (
                  <tr key={`${row.slug}-${i}`}>
                    <td><strong>{row.slug}</strong></td>
                    <td><span className="kind-badge">{(row.service || "instagram").toUpperCase()}</span></td>
                    <td><code>{row.buffer_post_id || row.post_id || "—"}</code></td>
                    <td>{row.due_at || "—"}</td>
                    <td>{row.mode || row.instagram_type || "queue"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

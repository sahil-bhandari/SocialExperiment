import { useMemo, useState } from "react";
import { exportMetricsCsv, parseMetricsCsv, summarizeMetrics } from "../lib/analytics";
import type { AccountSnapshot, Platform, PostMetricRow } from "../types";

interface AnalyticsViewProps {
  metrics: PostMetricRow[];
  accounts: AccountSnapshot[];
  onChangeMetrics: (next: PostMetricRow[]) => void;
  onChangeAccounts: (next: AccountSnapshot[]) => void;
}

function fmtNum(val: number | null | undefined): string {
  if (val === null || val === undefined || Number.isNaN(val)) return "—";
  return val.toLocaleString();
}

export function AnalyticsView({
  metrics,
  accounts,
  onChangeMetrics,
  onChangeAccounts
}: AnalyticsViewProps) {
  const [platformFilter, setPlatformFilter] = useState<"all" | Platform>("all");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [newRow, setNewRow] = useState({
    post_id: "",
    publication_date: new Date().toISOString().slice(0, 10),
    platform: "instagram" as Platform,
    format: "reel",
    topic: "",
    reach: "",
    non_follower_reach: "",
    views: "",
    avg_watch_seconds: "",
    likes: "",
    comments: "",
    saves: "",
    shares: "",
    profile_visits: "",
    follower_conversions: "",
    website_clicks: "",
    hashtags: "",
    caption_variant: "editorial_hook",
    notes: ""
  });

  const filtered = useMemo(
    () => (platformFilter === "all" ? metrics : metrics.filter((m) => m.platform === platformFilter)),
    [metrics, platformFilter]
  );

  const summary = useMemo(() => summarizeMetrics(filtered), [filtered]);
  const maxDateValue = useMemo(
    () => Math.max(1, ...summary.byDate.map((d) => Math.max(d.reach, d.views))),
    [summary.byDate]
  );
  const maxFormatViews = useMemo(
    () => Math.max(1, ...summary.byFormat.map((f) => f.views || f.reach)),
    [summary.byFormat]
  );
  const maxTopicEng = useMemo(
    () => Math.max(1, ...summary.byTopic.map((t) => t.engagement || t.views)),
    [summary.byTopic]
  );

  async function handleCsvImport(file: File | null) {
    if (!file) return;
    const text = await file.text();
    const { rows, error } = parseMetricsCsv(text);
    if (error) {
      setNotice({ ok: false, text: error });
      return;
    }
    if (rows.length === 0) {
      setNotice({ ok: false, text: "No data rows found in that CSV (only header row)." });
      return;
    }
    onChangeMetrics([...rows, ...metrics]);
    setNotice({ ok: true, text: `Imported ${rows.length} row(s) from ${file.name}.` });
  }

  function handleExportCsv() {
    const csv = exportMetricsCsv(metrics);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "post-performance.csv";
    a.click();
    URL.revokeObjectURL(url);
    setNotice({ ok: true, text: "Exported post-performance.csv matching repo schema." });
  }

  function parseOpt(v: string): number | null {
    const t = v.trim();
    if (!t) return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  }

  function submitNewRow(e: React.FormEvent) {
    e.preventDefault();
    if (!newRow.post_id.trim()) {
      setNotice({ ok: false, text: "Enter a post identifier (post_id)." });
      return;
    }
    const row: PostMetricRow = {
      post_id: newRow.post_id.trim(),
      publication_date: newRow.publication_date,
      platform: newRow.platform,
      format: newRow.format,
      topic: newRow.topic.trim() || "Unspecified",
      reach: parseOpt(newRow.reach),
      non_follower_reach: parseOpt(newRow.non_follower_reach),
      views: parseOpt(newRow.views),
      avg_watch_seconds: parseOpt(newRow.avg_watch_seconds),
      likes: parseOpt(newRow.likes),
      comments: parseOpt(newRow.comments),
      saves: parseOpt(newRow.saves),
      shares: parseOpt(newRow.shares),
      profile_visits: parseOpt(newRow.profile_visits),
      follower_conversions: parseOpt(newRow.follower_conversions),
      website_clicks: parseOpt(newRow.website_clicks),
      hashtags: newRow.hashtags.trim(),
      caption_variant: newRow.caption_variant,
      notes: newRow.notes.trim()
    };
    onChangeMetrics([row, ...metrics]);
    setShowAddForm(false);
    setNewRow((prev) => ({
      ...prev,
      post_id: "",
      topic: "",
      reach: "",
      non_follower_reach: "",
      views: "",
      avg_watch_seconds: "",
      likes: "",
      comments: "",
      saves: "",
      shares: "",
      profile_visits: "",
      follower_conversions: "",
      website_clicks: "",
      hashtags: "",
      notes: ""
    }));
    setNotice({ ok: true, text: `Logged insights for "${row.post_id}".` });
  }

  function deleteRow(index: number) {
    const target = filtered[index];
    if (!target) return;
    const globalIdx = metrics.indexOf(target);
    if (globalIdx >= 0) {
      onChangeMetrics(metrics.filter((_, i) => i !== globalIdx));
    }
  }

  function updateAccount(platform: Platform, partial: Partial<AccountSnapshot>) {
    onChangeAccounts(
      accounts.map((a) =>
        a.platform === platform ? { ...a, ...partial, updatedAt: new Date().toISOString() } : a
      )
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <p className="brand-eyebrow" style={{ marginBottom: 4 }}>ACCOUNTS &amp; INSIGHTS</p>
          <h1 className="page-title">Account Analytics</h1>
        </div>
        <div className="header-actions">
          <select
            className="header-select"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as "all" | Platform)}
            aria-label="Filter analytics by platform"
          >
            <option value="all">All Accounts</option>
            <option value="instagram">Instagram</option>
            <option value="youtube">YouTube</option>
          </select>
          <label className="btn btn-nowrap" style={{ display: "inline-flex", alignItems: "center" }}>
            Import CSV
            <input
              type="file"
              accept=".csv,text/csv"
              hidden
              onChange={(e) => {
                void handleCsvImport(e.target.files?.[0] ?? null);
                e.currentTarget.value = "";
              }}
            />
          </label>
          <button
            type="button"
            className="btn btn-nowrap"
            onClick={handleExportCsv}
            disabled={metrics.length === 0}
          >
            Export CSV
          </button>
          <button
            type="button"
            className="btn btn-primary btn-nowrap"
            onClick={() => setShowAddForm((v) => !v)}
          >
            {showAddForm ? "Close Form" : "+ Log Insights"}
          </button>
        </div>
      </div>

      {notice && (
        <div className={`toast ${notice.ok ? "" : "error"}`} role="status">
          {notice.text}
        </div>
      )}

      <div className="account-grid">
        {accounts.map((acc) => (
          <section key={acc.platform} className="panel-card">
            <div className="meta-line">
              <span className="kind-badge">{acc.platform.toUpperCase()}</span>
              <span className="helper-text">{acc.displayName}</span>
            </div>
            <div className="account-fields">
              <div className="field">
                <label>Handle</label>
                <input
                  type="text"
                  value={acc.handle}
                  onChange={(e) => updateAccount(acc.platform, { handle: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Followers / Subscribers</label>
                <input
                  type="number"
                  min={0}
                  value={acc.followers ?? ""}
                  placeholder="Enter real count"
                  onChange={(e) =>
                    updateAccount(acc.platform, {
                      followers: e.target.value === "" ? null : Number(e.target.value)
                    })
                  }
                />
              </div>
              <div className="field">
                <label>Posts / Videos</label>
                <input
                  type="number"
                  min={0}
                  value={acc.postsCount ?? ""}
                  placeholder="Enter real count"
                  onChange={(e) =>
                    updateAccount(acc.platform, {
                      postsCount: e.target.value === "" ? null : Number(e.target.value)
                    })
                  }
                />
              </div>
            </div>
            <div className="field" style={{ marginTop: 8 }}>
              <label>Account Notes</label>
              <input
                type="text"
                value={acc.notes}
                onChange={(e) => updateAccount(acc.platform, { notes: e.target.value })}
              />
            </div>
          </section>
        ))}
      </div>

      {showAddForm && (
        <form className="panel-card" style={{ marginTop: 18 }} onSubmit={submitNewRow}>
          <h2 style={{ marginTop: 0 }}>Log Actual Post Insights</h2>
          <p className="helper-text" style={{ marginTop: -4, marginBottom: 14 }}>
            Leave any unavailable metric blank. Never enter estimated or invented values.
          </p>
          <div className="form-grid-4">
            <div className="field">
              <label>Post ID *</label>
              <input
                required
                value={newRow.post_id}
                onChange={(e) => setNewRow({ ...newRow, post_id: e.target.value })}
                placeholder="new-year-arrives-quietly"
              />
            </div>
            <div className="field">
              <label>Date</label>
              <input
                type="date"
                value={newRow.publication_date}
                onChange={(e) => setNewRow({ ...newRow, publication_date: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Platform</label>
              <select
                value={newRow.platform}
                onChange={(e) => setNewRow({ ...newRow, platform: e.target.value as Platform })}
              >
                <option value="instagram">Instagram</option>
                <option value="youtube">YouTube</option>
              </select>
            </div>
            <div className="field">
              <label>Format</label>
              <select
                value={newRow.format}
                onChange={(e) => setNewRow({ ...newRow, format: e.target.value })}
              >
                <option value="reel">reel</option>
                <option value="carousel">carousel</option>
                <option value="portrait_image">portrait_image</option>
                <option value="short">short</option>
                <option value="video">video</option>
              </select>
            </div>
            <div className="field">
              <label>Topic</label>
              <input
                value={newRow.topic}
                onChange={(e) => setNewRow({ ...newRow, topic: e.target.value })}
                placeholder="Seasonal Transition"
              />
            </div>
            <div className="field">
              <label>Reach</label>
              <input
                type="number"
                value={newRow.reach}
                onChange={(e) => setNewRow({ ...newRow, reach: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Views</label>
              <input
                type="number"
                value={newRow.views}
                onChange={(e) => setNewRow({ ...newRow, views: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Avg Watch (s)</label>
              <input
                type="number"
                step="0.1"
                value={newRow.avg_watch_seconds}
                onChange={(e) => setNewRow({ ...newRow, avg_watch_seconds: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Likes</label>
              <input
                type="number"
                value={newRow.likes}
                onChange={(e) => setNewRow({ ...newRow, likes: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Comments</label>
              <input
                type="number"
                value={newRow.comments}
                onChange={(e) => setNewRow({ ...newRow, comments: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Saves</label>
              <input
                type="number"
                value={newRow.saves}
                onChange={(e) => setNewRow({ ...newRow, saves: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Shares</label>
              <input
                type="number"
                value={newRow.shares}
                onChange={(e) => setNewRow({ ...newRow, shares: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Profile Visits</label>
              <input
                type="number"
                value={newRow.profile_visits}
                onChange={(e) => setNewRow({ ...newRow, profile_visits: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Website Clicks</label>
              <input
                type="number"
                value={newRow.website_clicks}
                onChange={(e) => setNewRow({ ...newRow, website_clicks: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Caption Variant</label>
              <input
                value={newRow.caption_variant}
                onChange={(e) => setNewRow({ ...newRow, caption_variant: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Hashtags</label>
              <input
                value={newRow.hashtags}
                onChange={(e) => setNewRow({ ...newRow, hashtags: e.target.value })}
              />
            </div>
          </div>
          <div style={{ marginTop: 14, display: "flex", gap: 8 }}>
            <button type="submit" className="btn btn-primary">
              Save Metric Row
            </button>
            <button type="button" className="btn" onClick={() => setShowAddForm(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Logged Posts</span>
          <strong>{summary.totalPosts}</strong>
        </div>
        <div className="kpi-card">
          <span>Total Reach</span>
          <strong>{summary.totalPosts ? fmtNum(summary.totalReach) : "—"}</strong>
        </div>
        <div className="kpi-card">
          <span>Total Views</span>
          <strong>{summary.totalPosts ? fmtNum(summary.totalViews) : "—"}</strong>
        </div>
        <div className="kpi-card">
          <span>Saves &amp; Shares</span>
          <strong>
            {summary.totalPosts ? `${fmtNum(summary.totalSaves)} / ${fmtNum(summary.totalShares)}` : "—"}
          </strong>
        </div>
        <div className="kpi-card">
          <span>Save Rate</span>
          <strong>
            {summary.saveRatePct !== null ? `${summary.saveRatePct.toFixed(2)}%` : "—"}
          </strong>
        </div>
        <div className="kpi-card">
          <span>Avg Watch Time</span>
          <strong>
            {summary.avgWatchSeconds !== null ? `${summary.avgWatchSeconds.toFixed(1)}s` : "—"}
          </strong>
        </div>
      </div>

      {filtered.length === 0 ? (
        <section className="panel-card empty-analytics">
          <h2>No insights logged yet</h2>
          <p>
            Import <code>data/post-performance.csv</code> (or Instagram/YouTube exported metrics) using{" "}
            <strong>Import CSV</strong>, or click <strong>+ Log Insights</strong> to record actual post metrics.
            Missing values stay blank rather than being estimated.
          </p>
        </section>
      ) : (
        <>
          <div className="charts-grid">
            <section className="panel-card">
              <div className="meta-line">
                <h2>Reach &amp; Views Over Time</h2>
                <span className="helper-text">Sage: Views · Terracotta: Reach</span>
              </div>
              <svg
                viewBox={`0 0 ${Math.max(360, summary.byDate.length * 64)} 190`}
                className="chart-svg"
                role="img"
                aria-label="Bar chart showing reach and views by publication date"
              >
                <line x1="16" y1="150" x2={Math.max(344, summary.byDate.length * 64 - 16)} y2="150" stroke="rgba(35,36,38,0.18)" />
                {summary.byDate.map((d, idx) => {
                  const x = 28 + idx * 60;
                  const viewH = Math.round((d.views / maxDateValue) * 124);
                  const reachH = Math.round((d.reach / maxDateValue) * 124);
                  return (
                    <g key={d.date}>
                      <rect x={x} y={150 - reachH} width="18" height={reachH} rx="3" fill="#B88B6A" />
                      <rect x={x + 22} y={150 - viewH} width="18" height={viewH} rx="3" fill="#5E7161" />
                      <text x={x + 20} y="170" textAnchor="middle" fontSize="10" fill="#5f6064">
                        {d.date.slice(5)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </section>

            <section className="panel-card">
              <h2>By Format</h2>
              <div className="bar-list">
                {summary.byFormat.map((f) => {
                  const val = f.views || f.reach;
                  const pct = Math.max(4, Math.round((val / maxFormatViews) * 100));
                  return (
                    <div key={f.label} className="bar-row">
                      <div className="bar-meta">
                        <strong>{f.label}</strong>
                        <span>
                          {f.count} posts · {fmtNum(f.views)} views · {fmtNum(f.saves)} saves
                        </span>
                      </div>
                      <div className="bar-track">
                        <div className="bar-fill sage" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <h2 style={{ marginTop: 18 }}>By Topic</h2>
              <div className="bar-list">
                {summary.byTopic.slice(0, 5).map((t) => {
                  const val = t.engagement || t.views;
                  const pct = Math.max(4, Math.round((val / maxTopicEng) * 100));
                  return (
                    <div key={t.label} className="bar-row">
                      <div className="bar-meta">
                        <strong>{t.label}</strong>
                        <span>
                          {fmtNum(t.engagement)} interactions · {fmtNum(t.views)} views
                        </span>
                      </div>
                      <div className="bar-track">
                        <div className="bar-fill terracotta" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="table-wrap" style={{ marginTop: 18 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Post ID</th>
                  <th>Date</th>
                  <th>Platform</th>
                  <th>Format</th>
                  <th>Topic</th>
                  <th>Reach</th>
                  <th>Views</th>
                  <th>Saves</th>
                  <th>Shares</th>
                  <th>Watch (s)</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, idx) => (
                  <tr key={`${r.post_id}-${idx}`}>
                    <td><strong>{r.post_id}</strong></td>
                    <td>{r.publication_date || "—"}</td>
                    <td><span className="kind-badge">{r.platform.toUpperCase()}</span></td>
                    <td>{r.format}</td>
                    <td>{r.topic}</td>
                    <td>{fmtNum(r.reach)}</td>
                    <td>{fmtNum(r.views)}</td>
                    <td>{fmtNum(r.saves)}</td>
                    <td>{fmtNum(r.shares)}</td>
                    <td>{r.avg_watch_seconds ?? "—"}</td>
                    <td>
                      <button type="button" className="chip chip-danger" onClick={() => deleteRow(idx)}>
                        Del
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

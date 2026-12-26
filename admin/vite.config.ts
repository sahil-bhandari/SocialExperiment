import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const REPO_ROOT = path.resolve(__dirname, "..");
const STORIES_DIR = path.join(REPO_ROOT, "content", "stories");
const METRICS_CSV = path.join(REPO_ROOT, "data", "post-performance.csv");
const ASSET_CSV = path.join(REPO_ROOT, "rights", "asset-register.csv");
const LEDGER_JSONL = path.join(REPO_ROOT, "data", "buffer-scheduled.jsonl");
const AUDIT_SCRIPT = path.join(REPO_ROOT, "scripts", "audit_content.py");
const ASSETS_DIR = path.join(REPO_ROOT, "assets");
const RENDER_SCRIPT = path.join(REPO_ROOT, "scripts", "render_reel.py");
const VENV_PYTHON = path.join(REPO_ROOT, ".venv", "Scripts", "python.exe");

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
    req.on("error", reject);
  });
}

function unquote(v: string): string {
  const s = v.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).replace(/\\"/g, '"');
  }
  return s;
}

function parseFrontmatter(raw: string): { meta: Record<string, string | string[]>; body: string } {
  const norm = raw.replace(/\r\n/g, "\n");
  if (!norm.startsWith("---\n")) {
    return { meta: {}, body: norm.trim() };
  }
  const endIdx = norm.indexOf("\n---\n", 4);
  if (endIdx === -1) {
    return { meta: {}, body: norm.trim() };
  }
  const fmBlock = norm.slice(4, endIdx);
  const body = norm.slice(endIdx + 5).trim();
  const meta: Record<string, string | string[]> = {};
  let activeListKey: string | null = null;

  for (const line of fmBlock.split("\n")) {
    const listMatch = line.match(/^\s*-\s+(.*)$/);
    if (listMatch && activeListKey) {
      const existing = meta[activeListKey];
      const item = unquote(listMatch[1]);
      if (Array.isArray(existing)) existing.push(item);
      else meta[activeListKey] = [item];
      continue;
    }
    const kvMatch = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
    if (kvMatch) {
      const key = kvMatch[1];
      const val = kvMatch[2].trim();
      if (val === "") {
        meta[key] = [];
        activeListKey = key;
      } else if (val === "[]") {
        meta[key] = [];
        activeListKey = null;
      } else {
        meta[key] = unquote(val);
        activeListKey = null;
      }
    }
  }
  return { meta, body };
}

function safeSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function yamlStr(val: string): string {
  return JSON.stringify(val ?? "");
}

function veraviaLocalBridge(): Plugin {
  return {
    name: "veravia-local-repo-bridge",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url ?? "").split("?")[0];
        if (!url.startsWith("/__veravia_api/")) {
          next();
          return;
        }

        try {
          if (req.method === "GET" && url === "/__veravia_api/health") {
            sendJson(res, 200, { ok: true, mode: "local-dev-bridge" });
            return;
          }

          if (req.method === "GET" && url === "/__veravia_api/stories") {
            if (!fs.existsSync(STORIES_DIR)) {
              sendJson(res, 200, { stories: [] });
              return;
            }
            const files = fs
              .readdirSync(STORIES_DIR)
              .filter((f) => f.endsWith(".md"))
              .sort();
            const stories = files.map((file) => {
              const raw = fs.readFileSync(path.join(STORIES_DIR, file), "utf-8");
              const { meta, body } = parseFrontmatter(raw);
              return { file, meta, body };
            });
            sendJson(res, 200, { stories });
            return;
          }

          if (req.method === "POST" && url === "/__veravia_api/stories") {
            const rawBody = await readBody(req);
            const payload = JSON.parse(rawBody) as {
              slug: string;
              title: string;
              summary: string;
              location: string;
              story_type: string;
              status: string;
              human_approved_by: string;
              human_editor_reviewed_on: string;
              source_urls: string[];
              publish_channels: string[];
              media_files: string[];
              alt_text: string;
              body: string;
            };
            const slug = safeSlug(payload.slug || payload.title || "draft");
            if (!slug) {
              sendJson(res, 400, { error: "Invalid slug" });
              return;
            }
            fs.mkdirSync(STORIES_DIR, { recursive: true });
            const sourcesBlock =
              payload.source_urls?.length
                ? `source_urls:\n${payload.source_urls.map((u) => `  - ${yamlStr(u)}`).join("\n")}`
                : "source_urls: []";
            const channelsBlock =
              payload.publish_channels?.length
                ? `publish_channels:\n${payload.publish_channels.map((c) => `  - ${yamlStr(c)}`).join("\n")}`
                : "publish_channels: []";
            const mediaBlock =
              payload.media_files?.length
                ? `media_files:\n${payload.media_files.map((m) => `  - ${yamlStr(m)}`).join("\n")}`
                : "media_files: []";

            const markdown = [
              "---",
              `title: ${yamlStr(payload.title || "Untitled draft")}`,
              `slug: ${slug}`,
              `summary: ${yamlStr(payload.summary || "")}`,
              `author: "VERAVIA Editorial Desk"`,
              `region: ${yamlStr(payload.location ? payload.location : "Global")}`,
              `country: ${yamlStr(payload.location ? payload.location : "Global")}`,
              `location: ${yamlStr(payload.location || "")}`,
              `story_type: ${yamlStr(payload.story_type || "fieldnote")}`,
              `reporting_label: "RESEARCH DESK"`,
              `status: ${yamlStr(payload.status || "draft")}`,
              `human_approved_by: ${yamlStr(payload.human_approved_by || "")}`,
              `human_editor_reviewed_on: ${yamlStr(payload.human_editor_reviewed_on || "")}`,
              sourcesBlock,
              `fact_checked_on: ${yamlStr(payload.human_editor_reviewed_on || "")}`,
              `media_rights: "licensed"`,
              `disclosure: "none"`,
              channelsBlock,
              mediaBlock,
              `alt_text: ${yamlStr(payload.alt_text || "")}`,
              "---",
              "",
              (payload.body || "").trim(),
              ""
            ].join("\n");

            const targetPath = path.join(STORIES_DIR, `${slug}.md`);
            fs.writeFileSync(targetPath, markdown, "utf-8");
            sendJson(res, 200, { ok: true, file: `content/stories/${slug}.md`, slug });
            return;
          }

          if (req.method === "GET" && url === "/__veravia_api/metrics") {
            const csv = fs.existsSync(METRICS_CSV) ? fs.readFileSync(METRICS_CSV, "utf-8") : "";
            sendJson(res, 200, { csv });
            return;
          }

          if (req.method === "POST" && url === "/__veravia_api/metrics") {
            const rawBody = await readBody(req);
            const payload = JSON.parse(rawBody) as { csv: string };
            if (typeof payload.csv !== "string") {
              sendJson(res, 400, { error: "Missing csv string" });
              return;
            }
            fs.mkdirSync(path.dirname(METRICS_CSV), { recursive: true });
            fs.writeFileSync(METRICS_CSV, payload.csv.trimEnd() + "\n", "utf-8");
            sendJson(res, 200, { ok: true, file: "data/post-performance.csv" });
            return;
          }

          if (req.method === "GET" && url === "/__veravia_api/assets") {
            if (!fs.existsSync(ASSET_CSV)) {
              sendJson(res, 200, { count: 0, assets: [] });
              return;
            }
            const lines = fs
              .readFileSync(ASSET_CSV, "utf-8")
              .replace(/\r\n/g, "\n")
              .split("\n")
              .filter(Boolean);
            const assets = lines.slice(1).map((l) => l.split(",")[0]?.trim()).filter(Boolean);
            sendJson(res, 200, { count: assets.length, assets });
            return;
          }

          if (req.method === "GET" && url === "/__veravia_api/ledger") {
            if (!fs.existsSync(LEDGER_JSONL)) {
              sendJson(res, 200, { entries: [] });
              return;
            }
            const lines = fs
              .readFileSync(LEDGER_JSONL, "utf-8")
              .replace(/\r\n/g, "\n")
              .split("\n")
              .map((l) => l.trim())
              .filter(Boolean);
            const entries = lines
              .map((l) => {
                try {
                  return JSON.parse(l) as Record<string, unknown>;
                } catch {
                  return null;
                }
              })
              .filter(Boolean);
            sendJson(res, 200, { entries });
            return;
          }

          if (req.method === "POST" && url === "/__veravia_api/audit") {
            const pyExe = fs.existsSync(VENV_PYTHON) ? VENV_PYTHON : "python";
            const result = await new Promise<{ code: number; stdout: string; stderr: string }>((resolve) => {
              const child = spawn(pyExe, [AUDIT_SCRIPT], { cwd: REPO_ROOT });
              let stdout = "";
              let stderr = "";
              child.stdout.on("data", (d: Buffer) => {
                stdout += d.toString("utf-8");
              });
              child.stderr.on("data", (d: Buffer) => {
                stderr += d.toString("utf-8");
              });
              child.on("close", (code) => resolve({ code: code ?? 1, stdout, stderr }));
              child.on("error", (err) => resolve({ code: 1, stdout: "", stderr: err.message }));
            });
            const errMatch = result.stdout.match(/Errors:\s*(\d+)/);
            const filesMatch = result.stdout.match(/Files checked:\s*(\d+)/);
            const notesMatch = result.stdout.match(/Notes:\s*(\d+)/);
            sendJson(res, 200, {
              ok: result.code === 0,
              filesChecked: filesMatch ? Number(filesMatch[1]) : 0,
              errors: errMatch ? Number(errMatch[1]) : result.code === 0 ? 0 : 1,
              notes: notesMatch ? Number(notesMatch[1]) : 0,
              report: result.stdout || result.stderr
            });
            return;
          }

          if (req.method === "GET" && url === "/__veravia_api/media") {
            const videos: string[] = [];
            const audios: string[] = [];
            const scan = (dir: string) => {
              if (!fs.existsSync(dir)) return;
              for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
                const full = path.join(dir, entry.name);
                if (entry.isDirectory()) {
                  if (entry.name !== "references") scan(full);
                } else {
                  const ext = path.extname(entry.name).toLowerCase();
                  const rel = path.relative(REPO_ROOT, full).replace(/\\/g, "/");
                  if ([".mp4", ".mov", ".webm"].includes(ext)) videos.push(rel);
                  if ([".mp3", ".wav", ".m4a", ".aac"].includes(ext)) audios.push(rel);
                }
              }
            };
            scan(ASSETS_DIR);
            videos.sort();
            audios.sort();
            sendJson(res, 200, { videos, audios });
            return;
          }

          if (req.method === "GET" && url === "/__veravia_api/media-file") {
            const fullUrl = new URL(req.url ?? "", "http://127.0.0.1");
            const rel = fullUrl.searchParams.get("path") ?? "";
            const resolved = path.resolve(REPO_ROOT, rel);
            if (!resolved.startsWith(ASSETS_DIR + path.sep) || !fs.existsSync(resolved)) {
              sendJson(res, 404, { error: "Media file not found" });
              return;
            }
            const ext = path.extname(resolved).toLowerCase();
            const mime =
              ext === ".mp4"
                ? "video/mp4"
                : ext === ".webm"
                  ? "video/webm"
                  : ext === ".mov"
                    ? "video/quicktime"
                    : ext === ".mp3"
                      ? "audio/mpeg"
                      : ext === ".wav"
                        ? "audio/wav"
                        : "application/octet-stream";
            const stat = fs.statSync(resolved);
            res.statusCode = 200;
            res.setHeader("Content-Type", mime);
            res.setHeader("Content-Length", stat.size);
            fs.createReadStream(resolved).pipe(res);
            return;
          }

          if (req.method === "POST" && url === "/__veravia_api/render-reel") {
            const rawBody = await readBody(req);
            const recipe = JSON.parse(rawBody) as Record<string, unknown>;
            const tmpFile = path.join(os.tmpdir(), `veravia-recipe-${Date.now()}.json`);
            fs.writeFileSync(tmpFile, JSON.stringify(recipe), "utf-8");

            const pyExe = fs.existsSync(VENV_PYTHON) ? VENV_PYTHON : "python";
            const result = await new Promise<{ code: number; stdout: string; stderr: string }>((resolve) => {
              const child = spawn(pyExe, [RENDER_SCRIPT, "--recipe", tmpFile], {
                cwd: REPO_ROOT
              });
              let stdout = "";
              let stderr = "";
              child.stdout.on("data", (d: Buffer) => {
                stdout += d.toString("utf-8");
              });
              child.stderr.on("data", (d: Buffer) => {
                stderr += d.toString("utf-8");
              });
              child.on("close", (code) => resolve({ code: code ?? 1, stdout, stderr }));
              child.on("error", (err) => resolve({ code: 1, stdout: "", stderr: err.message }));
            });

            try {
              fs.unlinkSync(tmpFile);
            } catch {
              // ignore cleanup errors
            }

            const lastLine = result.stdout.trim().split("\n").pop() ?? "";
            try {
              const parsed = JSON.parse(lastLine) as { ok?: boolean; error?: string };
              sendJson(res, result.code === 0 && parsed.ok ? 200 : 500, parsed);
            } catch {
              sendJson(res, 500, {
                ok: false,
                error: result.stderr.slice(-300) || lastLine || "Render failed"
              });
            }
            return;
          }

          sendJson(res, 404, { error: "Unknown local bridge endpoint" });
        } catch (err) {
          sendJson(res, 500, { error: err instanceof Error ? err.message : "Bridge error" });
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), veraviaLocalBridge()],
  server: {
    host: "127.0.0.1",
    port: 4180
  }
});

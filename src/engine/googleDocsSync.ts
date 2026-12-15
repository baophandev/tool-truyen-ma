import { loadStoredNamedEnvironments } from "./environmentPresets";
import { loadStoredNamedCharacters } from "./characterPresets";

const rawDirectorAssetModules = import.meta.glob("../../director_assets/GEMINI_DIRECTOR_ASSETS_*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

export interface DirectorAssetFileEntry {
  filename: string;
  content: string;
}

export function getDirectorAssetFiles(): DirectorAssetFileEntry[] {
  return Object.entries(rawDirectorAssetModules)
    .map(([path, content]) => ({
      filename: path.split("/").pop() || path,
      content: typeof content === "string" ? content : "",
    }))
    .sort((a, b) => a.filename.localeCompare(b.filename));
}

export interface GoogleDocsConfig {
  mode: "apps_script" | "oauth";
  webhookUrl: string;       // Web App #1: Environment & Character Records (hoặc gộp chung nếu không dùng #2)
  assetsWebhookUrl: string; // Web App #2 (tùy chọn): Tách riêng GEMINI_DIRECTOR_ASSETS.md để Doc #1 gọn nhẹ
  clientId: string;
  documentId: string;
  autoSync: boolean;
  includeAssetsSpec: boolean;
  selectedAssetsFile: string; // "all" hoặc tên file cụ thể như "GEMINI_DIRECTOR_ASSETS_02.md"
  lastSyncedAt?: string;
  lastSyncStatus?: "idle" | "syncing" | "success" | "error";
  lastSyncError?: string;
  lastSyncReason?: string;
}

export const APPS_SCRIPT_TEMPLATE = `function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var doc = DocumentApp.getActiveDocument();
    var body = doc.getBody();
    body.clear();
    body.setText(data.content || "");
    doc.saveAndClose();
    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, docUrl: doc.getUrl() }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;

const STORAGE_KEY_GDOCS_CONFIG = "limbo_google_docs_config_v1";
const SESSION_KEY_GDOCS_TOKEN = "limbo_google_docs_token_v1";
const GDOCS_SCOPE = "https://www.googleapis.com/auth/documents";

interface StoredToken {
  accessToken: string;
  expiresAt: number;
}

let inMemoryToken: StoredToken | null = null;
let syncDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let gsiScriptPromise: Promise<void> | null = null;

/**
 * Extract Google Doc ID from either a full Google Docs URL or a raw document ID.
 */
export function extractGoogleDocId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  const match = trimmed.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) return match[1];
  return trimmed;
}

export function getGoogleDocUrl(documentId: string): string {
  const id = extractGoogleDocId(documentId);
  return id ? `https://docs.google.com/document/d/${id}/edit` : "";
}

const ENV_WEBHOOK_URL = (import.meta.env.VITE_GOOGLE_DOCS_WEBHOOK_URL || "").trim();
const ENV_ASSETS_WEBHOOK_URL = (import.meta.env.VITE_GOOGLE_DOCS_ASSETS_WEBHOOK_URL || "").trim();
const ENV_CLIENT_ID = (import.meta.env.VITE_GOOGLE_DOCS_CLIENT_ID || "").trim();
const ENV_DOCUMENT_ID = extractGoogleDocId(import.meta.env.VITE_GOOGLE_DOCS_DOCUMENT_ID || "");

export function loadGoogleDocsConfig(): GoogleDocsConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_GDOCS_CONFIG);
    if (raw) {
      const parsed = JSON.parse(raw);
      const storedWebhook = typeof parsed.webhookUrl === "string" ? parsed.webhookUrl.trim() : "";
      const storedAssetsWebhook = typeof parsed.assetsWebhookUrl === "string" ? parsed.assetsWebhookUrl.trim() : "";
      const storedClientId = typeof parsed.clientId === "string" ? parsed.clientId.trim() : "";
      const storedDocId = typeof parsed.documentId === "string" ? extractGoogleDocId(parsed.documentId) : "";
      const effectiveWebhook = storedWebhook || ENV_WEBHOOK_URL;
      const effectiveAssetsWebhook = storedAssetsWebhook || ENV_ASSETS_WEBHOOK_URL;
      const mode: "apps_script" | "oauth" =
        parsed.mode === "oauth" || parsed.mode === "apps_script"
          ? parsed.mode
          : effectiveWebhook || effectiveAssetsWebhook
          ? "apps_script"
          : storedClientId || ENV_CLIENT_ID
          ? "oauth"
          : "apps_script";
      return {
        mode,
        webhookUrl: effectiveWebhook,
        assetsWebhookUrl: effectiveAssetsWebhook,
        clientId: storedClientId || ENV_CLIENT_ID,
        documentId: storedDocId || ENV_DOCUMENT_ID,
        autoSync: parsed.autoSync !== undefined ? Boolean(parsed.autoSync) : true,
        includeAssetsSpec: parsed.includeAssetsSpec !== undefined ? Boolean(parsed.includeAssetsSpec) : true,
        selectedAssetsFile: typeof parsed.selectedAssetsFile === "string" && parsed.selectedAssetsFile ? parsed.selectedAssetsFile : "all",
        lastSyncedAt: typeof parsed.lastSyncedAt === "string" ? parsed.lastSyncedAt : undefined,
        lastSyncStatus: parsed.lastSyncStatus || "idle",
        lastSyncError: typeof parsed.lastSyncError === "string" ? parsed.lastSyncError : undefined,
        lastSyncReason: typeof parsed.lastSyncReason === "string" ? parsed.lastSyncReason : undefined,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    mode: ENV_WEBHOOK_URL || ENV_ASSETS_WEBHOOK_URL ? "apps_script" : ENV_CLIENT_ID ? "oauth" : "apps_script",
    webhookUrl: ENV_WEBHOOK_URL,
    assetsWebhookUrl: ENV_ASSETS_WEBHOOK_URL,
    clientId: ENV_CLIENT_ID,
    documentId: ENV_DOCUMENT_ID,
    autoSync: true,
    includeAssetsSpec: true,
    selectedAssetsFile: "all",
    lastSyncStatus: "idle",
  };
}

export function saveGoogleDocsConfig(patch: Partial<GoogleDocsConfig>): GoogleDocsConfig {
  const current = loadGoogleDocsConfig();
  const next: GoogleDocsConfig = {
    ...current,
    ...patch,
    documentId: patch.documentId !== undefined ? extractGoogleDocId(patch.documentId) : current.documentId,
  };
  try {
    localStorage.setItem(STORAGE_KEY_GDOCS_CONFIG, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent("limbo-gdocs-status", { detail: next }));
  return next;
}

function getActiveToken(): string | null {
  if (inMemoryToken && Date.now() < inMemoryToken.expiresAt - 15_000) {
    return inMemoryToken.accessToken;
  }
  try {
    const raw = sessionStorage.getItem(SESSION_KEY_GDOCS_TOKEN);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredToken;
      if (parsed.accessToken && Date.now() < parsed.expiresAt - 15_000) {
        inMemoryToken = parsed;
        return parsed.accessToken;
      }
      sessionStorage.removeItem(SESSION_KEY_GDOCS_TOKEN);
    }
  } catch {
    // Ignore sessionStorage errors
  }
  inMemoryToken = null;
  return null;
}

function setActiveToken(accessToken: string, expiresInSec = 3600): void {
  const tokenObj: StoredToken = {
    accessToken,
    expiresAt: Date.now() + expiresInSec * 1000,
  };
  inMemoryToken = tokenObj;
  try {
    sessionStorage.setItem(SESSION_KEY_GDOCS_TOKEN, JSON.stringify(tokenObj));
  } catch {
    // Ignore sessionStorage errors
  }
  window.dispatchEvent(new CustomEvent("limbo-gdocs-status"));
}

export function isGoogleDocsConnected(): boolean {
  const cfg = loadGoogleDocsConfig();
  if (cfg.mode === "apps_script") {
    return Boolean(cfg.webhookUrl.trim() || cfg.assetsWebhookUrl.trim());
  }
  return Boolean(getActiveToken());
}

export function disconnectGoogleDocs(): void {
  inMemoryToken = null;
  try {
    sessionStorage.removeItem(SESSION_KEY_GDOCS_TOKEN);
  } catch {
    // Ignore
  }
  saveGoogleDocsConfig({ lastSyncStatus: "idle", lastSyncError: undefined });
}

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("No browser window"));
  const w = window as unknown as { google?: { accounts?: { oauth2?: unknown } } };
  if (w.google?.accounts?.oauth2) return Promise.resolve();
  if (gsiScriptPromise) return gsiScriptPromise;

  gsiScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Không thể tải Google Identity Services")));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Không thể tải Google Identity Services (accounts.google.com/gsi/client)"));
    document.head.appendChild(script);
  });

  return gsiScriptPromise;
}

/**
 * Authorize with Google OAuth2 (Popup) to get an access token for Google Docs API.
 */
export async function connectGoogleDocs(clientId?: string): Promise<string> {
  const cfg = loadGoogleDocsConfig();
  const effectiveClientId = (clientId ?? cfg.clientId).trim();
  if (!effectiveClientId) {
    throw new Error("Vui lòng nhập Google OAuth Client ID trước khi kết nối.");
  }

  await loadGoogleIdentityScript();

  const w = window as unknown as {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; expires_in?: number; error?: string; error_description?: string }) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
        };
      };
    };
  };

  if (!w.google?.accounts?.oauth2) {
    throw new Error("Google OAuth2 client chưa sẵn sàng.");
  }

  return new Promise<string>((resolve, reject) => {
    const tokenClient = w.google!.accounts!.oauth2!.initTokenClient({
      client_id: effectiveClientId,
      scope: GDOCS_SCOPE,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error_description || resp.error || "Xác thực Google thất bại."));
          return;
        }
        setActiveToken(resp.access_token, resp.expires_in || 3600);
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err?.message || "Người dùng đã đóng cửa sổ đăng nhập Google."));
      },
    });
    tokenClient.requestAccessToken({ prompt: "consent" });
  });
}

export function getSelectedAssetsText(selectedFile = "all"): { label: string; text: string } {
  const files = getDirectorAssetFiles();
  if (files.length === 0) {
    return { label: "GEMINI_DIRECTOR_ASSETS", text: "" };
  }
  if (selectedFile && selectedFile !== "all") {
    const match = files.find((f) => f.filename === selectedFile);
    if (match) {
      return { label: match.filename, text: match.content.trim() };
    }
  }
  return {
    label: files.map((f) => f.filename).join(" + "),
    text: files.map((f) => f.content.trim()).join("\n\n---\n\n"),
  };
}

/**
 * Build the structured plain-text / Markdown document payload containing:
 * 1. Environment Records
 * 2. Character Records
 * 3. Selected GEMINI_DIRECTOR_ASSETS_XX.md specification
 */
export function buildGoogleDocPayload(includeAssetsSpec = true, selectedAssetsFile = "all"): string {
  const environments = loadStoredNamedEnvironments();
  const characters = loadStoredNamedCharacters();
  const nowIso = new Date().toLocaleString("vi-VN", { hour12: false });

  const sections: string[] = [
    `LIMBO HORROR ENGINE — REAL-TIME CONTEXT FOR GEMINI WEB`,
    `Cập nhật lúc: ${nowIso}`,
    `Tổng hợp: ${environments.length} Bối cảnh (Environment) | ${characters.length} Nhân vật (Character)`,
    ``,
    `======================================================================`,
    `1. PROJECT ENVIRONMENT RECORDS (${environments.length})`,
    `======================================================================`,
    environments.length > 0
      ? JSON.stringify(environments, null, 2)
      : `[] // Dự án mới chưa có record bối cảnh nào.`,
    ``,
    `======================================================================`,
    `2. PROJECT CHARACTER RECORDS (${characters.length})`,
    `======================================================================`,
    characters.length > 0
      ? JSON.stringify(characters, null, 2)
      : `[] // Dự án mới chưa có record nhân vật nào.`,
  ];

  if (includeAssetsSpec) {
    const { label, text } = getSelectedAssetsText(selectedAssetsFile);
    sections.push(
      ``,
      `======================================================================`,
      `3. GEMINI DIRECTOR ASSETS (${label})`,
      `======================================================================`,
      text
    );
  }

  return sections.join("\n") + "\n";
}

export function buildRecordsOnlyPayload(): string {
  return buildGoogleDocPayload(false);
}

export function buildAssetsSpecPayload(selectedAssetsFile = "all"): string {
  const nowIso = new Date().toLocaleString("vi-VN", { hour12: false });
  const { label, text } = getSelectedAssetsText(selectedAssetsFile);
  return [
    `GEMINI DIRECTOR ASSETS (${label})`,
    `Cập nhật lúc: ${nowIso}`,
    ``,
    text,
    ``,
  ].join("\n");
}

async function postToAppsScript(webhookUrl: string, content: string, reason: string): Promise<string | undefined> {
  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ content, reason }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Apps Script trả về lỗi (${res.status}): ${text}`);
  }
  try {
    const json = (await res.json()) as { ok?: boolean; error?: string; docUrl?: string };
    if (json.ok === false) {
      throw new Error(json.error || "Apps Script xử lý thất bại.");
    }
    return json.docUrl;
  } catch (parseErr) {
    if (parseErr instanceof Error && parseErr.message.includes("Apps Script")) {
      throw parseErr;
    }
  }
  return undefined;
}

/**
 * Overwrite the target Google Doc(s) via Apps Script Web App or Google Docs OAuth API.
 * When `assetsWebhookUrl` is configured in Apps Script mode, Records go to `webhookUrl`
 * and GEMINI_DIRECTOR_ASSETS.md goes to `assetsWebhookUrl` (if `syncTarget` is "assets" or "all").
 */
export async function syncToGoogleDocs(
  reason = "Đồng bộ thủ công",
  syncTarget: "records" | "assets" | "all" = "all"
): Promise<void> {
  const cfg = loadGoogleDocsConfig();

  if (cfg.mode === "apps_script") {
    const recordsWebhook = cfg.webhookUrl.trim();
    const assetsWebhook = cfg.assetsWebhookUrl.trim();
    if (!recordsWebhook && !assetsWebhook) {
      saveGoogleDocsConfig({
        lastSyncStatus: "error",
        lastSyncError: "Chưa cấu hình URL Google Apps Script Web App.",
      });
      throw new Error("Chưa cấu hình URL Google Apps Script Web App.");
    }

    saveGoogleDocsConfig({ lastSyncStatus: "syncing", lastSyncError: undefined, lastSyncReason: reason });
    try {
      let returnedDocId = cfg.documentId;

      if (assetsWebhook) {
        // Dual-Doc mode: Records -> Doc #1, GEMINI_DIRECTOR_ASSETS -> Doc #2
        if ((syncTarget === "records" || syncTarget === "all") && recordsWebhook) {
          const docUrl = await postToAppsScript(recordsWebhook, buildRecordsOnlyPayload(), reason);
          if (docUrl && !returnedDocId) returnedDocId = extractGoogleDocId(docUrl);
        }
        if (syncTarget === "assets" || syncTarget === "all") {
          await postToAppsScript(assetsWebhook, buildAssetsSpecPayload(cfg.selectedAssetsFile), reason);
        }
      } else if (recordsWebhook) {
        // Single-Doc mode: combined payload
        const docUrl = await postToAppsScript(
          recordsWebhook,
          buildGoogleDocPayload(cfg.includeAssetsSpec, cfg.selectedAssetsFile),
          reason
        );
        if (docUrl && !returnedDocId) returnedDocId = extractGoogleDocId(docUrl);
      }

      saveGoogleDocsConfig({
        documentId: returnedDocId || cfg.documentId,
        lastSyncedAt: new Date().toLocaleString("vi-VN", { hour12: false }),
        lastSyncStatus: "success",
        lastSyncError: undefined,
        lastSyncReason: reason,
      });
      return;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      saveGoogleDocsConfig({
        lastSyncStatus: "error",
        lastSyncError: message,
        lastSyncReason: reason,
      });
      throw err;
    }
  }

  const docId = extractGoogleDocId(cfg.documentId);
  if (!docId) {
    saveGoogleDocsConfig({
      lastSyncStatus: "error",
      lastSyncError: "Chưa cấu hình Google Doc ID hoặc URL.",
    });
    throw new Error("Chưa cấu hình Google Doc ID hoặc URL.");
  }

  const token = getActiveToken();
  if (!token) {
    saveGoogleDocsConfig({
      lastSyncStatus: "error",
      lastSyncError: "Chưa kết nối hoặc phiên đăng nhập Google đã hết hạn.",
    });
    throw new Error("Chưa kết nối hoặc phiên đăng nhập Google đã hết hạn. Vui lòng bấm Kết nối lại.");
  }

  saveGoogleDocsConfig({ lastSyncStatus: "syncing", lastSyncError: undefined, lastSyncReason: reason });

  try {
    // 1. Read document to determine current endIndex
    const getRes = await fetch(`https://docs.googleapis.com/v1/documents/${encodeURIComponent(docId)}`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (getRes.status === 401) {
      disconnectGoogleDocs();
      throw new Error("Phiên đăng nhập Google đã hết hạn (401). Vui lòng kết nối lại.");
    }
    if (!getRes.ok) {
      const errBody = await getRes.text();
      throw new Error(`Không thể đọc Google Doc (${getRes.status}): ${errBody}`);
    }

    const docJson = (await getRes.json()) as {
      body?: { content?: Array<{ endIndex?: number }> };
    };
    const contentBlocks = docJson.body?.content || [];
    const lastEndIndex = contentBlocks.length > 0 ? contentBlocks[contentBlocks.length - 1].endIndex || 1 : 1;

    const payload = buildGoogleDocPayload(cfg.includeAssetsSpec, cfg.selectedAssetsFile);
    const requests: Array<Record<string, unknown>> = [];

    if (lastEndIndex > 2) {
      requests.push({
        deleteContentRange: {
          range: {
            startIndex: 1,
            endIndex: lastEndIndex - 1,
          },
        },
      });
    }

    requests.push({
      insertText: {
        location: { index: 1 },
        text: payload,
      },
    });

    // 2. Replace document content via batchUpdate
    const updateRes = await fetch(`https://docs.googleapis.com/v1/documents/${encodeURIComponent(docId)}:batchUpdate`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ requests }),
    });

    if (updateRes.status === 401) {
      disconnectGoogleDocs();
      throw new Error("Phiên đăng nhập Google đã hết hạn (401). Vui lòng kết nối lại.");
    }
    if (!updateRes.ok) {
      const errBody = await updateRes.text();
      throw new Error(`Lỗi ghi Google Doc (${updateRes.status}): ${errBody}`);
    }

    saveGoogleDocsConfig({
      lastSyncedAt: new Date().toLocaleString("vi-VN", { hour12: false }),
      lastSyncStatus: "success",
      lastSyncError: undefined,
      lastSyncReason: reason,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    saveGoogleDocsConfig({
      lastSyncStatus: "error",
      lastSyncError: message,
      lastSyncReason: reason,
    });
    throw err;
  }
}

/**
 * Notify listeners that project Environment or Character records changed.
 */
export function notifyRecordsChanged(reason: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("limbo-records-updated", { detail: { reason } }));
}

/**
 * Debounced real-time sync trigger used by the global listener.
 */
export function scheduleRealtimeGoogleDocsSync(reason: string): void {
  const cfg = loadGoogleDocsConfig();
  if (!cfg.autoSync || !isGoogleDocsConnected()) return;
  if (cfg.mode === "oauth" && !cfg.documentId) return;

  if (syncDebounceTimer) {
    clearTimeout(syncDebounceTimer);
  }
  syncDebounceTimer = setTimeout(() => {
    // In dual-doc Apps Script mode, real-time record updates only need to push Records to Doc #1
    const target = cfg.mode === "apps_script" && cfg.assetsWebhookUrl.trim() ? "records" : "all";
    syncToGoogleDocs(reason, target).catch((err) => {
      console.warn("[GoogleDocsSync] Auto-sync failed:", err);
    });
  }, 800);
}

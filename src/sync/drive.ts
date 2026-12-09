// Google sign-in (Google Identity Services) and a tiny Google Drive REST client.
// Scope drive.file: the app can only see files it created itself. Nothing else in Drive is visible to it.

const GIS_SRC = "https://accounts.google.com/gsi/client";
const SCOPES = "https://www.googleapis.com/auth/drive.file openid email profile";
const FOLDER_NAME = "Lean-Bulk Tracker";
const FILE_NAME = "lean-bulk-tracker-data.json";
const TOKEN_KEY = "lbt.google.token";
const USER_KEY = "lbt.google.user";

export const CLIENT_ID: string = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? "";
export const configured = () => CLIENT_ID.length > 0;

export interface GoogleUser { email: string; name?: string; picture?: string }
interface StoredToken { accessToken: string; expiresAt: number }

declare global {
  interface Window { google?: any } // eslint-disable-line @typescript-eslint/no-explicit-any
}

let gisLoading: Promise<void> | null = null;
function loadGis(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!gisLoading) {
    gisLoading = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = GIS_SRC; s.async = true; s.defer = true;
      s.onload = () => res();
      s.onerror = () => rej(new Error("Could not load Google sign-in. Check your connection."));
      document.head.appendChild(s);
    });
  }
  return gisLoading;
}

function readToken(): StoredToken | null {
  try { const t = JSON.parse(localStorage.getItem(TOKEN_KEY) ?? "null"); return t && t.expiresAt > Date.now() + 30_000 ? t : null; } catch { return null; }
}
export function storedUser(): GoogleUser | null {
  try { return JSON.parse(localStorage.getItem(USER_KEY) ?? "null"); } catch { return null; }
}
export function isSignedIn(): boolean { return storedUser() !== null; }

/**
 * Get an access token. interactive=false tries a silent refresh (works while the Google session cookie is alive);
 * interactive=true opens the Google popup.
 */
export async function getAccessToken(interactive: boolean): Promise<string> {
  const cached = readToken();
  if (cached) return cached.accessToken;
  if (!configured()) throw new Error("Google sign-in is not configured.");
  await loadGis();
  return new Promise<string>((res, rej) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPES,
      prompt: interactive ? "select_account consent" : "",
      ...(storedUser()?.email && !interactive ? { login_hint: storedUser()!.email } : {}),
      callback: (r: { access_token?: string; expires_in?: number; error?: string; scope?: string }) => {
        if (r.error || !r.access_token) return rej(new Error(r.error === "interaction_required" || !interactive ? "Sign in again to sync." : `Google sign-in failed: ${r.error}`));
        if (r.scope && !r.scope.includes("drive.file")) return rej(new Error("Drive permission was not granted. Sign in again and tick the Google Drive checkbox in the popup."));
        localStorage.setItem(TOKEN_KEY, JSON.stringify({ accessToken: r.access_token, expiresAt: Date.now() + (r.expires_in ?? 3600) * 1000 }));
        res(r.access_token);
      },
      error_callback: (e: { type?: string }) => rej(new Error(e?.type === "popup_closed" ? "Sign-in window was closed." : "Sign-in failed.")),
    });
    client.requestAccessToken();
  });
}

export async function signIn(): Promise<GoogleUser> {
  const token = await getAccessToken(true);
  const r = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) throw new Error("Could not read your Google profile.");
  const j = await r.json();
  const user: GoogleUser = { email: j.email, name: j.name, picture: j.picture };
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  return user;
}

export function signOut() {
  const t = readToken();
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem("lbt.drive.fileId");
  if (t && window.google?.accounts?.oauth2) try { window.google.accounts.oauth2.revoke(t.accessToken, () => {}); } catch { /* ignore */ }
}

// ---------- Drive ----------
const API = "https://www.googleapis.com/drive/v3";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3";

async function driveFetch(token: string, url: string, init: RequestInit = {}): Promise<Response> {
  const r = await fetch(url, { ...init, headers: { Authorization: `Bearer ${token}`, ...(init.headers ?? {}) } });
  if (r.status === 401) { localStorage.removeItem(TOKEN_KEY); throw new Error("Sign in again to sync."); }
  if (!r.ok) {
    let reason = "";
    try { const j = await r.json(); reason = j?.error?.message ?? j?.error?.errors?.[0]?.reason ?? ""; } catch { /* no body */ }
    if (r.status === 403 && /insufficient|scope|permission/i.test(reason)) {
      localStorage.removeItem(TOKEN_KEY);
      throw new Error("Drive permission was not granted. Tap Sync now and tick the Google Drive checkbox in the popup.");
    }
    if (r.status === 403 && /has not been used|is disabled|accessNotConfigured/i.test(reason)) {
      throw new Error("Google Drive API is not enabled for this project. Enable it in Google Cloud Console, then try again.");
    }
    throw new Error(`Google Drive error ${r.status}${reason ? `: ${reason}` : ""}.`);
  }
  return r;
}

async function findOrCreateFolder(token: string): Promise<string> {
  const q = encodeURIComponent(`name='${FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
  const found = await (await driveFetch(token, `${API}/files?q=${q}&fields=files(id)&spaces=drive`)).json();
  if (found.files?.[0]?.id) return found.files[0].id;
  const created = await (await driveFetch(token, `${API}/files?fields=id`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: FOLDER_NAME, mimeType: "application/vnd.google-apps.folder" }),
  })).json();
  return created.id;
}

export interface RemoteFile { id: string; modifiedTime: string }

export async function findDataFile(token: string): Promise<RemoteFile | null> {
  const cachedId = localStorage.getItem("lbt.drive.fileId");
  if (cachedId) {
    const r = await fetch(`${API}/files/${cachedId}?fields=id,modifiedTime,trashed`, { headers: { Authorization: `Bearer ${token}` } });
    if (r.ok) { const j = await r.json(); if (!j.trashed) return { id: j.id, modifiedTime: j.modifiedTime }; }
    localStorage.removeItem("lbt.drive.fileId");
  }
  const q = encodeURIComponent(`name='${FILE_NAME}' and trashed=false`);
  const found = await (await driveFetch(token, `${API}/files?q=${q}&fields=files(id,modifiedTime)&orderBy=modifiedTime desc`)).json();
  const f = found.files?.[0];
  if (!f) return null;
  localStorage.setItem("lbt.drive.fileId", f.id);
  return { id: f.id, modifiedTime: f.modifiedTime };
}

export async function downloadJson(token: string, fileId: string): Promise<unknown> {
  return (await driveFetch(token, `${API}/files/${fileId}?alt=media`)).json();
}

export async function uploadJson(token: string, fileId: string | null, data: unknown): Promise<string> {
  const body = JSON.stringify(data);
  if (fileId) {
    await driveFetch(token, `${UPLOAD}/files/${fileId}?uploadType=media`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body });
    return fileId;
  }
  const folderId = await findOrCreateFolder(token);
  const boundary = "lbt" + Math.random().toString(36).slice(2);
  const meta = JSON.stringify({ name: FILE_NAME, parents: [folderId], mimeType: "application/json" });
  const multipart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`;
  const r = await driveFetch(token, `${UPLOAD}/files?uploadType=multipart&fields=id`, {
    method: "POST", headers: { "Content-Type": `multipart/related; boundary=${boundary}` }, body: multipart,
  });
  const j = await r.json();
  localStorage.setItem("lbt.drive.fileId", j.id);
  return j.id;
}

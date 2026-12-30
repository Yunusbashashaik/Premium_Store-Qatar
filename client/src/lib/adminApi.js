import { publicWebsiteDesign } from "@shared/websiteDesign.js";



function trimSlash(value) {
  return String(value || "").replace(/\/$/, "");
}

function unique(list) {
  return [...new Set(list.filter((item) => item !== undefined && item !== null))];
}

function candidateBases() {
  const bases = [];
  if (typeof window !== "undefined") {
    const runtime = window.__GLOBALSTORE_CONFIG__?.apiUrl;
    if (runtime) bases.push(trimSlash(runtime));

    // Prefer the app base path (required for GitHub project Pages).
    const viteBase = trimSlash(import.meta.env.BASE_URL || "");
    if (viteBase && viteBase !== "/") {
      bases.push(trimSlash(`${window.location.origin}${viteBase.startsWith("/") ? viteBase : `/${viteBase}`}`));
    }

    const folder = trimSlash(window.location.pathname.replace(/\/[^/]*$/, ""));
    if (folder && folder !== "/") {
      bases.push(trimSlash(`${window.location.origin}${folder}`));
    }

    // Only probe site origin last; on project Pages this often 404s.
    bases.push(trimSlash(window.location.origin));
  }
  bases.push(trimSlash(import.meta.env.VITE_API_URL || ""));
  bases.push("");
  return unique(bases);
}

let resolvedBase;
let backendAvailable;

export function getApiBase() {
  if (resolvedBase !== undefined) return resolvedBase;
  if (typeof window !== "undefined") {
    const runtime = window.__GLOBALSTORE_CONFIG__?.apiUrl;
    if (runtime) return trimSlash(runtime);
  }
  return trimSlash(import.meta.env.VITE_API_URL || "");
}

export function apiUrl(path) {
  return `${getApiBase()}${path}`;
}

async function isLiveHealth(base) {
  try {
    const res = await fetch(`${trimSlash(base)}/api/health`, {
      method: "GET",
      // Static GitHub Pages has no API — fail fast, avoid noisy retries.
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    return Boolean(data && data.ok === true);
  } catch {
    return false;
  }
}

export async function discoverApiBase() {
  if (backendAvailable === true && resolvedBase !== undefined) return resolvedBase;
  for (const base of candidateBases()) {
    try {
      if (await isLiveHealth(base)) {
        resolvedBase = base;
        backendAvailable = true;
        return base;
      }
    } catch {
      /* try next */
    }
  }
  backendAvailable = false;
  return getApiBase();
}

export async function hasBackendApi() {
  if (backendAvailable === true) return true;
  await discoverApiBase();
  return Boolean(backendAvailable);
}

export function resetBackendAvailability() {
  backendAvailable = undefined;
  resolvedBase = undefined;
}

function networkError(err) {
  const message = String(err?.message || err || "");
  if (err?.status === 405) {
    return new Error(
      "The web host blocked /api (HTTP 405). The Node app is not the public site. In GoDaddy cPanel use Application Manager, startup file app.js, then npm install && npm run build.",
    );
  }
  if (
    err instanceof TypeError ||
    /failed to fetch|load failed|networkerror|network request failed/i.test(
      message,
    )
  ) {
    return new Error(
      "Cannot reach /api/health on this domain. Open https://YOUR-DOMAIN/api/health — it must show {\"ok\":true}. If it 404s, Node is not serving the website yet.",
    );
  }
  return err instanceof Error ? err : new Error(message || "Request failed");
}

async function requestJson(path, { method = "GET", body, token, formData } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined && !formData) {
    headers["Content-Type"] = "application/json";
  }

  let res;
  try {
    res = await fetch(apiUrl(path), {
      cache: "no-store",
      method,
      headers,
      body: formData || (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch (err) {
    throw networkError(err);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw networkError(err);
  }
  return data;
}

export async function adminLogin(username, password) {
  resetBackendAvailability();
  await discoverApiBase();
  try {
    const data = await requestJson("/api/admin/login", {
      method: "POST",
      body: { username, password },
    });
    backendAvailable = true;
    return data.token;
  } catch (err) {
    throw networkError(err);
  }
}

export async function adminValidateSession(token) {
  if (!token) return false;
  try {
    await requestJson("/api/admin/me", { token });
    return true;
  } catch {
    return false;
  }
}

export async function adminFetchServices(token) {
  const data = await requestJson("/api/admin/services", { token });
  return data.services;
}

export async function adminCreateService(token, payload, imageFile) {
  const formData = new FormData();
  formData.append("nameEn", payload.nameEn || "");
  formData.append("nameAr", payload.nameAr || payload.nameEn || "");
  formData.append("descriptionEn", payload.descriptionEn || "");
  formData.append("descriptionAr", payload.descriptionAr || "");
  formData.append("priceMonth", String(payload.prices?.month ?? ""));
  formData.append("priceYear", String(payload.prices?.year ?? ""));
  if (payload.outOfStock !== undefined) {
    formData.append("outOfStock", String(Boolean(payload.outOfStock)));
  }
  if (payload.popular !== undefined) formData.append("popular", String(Boolean(payload.popular)));
  if (payload.offerType !== undefined) {
    formData.append("offerType", payload.offerType || "none");
  }
  if (payload.offerExpiresAt !== undefined) {
    formData.append("offerExpiresAt", payload.offerExpiresAt || "");
  }
  if (imageFile) formData.append("image", imageFile);

  const data = await requestJson("/api/admin/services", {
    method: "POST",
    token,
    formData,
  });
  return data.service;
}

export async function adminSaveService(token, id, payload, imageFile) {
  if (imageFile) {
    const formData = new FormData();
    if (payload.nameEn !== undefined) formData.append("nameEn", payload.nameEn);
    if (payload.nameAr !== undefined) formData.append("nameAr", payload.nameAr);
    if (payload.descriptionEn !== undefined) {
      formData.append("descriptionEn", payload.descriptionEn);
    }
    if (payload.descriptionAr !== undefined) {
      formData.append("descriptionAr", payload.descriptionAr);
    }
    if (payload.prices?.month !== undefined) {
      formData.append("priceMonth", String(payload.prices.month));
    }
    if (payload.prices?.year !== undefined) {
      formData.append("priceYear", String(payload.prices.year));
    }
    if (payload.outOfStock !== undefined) {
      formData.append("outOfStock", String(Boolean(payload.outOfStock)));
    }
    if (payload.popular !== undefined) formData.append("popular", String(Boolean(payload.popular)));
  if (payload.offerType !== undefined) {
      formData.append("offerType", payload.offerType || "none");
    }
    if (payload.offerExpiresAt !== undefined) {
      formData.append("offerExpiresAt", payload.offerExpiresAt || "");
    }
    formData.append("image", imageFile);
    const data = await requestJson(`/api/admin/services/${id}`, {
      method: "PUT",
      token,
      formData,
    });
    return data.service;
  }

  const data = await requestJson(`/api/admin/services/${id}`, {
    method: "PUT",
    token,
    body: payload,
  });
  return data.service;
}

export async function adminDeleteService(token, id) {
  await requestJson(`/api/admin/services/${id}`, { method: "DELETE", token });
}

export function notifyServicesUpdated(services) {
  if (Array.isArray(services)) {
    rememberLiveServices(services);
  }
  window.dispatchEvent(
    new CustomEvent("gs:services-updated", {
      detail: Array.isArray(services) ? { services:initialCatalog } : undefined,
    }),
  );
}

export async function adminFetchSettings(token) {
  const data = await requestJson("/api/admin/settings", { token });
  return data.settings;
}

export async function adminUploadDesignAsset(token,file){
  const formData=new FormData();formData.append("image",file);
  const data=await requestJson("/api/admin/design-assets",{method:"POST",token,formData});
  if(typeof data.url!=="string"||!/^\/api\/design-assets\/[a-f0-9]{32}$/.test(data.url))throw new Error("Invalid design asset response");
  return data.url;
}

export async function adminSaveSettings(token, patch) {
  const data = await requestJson("/api/admin/settings", {
    method: "PUT",
    token,
    body: patch,
  });
  rememberLiveSettings(data.settings);
  window.dispatchEvent(new CustomEvent("gs:settings-updated", {detail:{...data.settings,websiteDesign:publicWebsiteDesign(data.settings.websiteDesign)}}));
  return data.settings;
}

export async function adminTranslate(token, text) {
  const data = await requestJson("/api/admin/translate", {
    method: "POST",
    token,
    body: { text },
  });
  return data.text;
}

export async function adminExportState(token) {
  return requestJson("/api/admin/state", { token });
}

export async function adminImportState(token, snapshot) {
  return requestJson("/api/admin/state", {
    method: "POST",
    token,
    body: snapshot,
  });
}

export async function adminSyncCatalog(token) {
  return requestJson("/api/admin/catalog/sync", {
    method: "POST",
    token,
  });
}

const LIVE_SETTINGS_KEY = "gs_live_settings";
const LIVE_SERVICES_KEY = "gs_live_services_v4";

export function forgetCachedServices() {
  try {
    localStorage.removeItem(LIVE_SERVICES_KEY);
    localStorage.removeItem("gs_live_services_v3");
    localStorage.removeItem("gs_live_services_v2");
    localStorage.removeItem("gs_live_services");
  } catch {
    /* private mode */
  }
}

function readLiveCache(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeLiveCache(key, value) {
  try{if(window.parent!==window&&new URLSearchParams(window.location.search).has("websiteThemePreview"))return;}catch{/* normal cache path */}
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota / private mode */
  }
}

export function getCachedPublicSettings() {
  const cached = readLiveCache(LIVE_SETTINGS_KEY);
  if (cached && typeof cached === "object") return cached;
  return null;
}

export function getCachedPublicServices() {
  const cached = readLiveCache(LIVE_SERVICES_KEY);
  if (Array.isArray(cached)) return cached;
  return [];
}

export function rememberLiveServices(services) {
  if (Array.isArray(services)) {
    initialCatalog=services.map(service => {
      if (service?.id && service.imageSrc?.startsWith("data:")) return {...service,imageSrc:apiUrl("/api/services/"+encodeURIComponent(service.id)+"/image")};
      return service;
    });
    writeLiveCache(LIVE_SERVICES_KEY, initialCatalog);
  }
}

let pendingCatalog;
export function fetchPublicServices() {
  if (!pendingCatalog) pendingCatalog = loadCatalog().finally(() => { pendingCatalog = null; });
  return pendingCatalog;
}
async function loadCatalog() {
  if (await hasBackendApi()) {
    try {
      const data = await requestJson("/api/services");
      if (Array.isArray(data.services)) {
        rememberLiveServices(data.services);
        return data.services;
      }
    } catch {
      /* use last live catalog */
    }
  }
  throw new Error("Catalog unavailable");
}

export function rememberLiveSettings(settings) {
  if (settings && typeof settings === "object") writeLiveCache(LIVE_SETTINGS_KEY, {...settings,websiteDesign:publicWebsiteDesign(settings.websiteDesign)});
}

export async function fetchPublicSettings() {
  if (await hasBackendApi()) {
    try {
      const data = await requestJson("/api/settings");
      if (data.settings) {
        writeLiveCache(LIVE_SETTINGS_KEY, {...data.settings,websiteDesign:publicWebsiteDesign(data.settings.websiteDesign)});
        return data.settings;
      }
    } catch {
      /* fall through */
    }
  }
  return readLiveCache(LIVE_SETTINGS_KEY);
}

// The server bootstrap keeps first paint current, without exposing any admin data.
let initialCatalog;
try { const value=JSON.parse(document.getElementById("initial-public-catalog")?.textContent || "null"); if (Array.isArray(value)) { initialCatalog=value; rememberLiveServices(value); } } catch { /* no server bootstrap */ }
export function cachedPublicServices() { return initialCatalog ?? getCachedPublicServices(); }
export const cachedPublicSettings = getCachedPublicSettings;
export async function adminDownloadCatalogBackup(token) {
  return new Blob([JSON.stringify(await adminExportState(token),null,2)], {type:"application/json"});
}
export async function adminUploadCatalogBackup(token,file) {
  const snapshot=JSON.parse(await file.text());
  if (!snapshot || !Array.isArray(snapshot.services) || !snapshot.settings || typeof snapshot.settings !== "object") throw new Error("Invalid admin-state.json catalog backup.");
  return adminImportState(token,snapshot);
}

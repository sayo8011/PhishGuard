importScripts("../shared/shared.js");
// === NAVEGACIÓN ===
const BLOCK_THRESHOLD = 50;

chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  // Solo la pestaña principal, no iframes
  if (details.frameId !== 0) return;

  await ensureFeed();
  const result = analyzeUrl(details.url);
    console.log("[PhishGuard]", details.url, JSON.stringify(result));

  if (getLevel(result.score, result.findings || []).cls !== "bad") return;

  const { allowed = [] } = await chrome.storage.session.get("allowed");
  const { trusted = [] } = await chrome.storage.local.get("trusted");
  if (allowed.includes(result.hostname) || trusted.includes(result.hostname)) return;

   const official = officialBrandFromFindings(result.findings);
  const params = new URLSearchParams({
    url: details.url,
    score: result.score,
    findings: JSON.stringify(result.findings),
  });
  if (official) params.set("brand", official.id);
    await logAlert(result.hostname, { cls: "bad", label: "Peligroso" }, result.reasons[0] || "Bloqueado");
  chrome.tabs.update(details.tabId, {
    url: chrome.runtime.getURL("warning/warning.html") + "?" + params.toString(),
  });
});

// === MENSAJES ===
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === "UPDATE_FEED") {
    updateFeed().then(() => sendResponse({ ok: true }));
    return true;
  }

  if (msg.type === "ALLOW_HOST") {
    chrome.storage.session.get("allowed").then(({ allowed = [] }) => {
      allowed.push(msg.hostname);
      chrome.storage.session.set({ allowed }).then(() => sendResponse({ ok: true }));
    });
    return true; // respuesta asíncrona
  }
});

// === FEED DE PHISHING ===
const FEED_URL = "https://raw.githubusercontent.com/openphish/public_feed/refs/heads/main/feed.txt";
const FEED_ALARM = "pg-feed";

async function updateFeed() {
  const { feedEnabled } = await chrome.storage.local.get("feedEnabled");
  if (!feedEnabled) return;
  try {
    const res = await fetch(FEED_URL, { cache: "no-cache" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const parsed = parseFeed(await res.text());
    if (parsed.urls.length === 0) throw new Error("la lista llegó vacía");
    await chrome.storage.local.set({
      feedUrls: parsed.urls,
      feedDomains: parsed.domains,
      feedUpdated: Date.now(),
      feedError: null
    });
  } catch (e) {
    await chrome.storage.local.set({ feedError: String((e && e.message) || e) });
  }
}

// Actualización cada 12 horas
chrome.alarms.get(FEED_ALARM).then((a) => {
  if (!a) chrome.alarms.create(FEED_ALARM, { periodInMinutes: 720 });
});
chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === FEED_ALARM) updateFeed();
});

// Al activar o desactivar desde Opciones
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes.feedEnabled) return;
  if (changes.feedEnabled.newValue) updateFeed();
  else chrome.storage.local.remove(["feedUrls", "feedDomains", "feedUpdated", "feedError"]);
});

// === SELLO DE SITIO OFICIAL ===
async function updateSeal(tabId, url) {
  try {
    const { myServices = [] } = await chrome.storage.local.get("myServices");
    const brand = officialBrandFor(url, myServices);
    if (brand) {
      await chrome.action.setBadgeText({ tabId, text: "✓" });
      await chrome.action.setBadgeBackgroundColor({ tabId, color: "#2e7d32" });
      await chrome.action.setTitle({ tabId, title: `PhishGuard: dirección oficial de ${brand.name}` });
    } else {
      await chrome.action.setBadgeText({ tabId, text: "" });
      await chrome.action.setTitle({ tabId, title: "PhishGuard" });
    }
  } catch {}
}

chrome.webNavigation.onCommitted.addListener((d) => {
  if (d.frameId === 0) updateSeal(d.tabId, d.url);
});


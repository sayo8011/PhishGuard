// === MARCAS Y TYPOSQUATTING ===
// Cada marca: nombre, palabras con las que se anuncia y sus dominios oficiales.
// OJO: verifica cada dominio antes de darlo por bueno; una lista mala da falsos positivos.
const BRANDS = [
  { name: "Bancolombia", keywords: ["bancolombia"], domains: ["bancolombia.com", "grupobancolombia.com", "bancolombia.com.co"] },
  { name: "Nequi", keywords: ["nequi"], domains: ["nequi.com", "nequi.com.co"] },
  { name: "Davivienda", keywords: ["davivienda"], domains: ["davivienda.com"] },
  { name: "Daviplata", keywords: ["daviplata"], domains: ["daviplata.com"] },
  { name: "Mercado Libre", keywords: ["mercado libre", "mercadolibre"], domains: ["mercadolibre.com", "mercadolibre.com.co", "mercadolibre.com.mx", "mercadolibre.com.ar"] },
  { name: "Mercado Pago", keywords: ["mercado pago", "mercadopago"], domains: ["mercadopago.com", "mercadopago.com.co", "mercadopago.com.mx", "mercadopago.com.ar"] },
  { name: "Servientrega", keywords: ["servientrega"], domains: ["servientrega.com"] },
  { name: "Interrapidísimo", keywords: ["interrapidisimo", "inter rapidísimo"], domains: ["interrapidisimo.com"] },
  { name: "BBVA", keywords: ["bbva"], domains: ["bbva.com", "bbva.com.co", "bbva.mx", "bbvanet.com.co"] },
  { name: "Banorte", keywords: ["banorte"], domains: ["banorte.com"] },
  { name: "Nubank", keywords: ["nubank"], domains: ["nubank.com.br", "nu.com.mx"] },
  { name: "la DIAN", keywords: ["dirección de impuestos y aduanas"], domains: ["dian.gov.co"] },
  { name: "el SAT", keywords: ["servicio de administración tributaria"], domains: ["sat.gob.mx"] },
  { name: "PayPal", keywords: ["paypal"], domains: ["paypal.com"] },
  { name: "Google", keywords: ["google"], domains: ["google.com"] },
  { name: "Microsoft", keywords: ["microsoft"], domains: ["microsoft.com", "outlook.com", "live.com"] },
  { name: "Facebook", keywords: ["facebook"], domains: ["facebook.com"] },
  { name: "Instagram", keywords: ["instagram"], domains: ["instagram.com"] },
  { name: "WhatsApp", keywords: ["whatsapp"], domains: ["whatsapp.com"] },
  { name: "Amazon", keywords: ["amazon"], domains: ["amazon.com"] },
  { name: "Netflix", keywords: ["netflix"], domains: ["netflix.com"] },
  { name: "Apple", keywords: ["apple id"], domains: ["apple.com"] },
  { name: "GitHub", keywords: ["github"], domains: ["github.com"] },
  { name: "LinkedIn", keywords: ["linkedin"], domains: ["linkedin.com"] },
  { name: "YouTube", keywords: ["youtube"], domains: ["youtube.com"] },
  { name: "Twitter", keywords: ["twitter"], domains: ["twitter.com"] }
];

// === SELLO DE SITIO OFICIAL ===
// Solo marcas de login/pago (donde nadie más puede publicar contenido).
// verified: true SOLO después de comprobar el dominio a mano desde la app o el sitio oficial.
const SEAL_BRANDS = [
  { id: "bancolombia", name: "Bancolombia", domains: ["bancolombia.com"], verified: true },
  { id: "nequi", name: "Nequi", domains: ["nequi.com.co", "nequi.com"], verified: true },
  { id: "davivienda", name: "Davivienda", domains: ["davivienda.com", "transacciones.davivienda.com"], verified: true },
  { id: "daviplata", name: "Daviplata", domains: ["daviplata.com"], verified: true },
  { id: "bancodebogota", name: "Banco de Bogotá", domains: ["bancodebogota.co"], verified: true },
  { id: "bbva", name: "BBVA Colombia", domains: ["bbvanet.com.co"], verified: true },
   { id: "dian", name: "DIAN", domains: ["dian.gov.co"], verified: true },
  { id: "bancopopular", name: "Banco Popular", domains: ["bancopopular.com.co"], verified: true },
  { id: "bancodeoccidente", name: "Banco de Occidente", domains: ["bancodeoccidente.com.co"], verified: true },
  { id: "cajasocial", name: "Banco Caja Social", domains: ["bancocajasocial.com"], verified: true },
  { id: "scotiabank", name: "Scotiabank Colpatria", domains: ["scotiabankcolpatria.com"], verified: true },
  { id: "avvillas", name: "Banco AV Villas", domains: ["avvillas.com.co"], verified: true },
   // Movii no tiene banca web para personas, solo app móvil. No aplica sello.
  { id: "colpensiones", name: "Colpensiones", domains: ["colpensiones.gov.co"], verified: true },
  { id: "registraduria", name: "Registraduría", domains: ["registraduria.gov.co"], verified: true }
];
// Los dominios del sello también cuentan como oficiales para el resto de reglas
const LEGIT_DOMAINS = [
  ...BRANDS.flatMap((b) => b.domains),
  ...SEAL_BRANDS.flatMap((b) => b.domains)
];

function officialBrandFor(rawUrl, services) {
  let u;
  try { u = new URL(rawUrl); } catch { return null; }
  if (u.protocol !== "https:") return null;
  const base = getBaseDomain(u.hostname.toLowerCase());
  return SEAL_BRANDS.find((b) =>
    b.verified &&
    b.domains.includes(base) &&
    (!services || services.length === 0 || services.includes(b.id))
  ) || null;
}

function getBaseDomain(host) {
  const parts = host.split(".");
  // Simplificado: toma los últimos 2 (o 3 si es .com.co, .com.mx, etc.)
  if (parts.length >= 3 && parts[parts.length - 2].length <= 3) {
    return parts.slice(-3).join(".");
  }
  return parts.slice(-2).join(".");
}

// Dominios de infraestructura real que contienen el nombre de una marca sin ser suplantación
const KNOWN_INFRA = [
  "microsoftonline.com", "githubusercontent.com", "github.io", "googleapis.com",
  "googleusercontent.com", "gstatic.com", "amazonaws.com", "cdninstagram.com", "fbcdn.net"
];

function checkTyposquatting(host) {
  const base = getBaseDomain(host);
  for (const legit of LEGIT_DOMAINS) {
    if (base === legit) return null; // es el legítimo
  }
  if (KNOWN_INFRA.includes(base)) return null;
  for (const legit of LEGIT_DOMAINS) {
    const dist = levenshtein(base, legit);
    if (dist > 0 && dist <= 2) return legit;
  }

  // Marca dentro del dominio (paypal-login.com, bancolombia-seguro.com)
  // Normaliza leetspeak: 1->l, 0->o, 3->e, 5->s
  const name = base.split(".")[0].replace(/1/g, "l").replace(/0/g, "o").replace(/3/g, "e").replace(/5/g, "s");
  for (const legit of LEGIT_DOMAINS) {
    const brand = legit.split(".")[0];
    if (brand.length >= 5 && name.includes(brand)) return legit;
  }
  return null;
}

function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
}

// === MOTOR DE REGLAS ===
// Cada regla: { id, category, weight, message, advice, test(ctx) }
// test devuelve false, o un valor (true o un detalle) si la regla se activa.
// message puede ser texto o función(detalle).
function runRules(rules, ctx) {
  let score = 0;
  const reasons = [];
  const findings = [];
  for (const rule of rules) {
    let detail;
    try { detail = rule.test(ctx); } catch { detail = false; }
    if (!detail) continue;
    const message = typeof rule.message === "function" ? rule.message(detail) : rule.message;
    score += rule.weight;
    reasons.push(message);
    findings.push({
      id: rule.id,
      category: rule.category,
      weight: rule.weight,
      message,
      advice: rule.advice,
          strong: !!rule.strong,
      brandDomain: rule.brand ? detail : undefined
    });
  }
  return { score, reasons, findings };
}

// === FEED DE PHISHING CONOCIDO ===
let FEED = null; // { urls: Set, domains: Set }

function feedKey(u) {
  return u.hostname.toLowerCase() + u.pathname.replace(/\/+$/, "");
}

function parseFeed(text) {
  const urls = new Set();
  const domains = new Set();
  for (const line of text.split(/\r?\n/)) {
    const s = line.trim();
    if (!s) continue;
    try {
      const u = new URL(s);
      if (!["http:", "https:"].includes(u.protocol)) continue;
      urls.add(feedKey(u));
      // Si el feed lista la raíz del dominio, se marca el dominio completo
      if (u.pathname === "/" || u.pathname === "") domains.add(u.hostname.toLowerCase());
    } catch {}
  }
  return { urls: [...urls], domains: [...domains] };
}

async function ensureFeed() {
  if (FEED) return;
  const s = await chrome.storage.local.get(["feedEnabled", "feedUrls", "feedDomains"]);
  FEED = s.feedEnabled
    ? { urls: new Set(s.feedUrls || []), domains: new Set(s.feedDomains || []) }
    : { urls: new Set(), domains: new Set() };
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && (changes.feedUrls || changes.feedDomains || changes.feedEnabled)) FEED = null;
});

function inFeed(rawUrl) {
  if (!FEED) return false;
  try {
    const u = new URL(rawUrl);
    return FEED.domains.has(u.hostname.toLowerCase()) || FEED.urls.has(feedKey(u));
  } catch {
    return false;
  }
}

// === REGLAS DE URL ===
const SUSPICIOUS_TLDS = [".xyz", ".top", ".click", ".gq", ".tk", ".ml", ".cf", ".work", ".zip", ".rest"];

const URL_RULES = [
  {
    id: "lista_phishing", category: "lista", weight: 100, strong: true,
    message: "Esta dirección está en una lista de phishing reportado",
    advice: "Otras personas ya la reportaron como estafa. No ingreses ningún dato.",
    test: (c) => inFeed(c.raw)
  },
  {
    id: "sin_https", category: "conexion", weight: 15,
    message: "Sin HTTPS",
    advice: "No escribas contraseñas ni datos personales en este sitio.",
    test: (c) => c.url.protocol === "http:"
  },
  {
    id: "ip_en_url", category: "url", weight: 40,
    message: "Usa una IP en lugar de dominio",
    advice: "Los sitios reales usan un nombre, no números.",
    test: (c) => /^\d{1,3}(\.\d{1,3}){3}$/.test(c.host)
  },
  {
    id: "punycode", category: "url", weight: 35,
    message: "Dominio con punycode (posible homógrafo)",
    advice: "La dirección puede usar letras que se ven iguales a otras.",
    test: (c) => c.host.includes("xn--")
  },
  {
    id: "arroba", category: "url", weight: 30,
    message: "Contiene '@' en la URL",
    advice: "Lo que hay antes del @ es un disfraz; el destino real es lo que viene después.",
    test: (c) => c.raw.includes("@")
  },
  {
    id: "subdominios", category: "url", weight: 20,
    message: "Demasiados subdominios",
    advice: "Mira el final de la dirección, ahí está el dominio verdadero.",
    test: (c) => c.host.split(".").length > 4
  },
  {
    id: "guiones", category: "url", weight: 15,
    message: "Demasiados guiones en el dominio",
    advice: "Las direcciones largas con guiones suelen ser falsas.",
    test: (c) => (c.host.match(/-/g) || []).length >= 3
  },
  {
    id: "tld_sospechoso", category: "url", weight: 20,
    message: "TLD sospechoso",
    advice: "Esta terminación de dominio se usa mucho en estafas.",
    test: (c) => SUSPICIOUS_TLDS.some((tld) => c.host.endsWith(tld))
  },
  {
         id: "imita_marca", category: "marca", weight: 50, strong: true, brand: true,
    message: (legit) => `Parecido a ${legit} (posible suplantación)`,
    advice: "Entra escribiendo tú mismo la dirección oficial.",
    test: (c) => checkTyposquatting(c.host)
  }
];

// === ANÁLISIS DE URL ===
function analyzeUrl(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    return { score: 0, reasons: [], findings: [] };
  }

  // Ignorar páginas internas del navegador
  if (!["http:", "https:"].includes(url.protocol)) {
    return { score: 0, reasons: [], findings: [] };
  }

  const result = runRules(URL_RULES, { raw: rawUrl, url, host: url.hostname.toLowerCase() });
  result.hostname = url.hostname;
  return result;
}

// === NIVEL DE RIESGO ===
// Rojo solo si hay 2+ categorías de señales distintas o una señal fuerte.
function getLevel(score, findings) {
  const categories = new Set(findings.map((f) => f.category));
  const strong = findings.some((f) => f.strong);
  if (score >= 50 && (categories.size >= 2 || strong)) {
    return { cls: "bad", label: "Peligroso", icon: "×", action: "No ingreses contraseñas ni datos en esta página." };
  }
  if (score >= 20) {
    return { cls: "warn", label: "Revisa con cuidado", icon: "!", action: "Mira con calma antes de ingresar datos." };
  }
  return { cls: "ok", label: "Seguro", icon: "✓", action: "No encontramos señales de riesgo." };
}

// === IR AL SITIO OFICIAL ===
function officialBrandFromFindings(findings) {
  for (const f of findings || []) {
    if (!f.brandDomain) continue;
    const b = SEAL_BRANDS.find((x) => x.verified && x.domains.includes(f.brandDomain));
    if (b) return b;
  }
  return null;
}

function officialHome(brand) {
  return "https://www." + brand.domains[0];
}

// === EDAD DEL DOMINIO (RDAP) ===
async function getRdapServer(tld) {
  const now = Date.now();
  let { rdapMap, rdapMapTime } = await chrome.storage.local.get(["rdapMap", "rdapMapTime"]);
  if (!rdapMap || !rdapMapTime || now - rdapMapTime > 30 * 24 * 3600 * 1000) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 5000);
      const res = await fetch("https://data.iana.org/rdap/dns.json", { signal: ctrl.signal });
      clearTimeout(t);
      const data = await res.json();
      rdapMap = data.services; // [[["com","net"],["https://..."]], ...]
      await chrome.storage.local.set({ rdapMap, rdapMapTime: now });
    } catch {
      return null;
    }
  }
  const entry = (rdapMap || []).find(([tlds]) => tlds.includes(tld));
  return entry ? entry[1][0] : null;
}

// El servidor RDAP de .co no responde de forma confiable, así que no se consulta.
const RDAP_SKIP_TLD = ["co"];

async function checkDomainAge(hostname) {
  const base = getBaseDomain(hostname);
  const tld = base.split(".").pop();
  if (RDAP_SKIP_TLD.includes(tld)) return null;
  const server = await getRdapServer(tld);
  if (!server) return null;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    const url = server.replace(/\/+$/, "") + "/domain/" + base;
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return null;
    const data = await res.json();
    const ev = (data.events || []).find((e) => e.eventAction === "registration");
    if (!ev || !ev.eventDate) return null;
    const days = Math.floor((Date.now() - new Date(ev.eventDate).getTime()) / 86400000);
    return days >= 0 ? days : null;
  } catch {
    return null;
  }
}

function brandNameForDomain(domain) {
  const all = [...BRANDS, ...SEAL_BRANDS];
  const b = all.find((x) => x.domains.includes(domain));
  return b ? b.name : null;
}

// === TEMA (claro/oscuro) ===
async function applyTheme() {
  const { theme = "light" } = await chrome.storage.local.get("theme");
  document.documentElement.setAttribute("data-theme", theme);
  return theme;
}

// === LEER TEMA (sin tocar el documento, para usar dentro de otras páginas) ===
async function getThemePreference() {
  const { theme = "light" } = await chrome.storage.local.get("theme");
  return theme;
}

// === HISTORIAL DE ALERTAS ===
async function logAlert(hostname, level, message) {
  if (level.cls === "ok") return; // solo se registra lo que generó alerta
  const { alertHistory = [] } = await chrome.storage.local.get("alertHistory");
  alertHistory.unshift({ hostname, cls: level.cls, label: level.label, message, time: Date.now() });
  await chrome.storage.local.set({ alertHistory: alertHistory.slice(0, 100) });
}
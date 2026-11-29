// === ANÁLISIS DE LA PÁGINA ===
function analyzePage() {
  const findings = [];
   const add = (category, weight, strong, message, advice, brandDomain) =>
    findings.push({ category, weight, strong, message, advice, brandDomain });
  if (document.querySelectorAll('input[type="password"]').length === 0) {
    return { score: 0, reasons: [], findings };
  }

  const pageBase = getBaseDomain(location.hostname.toLowerCase());
  const text = document.body ? document.body.innerText : "";

  // 1. Formulario con contraseña que envía a otro dominio
  document.querySelectorAll("form").forEach((form) => {
    if (!form.querySelector('input[type="password"]')) return;
    const action = form.getAttribute("action");
    if (!action) return; // sin action = se envía a la misma página
    try {
      const target = new URL(action, location.href);
      if (!["http:", "https:"].includes(target.protocol)) return;
      if (getBaseDomain(target.hostname.toLowerCase()) !== pageBase) {
        add("formulario", 50, true,
          `El formulario envía la contraseña a otro dominio (${target.hostname})`,
          "Tu clave iría a un sitio distinto al que ves. No la escribas.");
      }
    } catch {}
  });

  // 2. Texto de urgencia
  const urgency = /(su cuenta (ha sido|será|sera) (suspendid|bloquead|limitad)|verifi(que|ca) (su|tu) (cuenta|identidad)|acci[oó]n inmediata|account (has been|will be) (suspended|locked|limited)|verify your (account|identity)|urgent action)/i;
  if (urgency.test(text)) {
    add("urgencia", 20, false,
      "Texto de urgencia típico de phishing",
      "Los estafadores te presionan para que actúes sin pensar. Verifica por otro canal.");
  }

  // 3. Dice ser una marca, pero el dominio no es el oficial
  if (!LEGIT_DOMAINS.includes(pageBase)) {
    const title = (document.title || "").toLowerCase();
    const alts = [...document.querySelectorAll("img[alt]")].map((i) => i.alt.toLowerCase()).join(" ");
    const seen = title + " " + alts + " " + text.slice(0, 2000).toLowerCase();
    for (const b of BRANDS) {
      if (b.keywords.some((k) => seen.includes(k))) {
        add("marca", 60, true,
          `Esta página dice ser ${b.name}, pero su dirección (${pageBase}) no es de ${b.name}.`,
                    `Entra a ${b.name} escribiendo tú mismo su dirección oficial.`,
          b.domains[0]);
        break;
      }
    }
  }

  const score = findings.reduce((s, f) => s + f.weight, 0);
  return { score, reasons: findings.map((f) => f.message), findings };
}

// === BANNER DENTRO DE LA PÁGINA ===
function showBanner(result, theme) {
  const dark = theme === "dark";
  const bg = dark ? "#3a1020" : "#E5484D";
  const host = document.createElement("div");
  const shadow = host.attachShadow({ mode: "closed" });
  shadow.innerHTML = `
    <style>
      .bar { position: fixed; top: 0; left: 0; right: 0; z-index: 2147483647;
             background: ${bg}; color: #fff; font: 14px Arial, sans-serif;
             padding: 10px 16px; display: flex; align-items: center; gap: 12px; }
      .txt { flex: 1; display: flex; align-items: center; gap: 10px; }
      img { height: 22px; width: auto; object-fit: contain; }
      button { background: #fff; color: ${bg}; border: 0; border-radius: 4px;
               padding: 6px 12px; cursor: pointer; font-weight: bold; }
    </style>
    <div class="bar">
      <div class="txt"><img src="${chrome.runtime.getURL("icons/logo-mark.png")}" alt=""><span></span></div>
      <button class="go" hidden></button>
      <button class="close">Cerrar</button>
    </div>`;
  shadow.querySelector(".txt span").textContent =
    "PhishGuard: revisa antes de continuar. " + result.reasons.join(" · ");
  shadow.querySelector(".close").addEventListener("click", () => host.remove());
  if (result.official) {
    const go = shadow.querySelector(".go");
    go.textContent = "Ir al sitio oficial de " + result.official.name;
    go.hidden = false;
    go.addEventListener("click", () => { location.href = officialHome(result.official); });
  }
  document.documentElement.appendChild(host);
}
// === EDAD DEL DOMINIO ===
async function checkAgeFinding() {
  if (document.querySelectorAll('input[type="password"]').length === 0) return null;
  const { ageEnabled } = await chrome.storage.local.get("ageEnabled");
  if (!ageEnabled) return null;
  const pageBase = getBaseDomain(location.hostname.toLowerCase());
  if (LEGIT_DOMAINS.includes(pageBase)) return null;
  const days = await checkDomainAge(location.hostname);
  if (days === null || days >= 60) return null;
  return {
    category: "edad", weight: 40, strong: false,
    message: `Este sitio se registró hace ${days} día${days === 1 ? "" : "s"}`,
    advice: "Los sitios de estafa suelen ser nuevos. Desconfía si te pide datos o claves."
  };
}

// === EJECUCIÓN ===
(async () => {
  const { trusted = [] } = await chrome.storage.local.get("trusted");
  if (trusted.includes(location.hostname)) return;

  const pageResult = analyzePage();
  const urlResult = analyzeUrl(location.href);
  const level = getLevel(
    urlResult.score + pageResult.score,
    [...urlResult.findings, ...pageResult.findings]
  );
  if (level.cls !== "ok") {
    const allReasons = [...urlResult.reasons, ...pageResult.reasons];
    await logAlert(location.hostname, level, allReasons[0] || level.label);
  }
  if (level.cls === "bad") {
    const allFindings = [...urlResult.findings, ...pageResult.findings];
    const theme = await getThemePreference();
    showBanner({
      reasons: [...urlResult.reasons, ...pageResult.reasons],
      official: officialBrandFromFindings(allFindings)
    }, theme);
  }
})();
// === RESPONDER AL POPUP ===
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "GET_PAGE_RESULT") {
    (async () => {
      const result = analyzePage();
      const ageFinding = await checkAgeFinding();
      if (ageFinding) {
        result.findings.push(ageFinding);
        result.reasons.push(ageFinding.message);
        result.score += ageFinding.weight;
      }
      sendResponse(result);
    })();
    return true; // respuesta asíncrona
  }
});
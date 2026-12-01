// === CONFIG ===
const SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "cutt.ly", "ow.ly", "rebrand.ly"];

// === ANÁLISIS DE UN LINK ===
// === ANÁLISIS DE UN LINK ===
function analyzeLink(a) {
  let target;
  try { target = new URL(a.href); } catch { return null; }

  const findings = [];
  const shown = a.textContent.trim();

  // 0. El texto visible usa caracteres que ocultan o invierten su contenido
  if (/[\u202a-\u202e\u2066-\u2069]/.test(shown)) {
    findings.push({
      category: "enlace", weight: 60, strong: true,
      message: "El texto del enlace usa caracteres que pueden ocultar su contenido real",
      advice: "No hagas clic. El texto visible puede no coincidir con lo que realmente dice."
    });
  }

  // 1. El enlace ejecuta código o incrusta una página en vez de llevar a una dirección
  if (target.protocol === "javascript:") {
    findings.push({
      category: "enlace", weight: 70, strong: true,
      message: "El enlace ejecuta código en vez de llevarte a una dirección",
      advice: "No hagas clic. Esto puede ejecutar una acción oculta sin mostrarte a dónde vas."
    });
  } else if (target.protocol === "data:") {
    findings.push({
      category: "enlace", weight: 70, strong: true,
      message: "El enlace no lleva a una dirección real, sino a una página incrustada",
      advice: "Puede mostrar un formulario falso sin salir de este correo. No ingreses datos."
    });
  }

  if (!["http:", "https:"].includes(target.protocol)) {
    if (findings.length === 0) return null; // mailto:, tel:, etc. sin nada sospechoso
    const score = findings.reduce((s, f) => s + f.weight, 0);
    return { score, findings, reasons: findings.map((f) => f.message), level: getLevel(score, findings) };
  }

  const realBase = getBaseDomain(target.hostname.toLowerCase());

  // 2. El texto visible parece un dominio y no coincide con el destino real
  const m = shown.match(/^(?:https?:\/\/)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)/i);
  if (m) {
    const shownBase = getBaseDomain(m[1].toLowerCase());
    if (shownBase !== realBase) {
      findings.push({
        category: "enlace", weight: 60, strong: false,
        message: `El texto dice ${shownBase} pero el enlace lleva a ${realBase}`,
        advice: "No hagas clic. Entra escribiendo tú mismo la dirección."
      });
    }
  }

  // 3. Acortador de links
  if (SHORTENERS.includes(realBase)) {
    findings.push({
      category: "enlace", weight: 25, strong: false,
      message: "Enlace acortado: oculta el destino real",
      advice: "No puedes ver a dónde lleva antes de abrirlo."
    });
  }

  // 4. El enlace esconde otra dirección distinta dentro de sus propios parámetros
  try {
    for (const val of target.searchParams.values()) {
      const decoded = decodeURIComponent(val);
      if (/^https?:\/\//i.test(decoded)) {
        const hiddenHost = getBaseDomain(new URL(decoded).hostname.toLowerCase());
        if (hiddenHost !== realBase && !LEGIT_DOMAINS.includes(realBase)) {
          findings.push({
            category: "enlace", weight: 30, strong: false,
            message: `El enlace esconde otra dirección dentro (${hiddenHost})`,
            advice: "El destino final puede ser distinto al que ves. Verifica antes de continuar."
          });
          break;
        }
      }
    }
  } catch {}

  // 5. Señales de URL (typosquatting, IP, punycode, etc.)
  findings.push(...analyzeUrl(a.href).findings);

  const score = findings.reduce((s, f) => s + f.weight, 0);
  return {
    score,
    findings,
    reasons: findings.map((f) => f.message),
    level: getLevel(score, findings)
  };
}

// === ANÁLISIS DEL REMITENTE ===
function analyzeSender(msgRoot) {
  const el = msgRoot && msgRoot.querySelector("span.gD[email]");
  if (!el) return { score: 0, reasons: [] };

  const email = el.getAttribute("email").toLowerCase();
  const name = (el.getAttribute("name") || "").toLowerCase();
  const domain = email.split("@")[1] || "";
  const base = getBaseDomain(domain);
  let score = 0;
  const reasons = [];

  // 1. Dominio del remitente parecido a una marca conocida
  const typo = checkTyposquatting(domain);
  if (typo) {
    score += 50;
    reasons.push(`El remitente (${base}) imita a ${typo}`);
  }

  // 2. El nombre dice ser una marca, pero el correo es de otro dominio
  for (const legit of LEGIT_DOMAINS) {
    const brand = legit.split(".")[0];
    if (brand.length >= 5 && name.includes(brand) && base !== legit) {
      score += 50;
      reasons.push(`El nombre dice "${brand}" pero el correo viene de ${base}`);
      break;
    }
  }

  return { score, reasons };
}

// === ADJUNTOS ===
const EXEC_EXT = ["exe", "scr", "bat", "cmd", "com", "pif", "msi", "js", "jse", "vbs", "vbe", "wsf", "ps1", "lnk", "hta", "jar", "dll", "reg"];
const MACRO_EXT = ["docm", "xlsm", "pptm", "dotm", "xlsb"];
const DISK_EXT = ["iso", "img", "vhd", "vhdx"];
const WEBPAGE_EXT = ["html", "htm", "svg"];
const ARCHIVE_EXT = ["zip", "rar", "7z", "gz", "tar", "ace"];
const DOC_EXT = ["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "jpg", "jpeg", "png", "txt", "mp3", "mp4"];

function getAttachmentNames(root) {
  if (!root) return [];
  const names = new Set();
  // Gmail guarda "tipo:nombre:url" en el atributo download_url
  root.querySelectorAll("[download_url]").forEach((el) => {
    const parts = (el.getAttribute("download_url") || "").split(":");
    if (parts.length >= 3 && parts[1]) names.add(parts[1]);
  });
  root.querySelectorAll("span.aV3").forEach((el) => {
    const t = el.textContent.trim();
    if (t) names.add(t);
  });
  return [...names];
}

function analyzeAttachment(name) {
  const findings = [];
  const add = (weight, strong, message, advice) =>
    findings.push({ category: "adjunto", weight, strong, message, advice });

  const parts = name.toLowerCase().trim().split(".");
  const ext = parts.length > 1 ? parts.pop().trim() : "";
  const prevExt = parts.length > 1 ? parts[parts.length - 1].trim() : "";

  if (/[\u202e\u202d]/.test(name)) {
    add(80, true, "tiene caracteres ocultos que disfrazan su extensión real", "No lo abras.");
  }

  if (EXEC_EXT.includes(ext) && DOC_EXT.includes(prevExt)) {
    add(80, true, `parece un .${prevExt}, pero en realidad es un .${ext}`, "Es un programa disfrazado de documento. No lo abras.");
  } else if (EXEC_EXT.includes(ext)) {
    add(70, true, `es un programa o script (.${ext})`, "Los documentos de verdad no son programas. No lo abras.");
  } else if (MACRO_EXT.includes(ext)) {
    add(40, false, `es un documento con macros (.${ext})`, "Las macros pueden instalar virus. No actives el contenido si no esperabas este archivo.");
  } else if (DISK_EXT.includes(ext)) {
    add(40, false, `es una imagen de disco (.${ext})`, "Se usa para esconder programas. Ábrelo solo si lo esperabas.");
  } else if (WEBPAGE_EXT.includes(ext)) {
    add(35, false, `es una página web (.${ext}) en vez de un documento`, "Puede ser un formulario falso que roba datos. No escribas claves ahí.");
  } else if (ARCHIVE_EXT.includes(ext)) {
    add(20, false, `es un archivo comprimido (.${ext})`, "Puede esconder programas. Confirma con el remitente antes de abrirlo.");
  }

  const score = findings.reduce((s, f) => s + f.weight, 0);
  return { score, findings, level: getLevel(score, findings) };
}

// === BANNER DENTRO DEL CORREO ===
// === BANNER DENTRO DEL CORREO ===
function makeBanner(reasons, isBad, theme) {
  const dark = theme === "dark";
  const bg = isBad ? (dark ? "#3a1020" : "#E5484D") : (dark ? "#3a2a10" : "#F2994A");
  const div = document.createElement("div");
  div.style.cssText =
    `background:${bg};color:#fff;font:14px Arial,sans-serif;padding:10px 14px;` +
    "border-radius:6px;margin-bottom:10px;display:flex;gap:10px;align-items:flex-start;";
  const icon = document.createElement("img");
icon.src = chrome.runtime.getURL("icons/logo-mark.png");
  icon.style.cssText = "height:22px;width:auto;object-fit:contain;flex:none;margin-top:2px";
  const text = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = isBad ? "PhishGuard: correo sospechoso" : "PhishGuard: revisa con cuidado";
  text.appendChild(title);
  const ul = document.createElement("ul");
  ul.style.margin = "6px 0 0";
  reasons.forEach((r) => {
    const li = document.createElement("li");
    li.textContent = r;
    ul.appendChild(li);
  });
  text.appendChild(ul);
  div.append(icon, text);
  return div;
}

// === ESCANEO DE UN CORREO ===
function scanMessage(msgRoot) {
  const body = msgRoot.querySelector("div.a3s");
  const names = getAttachmentNames(msgRoot);
  if (!body && names.length === 0) return; // el correo aún no terminó de cargar
  if (msgRoot.dataset.pgDone) return;
  msgRoot.dataset.pgDone = "1";
  const sender = analyzeSender(msgRoot);
  let isBad = sender.score >= 50;
  const allReasons = [...sender.reasons];

  (body ? body.querySelectorAll("a[href]") : []).forEach((a) => {
    const res = analyzeLink(a);
    if (!res || res.level.cls === "ok") return;

    a.style.outline = "2px solid #b71c1c";
    a.title = "PhishGuard: " + res.reasons.join(" · ");
    if (res.level.cls === "bad") isBad = true;
    res.reasons.forEach((r) => { if (!allReasons.includes(r)) allReasons.push(r); });

    // Confirmación antes de abrir un link peligroso
       if (res.level.cls === "bad") {
      a.addEventListener("click", (e) => {
        if (!confirm("PhishGuard: este enlace es sospechoso.\n\n" + res.reasons.join("\n") + "\n\n¿Abrirlo de todos modos?")) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);
    }
  });

  // Adjuntos
    names.forEach((name) => {
    const res = analyzeAttachment(name);
    if (res.findings.length === 0) return;
    if (res.level.cls === "bad") isBad = true;
    res.findings.forEach((f) => {
      const msg = `Adjunto "${name}": ${f.message}. ${f.advice}`;
      if (!allReasons.includes(msg)) allReasons.push(msg);
    });
  });

   if (allReasons.length > 0) {
    getThemePreference().then((theme) => {
      (body || msgRoot).prepend(makeBanner(allReasons, isBad, theme));
    });
  }
}

// === OBSERVAR GMAIL (es una SPA, el contenido cambia sin recargar) ===
let timer;
const observer = new MutationObserver(() => {
  clearTimeout(timer);
   timer = setTimeout(async () => {
    await ensureFeed();
       document.querySelectorAll("div.adn").forEach(scanMessage);
  }, 400);
});
observer.observe(document.body, { childList: true, subtree: true });
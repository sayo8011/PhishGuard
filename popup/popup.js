applyTheme();
// === PINTAR EL RESULTADO ===
async function render() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const card = document.getElementById("card");
  const list = document.getElementById("reasons");
  const trustBtn = document.getElementById("trust");

  if (!tab || !/^https?:/.test(tab.url || "")) {
    document.getElementById("label").textContent = "Sin datos";
    document.getElementById("host").textContent = "Esta página no se analiza";
    return;
  }

  const hostname = new URL(tab.url).hostname;
  const { trusted = [] } = await chrome.storage.local.get("trusted");
  const isTrusted = trusted.includes(hostname);

  // URL: se analiza aquí mismo. Contenido: se le pregunta al content script.
  await ensureFeed();
  const urlResult = analyzeUrl(tab.url);
  let page = null;
  try {
    page = await chrome.tabs.sendMessage(tab.id, { type: "GET_PAGE_RESULT" });
  } catch {}

  const findings = [...(urlResult.findings || []), ...((page && page.findings) || [])];
  const total = urlResult.score + (page ? page.score : 0);
    let level = isTrusted
     ? { cls: "ok", label: "De confianza", icon: "✓", action: "Marcaste este sitio como de confianza." }
    : getLevel(total, findings);

  // Sello de sitio oficial (solo si no hay otras señales)
  const { myServices = [] } = await chrome.storage.local.get("myServices");
  const official = officialBrandFor(tab.url, myServices);
  if (official && level.cls === "ok" && !isTrusted) {
    level = {
          cls: "ok", label: "Oficial: " + official.name, icon: "✓",
      action: "Esta es la dirección oficial. Confirma la dirección, no que todo lo que ves sea seguro."
    };
  }

  card.className = "card " + level.cls;
  document.getElementById("icon").textContent = level.icon;
  document.getElementById("label").textContent = level.label;
  document.getElementById("host").textContent = hostname;
   const nivel = total >= 50 ? "Alto" : total >= 20 ? "Medio" : "Bajo";
  document.getElementById("score").textContent = `Nivel de riesgo: ${nivel} (${total} puntos)`;
  document.getElementById("action").textContent = level.action;

  list.innerHTML = "";
  if (findings.length === 0) {
    list.innerHTML = "<li>Sin señales sospechosas</li>";
  } else {
    findings.forEach((f) => {
      const li = document.createElement("li");
      li.textContent = f.message;
      if (f.advice) {
        const adv = document.createElement("div");
        adv.className = "advice";
        adv.textContent = f.advice;
        li.appendChild(adv);
      }
      list.appendChild(li);
    });
  }

  // === SITIOS DE CONFIANZA ===
  trustBtn.hidden = !isTrusted && level.cls === "ok";
  trustBtn.textContent = isTrusted ? "Quitar de sitios de confianza" : "Confío en este sitio";
  trustBtn.onclick = async () => {
    const set = new Set(trusted);
    if (isTrusted) set.delete(hostname); else set.add(hostname);
    await chrome.storage.local.set({ trusted: [...set] });
    render();
  };
}

render();

// === OPCIONES ===
document.getElementById("opts").addEventListener("click", (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});
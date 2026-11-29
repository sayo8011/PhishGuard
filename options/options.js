// === TEMA ===
(async () => {
  const theme = await applyTheme();
  document.getElementById(theme === "dark" ? "themeDark" : "themeLight").classList.add("active");
})();
document.getElementById("themeLight").addEventListener("click", (e) => setTheme("light", e.target));
document.getElementById("themeDark").addEventListener("click", (e) => setTheme("dark", e.target));
function setTheme(theme, btn) {
  document.documentElement.setAttribute("data-theme", theme);
  chrome.storage.local.set({ theme });
  document.querySelectorAll(".theme-row button").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
}

// === LISTA ===
async function render() {
  const { trusted = [] } = await chrome.storage.local.get("trusted");
  const list = document.getElementById("list");
  list.innerHTML = "";
  document.getElementById("empty").hidden = trusted.length > 0;

  trusted.forEach((host) => {
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.textContent = host;
    const btn = document.createElement("button");
    btn.className = "del";
    btn.textContent = "Quitar";
    btn.addEventListener("click", async () => {
      await chrome.storage.local.set({ trusted: trusted.filter((h) => h !== host) });
      render();
    });
    li.append(span, btn);
    list.appendChild(li);
  });
}

// === AGREGAR ===
document.getElementById("add").addEventListener("click", async () => {
  const msg = document.getElementById("msg");
  const input = document.getElementById("host");
  msg.textContent = "";

  let host;
  try {
    host = new URL("http://" + input.value.trim().replace(/^https?:\/\//i, "")).hostname.toLowerCase();
  } catch {
    host = "";
  }
  if (!host || !host.includes(".")) {
    msg.textContent = "Escribe un dominio válido, por ejemplo ejemplo.com";
    return;
  }

  const { trusted = [] } = await chrome.storage.local.get("trusted");
  if (!trusted.includes(host)) trusted.push(host);
  await chrome.storage.local.set({ trusted });
  input.value = "";
  render();
});

render();

// === PROTECCIÓN AMPLIADA ===
async function renderFeed() {
  const s = await chrome.storage.local.get(["feedEnabled", "feedUrls", "feedUpdated", "feedError"]);
  document.getElementById("feedOn").checked = !!s.feedEnabled;
  document.getElementById("feedNow").hidden = !s.feedEnabled;
  const st = document.getElementById("feedStatus");
  if (!s.feedEnabled) st.textContent = "Desactivada.";
  else if (s.feedError) st.textContent = "No se pudo actualizar: " + s.feedError;
  else if (!s.feedUpdated) st.textContent = "Descargando la lista...";
  else st.textContent = `${(s.feedUrls || []).length} direcciones. Última actualización: ${new Date(s.feedUpdated).toLocaleString("es-CO")}`;
}

document.getElementById("feedOn").addEventListener("change", (e) => {
  chrome.storage.local.set({ feedEnabled: e.target.checked });
});

document.getElementById("feedNow").addEventListener("click", async () => {
  document.getElementById("feedStatus").textContent = "Actualizando...";
  await chrome.runtime.sendMessage({ type: "UPDATE_FEED" });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local") renderFeed();
});

renderFeed();
// === MIS SERVICIOS ===
async function renderServices() {
  const { myServices = [] } = await chrome.storage.local.get("myServices");
  const box = document.getElementById("services");
  box.innerHTML = "";
  const grid = document.createElement("div");
  grid.className = "svc-grid";
  SEAL_BRANDS.forEach((b) => {
    const label = document.createElement("label");
    label.className = "svc";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = myServices.includes(b.id);
    cb.addEventListener("change", async () => {
      const { myServices: cur = [] } = await chrome.storage.local.get("myServices");
      const set = new Set(cur);
      if (cb.checked) set.add(b.id); else set.delete(b.id);
      await chrome.storage.local.set({ myServices: [...set] });
    });
    const span = document.createElement("span");
    span.textContent = b.name;
    const badge = document.createElement("span");
    badge.className = b.verified ? "pill" : "pending";
    badge.textContent = b.verified ? "✓" : "en revisión";
    label.append(cb, span, badge);
    grid.appendChild(label);
  });
  box.appendChild(grid);
}

renderServices();

// === EDAD DEL DOMINIO ===
(async () => {
  const { ageEnabled } = await chrome.storage.local.get("ageEnabled");
  document.getElementById("ageOn").checked = !!ageEnabled;
})();
document.getElementById("ageOn").addEventListener("change", (e) => {
  chrome.storage.local.set({ ageEnabled: e.target.checked });
});

// === HISTORIAL DE ALERTAS ===
let histShown = 8;
async function renderHistory() {
  const { alertHistory = [] } = await chrome.storage.local.get("alertHistory");
  const q = document.getElementById("histSearch").value.trim().toLowerCase();
  const filtered = !q ? alertHistory : alertHistory.filter((h) =>
    h.hostname.toLowerCase().includes(q) ||
    h.message.toLowerCase().includes(q) ||
    new Date(h.time).toLocaleString("es-CO").toLowerCase().includes(q)
  );

  const box = document.getElementById("histList");
  box.innerHTML = "";
  document.getElementById("histEmpty").hidden = filtered.length > 0;

  filtered.slice(0, histShown).forEach((h) => {
    const row = document.createElement("div");
    row.className = "hist";
    const badge = document.createElement("span");
    badge.className = "badge " + h.cls;
    badge.textContent = h.label;
    const main = document.createElement("div");
    main.className = "main";
    const host = document.createElement("div");
    host.className = "host";
    host.textContent = h.hostname;
    const msg = document.createElement("div");
    msg.className = "msg";
    msg.textContent = h.message;
    main.append(host, msg);
    const time = document.createElement("div");
    time.className = "time";
    time.textContent = new Date(h.time).toLocaleString("es-CO");
    row.append(badge, main, time);
    box.appendChild(row);
  });

  document.getElementById("histMore").hidden = filtered.length <= histShown;
}
document.getElementById("histSearch").addEventListener("input", () => { histShown = 8; renderHistory(); });
document.getElementById("histMore").addEventListener("click", () => { histShown += 15; renderHistory(); });
document.getElementById("clearHist").addEventListener("click", async () => {
  await chrome.storage.local.set({ alertHistory: [] });
  renderHistory();
});
renderHistory();

applyTheme();
// === DATOS DE LA URL BLOQUEADA ===
const params = new URLSearchParams(location.search);
const target = params.get("url");
let findings = [];
try { findings = JSON.parse(params.get("findings")) || []; } catch {}

const score = params.get("score");
let targetHost = "";
try { targetHost = new URL(target).hostname; } catch {}

// === ENCABEZADO ===
const headlineEl = document.getElementById("headline");
const subEl = document.getElementById("subheadline");

const listFinding = findings.find((f) => f.category === "lista");
const brandFinding = findings.find((f) => f.brandDomain);
const topFinding = [...findings].sort((a, b) => (b.weight || 0) - (a.weight || 0))[0];

let brandName = brandFinding ? brandNameForDomain(brandFinding.brandDomain) : null;

if (listFinding) {
  headlineEl.textContent = "Otras personas ya reportaron esta página como estafa";
  subEl.textContent = "No ingreses ningún dato aquí.";
} else if (brandName) {
  headlineEl.textContent = `Esta página se hace pasar por ${brandName}`;
  subEl.textContent = "La dirección no es la oficial. No ingreses tu clave.";
} else if (topFinding) {
  headlineEl.textContent = topFinding.message;
  subEl.textContent = topFinding.advice || "Revisa con cuidado antes de continuar.";
} else {
  subEl.textContent = "Revisa con cuidado antes de continuar.";
}

// === COMPARACIÓN DE DIRECCIONES ===
if (brandName && brandFinding) {
  document.getElementById("compare").hidden = false;
  document.getElementById("realDomain").textContent = brandFinding.brandDomain;
  document.getElementById("thisDomain").textContent = targetHost;
} else {
  document.querySelector(".compare").remove();
  document.getElementById("noCompare").textContent = target;
}


// === DETALLES TÉCNICOS ===
const list = document.getElementById("reasons");
if (score) {
  const n = Number(score);
  const nivel = n >= 50 ? "Alto" : n >= 20 ? "Medio" : "Bajo";
  const li = document.createElement("li");
  li.textContent = `Nivel de riesgo: ${nivel} (${score} puntos)`;
  list.appendChild(li);
}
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

// === BOTONES ===
document.getElementById("back").addEventListener("click", () => {
  if (history.length > 1) history.back();
  else location.href = "https://www.google.com";
});

document.getElementById("continue").addEventListener("click", async () => {
  const u = new URL(target);
  if (!["http:", "https:"].includes(u.protocol)) return;
  await chrome.runtime.sendMessage({ type: "ALLOW_HOST", hostname: u.hostname });
  location.href = target;
});

// === IR AL SITIO OFICIAL ===
(async () => {
  const brand = SEAL_BRANDS.find((b) => b.id === params.get("brand") && b.verified);
  if (!brand) return;
  const { myServices = [] } = await chrome.storage.local.get("myServices");
  document.getElementById("officialText").textContent = myServices.includes(brand.id)
    ? `Usas ${brand.name}, y esta página la está imitando. Tu clave no debe ir aquí.`
    : `Esta página imita a ${brand.name}.`;
  const btn = document.getElementById("goOfficial");
  btn.textContent = `Ir al sitio oficial de ${brand.name}`;
  btn.addEventListener("click", () => { location.href = officialHome(brand); });
  document.getElementById("official").hidden = false;
})();
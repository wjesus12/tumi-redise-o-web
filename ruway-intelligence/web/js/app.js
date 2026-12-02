// RUWAY · enrutador y shell
import { state, t, $, $$, disposeCharts, data } from "./core.js";

const store = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* almacenamiento no disponible */ } };
const ROUTES = {
  resumen: () => import("./views/home.js"),
  detectar: () => import("./views/detect.js"),
  explicar: () => import("./views/explain.js"),
  predecir: () => import("./views/predict.js"),
  procesos: () => import("./views/process.js"),
  simular: () => import("./views/simulate.js"),
  automatizar: () => import("./views/automate.js"),
  copiloto: () => import("./views/copilot.js"),
  metodologia: () => import("./views/method.js"),
};

function applyI18n() {
  document.documentElement.lang = state.lang;
  $$("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
  $$("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === state.lang)));
  $("#theme-btn").setAttribute("aria-label", t("theme_toggle"));
  $("#menu-btn").setAttribute("aria-label", t("menu"));
}

let rendering = 0;
async function render() {
  const [route, ...rest] = (location.hash.replace(/^#\/?/, "") || "resumen").split(/[\/-]/);
  const key = ROUTES[route] ? route : "resumen";
  $$("#nav a").forEach((a) => (a.dataset.route === key ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  const view = $("#view");
  const id = ++rendering;
  disposeCharts();
  view.innerHTML = `<div class="loading">${t("loading")}</div>`;
  try {
    const mod = await ROUTES[key]();
    if (id !== rendering) return;
    view.innerHTML = "";
    const page = document.createElement("div");
    page.className = "page fade-in";
    view.appendChild(page);
    await mod.render(page, rest);
    document.title = `RUWAY · ${t({ resumen: "nav_home", detectar: "nav_detect", explicar: "nav_explain", predecir: "nav_predict", procesos: "nav_process", simular: "nav_simulate", automatizar: "nav_automate", copiloto: "nav_copilot", metodologia: "nav_method" }[key])}`;
  } catch (e) {
    console.error(e);
    view.innerHTML = `<div class="page"><p>Error: ${e.message}</p></div>`;
  }
  $("#rail").classList.remove("open");
  $("#menu-btn").setAttribute("aria-expanded", "false");
}

function init() {
  applyI18n();
  $$("[data-lang]").forEach((b) => b.addEventListener("click", () => {
    state.lang = b.dataset.lang; store("ruway-lang", state.lang); applyI18n(); render();
  }));
  $("#theme-btn").addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = state.theme; store("ruway-theme", state.theme); render();
  });
  $("#menu-btn").addEventListener("click", () => {
    const open = $("#rail").classList.toggle("open");
    $("#menu-btn").setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") $("#rail").classList.remove("open"); });
  window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); });
  data("detect").then((d) => { $("#hint-detect").textContent = d.alerts.length; });
  render();
}
init();

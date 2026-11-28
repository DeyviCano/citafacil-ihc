// Dashboard de admisión CitaFácil. Datos: data/datos.js (copia de data/datos.json), simulados.
const D = window.DATOS.registros;
const fMes = document.getElementById("fMes"), fEsp = document.getElementById("fEsp");
const ESPS = [...new Set(D.map(r => r.especialidad))];
ESPS.forEach(e => fEsp.insertAdjacentHTML("beforeend", `<option>${e}</option>`));
const pct = (a, b) => b ? (a / b * 100) : NaN;
const fmt = v => isNaN(v) ? "–" : v.toFixed(1).replace(".", ",") + " %";
const sum = (rs, k) => rs.reduce((s, r) => s + r[k], 0);
const params = new URLSearchParams(location.search);
if (params.get("mes")) fMes.value = params.get("mes");
if (params.get("esp")) fEsp.value = params.get("esp");

Chart.defaults.font.family = "Arial, Helvetica, sans-serif";
Chart.defaults.font.size = 13;
Chart.defaults.color = "#1A1A1A";
const movil = () => window.innerWidth < 576;

const g1 = new Chart(document.getElementById("g1"), {
  type: "bar",
  data: { labels: [], datasets: [
    { label: "Digitales", data: [], backgroundColor: "#00695C" },
    { label: "Presenciales", data: [], backgroundColor: "#F9A825" }] },
  options: { maintainAspectRatio: false, animation: false, indexAxis: "y",
    scales: { x: { stacked: true, title: { display: true, text: "Citas reservadas" } }, y: { stacked: true } },
    plugins: { legend: { position: "bottom" } } }
});
const g2 = new Chart(document.getElementById("g2"), {
  type: "line",
  data: { labels: [], datasets: [
    { label: "Ocupación (%)", data: [], borderColor: "#00695C", backgroundColor: "#00695C", tension: .25, pointStyle: "circle", pointRadius: 4 },
    { label: "Inasistencia (%)", data: [], borderColor: "#B00020", backgroundColor: "#B00020", borderDash: [6, 4], tension: .25, pointStyle: "rect", pointRadius: 5 }] },
  options: { maintainAspectRatio: false, animation: false, scales: { x: { ticks: { autoSkip: true, maxRotation: 60 } }, y: { min: 0, max: 100, title: { display: true, text: "Porcentaje" } } },
    plugins: { legend: { position: "bottom" } } }
});

function estado(id, ok, txtOk, txtMal) {
  const el = document.getElementById(id);
  el.textContent = ok ? txtOk : txtMal;
  el.className = "kpi-e " + (ok ? "ok" : "alerta");
}

function actualizar() {
  const rs = D.filter(r => (fMes.value === "todos" || r.mes === fMes.value) && (fEsp.value === "todas" || r.especialidad === fEsp.value));
  document.getElementById("vacio").hidden = rs.length > 0;
  const cupos = sum(rs, "cupos"), dig = sum(rs, "reservasDigitales"), pres = sum(rs, "reservasPresenciales"),
        res = dig + pres, inas = sum(rs, "inasistencias"), acc = sum(rs, "reservasConAccesibilidad");
  const k1 = pct(res, cupos), k2 = pct(inas, res), k3 = pct(pres, res), k4 = pct(acc, dig);
  document.getElementById("k1").textContent = fmt(k1);
  document.getElementById("k2").textContent = fmt(k2);
  document.getElementById("k3").textContent = fmt(k3);
  document.getElementById("k4").textContent = fmt(k4);
  if (rs.length) {
    estado("k1e", k1 >= 85, "Cumple la meta", "Por debajo de la meta: revisar cupos");
    estado("k2e", k2 <= 10, "Cumple la meta", "Sobre la meta: reforzar recordatorios");
    estado("k3e", k3 >= 30, "Cumple RN02", "No cumple RN02: ampliar ventanilla");
    estado("k4e", true, `${acc} de ${dig} reservas digitales`, "");
  }
  // gráfico 1: por especialidad
  const esps = fEsp.value === "todas" ? ESPS : [fEsp.value];
  g1.data.labels = esps;
  g1.data.datasets[0].data = esps.map(e => sum(rs.filter(r => r.especialidad === e), "reservasDigitales"));
  g1.data.datasets[1].data = esps.map(e => sum(rs.filter(r => r.especialidad === e), "reservasPresenciales"));
  g1.update();
  // gráfico 2: por semana
  const sems = [...new Set(rs.map(r => r.semana))];
  g2.data.labels = sems;
  g2.data.datasets[0].data = sems.map(s => { const x = rs.filter(r => r.semana === s); return +pct(sum(x, "reservasDigitales") + sum(x, "reservasPresenciales"), sum(x, "cupos")).toFixed(1); });
  g2.data.datasets[1].data = sems.map(s => { const x = rs.filter(r => r.semana === s); return +pct(sum(x, "inasistencias"), sum(x, "reservasDigitales") + sum(x, "reservasPresenciales")).toFixed(1); });
  g2.update();
  // tabla accesible
  document.querySelector("#tabla tbody").innerHTML = esps.map(e => {
    const x = rs.filter(r => r.especialidad === e);
    return `<tr><th scope="row">${e}</th><td>${sum(x, "cupos")}</td><td>${sum(x, "reservasDigitales")}</td><td>${sum(x, "reservasPresenciales")}</td><td>${sum(x, "inasistencias")}</td></tr>`;
  }).join("");
  document.getElementById("resumenFiltro").textContent =
    `Mostrando ${fMes.options[fMes.selectedIndex].text.toLowerCase()}, ${fEsp.value === "todas" ? "todas las especialidades" : fEsp.value}: ${res} citas reservadas de ${cupos} cupos.`;
}
fMes.addEventListener("change", actualizar);
fEsp.addEventListener("change", actualizar);
window.addEventListener("resize", () => g2.update());
document.getElementById("fuente").textContent = "Fuente: " + window.DATOS.meta.nota + " " + window.DATOS.meta.descripcion + " Archivo: data/datos.json.";
actualizar();

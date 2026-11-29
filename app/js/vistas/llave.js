// Llave de liguilla (semifinales + final) de las divisiones donde juega un equipo nuestro.
import { M, filtraRama } from "../datos.js";
import { esc, escudo, fCorta } from "../ui.js";

const esSemi = p => /semi/i.test(p.fase || "");
const esFinal = p => /^final$/i.test((p.fase || "").trim());
const porDefinir = n => /^finalista\b|^ganador\b|^por definir/i.test(n || "");
const ganador = p => p.estado === "Final" && p.local.pts != null
  ? (p.local.pts > p.visita.pts ? p.local.nombre : p.visita.pts > p.local.pts ? p.visita.nombre : null) : null;

// Una llave por división: las semis a la misma hora que la nuestra y la final a la que llegan sus ganadores.
export function llaves(rama) {
  const out = [];
  for (const e of filtraRama(M.equipos, rama)) {
    const ps = M.todos.filter(p => p.fase && p.rama === e.rama && p.division === e.division && p.torneo === e.torneo);
    const nuestra = ps.find(p => esSemi(p) && p.nuestro);
    if (!nuestra) continue;
    const semis = ps.filter(p => esSemi(p) && p.hora === nuestra.hora).sort((a, b) => b.nuestro - a.nuestro);
    const equiposSemis = semis.flatMap(s => [s.local.nombre, s.visita.nombre]);
    const finales = ps.filter(esFinal).sort((a, b) => b.dt - a.dt);
    const fin = finales.find(f => equiposSemis.includes(f.local.nombre) || equiposSemis.includes(f.visita.nombre)) || finales[0] || null;
    out.push({ e, semis, fin });
  }
  return out;
}

function filaEquipo(nombre, pts, p, { ganoSemi = false } = {}) {
  const fin = p.estado === "Final" && pts != null;
  const g = ganador(p);
  const cls = [/bandid/i.test(nombre) ? "nos" : "", fin && g === nombre ? "gana" : "", fin && g && g !== nombre ? "pierde" : "", ganoSemi ? "gana" : ""].join(" ");
  const def = porDefinir(nombre);
  return `<div class="ll-eq ${cls}">${def ? `<span class="escudo xs ll-vacio">?</span>` : escudo(nombre, p.rama, "xs")}
    <span class="ll-n">${esc(def ? "Por definir" : nombre)}</span>${fin ? `<b>${pts}</b>` : ""}</div>`;
}

function caja(p, titulo, extra = "") {
  return `<div class="ll-partido ${p.nuestro ? "nuestro" : ""} ${extra}" data-partido="${p.id}" role="button" tabindex="0">
    <div class="ll-cab"><span>${esc(titulo)}</span><span>${esc(p.hora || "")}${p.campo ? " · " + esc(p.campo.replace(/^Campo\s*/i, "C")) : ""}</span></div>
    ${filaEquipo(p.local.nombre, p.local.pts, p)}
    ${filaEquipo(p.visita.nombre, p.visita.pts, p)}
  </div>`;
}

function cajaFinal(fin, semis) {
  if (!fin) return `<div class="ll-partido ll-final"><div class="ll-cab"><span>Final</span><span>Por confirmar</span></div>
    <div class="ll-eq"><span class="escudo xs ll-vacio">?</span><span class="ll-n">Por definir</span></div>
    <div class="ll-eq"><span class="escudo xs ll-vacio">?</span><span class="ll-n">Por definir</span></div></div>`;
  // si la liga aún no pone a los finalistas, se llenan con los ganadores de las semis
  const ganadores = semis.map(ganador);
  const L = porDefinir(fin.local.nombre) && ganadores[0] ? { ...fin.local, nombre: ganadores[0] } : fin.local;
  const V = porDefinir(fin.visita.nombre) && ganadores[1] ? { ...fin.visita, nombre: ganadores[1] } : fin.visita;
  const p = { ...fin, local: L, visita: V };
  return `<div class="ll-partido ll-final ${/bandid/i.test(L.nombre + V.nombre) ? "nuestro" : ""}" data-partido="${fin.id}" role="button" tabindex="0">
    <div class="ll-cab"><span>Gran final</span><span>${esc(fin.hora || "")}${fin.campo ? " · " + esc(fin.campo) : ""}</span></div>
    ${filaEquipo(L.nombre, L.pts, p)}
    ${filaEquipo(V.nombre, V.pts, p)}
  </div>`;
}

export function llaveHTML({ e, semis, fin }) {
  const [a, b] = semis;
  const dia = semis[0]?.dt ? fCorta(semis[0].dt) : "";
  return `<div class="llave ${e.fem ? "femenil" : ""}">
    <div class="ll-top"><span class="tag ${e.fem ? "femenil" : "varonil"}">${esc(e.etiqueta)}</span><span class="peq muted">${esc(dia)} · ${esc(semis[0]?.sede || "")}</span></div>
    <div class="ll-semis">
      ${a ? caja(a, "Semifinal") : "<div></div>"}
      <div class="ll-trofeo"><img src="img/trofeo.webp" alt="Trofeo de campeón" width="270" height="400" loading="lazy"></div>
      ${b ? caja(b, "Semifinal") : "<div></div>"}
    </div>
    <div class="ll-conector" aria-hidden="true"></div>
    ${cajaFinal(fin, semis)}
  </div>`;
}

// Sección lista para Inicio / Game Day
export function seccionLlaves(rama) {
  const ls = llaves(rama);
  if (!ls.length) return "";
  return `<section class="seccion"><div class="seccion-cab"><h2>Liguilla</h2><a href="#/liga">Liga</a></div>
    <div class="lista">${ls.map(llaveHTML).join("")}</div></section>`;
}

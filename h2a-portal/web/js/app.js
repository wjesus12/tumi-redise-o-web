/* Arranque, inicio de sesión, menú y rutas del portal H2A. */
import R from './reglas.js';
import { CONFIG, MODO_LOCAL } from './config.js';
import { api, setSchema } from './api.js';
import { S, cargar, porId, puede, esRol, guardarLocal } from './store.js';
import { abrirFormulario } from './forms.js';
import { esc, icon, toast, pedirMotivo, hoyISO, modal } from './ui.js';
import * as V from './vistas.js';
import { vistaIA } from './ia.js';

const app = document.getElementById('app');

const MENU = [
  ['General', [
    ['panel', 'Panel', 'panel', () => true],
    ['ia', 'Inteligencia artificial', 'ia', () => true],
    ['alarmas', 'Alarmas', 'alarma', () => puede('ver', 'Alertas')],
    ['pendientes', 'Por confirmar', 'pendiente', () => puede('ver', 'Pendientes')]
  ]],
  ['Obras y finanzas', [
    ['obras', 'Obras', 'obra', () => puede('ver', 'Obras')],
    ['facturas', 'Facturación', 'factura', () => puede('ver', 'Facturas')],
    ['gastos', 'Gastos', 'gasto', () => puede('ver', 'Gastos')],
    ['caja', 'Caja chica', 'caja', () => puede('ver', 'CajaChica')],
    ['planilla', 'Planilla', 'planilla', () => puede('ver', 'Planilla')],
    ['financiamiento', 'Financiamiento', 'prestamo', () => puede('ver', 'Financiamiento')],
    ['impuestos', 'Impuestos', 'impuesto', () => puede('ver', 'Impuestos')]
  ]],
  ['Comercial', [
    ['clientes', 'Clientes', 'cliente', () => puede('ver', 'Clientes')],
    ['leads', 'Leads', 'lead', () => puede('ver', 'Leads')]
  ]],
  ['Administración', [
    ['usuarios', 'Usuarios', 'usuarios', () => esRol('gerente')],
    ['parametros', 'Parámetros', 'ajustes', () => esRol('gerente', 'contador', 'secretaria')],
    ['auditoria', 'Auditoría', 'auditoria', () => esRol('gerente')],
    ['papelera', 'Papelera', 'papelera', () => esRol('gerente')]
  ]]
];

const RUTAS = {
  panel: V.vistaPanel, obras: V.vistaObras, facturas: V.vistaFacturas, gastos: V.vistaGastos, caja: V.vistaCaja,
  planilla: V.vistaPlanilla, financiamiento: V.vistaFinanciamiento, impuestos: V.vistaImpuestos, clientes: V.vistaClientes, leads: V.vistaLeads,
  alarmas: V.vistaAlarmas, pendientes: V.vistaPendientes, usuarios: V.vistaUsuarios, parametros: V.vistaParametros,
  auditoria: V.vistaAuditoria, papelera: V.vistaPapelera, ia: vistaIA
};

const RAPIDO = [
  ['Facturas', 'Factura'], ['Cobros', 'Cobro recibido'], ['Gastos', 'Gasto'], ['CajaChica', 'Caja chica'],
  ['Planilla', 'Pago de planilla'], ['Impuestos', 'Impuesto'], ['Clientes', 'Cliente'], ['Leads', 'Lead'], ['Alertas', 'Alarma']
];

/* ---------------- Tema claro / oscuro ---------------- */

const LS_TEMA = 'h2a_tema';
function temaGuardado() { try { return localStorage.getItem(LS_TEMA) || 'sistema'; } catch (e) { return 'sistema'; } }
function aplicarTema(t) {
  const root = document.documentElement;
  if (t === 'claro') root.dataset.theme = 'light';
  else if (t === 'oscuro') root.dataset.theme = 'dark';
  else delete root.dataset.theme;
  const oscuro = t === 'oscuro' || (t === 'sistema' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.temaEfectivo = oscuro ? 'oscuro' : 'claro';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', oscuro ? '#0f1b1e' : '#25444a');
}
function selectorTema() {
  const t = temaGuardado();
  return `<div class="tema" role="group" aria-label="Tema de color">${[['sistema', 'Según el sistema'], ['claro', 'Claro'], ['oscuro', 'Oscuro']]
    .map(([k, n]) => `<button type="button" data-tema="${k}" aria-pressed="${t === k}" title="${n}">${icon(k === 'claro' ? 'sol' : k === 'oscuro' ? 'luna' : 'sistema')}</button>`).join('')}</div>`;
}
function activarSelectorTema(raiz) {
  raiz.querySelectorAll('[data-tema]').forEach(b => b.onclick = () => {
    try { localStorage.setItem(LS_TEMA, b.dataset.tema); } catch (e) { /* sin almacenamiento */ }
    aplicarTema(b.dataset.tema);
    raiz.querySelectorAll('[data-tema]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    if (location.hash.startsWith('#/ia')) enrutar();
  });
}
aplicarTema(temaGuardado());
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => aplicarTema(temaGuardado()));

/* ---------------- Inicio ---------------- */

async function iniciar() {
  const schema = await (await fetch('schema.json', { cache: 'no-store' })).json();
  S.schema = schema;
  setSchema(schema);
  const guardada = api.sesionGuardada();
  if (guardada) {
    try { api.usarSesion(guardada); await entrar(); return; } catch (e) { /* sesión vencida */ }
  }
  pantallaLogin();
}

function pantallaLogin(error = '') {
  app.innerHTML = `<main class="login">
    <section class="login-marca">
      <img src="assets/logo-h2a-claro.png" alt="H2A Arquitectos" width="320">
      <p>Centro de control · obras, facturación, gastos, planilla y clientes</p>
    </section>
    <section class="login-panel">
      <h1>Ingresar</h1>
      <p class="muted">${MODO_LOCAL ? 'Modo local: los datos se guardan solo en este navegador. Úsalo para revisar el portal y capacitar al equipo.' : 'Usa la cuenta de Google que el gerente registró para ti.'}</p>
      ${error ? `<p class="error">${esc(error)}</p>` : ''}
      ${MODO_LOCAL ? `<div class="roles-demo">
          ${Object.entries(R.PERMISOS).map(([k, p]) => `<button class="btn ${k === 'gerente' ? 'primario' : ''}" data-rol="${k}">Entrar como ${esc(p.nombre)}</button>`).join('')}
        </div>` : '<div id="g-btn"></div>'}
      <p class="legal">${esc(CONFIG.EMPRESA)} · RUC ${esc(CONFIG.RUC)}</p>
      <div>${selectorTema()}</div>
    </section></main>`;
  activarSelectorTema(app);
  if (MODO_LOCAL) {
    app.querySelectorAll('[data-rol]').forEach(b => b.onclick = async () => { await api.loginLocal(b.dataset.rol); await entrar(); });
    return;
  }
  const montar = () => {
    google.accounts.id.initialize({
      client_id: CONFIG.GOOGLE_CLIENT_ID,
      callback: async r => {
        try { await api.loginGoogle(r.credential); await entrar(); } catch (e) { pantallaLogin(e.message); }
      }
    });
    google.accounts.id.renderButton(document.getElementById('g-btn'), { theme: 'filled_blue', size: 'large', text: 'signin_with', locale: 'es' });
  };
  if (window.google?.accounts) montar();
  else {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = montar;
    document.head.append(s);
  }
}

async function entrar() {
  app.innerHTML = '<div class="cargando"><img src="assets/iso-h2a-oscuro.png" alt="" width="64"><p>Cargando datos…</p></div>';
  const boot = await api.bootstrap();
  cargar(boot);
  pintarShell();
  window.addEventListener('hashchange', enrutar);
  window.addEventListener('h2a:datos', () => { enrutar(); pintarContador(); });
  window.addEventListener('h2a:recargar', async () => { cargar(await api.bootstrap()); enrutar(); pintarContador(); });
  if (!location.hash) location.hash = '#/panel';
  enrutar();
}

/* ---------------- Estructura ---------------- */

function pintarShell() {
  const u = S.usuario;
  app.innerHTML = `<div class="shell">
    <aside class="lateral" id="lateral">
      <a href="#/panel" class="lat-logo"><img src="assets/logo-h2a-claro.png" alt="H2A Arquitectos"></a>
      <nav>${MENU.map(([grupo, items]) => {
        const vis = items.filter(i => i[3]());
        return vis.length ? `<div class="nav-grupo"><span>${grupo}</span>${vis.map(([k, t, ic]) => `<a href="#/${k}" data-nav="${k}">${icon(ic)}<span>${t}</span>${k === 'alarmas' ? '<b class="badge" id="badge-alertas"></b>' : ''}${k === 'pendientes' ? '<b class="badge suave" id="badge-pend"></b>' : ''}${k === 'ia' ? '<span class="nuevo">Nuevo</span>' : ''}</a>`).join('')}</div>` : '';
      }).join('')}</nav>
      <div class="lat-pie">${MODO_LOCAL ? '<span class="modo">Modo local</span>' : '<span class="modo ok">Conectado a Google Sheets</span>'}</div>
    </aside>
    <div class="principal">
      <header class="barra">
        <button class="btn-icono menu-movil" id="btn-menu" aria-label="Abrir menú">${icon('menu')}</button>
        <div class="rapido">
          <button class="btn primario" id="btn-rapido" aria-haspopup="true">${icon('mas')} Registrar</button>
          <div class="menu-rapido" id="menu-rapido" hidden>${RAPIDO.filter(([hj]) => puede('editar', hj)).map(([hj, t]) => `<button data-nuevo="${hj}">${t}</button>`).join('')}</div>
        </div>
        <div class="usuario">
          ${selectorTema()}
          <span class="u-txt"><b>${esc(u.nombre)}</b><small>${esc(R.PERMISOS[u.rol].nombre)}</small></span>
          ${MODO_LOCAL ? `<button class="btn-icono" id="btn-datos" title="Respaldo de datos locales">${icon('excel')}</button>` : ''}
          <button class="btn-icono" id="btn-salir" title="Salir">${icon('salir')}</button>
        </div>
      </header>
      <main id="vista" tabindex="-1"></main>
    </div>
    <div class="velo" id="velo"></div>
  </div>`;
  const lat = document.getElementById('lateral');
  const velo = document.getElementById('velo');
  const toggle = abrir => { lat.classList.toggle('abierto', abrir); velo.classList.toggle('visible', abrir); };
  document.getElementById('btn-menu').onclick = () => toggle(true);
  velo.onclick = () => toggle(false);
  lat.addEventListener('click', e => { if (e.target.closest('a')) toggle(false); });
  const mr = document.getElementById('menu-rapido');
  document.getElementById('btn-rapido').onclick = e => { e.stopPropagation(); mr.hidden = !mr.hidden; };
  document.addEventListener('click', () => { mr.hidden = true; });
  document.getElementById('btn-salir').onclick = async () => { await api.logout(); location.hash = ''; location.reload(); };
  activarSelectorTema(app);
  const bd = document.getElementById('btn-datos');
  if (bd) bd.onclick = menuDatosLocales;
  pintarContador();
}

function pintarContador() {
  const b = document.getElementById('badge-alertas');
  if (b) {
    const n = V.alertasActivas().filter(a => a.nivel !== 'bajo').length;
    b.textContent = n || ''; b.hidden = !n;
  }
  const p = document.getElementById('badge-pend');
  if (p) {
    const n = (S.data.Pendientes || []).filter(x => R.vivo(x) && x.estado !== 'Resuelto').length;
    p.textContent = n || ''; p.hidden = !n;
  }
}

function enrutar() {
  const v = document.getElementById('vista');
  if (!v) return;
  const [ruta, qs] = location.hash.replace(/^#\/?/, '').split('?');
  const [base, id] = ruta.split('/');
  const q = Object.fromEntries(new URLSearchParams(qs || ''));
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('activo', a.dataset.nav === base));
  try {
    if (base === 'obras' && id) V.vistaObra(v, q, id);
    else if (base === 'clientes' && id) V.vistaCliente(v, q, id);
    else {
      const r = (RUTAS[base] || V.vistaPanel)(v, q, id);
      if (r && r.catch) r.catch(e => { console.error(e); v.innerHTML = `<div class="vacio">No se pudo mostrar esta sección: ${esc(e.message)}</div>`; });
    }
  } catch (e) {
    console.error(e);
    v.innerHTML = `<div class="vacio">No se pudo mostrar esta sección: ${esc(e.message)}</div>`;
  }
  const titulo = document.querySelector('.vista-cab h1');
  document.title = (titulo ? titulo.textContent + ' · ' : '') + 'H2A Arquitectos';
}

/* ---------------- Acciones comunes (delegadas) ---------------- */

document.addEventListener('click', async e => {
  const t = e.target.closest('[data-nuevo],[data-editar],[data-anular],[data-restaurar],[data-excel],[data-pagar-imp],[data-completar],[data-convertir]');
  if (!t) return;
  e.preventDefault();
  try {
    if (t.dataset.nuevo) {
      document.getElementById('menu-rapido')?.setAttribute('hidden', '');
      abrirFormulario(t.dataset.nuevo, null, { preset: t.dataset.preset ? JSON.parse(t.dataset.preset) : {} });
    } else if (t.dataset.editar) {
      const hoja = t.dataset.editar;
      const key = S.schema.sheets[hoja].keyField || 'id';
      const r = (S.data[hoja] || []).find(x => String(x[key]) === t.dataset.id);
      if (r) abrirFormulario(hoja, r);
    } else if (t.dataset.anular) {
      const hoja = t.dataset.anular, id = t.dataset.id;
      const motivo = await pedirMotivo({ titulo: 'Eliminar registro ' + id, mensaje: 'El registro se moverá a la papelera y quedará en la auditoría. El gerente puede restaurarlo.' });
      if (!motivo) return;
      await api.anular(hoja, id, motivo);
      const r = porId(hoja, id); if (r) { r.anulado = true; r.motivo_anulacion = motivo; r.actualizado_por = S.usuario.email; }
      toast('Registro eliminado');
      window.dispatchEvent(new CustomEvent('h2a:datos'));
    } else if (t.dataset.restaurar) {
      await api.restaurar(t.dataset.restaurar, t.dataset.id);
      const r = porId(t.dataset.restaurar, t.dataset.id); if (r) { r.anulado = false; r.motivo_anulacion = ''; }
      toast('Registro restaurado');
      window.dispatchEvent(new CustomEvent('h2a:datos'));
    } else if (t.dataset.excel) {
      V.exportar(t.dataset.excel);
    } else if (t.dataset.pagarImp) {
      const r = porId('Impuestos', t.dataset.pagarImp);
      abrirFormulario('Impuestos', { ...r, estado: 'Pagado', fecha_pago: r.fecha_pago || hoyISO() }, { titulo: 'Registrar pago de ' + r.tributo });
    } else if (t.dataset.completar) {
      const r = porId('Alertas', t.dataset.completar);
      const g = await api.guardar('Alertas', { ...r, estado: 'Completada' }, 'Marcada como hecha');
      guardarLocal('Alertas', g); toast('Alarma completada');
      window.dispatchEvent(new CustomEvent('h2a:datos'));
    } else if (t.dataset.convertir) {
      const l = porId('Leads', t.dataset.convertir);
      abrirFormulario('Clientes', null, {
        preset: { razon_social: l.empresa || l.nombre, contacto: l.nombre, telefono: l.telefono, email: l.email, origen: l.origen, estado: 'Activo' },
        onGuardado: async cl => { const g = await api.guardar('Leads', { ...l, cliente_id: cl.id }, 'Convertido en cliente'); guardarLocal('Leads', g); }
      });
    }
  } catch (err) {
    toast(err.message, 'error');
    if (err.expirada) setTimeout(() => location.reload(), 1500);
  }
});

document.addEventListener('change', async e => {
  const s = e.target.closest('[data-etapa]');
  if (!s) return;
  try {
    const l = porId('Leads', s.dataset.etapa);
    const g = await api.guardar('Leads', { ...l, etapa: s.value }, 'Cambio de etapa');
    guardarLocal('Leads', g); toast(`${l.nombre}: ${s.value}`);
    window.dispatchEvent(new CustomEvent('h2a:datos'));
  } catch (err) { toast(err.message, 'error'); }
});

function menuDatosLocales() {
  const m = modal({
    titulo: 'Datos del modo local',
    cuerpo: `<p class="muted">En modo local los datos viven solo en este navegador. Puedes descargar un respaldo o empezar de cero.</p>
      <div class="cab-botones"><button class="btn" data-a="bajar">Descargar respaldo (.json)</button>
      <label class="btn">Importar respaldo<input type="file" accept=".json" hidden data-a="subir"></label>
      <button class="btn peligro" data-a="reset">Borrar datos locales</button></div>`
  });
  m.el.querySelector('[data-a=bajar]').onclick = () => {
    const blob = new Blob([JSON.stringify({ data: api.respaldoLocal() }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `h2a_respaldo_${hoyISO()}.json`; a.click();
  };
  m.el.querySelector('[data-a=subir]').onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return;
    const j = JSON.parse(await f.text()); api.importarLocal(j.data || j); location.reload();
  };
  m.el.querySelector('[data-a=reset]').onclick = () => { if (confirm('¿Borrar todos los datos de este navegador?')) { api.restablecerLocal(); location.reload(); } };
}

iniciar().catch(e => { app.innerHTML = `<div class="vacio">No se pudo iniciar el portal: ${esc(e.message)}</div>`; });

// Estado compartido de la tienda: productos, carrito, favoritos y utilidades de UI.
import { relojSVG } from './reloj-svg.js';
import { local } from './datos.js';
import { estadoBlackFriday, soles } from './config.js';
import { precioFinal } from './catalogo.js';
import { ACCESORIOS } from './accesorios.js';

export const estado = {
  productos: [],
  carrito: local.leer('at_carrito', []), // [{id, cantidad}]
  favoritos: local.leer('at_favs', []),
  cupon: null,
  muneca: { modo: 'estandar', cm: 17.5 },
};

const oyentes = new Set();
export const alCambiar = (fn) => oyentes.add(fn);
const avisar = () => { local.guardar('at_carrito', estado.carrito); local.guardar('at_favs', estado.favoritos); oyentes.forEach(fn => fn()); };

export const $ = (s, c = document) => c.querySelector(s);
export const $$ = (s, c = document) => [...c.querySelectorAll(s)];
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Busca en el catálogo de relojes y, si no está, en los accesorios (que también van al carrito)
export const producto = (id) => estado.productos.find(p => p.id === id) || ACCESORIOS.find(a => a.id === id);
export const bfActivo = () => estadoBlackFriday().activo;
export const precio = (p) => precioFinal(p, bfActivo());

// Foto oficial si existe; si no, reloj dibujado en SVG (siempre en hora real)
export function media(p, o = {}) {
  if (p.imagen && !o.forzarSVG) {
    return `<img src="${esc(p.imagen)}" alt="${esc(p.nombre)}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{innerHTML:window.__svgReloj('${esc(p.id)}')}).firstChild)">`;
  }
  return relojSVG(p.visual, { etiqueta: p.linea, mov: p.movimiento, alt: p.nombre, conCorrea: o.conCorrea });
}
window.__svgReloj = (id) => { const p = producto(id); return p ? relojSVG(p.visual, { etiqueta: p.linea, mov: p.movimiento, alt: p.nombre }) : ''; };

// % de descuento que ve el cliente: el de campaña (Black Friday) o, fuera de campaña, frente al precio de lista (50 % del sugerido por Invicta).
export function descuento(p) {
  const final = precio(p);
  const ref = final < p.precio ? p.precio : (p.precioLista || 0);
  const pct = ref > final ? Math.round((1 - final / ref) * 100) : 0;
  return pct >= 10 ? pct : 0; // ahorros menores al 10 % no se destacan
}

export function preciosHTML(p) {
  const final = precio(p);
  const antes = final < p.precio ? p.precio : (p.precioLista > final && descuento(p) ? p.precioLista : 0);
  if (antes) return `<span class="precio">${soles(final)}</span><s class="precio-antes" title="Precio de lista">${soles(antes)}</s><span class="ahorro ahorro-monto">Ahorras ${soles(antes - final)}</span>`;
  return `<span class="precio">${soles(final)}</span>`;
}

// ── Carrito ──
export function agregar(id, cantidad = 1) {
  const l = estado.carrito.find(x => x.id === id);
  if (l) l.cantidad = Math.min(5, l.cantidad + cantidad); else estado.carrito.push({ id, cantidad });
  avisar();
  const p = producto(id);
  toast(`✓ ${p?.nombre || 'Reloj'} agregado al carrito`);
  document.dispatchEvent(new CustomEvent('carrito:agregado', { detail: { id } }));
}
export function cambiarCantidad(id, delta) {
  const l = estado.carrito.find(x => x.id === id);
  if (!l) return;
  l.cantidad += delta;
  if (l.cantidad <= 0) estado.carrito = estado.carrito.filter(x => x.id !== id);
  avisar();
}
export function quitar(id) { estado.carrito = estado.carrito.filter(x => x.id !== id); avisar(); }
export function vaciar() { estado.carrito = []; estado.cupon = null; avisar(); }
export const lineasCarrito = () => estado.carrito.map(l => ({ producto: producto(l.id), cantidad: l.cantidad })).filter(l => l.producto);
export const cantidadCarrito = () => estado.carrito.reduce((a, l) => a + l.cantidad, 0);

export function alternarFavorito(id) {
  const i = estado.favoritos.indexOf(id);
  if (i >= 0) estado.favoritos.splice(i, 1); else { estado.favoritos.push(id); toast('♥ Guardado en favoritos'); }
  avisar();
}
export const refrescar = avisar;

// ── Toast ──
let tt;
export function toast(texto) {
  const t = $('#toast');
  t.textContent = texto;
  t.classList.add('visible');
  clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove('visible'), 2600);
}

// ── Paneles / modales ──
let abierto = null;
export function abrir(el) {
  cerrar();
  abierto = el;
  el.classList.add('visible');
  el.setAttribute('aria-hidden', 'false');
  $('#velo').classList.add('visible');
  document.body.classList.add('bloqueado');
  setTimeout(() => el.querySelector('[data-cerrar], input, button')?.focus(), 50);
}
export function cerrar() {
  if (!abierto) return;
  abierto.classList.remove('visible');
  abierto.setAttribute('aria-hidden', 'true');
  abierto = null;
  $('#velo').classList.remove('visible');
  document.body.classList.remove('bloqueado');
}

// Etiqueta de disponibilidad (nunca se muestran cantidades). Solo ~60 % de los relojes la llevan, elegidos de forma
// fija por su referencia (más probable en los económicos). Menos de S/ 300 → "Pocas unidades"; más de S/ 320 →
// "Oportunidad única"; entre S/ 300 y S/ 320 no lleva etiqueta.
const huella = (s) => { let x = 2166136261; for (const c of String(s)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; } return x; };
export function etiquetaStock(p) {
  const pr = p.precio;
  if (huella(p.ref) % 100 >= (pr < 300 ? 70 : 45)) return '';
  return pr < 300 ? 'Pocas unidades' : pr > 320 ? 'Oportunidad única' : '';
}

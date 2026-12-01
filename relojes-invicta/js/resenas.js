// Reseñas reales de clientes. Cada reseña nueva queda "pendiente" y solo se publica cuando el dueño la aprueba
// (tabla `resenas` en Supabase, campo `aprobada`). Nunca se muestran reseñas inventadas.
import { supabase, local } from './datos.js';
import { esc, toast } from './tienda.js';

const estrellas = (n) => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);

async function leer(productoId) {
  const sb = await supabase().catch(() => null);
  if (sb) {
    const { data } = await sb.from('resenas').select('nombre, estrellas, comentario, creado').eq('producto_id', productoId).eq('aprobada', true).order('creado', { ascending: false }).limit(20);
    return { aprobadas: data || [], pendientes: [] };
  }
  const mias = local.leer('aurum-resenas', []).filter(r => r.producto_id === productoId);
  return { aprobadas: [], pendientes: mias };
}

async function guardar(r) {
  const sb = await supabase().catch(() => null);
  if (sb) { const { error } = await sb.from('resenas').insert(r); if (error) throw error; return; }
  local.guardar('aurum-resenas', [...local.leer('aurum-resenas', []), { ...r, creado: new Date().toISOString() }]);
}

export async function pintarResenas(p, cont) {
  if (!cont) return;
  const { aprobadas, pendientes } = await leer(p.id);
  const prom = aprobadas.length ? aprobadas.reduce((a, r) => a + r.estrellas, 0) / aprobadas.length : 0;
  cont.innerHTML = `<div class="resenas-cab"><h4>Opiniones de clientes</h4>${aprobadas.length ? `<span class="resenas-prom">${estrellas(Math.round(prom))} ${prom.toFixed(1)} · ${aprobadas.length}</span>` : ''}</div>
    ${aprobadas.length ? aprobadas.map(r => `<div class="resena"><span class="resena-est">${estrellas(r.estrellas)}</span><b>${esc(r.nombre)}</b><p>${esc(r.comentario)}</p></div>`).join('') : '<p class="resenas-vacio">Aún no hay opiniones de este modelo. ¿Ya lo tienes? Cuéntanos qué te pareció.</p>'}
    ${pendientes.map(r => `<div class="resena pendiente"><span class="resena-est">${estrellas(r.estrellas)}</span><b>${esc(r.nombre)}</b> <small>· pendiente de aprobación</small><p>${esc(r.comentario)}</p></div>`).join('')}
    <details class="resena-form"><summary>Escribir una opinión</summary>
      <form>
        <div class="resena-elegir" role="radiogroup" aria-label="Calificación">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" aria-label="${n} estrellas">★</button>`).join('')}</div>
        <input name="nombre" required maxlength="40" placeholder="Tu nombre" autocomplete="given-name">
        <textarea name="comentario" required minlength="10" maxlength="500" rows="3" placeholder="¿Qué te pareció el reloj?"></textarea>
        <button class="btn btn-oro" type="submit">Enviar opinión</button>
      </form></details>`;
  const form = cont.querySelector('form');
  let n = 5;
  const marcar = () => form.querySelectorAll('[data-n]').forEach(b => b.classList.toggle('on', +b.dataset.n <= n));
  marcar();
  form.querySelector('.resena-elegir').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) { n = +b.dataset.n; marcar(); } });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(form);
    try {
      await guardar({ producto_id: p.id, nombre: f.get('nombre').trim(), estrellas: n, comentario: f.get('comentario').trim() });
      toast('¡Gracias! Tu opinión se publicará cuando la revisemos.');
      pintarResenas(p, cont);
    } catch { toast('No pudimos enviar tu opinión. Inténtalo de nuevo.'); }
  });
}

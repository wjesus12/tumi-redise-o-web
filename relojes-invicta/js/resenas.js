// Reseñas reales de clientes (sección "Reseñas" de la página). Cada reseña nueva queda "pendiente" y solo se publica
// cuando el dueño la aprueba en el panel admin (tabla `resenas` en Supabase, campo `aprobada`). Nunca se inventan reseñas.
import { supabase, local } from './datos.js';
import { esc, toast, estado } from './tienda.js';

const estrellas = (n) => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);
const nombreReloj = (id) => estado.productos.find(p => p.id === id)?.nombre;

async function leer() {
  const sb = await supabase().catch(() => null);
  if (sb) {
    const { data } = await sb.from('resenas').select('nombre, estrellas, comentario, producto_id, creado').eq('aprobada', true).order('creado', { ascending: false }).limit(30);
    return { aprobadas: data || [], pendientes: [] };
  }
  return { aprobadas: [], pendientes: local.leer('aurum-resenas', []) };
}

async function guardar(r) {
  const sb = await supabase().catch(() => null);
  if (sb) { const { error } = await sb.from('resenas').insert(r); if (error) throw error; return; }
  local.guardar('aurum-resenas', [...local.leer('aurum-resenas', []), { ...r, creado: new Date().toISOString() }]);
}

const tarjeta = (r, pendiente) => `<article class="resena ${pendiente ? 'pendiente' : ''}">
  <span class="resena-est" aria-label="${r.estrellas} de 5 estrellas">${estrellas(r.estrellas)}</span>
  <p>${esc(r.comentario)}</p>
  <b>${esc(r.nombre)}</b>${r.producto_id && nombreReloj(r.producto_id) ? `<small>${esc(nombreReloj(r.producto_id))}</small>` : ''}${pendiente ? '<small>· pendiente de aprobación</small>' : ''}
</article>`;

export async function iniciarResenas(cont) {
  if (!cont) return;
  const { aprobadas, pendientes } = await leer();
  const prom = aprobadas.length ? aprobadas.reduce((a, r) => a + r.estrellas, 0) / aprobadas.length : 0;
  const opciones = estado.productos.map(p => `<option value="${esc(p.id)}">${esc(p.nombre)}</option>`).join('');
  cont.innerHTML = `${aprobadas.length ? `<p class="resenas-prom">${estrellas(Math.round(prom))} <b>${prom.toFixed(1)}</b> · ${aprobadas.length} opinión${aprobadas.length === 1 ? '' : 'es'}</p>` : ''}
    <div class="resenas-grid">${aprobadas.length || pendientes.length ? aprobadas.map(r => tarjeta(r)).join('') + pendientes.map(r => tarjeta(r, true)).join('') : '<p class="resenas-vacio">Aún no hay opiniones publicadas. ¿Ya tienes tu Invicta de NOCTIS? Sé el primero en contarnos qué te pareció.</p>'}</div>
    <form class="resena-form">
      <h3>Deja tu opinión</h3>
      <div class="resena-elegir" role="radiogroup" aria-label="Calificación">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" aria-label="${n} estrellas">★</button>`).join('')}</div>
      <div class="resena-campos">
        <input name="nombre" required maxlength="40" placeholder="Tu nombre" autocomplete="given-name">
        <select name="producto" aria-label="Reloj que compraste (opcional)"><option value="">¿Qué reloj compraste? (opcional)</option>${opciones}</select>
      </div>
      <textarea name="comentario" required minlength="10" maxlength="500" rows="3" placeholder="Cuéntanos tu experiencia con el reloj y la compra"></textarea>
      <button class="btn btn-oro" type="submit">Enviar opinión</button>
    </form>`;
  const form = cont.querySelector('form');
  let n = 5;
  const marcar = () => form.querySelectorAll('[data-n]').forEach(b => b.classList.toggle('on', +b.dataset.n <= n));
  marcar();
  form.querySelector('.resena-elegir').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) { n = +b.dataset.n; marcar(); } });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(form);
    try {
      await guardar({ producto_id: f.get('producto') || null, nombre: f.get('nombre').trim(), estrellas: n, comentario: f.get('comentario').trim() });
      toast('¡Gracias! Tu opinión se publicará cuando la revisemos.');
      iniciarResenas(cont);
    } catch { toast('No pudimos enviar tu opinión. Inténtalo de nuevo.'); }
  });
}

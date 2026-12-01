// Lupa circular para ver de cerca la foto del reloj en su ficha.
// Computadora: aparece al pasar el cursor y lo sigue. Celular: mantener presionado la foto, arrastrar y soltar.
const AUMENTO = 2.4; // las fotos miden 800 × 1000 px: hasta ~2,5× se ven nítidas

export function activarLupa(cont) {
  const img = cont?.querySelector('img');
  if (!img) return;
  cont.dataset.lupa = '1'; // el efecto 3D se pausa en esta foto para que la lupa sea precisa
  const lupa = document.createElement('div');
  lupa.className = 'lupa';
  lupa.setAttribute('aria-hidden', 'true');
  cont.appendChild(lupa);

  // Área real de la foto dentro de su caja (object-fit: contain)
  const areaFoto = () => {
    const r = img.getBoundingClientRect();
    const ri = (img.naturalWidth || 4) / (img.naturalHeight || 5);
    let w = r.width, h = r.height;
    if (ri > w / h) h = w / ri; else w = h * ri;
    return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, w, h };
  };

  const mostrar = (x, y) => {
    const a = areaFoto();
    if (x < a.left || x > a.left + a.w || y < a.top || y > a.top + a.h) { ocultar(); return; }
    const c = cont.getBoundingClientRect();
    const L = lupa.offsetWidth || 180;
    lupa.style.left = `${x - c.left - L / 2}px`;
    lupa.style.top = `${y - c.top - L / 2}px`;
    lupa.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
    lupa.style.backgroundSize = `${a.w * AUMENTO}px ${a.h * AUMENTO}px`;
    lupa.style.backgroundPosition = `${-((x - a.left) * AUMENTO - L / 2)}px ${-((y - a.top) * AUMENTO - L / 2)}px`;
    lupa.classList.add('visible');
  };
  const ocultar = () => lupa.classList.remove('visible');

  // Computadora (mouse)
  cont.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') mostrar(e.clientX, e.clientY); });
  cont.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') ocultar(); });

  // Celular: mantener presionado (~0,3 s) activa la lupa; si el dedo se mueve antes, es un desplazamiento normal
  let timer = null, activa = false, x0 = 0, y0 = 0;
  cont.addEventListener('touchstart', (e) => {
    const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY;
    clearTimeout(timer);
    timer = setTimeout(() => { activa = true; mostrar(x0, y0); }, 300);
  }, { passive: true });
  cont.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (activa) { e.preventDefault(); mostrar(t.clientX, t.clientY); return; }
    if (Math.abs(t.clientX - x0) > 10 || Math.abs(t.clientY - y0) > 10) clearTimeout(timer);
  }, { passive: false });
  const fin = () => { clearTimeout(timer); activa = false; ocultar(); };
  cont.addEventListener('touchend', fin);
  cont.addEventListener('touchcancel', fin);
  cont.addEventListener('contextmenu', (e) => { if (activa) e.preventDefault(); });
}

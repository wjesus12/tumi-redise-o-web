/* Web pública de H2A Arquitectos — interacción. Sin dependencias. */
(function () {
  'use strict';
  var C = window.H2A_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Navegación ---------- */
  var nav = $('#nav');
  var hoja = $('#hoja-menu');
  var botonMenu = $('.nav__menu');
  var marcarScroll = function () { nav.classList.toggle('is-scrolled', window.scrollY > 24); };
  marcarScroll();
  window.addEventListener('scroll', marcarScroll, { passive: true });

  function abrirMenu(abrir) {
    botonMenu.setAttribute('aria-expanded', String(abrir));
    hoja.hidden = !abrir;
    document.body.classList.toggle('menu-abierto', abrir);
    if (abrir) { var a = $('a', hoja); if (a) a.focus({ preventScroll: true }); }
  }
  botonMenu.addEventListener('click', function () { abrirMenu(botonMenu.getAttribute('aria-expanded') !== 'true'); });
  hoja.addEventListener('click', function (e) { if (e.target.closest('a')) abrirMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !hoja.hidden) { abrirMenu(false); botonMenu.focus(); }
  });

  /* ---------- Enlaces configurables ---------- */
  var textoWa = 'Hola H2A, quisiera información sobre una obra.';
  var urlWa = function (t) { return 'https://wa.me/' + C.WHATSAPP + '?text=' + encodeURIComponent(t || textoWa); };
  $$('[data-whatsapp]').forEach(function (a) {
    if (C.WHATSAPP) { a.href = urlWa(); a.target = '_blank'; a.rel = 'noopener'; }
    else { a.href = '#agenda'; }
  });
  $$('[data-correo]').forEach(function (a) { a.href = C.CORREO ? 'mailto:' + C.CORREO : '#agenda'; });
  $$('[data-portal]').forEach(function (a) {
    if (C.PORTAL_URL) { a.href = C.PORTAL_URL; a.rel = 'noopener'; }
    else { a.href = '#clientes'; a.setAttribute('aria-describedby', 'portal-pronto'); a.insertAdjacentHTML('afterend', '<span class="nota-portal" id="portal-pronto">Acceso disponible al conectar el Centro de control.</span>'); }
  });
  if (C.HORARIO) { var h = $('[data-config="horario"]'); if (h) h.textContent = C.HORARIO; }

  /* ---------- Planos dibujados como marcador de foto ---------- */
  function azar(semilla) {
    var s = semilla * 9301 + 49297;
    return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  }
  function plano(semilla) {
    var r = azar(semilla), W = 400, H = 300, m = 34, cuartos = [[m, m, W - 2 * m, H - 2 * m]], i;
    for (i = 0; i < 4; i++) {
      cuartos.sort(function (a, b) { return b[2] * b[3] - a[2] * a[3]; });
      var c = cuartos.shift(), x = c[0], y = c[1], w = c[2], h = c[3], t = 0.35 + r() * 0.3;
      if (w > h) cuartos.push([x, y, w * t, h], [x + w * t, y, w * (1 - t), h]);
      else cuartos.push([x, y, w, h * t], [x, y + h * t, w, h * (1 - t)]);
    }
    var p = cuartos.map(function (c) {
      var puerta = Math.min(c[2], c[3]) * 0.22;
      return '<rect x="' + c[0].toFixed(1) + '" y="' + c[1].toFixed(1) + '" width="' + c[2].toFixed(1) + '" height="' + c[3].toFixed(1) + '"/>' +
        '<path class="pl-puerta" d="M' + (c[0] + 8).toFixed(1) + ' ' + (c[1] + c[3]).toFixed(1) + ' a' + puerta.toFixed(1) + ' ' + puerta.toFixed(1) + ' 0 0 1 ' + puerta.toFixed(1) + ' -' + puerta.toFixed(1) + '"/>';
    }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="plano" aria-hidden="true">' +
      '<rect class="pl-borde" x="' + m + '" y="' + m + '" width="' + (W - 2 * m) + '" height="' + (H - 2 * m) + '"/>' + p +
      '<path class="pl-cota" d="M' + m + ' 18H' + (W - m) + 'M' + m + ' 13V23M' + (W - m) + ' 13V23"/>' +
      '<text class="pl-texto" x="' + W / 2 + '" y="14" text-anchor="middle">' + (8 + Math.round(r() * 14)) + '.' + Math.round(r() * 9) + '0</text></svg>';
  }
  function pintarPlaceholders(raiz) {
    $$('.placeholder[data-plano]', raiz).forEach(function (el) {
      if (!el.firstChild) el.innerHTML = plano(+el.dataset.plano || 1);
    });
  }

  /* Foto real si existe; si no, se queda el marcador (plano o lámina). */
  function vigilarFotos(raiz) {
    $$('img.foto-slot', raiz).forEach(function (img) {
      var marco = img.parentElement;
      var ok = function () { if (img.naturalWidth > 0) marco.classList.add('con-foto'); };
      var falla = function () { marco.classList.add('sin-foto'); img.setAttribute('aria-hidden', 'true'); };
      if (img.complete) { img.naturalWidth > 0 ? ok() : falla(); }
      img.addEventListener('load', ok);
      img.addEventListener('error', falla);
    });
  }

  /* ---------- Revelado de imágenes y tarjetas al entrar en pantalla ---------- */
  var reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var observador = ('IntersectionObserver' in window && !reducir) ? new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visible'); observador.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }) : null;
  if (observador) document.documentElement.classList.add('js-revelar');
  function observarRevelados(raiz) {
    $$('.revelar', raiz).forEach(function (el) {
      if (observador) observador.observe(el); else el.classList.add('visible');
    });
  }

  /* Cinta: se duplica el contenido para que el desplazamiento no tenga cortes */
  var pista = $('.cinta__pista');
  if (pista) pista.innerHTML += pista.innerHTML;

  /* ---------- Proyectos ---------- */
  var grilla = $('#grilla-proyectos');
  function pintarProyectos(filtro) {
    var lista = (C.PROYECTOS || []).filter(function (p) { return filtro === 'todos' || p.tipo === filtro; });
    grilla.innerHTML = lista.map(function (p, i) {
      return '<article class="obra revelar' + (i === 0 ? ' obra--grande' : '') + '" style="--retraso:' + (i % 3) * 90 + 'ms">' +
        '<figure class="obra__imagen"><img class="foto-slot" loading="lazy" src="assets/img/proyectos/' + encodeURI(p.foto) + '" alt="' + esc(p.titulo) + '">' +
        '<div class="placeholder" data-plano="' + (i + 11) + '"></div></figure>' +
        '<div class="obra__texto"><p class="obra__meta"><span>' + esc(p.tipo) + '</span>' + esc(p.anio) + '</p>' +
        '<h3>' + esc(p.titulo) + '</h3><p class="obra__lugar">' + esc(p.lugar) + '</p><p class="obra__alcance">' + esc(p.alcance) + '</p></div></article>';
    }).join('') || '<p class="vacio">Aún no hay proyectos en esta categoría.</p>';
    pintarPlaceholders(grilla);
    vigilarFotos(grilla);
    observarRevelados(grilla);
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  $$('input[name="filtro"]').forEach(function (r) { r.addEventListener('change', function () { pintarProyectos(r.value); }); });
  pintarPlaceholders(document);
  vigilarFotos(document);
  observarRevelados(document);
  pintarProyectos('todos');

  /* ---------- Formularios ---------- */
  var hoy = new Date();
  var iso = hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0') + '-' + String(hoy.getDate()).padStart(2, '0');
  $$('input[type="date"]').forEach(function (d) { d.min = iso; });

  function validar(campos) {
    var primero = null;
    campos.forEach(function (el) {
      var campo = el.closest('.campo, fieldset, .acepto');
      var valido = el.checkValidity();
      if (el.name === 'telefono' && el.value && el.value.replace(/\D/g, '').length < 9) { valido = false; }
      if (campo) campo.classList.toggle('invalido', !valido);
      if (!valido && !primero) primero = el;
    });
    if (primero) primero.focus({ preventScroll: false });
    return !primero;
  }

  function datosDe(form) {
    var d = {};
    new FormData(form).forEach(function (v, k) { if (k !== 'web') d[k] = String(v).trim(); });
    return d;
  }

  function mensajeWhatsApp(tipo, d) {
    if (tipo === 'agenda') {
      return 'Hola H2A, quiero agendar una reunión.\n• Con: ' + d.con_quien + '\n• Modalidad: ' + d.modalidad + '\n• Fecha: ' + d.fecha + ' ' + d.hora +
        '\n• Nombre: ' + d.nombre + '\n• Celular: ' + d.telefono + (d.mensaje ? '\n• Obra: ' + d.mensaje : '');
    }
    return 'Hola H2A, quiero una cotización.\n• Servicio: ' + d.servicio + ' (' + d.inmueble + ')\n• Lugar: ' + d.ubicacion + (d.area ? ' · ' + d.area + ' m²' : '') +
      '\n• Plazo: ' + d.plazo + '\n• Presupuesto: ' + d.presupuesto + '\n• Detalle: ' + d.descripcion + '\n• Contacto: ' + d.nombre + ' · ' + d.telefono;
  }

  function enviar(form) {
    var tipo = form.dataset.tipo;
    var estado = $('.formulario__estado', form);
    var boton = $('.btn--envio', form);
    if (form.elements.web && form.elements.web.value) return; // trampa anti-spam
    var d = datosDe(form);
    boton.disabled = true; boton.setAttribute('aria-busy', 'true');
    $('.btn__texto', boton).textContent = 'Enviando…';
    estado.className = 'formulario__estado'; estado.textContent = '';
    var listo = function (texto) {
      form.classList.add('enviado');
      estado.classList.add('ok');
      estado.textContent = texto;
      $('.btn__texto', boton).textContent = 'Enviado';
      boton.removeAttribute('aria-busy');
    };
    var falla = function () {
      estado.classList.add('error');
      estado.textContent = 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo, o escríbenos por WhatsApp.';
      boton.disabled = false; boton.removeAttribute('aria-busy');
      $('.btn__texto', boton).textContent = 'Reintentar';
    };
    if (C.API_URL) {
      fetch(C.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ accion: 'leadPublico', tipo: tipo, datos: d, web: '' }) })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (!j.ok) throw new Error(j.error); listo(tipo === 'agenda' ? 'Listo. Te confirmaremos la reunión por WhatsApp o correo.' : 'Listo. Revisaremos tu obra y te escribiremos para coordinar la visita técnica.'); })
        .catch(falla);
    } else if (C.WHATSAPP) {
      window.open(urlWa(mensajeWhatsApp(tipo, d)), '_blank', 'noopener');
      listo('Abrimos WhatsApp con tu mensaje listo. Solo presiona enviar.');
    } else {
      window.setTimeout(function () { listo('Solicitud registrada en modo demostración. Configura API_URL o WHATSAPP en js/config.js para recibirla.'); }, 500);
    }
  }

  var agenda = $('#form-agenda');
  agenda.addEventListener('submit', function (e) {
    e.preventDefault();
    if (validar($$('input, select, textarea', agenda).filter(function (el) { return el.name !== 'web'; }))) enviar(agenda);
  });

  /* Cotización por pasos */
  var coti = $('#form-cotizacion');
  var pasos = $$('.paso', coti);
  var barra = $$('.pasos-barra li', coti);
  var actual = 0;
  var bAtras = $('[data-accion="atras"]', coti), bSig = $('[data-accion="siguiente"]', coti), bEnviar = $('.btn--envio', coti);
  function irA(n) {
    actual = n;
    pasos.forEach(function (p, i) { p.hidden = i !== n; });
    barra.forEach(function (li, i) { li.classList.toggle('activo', i === n); li.classList.toggle('hecho', i < n); });
    bAtras.hidden = n === 0;
    bSig.hidden = n === pasos.length - 1;
    bEnviar.hidden = n !== pasos.length - 1;
    var primero = $('input:not([type=radio]), select, textarea, input[type=radio]', pasos[n]);
    if (primero) primero.focus({ preventScroll: true });
  }
  function camposDe(paso) { return $$('input, select, textarea', paso).filter(function (el) { return el.name !== 'web'; }); }
  bSig.addEventListener('click', function () { if (validar(camposDe(pasos[actual]))) irA(actual + 1); });
  bAtras.addEventListener('click', function () { irA(actual - 1); });
  coti.addEventListener('submit', function (e) {
    e.preventDefault();
    if (validar(camposDe(pasos[actual]))) enviar(coti);
  });
  coti.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && actual < pasos.length - 1) { e.preventDefault(); bSig.click(); }
  });
  $$('input, select, textarea').forEach(function (el) {
    el.addEventListener('input', function () { var c = el.closest('.invalido'); if (c && el.checkValidity()) c.classList.remove('invalido'); });
  });
})();

// Mensaje de confirmación al cliente por WhatsApp (lo usan el aviso de Telegram y el panel admin).
// Se abre WhatsApp con el chat del cliente y este texto listo: el dueño solo toca "Enviar".
import { CONFIG } from './config.js';

const soles = (n) => `S/ ${Number(n || 0).toLocaleString('es-PE', { maximumFractionDigits: 2 })}`;
const espaciado = (num) => String(num).replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');

/**
 * @param {{codigo:string, cliente:string, items:Array<{nombre:string,cantidad:number}>, adelanto:number, total:number, saldo?:number, sede?:string}} p
 */
export function mensajeConfirmacion(p) {
  const nombre = String(p.cliente || '').trim().split(/\s+/)[0] || '';
  const modelos = (p.items || []).map(i => `${i.cantidad > 1 ? `${i.cantidad} × ` : ''}${i.nombre}`);
  const modelo = modelos.length > 1 ? `${modelos.slice(0, -1).join(', ')} y ${modelos.at(-1)}` : (modelos[0] || 'reloj');
  const saldo = p.saldo ?? (Number(p.total) - Number(p.adelanto));
  const pago = CONFIG.pago;
  const cuentas = [
    `• Yape: ${espaciado(pago.yape)}`,
    pago.banco ? `• ${pago.banco.nombre} (${(pago.banco.tipo || 'cuenta').toLowerCase()}): ${pago.banco.cuenta}` : '',
    pago.banco?.cci ? `• CCI: ${pago.banco.cci}` : '',
  ].filter(Boolean);
  // Plantilla definida por el dueño (no cambiar el texto sin su aprobación)
  return [
    `Hola ${nombre} 👋 Te saluda el tío Noctis.`,
    `Tu pedido ${p.codigo} está confirmado ✅. Recibimos tu adelanto de ${soles(p.adelanto)} por tu ${modelo}. Los pedidos los llevamos todos los días a las ${CONFIG.horaEnvio} a la agencia Shalom.`,
    '',
    `RECUERDA que llegará a tu Shalom más cercano${p.sede ? ` (${p.sede})` : ''}, y te confirmaremos por llamada una vez que haya llegado (en un plazo máximo de 1 a 2 días hábiles si eres de provincia)`,
    `Para que lo puedas recibir, debes pagar el saldo de ${soles(saldo)} para darte la clave de acceso y así le indiques a la ventanilla de Shalom para recibir tu pedido.`,
    '',
    '',
    'Puedes pagar tu saldo a:',
    ...cuentas,
  ].join('\n');
}

// Enlace de WhatsApp al chat del cliente con el mensaje listo (gratis e ilimitado: wa.me)
export function enlaceConfirmacion(p) {
  const t = String(p.telefono || '').replace(/\D/g, '');
  const numero = t.length === 9 ? `51${t}` : t;
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensajeConfirmacion(p))}`;
}

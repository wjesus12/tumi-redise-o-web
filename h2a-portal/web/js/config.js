/*
 * Configuración del portal H2A.
 *
 * MODO LOCAL (sin configurar nada): los datos se guardan solo en este navegador.
 * Sirve para revisar el portal y capacitar a la secretaria.
 *
 * MODO CONECTADO: completa las dos líneas de abajo (ver README.md, pasos 4 y 5).
 */
export const CONFIG = {
  // URL de la implementación Web App de Apps Script (termina en /exec)
  API_URL: '',
  // ID de cliente OAuth de Google (termina en .apps.googleusercontent.com)
  GOOGLE_CLIENT_ID: '',
  EMPRESA: 'H2A Arquitectos S.A.C.',
  RUC: '20607819191'
};

export const MODO_LOCAL = !CONFIG.API_URL || !CONFIG.GOOGLE_CLIENT_ID;

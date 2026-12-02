# RUWAY Retail · Mapeo de mejoras

Qué se construyó, qué problema resuelve cada pieza y dónde comprobarlo. Empresa y cifras 100 % ficticias (RUWAY Store – Technology Demo), operaciones del 1-ene-2025 al 31-dic-2026, pronóstico ene–mar 2027.

## 1. Resultado para el negocio (lo que RUWAY detecta solo)

El motor de hallazgos (`web/src/lib/detect.ts`) no conoce los problemas sembrados en la simulación: los encuentra con reglas explicables (comparación interanual, desvío contra pares, umbrales de `03_CONFIG`).

| Hallazgo | Severidad | Impacto anual estimado | Acción propuesta | Dónde se ve |
|---|---|---|---|---|
| La web convirtió menos tras el cambio del pago (mar–abr 2026: 0.85 % vs 1.43 %) | Crítico | S/ 748 mil | Alerta diaria de conversión del checkout y prueba A/B antes de cada cambio | Canales → embudo web y conversión mensual |
| Margen comprimido en TV y audio (15.7 % → 11.7 %) | Crítico | S/ 429 mil | Revisar precios con el simulador y negociar costo con el proveedor | Ventas → puente de margen |
| Quiebre del iPhone 16 Pro 256 GB en el CD Lurín (14 días en julio) | Alto | S/ 279 mil | Reposición por pronóstico con stock de seguridad antes de cada Cyber | Inventario → venta perdida y mapa de calor |
| Llamadas perdidas en el call center (36 % de abandono en oct–nov 2026) | Alto | S/ 232 mil | Refuerzo en campañas y devolución de llamada automática por WhatsApp | Canales → abandono |
| Comisión del marketplace subió (10.2 % → 13.6 %) | Alto | S/ 131 mil | Renegociar o mover accesorios a la web propia | Canales → contribución por canal |
| Menos garantías vendidas en provincias (24.5 % → 11.2 %) | Alto | S/ 113 mil | Volver al guion comercial y medir adjunto por vendedor | Inventario → venta adjunta |
| Descuentos fuera de política de un vendedor (11 %) | Medio | S/ 72 mil | Aprobación obligatoria de descuentos > 6 % | Equipo → dispersión venta vs descuento |
| Devoluciones de TV en Los Olivos (0.8 % → 7.5 %) | Medio | S/ 39 mil | Revisar transporte y exhibición de esa tienda | Ventas / Inventario |
| Exceso de inventario (laptops, microondas en provincias) | Medio | S/ 35 mil | Transferencias entre tiendas y promoción dirigida | Inventario → exceso |
| Un cliente empresa paga cada vez más tarde | Medio | S/ 26 mil | Cobranza priorizada y límite de crédito | Clientes → clientes a vigilar |
| **Total** | | **≈ S/ 2.10 M/año** | | Inteligencia → Detectar |

## 2. Datos y hoja maestra

| Mejora | Antes (situación típica de una pyme) | Después | Evidencia |
|---|---|---|---|
| Una sola fuente de verdad | Excels sueltos por área | Hoja maestra con 25 pestañas codificadas: sistema `00_–06_`, maestros `RET_1x`, hechos `RET_2x–6x`, resumen `RET_00` y cubo `RET_90` | `engine/engine.js` (TABS), Drive → carpeta RUWAY |
| Diccionario de datos | Nadie sabe qué significa cada columna | `02_DICCIONARIO` describe cada campo y su tipo | `sheets/build_xlsx.py` (DIC) |
| Datos realistas y reproducibles | Demos con números aleatorios sin historia | Motor determinístico (semilla 20261231): estacionalidad, Cyber, Mundial, 9 problemas de negocio sembrados y validados | `engine/check.js` |
| Metas creíbles | Metas iguales para todos | Metas por tienda y por canal (tienda 85–115 mil, WhatsApp 160 mil, call center 55 mil al mes) | `RET_10_TIENDAS`, `RET_13_VENDEDORES` |
| Cierre anual y pronóstico acotado | Pronósticos sin control | Años cerrados; pronóstico solo ene–mar 2027 con banda al 80 % y error de prueba ≈ 5.1 % | Resumen → venta mensual y pronóstico |

## 3. Automatización

| Proceso | Antes | Después | Ahorro estimado |
|---|---|---|---|
| Consolidar ventas para gerencia | Copiar y pegar semanal (≈ 4 h) | ETL de Apps Script cada 30 min solo si hubo cambios | ≈ 200 h/año |
| Registrar pedidos de canales sin sistema | Digitación directa en la hoja, errores | Formulario web y carga CSV validados dos veces, con bitácora | Errores de digitación → 0 en catálogos |
| Reporte diario | Correo manual | Resumen de Telegram a las 8:00 | ≈ 60 h/año |
| Detección de problemas | Al cierre de mes, si alguien mira | Reglas continuas con impacto en soles y acción | Reacción en días, no meses |
| Backlog de automatización | — | 7 automatizaciones priorizadas por impacto/esfuerzo (AUT-1 a AUT-7) | Inteligencia → Automatizar |

## 4. Inteligencia de negocios (visuales)

- 11 vistas: Resumen, Ventas, Canales, Mapa, Inventario, Clientes, Equipo, Inteligencia, Copiloto, Cargar datos, Estilos y ayuda.
- Visuales clásicos de Power BI con etiqueta de datos: tarjetas KPI con variación, líneas con pronóstico, barras apiladas absolutas y 100 %, dona, treemap, medidor, mapa de calor, embudos, cascada (puente de margen), dispersión, coropleta del Perú con burbujas por tienda y tablas con formato condicional.
- Cada gráfico tiene un botón ⓘ con **qué muestra** y **por qué importa**.
- Filtros cruzados: año, trimestre, mes, tienda, canal y línea; comparación con el año anterior.

## 5. Experiencia de usuario y diseño

| Mejora | Detalle |
|---|---|
| 8 estilos × claro/oscuro | Cristal (predeterminado, transparencias), Ejecutivo, Corporativo, Editorial, Firma (blanco puro, negro, azul, toques plata/oro y aguamarina), Océano, Ámbar, Proyector |
| 3 idiomas | ES, EN y ES+EN (títulos bilingües; el menú se mantiene compacto) |
| Movimiento con propósito | Píldora deslizante del menú, tarjetas que "aterrizan", cifras que cuentan hacia arriba, resaltado al pasar el cursor |
| Responsivo verificado | Sin desbordes a 320, 375, 768 y 1440 px; barra inferior en móvil; filtros desplazables con indicador |
| Accesibilidad | Contraste automático de etiquetas sobre colores, `aria-label` en gráficos, foco visible, `prefers-reduced-motion` |
| Recorrido guiado y modo presentación | Para demos con clientes o en entrevistas |

## 6. Inteligencia artificial

- **Copiloto local:** entiende preguntas en español o inglés ("ventas por tienda en 2026"), responde con cifra, gráfico y la fórmula `QUERY` de Google Sheets equivalente para verificarla. No envía datos a terceros.
- **Listo para IA real:** `/api/retail/ai` usa Claude solo si se configura una clave; recibe un resumen agregado, nunca datos personales.

## 7. Seguridad

Ver [SEGURIDAD.md](SEGURIDAD.md): firma HMAC con anti-repetición, Cloudflare Access verificado en el servidor, listas blancas y anti-inyección de fórmulas, CSP estricta, 10 pruebas de JWT y prueba de punta a punta del puente.

## 8. Costo de operación

| Componente | Costo |
|---|---|
| Google Sheets + Apps Script | S/ 0 (cuenta personal) |
| Cloudflare Pages + Functions | S/ 0 (plan Free: 100 000 peticiones/día) |
| Cloudflare Access | S/ 0 hasta 50 usuarios |
| Telegram | S/ 0 |
| IA con Claude | Opcional, pago por uso solo si se activa |

## 9. Cómo comprobarlo

```bash
cd ruway/retail/web
npm install
npm test            # pruebas de seguridad y del puente
npm run build       # genera el sitio en out/
```

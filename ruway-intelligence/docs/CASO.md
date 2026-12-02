# Caso: Distribuidora Qhatu S.A.C. (ficticia)

## Contexto

Qhatu es una distribuidora peruana de consumo masivo: 1.100 clientes (bodegas, minimarkets, mayoristas, autoservicios y HORECA), 81 SKU en 6 categorías, 36 vendedores, 10 zonas y 3 centros de distribución (Lurín, Arequipa y Trujillo). El corte de datos es el 30-nov-2026.

## Síntoma

| Indicador (ene–nov) | 2025 | 2026 | |
|---|---|---|---|
| Ventas netas | S/ 134,9 M | S/ 144,2 M | +6,9% |
| Margen bruto % | 11,9% | 11,6% | −0,3 pp |
| OTIF | 79,6% | 73,8% | −5,8 pp |
| DSO (cierre nov) | 42,4 días | 46,5 días | +4,1 días |
| Pedidos bloqueados por crédito | 32,5% | 51,4% | +19 pp |
| Pedidos sin intervención manual | 73,6% | 63,2% | −10,3 pp |

La empresa crece, pero cada sol de crecimiento cuesta más esfuerzo manual y deja menos margen.

## Diagnóstico

1. **Margen.** El puente a nivel SKU muestra que el alza de precios de enero (+S/ 5,3 M) se la come el mayor costo unitario (−S/ 5,0 M). Abarrotes explica más de la mitad: el alza de costos de abril no se trasladó a precio y su margen pasó de 5,3% a 1,7%. Además, un vendedor concentra el 80% del deterioro en descuentos.
2. **Servicio.** El 55% de los pedidos que no cumplen OTIF fallan por bloqueos de crédito. El límite de crédito se definió al alta del cliente y nunca se actualizó: los clientes que crecen quedan bloqueados, un analista los revisa en ~4 horas hábiles y, si la liberación ocurre después de las 16:00, el pedido pierde el despacho del día. El 94% de esos pedidos termina aprobado.
3. **Inventario.** El punto de reorden es fijo y se calcula con la demanda promedio anual. En verano (bebidas) y diciembre aparecen quiebres; en temporada baja sobra inventario.
4. **Cobranza.** Mayoristas y minimarkets de Lima Norte pagan con 23–26 días de atraso desde junio y explican la mayor parte del alza del DSO.
5. **Proceso.** Los pedidos por WhatsApp y televenta tienen entre 5 y 8 veces más errores de facturación que los de la app de ventas. Lima Sur falla 7,4% de las visitas, sobre todo en la tarde, por clientes cerrados.

## Recomendación

Tres olas, 150 días, S/ 305 mil de inversión estimada y S/ 1,57 M de impacto anual:

- **Ola 1 (quick wins):** guardrail de descuentos, cobranza predictiva, confirmación de entrega por WhatsApp y monitor de integraciones.
- **Ola 2 (decisiones con IA):** monitor de margen y precios, motor de crédito con auto-aprobación (86% de los bloqueados con 1,3% de mora vs 2,6% de la cartera) y alerta de abandono de clientes.
- **Ola 3 (transformación):** agente de captura de pedidos con IA y reposición dinámica basada en pronóstico.

Cada iniciativa define su flujo, el punto donde interviene una persona, el stack, el KPI y el payback (ver la vista *Automatizar*).

## Límites

- Los datos son sintéticos. Los valores de impacto dependen de supuestos explícitos (ver *Metodología*).
- El simulador estima efectos de primer orden; en un caso real se mediría con pilotos y grupo de control.

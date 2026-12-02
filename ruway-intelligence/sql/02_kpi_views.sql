-- =====================================================================
-- RUWAY · Capa semántica de KPIs (vistas reutilizables por BI / copiloto)
-- =====================================================================

-- Ventas y margen mensual por zona, canal y categoría (cubo base del copiloto)
CREATE OR REPLACE VIEW v_sales_cube AS
SELECT d.year_month,
       l.zone_id, l.channel, p.category,
       SUM(l.net_amount)                         AS net_sales,
       SUM(l.cost_amount)                        AS cogs,
       SUM(l.net_amount - l.cost_amount)         AS gross_margin,
       SUM(l.gross_amount - l.net_amount)        AS discounts,
       SUM(l.lost_amount)                        AS lost_sales,
       SUM(l.qty_del - l.qty_ret)                AS units,
       SUM(l.qty_ret * l.net_price)              AS returns_value
FROM fact_order_line l
JOIN dim_date d    ON d.date_key = l.date_key
JOIN dim_product p ON p.sku_id = l.sku_id
GROUP BY ALL;

-- Nivel de servicio mensual (OTIF) y fricción operativa por zona y canal
CREATE OR REPLACE VIEW v_service_monthly AS
SELECT d.year_month, o.zone_id, o.channel,
       COUNT(*)                                            AS orders,
       SUM(CASE WHEN o.status = 'Entregado' THEN 1 END)    AS delivered,
       SUM(o.otif::INT)                                    AS otif_orders,
       SUM(o.on_time::INT)                                 AS on_time_orders,
       SUM(o.in_full::INT)                                 AS in_full_orders,
       SUM(o.credit_blocked::INT)                          AS blocked_orders,
       SUM(o.credit_rejected::INT)                         AS rejected_orders,
       SUM(o.reinvoiced::INT)                              AS reinvoiced_orders,
       SUM(GREATEST(o.delivery_attempts - 1, 0))           AS failed_attempts,
       SUM(CASE WHEN NOT o.credit_blocked AND NOT o.reinvoiced AND o.delivery_attempts = 1
                     AND o.status = 'Entregado' THEN 1 ELSE 0 END) AS touchless_orders
FROM fact_order o JOIN dim_date d ON d.date_key = o.date_key
GROUP BY ALL;

-- Cuentas por cobrar a fin de mes y DSO (método de cuenta por cobrar / ventas a crédito 90d)
CREATE OR REPLACE VIEW v_dso_monthly AS
WITH months AS (
    SELECT DISTINCT last_day(date_key) AS eom FROM dim_date WHERE date_key <= DATE '2026-11-30'
), ar AS (
    SELECT m.eom, SUM(i.amount) AS ar_balance,
           SUM(CASE WHEN i.due_date < m.eom THEN i.amount ELSE 0 END) AS ar_overdue,
           SUM(CASE WHEN m.eom - i.due_date > 30 THEN i.amount ELSE 0 END) AS ar_over_30
    FROM months m
    JOIN fact_invoice i ON i.issue_date <= m.eom AND (i.paid_date IS NULL OR i.paid_date > m.eom)
    WHERE i.credit_terms > 0
    GROUP BY m.eom
), sales AS (
    SELECT m.eom, SUM(i.amount) AS credit_sales_90d
    FROM months m
    JOIN fact_invoice i ON i.issue_date > m.eom - INTERVAL 90 DAY AND i.issue_date <= m.eom
    WHERE i.credit_terms > 0
    GROUP BY m.eom
)
SELECT strftime(ar.eom, '%Y-%m') AS year_month, ar.ar_balance, ar.ar_overdue, ar.ar_over_30,
       s.credit_sales_90d, ar.ar_balance / s.credit_sales_90d * 90 AS dso
FROM ar JOIN sales s USING (eom)
ORDER BY 1;

-- Antigüedad de cartera al corte
CREATE OR REPLACE VIEW v_ar_aging AS
SELECT c.zone_id, c.channel,
       CASE WHEN DATE '2026-11-30' <= i.due_date THEN '0 Por vencer'
            WHEN DATE '2026-11-30' - i.due_date <= 15 THEN '1 1-15 días'
            WHEN DATE '2026-11-30' - i.due_date <= 30 THEN '2 16-30 días'
            WHEN DATE '2026-11-30' - i.due_date <= 60 THEN '3 31-60 días'
            ELSE '4 +60 días' END AS bucket,
       COUNT(*) AS invoices, SUM(i.amount) AS amount
FROM fact_invoice i JOIN dim_customer c USING (customer_id)
WHERE i.paid_date IS NULL AND i.credit_terms > 0
GROUP BY ALL;

-- Costo logístico por zona (rutas diarias: camiones de 26 paradas)
CREATE OR REPLACE VIEW v_route_cost AS
WITH daily AS (
    SELECT a.date_key, a.zone_id, COUNT(*) AS drops,
           SUM(CASE WHEN a.result = 'Fallida' THEN 1 ELSE 0 END) AS failed
    FROM fact_delivery_attempt a GROUP BY ALL
)
SELECT d.date_key, d.zone_id, d.drops, d.failed,
       CEIL(d.drops / 26.0)                                     AS trucks,
       CEIL(d.drops / 26.0) * z.base_km + d.drops * z.km_per_drop AS km,
       CEIL(d.drops / 26.0) * 380 + (CEIL(d.drops / 26.0) * z.base_km + d.drops * z.km_per_drop) * 1.9 AS route_cost
FROM daily d JOIN dim_zone z USING (zone_id);

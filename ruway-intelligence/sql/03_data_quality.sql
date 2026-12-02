-- =====================================================================
-- RUWAY · Controles de calidad de datos (cada fila = 1 control)
-- =====================================================================
CREATE OR REPLACE TABLE dq_results AS
SELECT 'Unicidad'    AS dimension, 'fact_order.order_id es único' AS check_name,
       (SELECT COUNT(*) - COUNT(DISTINCT order_id) FROM fact_order) AS failures, (SELECT COUNT(*) FROM fact_order) AS total
UNION ALL
SELECT 'Integridad', 'Toda línea tiene un pedido válido',
       (SELECT COUNT(*) FROM read_parquet('{RAW}/order_lines.parquet') l LEFT JOIN fact_order o USING (order_id) WHERE o.order_id IS NULL),
       (SELECT COUNT(*) FROM fact_order_line)
UNION ALL
SELECT 'Integridad', 'Todo pedido tiene cliente en dim_customer',
       (SELECT COUNT(*) FROM fact_order o LEFT JOIN dim_customer c USING (customer_id) WHERE c.customer_id IS NULL),
       (SELECT COUNT(*) FROM fact_order)
UNION ALL
SELECT 'Integridad', 'Todo SKU vendido existe en dim_product',
       (SELECT COUNT(*) FROM fact_order_line l LEFT JOIN dim_product p USING (sku_id) WHERE p.sku_id IS NULL),
       (SELECT COUNT(*) FROM fact_order_line)
UNION ALL
SELECT 'Validez', 'Cantidad entregada <= cantidad pedida',
       (SELECT COUNT(*) FROM fact_order_line WHERE qty_del > qty_req), (SELECT COUNT(*) FROM fact_order_line)
UNION ALL
SELECT 'Validez', 'Devolución <= cantidad entregada',
       (SELECT COUNT(*) FROM fact_order_line WHERE qty_ret > qty_del), (SELECT COUNT(*) FROM fact_order_line)
UNION ALL
SELECT 'Validez', 'Descuento dentro de 0%-25%',
       (SELECT COUNT(*) FROM fact_order_line WHERE disc_pct < 0 OR disc_pct > 0.25), (SELECT COUNT(*) FROM fact_order_line)
UNION ALL
SELECT 'Consistencia', 'Vencimiento = emisión + plazo',
       (SELECT COUNT(*) FROM fact_invoice WHERE due_date <> issue_date + CAST(credit_terms AS INTEGER)), (SELECT COUNT(*) FROM fact_invoice)
UNION ALL
SELECT 'Consistencia', 'Entrega posterior a la creación del pedido',
       (SELECT COUNT(*) FROM fact_order WHERE status = 'Entregado' AND delivered_ts < created_ts),
       (SELECT COUNT(*) FROM fact_order WHERE status = 'Entregado')
UNION ALL
SELECT 'Consistencia', 'Cabecera = suma de líneas (S/ ±1)',
       (SELECT COUNT(*) FROM fact_order o JOIN (SELECT order_id, SUM(net_amount) s FROM fact_order_line GROUP BY 1) l USING (order_id)
         WHERE o.status = 'Entregado' AND ABS(o.net_amount - l.s) > 1),
       (SELECT COUNT(*) FROM fact_order WHERE status = 'Entregado')
UNION ALL
SELECT 'Completitud', 'Pedidos con fecha prometida',
       (SELECT COUNT(*) FROM fact_order WHERE status = 'Entregado' AND promised_date IS NULL),
       (SELECT COUNT(*) FROM fact_order WHERE status = 'Entregado')
UNION ALL
SELECT 'Completitud', 'Event log: cada pedido inicia con "Pedido registrado"',
       (SELECT COUNT(*) FROM fact_order o WHERE NOT EXISTS (
            SELECT 1 FROM fact_event_log e WHERE e.case_id = o.order_id AND e.activity = 'Pedido registrado')),
       (SELECT COUNT(*) FROM fact_order)
UNION ALL
SELECT 'Oportunidad', 'Stock final no negativo',
       (SELECT COUNT(*) FROM fact_inventory_daily WHERE stock_end_units < -1e-6), (SELECT COUNT(*) FROM fact_inventory_daily);

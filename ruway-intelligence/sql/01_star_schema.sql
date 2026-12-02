-- =====================================================================
-- RUWAY · Modelo estrella (DuckDB) — Distribuidora Qhatu S.A.C. (ficticia)
-- Capa "gold" sobre los archivos parquet de data/raw.
-- {RAW} se reemplaza en tiempo de ejecución por la ruta de data/raw.
-- =====================================================================

-- ---------- dimensiones
CREATE OR REPLACE TABLE dim_date AS
SELECT d::DATE                                   AS date_key,
       year(d)                                   AS year,
       month(d)                                  AS month,
       strftime(d, '%Y-%m')                      AS year_month,
       quarter(d)                                AS quarter,
       isodow(d)                                 AS iso_dow,
       weekofyear(d)                             AS iso_week,
       date_trunc('week', d)::DATE               AS week_start,
       isodow(d) = 7                             AS is_sunday
FROM range(DATE '2025-01-01', DATE '2026-12-31', INTERVAL 1 DAY) t(d);

CREATE OR REPLACE TABLE dim_zone     AS SELECT * FROM read_parquet('{RAW}/zones.parquet');
CREATE OR REPLACE TABLE dim_cd       AS SELECT * FROM read_parquet('{RAW}/cds.parquet');
CREATE OR REPLACE TABLE dim_seller   AS SELECT * FROM read_parquet('{RAW}/sellers.parquet');
CREATE OR REPLACE TABLE dim_product  AS SELECT * FROM read_parquet('{RAW}/products.parquet');
CREATE OR REPLACE TABLE dim_customer AS
SELECT customer_id, customer, channel, zone_id, cd_id, seller_id, credit_terms, credit_limit,
       start_date::DATE AS start_date,
       CASE WHEN credit_terms = 0 THEN 'Contado' ELSE 'Crédito ' || credit_terms || 'd' END AS payment_terms
FROM read_parquet('{RAW}/customers.parquet');

-- ---------- hechos
CREATE OR REPLACE TABLE fact_order AS
SELECT order_id, customer_id, seller_id, zone_id, cd_id, channel, capture_channel,
       order_date::DATE AS date_key, created_ts, promised_date::DATE AS promised_date,
       delivered_ts, status, credit_terms,
       credit_blocked, block_reason, approval_hours, credit_rejected,
       reinvoiced, reinvoice_stage, delivery_window, delivery_attempts, fail_reason,
       on_time, in_full, otif,
       n_lines, qty_req, qty_del, req_amount, gross_amount, net_amount, cost_amount, lost_amount
FROM read_parquet('{RAW}/orders.parquet');

CREATE OR REPLACE TABLE fact_order_line AS
SELECT l.*, o.date_key, o.customer_id, o.seller_id, o.zone_id, o.channel
FROM read_parquet('{RAW}/order_lines.parquet') l
JOIN fact_order o USING (order_id);

CREATE OR REPLACE TABLE fact_invoice AS
SELECT invoice_id, order_id, customer_id, issue_date::DATE AS issue_date, due_date::DATE AS due_date,
       amount, paid_date::DATE AS paid_date, credit_terms,
       CASE WHEN paid_date IS NULL THEN 'Pendiente' ELSE 'Pagada' END AS status
FROM read_parquet('{RAW}/invoices.parquet');

CREATE OR REPLACE TABLE fact_inventory_daily AS
SELECT sku_id, cd_id, date::DATE AS date_key, demand_units, sold_units, stock_end_units, unit_cost,
       stock_end_units * unit_cost AS stock_value
FROM read_parquet('{RAW}/inventory_daily.parquet');

CREATE OR REPLACE TABLE fact_delivery_attempt AS
SELECT order_id, attempt, date::DATE AS date_key, zone_id, "window" AS delivery_window, channel, result, reason
FROM read_parquet('{RAW}/delivery_attempts.parquet');

CREATE OR REPLACE TABLE fact_event_log AS
SELECT case_id, activity, ts, resource FROM read_parquet('{RAW}/event_log.parquet');

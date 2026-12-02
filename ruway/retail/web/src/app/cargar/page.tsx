"use client";
import { useEffect, useMemo, useState } from "react";
import { Card, Icon, Segmented } from "@/components/ui";
import { chName } from "@/components/shell";
import { Loading } from "@/components/loading";
import { useAnalysis } from "@/lib/use";

type Rec = { fecha: string; hora: string; canal_id: string; ubicacion_id: string; sku: string; cantidad: number; precio_unit: number; descuento_pct: number; medio_pago: string; departamento: string; cliente_id?: string; vendedor_id?: string };
const MEDIOS = ["Tarjeta de crédito", "Tarjeta de débito", "Efectivo", "Yape", "Plin", "Transferencia", "PagoEfectivo", "Pasarela marketplace", "Crédito empresa"];

/** Validación idéntica a la del servidor (Apps Script): el servidor vuelve a validar todo. */
function validate(r: Rec, skus: string[], stores: string[], chans: string[]) {
  const e: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.fecha) || r.fecha < "2025-01-01") e.push("fecha");
  if (!chans.includes(r.canal_id)) e.push("canal");
  if (!stores.includes(r.ubicacion_id)) e.push("ubicación");
  if (!skus.includes(r.sku)) e.push("producto");
  if (!(Number.isInteger(r.cantidad) && r.cantidad >= 1 && r.cantidad <= 50)) e.push("cantidad");
  if (!(r.precio_unit > 0 && r.precio_unit <= 20000)) e.push("precio");
  if (!(r.descuento_pct >= 0 && r.descuento_pct <= 0.5)) e.push("descuento");
  if (!MEDIOS.includes(r.medio_pago)) e.push("medio de pago");
  return e;
}

export default function Cargar() {
  const A = useAnalysis();
  const [mode, setMode] = useState<"uno" | "lote">("uno");
  const [rec, setRec] = useState<Rec>({ fecha: "2026-12-31", hora: "12:00", canal_id: "C1", ubicacion_id: "T01", sku: "P09", cantidad: 1, precio_unit: 0, descuento_pct: 0, medio_pago: "Yape", departamento: "Lima" });
  const [csv, setCsv] = useState("fecha,canal_id,ubicacion_id,sku,cantidad,precio_unit,medio_pago\n2026-12-31,C2,T00,P12,1,1099,Tarjeta de crédito");
  const [status, setStatus] = useState<{ kind: "ok" | "err" | "info"; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const cat = useMemo(() => A && { skus: A.P.productos.map((p) => p.sku), stores: A.P.tiendas.map((t) => t.id), chans: A.P.canales.map((c) => c.id) }, [A]);
  useEffect(() => { if (A && !rec.precio_unit) { const p = A.P.productos.find((x) => x.sku === rec.sku); if (p && typeof p.precio === "number") setRec((r) => ({ ...r, precio_unit: p.precio as number })); } }, [A, rec.precio_unit, rec.sku]);
  if (!A || !cat) return <Loading />;
  const { P, tr, fmt } = A;
  const errs = validate(rec, cat.skus, cat.stores, cat.chans);
  const batch = csv.trim().split(/\r?\n/).slice(1).filter(Boolean).slice(0, 200).map((line) => {
    const [fecha, canal_id, ubicacion_id, sku, cantidad, precio_unit, medio_pago] = line.split(",").map((x) => x.trim());
    const r: Rec = { fecha, hora: "12:00", canal_id, ubicacion_id, sku, cantidad: Number(cantidad), precio_unit: Number(precio_unit), descuento_pct: 0, medio_pago, departamento: "Lima" };
    return { r, e: validate(r, cat.skus, cat.stores, cat.chans) };
  });
  const send = async (registros: Rec[]) => {
    setBusy(true); setStatus({ kind: "info", msg: tr("Enviando…", "Sending…") });
    try {
      const res = await fetch("/api/retail/upload", { method: "POST", headers: { "content-type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ registros }) });
      const j = await res.json().catch(() => ({}));
      if (res.status === 401 || res.status === 403) setStatus({ kind: "err", msg: tr("Necesitas iniciar sesión con Cloudflare Access para cargar datos.", "You need to sign in with Cloudflare Access to upload data.") });
      else if (!res.ok || !j.ok) setStatus({ kind: "err", msg: res.status === 404 ? tr("El área privada se activa al publicar RUWAY en Cloudflare (modo demostración).", "The private area turns on once RUWAY is published on Cloudflare (demo mode).") : tr(`No se pudo guardar: ${j.error || res.status}`, `Could not save: ${j.error || res.status}`) });
      else setStatus({ kind: "ok", msg: tr(`Listo: ${j.aplicados} registro(s) guardado(s) en la hoja maestra. El tablero se actualiza en los próximos 30 minutos.`, `Done: ${j.aplicados} record(s) saved to the master sheet. The dashboard updates within 30 minutes.`) });
    } catch { setStatus({ kind: "err", msg: tr("Sin conexión con el servidor (modo demostración).", "No server connection (demo mode).") }); }
    setBusy(false);
  };
  const set = (k: keyof Rec, v: string | number) => setRec({ ...rec, [k]: v });
  const prod = P.productos.find((p) => p.sku === rec.sku);

  return (
    <div className="page">
      <div className="page-intro">
        <p>{tr("Registra ventas nuevas sin abrir la hoja. Cada dato se valida aquí y otra vez en el servidor antes de guardarse en RET_20_PEDIDOS y RET_21_DETALLE; todo queda en la bitácora.", "Record new sales without opening the sheet. Each value is validated here and again on the server before being saved to RET_20_PEDIDOS and RET_21_DETALLE; everything is logged.")}</p>
        <Segmented label={tr("Modo", "Mode")} value={mode} onChange={setMode} options={[{ v: "uno", l: tr("Un pedido", "One order") }, { v: "lote", l: tr("Lote (CSV)", "Batch (CSV)") }]} />
      </div>
      <div className="notice" style={{ display: "flex", gap: 10, alignItems: "center" }}><Icon name="lock" />{tr("Área privada: solo administradores autorizados en Cloudflare Access (código por correo, sin contraseñas). Las claves de Google nunca llegan al navegador.", "Private area: only administrators authorized in Cloudflare Access (email code, no passwords). Google keys never reach the browser.")}</div>
      {mode === "uno" ? (
        <Card title={["Nuevo pedido", "New order"]} sub={prod ? `${prod.nombre} · ${tr("precio de lista", "list price")} ${typeof prod.precio === "number" ? fmt.moneyFull(prod.precio) : prod.precio}` : ""}
          what={tr("Formulario para registrar un pedido con un producto.", "Form to record a one-product order.")} why={tr("Evita errores de digitación en la hoja: los catálogos y rangos se controlan.", "Prevents typing errors in the sheet: catalogs and ranges are enforced.")}>
          <form className="form-grid" onSubmit={(e) => { e.preventDefault(); if (!errs.length) send([rec]); }}>
            <label className={`field ${errs.includes("fecha") ? "err" : ""}`}>{tr("Fecha", "Date")}<input type="date" value={rec.fecha} min="2025-01-01" onChange={(e) => set("fecha", e.target.value)} required /></label>
            <label className="field">{tr("Hora", "Time")}<input type="time" value={rec.hora} onChange={(e) => set("hora", e.target.value)} /></label>
            <label className="field">{tr("Canal", "Channel")}<select value={rec.canal_id} onChange={(e) => set("canal_id", e.target.value)}>{P.canales.map((c) => <option key={c.id} value={c.id}>{chName(c.id, tr)}</option>)}</select></label>
            <label className="field">{tr("Ubicación", "Location")}<select value={rec.ubicacion_id} onChange={(e) => set("ubicacion_id", e.target.value)}>{P.tiendas.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}</select></label>
            <label className="field">{tr("Producto", "Product")}<select value={rec.sku} onChange={(e) => { const p = P.productos.find((x) => x.sku === e.target.value); setRec({ ...rec, sku: e.target.value, precio_unit: typeof p?.precio === "number" ? p.precio : rec.precio_unit }); }}>{P.productos.map((p) => <option key={p.sku} value={p.sku}>{p.nombre}</option>)}</select></label>
            <label className={`field ${errs.includes("cantidad") ? "err" : ""}`}>{tr("Cantidad", "Quantity")}<input type="number" min={1} max={50} step={1} value={rec.cantidad} onChange={(e) => set("cantidad", Number(e.target.value))} /><span className="hint">1–50</span></label>
            <label className={`field ${errs.includes("precio") ? "err" : ""}`}>{tr("Precio unitario con IGV (S/)", "Unit price incl. VAT (PEN)")}<input type="number" min={1} max={20000} step="0.01" value={rec.precio_unit} onChange={(e) => set("precio_unit", Number(e.target.value))} /></label>
            <label className={`field ${errs.includes("descuento") ? "err" : ""}`}>{tr("Descuento", "Discount")}<input type="number" min={0} max={50} step="0.5" value={Math.round(rec.descuento_pct * 1000) / 10} onChange={(e) => set("descuento_pct", Number(e.target.value) / 100)} /><span className="hint">%</span></label>
            <label className="field">{tr("Medio de pago", "Payment method")}<select value={rec.medio_pago} onChange={(e) => set("medio_pago", e.target.value)}>{MEDIOS.map((m) => <option key={m}>{m}</option>)}</select></label>
            <label className="field">{tr("Departamento de entrega", "Delivery department")}<select value={rec.departamento} onChange={(e) => set("departamento", e.target.value)}>{P.departamentos.map((d) => <option key={d}>{d}</option>)}</select></label>
            <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap", paddingTop: 6, borderTop: "1px solid var(--border)" }}>
              <span>{tr("Total con IGV", "Total incl. VAT")}: <b style={{ fontSize: "1.15rem" }}>{fmt.moneyFull(rec.precio_unit * rec.cantidad * (1 - rec.descuento_pct))}</b></span>
              <button className="btn primary" type="submit" disabled={busy || errs.length > 0}><Icon name="upload" size={16} />{tr("Guardar pedido", "Save order")}</button>
            </div>
          </form>
          {errs.length > 0 && <p className="small down">{tr("Revisa: ", "Check: ")}{errs.join(", ")}</p>}
        </Card>
      ) : (
        <Card title={["Carga en lote", "Batch upload"]} sub={tr("Pega filas CSV con encabezado (máximo 200)", "Paste CSV rows with a header (max 200)")}
          what={tr("Permite subir muchos pedidos a la vez desde otro sistema o un Excel.", "Uploads many orders at once from another system or a spreadsheet.")} why={tr("Las filas con errores se muestran y no se envían.", "Rows with errors are shown and not sent.")}>
          <label className="field">{tr("Datos CSV", "CSV data")}<textarea rows={6} value={csv} onChange={(e) => setCsv(e.target.value)} style={{ borderRadius: 11, border: "1px solid var(--border-strong)", background: "var(--surface-2)", padding: 12, fontFamily: "ui-monospace, monospace", fontSize: ".82rem" }} /></label>
          <div className="table-wrap"><table className="tbl"><thead><tr><th>#</th><th>{tr("Fecha", "Date")}</th><th>{tr("Canal", "Channel")}</th><th>SKU</th><th className="num">{tr("Cant.", "Qty")}</th><th className="num">{tr("Precio", "Price")}</th><th>{tr("Estado", "Status")}</th></tr></thead>
            <tbody>{batch.map((b, i) => <tr key={i}><td>{i + 1}</td><td>{b.r.fecha}</td><td>{b.r.canal_id}</td><td>{b.r.sku}</td><td className="num">{b.r.cantidad}</td><td className="num">{b.r.precio_unit}</td><td className={b.e.length ? "down" : "up"}>{b.e.length ? b.e.join(", ") : tr("Válida", "Valid")}</td></tr>)}</tbody></table></div>
          <button className="btn primary" type="button" style={{ alignSelf: "flex-start" }} disabled={busy || !batch.some((b) => !b.e.length)} onClick={() => send(batch.filter((b) => !b.e.length).map((b) => b.r))}><Icon name="upload" size={16} />{tr(`Enviar ${batch.filter((b) => !b.e.length).length} filas válidas`, `Send ${batch.filter((b) => !b.e.length).length} valid rows`)}</button>
        </Card>
      )}
      {status && <div className="notice" role="status" style={{ borderLeft: `3px solid var(--${status.kind === "ok" ? "good" : status.kind === "err" ? "bad" : "accent"})` }}>{status.msg}</div>}
    </div>
  );
}

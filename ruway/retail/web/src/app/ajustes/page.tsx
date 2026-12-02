"use client";
import { STYLES, useSettings, type StyleId } from "@/core/settings";
import { Card, Segmented } from "@/components/ui";

const GLOSARIO: [string, string, string, string][] = [
  ["Venta neta", "Net sales", "Monto cobrado sin IGV, después de descuentos. Es la base de todos los análisis.", "Amount charged excluding VAT, after discounts. The basis of every analysis."],
  ["Margen bruto", "Gross margin", "Venta neta menos el costo de los productos. En % se divide entre la venta neta.", "Net sales minus product cost. As % it is divided by net sales."],
  ["Margen de contribución", "Contribution margin", "Margen bruto menos comisiones de canal, costo de atención y envío: lo que realmente deja cada venta.", "Gross margin minus channel fees, service and shipping costs: what each sale really earns."],
  ["Ticket promedio", "Average ticket", "Monto con IGV por pedido.", "Amount including VAT per order."],
  ["Conversión en tienda", "In-store conversion", "Tickets ÷ visitantes contados en la puerta.", "Tickets ÷ visitors counted at the door."],
  ["Conversión web", "Web conversion", "Pedidos ÷ sesiones de la página web.", "Orders ÷ website sessions."],
  ["Abandono", "Abandonment", "Llamadas en que el cliente colgó antes de ser atendido ÷ llamadas recibidas.", "Calls where the customer hung up before being answered ÷ calls received."],
  ["Venta perdida", "Lost sales", "Demanda que no se atendió por falta de stock, valorizada al precio de venta.", "Demand not served due to stockouts, valued at selling price."],
  ["Tasa de adjunto", "Attach rate", "Porcentaje de productos principales vendidos con garantía o accesorio.", "Share of main products sold with a warranty or accessory."],
  ["DSO", "DSO", "Días de venta a crédito pendientes de cobro.", "Days of credit sales still uncollected."],
  ["Pronóstico", "Forecast", "Mismo mes del año anterior × crecimiento interanual reciente, con banda al 80%.", "Same month last year × recent YoY growth, with an 80% band."],
];
const FAMILIA = [["Retail", "Activo", "Active"], ["Wholesale", "Próximamente", "Coming soon"], ["Logistics", "Próximamente", "Coming soon"], ["Medic", "Próximamente", "Coming soon"], ["Legal", "Próximamente", "Coming soon"], ["Construction", "Próximamente", "Coming soon"], ["Academic", "Próximamente", "Coming soon"]];

export default function Ajustes() {
  const { style, setStyle, mode, setMode, lang, setLang, tr } = useSettings();
  return (
    <div className="page">
      <div className="grid">
        <Card className="s12" title={["Estilo visual", "Visual style"]} sub={tr("Elige la personalidad del tablero; cada estilo funciona en modo claro y oscuro", "Pick the dashboard's personality; every style works in light and dark mode")}
          what={tr("Cambia colores, superficies, radios y tipografía de toda la aplicación al instante.", "Instantly changes colors, surfaces, radii and typography across the app.")}
          why={tr("Permite presentar RUWAY con la identidad de cada cliente o adaptarlo a una sala de reuniones.", "Lets you present RUWAY in each client's identity or adapt it to a meeting room.")}
          right={<Segmented label={tr("Modo", "Mode")} value={mode} onChange={setMode} options={[{ v: "light", l: tr("Claro", "Light") }, { v: "dark", l: tr("Oscuro", "Dark") }]} />}>
          <div className="styles-grid">
            {STYLES.map((s) => (
              <button key={s.id} type="button" className="style-card" aria-pressed={style === s.id} onClick={() => setStyle(s.id as StyleId)}>
                <div className="sw-row">{s.swatch.map((c) => <span key={c} style={{ background: c }} />)}</div>
                <div className="meta"><b>{tr(s.es, s.en)}</b><span>{tr(s.descEs, s.descEn)}</span></div>
              </button>))}
          </div>
        </Card>
        <Card className="s6" title={["Idioma", "Language"]} sub={tr("ES + EN muestra el inglés debajo de cada título", "ES + EN shows English under each title")}
          what={tr("Cambia todos los textos, números y fechas.", "Changes all text, numbers and dates.")} why={tr("Útil para clientes y reclutadores internacionales.", "Useful for international clients and recruiters.")}>
          <Segmented label={tr("Idioma", "Language")} value={lang} onChange={setLang} options={[{ v: "es", l: "Español" }, { v: "en", l: "English" }, { v: "bi", l: "Español + English" }]} />
          <div className="table-wrap" style={{ marginTop: 14 }}><table className="tbl"><tbody>
            <tr><td className="muted">{tr("Moneda", "Currency")}</td><td className="num"><b>S/ 1,234,567.89</b></td></tr>
            <tr><td className="muted">{tr("Fechas", "Dates")}</td><td className="num"><b>{tr("31 dic 2026", "Dec 31, 2026")}</b></td></tr>
            <tr><td className="muted">{tr("Zona horaria", "Time zone")}</td><td className="num"><b>America/Lima (UTC−5)</b></td></tr>
            <tr><td className="muted">{tr("Impuesto", "Tax")}</td><td className="num"><b>IGV 18%</b></td></tr>
          </tbody></table></div>
        </Card>
        <Card className="s6" title={["Familia RUWAY", "RUWAY family"]} sub={tr("Un núcleo común, un producto por rubro", "One shared core, one product per industry")}
          what={tr("Cada rubro tiene su propia hoja maestra, su propio servidor y su propia web.", "Each industry has its own master sheet, server and website.")} why={tr("Los datos de un cliente nunca se mezclan con los de otro.", "One client's data never mixes with another's.")}>
          <div className="legend" style={{ gap: 8 }}>{FAMILIA.map(([n, es, en]) => <span key={n} className="chip" style={{ cursor: "default" }}>RUWAY {n} · <span className={es === "Activo" ? "up" : "muted"}>{tr(es, en)}</span></span>)}</div>
        </Card>
        <Card className="s7" title={["Glosario de indicadores", "Metrics glossary"]} sub={tr("Cómo se calcula cada cifra", "How each figure is computed")}
          what={tr("Definición exacta de cada indicador del tablero.", "Exact definition of each dashboard metric.")} why={tr("Todos leen las cifras igual: gerencia, ventas y finanzas.", "Everyone reads figures the same way: management, sales and finance.")}>
          <div className="table-wrap"><table className="tbl"><tbody>{GLOSARIO.map((g) => <tr key={g[0]}><td style={{ whiteSpace: "normal", width: "28%" }}><b>{tr(g[0], g[1])}</b></td><td style={{ whiteSpace: "normal" }}>{tr(g[2], g[3])}</td></tr>)}</tbody></table></div>
        </Card>
        <Card className="s5" title={["Datos, seguridad y licencias", "Data, security and licenses"]} sub={tr("Transparencia técnica", "Technical transparency")}
          what={tr("Cómo viajan los datos y qué protege cada capa.", "How data flows and what each layer protects.")} why={tr("Un cliente necesita saber que su información está segura antes de conectarla.", "A client needs to know their information is safe before connecting it.")}>
          <ul style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6, fontSize: ".86rem" }}>
            <li>{tr("Base de datos: una hoja maestra de Google Sheets privada por cliente.", "Database: one private Google Sheets master file per client.")}</li>
            <li>{tr("Puente: Apps Script con firma HMAC-SHA256, fecha y nonce (no acepta pedidos repetidos ni alterados).", "Bridge: Apps Script with HMAC-SHA256 signature, timestamp and nonce (rejects replayed or tampered requests).")}</li>
            <li>{tr("Servidor: Cloudflare con la clave guardada como secreto, caché y límite de peticiones.", "Server: Cloudflare with the key stored as a secret, caching and rate limiting.")}</li>
            <li>{tr("Área privada: Cloudflare Access con código por correo; el servidor verifica el token firmado.", "Private area: Cloudflare Access with email codes; the server verifies the signed token.")}</li>
            <li>{tr("Web: política de seguridad de contenido, sin cookies de rastreo y sin scripts de terceros.", "Web: content security policy, no tracking cookies and no third-party scripts.")}</li>
            <li>{tr("Datos de la demo: 100% ficticios (RUWAY Store – Technology Demo).", "Demo data: 100% fictional (RUWAY Store – Technology Demo).")}</li>
            <li className="muted">{tr("Licencias: ECharts (Apache-2.0), mapa del Perú de juaneladio/peru-geojson (MPL-2.0), Manrope y Newsreader (SIL OFL).", "Licenses: ECharts (Apache-2.0), Peru map from juaneladio/peru-geojson (MPL-2.0), Manrope and Newsreader (SIL OFL).")}</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

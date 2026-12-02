"""Construye la hoja maestra de RUWAY Retail (.xlsx) a partir del motor de datos.

Uso:  python build_xlsx.py <tablas.json> <salida.xlsx>
El JSON lo produce dump-tables.js (mismo motor que usará Apps Script), así la hoja
subida a Google Drive y la demo offline tienen exactamente los mismos datos.
Fechas y horas se guardan como texto ISO (AAAA-MM-DD / HH:MM) para que no cambien con la zona horaria.
"""
import json
import sys

from openpyxl import Workbook
from openpyxl.cell import WriteOnlyCell
from openpyxl.styles import Alignment, Font, PatternFill

TAB_COLORS = {"Sistema": "1D1D1F", "Resumen": "0A66FF", "Maestro": "14B8A6", "Hechos": "A3A3A3"}
HEAD_FILL = PatternFill("solid", fgColor="0B1220")
HEAD_FONT = Font(bold=True, color="FFFFFF", name="Arial", size=10)
TITLE_FONT = Font(bold=True, size=14, name="Arial", color="0B1220")
BOLD = Font(bold=True, name="Arial", size=10)

# --------------------------------------------------------------------------- diccionario de datos
DIC = {
    "RET_10_TIENDAS": {
        "tienda_id": "Código de la ubicación (T00 = centro de distribución que atiende los canales online)",
        "nombre": "Nombre comercial", "tipo": "Tienda o centro de distribución", "distrito": "Distrito",
        "provincia": "Provincia", "departamento": "Departamento del Perú", "region": "Agrupación comercial (Lima, Norte, Sur)",
        "lat": "Latitud aproximada (para mapas)", "lon": "Longitud aproximada (para mapas)", "apertura": "Fecha de apertura",
        "area_m2": "Área de venta en m²", "meta_mensual_s": "Meta mensual de venta con IGV (S/)"},
    "RET_11_PRODUCTOS": {
        "sku": "Código del producto", "producto": "Nombre del producto", "linea": "Línea comercial", "marca": "Marca",
        "precio_lista_s": "Precio de lista con IGV (S/); la garantía es un % del producto",
        "costo_unit_s": "Costo unitario sin IGV (S/)", "requiere_instalacion": "Si ofrece servicio de instalación",
        "admite_garantia": "Si admite garantía extendida", "tipo_logistico": "Pesado, medio, liviano o servicio (define el costo de envío)",
        "es_servicio": "Sí = servicio sin inventario"},
    "RET_12_CANALES": {
        "canal_id": "Código del canal", "canal": "Nombre del canal", "tipo": "Tipo de canal",
        "comision_2025": "Comisión sobre la venta en 2025", "comision_desde_jul2026": "Comisión desde julio 2026",
        "costo_operativo_pedido_s": "Costo operativo por pedido (atención, pasarela, plataforma) en S/"},
    "RET_13_VENDEDORES": {
        "vendedor_id": "Código del vendedor o agente", "nombre": "Nombre (ficticio)", "ubicacion_id": "Tienda o centro donde trabaja",
        "canal_id": "Canal que atiende", "fecha_ingreso": "Fecha de ingreso", "meta_mensual_s": "Meta mensual de venta (S/)"},
    "RET_14_PROVEEDORES": {
        "proveedor_id": "Código del proveedor", "proveedor": "Razón social (ficticia)", "categoria": "Qué productos abastece",
        "lead_time_dias": "Días entre la orden y la llegada", "plazo_pago_dias": "Días de crédito que otorga"},
    "RET_15_CLIENTES": {
        "cliente_id": "C = persona, E = empresa", "tipo": "Persona o empresa", "nombre": "Nombre o razón social (ficticio)",
        "departamento": "Departamento de residencia o entrega", "fecha_alta": "Fecha de la primera compra",
        "canal_alta": "Canal de la primera compra", "ruway_club": "Pertenece al programa de fidelización",
        "condicion_pago": "Contado o días de crédito (solo empresas)"},
    "RET_16_CAMPANAS": {
        "promo_id": "Código de la campaña", "campana": "Nombre de la campaña", "inicio": "Fecha de inicio", "fin": "Fecha de fin",
        "tipo": "Campaña o Cyber", "mult_online": "Multiplicador esperado de demanda online",
        "mult_tienda": "Multiplicador esperado de demanda en tienda", "descuento_extra": "Descuento promocional típico"},
    "RET_20_PEDIDOS": {
        "pedido_id": "Código único del pedido", "fecha": "Fecha (AAAA-MM-DD)", "hora": "Hora (HH:MM)", "canal_id": "Canal de venta",
        "ubicacion_id": "Tienda que vende o centro que despacha", "cliente_id": "Cliente", "vendedor_id": "Vendedor o agente (vacío en web y marketplace)",
        "comprobante_tipo": "Boleta o factura electrónica", "comprobante_nro": "Serie y correlativo del comprobante",
        "medio_pago": "Tarjeta, Yape, Plin, efectivo, transferencia, etc.", "cuotas": "Cuotas con tarjeta de crédito",
        "entrega": "Despacho a domicilio, recojo o lleva en tienda", "departamento_destino": "Departamento de entrega",
        "dias_entrega": "Días hasta la entrega (0 = inmediata)", "subtotal_s": "Precio de lista × cantidad, con IGV",
        "descuento_s": "Descuentos aplicados, con IGV", "total_s": "Monto cobrado al cliente, con IGV",
        "venta_neta_s": "Total sin IGV (base de todos los análisis)", "igv_s": "IGV (18%)", "costo_s": "Costo de los productos, sin IGV",
        "comision_s": "Comisión pagada al canal (marketplace, pasarela web)", "costo_operativo_s": "Costo de atender el pedido",
        "costo_envio_s": "Costo logístico del despacho", "estado": "Entregado, devolución parcial o devuelto", "devuelto_s": "Monto devuelto, con IGV"},
    "RET_21_DETALLE": {
        "pedido_id": "Pedido al que pertenece", "linea": "Número de línea", "sku": "Producto", "cantidad": "Unidades",
        "precio_unit_s": "Precio unitario con IGV", "descuento_pct": "Descuento aplicado (0,05 = 5%)", "descuento_s": "Descuento en soles, con IGV",
        "total_linea_s": "Total de la línea, con IGV", "venta_neta_s": "Total de la línea sin IGV", "costo_s": "Costo sin IGV",
        "cantidad_devuelta": "Unidades devueltas", "motivo_devolucion": "Motivo de la devolución"},
    "RET_30_INVENTARIO": {
        "periodo": "Mes (AAAA-MM)", "ubicacion_id": "Tienda o centro", "sku": "Producto", "stock_inicial": "Unidades al inicio del mes",
        "ingresos": "Unidades recibidas de proveedores", "ventas_unid": "Unidades vendidas", "stock_final": "Unidades al cierre del mes",
        "dias_sin_stock": "Días del mes que cerraron sin stock", "demanda_perdida_unid": "Unidades pedidas que no se pudieron vender",
        "venta_perdida_s": "Venta perdida estimada, con IGV", "valor_stock_s": "Valor del stock final al costo"},
    "RET_40_COMPRAS": {
        "oc_id": "Orden de compra", "fecha": "Fecha de emisión", "proveedor_id": "Proveedor", "ubicacion_id": "Destino",
        "sku": "Producto", "cantidad": "Unidades", "costo_unit_s": "Costo unitario sin IGV", "costo_total_s": "Costo total sin IGV",
        "fecha_llegada": "Fecha de llegada", "fecha_vencimiento": "Vencimiento de la factura del proveedor", "fecha_pago": "Fecha de pago",
        "estado": "Pagada o pendiente"},
    "RET_50_WEB": {
        "fecha": "Día", "sesiones": "Visitas a la web", "carritos": "Sesiones que agregaron al carrito", "checkouts": "Sesiones que iniciaron el pago",
        "pedidos": "Pedidos creados", "pedidos_perdidos_stock": "Pedidos que no se concretaron por falta de stock"},
    "RET_51_CALLCENTER": {
        "fecha": "Día", "llamadas": "Llamadas recibidas", "atendidas": "Llamadas atendidas", "abandonadas": "Llamadas que colgaron antes de ser atendidas",
        "tiempo_medio_min": "Duración media de atención (minutos)", "pedidos": "Pedidos creados", "pedidos_perdidos_stock": "Pedidos perdidos por falta de stock"},
    "RET_52_WHATSAPP": {
        "fecha": "Día", "conversaciones": "Conversaciones iniciadas", "respondidas_5min": "Respondidas en menos de 5 minutos",
        "pedidos": "Pedidos creados", "pedidos_perdidos_stock": "Pedidos perdidos por falta de stock"},
    "RET_53_TRAFICO_TIENDAS": {"fecha": "Día", "tienda_id": "Tienda", "visitantes": "Personas que entraron (contador de puerta)", "tickets": "Ventas realizadas"},
    "RET_60_CUENTAS_COBRAR": {
        "comprobante_nro": "Factura", "pedido_id": "Pedido", "cliente_id": "Empresa cliente", "emision": "Fecha de emisión",
        "vencimiento": "Fecha de vencimiento", "monto_s": "Monto con IGV", "fecha_pago": "Fecha de pago (vacío = pendiente)",
        "dias_atraso": "Días pagados después del vencimiento", "estado": "Pagada, vencida o por vencer"},
    "RET_00_RESUMEN": {
        "periodo": "Mes", "pedidos": "Pedidos", "venta_neta_s": "Venta sin IGV", "margen_bruto_s": "Venta neta menos costo",
        "margen_pct": "Margen bruto / venta neta", "ticket_promedio_s": "Venta con IGV por pedido", "pedidos_online": "Pedidos fuera de tienda",
        "participacion_online": "Pedidos online / total", "devoluciones_s": "Ventas devueltas sin IGV", "venta_perdida_stock_s": "Venta perdida por quiebres"},
    "RET_90_CUBO": {
        "periodo": "Mes", "ubicacion_id": "Tienda o centro", "canal_id": "Canal", "sku": "Producto", "unidades": "Unidades vendidas",
        "venta_neta_s": "Venta sin IGV", "costo_s": "Costo sin IGV", "descuento_s": "Descuento sin IGV", "unidades_devueltas": "Unidades devueltas",
        "venta_devuelta_s": "Venta devuelta sin IGV"},
}


def header_cells(ws, headers):
    row = []
    for h in headers:
        c = WriteOnlyCell(ws, value=h)
        c.font = HEAD_FONT
        c.fill = HEAD_FILL
        c.alignment = Alignment(vertical="center")
        row.append(c)
    return row


def sheet(wb, name, group, headers, rows, widths=None):
    ws = wb.create_sheet(name)
    ws.sheet_properties.tabColor = TAB_COLORS[group]
    ws.freeze_panes = "A2"
    for i, h in enumerate(headers):
        col = chr(65 + i) if i < 26 else "A" + chr(65 + i - 26)
        w = (widths or {}).get(h) or max(12, min(34, len(str(h)) + 4))
        ws.column_dimensions[col].width = w
    ws.append(header_cells(ws, headers))
    for r in rows:
        ws.append(r)
    return ws


def text_sheet(wb, name, group, lines, widths=(28, 110)):
    ws = wb.create_sheet(name)
    ws.sheet_properties.tabColor = TAB_COLORS[group]
    ws.column_dimensions["A"].width = widths[0]
    ws.column_dimensions["B"].width = widths[1]
    for kind, a, b in lines:
        ca = WriteOnlyCell(ws, value=a)
        cb = WriteOnlyCell(ws, value=b)
        if kind == "title":
            ca.font = TITLE_FONT
        elif kind == "h":
            ca.font = BOLD
            cb.font = BOLD
        cb.alignment = Alignment(wrap_text=True, vertical="top")
        ws.append([ca, cb])
    return ws


def main(src, out, only=None):
    data = json.load(open(src, encoding="utf-8"))
    T = data["tables"]
    tabs = data["tabs"]
    wb = Workbook(write_only=True)
    keep = (lambda n: n in only) if only else (lambda n: True)
    _sheet, _text = sheet, text_sheet

    globals()["sheet"] = lambda wb_, name, *a, **k: _sheet(wb_, name, *a, **k) if keep(name) else None
    globals()["text_sheet"] = lambda wb_, name, *a, **k: _text(wb_, name, *a, **k) if keep(name) else None
    text_sheet(wb, "00_LEEME", "Sistema", [
        ("title", "RUWAY Retail · Hoja maestra", ""),
        ("", "Empresa", "RUWAY Store – Technology Demo (empresa y datos 100% ficticios)"),
        ("", "Periodo", "1 de enero de 2025 al 31 de diciembre de 2026 (corte de la demo: 31-dic-2026)"),
        ("", "Moneda", "Soles (S/). Los montos 'venta_neta' no incluyen IGV; 'total' sí lo incluye."),
        ("", "", ""),
        ("h", "Cómo está ordenada", "Cada pestaña empieza con un código que define su orden y su tipo"),
        ("", "00 a 06 · Sistema", "Guía, empresa, diccionario, configuración, usuarios, cargas y bitácora"),
        ("", "RET_00 · Resumen", "Indicadores mensuales listos para el tablero (se recalculan automáticamente)"),
        ("", "RET_10 a RET_16 · Maestros", "Catálogos: tiendas, productos, canales, vendedores, proveedores, clientes, campañas"),
        ("", "RET_20 a RET_60 · Hechos", "Operaciones: pedidos, detalle, inventario, compras, embudos por canal, cuentas por cobrar"),
        ("", "RET_90 · Resumen", "Cubo mensual tienda × canal × producto (se recalcula automáticamente)"),
        ("", "", ""),
        ("h", "Colores de pestaña", ""),
        ("", "Negro", "Sistema"), ("", "Azul", "Resúmenes calculados"), ("", "Aguamarina", "Maestros"), ("", "Plata", "Hechos (operaciones)"),
        ("", "", ""),
        ("h", "Reglas para no romper la conexión", ""),
        ("", "1", "No cambies el nombre de las pestañas ni el de los encabezados (fila 1)."),
        ("", "2", "Agrega datos nuevos debajo de la última fila, o mejor desde el formulario del centro de control."),
        ("", "3", "Fechas en formato AAAA-MM-DD y horas en HH:MM, como texto."),
        ("", "4", "Las pestañas de resumen (azules) se recalculan solas: no las edites a mano."),
        ("", "5", "Esta hoja es privada. La web solo la lee a través de un puente seguro (Apps Script + Cloudflare)."),
        ("", "", ""),
        ("h", "Privacidad", "Los nombres de personas y empresas son inventados. Con clientes reales, cada negocio tendrá su propia hoja separada (Ley N.º 29733)."),
    ])
    emp = data["empresa"]
    text_sheet(wb, "01_EMPRESA", "Sistema", [("title", "Empresa", "")] + [("", k, str(v)) for k, v in [
        ("nombre", emp["nombre"]), ("rubro", emp["rubro"]), ("producto_ruway", "RUWAY Retail · Centro de control"),
        ("pais", emp["pais"]), ("moneda", emp["moneda"]), ("igv", "18%"), ("inicio_datos", "2025-01-01"),
        ("fecha_corte", emp["corte"]), ("pronostico_hasta", "2027-03-31"), ("version_datos", data["version"]), ("nota", emp["nota"])]])

    dic_rows = []
    for name, group, desc in tabs:
        dic_rows.append([name, "", group, desc])
        for col, d in DIC.get(name, {}).items():
            dic_rows.append([name, col, "", d])
    sheet(wb, "02_DICCIONARIO", "Sistema", ["pestana", "columna", "grupo", "descripcion"], dic_rows,
          {"pestana": 24, "columna": 26, "grupo": 12, "descripcion": 90})

    cfg = [
        ["meta_crecimiento_anual", 0.10, "Crecimiento de venta esperado vs año anterior"],
        ["umbral_dias_sin_stock", 3, "Alerta si un producto pasa más de N días sin stock en un mes"],
        ["umbral_abandono_callcenter", 0.15, "Alerta si el abandono de llamadas supera este %"],
        ["umbral_devolucion", 0.04, "Alerta si las devoluciones de una tienda × línea superan este %"],
        ["umbral_descuento_vendedor", 0.06, "Alerta si el descuento promedio de un vendedor supera este %"],
        ["umbral_conversion_web", 0.012, "Alerta si la conversión web cae por debajo de este valor"],
        ["meses_pronostico", 3, "Horizonte del pronóstico (enero a marzo de 2027)"],
        ["telegram_alertas", "desactivado", "Se activa al conectar el bot (ver guía)"],
        ["zona_horaria", "America/Lima", "Zona horaria de los procesos automáticos"],
        ["semilla_datos", 20261231, "Semilla del generador (mismos datos en hoja y demo)"],
    ]
    sheet(wb, "03_CONFIG", "Sistema", ["parametro", "valor", "descripcion"], cfg, {"parametro": 30, "valor": 16, "descripcion": 70})
    sheet(wb, "04_USUARIOS", "Sistema", ["email", "rol", "alcance", "activo", "nota"],
          [["administrador@tu-dominio.com", "Administrador", "Todas las tiendas", "Sí", "Reemplaza por tu correo. El acceso real lo controla Cloudflare Access; aquí no hay contraseñas."]],
          {"email": 32, "nota": 80})
    sheet(wb, "05_CARGAS", "Sistema", ["fecha_carga", "usuario", "tipo_registro", "datos_json", "estado", "mensaje"], [],
          {"datos_json": 60, "mensaje": 40})
    sheet(wb, "06_BITACORA", "Sistema", ["fecha", "proceso", "detalle"],
          [[data["generated"][:19].replace("T", " "), "Creación", "Hoja maestra generada con datos ficticios v" + data["version"]]],
          {"fecha": 20, "proceso": 18, "detalle": 80})

    sm = data["summary"]
    sheet(wb, "RET_00_RESUMEN", "Resumen", sm[0], sm[1:])
    groups = {name: group for name, group, _ in tabs}
    for name in [n for n, _, _ in tabs if n.startswith("RET_") and n not in ("RET_00_RESUMEN", "RET_90_CUBO")]:
        t = T[name]
        sheet(wb, name, groups[name], t["headers"], t["rows"])
    cube = data["cube"]
    sheet(wb, "RET_90_CUBO", "Resumen", cube[0], cube[1:])
    wb.save(out)
    print("ok", out)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], set(sys.argv[3].split(",")) if len(sys.argv) > 3 else None)

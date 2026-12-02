/** Tipos compartidos por el navegador y las funciones de Cloudflare (sin React). */
export type Payload = {
  version: string; generated: string;
  empresa: { nombre: string; rubro: string; moneda: string; pais: string; corte: string; nota: string };
  months: string[]; days: string[];
  tiendas: { id: string; nombre: string; tipo: string; distrito: string; departamento: string; region: string; lat: number; lon: number; meta: number }[];
  productos: { sku: string; nombre: string; linea: string; marca: string; precio: number | string }[];
  lineas: string[];
  canales: { id: string; nombre: string; tipo: string }[];
  medios: string[];
  vendedores: { id: string; nombre: string; ubicacion: string; canal: string; meta: number }[];
  campanas: { id: string; nombre: string; inicio: string; fin: string; tipo: string }[];
  proveedores: { id: string; nombre: string }[];
  clientesB2B: Record<string, string>;
  departamentos: string[];
  cube: number[][]; orders: number[][]; geo: (number | string)[][]; pay: number[][]; daily: number[][]; heat: number[][];
  team: (number | string)[][]; attach: number[][]; segments: (number | string)[][]; cohorts: (number | string)[][];
  inv: number[][]; traffic: number[][]; web: number[][]; cc: number[][]; wa: number[][];
  cxc: (number | string)[][]; cxp: (number | string)[][];
};

export type Year = 2025 | 2026 | "all";
export type Filters = {
  year: Year; mFrom: number; mTo: number; compare: boolean;
  stores: string[]; channels: string[]; lines: string[];
};

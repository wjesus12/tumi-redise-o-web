// Une todos los scripts SQL en uno solo para pegarlo de una vez en Supabase → SQL Editor.
// Uso: npm run sql  →  supabase/instalar-todo.sql
import { readFileSync, writeFileSync } from 'node:fs';
const partes = ['01-esquema.sql', '03-resenas.sql', '04-comprobantes.sql', '02-semilla.sql'];
const sql = '-- NOCTIS · Instalación completa de la base de datos (generado por herramientas/unir-sql.mjs)\n-- Copia TODO este archivo, pégalo en Supabase → SQL Editor → New query y pulsa "Run".\n\n'
  + partes.map(p => `-- ════════════ ${p} ════════════\n${readFileSync(`supabase/${p}`, 'utf8')}`).join('\n\n');
writeFileSync('supabase/instalar-todo.sql', sql);
console.log('OK: supabase/instalar-todo.sql', (sql.length / 1024).toFixed(0), 'KB');

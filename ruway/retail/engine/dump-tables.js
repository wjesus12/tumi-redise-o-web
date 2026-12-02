// Exporta las tablas del motor a JSON para construir la hoja maestra (.xlsx).
const fs = require('fs');
const E = require('./engine.js');
const out = process.argv[2] || 'tables.json';
const g = E.generate({ seed: 20261231 });
const payload = E.buildPayload(g.tables);
fs.writeFileSync(out, JSON.stringify({
  version: E.VERSION, generated: new Date().toISOString(), empresa: E.EMPRESA, tabs: E.TABS,
  tables: g.tables, summary: E.monthlySummary(payload), cube: E.cubeRows(payload)
}));
console.log('tablas exportadas', out, g.stats);

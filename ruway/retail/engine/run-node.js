// Prueba en Node: genera, valida historias sembradas y escribe el paquete offline.
const fs = require('fs'), path = require('path');
const E = require('./engine.js');
const t0 = Date.now();
const g = E.generate({ seed: 20261231 });
const t1 = Date.now();
const payload = E.buildPayload(g.tables);
const t2 = Date.now();
console.log('stats', g.stats, `gen ${t1 - t0}ms etl ${t2 - t1}ms`);
let cells = 0; for (const [k, v] of Object.entries(g.tables)) { cells += v.rows.length * v.headers.length; console.log(k.padEnd(24), v.rows.length); }
console.log('celdas totales', cells.toLocaleString());
const out = path.join(__dirname, '..', 'data'); fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'demo-payload.json'), JSON.stringify(payload));
console.log('payload KB', Math.round(fs.statSync(path.join(out, 'demo-payload.json')).size / 1024));
module.exports = { g, payload };

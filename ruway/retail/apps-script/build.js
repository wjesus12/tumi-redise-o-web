// Une el motor y el puente en un solo archivo listo para pegar en Apps Script (dist/Codigo.gs).
const fs = require('fs'), path = require('path');
const engine = fs.readFileSync(path.join(__dirname, '..', 'engine', 'engine.js'), 'utf8');
const main = fs.readFileSync(path.join(__dirname, 'main.js'), 'utf8');
const out = path.join(__dirname, 'dist');
fs.mkdirSync(out, { recursive: true });
const header = '// RUWAY Retail · Código generado. No edites aquí: edita engine/engine.js y apps-script/main.js.\n\n';
fs.writeFileSync(path.join(out, 'Codigo.gs'), header + engine + '\n\n' + main);
fs.copyFileSync(path.join(__dirname, 'appsscript.json'), path.join(out, 'appsscript.json'));
console.log('dist/Codigo.gs', Math.round(fs.statSync(path.join(out, 'Codigo.gs')).size / 1024), 'KB');

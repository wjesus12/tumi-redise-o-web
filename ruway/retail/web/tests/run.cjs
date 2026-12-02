// Pruebas de las funciones de Cloudflare: compila con esbuild y ejecuta en Node.
const { buildSync } = require('esbuild');
const { execFileSync } = require('child_process');
const os = require('os'), path = require('path'), fs = require('fs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ruway-fn-'));
const b = (entry, out) => { buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', outfile: path.join(tmp, out), logLevel: 'error' }); return path.join(tmp, out); };
const access = b('functions/_lib/access.ts', 'access.cjs');
const gas = b('functions/_lib/gas.ts', 'gas.cjs');
console.log('· Cloudflare Access (JWT)'); execFileSync('node', ['tests/access.test.cjs', access], { stdio: 'inherit' });
console.log('· Puente firmado con Apps Script'); execFileSync('node', ['../apps-script/test-mock.js'], { stdio: 'inherit', env: { ...process.env, GAS_CJS: gas } });

// Prepara la carpeta pública dist/ (solo lo que ve el cliente; sin herramientas, SQL ni notas internas).
// Cloudflare Pages: comando de compilación "npm run build", carpeta de salida "dist".
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
const PUBLICO = ['index.html', 'admin.html', 'css', 'js', 'img', 'vendor', '_headers', 'favicon.svg', 'robots.txt'];
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
for (const r of PUBLICO) if (existsSync(r)) cpSync(r, `dist/${r}`, { recursive: true });
console.log('dist/ listo');

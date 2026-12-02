const { g, payload: P } = require('./run-node.js');
const y = (mi) => P.months[mi].slice(0, 4);
const sum = (arr, f) => arr.reduce((a, r) => a + f(r), 0);
const C = P.cols;
for (const yr of ['2025', '2026']) {
  const cu = P.cube.filter(r => y(r[0]) === yr), od = P.orders.filter(r => y(r[0]) === yr);
  const v = sum(cu, r => r[5]), c = sum(cu, r => r[6]), n = sum(od, r => r[3]);
  console.log(yr, 'venta neta', (v / 1e6).toFixed(2), 'M  margen', ((v - c) / v * 100).toFixed(1), '%  pedidos', n, ' ticket c/IGV', (v * 1.18 / n).toFixed(0));
  const byC = P.canales.map((ch, ci) => `${ch.nombre}:${(sum(od.filter(r => r[2] === ci), r => r[4]) / 1e6).toFixed(1)}M/${sum(od.filter(r => r[2] === ci), r => r[3])}`);
  console.log('   canales', byC.join(' | '));
  const byL = P.lineas.map(l => `${l}:${(sum(cu.filter(r => P.productos[r[3]].linea === l), r => r[5]) / 1e6).toFixed(1)}`);
  console.log('   lineas', byL.join(' | '));
}
// historias
const mi = (s) => P.months.indexOf(s);
const webConv = P.web.map(r => [P.months[r[0]], (r[4] / r[1] * 100).toFixed(2)]); console.log('web conv %', webConv.slice(12).map(x => x.join(':')).join(' '));
console.log('cc abandono %', P.cc.slice(18).map(r => P.months[r[0]] + ':' + (r[3] / r[1] * 100).toFixed(0)).join(' '));
const p10 = P.inv.filter(r => r[1] === 0 && r[2] === 9); console.log('iPhone16Pro CD dias sin stock', p10.slice(15, 20).map(r => P.months[r[0]] + ':' + r[5] + '/' + r[7]).join(' '));
const tv = (yr, ti) => { const cu = P.cube.filter(r => y(r[0]) === yr && r[1] === ti && (r[3] === 5 || r[3] === 6)); return (sum(cu, r => r[8]) / sum(cu, r => r[4]) * 100).toFixed(1); };
console.log('devoluciones TV Los Olivos', tv('2025', 4), '→', tv('2026', 4), ' resto 2026', tv('2026', 1));
const att = (yr, prov) => { const a = P.attach.filter(r => y(r[0]) === yr && [6, 7, 8].includes(r[1]) === prov && r[0] >= (yr === '2026' ? mi('2026-08') : mi('2025-08'))); return (sum(a, r => r[4]) / sum(a, r => r[3]) * 100).toFixed(1); };
console.log('garantía prov ago-dic 2025→2026', att('2025', true), '→', att('2026', true), ' lima', att('2025', false), '→', att('2026', false));
const sl = P.team.filter(r => r[1] === 'V022' || true);
const disc = (id, a, b) => { const t = P.team.filter(r => r[1] === id && r[0] >= a && r[0] <= b); return (sum(t, r => r[4]) / (sum(t, r => r[3]) + sum(t, r => r[4])) * 100).toFixed(1); };
const are = P.vendedores.filter(v => v.ubicacion === 'T06'); console.log('desc vendedores Arequipa sep-dic26', are.map(v => v.id + ':' + disc(v.id, mi('2026-09'), mi('2026-12'))).join(' '));
const mk = (yr) => { const o = P.orders.filter(r => y(r[0]) === yr && r[2] === 4); return (sum(o, r => r[5]) / sum(o, r => r[4]) * 100).toFixed(1); }; console.log('comision MK %', mk('2025'), mk('2026'));
const lateB = P.cxc.filter(r => r[0] === 'E0001'); console.log('CxC Corp Andina', lateB.length, lateB.slice(-4));
const micro = P.inv.filter(r => r[2] === 4 && [6, 7, 8].includes(r[1]) && r[0] === mi('2026-11')); console.log('microondas prov stock nov26', micro.map(r => r[3] + '/' + r[8]));
console.log('cxc estados', [...new Set(P.cxc.map(r => r[5]))].map(s => s + ':' + P.cxc.filter(r => r[5] === s).length).join(' '));

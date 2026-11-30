// Arma blue.json con el dólar blue (venta) de Ámbito Financiero para el día 28 de cada cuota.
// Si Ámbito no publicó valor ese día, toma el último cierre anterior.
const fs = require('fs');
const DESDE = '2026-08', HASTA = '2027-04', DIA = 28;
(async () => {
  const hoy = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10); // fecha de Argentina
  const fechas = [];
  let y = +DESDE.slice(0, 4), m = +DESDE.slice(5, 7);
  const yf = +HASTA.slice(0, 4), mf = +HASTA.slice(5, 7);
  while (y < yf || (y === yf && m <= mf)) {
    const f = y + '-' + String(m).padStart(2, '0') + '-' + DIA;
    if (f <= hoy) fechas.push(f);
    m++; if (m > 12) { m = 1; y++; }
  }
  const corre = (iso, d) => new Date(Date.parse(iso) + d * 86400000).toISOString().slice(0, 10);
  const url = 'https://mercados.ambito.com//dolar/informal/historico-general/' + corre(fechas[0], -12) + '/' + corre(hoy, 2);
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } });
  if (!r.ok) throw new Error('Ámbito respondió ' + r.status);
  const num = (t) => parseFloat(String(t).replace(/\./g, '').replace(',', '.'));
  const filas = (await r.json()).slice(1).map((f, i) => {
    const p = String(f[0]).split('/');
    return { i, iso: p[2] + '-' + p[1] + '-' + p[0], compra: num(f[1]), venta: num(f[2]) };
  }).filter((f) => f.venta > 0 && /^\d{4}-\d{2}-\d{2}$/.test(f.iso))
    .sort((a, b) => (a.iso < b.iso ? 1 : a.iso > b.iso ? -1 : a.i - b.i));
  if (!filas.length) throw new Error('Ámbito no devolvió filas');
  const datos = {};
  fechas.forEach((fe) => {
    const v = filas.find((f) => f.iso <= fe);
    if (v) datos[fe] = { venta: v.venta, compra: v.compra, cotizacion: v.iso };
  });
  const previo = fs.existsSync('blue.json') ? JSON.parse(fs.readFileSync('blue.json', 'utf8')) : {};
  if (JSON.stringify(previo.datos) === JSON.stringify(datos)) { console.log('Sin cambios'); return; }
  fs.writeFileSync('blue.json', JSON.stringify({ fuente: 'Ámbito Financiero - dólar informal histórico', actualizado: hoy, datos }, null, 2) + '\n');
  console.log('Actualizado', datos);
})().catch((e) => { console.error(e); process.exit(1); });

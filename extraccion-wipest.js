/* Extraccion WiPest para el informe UB.
   Se pega una sola vez por sesion del navegador y queda en localStorage:
     localStorage.UB = <este archivo>        (guardar)
     eval(localStorage.UB)                   (reusar)
   Define, para M Directos / Consolidado bloque y blancos biologicos:
     UB_INIT()                 abre el modulo y elige la finca UB
     UB_CORRER(producto, sem)  filtra y grafica
     UB_TODAS()                lee la tabla recorriendo todas las paginas
   Y para Informe Cama DIPE:
     CA_INIT(semana)           finca, anio, semana y todos los bloques
     CA_CORRER(fam, prod, bl)  familia, producto, variedades y blanco
     CA_LEER()                 camas con valor > 0\n     CA_MULTI(fam,prod,[blancos])  varios blancos en una sola consulta\n     CA_LEER_MULTI()           una linea por cama y blanco con valor > 0\n     CA_LISTO_MULTI(blanco)    true cuando la consulta multiple ya cargo
*/
(() => {
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const panel = (ms) => ms.querySelector('.ui-multiselect-panel')
  || [...document.querySelectorAll('.ui-multiselect-panel')].find((p) => p.offsetParent !== null)
  || document.querySelector('.ui-multiselect-panel');

const elegir = async (i, lista) => {
  const ms = [...document.querySelectorAll('p-multiselect')];
  if (!ms[i]) return 'falta ' + i;
  ms[i].querySelector('.ui-multiselect').click(); await esperar(2300);
  const pan = panel(ms[i]); const its = [...pan.querySelectorAll('.ui-multiselect-item')];
  const marcado = (e) => /highlight/.test(e.className) || !!e.querySelector('.ui-chkbox-box.ui-state-active');
  if (lista === null) {
    if (its.filter(marcado).length !== its.length) pan.querySelector('.ui-multiselect-header .ui-chkbox-box').click();
    await esperar(2500);
  } else {
    for (const e of its) {
      const q = lista.includes(e.textContent.trim());
      if (marcado(e) !== q) { e.click(); await esperar(330); }
    }
  }
  document.body.click(); await esperar(1800);
  return its.length;
};

const elegirSimple = async (i, texto) => {
  const ds = [...document.querySelectorAll('p-dropdown')];
  if (!ds[i]) return 'falta ' + i;
  ds[i].querySelector('.ui-dropdown').click(); await esperar(1100);
  const o = [...document.querySelectorAll('.ui-dropdown-item')].find((e) => e.textContent.trim() === texto);
  if (!o) return 'NO ' + texto;
  o.click(); await esperar(1800); return 'ok';
};

const graficar = async (segundos = 10) => {
  const b = [...document.querySelectorAll('button')].find((x) => /Graficar/i.test(x.innerText));
  if (!b) return 'sin boton';
  b.click(); await esperar(segundos * 1000); return 'ok';
};

const celdas = (tr) => [...tr.querySelectorAll('th,td')].map((c) => c.innerText.replace(/\s+/g, ' ').trim());

window.UB_INIT = async () => {
  document.querySelector('.ui-dropdown').click(); await esperar(1300);
  [...document.querySelectorAll('.ui-dropdown-item')].find((e) => /Consolidado bloque/i.test(e.textContent)).click();
  await esperar(6000);
  await elegirSimple(1, 'UB'); await esperar(3000);
  return 'listo';
};

window.UB_TABLA = () => {
  const ts = [...document.querySelectorAll('table')];
  return { head: [...ts[0].querySelectorAll('tr')].map(celdas).filter((r) => r.length),
           body: [...ts[ts.length - 1].querySelectorAll('tr')].map(celdas).filter((r) => r.length) };
};

window.UB_TODAS = async () => {
  const pags = () => [...(document.querySelector('.ui-paginator')?.querySelectorAll('.ui-paginator-page') || [])];
  const bloques = UB_TABLA().head[0].slice(2); const vistas = new Map(); const n = pags().length || 1;
  for (let i = 0; i < n; i++) {
    const ps = pags();
    if (ps[i] && !/ui-state-active/.test(ps[i].className)) { ps[i].click(); await esperar(1800); }
    for (const f of UB_TABLA().body) vistas.set(f[1], f.slice(2));
  }
  const p0 = pags(); if (p0[0]) { p0[0].click(); await esperar(1200); }
  return { bloques, paginas: n, filas: [...vistas.entries()].map(([b, v]) => [b, ...v].join('|')).join('\n') };
};

window.UB_CORRER = async (producto, semana) => {
  await elegir(0, null);
  await elegir(1, [producto]);
  await elegirSimple(2, 'incidencia');
  await elegirSimple(3, '2026');
  await elegirSimple(4, String(semana));
  await graficar(10);
  return 'ok';
};

window.CA_INIT = async (semana) => {
  await elegirSimple(0, 'UB'); await esperar(2500);
  await elegirSimple(1, '2026'); await esperar(2500);
  await elegirSimple(2, String(semana)); await esperar(2500);
  await elegir(0, null);
  return 'listo';
};

window.CA_CORRER = async (familia, producto, blanco) => {
  await elegir(1, [familia]); await esperar(2800);
  await elegir(2, [producto]); await esperar(2800);
  await elegir(3, null); await esperar(2500);
  await elegir(4, [blanco]); await esperar(1500);
  await graficar(0);
  return 'lanzado';
};

window.CA_LISTO = (blanco) => !/Cargando/.test(document.body.innerText) && CA_LEER().blanco === blanco;

window.CA_LEER = () => {
  const ts = [...document.querySelectorAll('table')];
  const izq = [...ts[1].querySelectorAll('tr')].map(celdas);
  const der = [...ts[3].querySelectorAll('tr')].map(celdas);
  const blanco = celdas(ts[2].querySelector('tr'))[0];
  const con = [];
  for (let i = 0; i < izq.length; i++) {
    const a = izq[i], b = der[i] || [];
    if (a.length < 6) continue;
    if (!(parseFloat(b[0]) > 0)) continue;
    if (!/^[0-9A-Z]+$/.test(a[2]) || a[2] === 'TOTAL') continue;
    con.push([a[2], a[4], a[3], a[5], a[1], b[0]].join('|'));
  }
  return { blanco, n: con.length, txt: con.join('\n') };
};

window.CA_MULTI = async (familia, producto, blancos) => {
  await elegir(1, [familia]); await esperar(3000);
  await elegir(2, [producto]); await esperar(3000);
  await elegir(3, null); await esperar(2500);
  await elegir(4, blancos); await esperar(1500);
  await graficar(0);
  return 'lanzado';
};

window.CA_LEER_MULTI = () => {
  const ts = [...document.querySelectorAll('table')];
  const blancos = celdas(ts[2].querySelector('tr'));
  const izq = [...ts[1].querySelectorAll('tr')].map(celdas);
  const der = [...ts[3].querySelectorAll('tr')].map(celdas);
  const out = [];
  for (let i = 0; i < izq.length; i++) {
    const a = izq[i], b = der[i] || [];
    if (a.length < 6) continue;
    if (!/^[0-9A-Z]+$/.test(a[2]) || a[2] === 'TOTAL') continue;
    blancos.forEach((bl, j) => {
      const v = parseFloat(b[j]);
      if (v > 0) out.push([bl, a[2], a[4], a[3], a[5], a[1], b[j]].join('|'));
    });
  }
  return { blancos, n: out.length, txt: out.join('\n') };
};

window.CA_LISTO_MULTI = (ultimoBlanco) =>
  !/Cargando/.test(document.body.innerText) && CA_LEER_MULTI().blancos.includes(ultimoBlanco);
})();

// =====================================================================
//  app.js — interfaccia: impostazioni, worker, disegno, link condivisibili
// =====================================================================
import { PREDEFINITI } from './isola.js';
import { immagine, sovrapposizioni } from './disegno.js';

// ---------------------------------------------------------------------
// le impostazioni, raggruppate come compaiono nel pannello
// ---------------------------------------------------------------------
const num = (d) => (v) => Number(v).toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d });
const GRUPPI = [
  { titolo: 'Passeggiata', aperto: true, controlli: [
    { id: 'passi', etichetta: 'Passi', tipo: 'log', min: 3, max: 6.5, passo: 0.1,
      mostra: (v) => Math.round(v).toLocaleString('it-IT'),
      nota: 'Con pochi passi si vedono i singoli segmenti.' },
    { id: 'direzioni', etichetta: 'Direzioni', tipo: 'scelta',
      opzioni: [[3, '3'], [4, '4 (reticolo)'], [6, '6'], [8, '8'], [12, '12'], [16, '16'], [32, '32'], [0, 'tutte']],
      nota: 'Con molti passi tutte le scelte danno isole simili.' },
    { id: 'margine', etichetta: 'Mare attorno', tipo: 'lin', min: 0.05, max: 0.4, passo: 0.01,
      mostra: (v) => `${Math.round(v * 100)}%` },
    { id: 'risoluzione', etichetta: 'Risoluzione', tipo: 'scelta',
      opzioni: [[512, '512 px (veloce)'], [768, '768 px'], [1024, '1024 px'], [1536, '1536 px'], [2048, '2048 px (dettagliata)']] },
  ] },
  { titolo: 'Terreno', controlli: [
    { id: 'livelloMare', etichetta: 'Livello del mare', tipo: 'lin', min: 0.04, max: 0.3, passo: 0.005, mostra: num(3),
      nota: 'Più alto: isole più piccole e frammentate.' },
    { id: 'coste', etichetta: 'Coste frastagliate', tipo: 'lin', min: 0, max: 0.15, passo: 0.005, mostra: num(3) },
    { id: 'hurst', etichetta: 'Regolarità delle coste (H)', tipo: 'lin', min: 0.4, max: 0.95, passo: 0.05, mostra: num(2),
      nota: 'La costa ha dimensione frattale circa 2 − H.' },
    { id: 'micro', etichetta: 'Piccole valli', tipo: 'lin', min: 0, max: 0.02, passo: 0.001, mostra: num(3),
      nota: 'Fanno scorrere i fiumi in modo meno rettilineo.' },
    { id: 'quotaMax', etichetta: 'Cima più alta', tipo: 'lin', min: 300, max: 4000, passo: 100,
      mostra: (v) => `${Math.round(v).toLocaleString('it-IT')} m` },
    { id: 'latoKm', etichetta: 'Larghezza della mappa', tipo: 'lin', min: 10, max: 100, passo: 5, mostra: (v) => `${v} km`,
      nota: 'Su una mappa piccola i pendii sono più ripidi.' },
  ] },
  { titolo: 'Acqua', controlli: [
    { id: 'sogliaFiumiKm2', etichetta: 'Bacino minimo di un fiume', tipo: 'lin', min: 0.3, max: 10, passo: 0.1,
      mostra: (v) => `${num(1)(v)} km²`, nota: 'Più piccolo: più fiumi e più ramificati.' },
    { id: 'quotaSorgenti', etichetta: 'Quota minima delle sorgenti', tipo: 'lin', min: 0, max: 800, passo: 10,
      mostra: (v) => `${v} m`, nota: 'I fiumi nascono solo sopra questa quota, mai in pianura. Un lago resta solo se un fiume lo alimenta.' },
  ] },
  { titolo: 'Città e strade', controlli: [
    { id: 'maxCitta', etichetta: 'Città al massimo', tipo: 'lin', min: 0, max: 40, passo: 1, mostra: (v) => `${v}` },
    { id: 'distanzaCittaKm', etichetta: 'Distanza minima tra città', tipo: 'lin', min: 1, max: 12, passo: 0.1,
      mostra: (v) => `${num(1)(v)} km` },
    { id: 'esigenza', etichetta: 'Esigenza', tipo: 'lin', min: 0.05, max: 0.8, passo: 0.05, mostra: (v) => `${Math.round(v * 100)}%`,
      nota: 'Un posto ospita una città solo se vale almeno questa frazione del posto migliore.' },
    { id: 'spanner', etichetta: 'Allungamento massimo dei viaggi', tipo: 'lin', min: 1.05, max: 3, passo: 0.05,
      mostra: (v) => `${num(2)(v)} volte`, albero: true,
      nota: 'Si aggiunge una strada se senza di essa il viaggio sarebbe più lungo di così.' },
  ] },
];
const CONTROLLI = GRUPPI.flatMap((g) => g.controlli);
const LIVELLI = ['ombre', 'acqua', 'strade', 'citta', 'numeri', 'scala', 'cartiglio'];

// ---------------------------------------------------------------------
// costruzione del pannello
// ---------------------------------------------------------------------
const $ = (s) => document.querySelector(s);
const form = $('#impostazioni');

function costruisci() {
  const box = $('#gruppi');
  for (const g of GRUPPI) {
    const det = document.createElement('details');
    det.className = 'gruppo'; det.open = !!g.aperto;
    det.innerHTML = `<summary>${g.titolo}</summary>`;
    for (const c of g.controlli) {
      const d = document.createElement('div');
      d.className = 'controllo';
      let campo;
      if (c.tipo === 'scelta') {
        campo = `<select id="c-${c.id}" name="${c.id}">${c.opzioni.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`;
        d.innerHTML = `<div class="riga"><label for="c-${c.id}">${c.etichetta}</label>${campo}</div>`;
      } else {
        campo = `<input id="c-${c.id}" name="${c.id}" type="range" min="${c.min}" max="${c.max}" step="${c.passo}">`;
        d.innerHTML = `<div class="riga"><label for="c-${c.id}">${c.etichetta}</label><output id="o-${c.id}" for="c-${c.id}"></output></div>${campo}`;
      }
      if (c.albero) d.innerHTML += `<label class="spunta"><input type="checkbox" id="c-albero" name="albero"> Solo le strade indispensabili (albero minimo)</label>`;
      if (c.nota) d.innerHTML += `<p class="nota">${c.nota}</p>`;
      det.appendChild(d);
    }
    box.appendChild(det);
  }
}

// valori <-> controlli
function leggi() {
  const p = { seme: Math.max(0, parseInt($('#seme').value, 10) || 0) };
  for (const c of CONTROLLI) {
    const v = Number($(`#c-${c.id}`).value);
    p[c.id] = c.tipo === 'log' ? Math.round(10 ** v) : v;
  }
  if ($('#c-albero').checked) p.spanner = Infinity;
  return p;
}

function scriviControlli(p) {
  $('#seme').value = p.seme;
  for (const c of CONTROLLI) {
    let v = p[c.id];
    if (c.id === 'spanner' && !isFinite(v)) v = PREDEFINITI.spanner;
    $(`#c-${c.id}`).value = c.tipo === 'log' ? Math.log10(v) : v;
  }
  $('#c-albero').checked = !isFinite(p.spanner);
  aggiornaEtichette();
}

function aggiornaEtichette() {
  for (const c of CONTROLLI) {
    const o = $(`#o-${c.id}`);
    if (!o) continue;
    const v = Number($(`#c-${c.id}`).value);
    o.textContent = c.mostra(c.tipo === 'log' ? 10 ** v : v);
  }
  $('#c-spanner').disabled = $('#c-albero').checked;
}

const livelli = () => Object.fromEntries(LIVELLI.map((k) => [k, form.elements[k].checked]));
const vista = () => form.elements.vista.value;

// ---------------------------------------------------------------------
// link condivisibili: tutto ciò che differisce dai valori iniziali va nell'hash
// ---------------------------------------------------------------------
function inHash(p) {
  const q = new URLSearchParams();
  q.set('seme', p.seme);
  for (const c of CONTROLLI) {
    const v = p[c.id], d = PREDEFINITI[c.id];
    if (!isFinite(v)) { if (isFinite(d)) q.set(c.id, 'albero'); continue; }
    if (Math.abs(v - d) > 1e-9 * Math.max(1, Math.abs(d))) q.set(c.id, +v.toPrecision(6));
  }
  history.replaceState(null, '', `#${q}`);
}

function daHash() {
  const q = new URLSearchParams(location.hash.slice(1));
  const p = { ...PREDEFINITI, seme: Math.floor(Math.random() * 1e6) };
  if (q.has('seme')) p.seme = parseInt(q.get('seme'), 10) || 0;
  for (const c of CONTROLLI) {
    if (!q.has(c.id)) continue;
    const v = q.get(c.id);
    p[c.id] = v === 'albero' ? Infinity : Number(v);
  }
  return p;
}

// ---------------------------------------------------------------------
// calcolo nel worker (un nuovo calcolo annulla quello in corso)
// ---------------------------------------------------------------------
let worker = null, idCorrente = 0, ultimo = null;
const stato = $('#stato');

function genera() {
  const p = leggi();
  inHash(p);
  if (worker) worker.terminate();
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  const id = ++idCorrente;
  stato.className = 'stato';
  stato.textContent = 'Sto generando…';
  worker.onmessage = (e) => {
    const m = e.data;
    if (m.id !== id) return;
    if (m.fase) stato.textContent = `${m.fase}…`;
    if (m.errore) { stato.className = 'stato errore'; stato.textContent = `Errore: ${m.errore}`; }
    if (m.risultato) {
      ultimo = m.risultato;
      zoom = null;                         // una nuova isola si mostra intera
      stato.textContent = '';
      disegna();
      mostraNumeri(ultimo.stat);
      worker.terminate(); worker = null;
    }
  };
  worker.onerror = (e) => {
    stato.className = 'stato errore';
    stato.textContent = 'Il calcolo non è partito. Apri la pagina da un server web (vedi README), non come file.';
    e.preventDefault();
  };
  worker.postMessage({ id, param: p });
}

// ---------------------------------------------------------------------
// disegno e numeri
// ---------------------------------------------------------------------
const canvas = $('#mappa'), ctx = canvas.getContext('2d');
let zoom = null;                           // { x0, y0, lato } in pixel della griglia; null = mappa intera
const zoomCorrente = () => zoom || { x0: 0, y0: 0, lato: ultimo.N };
const base = document.createElement('canvas'), bctx = base.getContext('2d');

// Il canvas ha almeno tanti pixel quanti ne mostra lo schermo (anche retina):
// l'immagine della griglia viene ingrandita con interpolazione, mentre strade,
// città, scala e cartiglio sono disegnati direttamente alla risoluzione finale.
function disegna() {
  if (!ultimo) return;
  const N = ultimo.N, v = vista(), l = livelli();
  if (base.width !== N) { base.width = N; base.height = N; }
  bctx.putImageData(new ImageData(immagine(ultimo, v, l), N, N), 0, 0);
  const css = canvas.getBoundingClientRect().width || N;
  const S = Math.min(4096, Math.max(N, Math.round(css * (window.devicePixelRatio || 1))));
  if (canvas.width !== S) { canvas.width = S; canvas.height = S; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  const z = zoomCorrente();
  ctx.drawImage(base, z.x0, z.y0, z.lato, z.lato, 0, 0, S, S);
  sovrapposizioni(ctx, ultimo, v, l, z, S);
  const f = N / z.lato;
  $('#intera').hidden = !zoom;
  $('#intera').textContent = `Vista intera (ingrandita ${f < 10 ? f.toLocaleString('it-IT', { maximumFractionDigits: 1 }) : Math.round(f)} volte)`;
}

let attesaRidisegno = 0;
new ResizeObserver(() => {
  clearTimeout(attesaRidisegno);
  attesaRidisegno = setTimeout(disegna, 150);
}).observe($('.tela'));

function mostraNumeri(s) {
  const pct = (x) => `${Math.round(x * 100)}%`;
  const voci = [
    [pct(s.terra), 'terra'],
    [s.isole, s.isole === 1 ? 'isola' : 'isole'],
    [s.laghi, s.laghi === 1 ? 'lago' : 'laghi'],
    [`${Math.round(s.fiumiKm)} km`, 'di fiumi'],
    [s.citta, s.citta === 1 ? 'città' : 'città'],
    [`${Math.round(s.stradeKm)} km`, 'di strade'],
    [s.citta > 1 ? `+${Math.round(s.deviazione * 100)}%` : '–', 'viaggi rispetto al percorso diretto'],
    [`${s.secondi.toLocaleString('it-IT', { maximumFractionDigits: 1 })} s`, 'di calcolo'],
  ];
  $('#numeri').innerHTML = voci.map(([v, t]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');
}

// lettura della quota sotto il cursore (o sotto il dito)
const INVITO = matchMedia('(hover: none)').matches ? 'Tocca la mappa per leggere la quota.' : 'Passa sulla mappa per leggere la quota.';
$('#lettura').textContent = INVITO;
const leggiQuota = (e) => {
  if (!ultimo) return;
  const N = ultimo.N, [x, y] = inGriglia(e);
  const j = Math.floor(x), i = Math.floor(y);
  if (i < 0 || j < 0 || i >= N || j >= N) return;
  const k = i * N + j, a = ultimo.acqua, km = ultimo.p.latoKm / N;
  const pos = `${(j * km).toLocaleString('it-IT', { maximumFractionDigits: 1 })} km est, ${((N - i) * km).toLocaleString('it-IT', { maximumFractionDigits: 1 })} km nord`;
  let cosa;
  if (a.mare[k]) cosa = 'Mare';
  else if (a.lago[k]) cosa = 'Lago';
  else if (a.fiume[k]) cosa = `Fiume, ${Math.round(ultimo.z[k])} m`;
  else cosa = `Quota ${Math.round(ultimo.z[k]).toLocaleString('it-IT')} m`;
  $('#lettura').textContent = `${cosa} (${pos})`;
};
canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') $('#lettura').textContent = INVITO; });

// ---------------------------------------------------------------------
// zoom con un riquadro: si trascina un rettangolo, la zona diventa la vista
// ---------------------------------------------------------------------
function inGriglia(e) {                    // dal punto sullo schermo ai pixel della griglia
  const r = canvas.getBoundingClientRect(), z = zoomCorrente();
  return [z.x0 + (e.clientX - r.left) / r.width * z.lato, z.y0 + (e.clientY - r.top) / r.height * z.lato];
}

const riquadro = $('#riquadro');
let inizio = null;                         // { cx, cy, gx, gy } all'inizio del trascinamento

canvas.addEventListener('pointerdown', (e) => {
  leggiQuota(e);
  if (!ultimo || e.button !== 0) return;
  const r = canvas.getBoundingClientRect();
  const [gx, gy] = inGriglia(e);
  inizio = { cx: e.clientX - r.left, cy: e.clientY - r.top, gx, gy };
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  leggiQuota(e);
  if (!inizio) return;
  const r = canvas.getBoundingClientRect();
  const cx = Math.min(Math.max(e.clientX - r.left, 0), r.width), cy = Math.min(Math.max(e.clientY - r.top, 0), r.height);
  // il riquadro è sempre quadrato, come la mappa
  const s = Math.max(Math.abs(cx - inizio.cx), Math.abs(cy - inizio.cy));
  const x = cx < inizio.cx ? inizio.cx - s : inizio.cx, y = cy < inizio.cy ? inizio.cy - s : inizio.cy;
  Object.assign(riquadro.style, { left: `${x}px`, top: `${y}px`, width: `${s}px`, height: `${s}px` });
  riquadro.hidden = s < 4;
});

function fineTrascinamento(e) {
  if (!inizio) return;
  const r = canvas.getBoundingClientRect();
  const s = parseFloat(riquadro.style.width) || 0;
  const scelto = !riquadro.hidden && s >= 8;
  riquadro.hidden = true;
  if (scelto) {
    const z = zoomCorrente(), N = ultimo.N;
    const x = parseFloat(riquadro.style.left), y = parseFloat(riquadro.style.top);
    let lato = Math.max(s / r.width * z.lato, N / 12);   // al massimo 12 volte: oltre si vedono solo pixel sfocati
    let x0 = z.x0 + x / r.width * z.lato, y0 = z.y0 + y / r.height * z.lato;
    lato = Math.min(lato, N);
    x0 = Math.min(Math.max(x0, 0), N - lato); y0 = Math.min(Math.max(y0, 0), N - lato);
    zoom = lato >= N - 0.5 ? null : { x0, y0, lato };
    disegna();
  }
  inizio = null;
  if (e && canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
}
canvas.addEventListener('pointerup', fineTrascinamento);
canvas.addEventListener('pointercancel', () => { riquadro.hidden = true; inizio = null; });

function vistaIntera() { if (zoom) { zoom = null; disegna(); } }
$('#intera').addEventListener('click', vistaIntera);
canvas.addEventListener('dblclick', vistaIntera);
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (inizio) { riquadro.hidden = true; inizio = null; } else vistaIntera();
});

// ---------------------------------------------------------------------
// eventi
// ---------------------------------------------------------------------
costruisci();
scriviControlli(daHash());

form.addEventListener('input', aggiornaEtichette);
form.addEventListener('change', (e) => {
  const n = e.target.name;
  if (n === 'vista' || LIVELLI.includes(n)) disegna();
  else genera();
});
$('#seme').addEventListener('change', genera);
$('#nuova').addEventListener('click', () => {
  $('#seme').value = Math.floor(Math.random() * 1e6);
  genera();
});
$('#ripristina').addEventListener('click', () => {
  scriviControlli({ ...PREDEFINITI, seme: Number($('#seme').value) || 0 });
  genera();
});
$('#scarica').addEventListener('click', () => {
  if (!ultimo) return;
  canvas.toBlob((b) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = zoom ? `isola-${ultimo.p.seme}-dettaglio.png` : `isola-${ultimo.p.seme}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
});
$('#condividi').addEventListener('click', async () => {
  const b = $('#condividi');
  try { await navigator.clipboard.writeText(location.href); b.textContent = 'Link copiato'; }
  catch { b.textContent = 'Copia il link dalla barra degli indirizzi'; }
  setTimeout(() => { b.textContent = 'Copia link'; }, 2000);
});
window.addEventListener('hashchange', () => { scriviControlli(daHash()); genera(); });

// i caratteri del cartiglio devono essere caricati prima del primo disegno
(document.fonts ? document.fonts.ready : Promise.resolve()).then(genera);

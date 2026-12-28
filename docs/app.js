// Zutaten: h = Schichtdicke in Szenen-Einheiten. Echte Fotos später einfach unter img/ austauschen
// (gleicher Ausschnitt 4:3, gleicher Blickwinkel, transparenter Hintergrund).
const ITEMS = {
  'cream-cheese': { name: 'Cream Cheese', h: .09 },
  'chicken': { name: 'Chicken', h: .17 },
  'rucola': { name: 'Rucola', h: .13 },
  'senfsauce': { name: 'Senfsauce', h: .05 },
};
const LID = 'oberseite', BASE = 'unterseite', BASE_H = .4, MAX = 8;
const ORIGINAL = ['cream-cheese', 'chicken', 'rucola', 'senfsauce'];
const TILT = Math.cos(34 * Math.PI / 180); // Kamera blickt 34° von oben
const KEY = 'bagel-v1';
const $ = id => document.getElementById(id);
const src = t => `img/${t}.webp`;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

let state = { layers: [], lid: false }, past = [], uid = 1;
try {
  const s = JSON.parse(localStorage.getItem(KEY));
  if (s) state = { layers: s.layers.filter(t => ITEMS[t]).slice(0, MAX).map(t => ({ t, id: uid++ })), lid: !!s.lid };
} catch {}
// Jede zweite gleiche Zutat gespiegelt, damit sie nicht wie eine Kopie aussieht
const flipFor = (list, t) => list.filter(l => l.t === t && !l.f).length > list.filter(l => l.t === t && l.f).length;
state.layers.forEach((l, i, a) => { l.f = flipFor(a.slice(0, i), l.t); });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ layers: state.layers.map(l => l.t), lid: state.lid })); } catch {} };
const remember = () => { past.push({ layers: [...state.layers], lid: state.lid }); if (past.length > 50) past.shift(); };

/* ---------- Geometrie ---------- */
let U = 90, cx = 0, cy = 0;
function measure() {
  const w = $('app').clientWidth, h = $('app').clientHeight, free = h - $('panel').offsetHeight;
  U = Math.min(w / 4.3, free / 5.5);
  cx = w / 2; cy = free - U * 1.75;
  $('stage').style.fontSize = U / 6 + 'px';
  const s = $('szene'), k = Math.max(1, w / (7.5 * U));
  Object.assign(s.style, { width: 7.5 * U * k + 'px', height: 9 * U * k + 'px', transform: `translate(${cx - 3.75 * U * k}px,${cy - 4.5 * U * k}px)` });
}
const at = (x, y, s = 1) => `translate(${x - 2 * U}px,${y - 1.5 * U}px) scale(${s})`;
const size = el => { el.style.width = 4 * U + 'px'; el.style.height = 3 * U + 'px'; };

/* Höhen aller Schichten; beim Umsortieren fächert der Stapel auf */
function heights(list, open) {
  let y = BASE_H; const out = [], gap = open ? .2 : 0;
  for (const l of list) { y += gap; out.push(y); y += ITEMS[l.t].h; }
  return { out, top: y + (open ? .45 : 0) };
}

/* ---------- Darstellung ---------- */
const els = new Map();
function el(key, type, cls = '') {
  let e = els.get(key);
  if (!e) { e = new Image(); e.src = src(type); e.alt = ''; e.draggable = false; e.className = 'layer ' + cls; $('stack').append(e); els.set(key, e); }
  size(e); return e;
}
function place(e, y, z, f) { const target = at(cx, cy - y * TILT * U) + (f ? ' scaleX(-1)' : ' scaleX(1)'); e.style.transform = target; e.style.zIndex = z; return target; }
function draw({ open = false, from = null } = {}) {
  place(el('base', BASE, 'base'), 0, 0);
  const { out, top } = heights(state.layers, open), keep = new Set(['base']);
  const show = (key, type, cls, y, z, f) => {
    const fresh = !els.has(key), e = el(key, type, cls), target = place(e, y, z, f); keep.add(key);
    if (fresh && from?.key === key) drop(e, from, target, f);
  };
  state.layers.forEach((l, i) => show(l.id, l.t, '', out[i], i + 1, l.f));
  if (state.lid) show('lid', LID, 'lid', top, 40);
  for (const [k, e] of els) if (!keep.has(k)) { e.remove(); els.delete(k); }
}
function drop(e, from, target, f) {
  if (calm) return;
  const start = at(from.x, from.y, from.s ?? 1) + (f ? ' scaleX(-1)' : ' scaleX(1)');
  const up = target.replace(/,([-\d.]+)px\)/, (_, y) => `,${y - U * .5}px)`);
  const frames = from.tap ? [{ transform: start, opacity: .3 }, { transform: up, opacity: 1, offset: .6, easing: 'ease-in' }, { transform: target }]
    : [{ transform: start, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: target }];
  e.animate(frames, { duration: from.tap ? 420 : 170 }).finished.then(() => {
    e.animate([{ transform: target }, { transform: target + ' scale(1.025,.95)' }, { transform: target }], { duration: 160, easing: 'ease-out' });
    navigator.vibrate?.(12);
  }).catch(() => {});
}
const isOriginal = () => state.layers.length === 4 && ORIGINAL.every(t => state.layers.some(l => l.t === t));
const bagelName = () => isOriginal() ? 'Bagel Chicken-Rucola' : 'Dein Bagel';
function ui(msg) {
  $('title').textContent = msg || (state.lid && state.layers.length ? (isOriginal() ? 'Bagel Chicken-Rucola, wie im Shop' : 'Dein Bagel ist fertig') : state.layers.length ? (isOriginal() ? 'Jetzt noch der Deckel' : '') : 'Zieh die Zutaten auf den Bagel');
  $('chips').replaceChildren(...state.layers.map(l => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.append(ITEMS[l.t].name, Object.assign(document.createElement('i'), { textContent: '×', ariaHidden: 'true' }));
    b.setAttribute('aria-label', ITEMS[l.t].name + ' entfernen');
    b.onclick = () => { remember(); state.layers = state.layers.filter(x => x !== l); commit(); };
    li.append(b); return li;
  }));
  $('undo').disabled = !past.length; $('reset').disabled = !state.layers.length && !state.lid;
  $('share').disabled = !state.layers.length;
  const lid = $('tray').querySelector('[data-t="oberseite"]');
  lid.lastChild.textContent = state.lid ? 'Deckel ab' : 'Deckel'; lid.classList.toggle('lifted', state.lid);
}
function commit(opt, msg) { draw(opt); ui(msg); save(); }

/* ---------- Aktionen ---------- */
function add(t, from) {
  if (t === LID) { if (state.lid) return; remember(); state.lid = true; commit({ from: { ...from, key: 'lid' } }); return; }
  if (state.layers.length >= MAX) { ui('Mehr passt nicht auf den Bagel'); return; }
  remember(); const l = { t, id: uid++, f: flipFor(state.layers, t) }; state.layers.push(l); commit({ from: { ...from, key: l.id } });
}
const local = e => { const r = $('app').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
const onPlate = p => Math.abs(p.x - cx) < 2.1 * U && p.y > cy - 2.9 * U && p.y < cy + 1.35 * U;

/* Zutat aus der Leiste ziehen oder antippen */
const tray = $('tray');
for (const [t, name] of [...Object.entries(ITEMS).map(([t, i]) => [t, i.name]), [LID, 'Deckel']]) {
  const b = document.createElement('button'); b.dataset.t = t; b.type = 'button';
  const i = new Image(); i.src = src(t); i.alt = ''; i.draggable = false;
  b.append(i, Object.assign(document.createElement('span'), { textContent: name })); tray.append(b);
  let dragged = false;
  b.addEventListener('pointerdown', e => {
    dragged = false; if (e.button || busy || (t === LID && state.lid)) return;
    const s = local(e);
    track(b, e, {
      start: () => { dragged = true; b.classList.add('lifted'); return makeGhost(t, s, .3); },
      end: (p, ok, g) => {
        b.classList.remove('lifted'); g.remove();
        if (ok && onPlate(p)) add(t, { x: p.x, y: p.y }); else ui();
      }
    });
  });
  b.addEventListener('click', () => {
    if (dragged) { dragged = false; return; }
    if (busy) return;
    if (t === LID && state.lid) { remember(); state.lid = false; commit(); return; }
    const r = i.getBoundingClientRect(); add(t, { ...local({ clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }), s: .25, tap: true });
  });
}
let busy = false;
function makeGhost(t, p, s, f) {
  const g = new Image(); g.src = src(t); g.alt = ''; g.className = 'ghost'; g.draggable = false; size(g);
  g.flip = f ? ' scaleX(-1)' : ''; g.style.transform = at(p.x, p.y, s) + g.flip; $('app').append(g); g.getBoundingClientRect();
  g.style.transition = 'transform .09s ease-out'; return g;
}
function track(node, e, h) {
  const id = e.pointerId, s = local(e), lift = e.pointerType === 'touch' ? .45 * U : 0; let ghost = null;
  busy = true; node.setPointerCapture(id);
  const pos = ev => { const p = local(ev); p.y -= lift; return p; };
  const move = ev => {
    if (ev.pointerId !== id) return; const p = pos(ev);
    if (!ghost) { if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 8) return; ghost = h.start(s); }
    ghost.style.transform = at(p.x, p.y, onPlate(p) ? 1 : .8) + ghost.flip; h.move?.(p);
  };
  const stop = ev => {
    if (ev.pointerId !== id) return;
    for (const n of ['pointermove', 'pointerup', 'pointercancel']) node.removeEventListener(n, n === 'pointermove' ? move : stop);
    busy = false; if (ghost) h.end(pos(ev), ev.type === 'pointerup', ghost);
  };
  node.addEventListener('pointermove', move); node.addEventListener('pointerup', stop); node.addEventListener('pointercancel', stop);
}

/* Treffer nur auf sichtbaren Pixeln, von oben nach unten */
const alpha = {};
async function loadAlpha(t) {
  const i = new Image(); i.src = src(t); await i.decode();
  const c = document.createElement('canvas'); c.width = 200; c.height = 150;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, 200, 150); alpha[t] = x.getImageData(0, 0, 200, 150).data;
}
function hit(p) {
  const { out, top } = heights(state.layers), all = state.layers.map((l, i) => ({ l, i, t: l.t, y: out[i], f: l.f }));
  if (state.lid) all.push({ t: LID, y: top });
  for (const a of all.reverse()) {
    const px = Math.floor(((a.f ? cx - p.x : p.x - cx) + 2 * U) / (4 * U) * 200), py = Math.floor((p.y - cy + a.y * TILT * U + 1.5 * U) / (3 * U) * 150);
    if (px >= 0 && py >= 0 && px < 200 && py < 150 && alpha[a.t]?.[(py * 200 + px) * 4 + 3] > 60) return a;
  }
}
/* Schicht vom Bagel nehmen: umsortieren oder herunterziehen */
$('stage').addEventListener('pointerdown', e => {
  if (e.button || busy) return; const h = hit(local(e)); if (!h) return;
  let slot = 0; const before = { layers: [...state.layers], lid: state.lid };
  track($('stage'), e, {
    start: s => {
      if (h.l) { state.layers = state.layers.filter(x => x !== h.l); slot = h.i; ui('Nach oben oder unten schieben, daneben ablegen zum Entfernen'); } else state.lid = false;
      draw({ open: !!h.l }); return makeGhost(h.t, s, 1, h.f);
    },
    move: p => {
      if (!h.l) return; const y = (cy - p.y) / (TILT * U), { out } = heights(state.layers, true);
      slot = out.filter(o => o + .05 < y).length;
      state.layers.forEach((l, i) => place(els.get(l.id), out[i] + (onPlate(p) && i >= slot ? .25 : 0), i + 1, l.f));
    },
    end: (p, ok, g) => {
      g.remove(); if (!ok) { state = before; commit(); return; }
      const keep = onPlate(p);
      if (h.l && keep) state.layers.splice(slot, 0, h.l); if (!h.l) state.lid = keep;
      if (state.layers.some((l, i) => l !== before.layers[i]) || state.layers.length !== before.layers.length || state.lid !== before.lid) { past.push(before); }
      commit({ from: keep ? { ...p, key: h.l ? h.l.id : 'lid' } : null });
    }
  });
});

const wait = ms => new Promise(r => setTimeout(r, ms));
$('undo').onclick = () => { if (!busy && past.length) { state = past.pop(); commit(); } };
$('reset').onclick = () => { if (busy) return; remember(); state = { layers: [], lid: false }; commit(); };
$('original').onclick = async () => {
  if (busy) return; busy = true; $('original').disabled = true;
  remember(); const mark = past.length; state = { layers: [], lid: false }; commit();
  for (const t of [...ORIGINAL, LID]) {
    const r = tray.querySelector(`[data-t="${t}"] img`).getBoundingClientRect();
    add(t, { ...local({ clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }), s: .25, tap: true });
    await wait(calm ? 0 : 430);
  }
  past.length = mark; busy = false; $('original').disabled = false; ui();
};

/* ---------- Bild erzeugen und teilen ---------- */
async function picture() {
  const W = 1080, H = 1350, u = W / 4.3, x0 = W / 2, y0 = H * .64, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), load = async t => { const i = new Image(); i.src = src(t); await i.decode(); return i; };
  x.drawImage(await load('szene'), x0 - 3.75 * u, y0 - 4.5 * u, 7.5 * u, 9 * u);
  const { out, top } = heights(state.layers);
  for (const [t, y, sh, f] of [[BASE, 0, 0], ...state.layers.map((l, i) => [l.t, out[i], .05, l.f]), ...(state.lid ? [[LID, top, .125]] : [])]) {
    x.shadowColor = sh ? 'rgba(30,11,2,.5)' : 'transparent'; x.shadowOffsetY = sh * u; x.shadowBlur = sh * u * 1.3;
    const img = await load(t); x.save(); x.translate(x0, y0 - y * TILT * u); if (f) x.scale(-1, 1);
    x.drawImage(img, -2 * u, -1.5 * u, 4 * u, 3 * u); x.restore();
  }
  x.shadowColor = 'transparent'; x.fillStyle = '#f6ece0'; x.textAlign = 'center';
  x.font = '800 64px "Open Sans",system-ui,sans-serif'; x.fillText(bagelName(), W / 2, 130);
  x.font = '400 34px "Open Sans",system-ui,sans-serif'; x.fillText([...new Set(state.layers.map(l => ITEMS[l.t].name))].join(', '), W / 2, 190);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .9));
}
function showPicture(blob) {
  const d = document.createElement('dialog'), i = new Image(), b = document.createElement('button'), p = document.createElement('p');
  i.src = URL.createObjectURL(blob); i.alt = bagelName() + ' auf einem Teller'; p.textContent = 'Bild gedrückt halten, um es zu sichern'; b.textContent = 'Schließen'; b.onclick = () => d.close();
  d.append(i, p, b); d.onclose = () => { URL.revokeObjectURL(i.src); d.remove(); }; $('app').append(d); d.showModal();
}
$('share').onclick = async () => {
  try {
    const embedded = window.self !== window.top; // In eingebetteten Seiten sind Teilen und Download gesperrt
    if (embedded) { showPicture(await picture()); return; }
    const f = new File([await picture()], 'mein-bagel.jpg', { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) { await navigator.share({ files: [f], title: bagelName() }); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    ui('Bild gespeichert');
  } catch (e) { if (e.name !== 'AbortError') ui('Das Bild konnte nicht geteilt werden. Versuch es noch einmal.'); }
};

/* ---------- Start ---------- */
ui(); measure(); draw();
new ResizeObserver(() => { measure(); for (const e of els.values()) size(e); draw(); }).observe($('app'));
Promise.all([...Object.keys(ITEMS), LID].map(loadAlpha)).catch(() => {});
document.addEventListener('contextmenu', e => { if (!e.target.closest('dialog')) e.preventDefault(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

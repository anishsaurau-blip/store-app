// Colony view: rendered pictures of one model from many angles. Drag to turn; the plots on top are live and can be pressed.
let live3 = null;
const calm = matchMedia('(prefers-reduced-motion:reduce)');
function stop3() { live3?.end(); live3 = null; }
// Each set: picture size, camera target, distance, height angle, number of pictures, step between them, middle picture
const TURN = { '103w': [1280, 720, [-70, 40, -40], 900, .36, 24, .065, 11], '103n': [860, 860, [0, 0, 10], 1250, .68, 18, .085, 8], '110n': [860, 860, [0, 0, 10], 0, .68, 18, .085, 8] };
const turnCache = {};

async function start3(el, p, { hero, pick }) {
  const key = p.id + (hero && innerWidth >= 760 ? 'w' : 'n'), T = TURN[key]; if (!T) return;
  const [W, H, c, dist0, elv, N, st, mid] = T, L0 = plotsOf(p), L = { W: L0.W + 70 + p.road, H: L0.H }, dist = dist0 || 1250 * Math.hypot(L.W, L.H) / 700;
  const im = turnCache[key] ||= [], box = document.createElement('div'), cv = document.createElement('canvas'), x = cv.getContext('2d'); let dead = false, at = mid, want = mid, zoom = 1, last = null, moved = 0, vel = 0, glide = 0, anim = 0, touched = false;
  cv.width = W; cv.height = H; cv.setAttribute('aria-hidden', 'true'); box.className = 'turn' + (el.clientWidth < 560 ? ' small' : ''); box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg>`; box.prepend(cv);
  const svg = $('svg', box);
  const off = live3 = { end() { dead = true; cancelAnimationFrame(anim); cancelAnimationFrame(glide); box.remove(); } };
  // Same camera as the pictures, so the plots land exactly on the ground
  const cam = i => { const a = -.5 + (i - mid) * st, ce = Math.cos(elv), se = Math.sin(elv), pos = [c[0] + Math.sin(a) * ce * dist, c[1] + se * dist, c[2] + Math.cos(a) * ce * dist], f = [-Math.sin(a) * ce, -se, -Math.cos(a) * ce], r = [Math.cos(a), 0, -Math.sin(a)], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], k = H / 2 / Math.tan(14 * Math.PI / 180), d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    return (X, Y, Z) => { const v = [X - pos[0], Y - pos[1], Z - pos[2]], z = d(v, f); return [W / 2 + d(v, r) / z * k, H / 2 - d(v, u) / z * k]; }; };
  const over = i => { const P = cam(i), s = a => a.map(v => v.map(n => n.toFixed(1)).join()).join(' ');
    let pins = '', shapes = '';
    for (const q of plotsOf(p)) { const X = q.x - L.W / 2, Z = q.y - L.H / 2, g = 1.5, sel = q.no === M.no;
      shapes += `<polygon data-no="${q.no}" class="${q.st}${sel ? ' sel' : ''}" points="${s([P(X + g, .6, Z + g), P(X + q.w - g, .6, Z + g), P(X + q.w - g, .6, Z + q.d - g), P(X + g, .6, Z + q.d - g)])}"/>`;
      const m = P(X + q.w / 2, .6, Z + q.d / 2);
      if (sel) { const h = P(X + q.w / 2, q.st === 'sold' || q.st === 'book' ? 58 : 34, Z + q.d / 2); pins += `<path class="pinl" d="M${s([m])}L${s([h])}"/><g transform="translate(${s([h])})"><rect x="-31" y="-15" width="62" height="28" rx="14"/><text y="5">Plot ${q.no}</text></g>`; }
      else if (q.st === 'free') shapes += `<text x="${m[0].toFixed(1)}" y="${(m[1] + 4).toFixed(1)}">${q.no}</text>`; }
    svg.innerHTML = shapes + pins; };
  const show = () => { const i = Math.max(0, Math.min(N - 1, Math.round(want))); let j = -1; for (let d = 0; d < N && j < 0; d++) { if (im[i - d]) j = i - d; else if (im[i + d]) j = i + d; } if (j < 0) return; if (j !== at || !cv.dataset.on) { x.drawImage(im[j], 0, 0, W, H); cv.dataset.on = 1; at = j; } over(at); };
  const turn = dx => { touched = true; want = Math.max(0, Math.min(N - 1, want - dx * .035)); show(); };
  // After a drag the view glides to a stop
  const slide = () => { glide = 0; if (dead || Math.abs(vel) < .25) return; turn(vel); vel *= .92; glide = requestAnimationFrame(slide); };
  box.addEventListener('pointerdown', e => { cancelAnimationFrame(glide); last = e; moved = 0; vel = 0; });
  box.addEventListener('pointermove', e => { if (!last) return; const dx = e.clientX - last.clientX; moved += Math.abs(dx) + Math.abs(e.clientY - last.clientY); if (moved > 6) { if (!box.hasPointerCapture(e.pointerId)) box.setPointerCapture(e.pointerId); turn(dx); vel = vel * .6 + dx * .4; } last = e; });
  box.addEventListener('pointerup', e => { const no = moved <= 6 && +e.target.dataset?.no; last = null; if (no) { pick(no); M.no = no; touched = true; over(at); } else if (moved > 6 && !calm.matches) slide(); });
  box.addEventListener('pointercancel', () => { last = null; });
  off.mark = () => over(at); off.turn = turn; off.zoom = s => { zoom = Math.max(1, Math.min(2.5, zoom + s * .3)); box.style.transform = `scale(${zoom})`; };
  await introDone; if (dead) return;
  // Middle picture first, then every other one, then the rest
  const get = async n => { const r = await fetch(`turn-${key}-${n}.json`); if (!r.ok) throw 0; await Promise.all((await r.json()).map(async ([i, d]) => { const m = new Image(); m.src = 'data:image/webp;base64,' + d; await m.decode(); im[i] = m; })); };
  try { if (!im[mid]) await get(0); } catch { return no3(el); }
  if (dead) return; el.append(box); el.classList.add('on'); show();
  for (const n of [1, 2]) { if (im.full) break; try { await get(n); } catch { continue; } if (dead) return; if (n === 2) im.full = true;
    if (n === 1 && hero && !touched && !calm.matches) { const t0 = performance.now(), f = () => { if (dead || touched) return; const k = Math.min(1, (performance.now() - t0) / 2600); want = mid + Math.sin(k * Math.PI * 2) * 3.4 * (1 - k * .4); show(); if (k < 1) anim = requestAnimationFrame(f); else { want = mid; show(); } }; f(); } }
}
function no3(el) { const n = el.parentElement?.querySelector('.hint3'); if (n) n.textContent = 'The turning view did not load. Use the plot map to choose a plot.'; }

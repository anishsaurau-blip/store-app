// The name written in particles. They scatter around the pointer or finger and come back.
function particleName(cv, word, { gather = true } = {}) {
  const x = cv.getContext('2d'), P = { x: -1e4, y: -1e4, on: 0 }; let W = 0, H = 0, d = 1, n = 0, X, Y, U, V, A, B, S, G, raf = 0, dead = false, seen = true, mode = 'name', t0 = 0;
  const COL = ['#ffb21a', '#ffc451', '#ffd98f', '#fff1cf', '#ffffff', '#d5dcff', '#a9b6ff', '#8291ff'];
  function size() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    d = Math.min(devicePixelRatio || 1, 2); W = cv.width = Math.round(w * d); H = cv.height = Math.round(h * d);
    const o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d', { willReadFrequently: true }), font = s => `800 ${s}px "Anek Latin",system-ui,sans-serif`;
    g.font = font(100); const s = Math.min(W * .9 / g.measureText(word).width * 100, H * .62); g.font = font(s); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const m = g.measureText(word); g.fillText(word, W / 2, H / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    const px = g.getImageData(0, 0, W, H).data, at = []; for (let i = 0; i < W * H; i++) if (px[i * 4 + 3] > 128) at.push(i);
    const max = Math.min(w < 700 ? 5500 : 19000, at.length), old = n; const F = () => new Float32Array(max); const ox = X, oy = Y;
    X = F(); Y = F(); U = F(); V = F(); A = F(); B = F(); S = F(); G = new Uint8Array(max); n = max;
    for (let i = 0; i < n; i++) {
      const k = at[Math.random() * at.length | 0]; A[i] = k % W + Math.random(); B[i] = (k / W | 0) + Math.random(); S[i] = (.7 + Math.random() * (w < 700 ? .9 : 1.5)) * d;
      G[i] = Math.max(0, Math.min(COL.length - 1, (A[i] / W + (Math.random() - .5) * .22) * COL.length | 0));
      if (old && i < old) { X[i] = ox[i]; Y[i] = oy[i]; } else if (gather) { const a = Math.random() * 6.283, r = (.35 + Math.random() * .6) * Math.max(W, H); X[i] = W / 2 + Math.cos(a) * r; Y[i] = H / 2 + Math.sin(a) * r * .7; } else { X[i] = A[i]; Y[i] = B[i]; }
    }
    wake();
  }
  function step() {
    raf = 0; if (dead || !seen) return; const R = Math.min(W * .13, 150 * d), R2 = R * R; let e = 0;
    for (let i = 0; i < n; i++) {
      if (mode === 'name') { U[i] = (U[i] + (A[i] - X[i]) * .022) * .86; V[i] = (V[i] + (B[i] - Y[i]) * .022) * .86; }
      else { U[i] *= .985; V[i] = V[i] * .985 + .03 * d; }
      const a = X[i] - P.x, b = Y[i] - P.y, q = a * a + b * b; if (q < R2) { const l = Math.sqrt(q) || 1, f = (1 - l / R) * 3.4 * d; U[i] += a / l * f - b / l * f * .35; V[i] += b / l * f + a / l * f * .35; }
      X[i] += U[i]; Y[i] += V[i]; e += Math.abs(U[i]) + Math.abs(V[i]);
    }
    x.clearRect(0, 0, W, H); for (let c = 0; c < COL.length; c++) { x.fillStyle = COL[c]; for (let i = 0; i < n; i++) if (G[i] === c) x.fillRect(X[i], Y[i], S[i], S[i]); }
    if (e / n > .012 * d || P.on) wake();
  }
  const wake = () => { raf ||= requestAnimationFrame(step); };
  const move = e => { const r = cv.getBoundingClientRect(); P.x = (e.clientX - r.left) * d; P.y = (e.clientY - r.top) * d; P.on = 1; wake(); }, out = () => { P.x = P.y = -1e4; P.on = 0; wake(); };
  cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', move); for (const k of ['pointerleave', 'pointercancel', 'pointerup']) cv.addEventListener(k, e => { if (k !== 'pointerup' || e.pointerType !== 'mouse') out(); });
  const ro = new ResizeObserver(size), io = new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) wake(); });
  const font = document.fonts?.load('800 100px "Anek Latin"').catch(() => { }) || Promise.resolve();
  Promise.race([font, new Promise(r => setTimeout(r, 900))]).then(() => { if (!dead) { ro.observe(cv); io.observe(cv); } });
  return { burst() { mode = 'free'; for (let i = 0; i < n; i++) { const a = X[i] - W / 2, b = Y[i] - H / 2, l = Math.hypot(a, b) || 1, f = (6 + Math.random() * 20) * d; U[i] = a / l * f + (Math.random() - .5) * 8 * d; V[i] = b / l * f + (Math.random() - .5) * 12 * d; } wake(); }, end() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); } };
}

// Opening: once per visit, on the homepage only. Any press, key or scroll skips it.
const introDone = (() => {
  let shown; try { shown = sessionStorage.getItem('vv-intro'); } catch { }
  const h = location.hash.slice(1); if (shown || (h && h !== 'home') || matchMedia('(prefers-reduced-motion:reduce)').matches) return Promise.resolve();
  try { sessionStorage.setItem('vv-intro', 1); } catch { }
  const el = document.createElement('div'); el.id = 'intro'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<canvas></canvas>'; document.body.append(el);
  const p = particleName(el.firstChild, 'Vastuvika');
  return new Promise(ok => { let gone = false; const go = () => { if (gone) return; gone = true; for (const k of ['pointerdown', 'keydown', 'wheel', 'touchmove']) removeEventListener(k, go); p.burst(); el.classList.add('bye'); setTimeout(() => { p.end(); el.remove(); ok(); }, 900); }; for (const k of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(k, go, { passive: true }); setTimeout(go, 2600); });
})();

let nameP = null;
function startName() { nameP?.end(); nameP = null; const c = $('#nameart canvas'); if (c) nameP = particleName(c, 'Vastuvika', { gather: !calm.matches }); }
const nameHtml = () => `<section id="nameart"><h2 class="skip">Vastuvika</h2><canvas aria-hidden="true"></canvas><div class="wrap row between"><p>Land in Bihar, with the papers checked first.</p><a class="btn pri" href="#search">Search properties</a></div></section>`;

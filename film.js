// Scroll film: 107 pictures of one flight, from above by day to the lane at night. Plus the torch on the papers.
let film = null;
function stopFilm() { film?.(); film = null; }
function startFilm() {
  const el = $('#film'); if (!el || calm.matches) return;
  const N = 107, cv = $('canvas', el), x = cv.getContext('2d'), im = [], caps = [...el.querySelectorAll('.cap')]; let raf = 0, cur = 0, started = false, pose = -1;
  const urls = [];
  // Four packs: every 4th picture first, so the flight works early and then gets smoother
  const all = async () => { started = true; for (const n of [1, 2, 3, 4]) { let l; try { l = await (await fetch(`film-${n}.json`)).json(); } catch { continue; } await Promise.all(l.map(async ([i, d]) => { if (dead) return; const m = new Image(), u = URL.createObjectURL(new Blob([Uint8Array.from(atob(d), c => c.charCodeAt(0))], { type: 'image/webp' })); urls.push(u); m.src = u; try { await m.decode(); } catch { return; } im[i] = m; if (Math.abs(i - want()) < 5) { cur = 0; ask(); } })); } };
  let dead = false;
  const pos = () => { const r = el.getBoundingClientRect(), h = r.height - $('.fs', el).clientHeight; return Math.min(1, Math.max(0, (76 - r.top) / h)); };
  const want = () => Math.min(N - 1, pos() / .94 * (N - 1));
  const near = i => { for (let d = 0; d < N; d++) { if (im[i - d]) return im[i - d]; if (im[i + d]) return im[i + d]; } };
  const put = (m, a) => { const W = cv.width, H = cv.height, k = Math.max(W / m.width, H / m.height), w = m.width * k, h = m.height * k; x.globalAlpha = a; x.drawImage(m, (W - w) / 2, (H - h) / 2, w, h); };
  const draw = () => { raf = 0; const t = pos(), goal = want(); if (pose < 0 || Math.abs(goal - pose) > 45) pose = goal; pose += (goal - pose) * .2; if (Math.abs(goal - pose) > .3) ask(); else pose = goal; const i = Math.round(pose), m = near(i); if (m && m !== cur) { put(m, 1); cur = m; } const s = t < .34 ? 0 : t < .68 ? 1 : 2; caps.forEach((c, j) => c.classList.toggle('now', j === s)); $('.sun', el).style.setProperty('--t', t); };
  const ask = () => { raf ||= requestAnimationFrame(draw); };
  const size = () => { const b = $('.fs', el), d = Math.min(devicePixelRatio || 1, 1.5); cv.width = b.clientWidth * d; cv.height = b.clientHeight * d; cur = 0; ask(); };
  const io = new IntersectionObserver(e => { if (e[0].isIntersecting && !started) { all(); io.disconnect(); } }, { rootMargin: '1400px' }), ro = new ResizeObserver(size);
  io.observe(el); ro.observe($('.fs', el)); addEventListener('scroll', ask, { passive: true }); size();
  film = () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); removeEventListener('scroll', ask); urls.forEach(u => URL.revokeObjectURL(u)); };
}
const filmHtml = () => `<section id="film" aria-label="A trip through the colony, from day to night"><div class="fs"><img src="img/hero.jpg" alt="Sample colony from above, by day"><canvas aria-hidden="true"></canvas><div class="wrap caps"><div class="cap now"><h2>See the whole layout by day</h2><p>84 plots, 30 ft roads and a park, all clear from above.</p></div><div class="cap"><h2>Walk in through the gate at sunset</h2><p>See how wide the road is and who your neighbours would be.</p></div><div class="cap"><h2>Stand in your own lane at night</h2><p>Then come and see the real place. Site visits are free.</p><a class="btn pri" href="#map-103">Choose your plot</a></div></div><div class="sun" aria-hidden="true"><i></i></div><p class="note">3D model of a sample colony</p></div></section>`;

// A sample land paper in the dark; the torch follows the pointer or a finger
const paperHtml = () => { const rows = [['Raiyat (owner)', 'Sample name'], ['Village (mauja)', 'Sample mauja'], ['Khata number', '000'], ['Khesra number', '0000'], ['Area (rakba)', '6.25 dismil'], ['Lagan', 'Paid up to date']];
  const p = `<div class="kagaz"><b>Land record</b><small>Sample, not a real document</small><dl>${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><svg viewBox="0 0 90 90"><circle cx="45" cy="45" r="40" fill="none" stroke="#a3200f" stroke-width="3"/><circle cx="45" cy="45" r="31" fill="none" stroke="#a3200f" stroke-width="1.5"/><text x="45" y="50" font-size="15" font-weight="700" text-anchor="middle" fill="#a3200f">Sample</text></svg></div>`;
  return `<div class="torch" id="torch"><div class="dim" aria-hidden="true">${p}</div><div class="lit">${p}</div><p>Move the torch to read the paper</p></div>`; };
document.addEventListener('pointermove', e => { const t = e.target.closest?.('#torch'); if (!t) return; const r = t.getBoundingClientRect(); t.style.setProperty('--x', e.clientX - r.left + 'px'); t.style.setProperty('--y', e.clientY - r.top + 'px'); }, { passive: true });

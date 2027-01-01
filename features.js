// ---------- colony plot map, compare, document checklist, areas, FAQ ----------
S.plots ||= {}; S.compare ||= [];

// Block layout per colony: [columns of blocks, rows of blocks, plots per block row].
// Every block has two rows of plots back to back. Replace with the real layout later.
const LAYOUT = { 103: [2, 3, 7], 110: [3, 4, 5] };
const PST = { free: ['Available', '#a9d678'], book: ['Booked', '#ffc94d'], hold: ['Reserved', '#8fb9e8'], sold: ['Registered', '#d8cdbf'] };
const plotCache = {};
function plotsOf(p) {
  const [bc, br, n] = LAYOUT[p.id] || [2, 2, 5], base = plotCache[p.id] ||= (() => {
    const out = [], R0 = p.road, w = p.w, d = p.d; let no = 0;
    for (let r = 0; r < br; r++) for (let half = 0; half < 2; half++) for (let c = 0; c < bc; c++) for (let i = 0; i < n; i++) {
      no++; const corner = i === 0 || i === n - 1, k = (no * 37 + p.id) % 10;
      out.push({ no, x: R0 + c * (n * w + R0) + i * w, y: R0 + r * (2 * d + R0) + half * d, w, d, face: half ? 'South' : 'North', corner, price: Math.round(p.price * (corner ? 1.1 : 1) / 1000) * 1000, st: k < 5 ? 'free' : k < 7 ? 'book' : k < 8 ? 'hold' : 'sold' });
    }
    return Object.assign(out, { W: R0 + bc * (n * w + R0), H: R0 + br * (2 * d + R0) });
  })();
  return Object.assign(base.map(q => ({ ...q, st: S.plots[p.id + '-' + q.no] || q.st })), { W: base.W, H: base.H });
}
const M = { id: 0, no: 0, zoom: 1, face: '', only: false, v3: false };
const fits = q => (!M.face || (M.face === 'corner' ? q.corner : q.face === M.face)) && (!M.only || q.st === 'free');

function mapSvg(p, live = true) {
  const l = plotsOf(p), park = 70, W = l.W + park + p.road, H = l.H;
  const cells = l.map(q => { const on = live && q.no === M.no, dim = live && !fits(q);
    return `<g${live ? ` class="pl" data-act="plot" data-v="${q.no}"` : ''} opacity="${dim ? .22 : 1}"><title>Plot ${q.no}, ${PST[q.st][0]}</title><rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.d}" fill="${PST[q.st][1]}" stroke="${on ? '#23308f' : '#fff'}" stroke-width="${on ? 4 : 1.5}"/><text x="${q.x + q.w / 2}" y="${q.y + q.d / 2 + 4}" font-size="12" font-weight="700" text-anchor="middle" fill="#12173a">${q.no}</text>${q.st === 'sold' ? `<path d="M${q.x + 5} ${q.y + q.d - 6}h${q.w - 10}" stroke="#6d5148" stroke-width="2"/>` : ''}</g>`; }).join('');
  const sel = live && l[M.no - 1];
  return `<svg viewBox="0 0 ${W} ${H + 26}" role="img" aria-label="Plot map of ${esc(p.title)}, ${l.length} plots"><rect width="${W}" height="${H}" fill="#8d8f9d"/><rect x="${l.W}" y="${p.road}" width="${park}" height="${H - 2 * p.road}" rx="8" fill="#7fae4e"/>${[.2, .4, .6, .8].map(f => `<circle cx="${l.W + (f * 170 | 0) % 40 + 16}" cy="${p.road + (H - 2 * p.road) * f}" r="11" fill="#4d7a2b"/>`).join('')}<text x="${l.W + park / 2}" y="${H * .53}" font-size="15" font-weight="700" text-anchor="middle" fill="#fff">Park</text>${cells}${sel ? `<rect x="${sel.x}" y="${sel.y}" width="${sel.w}" height="${sel.d}" fill="none" stroke="#23308f" stroke-width="4"/>` : ''}<rect x="0" y="${H}" width="${W}" height="26" fill="#5b5e70"/><text x="${W / 2}" y="${H + 18}" font-size="14" font-weight="700" text-anchor="middle" fill="#fff">Main road and gate</text><g transform="translate(${W - p.road / 2 - 1} 20)"><path d="M0-14l6 17-6-4-6 4z" fill="#fff"/></g></svg>`;
}
const counts = l => Object.keys(PST).map(k => [k, l.filter(q => q.st === k).length]);
const key = l => `<div class="row key num">${counts(l).map(([k, n]) => `<span><i style="background:${PST[k][1]}"></i>${PST[k][0]} ${n}</span>`).join('')}</div>`;

R.map = id => {
  const p = getP(id); if (!p || !p.colony || p.status !== 'live') return R.projects();
  if (M.id !== p.id) { const f = plotsOf(p).find(q => q.st === 'free'); Object.assign(M, { id: p.id, no: f?.no || 1, zoom: 1, face: '', only: false }); }
  const l = plotsOf(p);
  return `<div class="wrap band" style="padding-top:32px"><p class="small"><a href="#p-${p.id}">${esc(p.title)}</a></p><h1>Choose your plot on the map</h1><p>Press a plot number to see its price, facing and status. This layout is a sample.</p>${key(l)}
<div class="row" style="margin:18px 0;align-items:end"><div style="width:170px">${sel('m-face', 'Facing', [['', 'All'], ['North', 'North'], ['South', 'South'], ['corner', 'Corner plot']], M.face)}</div><div style="width:170px">${sel('m-no', 'Plot number', l.map(q => [q.no, 'Plot ' + q.no]), M.no)}</div><label class="check"><input type="checkbox" id="m-only"${M.only ? ' checked' : ''}><span>Available only</span></label><span class="row" style="margin-left:auto"><button class="mini" data-act="view" aria-pressed="${M.v3}">${M.v3 ? 'Flat map' : 'View in 3D'}</button><button class="mini" data-act="zoom" data-v="-1" aria-label="Zoom out">Zoom out</button><button class="mini" data-act="zoom" data-v="1" aria-label="Zoom in">Zoom in</button></span></div>
<div class="det mapdet">${M.v3 ? `<div><div class="stage3" data-colony="${p.id}">${art(p)}</div><p class="small soft hint3x" style="margin-top:8px">Drag to turn, press a plot to choose it.</p></div>` : `<div class="mapbox" tabindex="0" role="group" aria-label="Plot map, scroll to look around"><div id="mapsvg" style="width:${M.zoom * 100}%">${mapSvg(p)}</div></div>`}<aside id="plotinfo" aria-live="polite">${plotInfo(p)}</aside></div></div>`;
};
function plotInfo(p) {
  const q = plotsOf(p)[M.no - 1], own = S.role === 'admin' || (S.role === 'dealer' && p.dealer === ME.dealer);
  return `<div class="box${q.st === 'free' ? ' y' : ''}"><div class="row between"><h2 style="margin:0">Plot ${q.no}</h2><b>${PST[q.st][0]}</b></div><div class="out num" style="margin:8px 0 10px">${big(q.price)}</div>${lines([['Dimensions', `${q.w} × ${q.d} ft`], ['Size', `${n2(q.w * q.d / 1361.25)} katha, ${n0(q.w * q.d)} sq ft`], ['Facing', q.face + (q.corner ? ', corner' : '')], ['Road', p.road + ' ft'], ['Rate', rs(q.price / (q.w * q.d)) + ' / sq ft']])}
${q.st === 'free' ? `<h3 style="margin-top:20px">Free site visit to this plot</h3>${visitForm(p, q.no)}` : `<p style="margin:16px 0 0">This plot is not available right now. "Available only" shows the plots you can still choose.</p>`}
${own ? `<div style="margin-top:20px">${sel('m-st', 'Change status (dealer and admin only)', Object.entries(PST).map(([k, v]) => [k, v[0]]), q.st)}</div>` : ''}</div>`;
}
function mapDraw() { const p = getP(M.id), s = $('#mapsvg'); if (s) { s.innerHTML = mapSvg(p); s.style.width = M.zoom * 100 + '%'; } else live3?.mark?.(M.no); $('#plotinfo').innerHTML = plotInfo(p); $('#m-no').value = M.no; minDate(); }
function minDate() { const e = $('#v-date'), t = new Date(); if (e) e.min = [t.getFullYear(), String(t.getMonth() + 1).padStart(2, '0'), String(t.getDate()).padStart(2, '0')].join('-'); }
const visitForm = (p, no) => `<form class="form" data-form="visit" data-id="${p.id}"${no ? ` data-plot="${no}"` : ''} style="grid-template-columns:1fr;gap:12px">${inp('v-name', 'Your name', 'required maxlength="60" autocomplete="name"')}${inp('v-mobile', 'Mobile number', 'required inputmode="numeric" pattern="[6-9][0-9]{9}" title="10-digit mobile number" maxlength="10" autocomplete="tel-national"')}${inp('v-date', 'Preferred date', 'type="date" required')}<label class="check"><input type="checkbox" id="v-ok" required><span>You may call or WhatsApp me about this site visit.</span></label><div hidden><input id="v-web" name="website" tabindex="-1" autocomplete="off"></div><button class="pri">Book site visit</button></form>`;

const colonyCard = p => { const l = plotsOf(p), f = counts(l)[0][1]; return `<article class="colony"><a class="mini-map" href="#map-${p.id}" aria-label="Open the plot map of ${esc(p.title)}">${art(p)}</a><div><h3>${esc(p.title)}</h3><p class="soft" style="margin:0 0 6px">${esc(p.loc)}, ${esc(p.district)}</p><div class="price num">${big(p.price)} <span class="small soft">onwards</span></div><p class="num" style="margin:6px 0 14px"><b>${f} plots available</b> out of ${l.length}</p><div class="row"><a class="btn pri" href="#map-${p.id}">Open the plot map</a><a class="btn" href="#p-${p.id}">Details</a></div></div></article>`; };
const colonies = () => live().filter(p => p.colony);

// ---------- document checklist ----------
const DOCS = p => [['khatiyan', 'Khatiyan'], ['mutation', 'Mutation (dakhil-kharij)'], ['lpc', 'LPC'], ['lagan', 'Lagan rasid'], ['auth', 'Owner’s authorization'], ...(p.colony || p.type === 'flat' ? [['rera', 'RERA certificate']] : [])];
const docDate = p => p.docsAt || Date.now() - (p.id % 9 + 4) * 864e5;
const docList = p => `<h2 style="margin-top:36px">What our admin checked</h2><ul class="docs">${DOCS(p).map(([, t]) => `<li><span class="tick">Checked</span><b>${t}</b><span class="soft">${dt(docDate(p))}</span></li>`).join('')}</ul><p class="small soft">Sample checklist. Checking papers is not a guarantee of title, so have your own advocate check too.</p>`;

// ---------- compare ----------
const inCmp = id => S.compare.includes(id);
R.compare = () => {
  const l = S.compare.map(getP).filter(p => p && p.status === 'live');
  if (!l.length) return `<div class="wrap band"><h1>Compare properties</h1><p>Press Compare on any property card. You can compare up to 3 at a time.</p><a class="btn pri" href="#search">Choose a property</a></div>`;
  const low = (f, ok = () => 1) => { const v = l.filter(ok).map(f); return v.length > 1 ? Math.min(...v) : NaN; }, m = (v, best, t) => `${t}${v === best ? '<br><b class="st ok">Lowest</b>' : ''}`;
  const rate = p => p.price / p.sqft, lp = low(p => p.price), lr = low(rate);
  const rows = [['Price', p => m(p.price, lp, `<b>${big(p.price)}</b>`)], ['Rate, sq ft', p => m(rate(p), lr, rs(rate(p)))], ['Size', p => sizeText(p)], ['Sq ft', p => n0(p.sqft)], ['Type', p => TYPES[p.type][0]], ['Location', p => `${esc(p.loc)}, ${esc(p.district)}`], ['Road', p => p.road + ' ft'], ['Facing', p => esc(p.facing)], ['Papers checked', p => DOCS(p).length + ' types'], ['Registration cost (8%)', p => rs(p.price * .08)], ['Total cost', p => `<b>${big(p.price * 1.08)}</b>`]];
  return `<div class="wrap band"><h1>Compare properties</h1><div class="scroll"><table class="cmp num"><thead><tr><td></td>${l.map(p => `<th scope="col">${art(p)}<a href="#p-${p.id}">${esc(p.title)}</a><br><button class="mini" data-act="cmp" data-v="${p.id}">Remove</button></th>`).join('')}</tr></thead><tbody>${rows.map(([t, f]) => `<tr><th scope="row">${t}</th>${l.map(p => `<td>${f(p)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="small soft" style="margin-top:14px">Registration cost uses 6% + 2%. It can change for a woman buyer or a higher circle value.</p>${l.length < 3 ? '<a class="btn" href="#search">Add another</a>' : ''}</div>`;
};
function cmpBar() { const n = S.compare.length, h = location.hash; $('#cmpbar').innerHTML = n && h !== '#compare' && !/^#(dealer|broker|admin|map)/.test(h) ? `<span class="num">${n} selected</span><a class="btn mini pri" href="#compare">Compare</a><button class="mini" data-act="cmpclear">Clear</button>` : ''; }

// ---------- areas: public projects, status checked December 2026 ----------
const AREAS = [
  { city: 'Bihta', d: 'Patna', what: 'Civil airport', st: 'Under construction', txt: 'A civil terminal is being built beside the Air Force Station. There is no date for flights yet.', src: 'https://bihtapatna.com/' },
  { city: 'Purnia', d: 'Purnia', what: 'Purnia airport', st: 'Open', txt: 'Flights have run since September 2025. The Patna-Purnia expressway is approved but not built.', src: 'https://en.wikipedia.org/wiki/Purnia_Airport' },
  { city: 'Darbhanga', d: 'Darbhanga', what: 'Amas-Darbhanga expressway', st: 'Under construction', txt: 'A 189 km route. About 30% of the work was done by July 2026, so the deadline may slip.', src: 'https://www.signalpe.com/expressways/amas-darbhanga-expressway' }
];
const areas = () => `<section class="band tint"><div class="wrap"><h2>Where big projects are coming up</h2><p>We show the real status of each project. This is not a promise that prices will rise.</p><div class="areas">${AREAS.map(a => `<div><div class="row between"><h3 style="margin:0">${a.city}</h3><span class="st ${a.st === 'Open' ? 'ok' : 'wait'}">${a.st}</span></div><b>${a.what}</b><p style="margin:6px 0 12px">${a.txt}</p><div class="row"><a class="btn mini" href="#search" data-act="city" data-v="${a.city}">${live().filter(p => p.city === a.city).length} properties</a><a class="small" href="${a.src}" target="_blank" rel="noopener">Source</a></div></div>`).join('')}</div></div></section>`;

const FAQ = [
  ['Does a green tick mean the land is free of disputes?', 'No. It means our admin has seen the listed papers. Have your own advocate check the title before you buy.'],
  ['Do I pay for a site visit?', 'No, site visits are free for buyers. Never give an agent cash or token money.'],
  ['Why can’t I see the seller’s number?', 'Both the buyer’s and the seller’s numbers are kept private. Once a visit is confirmed, our team or the assigned partner will contact you.'],
  ['Is a katha the same size everywhere?', 'No. It is usually 1,361.25 sq ft in Patna but differs in many districts. Always compare rates in sq ft.'],
  ['How do I choose a plot in a colony?', 'Open the plot map, press an available plot and book a visit to it. Booking a visit does not reserve the plot.'],
  ['How much does registration cost?', 'Usually about 7.6% to 8.4% of the value, depending on the seller and buyer. Check yours with the stamp duty calculator.']
];
const faq = () => `<section class="band"><div class="wrap"><h2>Common questions</h2><div class="faq">${FAQ.map(([a, b]) => `<details><summary>${a}</summary><p>${b}</p></details>`).join('')}</div></div></section>`;
const partnerBand = () => `<section class="band dark"><div class="wrap row between"><div><h2>Have land or a colony to sell?</h2><p style="margin:0">Become a Main Dealer, add your property and show the plot map of the whole colony.</p></div><div class="row"><a class="btn pri" href="#join-dealer">List a property</a><a class="btn" href="#join-broker">Become a Sub-Broker</a></div></div></section>`;

addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'm-face') { M.face = t.value; mapDraw(); }
  if (t.id === 'm-only') { M.only = t.checked; mapDraw(); }
  if (t.id === 'm-no') { M.no = +t.value; mapDraw(); }
  if (t.id === 'm-st') { S.plots[M.id + '-' + M.no] = t.value; save(); const p = getP(M.id); $('.key').outerHTML = key(plotsOf(p)); if (M.v3) render(true); else mapDraw(); toast(`Plot ${M.no}: ${PST[t.value][0]}`); }
});

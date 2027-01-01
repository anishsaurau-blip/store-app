// ---------- helpers ----------
const $ = (q, r = document) => r.querySelector(q);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n0 = v => Math.round(v).toLocaleString('en-IN');
const n2 = v => (+v).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const rs = v => '₹' + n0(v);
const big = v => v >= 1e7 ? '₹' + n2(v / 1e7) + ' crore' : v >= 1e5 ? '₹' + n2(v / 1e5) + ' lakh' : rs(v);
const dt = t => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const mask = m => m.slice(0, 2) + 'xxxxxx' + m.slice(-2);
const opts = (list, sel) => list.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(t)}</option>`; }).join('');
const field = (id, label, inner) => `<div><label for="${id}">${label}</label>${inner}</div>`;
const inp = (id, label, attr = '') => field(id, label, `<input id="${id}" name="${id}" ${attr}>`);
const sel = (id, label, list, cur) => field(id, label, `<select id="${id}" name="${id}">${opts(list, cur)}</select>`);
const table = (heads, rows, empty) => rows.length ? `<table class="stack"><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td data-l="${heads[i]}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table>` : `<p class="soft">${empty}</p>`;

// ---------- state: kept in this browser only ----------
const KEY = 'vastuvika-demo-2';
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch { }
if (!S || S.v !== 1) S = seedState();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
const F = { district: '', city: '', type: '', q: '', budget: '', size: '', colony: false, sort: 'new' };
const getP = id => S.props.find(p => p.id === +id);
const live = () => S.props.filter(p => p.status === 'live' && !S.hidden.includes(p.district));
const left = l => Math.ceil((l.at + LOCK_DAYS * 864e5 - Date.now()) / 864e5);
const lockOf = m => S.leads.find(l => l.mobile === m && left(l) > 0);
const alertTo = (to, text) => { S.alerts.unshift({ at: Date.now(), to, text }); };
let tt;
const toast = m => { $('#toast').textContent = m; clearTimeout(tt); tt = setTimeout(() => $('#toast').textContent = '', 4500); };

// ---------- area ----------
const sizeText = p => p.type === 'flat' || (p.type === 'shop' && !p.d) ? n0(p.sqft) + ' sq ft'
  : p.type === 'farm' ? n2(p.sqft / DISMIL) + ' dismil' : n2(p.sqft / 1361.25) + ' katha';

// ---------- frame ----------
const logo = markSvg();
function frame() {
  const L = (h, t, s = '') => `<a href="#${h}">${t}${s && `<small>${s}</small>`}</a>`;
  const role = { dealer: 'Dealer panel', broker: 'Sub-broker panel', admin: 'Admin panel', buyer: 'My account' }[S.role];
  $('#top').innerHTML = `<p class="preview"><b>Preview website.</b> Listings, prices and dealers are samples. Nothing here is for sale yet.</p><div class="wrap bar"><a class="logo" href="#home">${logo}<span><b>Vastuvika</b> Realty<small class="unit">A unit of Bunch Vision Services</small></span></a>
  <select id="dist" aria-label="Choose a district"><option value="">All Bihar</option>${opts(DISTRICTS, F.district)}</select>
  <button id="menu" class="mini" data-act="menu" aria-expanded="false">Menu</button>
  <nav class="main" aria-label="Main">
  <details><summary class="nv">Buy property</summary><div class="drop">${Object.entries(TYPES).map(([k, [a, b]]) => `<a href="#search" data-act="type" data-v="${k}">${a}<small>${b}</small></a>`).join('')}</div></details>
  <a href="#projects">Colonies</a>
  <a href="#compare">Compare</a>
  <details><summary class="nv">Calculators</summary><div class="drop">${L('tool-area', 'Area converter', 'Bigha, katha, dismil, sq ft')}${L('tool-stamp', 'Stamp duty and registration')}${L('tool-emi', 'Home / plot loan EMI')}</div></details>
  <details><summary class="nv">Join the network</summary><div class="drop">${L('join-dealer', 'Become a Main Dealer', 'For property listers and builders')}${L('join-broker', 'Become a Sub-Broker', 'Commission field agent')}${L('plans', 'Membership plans')}</div></details>
  ${S.role ? `<a class="btn pri mini" href="#${S.role}">${role}</a>` : `<a class="btn pri mini" href="#login">Login</a>`}</nav></div>`;
  $('#foot').innerHTML = `<div class="wrap"><div class="cols"><div><h3>Vastuvika Realty</h3><p class="small">A unit of Bunch Vision Services.</p><p class="small">A property portal for Bihar. This is a demo website: listings, names, numbers and prices are samples.</p></div>
  <div><h3>Company</h3>${L('about', 'About us')}${L('brand', 'Our sign and design')}${L('plans', 'Membership plans')}${L('news', 'News and circle rate guide')}${L('contact', 'Contact and grievance officer')}</div>
  <div><h3>Policies</h3>${L('terms', 'Terms and conditions')}${L('privacy', 'Privacy policy')}${L('refund', 'Refunds and cancellation')}${L('conduct', 'Partner code of conduct')}</div>
  <div><h3>Panels</h3>${L('login', 'Login')}${L('dealer', 'Main dealer')}${L('broker', 'Sub-broker')}${L('admin', 'Super admin')}</div></div>
  <p class="small" style="margin:28px 0 0;max-width:none">© 2026 Bunch Vision Services. The CIN and Bihar RERA number will appear here before launch. <button class="ghost small" data-act="reset" style="text-decoration:underline">Reset demo data</button></p></div>`;
}

// ---------- public pages ----------
const tick = `<span class="tick">Sample</span>`;
const card = p => `<article class="prop"><div class="pic">${art(p)}${tick}</div><button class="save" data-act="save" data-v="${p.id}" aria-pressed="${S.saved.includes(p.id)}" aria-label="Save ${esc(p.title)}">${S.saved.includes(p.id) ? 'Saved' : 'Save'}</button>
<div class="b"><div class="price num">${big(p.price)}${p.colony ? ' <span class="small soft">onwards</span>' : ''}</div><h3><a href="#p-${p.id}">${esc(p.title)}</a></h3><div class="soft">${esc(p.loc)}, ${esc(p.district)}</div><div class="num">${sizeText(p)}, ${p.road} ft road, ${esc(p.facing)} facing</div><button class="mini cmpb" data-act="cmp" data-v="${p.id}" aria-pressed="${inCmp(p.id)}">${inCmp(p.id) ? 'Added to compare' : 'Compare'}</button></div></article>`;
const cards = l => `<div class="grid">${l.map(card).join('')}</div>`;
const BUD = [['', 'Any'], ['0-2500000', 'Up to ₹25 lakh'], ['2500000-5000000', '₹25 to 50 lakh'], ['5000000-10000000', '₹50 lakh to 1 crore'], ['10000000-1e12', 'Above ₹1 crore']];
const SIZ = [['', 'Any'], ['0-1361.25', 'Up to 1 katha'], ['1361.25-2722.5', '1 to 2 katha'], ['2722.5-10890', '2 to 8 katha'], ['10890-1e12', 'Above 8 katha']];
const typeOpts = [['', 'All types'], ...Object.entries(TYPES).map(([k, v]) => [k, v[0]])];

const R = {};
const PAPERS = [['Khatiyan', 'The old land record, with khata and khesra numbers'], ['Mutation', 'Whose name the government record shows today'], ['LPC', 'Who actually has possession of the land'], ['Lagan rasid', 'Whether the land tax is paid up to date'], ['Authorization', 'The owner has given the dealer written rights to sell'], ['RERA', 'Registration for new projects and colonies, where it applies']];
const heroCard = () => { const p = getP(103), q = plotsOf(p)[M.no - 1]; return `<div class="row between"><b style="font-size:20px">Plot ${q.no}</b><span class="st ${q.st === 'free' ? 'ok' : q.st === 'sold' ? 'bad' : 'wait'}">${PST[q.st][0]}</span></div><div class="price num">${big(q.price)}</div><p class="num">${q.w} × ${q.d} ft, ${n2(q.w * q.d / 1361.25)} katha<br>${q.face} facing${q.corner ? ', corner' : ''}, ${p.road} ft road</p><a class="btn pri" href="#map-103">${q.st === 'free' ? 'Book a visit to this plot' : 'Open the full plot map'}</a>`; };
R.home = () => {
  if (M.id !== 103) Object.assign(M, { id: 103, no: 73, zoom: 1, face: '', only: false });
  const l = live(), n = d => l.filter(p => p.district === d).length;
  return `<section class="hero"><div class="stage"><div class="view3" data-colony="103" data-hero><img src="img/hero.jpg" alt="3D model of a sample colony near Naubatpur, with numbered plots, houses, a park and a gate"></div><div class="hcopy"><div class="wrap"><h1>Buy land in Bihar, down to the plot number</h1><p>Papers checked by our admin. See which plots are still open, right here.</p></div></div><div class="pcard" id="pcard" aria-live="polite">${heroCard()}</div><p class="hint3">Drag to turn, press a plot to see its price. Sample colony.</p></div></section>
<div class="wrap"><form class="search" data-form="find">${sel('h-district', 'District', [['', 'All of Bihar'], ...DISTRICTS], F.district)}${inp('h-q', 'Locality', 'placeholder="e.g. Bihta" autocomplete="off"')}${sel('h-type', 'Property type', typeOpts, F.type)}${sel('h-budget', 'Budget', BUD, F.budget)}${sel('h-size', 'Area', SIZ, F.size)}<button class="pri">Search properties</button></form>
${S.banner ? `<p style="margin:20px 0 0">${esc(S.banner)}</p>` : ''}</div>
<section class="band"><div class="wrap"><div class="row between"><h2>For sale now</h2><a class="btn" href="#search">See all ${l.length}</a></div><p class="soft">Demo listings. Pictures are 3D models, not real photos.</p><div class="grid lead">${[104, 101, 105, 107, 111].map(getP).filter(p => l.includes(p)).map(card).join('')}</div></div></section>
${filmHtml()}
<section class="band neel"><div class="wrap papers"><div><h2>We read the papers before giving a green tick</h2><p class="soft">Only our admin can give the tick, never the dealer. Every property shows which paper was checked and when.</p><p class="soft">This is not a guarantee of title. Have your own advocate check before you buy.</p>${paperHtml()}</div><ul>${PAPERS.map(([a, b]) => `<li><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="13" fill="#ffb21a"/><path d="M7 13l4.5 4.5L19.5 9" fill="none" stroke="#12173a" stroke-width="3"/></svg><b>${a}</b><span>${b}</span></li>`).join('')}</ul></div></section>
<section class="band"><div class="wrap"><h2>Choose from 38 districts</h2><div class="zile">${DISTRICTS.map(d => `<a href="#search" data-act="zila" data-v="${d}"${n(d) ? '' : ' class="no"'}>${d}${n(d) ? `<sup class="num">${n(d)}</sup>` : ''}</a>`).join('')}</div></div></section>
${brandHtml()}
<section class="band tint"><div class="wrap"><h2>Every plot in the colony, on one map</h2><div class="colonies">${colonies().filter(p => p.id !== 103).map(colonyCard).join('')}</div></div></section>
${areas()}
<section class="band net"><div class="wrap"><h2>Dealer and sub-broker shares are fixed upfront</h2><p>How the total brokerage is split, before TDS. It is calculated automatically at registry.</p>${splitBar()}<div class="two"><div><h3>Have property? Become a Main Dealer</h3><ol class="steps"><li><div><b>KYC and membership</b>PAN, Aadhaar and a signed stamp paper.</div></li><li><div><b>Add your property</b>Our admin checks the papers, then it goes live.</div></li><li><div><b>Get paid at registry</b>Shown in your ledger, with TDS.</div></li></ol><a class="btn pri" href="#join-dealer">Become a Main Dealer</a></div><div><h3>Bring buyers? Become a Sub-Broker</h3><ol class="steps"><li><div><b>Share a property</b>On WhatsApp, without the seller’s number.</div></li><li><div><b>Lock your buyer with an OTP</b>The lead stays yours for 90 days.</div></li><li><div><b>Close the deal</b>Commission goes straight to your wallet.</div></li></ol><a class="btn pri" href="#join-broker">Become a Sub-Broker</a></div></div></div></section>
${faq()}${nameHtml()}`; };

function results() {
  const [b0, b1] = (F.budget || '0-1e15').split('-').map(Number), [s0, s1] = (F.size || '0-1e15').split('-').map(Number), q = F.q.trim().toLowerCase();
  return live().filter(p => (!F.district || p.district === F.district) && (!F.city || p.city === F.city) && (!F.type || p.type === F.type) && (!F.colony || p.colony) && p.price >= b0 && p.price <= b1 && p.sqft >= s0 && p.sqft <= s1 && (!q || [p.title, p.loc, p.city, p.district].join(' ').toLowerCase().includes(q)))
    .sort({ new: (a, b) => b.id - a.id, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, size: (a, b) => b.sqft - a.sqft }[F.sort]);
}
const resHtml = () => { const l = results(); return `<p class="num"><b>${l.length} sample ${l.length === 1 ? 'property' : 'properties'}</b> <span class="soft">${esc([F.city, F.district].filter(Boolean).join(', ') || 'across Bihar')}</span></p>${l.length ? cards(l) : `<div class="box"><h3>No properties match these filters</h3><p>Try a higher budget or a different size, or clear the filters.</p><button data-act="clear">Clear filters</button></div>`}`; };
R.search = () => `<div class="wrap band"><h1>Search properties</h1><div class="split"><form class="filters" data-form="none">
${sel('f-district', 'District', [['', 'All 38 districts'], ...DISTRICTS], F.district)}${inp('f-q', 'Area or landmark', `value="${esc(F.q)}" placeholder="e.g. Sabour"`)}${sel('f-type', 'Property type', typeOpts, F.type)}${sel('f-budget', 'Budget', BUD, F.budget)}${sel('f-size', 'Size', SIZ, F.size)}${sel('f-sort', 'Sort by', [['new', 'Newest first'], ['low', 'Lowest price first'], ['high', 'Highest price first'], ['size', 'Largest first']], F.sort)}
<button type="button" data-act="clear" class="full">Clear filters</button></form><div id="results" aria-live="polite">${resHtml()}</div></div></div>`;
R.projects = () => `<div class="wrap band"><h1>New projects and colonies</h1><p>Plotted colonies and townships. A project goes live only after we check its Bihar RERA number and approval copy.</p><div class="colonies">${colonies().map(colonyCard).join('')}</div><p class="soft small" style="margin-top:20px">Both projects are samples and have no real RERA registration.</p></div>`;

R.detail = id => {
  const p = getP(id);
  if (!p || p.status !== 'live') return `<div class="wrap band"><h1>This property is no longer live</h1><a class="btn" href="#search">See other properties</a></div>`;
  const map = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.loc + ', ' + p.district + ', Bihar');
  const spec = [['Size', sizeText(p)], ['Sq ft', n0(p.sqft)], ...(p.d ? [['Dismil', n2(p.sqft / DISMIL)], ['Dimensions', p.w + ' × ' + p.d + ' ft']] : []), ...(p.bhk ? [['Rooms', p.bhk + ' BHK']] : []), ['Road', p.road + ' ft'], ['Facing', p.facing], ['Rate', rs(p.price / p.sqft) + ' / sq ft'], ['Status', p.stage]];
  return `<div class="wrap band"><p class="small"><a href="#search">All properties</a></p><div class="det"><div>
<div class="gal" tabindex="0" role="group" aria-label="Photo gallery">${['Front view', 'Surroundings', 'Layout plan'].map((c, i) => `<figure>${art(p, i)}<figcaption>${c}</figcaption></figure>`).join('')}</div>
<div class="row between" style="margin:12px 0 26px"><span class="small soft">Sample pictures. The dealer’s photos and videos will go here.</span><span class="row"><button class="mini" data-act="gal" data-v="-1">Previous</button><button class="mini" data-act="gal" data-v="1">Next</button></span></div>
<h1>${esc(p.title)}</h1><p class="soft">${esc(p.loc)}, ${esc(p.district)}, Bihar</p><p>${tick} Our admin checked the papers and approved this listing (demo).</p>
<dl class="spec num">${spec.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
<div class="row">${p.colony ? `<a class="btn pri" href="#map-${p.id}">Open the plot map</a>` : ''}<button data-act="cmp" data-v="${p.id}" aria-pressed="${inCmp(p.id)}">${inCmp(p.id) ? 'Added to compare' : 'Compare'}</button><a class="btn" href="${map}" target="_blank" rel="noopener">See the area on Google Maps</a><button data-act="brochure" data-v="${p.id}">Download brochure</button><button data-act="save" data-v="${p.id}" aria-pressed="${S.saved.includes(p.id)}">${S.saved.includes(p.id) ? 'Saved' : 'Save'}</button></div>
<p class="small soft" style="margin-top:14px">The map shows the area. You get the exact pin once the site visit is confirmed.</p>${docList(p)}</div>
<aside class="stick"><div class="box y"><div class="out num">${big(p.price)}</div><p class="soft">Stamp duty and registration are extra. <a href="#tool-stamp" data-act="stampfor" data-v="${p.price}">See the cost</a></p><h3>Book a free site visit</h3>
${visitForm(p)}<p class="small" style="margin:12px 0 0">The seller’s number is private. Your name, mobile number and visit date are sent to our team.</p></div></aside></div>
<h2 style="margin-top:56px">Similar properties</h2>${cards(live().filter(x => x.id !== p.id && (x.type === p.type || x.district === p.district)).slice(0, 4))}</div>`;
};

// ---------- calculators ----------
const toolNav = c => `<nav class="row" aria-label="Calculators" style="margin-bottom:28px">${[['tool-area', 'Area converter'], ['tool-stamp', 'Stamp duty'], ['tool-emi', 'EMI']].map(([h, t]) => `<a class="btn mini${h === c ? ' pri' : ''}" href="#${h}">${t}</a>`).join('')}</nav>`;
const tool = (id, title, intro, form, note) => `<div class="wrap band">${toolNav(id)}<div class="two"><div><h1>${title}</h1><p>${intro}</p><form class="form" data-form="none" data-calc="${id}">${form}</form></div><div class="box y" id="calc" aria-live="polite"></div></div><p class="small soft" style="margin-top:28px">${note}</p></div>`;
R['tool-area'] = () => tool('tool-area', 'Bihar area converter', 'The size of a katha changes from district to district. Choose yours first.',
  inp('a-val', 'Amount', 'type="number" min="0" step="any" value="5" inputmode="decimal"') + sel('a-unit', 'Unit', [['bigha', 'Bigha'], ['katha', 'Katha'], ['dhur', 'Dhur'], ['dismil', 'Dismil / decimal'], ['sqft', 'Sq ft'], ['acre', 'Acre']], 'katha') + sel('a-std', 'Size of 1 katha', [...Object.entries(KATHA).map(([k, v]) => [v, `${k}: ${n2(v)} sq ft`]), ['x', 'Enter my own size']], 1361.25) + inp('a-own', 'My katha (sq ft)', 'type="number" min="1" step="any" value="1500" inputmode="decimal"'),
  '20 dhur = 1 katha, 20 katha = 1 bigha, 1 dismil = 435.6 sq ft. The Muzaffarpur, Saran and West Champaran sizes come from web sources and can differ by village. Confirm with your Khatiyan or an Amin (land surveyor).');
R['tool-stamp'] = () => tool('tool-stamp', 'Stamp duty and registration', 'Duty is charged on the sale price or the government circle value (MVR), whichever is higher.',
  inp('s-price', 'Sale price (₹)', `type="number" min="0" value="${stampPrice}" inputmode="numeric"`) + inp('s-mvr', 'Circle value (₹)', 'type="number" min="0" value="0" inputmode="numeric"') + `<div class="full">${sel('s-case', 'Seller to buyer', Object.entries(STAMP).map(([k, v]) => [k, v[0]]), 'mf')}</div>`,
  'Rates are from published 2026-27 guides, which differ slightly from each other. Confirm with your registration office before registry.');
R['tool-emi'] = () => tool('tool-emi', 'Home and plot loan EMI', 'Change the loan amount, interest and years to see the monthly payment.',
  inp('e-amt', 'Loan amount (₹)', 'type="number" min="0" value="3000000" inputmode="numeric"') + inp('e-rate', 'Interest (% a year)', 'type="number" min="0" max="40" step="0.05" value="8.5" inputmode="decimal"') + inp('e-yr', 'Years', 'type="number" min="1" max="30" value="20" inputmode="numeric"'),
  '8.5% is only an example. Plot loans can have a different rate and term from home loans, so ask your bank.');
let stampPrice = 3800000;
const lines = l => `<dl class="lines num">${l.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
function calc() {
  const f = $('[data-calc]'); if (!f) return;
  const v = i => Math.max(0, +$('#' + i).value || 0); let h;
  if (f.dataset.calc === 'tool-area') {
    const std = $('#a-std').value, k = std === 'x' ? v('a-own') || 1 : +std, U = { bigha: k * 20, katha: k, dhur: k / 20, dismil: DISMIL, sqft: 1, acre: 43560 };
    $('#a-own').parentElement.hidden = std !== 'x';
    const sq = v('a-val') * U[$('#a-unit').value], x = d => (+d).toLocaleString('en-IN', { maximumFractionDigits: 3 });
    h = `<div class="out num">${n2(sq)} sq ft</div>` + lines([['Bigha', x(sq / U.bigha)], ['Katha', x(sq / k)], ['Dhur', x(sq / U.dhur)], ['Dismil', x(sq / DISMIL)], ['Acre', x(sq / 43560)], ['Sq metre', n2(sq * .09290304)]]);
  } else if (f.dataset.calc === 'tool-stamp') {
    const base = Math.max(v('s-price'), v('s-mvr')), [, a, b] = STAMP[$('#s-case').value], other = base * 8 / 100;
    h = `<div class="out num">${rs(base * (a + b) / 100)}</div><p>Total government charges</p>` + lines([['Value used', rs(base)], [`Stamp duty ${a}%`, rs(base * a / 100)], [`Registration ${b}%`, rs(base * b / 100)], ['Total including property', rs(v('s-price') + base * (a + b) / 100)]]) + ($('#s-case').value === 'mf' ? `<p style="margin:12px 0 0">A woman buyer saves ${rs(other - base * (a + b) / 100)} here.</p>` : '');
  } else {
    const P0 = v('e-amt'), r = v('e-rate') / 1200, n = Math.max(1, v('e-yr')) * 12, e = r ? P0 * r * (1 + r) ** n / ((1 + r) ** n - 1) : P0 / n;
    h = `<div class="out num">${rs(e)}</div><p>Every month</p>` + lines([['Loan', rs(P0)], ['Total interest', rs(e * n - P0)], ['Total repayment', rs(e * n)]]);
  }
  $('#calc').innerHTML = h;
}

// ---------- join, plans, login ----------
const joinPage = d => `<div class="wrap band"><div class="two"><div><h1>${d ? 'Become a Main Dealer' : 'Become a Sub-Broker'}</h1><p>${d ? 'List properties, show genuine papers and complete the registry.' : 'Take buyers on site visits, lock leads with an OTP and close deals.'}</p>
<form class="form" data-form="join" data-role="${d ? 'Main Dealer' : 'Sub-Broker'}">${inp('j-name', d ? 'Name or firm' : 'Full name', 'required maxlength="80"')}${inp('j-mobile', 'Mobile number', 'required inputmode="numeric" pattern="[6-9][0-9]{9}" title="10-digit mobile number" maxlength="10"')}${sel('j-district', 'District', DISTRICTS, 'Patna')}${sel('j-pan', 'Do you have a PAN card?', [['1', 'Yes'], ['0', 'No (20% TDS applies)']], '1')}
<label class="check full"><input type="checkbox" id="j-ok" required><span>I have read and agree to the <a href="#conduct">Partner code of conduct</a>.</span></label><button class="pri full">Send application</button></form></div>
<div><h2>Your share</h2><div class="out num">${d ? S.split.d : S.split.b}%</div><p>Of the total brokerage on every deal, before TDS.</p>${splitBar()}<h3 style="margin-top:28px">What you will need</h3><ul><li>PAN and Aadhaar</li>${d ? '<li>RERA number, where it applies</li>' : ''}<li>Signed agreement on ₹500 stamp paper</li><li>Membership fee</li></ul><a href="#plans">See membership plans</a></div></div></div>`;
const splitBar = (s = S.split) => `<div class="sbar num" role="img" aria-label="Company ${s.c}%, dealer ${s.d}%, sub-broker ${s.b}%"><i class="c" style="width:${s.c}%">${s.c}%</i><i class="d" style="width:${s.d}%">${s.d}%</i><i class="k" style="width:${s.b}%">${s.b}%</i></div><div style="display:flex" class="small"><span style="width:${s.c}%">Company</span><span style="width:${s.d}%">Main dealer</span><span style="width:${s.b}%">Sub-broker</span></div>`;
R['join-dealer'] = () => joinPage(true); R['join-broker'] = () => joinPage(false);
R.plans = () => `<div class="wrap band"><h1>Membership plans</h1><p>Sample prices. They can be changed in the admin panel.</p><div class="grid">${S.plans.map(p => `<div class="box"><h3>${esc(p.name)}</h3><div class="out num">${rs(p.price)}</div><p class="soft">+ 18% GST, so ${rs(p.price * 1.18)}</p><ul>${p.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul><a class="btn pri" href="#${p.for === 'Main Dealer' ? 'join-dealer' : 'join-broker'}">Join</a></div>`).join('')}</div><p style="margin-top:24px">Fees are non-refundable. <a href="#refund">Read the refund policy</a></p></div>`;
R.login = () => `<div class="wrap band"><h1>Login</h1><p>No password needed in the demo. Pick a role to open its panel.</p><div class="grid">${[['buyer', 'Buyer', 'Saved properties and site visits'], ['dealer', 'Main Dealer', 'Listings, KYC, visits and payouts'], ['broker', 'Sub-Broker', 'Inventory, OTP lead lock and wallet'], ['admin', 'Super Admin', 'Approvals, leads, commission and CMS']].map(([k, a, b]) => `<div class="box"><h3>${a}</h3><p>${b}</p><button class="pri" data-act="login" data-v="${k}">Open as ${a}</button></div>`).join('')}</div></div>`;
R.buyer = () => `<div class="wrap band"><div class="row between"><h1>My account</h1><button class="mini" data-act="logout">Logout</button></div><h2>Site visits</h2>${table(['Visit', 'Property', 'When', 'Status'], S.visits.filter(v => v.mine).map(v => [v.id, esc(getP(v.prop)?.title), v.date ? dt(v.date + 'T00:00') : '', stat(v.status)]), 'No visits booked yet. Open any property and book a free site visit.')}<h2 style="margin-top:40px">Saved properties</h2>${S.saved.length ? cards(live().filter(p => S.saved.includes(p.id))) : '<p class="soft">Press Save on a property card and it will appear here.</p>'}</div>`;
const stat = s => `<span class="st ${({ approved: 'ok', live: 'ok', Paid: 'ok', new: 'wait', pending: 'wait', Pending: 'wait', 'Registry done': 'wait' })[s] || 'bad'}">${({ approved: 'Confirmed', live: 'Live', new: 'New', pending: 'Awaiting approval', rejected: 'Reject' })[s] || esc(s)}</span>`;

// ---------- text pages ----------
const DRAFT = '<p class="draft">Draft. Have your advocate review this before launch.</p>';
const text = (t, b, draft) => () => `<div class="wrap band prose"><h1>${t}</h1>${draft ? DRAFT : ''}${b}</div>`;
R.about = text('About us', `<p>Vastuvika Realty is a unit of Bunch Vision Services. It is a state-level property portal for Bihar. We bring buyers, main dealers and sub-brokers together, and show a listing only after its documents are checked.</p><h2>Company details</h2><dl class="lines" style="max-width:640px"><div><dt>Company</dt><dd>Bunch Vision Services</dd></div>${['CIN', 'Registered office, Patna', 'Bihar RERA registration number', 'GSTIN'].map(x => `<div><dt>${x}</dt><dd>To be added by the company</dd></div>`).join('')}</dl><h2>What we do not do</h2><p>We do not own the properties. We are an online marketplace, and the dealer or seller who lists a property is responsible for its papers.</p>`);
R.terms = text('Terms and conditions', `<h2>Our role</h2><p>Vastuvika Realty, a unit of Bunch Vision Services, is an online intermediary (IT Act, Section 79). Listing information is provided by the dealer or seller.</p><h2>What verified means</h2><p>A green tick means our admin has seen the papers provided. It is not a guarantee of title. Have your own advocate check before you buy.</p><h2>Money</h2><p>Never pay token money or property money to an agent in cash or into a personal account. Payments go only to the company’s or the land owner’s account.</p><h2>No side deals</h2><p>For 6 months, a partner may not deal directly with a buyer or seller met through the portal without telling the company.</p><h2>Disputes</h2><p>Any dispute will be settled in the courts of Patna, Bihar.</p>`, 1);
R.privacy = text('Privacy policy', `<h2>What we collect</h2><ul><li>Buyers: name, mobile number and site visit details.</li><li>Partners: PAN, Aadhaar, RERA and bank details, used only for KYC and payouts.</li></ul><h2>Who can see it</h2><p>Dealers see a masked buyer number, and buyers do not see the seller’s number. Only our admin sees confidential property papers.</p><h2>Your rights</h2><p>You can ask the grievance officer to show, correct or delete your information.</p><h2>Site visit requests</h2><p>When you ask for a site visit, your name, mobile number, chosen property and date are saved in our customer system (Zoho CRM) so our team can contact you.</p><h2>Demo panels</h2><p>Anything else you enter on this demo website stays in your browser and is not sent anywhere.</p>`, 1);
R.refund = text('Refunds and cancellation', `<h2>Membership fee</h2><p>The membership fee is non-refundable and stays valid for the length of the chosen plan.</p><h2>Cancelling a membership</h2><p>Forged papers, side deals or taking cash will end the membership at once, with no refund.</p><h2>Site visit</h2><p>Site visits are free for buyers and can be cancelled at any time.</p><p>The company still has to decide what happens if an application is rejected or a payment is made twice.</p>`, 1);
R.conduct = text('Partner code of conduct', `<ul><li>List only properties whose owner has given you written authorization.</li><li>Mutation, Khatiyan, LPC and RERA papers must be genuine and free of disputes.</li><li>Lock the buyer’s number with an OTP before every site visit. The lock lasts 90 days.</li><li>For 6 months, do not deal directly with a buyer or seller from the portal without the company.</li><li>Do not take token money or property money in cash or into your own account.</li><li>You are an independent partner, not an employee of the company. PF, ESI and salary do not apply.</li><li>Whoever lists a property bears full legal and financial responsibility for forged papers.</li></ul>`, 1);
R.contact = text('Contact and grievance officer', `<dl class="lines" style="max-width:640px">${['Office address, Patna', 'Customer care number', 'Email', 'Grievance officer’s name', 'Grievance email'].map(x => `<div><dt>${x}</dt><dd>To be added by the company</dd></div>`).join('')}</dl><p style="margin-top:20px">Have a question about a property? <a href="#search">Open the property</a> and book a free site visit.</p>`);
R.news = text('News and circle rate guide', `<h2>What is the circle rate (MVR)?</h2><p>MVR is the minimum value rate set by the government. It changes with the area, the road and the type of land. If the sale price is lower than this, stamp duty is still charged on the MVR. Get the rate for your area from the Bihar registration department portal or the registry office, then <a href="#tool-stamp">work out your cost</a>.</p><h2>A katha is not the same everywhere</h2><p>In Patna, 1 katha is usually 1,361.25 sq ft, but it can be larger in Muzaffarpur and Champaran. Always compare rates in sq ft or dismil. <a href="#tool-area">Open the area converter</a>.</p><h2>Which papers to check</h2><ul><li><b>Khatiyan:</b> the old land record, with khata and khesra numbers.</li><li><b>Mutation (dakhil-kharij):</b> changing the owner’s name in the record.</li><li><b>LPC:</b> Land Possession Certificate, proof of possession of the land.</li><li><b>Lagan rasid:</b> the latest land tax receipt.</li><li><b>RERA number:</b> for new projects and plotted colonies.</li></ul>`);

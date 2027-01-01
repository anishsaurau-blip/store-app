// ---------- role panels ----------
const ME = { dealer: 'D-014', broker: 'SB-027' };
const TABS = {
  dealer: [['', 'Home'], ['kyc', 'KYC and legal'], ['plan', 'Membership'], ['add', 'Add property'], ['list', 'My properties'], ['visits', 'Site visits'], ['ledger', 'Commission ledger']],
  broker: [['', 'Home'], ['stock', 'Inventory'], ['lock', 'Lock a lead'], ['leads', 'My leads'], ['wallet', 'Commission wallet'], ['id', 'ID card']],
  admin: [['', 'Analytics'], ['queue', 'Approval queue'], ['leads', 'Lead monitor'], ['payout', 'Commission'], ['cms', 'CMS'], ['alerts', 'WhatsApp alerts']]
};
const NAMES = { dealer: 'Main dealer', broker: 'Sub-broker', admin: 'Super admin' };
const shell = (role, tab, body) => `<div class="wrap band" style="padding-top:28px"><div class="row between" style="margin-bottom:20px"><h1 style="margin:0">${NAMES[role]} panel</h1><button class="mini" data-act="logout">Logout</button></div><div class="panel"><nav class="tabs" aria-label="${NAMES[role]}">${TABS[role].map(([k, t]) => `<a href="#${role}${k && '-' + k}"${k === tab ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav><section>${body}</section></div></div>`;
const kpis = l => `<div class="kpis num">${l.map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join('')}</div>`;
const who = id => S.partners.find(p => p.id === id);
const pay = d => {                                    // one deal's money
  const tot = d.sale * d.rate / 100, part = (pc, id) => { const g = tot * pc / 100, r = who(id)?.pan === false ? TDS.nopan : TDS.pan, t = g * r / 100; return { g, r, t, net: g - t }; };
  return { tot, c: tot * d.split.c / 100 + (d.broker ? 0 : tot * d.split.b / 100), d: part(d.split.d, d.dealer), b: d.broker ? part(d.split.b, d.broker) : { g: 0, r: 0, t: 0, net: 0 } };
};
const ledger = (side, id) => table(['Deal', 'Property', 'Share', 'TDS', 'You get', 'Status'], S.deals.filter(d => d[side === 'd' ? 'dealer' : 'broker'] === id).map(d => { const m = pay(d)[side]; return [d.id, esc(getP(d.prop)?.title), rs(m.g), `${rs(m.t)} (${m.r}%)`, `<b>${rs(m.net)}</b>`, stat(d.status)]; }), 'No deals yet.');
const earn = (side, id, st) => S.deals.filter(d => d[side === 'd' ? 'dealer' : 'broker'] === id && (!st || st === d.status)).reduce((a, d) => a + pay(d)[side].net, 0);
const kyc = (id, items) => `<p>This is a demo, so please do not attach real documents. The button only adds a sample file.</p>${items.map(([k, t, s]) => `<div class="item row between"><div><h3>${t}</h3><span class="soft">${s}</span></div>${S.kyc[id][k] ? '<span class="st ok">Received</span>' : `<button class="mini" data-act="kyc" data-v="${id}|${k}">Attach sample file</button>`}</div>`).join('')}`;

const PANEL = {
  dealer: {
    '': () => { const m = S.props.filter(p => p.dealer === ME.dealer), v = S.visits.filter(x => m.some(p => p.id === x.prop)); return kpis([['Listings', m.length], ['Views', n0(m.reduce((a, p) => a + p.views, 0))], ['Site visits', v.length], ['Received so far', big(earn('d', ME.dealer, 'Paid'))]]) + `<h2>To do today</h2>${v.filter(x => x.status === 'new').length ? `<div class="item row between"><div><h3>${v.filter(x => x.status === 'new').length} site visits to confirm</h3></div><a class="btn mini" href="#dealer-visits">View</a></div>` : ''}${Object.values(S.kyc[ME.dealer]).includes(0) ? `<div class="item row between"><div><h3>KYC is incomplete</h3><span class="soft">Attach the remaining documents</span></div><a class="btn mini" href="#dealer-kyc">Complete it</a></div>` : ''}<div class="item row between"><div><h3>${m.filter(p => p.status === 'pending').length} properties awaiting admin approval</h3></div><a class="btn mini" href="#dealer-list">View</a></div>`; },
    kyc: () => `<h2>KYC and legal verification</h2>` + kyc(ME.dealer, [['pan', 'PAN', 'Without PAN, 20% TDS is deducted'], ['aadhaar', 'Aadhaar', 'For identification'], ['rera', 'RERA number or certificate', 'Project and agent registration'], ['stamp', 'Signed ₹500 stamp paper', 'Channel partner agreement PDF']]),
    plan: () => `<h2>Membership and GST billing</h2><p>Your plan: <b>${esc(S.invoices.find(i => i.who === ME.dealer)?.plan)}</b></p>${table(['Invoice', 'Plan', 'Fee', 'GST 18%', 'Total', 'Date'], S.invoices.filter(i => i.who === ME.dealer).map(i => [i.id, esc(i.plan), rs(i.base), rs(i.base * .18), rs(i.base * 1.18), dt(i.at)]), '')}<h3 style="margin-top:28px">Renew</h3><div class="row">${S.plans.filter(p => p.for === 'Main Dealer').map(p => `<button data-act="renew" data-v="${p.id}">${esc(p.name)}, ${rs(p.price * 1.18)}</button>`).join('')}</div><p class="small soft" style="margin-top:12px">This is a demo payment and no money is taken. Razorpay or Cashfree will be connected here on the live site.</p>`,
    add: () => `<h2>Add a new property</h2><p>After you send it, our admin checks the papers and approves it. Until then it does not show on the public site.</p><form class="form" data-form="addprop"><div class="full">${inp('n-title', 'Title', 'required maxlength="60" placeholder="e.g. Corner plot, Bihta"')}</div>${sel('n-type', 'Type', Object.entries(TYPES).map(([k, v]) => [k, v[0]]), 'plot')}${sel('n-district', 'District', DISTRICTS, 'Patna')}${inp('n-loc', 'Locality', 'required maxlength="60"')}${inp('n-price', 'Price (₹)', 'type="number" min="10000" required inputmode="numeric"')}${inp('n-size', 'Size', 'type="number" min="0.1" step="any" required inputmode="decimal"')}${sel('n-unit', 'Size unit', [['1361.25', 'Katha (1,361.25 sq ft)'], ['435.6', 'Dismil'], ['1', 'Sq ft']], '1361.25')}${inp('n-road', 'Road (ft)', 'type="number" min="1" required inputmode="numeric"')}${sel('n-face', 'Facing', ['East', 'West', 'North', 'South'], 'East')}<label class="check full"><input type="checkbox" id="n-doc" required><span>I have the mutation, LPC and any required RERA copy. Only the admin will see these papers.</span></label><label class="check full"><input type="checkbox" id="n-auth" required><span>I have the owner’s written authorization.</span></label><button class="pri full">Send for approval</button></form><p class="small soft" style="margin-top:12px">Uploads for photos, video, map pin and documents will be added on the live site.</p>`,
    list: () => `<div class="row between"><h2>My properties</h2><a class="btn pri mini" href="#dealer-add">Add new</a></div>` + table(['Property', 'Price', 'Views', 'Status', ''], S.props.filter(p => p.dealer === ME.dealer).map(p => [p.status === 'live' ? `<a href="#p-${p.id}">${esc(p.title)}</a>${p.colony ? `<br><a class="small" href="#map-${p.id}">Change plot status</a>` : ''}` : esc(p.title), big(p.price), n0(p.views), stat(p.status), `<button class="mini" data-act="delprop" data-v="${p.id}">Remove</button>`]), 'No properties yet.'),
    visits: () => `<h2>Site visit approvals</h2><p>Only the admin and the assigned partner can see the buyer’s full number.</p>` + table(['Visit', 'Buyer', 'Property', 'When', 'Status', ''], S.visits.filter(v => getP(v.prop)?.dealer === ME.dealer).map(v => [v.id, `${esc(v.name)}<br><span class="soft num">${mask(v.mobile)}</span>`, esc(getP(v.prop).title) + (v.plot ? ', plot ' + v.plot : ''), v.date ? dt(v.date + 'T00:00') : dt(v.at), stat(v.status), v.status === 'new' ? `<button class="mini" data-act="okvisit" data-v="${v.id}">Confirm</button>` : '']), 'No visit requests yet.'),
    ledger: () => `<h2>Commission and TDS ledger</h2>` + kpis([['Pending', big(earn('d', ME.dealer, 'Pending'))], ['Registry done', big(earn('d', ME.dealer, 'Registry done'))], ['Paid', big(earn('d', ME.dealer, 'Paid'))]]) + ledger('d', ME.dealer)
  },
  broker: {
    '': () => { const l = S.leads.filter(x => x.broker === ME.broker && left(x) > 0); return kpis([['Properties in Patna', live().filter(p => p.district === 'Patna').length], ['Locked leads', l.length], ['Pending in wallet', big(earn('b', ME.broker, 'Pending') + earn('b', ME.broker, 'Registry done'))], ['Received so far', big(earn('b', ME.broker, 'Paid'))]]) + `<h2>Locks ending soon</h2>${l.sort((a, b) => left(a) - left(b)).map(lead).join('')}<a class="btn pri" href="#broker-lock">Lock a new lead</a>`; },
    stock: () => `<h2>Property inventory</h2><p>The seller’s or dealer’s number is never shared, only your partner ID.</p>${live().map(p => `<div class="item row between"><div style="flex:1 1 260px"><h3><a href="#p-${p.id}">${esc(p.title)}</a></h3><span class="num">${big(p.price)}, ${sizeText(p)}</span><br><span class="soft">${esc(p.loc)}, ${esc(p.district)}</span></div><div class="row"><a class="btn mini" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(shareText(p))}">Send on WhatsApp</a><button class="mini" data-act="copy" data-v="${p.id}">Copy text</button></div></div>`).join('')}`,
    lock: () => `<h2>Lead lock and site visit</h2><p>The buyer gets an OTP. Once it is verified, the lead is locked to you for 90 days.</p>${otp ? `<div class="box y"><h3>Enter the OTP for ${esc(otp.name)}</h3><p>Demo OTP: <b class="num">${otp.code}</b>. On the live site this goes to the buyer’s phone.</p><form class="row" data-form="otp"><div style="flex:1 1 160px">${inp('o-otp', '4-digit OTP', 'required inputmode="numeric" maxlength="4" autocomplete="off"')}</div><button class="pri" style="align-self:end">Verify and lock</button><button type="button" data-act="otpcancel" style="align-self:end">Cancel</button></form></div>` : `<form class="form" data-form="lock">${inp('l-name', 'Buyer’s name', 'required maxlength="60"')}${inp('l-mobile', 'Buyer’s mobile', 'required inputmode="numeric" pattern="[6-9][0-9]{9}" title="10-digit mobile number" maxlength="10"')}<div class="full">${sel('l-prop', 'Property', live().map(p => [p.id, `${p.title}, ${p.district}`]))}</div><label class="check full"><input type="checkbox" id="l-ok" required><span>The buyer has agreed to share their number on the portal.</span></label><button class="pri full">Send OTP</button></form>`}${slip ? slipHtml(S.leads.find(l => l.id === slip)) : ''}`,
    leads: () => `<h2>My locked leads</h2>${S.leads.filter(x => x.broker === ME.broker).map(lead).join('')}`,
    wallet: () => `<h2>Commission wallet</h2>` + kpis([['Pending', big(earn('b', ME.broker, 'Pending'))], ['Registry done', big(earn('b', ME.broker, 'Registry done'))], ['Paid', big(earn('b', ME.broker, 'Paid'))]]) + ledger('b', ME.broker),
    id: () => { const p = who(ME.broker); return `<h2>Digital Associate ID card</h2><div class="idc"><header>Vastuvika Realty<small class="unit">A unit of Bunch Vision Services</small></header><div><svg viewBox="0 0 96 112" aria-hidden="true"><path d="M0 0h96v112H0z" fill="#fff"/><circle cx="48" cy="42" r="21" fill="#23308f"/><path d="M10 112q4-42 38-42t38 42z" fill="#12173a"/></svg><div><h3>${esc(p.name)}</h3><div>Independent associate</div><div class="out num" style="font-size:30px;margin:8px 0">${p.id}</div><div>${esc(p.district)}, Bihar</div></div></div></div><h3 style="margin-top:28px">Authorization letter</h3><p>${esc(p.name)} (${p.id}) is an independent sub-broker of Vastuvika Realty. They may arrange site visits to properties listed on the portal. They are not authorized to accept token money or property money.</p><p class="small soft">Sample letter. Valid only with the company’s name, signature and stamp.</p>`; }
  },
  admin: {
    '': () => { const mem = S.invoices.reduce((a, i) => a + i.base, 0), com = S.deals.reduce((a, d) => a + pay(d).c, 0), max = Math.max(mem, com, 1); return kpis([['Live properties', live().length], ['Awaiting approval', S.props.filter(p => p.status === 'pending').length + S.partners.filter(p => p.status === 'pending').length], ['Active locks', S.leads.filter(l => left(l) > 0).length], ['Deals', S.deals.length]]) + `<h2>Company earnings</h2>${[['Deal commission', com], ['Membership fees, before GST', mem]].map(([t, v]) => `<div style="margin-bottom:18px"><div class="row between"><span>${t}</span><b class="num">${rs(v)}</b></div><div class="meter"><i style="width:${v / max * 100}%"></i></div></div>`).join('')}<p class="small soft">Includes pending deals. All of this is sample data.</p><h2>Live listings by district</h2>${table(['District', 'Listings', 'Views'], [...new Set(live().map(p => p.district))].map(d => { const l = live().filter(p => p.district === d); return [d, l.length, n0(l.reduce((a, p) => a + p.views, 0))]; }).sort((a, b) => b[1] - a[1]), '')}`; },
    queue: () => { const ps = S.props.filter(p => p.status === 'pending'), pa = S.partners.filter(p => p.status === 'pending'); const btn = (k, id) => `<div class="row"><button class="mini pri" data-act="approve" data-v="${k}|${id}">Approve</button><button class="mini" data-act="reject" data-v="${k}|${id}">Reject</button></div>`; return `<h2>Properties</h2>${ps.map(p => `<div class="item row between"><div><h3>${esc(p.title)}</h3>${big(p.price)}, ${sizeText(p)}, ${esc(p.district)}<br><span class="soft">${esc(p.dealer)}. Check each paper and tick it before you approve.</span><div class="row">${DOCS(p).map(([k, t]) => `<label class="check"><input type="checkbox" data-doc="${p.id}"><span>${t}</span></label>`).join('')}</div></div>${btn('p', p.id)}</div>`).join('') || '<p class="soft">No properties waiting.</p>'}<h2 style="margin-top:32px">Partners</h2>${pa.map(p => `<div class="item row between"><div><h3>${esc(p.name)}</h3>${esc(p.role)}, ${esc(p.district)}<br><span class="soft">${p.pan ? 'Has PAN' : 'No PAN, 20% TDS'}. Check the stamp paper.</span></div>${btn('u', p.id)}</div>`).join('') || '<p class="soft">No partners waiting.</p>'}`; },
    leads: () => { const risk = S.visits.filter(v => !v.broker && lockOf(v.mobile) && v.at > lockOf(v.mobile).at); return `<h2>Anti-bypass lead monitor</h2>${risk.map(v => { const l = lockOf(v.mobile); return `<div class="box" style="margin-bottom:16px"><h3>${esc(v.name)} came through two routes</h3><p style="margin:0">${l.broker} locked this number on ${dt(l.at)}. On ${dt(v.at)} the same number booked a direct site visit, ${v.id}. The commission belongs to ${l.broker} while the lock is active.</p></div>`; }).join('') || '<p>No suspicious leads right now.</p>'}<h2 style="margin-top:28px">All OTP locks</h2>${table(['Lead', 'Buyer', 'Property', 'Sub-broker', 'Days left'], S.leads.map(l => [l.id, `${esc(l.name)}<br><span class="num soft">${l.mobile}</span>`, esc(getP(l.prop)?.title), l.broker, left(l) > 0 ? left(l) : 'Ended']), '')}`; },
    payout: () => `<h2>Commission split</h2>${splitBar()}<form class="form" data-form="split" style="margin:20px 0 40px">${inp('x-c', 'Company %', `type="number" min="25" max="30" value="${S.split.c}"`)}${inp('x-d', 'Main dealer %', `type="number" min="35" max="40" value="${S.split.d}"`)}${inp('x-b', 'Sub-broker %', `type="number" min="30" max="35" value="${S.split.b}"`)}<button style="align-self:end">Save split</button></form>
<h2>Close a deal</h2><form class="form" data-form="deal">${sel('d-prop', 'Property', live().map(p => [p.id, p.title]))}${sel('d-lead', 'Sub-broker', [['', 'None (direct buyer)'], ...S.partners.filter(p => p.role === 'Sub-Broker' && p.status === 'live').map(p => [p.id, p.id])], 'SB-027')}${inp('d-sale', 'Sale price (₹)', 'type="number" min="10000" value="3800000" required')}${inp('d-rate', 'Total brokerage %', 'type="number" min="0.1" max="10" step="0.1" value="2" required')}<div class="full box y" id="dealout"></div><button class="pri full">Add deal to ledger</button></form>
<h2 style="margin-top:40px">Payouts</h2>${table(['Deal', 'Brokerage', 'To dealer', 'To sub-broker', 'TDS', 'Status', ''], S.deals.map(d => { const m = pay(d); return [`${d.id}<br><span class="soft">${esc(getP(d.prop)?.title)}</span>`, rs(m.tot), rs(m.d.net), rs(m.b.net), rs(m.d.t + m.b.t), stat(d.status), d.status === 'Paid' ? '' : `<button class="mini" data-act="next" data-v="${d.id}">${d.status === 'Pending' ? 'Mark registry done' : 'Mark as paid'}</button>`]; }), '')}<p class="small soft" style="margin-top:14px">TDS is 2%, or 20% without PAN. By law the 2% applies only when a year’s commission is over ₹20,000. This demo deducts it on every deal, so settle the final rule with your CA.</p>`,
    cms: () => `<h2>Homepage banner</h2><form class="form" data-form="banner"><div class="full">${inp('c-ban', 'Banner text', `value="${esc(S.banner)}" maxlength="140"`)}</div><button>Save banner</button></form><h2 style="margin-top:36px">Membership prices</h2><form class="form" data-form="prices">${S.plans.map(p => inp('c-' + p.id, esc(p.name) + ' (₹)', `type="number" min="0" value="${p.price}"`)).join('')}<button style="align-self:end">Save prices</button></form><h2 style="margin-top:36px">Districts</h2><p>Untick a district to hide its listings from the public site.</p><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:2px 16px">${DISTRICTS.map(d => `<label class="check"><input type="checkbox" data-zila="${d}"${S.hidden.includes(d) ? '' : ' checked'}><span>${d}</span></label>`).join('')}</div>`,
    alerts: () => `<h2>WhatsApp alerts</h2><p>On the live site these messages go out through the WhatsApp API. In the demo they only appear here.</p>${S.alerts.map(a => `<div class="item"><b>${esc(a.to)}</b> <span class="soft">${dt(a.at)}</span><br>${esc(a.text)}</div>`).join('')}`
  }
};
const shareText = p => `${p.title}\n${p.loc}, ${p.district}\n${big(p.price)}, ${sizeText(p)}, ${p.road} ft road, ${p.facing} facing\nVastuvika verified. For a free site visit, contact partner ${ME.broker}.`;
const lead = l => { const d = left(l); return `<div class="item"><div class="row between"><div><h3>${esc(l.name)}</h3><span class="soft num">${l.mobile}, ${esc(getP(l.prop)?.title)}</span></div><div class="num"><b>${d > 0 ? d + ' days left' : 'Lock ended'}</b></div></div><div class="meter" style="margin-top:10px"><i style="width:${Math.max(0, d) / LOCK_DAYS * 100}%"></i></div></div>`; };
const slipHtml = l => l ? `<div class="box" style="margin-top:24px"><h3>Digital site visit slip ${l.id}</h3>${lines([['Buyer', esc(l.name)], ['Mobile', mask(l.mobile)], ['Property', esc(getP(l.prop).title)], ['Sub-broker', l.broker], ['Lock shuru', dt(l.at)], ['Lock ends', dt(l.at + LOCK_DAYS * 864e5)]])}</div>` : '';
let otp = null, slip = null;

// ---------- router ----------
function render(keep) {
  const h = location.hash.slice(1) || 'home', m = h.match(/^(dealer|broker|admin)(?:-(\w+))?$/); let html;
  if (m && PANEL[m[1]][m[2] || '']) { if (S.role !== m[1]) { S.role = m[1]; save(); } html = shell(m[1], m[2] || '', PANEL[m[1]][m[2] || '']()); }
  else if (/^p-\d+$/.test(h)) html = R.detail(h.slice(2));
  else if (/^map-\d+$/.test(h)) html = R.map(h.slice(4));
  else html = Object.hasOwn(R, h) && h !== 'detail' && h !== 'map' ? R[h]() : R.home();
  stop3(); stopFilm(); frame(); $('#view').innerHTML = html; calc(); dealCalc(); minDate(); cmpBar();
  const v3 = $('[data-colony]'); if (v3) start3(v3, getP(v3.dataset.colony), { hero: 'hero' in v3.dataset, pick: no => { M.no = no; if ($('#pcard')) $('#pcard').innerHTML = heroCard(); else mapDraw(); } });
  startFilm(); startName(); plate();
  if (!keep) { scrollTo(0, 0); $('#view').focus({ preventScroll: true }); }
}
function dealCalc() {
  const o = $('#dealout'); if (!o) return; const p = getP($('#d-prop').value); if (!p) return;
  const b = $('#d-lead').value, m = pay({ sale: +$('#d-sale').value || 0, rate: +$('#d-rate').value || 0, dealer: p.dealer, broker: b, split: S.split });
  o.innerHTML = `<div class="out num">${rs(m.tot)}</div><p>Total brokerage</p>` + lines([['Company', rs(m.c)], [`Dealer ${p.dealer}, after ${m.d.r}% TDS`, rs(m.d.net)], ...(b ? [[`${b}, after ${m.b.r}% TDS`, rs(m.b.net)]] : []), ['Total TDS', rs(m.d.t + m.b.t)]]);
}
const go = h => { if (location.hash === '#' + h) render(); else location.hash = h; };
const done = msg => { save(); render(true); toast(msg); };

// ---------- clicks ----------
const ACT = {
  menu: b => { const o = $('nav.main').classList.toggle('open'); b.setAttribute('aria-expanded', o); },
  type: b => { clearF(); F.type = b.dataset.v; if (location.hash === '#search') render(); },
  city: b => { clearF(); F.city = b.dataset.v; },
  clear: () => { clearF(); render(true); },
  save: b => { const id = +b.dataset.v, i = S.saved.indexOf(id); i < 0 ? S.saved.push(id) : S.saved.splice(i, 1); save(); const on = i < 0; b.setAttribute('aria-pressed', on); b.textContent = on ? 'Saved' : 'Save'; toast(on ? 'Property saved' : 'Removed from saved'); },
  plot: b => { M.no = +b.dataset.v; mapDraw(); if (innerWidth < 900) $('#plotinfo').scrollIntoView({ block: 'start' }); },
  view: () => { M.v3 = !M.v3; render(true); },
  zila: b => { clearF(); F.district = b.dataset.v; },
  zoom: b => { if (M.v3) return live3?.zoom?.(+b.dataset.v); M.zoom = Math.min(3, Math.max(1, M.zoom + .5 * b.dataset.v)); mapDraw(); },
  cmp: b => { const id = +b.dataset.v; if (inCmp(id)) S.compare = S.compare.filter(x => x !== id); else if (S.compare.length >= 3) return toast('You can compare up to 3 at a time'); else S.compare.push(id); save(); if (location.hash === '#compare') return render(true); document.querySelectorAll(`[data-act=cmp][data-v="${id}"]`).forEach(x => { x.setAttribute('aria-pressed', inCmp(id)); x.textContent = inCmp(id) ? 'Added to compare' : 'Compare'; }); cmpBar(); },
  cmpclear: () => { S.compare = []; save(); render(true); },
  gal: b => { const g = $('.gal'); g.scrollBy({ left: +b.dataset.v * g.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); },
  stampfor: b => { stampPrice = +b.dataset.v; },
  brochure: b => brochure(getP(b.dataset.v)),
  login: b => { S.role = b.dataset.v; save(); go(S.role); },
  logout: () => { S.role = null; save(); go('home'); },
  reset: () => { S = Object.assign(seedState(), { plots: {}, compare: [] }); M.id = 0; otp = slip = null; save(); go('home'); toast('Demo data has been reset'); },
  kyc: b => { const [id, k] = b.dataset.v.split('|'); S.kyc[id][k] = 1; done('Sample file attached'); },
  renew: b => { const p = S.plans.find(x => x.id === b.dataset.v); S.invoices.unshift({ id: 'INV-' + String(Date.now()).slice(-4), who: ME.dealer, plan: p.name, base: p.price, at: Date.now() }); done('Demo payment done and GST invoice created'); },
  delprop: b => { const p = getP(b.dataset.v); if (b.dataset.sure) { p.status = 'removed'; p.dealer += ' (removed)'; done('Property removed'); } else { b.dataset.sure = 1; b.textContent = 'Remove for sure?'; } },
  okvisit: b => { const v = S.visits.find(x => x.id === b.dataset.v); v.status = 'approved'; alertTo(v.name, `Your site visit ${v.id} is confirmed.`); done('Site visit confirmed'); },
  otpcancel: () => { otp = null; render(true); },
  copy: async b => { try { await navigator.clipboard.writeText(shareText(getP(b.dataset.v))); toast('Text copied'); } catch { toast('Could not copy. Use the WhatsApp button instead'); } },
  approve: b => decide(b, 'live'), reject: b => decide(b, 'rejected'),
  next: b => { const d = S.deals.find(x => x.id === b.dataset.v); d.status = d.status === 'Pending' ? 'Registry done' : 'Paid'; for (const x of [d.dealer, d.broker]) if (x) alertTo(x, `Deal ${d.id}: ${d.status === 'Paid' ? 'commission has been transferred' : 'registry is done'}.`); done(`${d.id}: ${d.status}`); }
};
function decide(b, st) { const [k, id] = b.dataset.v.split('|'), x = k === 'p' ? getP(id) : who(id); if (k === 'p' && st === 'live') { const c = [...document.querySelectorAll(`[data-doc="${id}"]`)], n = c.filter(i => !i.checked).length; if (n) return toast(`${n} papers not checked yet`); x.docsAt = Date.now(); } x.status = st; alertTo(k === 'p' ? x.dealer : x.id, `${x.title || x.name}: ${st === 'live' ? 'approved' : 'rejected, please send the papers again'}.`); done(st === 'live' ? (k === 'p' ? 'Property is live with a green tick' : 'Partner approved') : 'Rejected'); }
function clearF() { Object.assign(F, { district: '', city: '', type: '', q: '', budget: '', size: '', colony: false }); }
document.addEventListener('click', e => {
  document.querySelectorAll('nav details[open]').forEach(d => { if (!d.contains(e.target) || e.target.closest('.drop a')) d.open = false; });
  const b = e.target.closest('[data-act]'); if (b) ACT[b.dataset.act](b);
});

// ---------- forms ----------
const val = i => $('#' + i).value.trim();
const FORM = {
  none() { },
  find() { F.city = ''; for (const k of ['district', 'q', 'type', 'budget', 'size']) F[k] = val('h-' + k); go('search'); },
  async visit(f) {
    const b = $('button.pri', f), p = getP(f.dataset.id), mob = val('v-mobile'), plot = f.dataset.plot || '', id = 'V-' + String(Date.now()).slice(-5);
    if (b.disabled) return;
    const name = val('v-name'), date = val('v-date'), label = b.textContent;
    b.disabled = true; b.textContent = 'Sending…'; $('.senderr', f)?.remove();
    let ok = false, busy = false, unsure = false;
    try {
      const r = await fetch('/lead.php', { method: 'POST', body: new URLSearchParams({ name, mobile: mob, date, consent: $('#v-ok').checked ? '1' : '', website: val('v-web'), property: p.title, property_id: p.id, plot, type: p.type, location: p.loc + ', ' + p.district, ref: id, campaign: new URLSearchParams(location.search).get('utm_campaign') || '' }) });
      const j = await r.json(); busy = r.status === 429; ok = r.ok && j.ok === true; unsure = j.error === 'unconfirmed';
    } catch { }
    if (!ok) { b.disabled = false; b.textContent = label; b.insertAdjacentHTML('beforebegin', `<p class="senderr" role="alert" style="margin:0">${unsure ? 'We could not confirm that your request reached us. It may have arrived, so please wait a day for our call before you send it again.' : busy ? 'Too many requests from this connection. Please try again in 10 minutes.' : 'Your request was not sent. Please check your internet and try again.'}</p>`); return; }
    S.visits.unshift({ id, name, mobile: mob, prop: p.id, plot: +plot || 0, date, at: Date.now(), status: 'new', mine: true });
    alertTo('Admin', `New site visit ${id}: ${p.title}${plot ? ', plot ' + plot : ''}.`); save();
    f.outerHTML = `<div role="status"><h3>Request ${id} sent</h3><p>Our team will contact you on ${esc(mob)} to confirm the site visit.</p><a class="btn" href="#buyer">See my visits</a></div>`;
  },
  join(f) { const d = f.dataset.role === 'Main Dealer', id = (d ? 'D-' : 'SB-') + String(Date.now()).slice(-4); S.partners.push({ id, name: val('j-name'), role: f.dataset.role, district: val('j-district'), status: 'pending', pan: val('j-pan') === '1' }); save(); f.outerHTML = `<div class="box y" role="status"><h3>Application ${id} received</h3><p>Next, the admin reviews the KYC and stamp paper. In the demo you can open the admin panel and approve it yourself.</p><a class="btn" href="#admin-queue">Open approval queue</a></div>`; },
  addprop() { const sq = Math.round(+val('n-size') * +val('n-unit')); S.props.push({ id: Math.max(...S.props.map(p => p.id)) + 1, title: val('n-title'), type: val('n-type'), district: val('n-district'), city: val('n-district'), loc: val('n-loc'), w: 0, d: 0, sqft: sq, road: +val('n-road'), facing: val('n-face'), price: +val('n-price'), status: 'pending', dealer: ME.dealer, views: 0, colony: false, stage: 'Ready' }); save(); go('dealer-list'); toast('Sent for admin approval'); },
  lock() { const m = val('l-mobile'), p = +val('l-prop'), x = S.leads.find(l => l.mobile === m && left(l) > 0 && (l.broker !== ME.broker || l.prop === p)); if (x) return toast(x.broker === ME.broker ? 'This buyer is already locked to you for this property' : `This number is locked by another partner for ${left(x)} more days`); otp = { name: val('l-name'), mobile: m, prop: p, code: String(1000 + Math.random() * 9000 | 0) }; slip = null; render(true); $('#o-otp').focus(); },
  otp() { if (val('o-otp') !== otp.code) return toast('Wrong OTP, please check again'); const id = 'L-' + String(Date.now()).slice(-4); S.leads.unshift({ id, name: otp.name, mobile: otp.mobile, prop: otp.prop, broker: ME.broker, at: Date.now() }); S.visits.unshift({ id: 'V-' + String(Date.now()).slice(-5), name: otp.name, mobile: otp.mobile, prop: otp.prop, date: '', at: Date.now(), status: 'new', broker: ME.broker }); alertTo(ME.broker, `Lead ${id} is locked for 90 days.`); slip = id; otp = null; done('Lead locked for 90 days'); },
  split() { const c = +val('x-c'), d = +val('x-d'), b = +val('x-b'); if (c + d + b !== 100) return toast(`The three shares must add up to 100. They add up to ${c + d + b} now`); S.split = { c, d, b }; done('New split saved. Existing deals will not change'); },
  deal() { const p = getP(val('d-prop')), id = 'C-' + String(Date.now()).slice(-4); S.deals.unshift({ id, prop: p.id, sale: +val('d-sale'), rate: +val('d-rate'), dealer: p.dealer, broker: val('d-lead'), split: { ...S.split }, status: 'Pending', at: Date.now() }); for (const x of [p.dealer, val('d-lead')]) if (x) alertTo(x, `Deal ${id} has been added to the ledger.`); done(`Deal ${id} added to the ledger`); },
  banner() { S.banner = val('c-ban'); done('Banner saved'); },
  prices() { S.plans.forEach(p => p.price = +val('c-' + p.id) || 0); done('Prices saved'); }
};
document.addEventListener('submit', e => { e.preventDefault(); FORM[e.target.dataset.form]?.(e.target); });
document.addEventListener('input', e => {
  const t = e.target, k = t.id.match(/^f-(district|q|type|budget|size|sort)$/)?.[1];
  if (k) { F[k] = t.value; if (k === 'district') { F.city = ''; $('#dist').value = t.value; } $('#results').innerHTML = resHtml(); }
  else if (t.id === 'dist') { F.district = t.value; F.city = ''; go('search'); }
  else if (t.dataset.zila) { const z = t.dataset.zila; S.hidden = t.checked ? S.hidden.filter(x => x !== z) : [...S.hidden, z]; save(); toast(`${z}: ${t.checked ? 'now showing' : 'now hidden'}`); }
  if (t.closest('[data-calc]')) calc();
  if (/^d-/.test(t.id)) dealCalc();
});

// ---------- brochure ----------
async function brochure(p) {
  const row = (a, b) => `<tr><td>${a}</td><th>${esc(b)}</th></tr>`;
  const pic = await fetch(src(p)).then(r => r.blob()).then(x => new Promise(ok => { const f = new FileReader(); f.onload = () => ok(`<img src="${f.result}" alt="">`); f.readAsDataURL(x); })).catch(() => '');
  const data = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(p.title)}</title><style>body{font:17px/1.5 system-ui,sans-serif;color:#12173a;max-width:760px;margin:auto;padding:24px}h1{font-size:36px;line-height:1.1;margin:.4em 0 .1em}svg,img{width:100%;height:auto;margin:12px 0}td,th{text-align:left;padding:8px 24px 8px 0;border-bottom:1px solid #ddd}b.p{font-size:30px}</style></head><body><strong>Vastuvika Realty</strong><br><small>A unit of Bunch Vision Services</small><h1>${esc(p.title)}</h1><p>${esc(p.loc)}, ${esc(p.district)}, Bihar</p><b class="p">${big(p.price)}</b>${pic}<table>${row('Size', sizeText(p))}${row('Sq ft', n0(p.sqft))}${row('Road', p.road + ' ft')}${row('Facing', p.facing)}${row('Status', p.stage)}</table>${planArt(p)}<p>Sample brochure. The seller’s number is private, so book a site visit through the portal.</p></body></html>`;
  const filename = 'Vastuvika-' + p.id + '.html';
  try {
    const d = window.claude?.use ? await window.claude.use('downloads') : null;
    if (d) { await d.save({ filename, data }); return toast('Brochure is ready'); }
    if (window.claude?.use) return toast('Downloads are not available in this view');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'text/html' })); a.download = filename; a.click();
  } catch { toast('Download did not complete'); }
}

// ---------- start; typed text survives a new version ----------
addEventListener('hashchange', () => render());
const typed = () => Object.fromEntries([...document.querySelectorAll('#view input:not([type=checkbox]):not(#o-otp),#view select')].filter(e => e.id).map(e => [e.id, e.value]));
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ hash: location.hash, F: { ...F }, typed: typed() }));
const start = d => { if (d?.F) Object.assign(F, d.F); render(); if (d?.typed && d.hash === location.hash) { for (const [k, v] of Object.entries(d.typed)) { const e = document.getElementById(k); if (e) e.value = v; } calc(); dealCalc(); } };
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});

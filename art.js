// Property pictures are renders made from scene3d.js. Put real photos in img/ with the same names to replace them.
const PIC = { plot: 101, flat: 102, shop: 105, farm: 107 };
const src = (p, v = 0) => `img/${p.id >= 101 && p.id <= 116 ? p.id : PIC[p.type]}-${v}.jpg`;
const art = (p, v = 0) => v === 2 ? planArt(p) : `<img src="${src(p, v)}" width="960" height="600" alt="3D model of a ${TYPES[p.type][0].toLowerCase()}" loading="lazy" decoding="async">`;

// Layout plan drawn to the listing's own frontage and depth
function planArt(p) {
  const w = p.d ? p.w : Math.round(Math.sqrt(p.sqft * .8)), d = p.d || Math.round(p.sqft / w), k = Math.min(230 / w, 150 / d), W = w * k, D = d * k, x = 200 - W / 2, y = 30 + (150 - D) / 2;
  return `<svg viewBox="0 0 400 250" role="img" aria-label="Layout plan, ${w} by ${d} feet"><path d="M0 0h400v250H0z" fill="#fff"/><path d="M0 200h400v36H0z" fill="#cfd2de"/><path d="M0 218h400" stroke="#fff" stroke-width="3" stroke-dasharray="16 10"/><path d="M${x} ${y}h${W}v${D}h${-W}z" fill="#dfe4ff" stroke="#12173a" stroke-width="3"/><path d="M${x + W / 2} ${y + D}V200" stroke="#2c3a9c" stroke-width="2"/><g fill="#12173a" font-size="14" font-weight="600" text-anchor="middle"><text x="200" y="${y + D / 2 + 5}">${p.sqft.toLocaleString('en-IN')} sq ft</text><text x="200" y="${y - 8}">${w} ft</text><text x="${x - 24}" y="${y + D / 2 + 5}">${d} ft</text><text x="60" y="194" font-size="13">Road ${p.road} ft</text></g><g transform="translate(364 40)"><path transform="rotate(${{ South: 0, East: 90, North: 180, West: -90 }[p.facing] || 0})" d="M0-20l8 24-8-6-8 6z" fill="#2c3a9c"/><text y="38" text-anchor="middle" font-size="13" font-weight="700" fill="#12173a">N</text></g></svg>`;
}

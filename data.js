// Sample data and settings. Everything here is made up for the demo, except the
// district list, the land units and the tax rates (check these before launch).
const DISTRICTS = ['Araria','Arwal','Aurangabad','Banka','Begusarai','Bhagalpur','Bhojpur','Buxar','Darbhanga','East Champaran','Gaya','Gopalganj','Jamui','Jehanabad','Kaimur','Katihar','Khagaria','Kishanganj','Lakhisarai','Madhepura','Madhubani','Munger','Muzaffarpur','Nalanda','Nawada','Patna','Purnia','Rohtas','Saharsa','Samastipur','Saran','Sheikhpura','Sheohar','Sitamarhi','Siwan','Supaul','Vaishali','West Champaran'];
const CITIES = ['Patna','Bihta','Danapur','Gaya','Bhagalpur','Purnia','Muzaffarpur'];
const TYPES = {
  plot: ['Residential plot', 'Land to build a home on'],
  flat: ['Flat / apartment', '1, 2, 3 BHK, ready or under construction'],
  shop: ['Commercial land / shop', 'Shops, offices, warehouses'],
  farm: ['Farm land', 'Farming or a farmhouse']
};
const DISMIL = 435.6;                       // sq ft in 1 dismil
const KATHA = {                             // sq ft in 1 katha
  'Patna standard': 1361.25,
  'Muzaffarpur': 1901,
  'Saran (4 dismil)': 1742.4,
  'West Champaran': 3267
};
const STAMP = {                             // [stamp duty %, registration %]
  mf: ['Male to female', 5.7, 1.9],
  fm: ['Female to male', 6.3, 2.1],
  ot: ['All others (male to male, joint, etc.)', 6, 2]
};
const TDS = { pan: 2, nopan: 20 };
const LOCK_DAYS = 90;

// w x d in feet for land; sqft for flats and shops
const P = (id, title, type, district, city, loc, size, road, facing, price, x = {}) =>
  ({ id, title, type, district, city, loc, w: size[0], d: size[1] || 0, sqft: size[1] ? size[0] * size[1] : size[0], road, facing, price, status: 'live', dealer: 'D-014', views: 0, colony: false, stage: 'Ready', ...x });

function seedState() {
  const day = n => Date.now() + n * 864e5;
  return {
    v: 1, role: null, saved: [], split: { c: 25, d: 40, b: 35 },
    banner: 'Site visits are completely free. Never pay token money in cash to any agent.',
    hidden: [],
    plans: [
      { id: 'd6', for: 'Main Dealer', name: 'Dealer, 6 months', price: 4999, months: 6, points: ['25 property listings', 'Admin document verification', 'Site visit approvals', 'Commission and TDS ledger'] },
      { id: 'd12', for: 'Main Dealer', name: 'Dealer, 1 year', price: 8999, months: 12, points: ['Unlimited listings', 'Homepage showcase', 'Site visit approvals', 'Commission and TDS ledger'] },
      { id: 'b12', for: 'Sub-Broker', name: 'Sub-Broker, 1 year', price: 1999, months: 12, points: ['Full inventory for your district', 'OTP lead lock, 90 days', 'WhatsApp brochure', 'Digital Associate ID card'] }
    ],
    props: [
      P(101, 'Corner plot, Kanhauli road', 'plot', 'Patna', 'Bihta', 'Kanhauli, Bihta', [40, 68], 25, 'East', 3800000, { views: 412 }),
      P(102, '3 BHK, Saguna More', 'flat', 'Patna', 'Danapur', 'Saguna More, Danapur', [1480], 40, 'North', 8900000, { views: 655, bhk: 3, stage: 'Ready' }),
      P(103, 'Plotted colony, Naubatpur side', 'plot', 'Patna', 'Bihta', 'Naubatpur road, Bihta', [30, 45], 30, 'West', 1650000, { views: 890, colony: true, stage: 'Plots available', units: 84 }),
      P(104, '2 BHK, Bailey Road', 'flat', 'Patna', 'Patna', 'Rukanpura, Bailey Road', [1120], 60, 'East', 7200000, { views: 731, bhk: 2, stage: 'Under construction' }),
      P(105, 'Showroom floor, Boring Road', 'shop', 'Patna', 'Patna', 'Boring Road', [900], 60, 'South', 16500000, { views: 308 }),
      P(106, 'Residential plot, Bodh Gaya road', 'plot', 'Gaya', 'Gaya', 'Bodh Gaya road', [35, 60], 20, 'North', 2450000, { views: 266, dealer: 'D-021' }),
      P(107, 'Farm land, Sabour', 'farm', 'Bhagalpur', 'Bhagalpur', 'Sabour', [330, 264], 12, 'South', 6400000, { views: 194, dealer: 'D-021' }),
      P(108, '2 BHK, Tilkamanjhi', 'flat', 'Bhagalpur', 'Bhagalpur', 'Tilkamanjhi', [980], 25, 'West', 4600000, { views: 220, bhk: 2, dealer: 'D-021' }),
      P(109, 'Warehouse land, Gulabbagh', 'shop', 'Purnia', 'Purnia', 'Gulabbagh', [80, 110], 40, 'East', 11200000, { views: 175, dealer: 'D-033' }),
      P(110, 'Plotted colony, Purnia east', 'plot', 'Purnia', 'Purnia', 'Kasba road', [30, 50], 25, 'North', 1200000, { views: 342, colony: true, stage: 'Plots available', units: 120, dealer: 'D-033' }),
      P(111, 'Plot near Bhagwanpur Chowk', 'plot', 'Muzaffarpur', 'Muzaffarpur', 'Bhagwanpur', [40, 50], 20, 'East', 3300000, { views: 281, dealer: 'D-033' }),
      P(112, '1 BHK, Mithanpura', 'flat', 'Muzaffarpur', 'Muzaffarpur', 'Mithanpura', [620], 20, 'South', 2300000, { views: 147, bhk: 1, dealer: 'D-033' }),
      P(113, 'Farmhouse land, Rajgir road', 'farm', 'Nalanda', 'Bihar Sharif', 'Rajgir road', [220, 198], 16, 'West', 3900000, { views: 129, dealer: 'D-021' }),
      P(114, 'Plot, Laheriasarai', 'plot', 'Darbhanga', 'Darbhanga', 'Laheriasarai', [30, 60], 18, 'North', 2100000, { views: 203, dealer: 'D-033' }),
      P(115, 'Main road plot, Khagaul', 'plot', 'Patna', 'Danapur', 'Khagaul road', [45, 60], 30, 'East', 5100000, { status: 'pending' }),
      P(116, 'Shop, Swarajpuri road', 'shop', 'Gaya', 'Gaya', 'Swarajpuri road', [340], 30, 'North', 4200000, { status: 'pending', dealer: 'D-021' })
    ],
    partners: [
      { id: 'D-014', name: 'Sample Dealer (you)', role: 'Main Dealer', district: 'Patna', status: 'live', pan: true },
      { id: 'D-021', name: 'Magadh sample dealer', role: 'Main Dealer', district: 'Gaya', status: 'live', pan: true },
      { id: 'D-033', name: 'Kosi sample dealer', role: 'Main Dealer', district: 'Purnia', status: 'live', pan: true },
      { id: 'SB-027', name: 'Sample Sub-Broker (you)', role: 'Sub-Broker', district: 'Patna', status: 'live', pan: true },
      { id: 'SB-031', name: 'Doosra sample sub-broker', role: 'Sub-Broker', district: 'Patna', status: 'live', pan: false },
      { id: 'SB-044', name: 'New sample applicant', role: 'Sub-Broker', district: 'Muzaffarpur', status: 'pending', pan: true }
    ],
    leads: [
      { id: 'L-2041', name: 'Rakesh (sample)', mobile: '9000000011', prop: 101, broker: 'SB-027', at: day(-12) },
      { id: 'L-2036', name: 'Sunita (sample)', mobile: '9000000012', prop: 104, broker: 'SB-027', at: day(-61) },
      { id: 'L-2029', name: 'Imran (sample)', mobile: '9000000013', prop: 103, broker: 'SB-031', at: day(-33) },
      { id: 'L-1987', name: 'Pooja (sample)', mobile: '9000000014', prop: 102, broker: 'SB-027', at: day(-84) }
    ],
    visits: [
      { id: 'V-310', name: 'Imran (sample)', mobile: '9000000013', prop: 103, date: '', at: day(-2), status: 'new' },
      { id: 'V-308', name: 'Anita (sample)', mobile: '9000000015', prop: 101, date: '', at: day(-3), status: 'new' },
      { id: 'V-301', name: 'Rakesh (sample)', mobile: '9000000011', prop: 101, date: '', at: day(-11), status: 'approved', broker: 'SB-027' }
    ],
    deals: [
      { id: 'C-118', prop: 102, sale: 8750000, rate: 2, dealer: 'D-014', broker: 'SB-027', split: { c: 25, d: 40, b: 35 }, status: 'Registry done', at: day(-6) },
      { id: 'C-109', prop: 104, sale: 7000000, rate: 2, dealer: 'D-014', broker: 'SB-027', split: { c: 25, d: 40, b: 35 }, status: 'Paid', at: day(-48) },
      { id: 'C-121', prop: 103, sale: 1650000, rate: 2, dealer: 'D-014', broker: 'SB-031', split: { c: 25, d: 40, b: 35 }, status: 'Pending', at: day(-1) }
    ],
    invoices: [{ id: 'INV-0092', who: 'D-014', plan: 'Dealer, 1 year', base: 8999, at: day(-70) }, { id: 'INV-0101', who: 'SB-027', plan: 'Sub-Broker, 1 year', base: 1999, at: day(-52) }],
    kyc: { 'D-014': { pan: 1, aadhaar: 1, rera: 0, stamp: 0 }, 'SB-027': { pan: 1, aadhaar: 1, stamp: 1 } },
    alerts: [{ at: day(-6), to: 'SB-027', text: 'Deal C-118: registry is done. Payout is being processed.' }]
  };
}

/* A barcode the app's own list doesn't have, looked up on Open Food Facts (Open Database License, openfoodfacts.org).
   People type those entries in by hand, so the numbers are only used when they agree with each other. */
const HOME = 'https://world.openfoodfacts.org', FIELDS = 'product_name,product_name_en,brands,serving_size,serving_quantity,serving_quantity_unit,quantity,categories_tags,nutriments';
const num = (v, max) => { const n = v === '' || v === null || v === undefined ? NaN : +v; return n >= 0 && n <= max ? n : undefined; };
const round = (n, by) => (n === undefined ? undefined : Math.round(n * by) / by);

export const tidy = (p) => {
  if (!p || !p.nutriments) return null;
  const N = p.nutriments, brand = String(p.brands || '').split(',')[0].trim(), own = String(p.product_name_en || p.product_name || '').replace(/\s+/g, ' ').trim();
  if (!own && !brand) return null;
  const n = (brand && !own.toLowerCase().includes(brand.toLowerCase()) ? brand + ' ' + own : own).trim().slice(0, 46).trim();
  // one serving, when its size is known; otherwise 100 g
  const q = num(p.serving_quantity, 2000), size = String(p.serving_size || '').replace(/\s+/g, ' ').trim(), wet = /^(ml|cl|l)$/i.test(p.serving_quantity_unit || '') || (!p.serving_quantity_unit && /\d ?ml\b/i.test(size)), g = q || 100;
  const one = (f, max) => { const per = num(N[f + '_100g'], 100000), got = q ? num(N[f + '_serving'], 100000) : undefined, v = got !== undefined ? got : per !== undefined ? per * g / 100 : undefined; return num(v, max); };
  const joules = one('energy', 40000), c = one('energy-kcal', 9999) ?? (joules === undefined ? undefined : joules / 4.184), pr = one('proteins', 999), k = one('carbohydrates', 999), fat = one('fat', 999), s = one('saturated-fat', 999), t = one('trans-fat', 999) || 0, fi = one('fiber', 999), su = one('sugars', 999), na = one('sodium', 400);   // sodium comes in grams
  if (c === undefined || pr === undefined || k === undefined || fat === undefined) return null;
  // 4, 4 and 9 calories a gram. Fibre and sweeteners bring the real number down; only alcohol takes it well above
  const sum = pr * 4 + k * 4 + fat * 9, drink = (p.categories_tags || []).includes('en:alcoholic-beverages');
  if (c > g * 9.3 + 5 || pr + k + fat > g * 1.1 + 2 || (s !== undefined && s > fat + 0.6) || c < sum * 0.45 - 15 || (!drink && c > sum * 1.3 + 20)) return null;
  const x = { n, sv: q ? (/\d/.test(size) ? size.slice(0, 60) : round(g, 10) + (wet ? ' ml' : ' g')) : '100 g', c: Math.round(c), p: round(pr, 10), k: round(k, 10), g: round(g, 10) };
  if (s !== undefined) { x.s = round(s, 10); x.u = round(Math.max(0, fat - s - t), 10); }
  if (fi !== undefined && fi <= g) x.fi = round(fi, 10);
  if (su !== undefined && su <= k + 0.6) x.su = round(su, 10);
  if (na !== undefined && na <= g * 0.4) x.na = Math.round(na * 1000);
  if (wet && q) x.ml = 1;
  return x;
};

export const product = async (code, home) => {   // null when nobody has added it, or it can't be trusted, or the site doesn't answer
  const id = code.length <= 8 ? code.padStart(8, '0') : code.padStart(13, '0');
  try {
    const r = await fetch((home || HOME) + '/api/v2/product/' + id + '?fields=' + FIELDS, { headers: { 'user-agent': 'Scoreboard/1.0 (https://github.com/drewjcook/scoreboard)', accept: 'application/json' }, signal: AbortSignal.timeout(7000) });
    if (!r.ok) return null;
    const got = await r.json();
    return got && got.product ? tidy(got.product) : null;
  } catch (e) { return null; }
};

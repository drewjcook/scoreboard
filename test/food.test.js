import { tidy, product } from '../src/food.js';
import A from 'node:assert';
const per = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k + '_100g', v]));
// as Open Food Facts sends it
const cheerios = { brands: 'Cheerios', product_name: 'Cheerios', serving_size: '39g', serving_quantity: 39, serving_quantity_unit: 'g', nutriments: { ...per({ 'energy-kcal': 358.97, energy: 1801, proteins: 12.82, carbohydrates: 74.36, fat: 6.41, 'saturated-fat': 1.282, 'trans-fat': 0 }), 'energy-kcal_serving': 140, proteins_serving: 5, carbohydrates_serving: 29, fat_serving: 2.5, 'saturated-fat_serving': 0.5 } };
A.deepEqual(tidy(cheerios), { n: 'Cheerios', sv: '39g', c: 140, p: 5, k: 29, g: 39, s: 0.5, u: 2 });
// no serving size: 100 g. Brand goes in front when the name leaves it out. Saturated fat unknown stays unknown
A.deepEqual(tidy({ brands: 'Fage, Total', product_name: 'Greek yogurt 2%', nutriments: per({ 'energy-kcal': 73, proteins: 10, carbohydrates: 3, fat: 2 }) }), { n: 'Fage Greek yogurt 2%', sv: '100 g', c: 73, p: 10, k: 3, g: 100 });
// only kilojoules; a drink in ml
A.deepEqual(tidy({ product_name: 'Cola', serving_size: '12 fl oz (355 ml)', serving_quantity: 355, serving_quantity_unit: 'ml', nutriments: per({ energy: 176, proteins: 0, carbohydrates: 10.6, fat: 0, 'saturated-fat': 0 }) }), { n: 'Cola', sv: '12 fl oz (355 ml)', c: 149, p: 0, k: 37.6, g: 355, s: 0, u: 0, ml: 1 });
// fiber, sugar and sodium when they're there and make sense. Sodium comes in grams and is kept in milligrams
const bar = (o) => tidy({ product_name: 'Bar', serving_size: '40 g', serving_quantity: 40, nutriments: per({ 'energy-kcal': 400, proteins: 10, carbohydrates: 60, fat: 12, ...o }) });
A.deepEqual(['fi', 'su', 'na'].map((f) => bar({ fiber: 8, sugars: 20, sodium: 0.4 })[f]), [3.2, 8, 160]);
A.deepEqual(['fi', 'su', 'na'].map((f) => bar({ fiber: 0, sugars: 70, sodium: 90 })[f]), [0, undefined, undefined], 'more sugar than carbs, and nearly all salt');
const bad = (o, why) => A.equal(tidy({ product_name: 'x', nutriments: per(o) }), null, why);
bad({ 'energy-kcal': 1500, proteins: 12, carbohydrates: 74, fat: 6 }, 'kilojoules typed in as calories');
bad({ 'energy-kcal': 40, proteins: 20, carbohydrates: 50, fat: 10 }, 'far too few calories');
bad({ 'energy-kcal': 400, proteins: 60, carbohydrates: 60, fat: 10 }, 'more than 100 g in 100 g');
bad({ 'energy-kcal': 200, proteins: 5, carbohydrates: 30 }, 'fat missing');
bad({ 'energy-kcal': 200, proteins: 5, carbohydrates: 30, fat: 6, 'saturated-fat': 12 }, 'more saturated fat than fat');
A.equal(tidy({ nutriments: per({ 'energy-kcal': 73, proteins: 10, carbohydrates: 3, fat: 2 }) }), null); A.equal(tidy(null), null); A.equal(tidy({ product_name: 'x' }), null);
const beer = { product_name: 'Lager', serving_size: '355 ml', serving_quantity: 355, serving_quantity_unit: 'ml', categories_tags: ['en:beverages', 'en:alcoholic-beverages'], nutriments: per({ 'energy-kcal': 43, proteins: 0.5, carbohydrates: 3.6, fat: 0 }) };
A.equal(tidy(beer).c, 153); A.equal(tidy({ ...beer, categories_tags: [] }), null);
A.equal(tidy({ product_name: 'Bran', nutriments: per({ 'energy-kcal': 216, proteins: 15.6, carbohydrates: 64.5, fat: 4.3 }) }).c, 216, 'lots of fibre is fine');
// the request itself
const real = globalThis.fetch; let asked = '';
globalThis.fetch = async (u, o) => { asked = u; A(o.headers['user-agent'].startsWith('Scoreboard/')); return new Response(JSON.stringify({ status: 1, product: cheerios })); };
A.equal((await product('16000275287')).c, 140); A(asked.startsWith('https://world.openfoodfacts.org/api/v2/product/0016000275287?fields='), asked);
await product('1234565'); A(asked.includes('/product/01234565?'));
globalThis.fetch = async () => new Response('nope', { status: 404 }); A.equal(await product('16000275287'), null);
globalThis.fetch = async () => { throw new Error('down'); }; A.equal(await product('16000275287'), null);
globalThis.fetch = async () => new Response('<html>'); A.equal(await product('16000275287'), null);
globalThis.fetch = real; console.log('food ok');

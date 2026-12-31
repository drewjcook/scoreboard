/* A made-up person's Scoreboard: 14 months of lifting, food, sleep, weight and cardio, always ending today.
   Everything is invented here, on the page, and changes last until it is opened again. Only words typed or said into the
   microphone box go anywhere: to Claude, through this page, once whoever has it open has said yes. */
(() => {
  const DAY = 864e5, SPAN = 425, dice = (n) => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const d0 = new Date(Date.now() - 3 * 36e5), TODAY = Math.round(Date.UTC(d0.getFullYear(), d0.getMonth(), d0.getDate()) / DAY);   // the app's day ends at 3 am
  const key = (n) => new Date(n * DAY).toISOString().slice(0, 10), five = (x) => Math.round(x / 5) * 5, clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // calories, protein, carbs, saturated, unsaturated, what one serving is, its grams, its words
  const FOODS = [
    ['Oats and whey', 520, 38, 62, 3, 9, '1 bowl', 380, ['bowl', 'bowls']], ['Eggs', 72, 6, 0.4, 1.6, 2.8, '1 large egg', 50, ['egg', 'eggs']], ['Bagel with cream cheese', 390, 13, 56, 7, 5, '1 bagel', 140, ['bagel', 'bagels']], ['Greek yogurt and berries', 260, 24, 30, 2, 2, '1 bowl', 300, ['bowl', 'bowls']], ['Protein pancakes', 480, 36, 58, 3, 8, '1 plate', 260, ['plate', 'plates']], ['Breakfast burrito', 610, 31, 54, 11, 16, '1 burrito', 300, ['burrito', 'burritos']],
    ['Chicken burrito bowl', 720, 49, 72, 7, 17, '1 bowl', 520, ['bowl', 'bowls']], ['Chicken and rice', 640, 52, 70, 3, 9, '1 plate', 450, ['plate', 'plates']], ['Turkey sandwich', 460, 34, 46, 4, 9, '1 sandwich', 260, ['sandwich', 'sandwiches']], ['Tuna wrap', 480, 38, 42, 3, 13, '1 wrap', 270, ['wrap', 'wraps']], ['Chicken Caesar salad', 540, 44, 20, 7, 22, '1 bowl', 380, ['bowl', 'bowls']], ['Beef and broccoli', 610, 42, 58, 6, 14, '1 plate', 460, ['plate', 'plates']],
    ['Spaghetti and meat sauce', 780, 41, 96, 8, 16, '1 plate', 500, ['plate', 'plates']], ['Salmon, rice and greens', 690, 46, 60, 5, 22, '1 plate', 460, ['plate', 'plates']], ['Steak and potatoes', 820, 58, 62, 13, 21, '1 plate', 520, ['plate', 'plates']], ['Cheeseburger and fries', 980, 42, 88, 17, 32, '1 meal', 480, ['meal', 'meals']], ['Pepperoni pizza', 310, 13, 35, 6, 7, '1 slice', 115, ['slice', 'slices']], ['Chicken tacos', 210, 15, 19, 3, 5, '1 taco', 110, ['taco', 'tacos']], ['Pad thai', 840, 34, 108, 6, 22, '1 plate', 480, ['plate', 'plates']], ['Turkey chili', 520, 44, 48, 4, 10, '1 bowl', 450, ['bowl', 'bowls']], ['Stir-fried tofu and noodles', 650, 30, 82, 4, 18, '1 plate', 460, ['plate', 'plates']],
    ['Protein shake', 160, 30, 5, 1, 1.5, '1 shake', 350, ['shake', 'shakes']], ['Protein bar', 210, 20, 22, 3, 5, '1 bar', 60, ['bar', 'bars']], ['Banana', 105, 1.3, 27, 0.1, 0.2, '1 banana', 118, ['banana', 'bananas']], ['Apple and peanut butter', 290, 8, 32, 3, 12, '1 apple', 215, ['apple', 'apples']], ['Trail mix', 260, 7, 24, 3, 13, '1 handful', 50, ['handful', 'handfuls']], ['Cottage cheese', 180, 25, 9, 3, 2, '1 cup', 220, ['cup', 'cups']], ['Rice', 205, 4, 45, 0.1, 0.4, '1 cup', 158, ['cup', 'cups']], ['Ice cream', 280, 5, 32, 9, 5, '1 bowl', 130, ['bowl', 'bowls']], ['Beer', 150, 1.6, 13, 0, 0, '1 can', 355, ['can', 'cans']], ['Latte', 190, 12, 18, 5, 3, '1 cup', 355, ['cup', 'cups']]
  ].map(([n, c, p, k, s, u, sv, g, un]) => ({ n, c, p, k, s, u, sv, g, un }));
  // fiber, sugar, and milligrams of sodium
  const MORE = {'Oats and whey': [9, 12, 180], 'Eggs': [0, 0.2, 71], 'Bagel with cream cheese': [3, 8, 640], 'Greek yogurt and berries': [4, 18, 95], 'Protein pancakes': [5, 10, 620], 'Breakfast burrito': [5, 4, 1180], 'Chicken burrito bowl': [12, 6, 1650], 'Chicken and rice': [3, 2, 780], 'Turkey sandwich': [4, 6, 1240], 'Tuna wrap': [4, 4, 860], 'Chicken Caesar salad': [5, 4, 1080], 'Beef and broccoli': [6, 11, 1420], 'Spaghetti and meat sauce': [8, 14, 1190], 'Salmon, rice and greens': [5, 3, 620], 'Steak and potatoes': [6, 4, 890], 'Cheeseburger and fries': [6, 11, 1510], 'Pepperoni pizza': [2, 4, 760], 'Chicken tacos': [3, 2, 430], 'Pad thai': [5, 19, 1680], 'Turkey chili': [13, 9, 1020], 'Stir-fried tofu and noodles': [7, 10, 1340], 'Protein shake': [1, 2, 210], 'Protein bar': [6, 3, 190], 'Banana': [3.1, 14, 1], 'Apple and peanut butter': [7, 22, 150], 'Trail mix': [3, 14, 90], 'Cottage cheese': [0, 7, 700], 'Rice': [0.6, 0.1, 2], 'Ice cream': [1, 28, 110], 'Beer': [0, 0, 14], 'Latte': [0, 17, 150]};
  FOODS.forEach((x) => { [x.fi, x.su, x.na] = MORE[x.n]; });
  // what some of them are made of: name, how much, unit, its grams, grams in a cup, calories, protein, carbs, saturated, unsaturated, fiber, sugar, sodium
  const PIECE = {
    'Chicken': [5, 'oz', 142, 140, 235, 44, 0, 1.4, 3.6, 0, 0, 480], 'White rice': [1, 'cup', 158, 158, 205, 4, 45, 0.1, 0.3, 0.6, 0.1, 2], 'Black beans': [0.5, 'cup', 86, 172, 114, 7.6, 20, 0.1, 0.4, 7.5, 0.3, 200], 'Cheese': [1, 'oz', 28, 113, 113, 7, 0.4, 5.4, 3.4, 0, 0.1, 180], 'Sour cream': [2, 'tbsp', 30, 240, 60, 0.7, 1.4, 3, 2, 0, 1, 15], 'Salsa': [0.25, 'cup', 64, 256, 18, 1, 4, 0, 0.1, 1.2, 2.5, 430], 'Broccoli': [1, 'cup', 91, 91, 31, 2.6, 6, 0, 0.3, 2.4, 1.5, 30],
    'Olive oil': [2, 'tsp', 9, 216, 80, 0, 0, 1.2, 7.8, 0, 0, 0], 'Salmon': [5, 'oz', 142, 0, 295, 31, 0, 3.6, 14, 0, 0, 90], 'Bread': [2, 'slice', 64, 0, 165, 7, 30, 0.4, 1.6, 3, 4, 300, 'slices'], 'Turkey': [4, 'oz', 113, 0, 120, 21, 3, 0.5, 1.5, 0, 1, 900], 'Mayo': [1, 'tbsp', 14, 220, 94, 0.1, 0.1, 1.6, 8.7, 0, 0.1, 88], 'Lettuce and tomato': [0.5, 'cup', 60, 120, 11, 0.6, 2.3, 0, 0.1, 0.8, 1.4, 5], 'Eggs': [2, 'egg', 100, 0, 144, 12.6, 0.8, 3.2, 5.4, 0, 0.4, 142, 'eggs'], 'Tortilla': [1, 'tortilla', 60, 0, 180, 4.8, 30, 1.2, 3.2, 1.6, 1, 440, 'tortillas'],
    'Oats': [0.75, 'cup', 61, 81, 230, 8, 41, 0.8, 3.4, 6, 0.8, 4], 'Whey': [1, 'scoop', 32, 0, 120, 24, 3, 0.8, 0.7, 0.6, 1.5, 130, 'scoops'], 'Avocado': [0.5, 'avocado', 68, 150, 109, 1.4, 5.8, 1.5, 8, 4.6, 0.2, 5, 'avocados'], 'Butter': [1, 'tbsp', 14, 227, 102, 0.1, 0, 7.3, 4, 0, 0, 91], 'Bacon': [2, 'slice', 16, 0, 86, 6, 0.2, 2.2, 4, 0, 0, 270, 'slices'], 'Honey': [1, 'tbsp', 21, 340, 64, 0.1, 17, 0, 0, 0, 17, 1], 'Banana': [1, 'banana', 118, 0, 105, 1.3, 27, 0.1, 0.2, 3.1, 14, 1, 'bananas'], 'Peanut butter': [2, 'tbsp', 32, 256, 190, 7, 7, 3, 13, 2, 3, 140], 'Hot sauce': [1, 'tsp', 5, 240, 1, 0, 0.1, 0, 0, 0, 0.1, 120], 'Guacamole': [0.25, 'cup', 58, 232, 90, 1.2, 5, 1.2, 6.8, 3.6, 0.5, 210]
  };
  const MADE = { 'Chicken burrito bowl': ['Chicken', 'White rice', 'Black beans', 'Cheese', 'Salsa', 'Sour cream'], 'Chicken and rice': ['Chicken', 'White rice', 'Broccoli', 'Olive oil'], 'Salmon, rice and greens': ['Salmon', 'White rice', 'Broccoli', 'Olive oil'], 'Turkey sandwich': ['Bread', 'Turkey', 'Cheese', 'Mayo', 'Lettuce and tomato'], 'Breakfast burrito': ['Tortilla', 'Eggs', 'Cheese', 'Bacon', 'Salsa'], 'Oats and whey': ['Oats', 'Whey', 'Banana', 'Peanut butter'] };
  const NUMS = ['calories', 'protein', 'carbs', 'saturated', 'unsaturated', 'fiber', 'sugar', 'sodium'], piece = (n) => { const [amount, unit, grams, cup, ...x] = PIECE[n]; return { name: n, amount, unit, units: x[8] || unit, grams, cup, ...Object.fromEntries(NUMS.map((f, i) => [f, x[i]])) }; }, partsOf = (n) => (MADE[n] || []).map(piece);
  // saved with what's in it, the way the app keeps it, and adding up to the food's own numbers
  FOODS.forEach((x) => {
    const L = partsOf(x.n), keys = ['c', 'p', 'k', 's', 'u', 'fi', 'su', 'na'], by = keys.map((f, i) => x[f] / (L.reduce((a, q) => a + q[NUMS[i]], 0) || 1)), CUP = { cup: 1, tbsp: 16, tsp: 48 }; if (!L.length) return;
    x.mix = L.map((q) => ({ n: q.name, ...Object.fromEntries(keys.map((f, i) => [f, Math.round(q[NUMS[i]] * by[i] * 100) / 100])), g: q.grams, ...(q.cup ? { cup: q.cup } : {}), ...(CUP[q.unit] || q.unit === 'oz' ? { by: q.unit } : { un: [q.unit, q.units], ct: q.amount, by: 'x' }), q: 1 }));
  });
  // eaten once in a while, which is what makes a food list long after a year
  const ODD = [
    ['Shrimp fried rice', 760, 34, 98, 4, 18, 'plate', 460], ['Lasagna', 690, 38, 58, 15, 16, 'piece', 380], ['Pulled pork sandwich', 720, 44, 64, 10, 18, 'sandwich', 330], ['Chicken noodle soup', 320, 28, 34, 2, 6, 'bowl', 480], ['Grilled cheese', 480, 19, 38, 15, 11, 'sandwich', 170], ['Veggie omelet', 390, 26, 9, 10, 17, 'omelet', 240], ['French toast', 540, 20, 72, 7, 12, 'plate', 260], ['Chicken quesadilla', 620, 38, 46, 14, 16, 'quesadilla', 270],
    ['Beef chili', 560, 41, 42, 9, 14, 'bowl', 450], ['Fish and chips', 890, 38, 86, 9, 34, 'plate', 460], ['Falafel wrap', 590, 19, 72, 4, 20, 'wrap', 320], ['Chicken tikka masala', 740, 45, 70, 11, 18, 'plate', 520], ['Ramen', 680, 30, 82, 8, 16, 'bowl', 620], ['Sushi roll', 340, 13, 52, 1.5, 6, 'roll', 210], ['Poke bowl', 610, 38, 74, 3, 12, 'bowl', 460], ['Gyro', 640, 33, 52, 11, 18, 'gyro', 320],
    ['Chicken wings', 96, 8.5, 0.5, 1.9, 4.3, 'wing', 34], ['Mac and cheese', 510, 20, 56, 13, 9, 'bowl', 300], ['Meatball sub', 820, 40, 82, 14, 20, 'sub', 380], ['Pork chop and beans', 560, 50, 32, 7, 16, 'plate', 400], ['Roast chicken and vegetables', 520, 51, 28, 5, 15, 'plate', 440], ['Turkey burger', 540, 38, 42, 6, 18, 'burger', 260], ['Cobb salad', 610, 43, 14, 12, 27, 'bowl', 400], ['Shakshuka', 420, 23, 30, 7, 17, 'plate', 380],
    ['Avocado toast', 350, 12, 34, 4, 15, 'slice', 170], ['Granola', 290, 8, 40, 2, 9, 'bowl', 65], ['Chocolate milk', 210, 9, 29, 5, 3, 'glass', 250], ['Beef jerky', 90, 13, 5, 0.7, 1.2, 'bag', 28], ['Almonds', 165, 6, 6, 1.1, 12, 'handful', 28], ['Hummus and carrots', 220, 7, 26, 1.5, 9, 'plate', 180], ['Popcorn', 180, 3, 21, 2, 7, 'bowl', 35], ['Dark chocolate', 170, 2.4, 13, 7, 5, 'piece', 30],
    ['Orange', 62, 1.2, 15, 0, 0.1, 'orange', 131], ['Blueberry muffin', 420, 6, 59, 5, 13, 'muffin', 130], ['Birthday cake', 390, 4, 55, 8, 9, 'slice', 110], ['Rice cakes and honey', 150, 2, 34, 0.1, 0.4, 'plate', 40], ['String cheese', 80, 7, 1, 3.5, 2, 'stick', 28], ['Smoothie', 310, 14, 56, 1.5, 3, 'glass', 420], ['Chicken nuggets', 48, 2.6, 3, 0.6, 2.2, 'nugget', 16]
  ].map(([n, c, p, k, s, u, one, g]) => ({ n, c, p, k, s, u, fi: Math.round(k * 0.8) / 10, su: Math.round(k * 1.6) / 10, na: Math.round(c * 0.17) * 10, sv: '1 ' + one, g, un: [one, one + (/ch$/.test(one) ? 'es' : 's')] })), MEALS = ODD.slice(0, 24), BITES = ODD.slice(24);
  const F = (n) => FOODS.concat(ODD).find((x) => x.n === n), MORNING = [['Oats and whey', 5], ['Eggs', 4], ['Greek yogurt and berries', 3], ['Protein pancakes', 2], ['Bagel with cream cheese', 1.5], ['Breakfast burrito', 1.5]], NOON = [['Chicken burrito bowl', 4], ['Chicken and rice', 4], ['Turkey sandwich', 3], ['Tuna wrap', 2], ['Chicken Caesar salad', 2], ['Beef and broccoli', 1.5]], NIGHT = [['Spaghetti and meat sauce', 3], ['Salmon, rice and greens', 3], ['Steak and potatoes', 2.5], ['Turkey chili', 2.5], ['Chicken tacos', 2.5], ['Stir-fried tofu and noodles', 2], ['Pad thai', 1.5]], TREAT = [['Pepperoni pizza', 3], ['Cheeseburger and fries', 2.5]];

  // name, short name, muscle, kind, best single at the start, how much it grew by (a share), the heaviest reps and lightest reps aimed for, the smallest step up, first and last day it was done
  const PLAN = {
    'Chest and tri': [['Bench press', 'Bench', 'chest', 'load', 176, .27, 6, 9, 5], ['Incline dumbbell', 'Incline DB', 'chest', 'load', 66, .3, 8, 12, 5, 0, 190], ['Incline barbell', 'Incline', 'chest', 'load', 142, .2, 7, 10, 5, 191], ['Pec deck', 'Pec deck', 'chest', 'load', 165, .32, 9, 13, 5], ['Dips', 'Dips', 'chest', 'body', 212, .22, 6, 11, 5], ['Cable pushdown', 'Pushdown', 'tri', 'load', 78, .4, 9, 13, 5], ['Overhead extension', 'Overhead', 'tri', 'load', 62, .34, 9, 13, 5, 90]],
    'Back and bi': [['Pull-ups', 'Pull-ups', 'back', 'body', 200, .2, 5, 11, 5], ['Lat pulldown', 'Pulldown', 'back', 'load', 168, .22, 8, 11, 5], ['T-bar row', 'T-bar', 'back', 'load', 122, .36, 8, 11, 5], ['Wide cable row', 'Wide row', 'back', 'load', 150, .24, 9, 12, 5, 0, 240], ['Chest-supported row', 'Supported', 'back', 'load', 112, .2, 8, 11, 5, 241], ['Hammer curl', 'Hammer', 'bi', 'load', 46, .3, 8, 12, 5], ['Barbell curl', 'BB curl', 'bi', 'load', 84, .24, 8, 11, 5]],
    'Legs': [['Squat', 'Squat', 'legs', 'load', 225, .36, 5, 8, 5], ['Romanian deadlift', 'RDL', 'legs', 'load', 200, .38, 7, 10, 5], ['Leg press', 'Leg press', 'legs', 'load', 400, .36, 9, 12, 10], ['Leg extension', 'Extension', 'legs', 'load', 150, .3, 10, 13, 5], ['Leg curl', 'Leg curl', 'legs', 'load', 125, .27, 10, 13, 5], ['Calf raise', 'Calves', 'legs', 'load', 190, .3, 10, 14, 5]],
    'Shoulders and abs': [['Overhead press', 'Press', 'sh', 'load', 112, .24, 6, 9, 5], ['Lateral raise', 'Lateral', 'sh', 'load', 27, .42, 10, 15, 2.5], ['Rear delt fly', 'Rear delt', 'sh', 'load', 112, .3, 10, 14, 5], ['Landmine press', 'Landmine', 'sh', 'load', 96, .16, 8, 11, 5, 260], ['Cable crunch', 'Crunch', 'abs', 'load', 120, .34, 10, 14, 5], ['Hanging leg raise', 'Leg raise', 'abs', 'body', 214, .1, 8, 15, 5], ['Plank', 'Plank', 'abs', 'time', 55, 1.1]]
  };
  const MINE = ['Landmine press'];   // not in the app's own list, so it's an exercise this person added

  const CLIMB = [[0, 0], [.2, .36], [.42, .56], [.65, .6], [.8, .76], [1, 1]], climb = (x) => { const j = Math.max(1, CLIMB.findIndex((q) => x <= q[0])), [a, b] = [CLIMB[j - 1], CLIMB[j]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };

  // one person's log. strong: how their lifts compare; from: how many days back it starts
  const person = ({ seed, strong = 1, from = SPAN, start = 168, skip = .09 }) => {
    const r = dice(seed), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r()), pick = (L) => { let x = r() * L.reduce((a, q) => a + q[1], 0); return (L.find((q) => (x -= q[1]) < 0) || L[0])[0]; }, some = (p) => r() < p;
    const days = {}, works = {}, first = TODAY - from, trip = (i) => (i > 196 && i < 206) || (i > 318 && i < 323);   // ten days away, and four in bed with a cold
    const pace = (i) => (i < 180 ? .34 : i < 255 ? -.95 : i < 275 ? 0 : .33);   // pounds a week: slow gain, a cut, a pause, slow gain again
    let lb = start, water = 0; const pts = Object.fromEntries(Object.values(PLAN).flat().map((x) => [x[0], { w: 0 }]));
    for (let i = 0; i <= from; i++) {
      const n = first + i, k = key(n), dow = new Date(n * DAY).getUTCDay(), late = dow === 6 || dow === 0, d = days[k] = {}, today = n === TODAY, off = trip(i), full = i > from - 14;
      lb += pace(i) / 7; water = water * .55 + gauss() * .55;
      if (full || (!off && some(.82))) d.bw = Math.round((lb + water + gauss() * .25) * 10) / 10;
      // sleep: a watch most nights, by hand now and then
      if (full || some(.95)) {
        const bed = Math.round(clamp((late ? 25 : -42) + gauss() * 34, -120, 130) / 5) * 5, wake = Math.round(clamp((late ? 505 : 402) + gauss() * 24, 330, 590) / 5) * 5; d.bed = bed; d.wake = Math.max(wake, bed + 270);
        if (full || some(.93)) {
          const seg = []; let at = 0, c = 0; const all = d.wake - d.bed, put = (q, m) => { m = Math.min(Math.round(m), all - at); if (m > 0) { seg.push([q, m]); at += m; } };
          while (at < all) { put('c', 14 + r() * 16); put('d', Math.max(0, 38 - c * 11 + r() * 13)); if (some(.42)) put('a', 1 + r() * 5); put('c', 26 + r() * 22); put('r', 10 + c * 8 + r() * 13); c++; }
          d.st = Object.fromEntries('drcua'.split('').map((q) => [q, seg.filter((x) => x[0] === q).reduce((a, x) => a + x[1], 0)])); d.seg = seg.map((x) => x.join('')).join(''); d.src = 'watch';
        }
        if (full || some(.86)) d.five = clamp(Math.round(3.4 + ((d.wake - d.bed) / 60 - 7.2) * 1.1 + gauss() * .7), 1, 5);
      }
      // food: breakfast, lunch, dinner and a snack or two, with rice or a shake to get near the day's target
      if (!off && some(.94) || full) {
        const eat = [], add = (name, q = 1) => { const f = F(name), had = eat.find((e) => e.n === name); if (had) had.q += q; else { const { n: nm, c, p, k: carbs, s, u, fi, su, na, g } = f; eat.push({ n: nm, c, p, k: carbs, s, u, fi, su, na, g, q }); } }, sum = (f) => eat.reduce((a, e) => a + e[f] * e.q, 0), aim = 2680 + 500 * pace(i) + gauss() * 170 + (late ? 140 : 0);
        const am = pick(MORNING); add(am, am === 'Eggs' ? 3 : 1); if (am === 'Eggs') add('Bagel with cream cheese'); if (some(.35)) add('Latte');
        if (!today && some(.13)) { const o = MEALS[Math.floor(r() * MEALS.length)].n; add(o, o === 'Chicken wings' ? 8 : 1); } else add(pick(NOON)); if (today) { days[k] = { ...d, eat }; continue; }
        const pm = late && some(.4) ? pick(TREAT) : some(.13) ? MEALS[Math.floor(r() * MEALS.length)].n : pick(NIGHT); add(pm, pm === 'Chicken wings' ? 8 : pm === 'Pepperoni pizza' || pm === 'Chicken tacos' ? 3 : 1); if (late && some(.35)) add('Beer', some(.5) ? 2 : 1);
        if (some(.2)) { const o = BITES[Math.floor(r() * BITES.length)].n; add(o, o === 'Chicken nuggets' ? 6 : 1); }
        ['Protein shake', 'Banana', 'Protein bar', 'Cottage cheese', 'Apple and peanut butter', 'Trail mix'].sort(() => r() - .5).forEach((s) => { if (sum('c') < aim - 240) add(s); });
        if (sum('p') < 140) add('Protein shake'); const gap = aim - sum('c'); if (gap > 90) add('Rice', Math.round(gap / 205 * 2) / 2);
        d.eat = eat;
      }
      if (today || off) continue;
      // cardio: a run or the bike midweek, a hike some weekends
      const move = (kind, min, dist) => { d.cardio = (d.cardio || []).concat({ id: 'c' + i + (d.cardio || []).length, k: kind, min: Math.round(min), ...(dist ? { d: Math.round(dist * 10) / 10 } : {}) }); }, fit = i / from;
      if (dow === 3 && some(.75)) { const m = 24 + r() * 14; move('Run', m, m / (10.6 - fit * 1.6 + gauss() * .25)); }
      if (dow === 6 && some(.45)) { const m = 55 + r() * 60; if (some(.5)) move('Hike', m, m / 21); else move('Bike', m, m * .235); }
      if ((dow === 1 || dow === 5) && some(.28)) { const m = 12 + r() * 10; move('Stairs', m, Math.round(m * 4.6)); }
      // lifting: Monday, Tuesday, Thursday, Friday, and a weekend day now and then for one that was missed
      const names = Object.keys(PLAN), slot = { 1: 0, 2: 1, 4: 2, 5: 3 }[dow]; let name = slot === undefined || some(skip) ? null : names[slot];
      if (!name && dow === 0 && some(.22)) { const done = new Set(Object.values(works).filter((w) => w.date > key(n - 6)).map((w) => w.name)); name = names.find((x) => !done.has(x)) || null; }
      if (!name) continue;
      const hours = d.st ? (d.st.d + d.st.r + d.st.c) / 60 : d.wake ? (d.wake - d.bed) / 60 : 7, ate = days[key(n - 1)] && days[key(n - 1)].eat, p = ate ? ate.reduce((a, e) => a + e.p * e.q, 0) : 150;
      const form = 1 + (hours - 7.1) * .016 + (p - 160) * .00018 + gauss() * .007, back = i > 205 && i < 220 ? .97 : i > 322 && i < 332 ? .965 : 1, ex = [];
      PLAN[name].forEach(([nm, t, m, kind, one, up, lo, hi, step, a = 0, z = from], j) => {
        if (i < a || i > z || (j > 2 && some(.12))) return;
        const g = climb(i / from), lean = pace(i) < 0 ? .99 : 1, best = (one * (kind === 'body' ? 1 : strong)) * (1 + up * g) * form * back * lean * (1 + gauss() * .008), sets = [], T = pts[nm];
        if (kind === 'time') { const sec = Math.round(best / 5) * 5; [1, .9, .8].forEach((q) => sets.push({ w: 0, r: Math.round(sec * q / 5) * 5, l: null, warm: false, d: [], t: 0 })); ex.push({ n: nm, t, m, kind, sets }); return; }
        const body = kind === 'body' ? lb : 0, repsAt = (w, l) => Math.round(30 * (best / (body + w) - 1) - l);
        if (!T.w && !body) T.w = Math.round(best / (1 + (lo + 2) / 30) / step) * step;
        while (repsAt(T.w + step, 1) >= lo && repsAt(T.w, 1) > hi) T.w += step;
        while (T.w > 0 && repsAt(T.w, 0) < lo - 2) T.w -= step;
        const count = j < 2 ? 4 : 3;
        if (j === 0 && !body) [[.45, 10], [.7, 5]].forEach(([q, reps]) => sets.push({ w: five(T.w * q), r: reps, l: null, warm: true, d: [], t: 0 }));
        for (let s = 0; s < count; s++) { const l = s === count - 1 && some(.5) ? 0 : some(.6) ? 1 : 2, reps = clamp(repsAt(T.w, l) - (s > 1 ? 1 : 0) - (s > 2 ? 1 : 0), 3, 20); sets.push({ w: T.w, r: reps, l, warm: false, d: s === count - 1 && !body && j > 3 && some(.4) ? [{ w: Math.max(step, Math.round(T.w * .7 / step) * step), r: clamp(reps - 1 + Math.round(r() * 3), 5, 15) }] : [], t: 0 }); }
        ex.push({ n: nm, t, m, kind, sets });
      });
      const at = n * DAY + (17.4 + r() * 1.6) * 36e5 + new Date().getTimezoneOffset() * 6e4, id = k + '-d' + i;
      works[id] = { id, date: k, name, start: at, end: at + (52 + r() * 26) * 6e4, done: true, upd: at, cur: 0, rest: null, ex };
    }
    return { days, works };
  };

  const me = person({ seed: 20 }), app = { goal: 170, dur: 150, aim: 'gain', dishes: [{ n: 'Blue bowl', w: 6.5, v: 2.5 }, { n: 'Dinner plate', w: 10.5 }, { n: 'Lunch box', v: 3 }], you: { want: 'muscle', days: 4, work: 'sit' }, meals: FOODS.concat(ODD.filter((f) => Object.values(me.days).some((d) => (d.eat || []).some((e) => e.n === f.n)))), custom: MINE.map((n) => ({ n, t: 'Landmine', m: 'sh', kind: 'load', w: 45, r: 10 })) };
  const docs = new Map([['app/main', app], ...Object.entries(me.days).filter(([, d]) => Object.keys(d).length).map(([k, d]) => ['days/' + k, d]), ...Object.values(me.works).map((w) => ['works/' + w.id, w])]), ver = new Map([...docs.keys()].map((p) => [p, 1]));
  let v = 1, left = 8.15, model = 'claude-sonnet-5-6', sam = null;
  let pals = [{ slug: 'demosamaaa', name: 'Sam', share: true, mine: true, theirs: true }, { slug: 'demojordan', name: 'Jordan', share: false, mine: false, theirs: false }];
  const hello = () => ({ set: true, in: true, guest: false, key: 'demo', model, models: [{ id: 'claude-sonnet-5-6', name: 'Sonnet 5.6' }, { id: 'claude-haiku-5-5', name: 'Haiku 5.5' }], cost: 1.62, left, split: { me: 1.31, friends: pals.filter((f) => f.share).map((f) => ({ name: f.name, cost: .31 })), gone: 0, before: 0 } });
  const list = () => ({ me: 'Alex', friends: pals.map((f) => ({ ...f, url: 'https://example.com/' + f.slug + '/' })), left: [] });
  // what Sam agreed to share, the way the real server cuts it down: no food names, no times
  const shared = () => { if (!sam) { const o = person({ seed: 77, strong: .82, from: 300, start: 151, skip: .16 }); Object.values(o.days).forEach((d) => { delete d.cardio; delete d.five; delete d.seg; if (d.st) { delete d.bed; delete d.wake; } else if (d.wake !== undefined) { d.wake -= d.bed; d.bed = 0; } if (d.eat) { const s = { q: 1 }; ['c', 'p', 'k', 's', 'u'].forEach((f) => { s[f] = d.eat.reduce((a, e) => a + e[f] * e.q, 0); }); d.eat = [s]; } }); sam = o; } return sam; };
  const words = (t) => t.toLowerCase().replace(/[^a-z ]/g, ' ').split(/ +/).filter((w) => w.length > 2).map((w) => w.replace(/s$/, ''));
  const guess = (text) => { const W = words(text), hit = FOODS.concat(ODD).map((f) => { const own = words(f.n); return [f, own.filter((w) => W.includes(w)).length / own.length]; }).sort((a, b) => b[1] - a[1])[0], many = +(text.match(/\b\d+(\.\d+)?\b/) || [1])[0]; return hit[1] > 0 ? { f: hit[0], many: clamp(many, .5, 20) } : null; };

  const answer = (path, post, b) => {
    const ok = (x) => [200, x], no = (s, say) => [s, { error: 'demo', say }];
    if (path.startsWith('pull')) { const since = +path.split('since=')[1] || 0; return ok({ v, docs: [...ver].filter(([, n]) => n > since).map(([p]) => [p, docs.has(p) ? docs.get(p) : null]), sleep: { at: Date.now() - 4e6, n: 3, nights: {} } }); }
    if (path === 'push') { const was = v; b.docs.forEach((q) => { if (q.gone) docs.delete(q.p); else if (q.all) docs.set(q.p, q.all); else { const next = { ...(docs.get(q.p) || {}), ...q.set }; (q.cut || []).forEach((f) => delete next[f]); docs.set(q.p, next); } ver.set(q.p, ++v); }); return ok({ from: was, v }); }
    if (path === 'hello') return ok(hello());
    if (path === 'key') return no(400, 'This is a demo. Don\u2019t put a real key in it.');
    if (path === 'credit') { left = +b.left || 0; return ok(hello()); }
    if (path === 'model') { model = b.model; return ok(hello()); }
    if (path === 'leave') return ok({ ok: true });
    if (path === 'sleep-link') return ok({ url: 'https://example.com/this-is-a-demo' });
    if (path === 'lock') return no(503, 'This demo can\u2019t make a widget. The real app can.');
    if (path === 'friends') {
      if (post) { const f = pals.find((x) => x.slug === b.slug); if (!f && b.name) pals = pals.concat({ slug: 'demo' + pals.length, name: String(b.name).slice(0, 24), share: false, mine: false, theirs: false }); else if (f && b.gone) pals = pals.filter((x) => x !== f); else if (f) { if (typeof b.share === 'boolean') f.share = b.share; if (typeof b.swap === 'boolean') { f.mine = b.swap; if (!b.swap) f.theirs = false; } } }
      return ok(list());
    }
    if (path.startsWith('trends')) return ok(shared());
    if (path === 'food' || path === 'photo') {
      const said = String(b.text || ''), g = guess(said); if (!g) return no(503, path === 'photo' ? (said ? 'This demo can\u2019t look at photos, and it only knows a few foods. Try \u201c2 chicken tacos\u201d.' : 'This demo can\u2019t look at photos. The real app can.') : 'This demo only knows a few foods. Try \u201c2 chicken tacos\u201d.');
      const { f, many } = g; return ok({ got: { kind: 'food', name: f.n, calories: f.c, protein: f.p, carbs: f.k, saturated: f.s, unsaturated: f.u, fiber: f.fi, sugar: f.su, sodium: f.na, serving: f.sv, unit: f.un[0], units: f.un[1], grams: f.g, count: many, measure: '', source: '', ...(b.parts ? { parts: partsOf(f.n) } : {}) } });
    }
    if (path === 'amounts') return no(503, 'This demo can\u2019t look at photos. The real app can.');
    if (path === 'part') {   // Claude works out anything in the real app
      const w = flat(b.text).split(' ').map(stem), n = Object.keys(PIECE).find((k) => flat(k).split(' ').map(stem).every((x) => w.includes(x)));
      return n ? ok({ got: piece(n) }) : no(503, 'This demo only knows a few ingredients. Try avocado.');
    }
    return no(503, 'That doesn\u2019t work in this demo. The real app can.');
  };
  // The microphone. Claude answers through this page where it can, after the page has asked. Otherwise a few plain rules do:
  // they know the names in the log and simple ways of saying numbers
  let claude = null;
  const asked = window.claude && window.claude.use ? window.claude.use('sample').then((x) => { claude = x; }, () => {}) : Promise.resolve();
  const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50 };
  const PLAY = ['Pickleball', 'Basketball', 'Tennis', 'Soccer', 'Volleyball', 'Golf', 'Yoga', 'Boxing', 'Dancing', 'Football', 'Racquetball', 'Skating'];
  const ALSO = { 'Bench press': 'bench', 'Cable pushdown': 'pushdown', 'Overhead press': 'overhead', 'Lateral raise': 'lateral', 'Romanian deadlift': 'rdl', 'Lat pulldown': 'pulldown', 'Calf raise': 'calves', Run: 'ran', Bike: 'biked', Walk: 'walked', Swim: 'swam', Hike: 'hiked' };
  const flat = (x) => String(x).toLowerCase().replace(/['\u2019]/g, '').replace(/[^a-z0-9.]+/g, ' ').replace(/\.(?!\d)/g, ' ').replace(/ +/g, ' ').trim();
  const stem = (w) => (w.length > 3 ? w.replace(/(es|s)$/, '') : w);
  const setsIn = (seg, pre) => {
    const s = seg.replace(/(\d)s\b/g, '$1'), of = s.match(/(\d+) sets of (\d+)/), many = s.match(/(\d+) sets/) || pre.match(/(\d+) sets?(?: of)? $/);
    const by = s.match(/(\d+(?:\.\d+)?) (?:lbs? |pounds? )?(?:for|x|by|times) ((?:\d+ (?:and )?)+)(twice)?/), lb = s.match(/(?:at|with) (\d+(?:\.\d+)?)/);
    let reps = of ? Array(clamp(+of[1], 1, 12)).fill(+of[2]) : by ? by[2].match(/\d+/g).map(Number) : Array(many ? clamp(+many[1], 1, 12) : 1).fill(null);
    if (by && by[3]) reps = reps.concat(reps); else if (many && reps.length === 1) reps = Array(clamp(+many[1], 1, 12)).fill(reps[0]);
    return reps.slice(0, 12).map((r) => ({ lb: by ? +by[1] : lb ? +lb[1] : null, reps: r, seconds: null, as: '' }));
  };
  const moved = (n, seg, pre) => {
    const m = seg.match(/([\d.]+) min/) || pre.match(/([\d.]+) min\w*(?: of)? $/), h = seg.match(/([\d.]+) hour/), d = seg.match(/([\d.]+) (?:miles?|mi|floors?|yards?|meters?)\b/);
    return { do: 'cardio', name: n, minutes: m ? +m[1] : h ? +h[1] * 60 : null, distance: d ? +d[1] : null };
  };
  const ate = (f, pre) => { const m = pre.match(/([\d.]+)(?: \w+ of)? $/), many = m ? clamp(+m[1], .5, 20) : 1; return { do: 'food', name: f.n, serving: f.sv, unit: f.un[0], units: f.un[1], grams: f.g, count: many, calories: f.c, protein: f.p, carbs: f.k, saturated: f.s, unsaturated: f.u, fiber: f.fi, sugar: f.su, sodium: f.na, source: '' }; };
  const simple = (b) => {
    const T = ' ' + flat(b.text).replace(/half an hour/g, '30 minutes').replace(/hour and a half/g, '90 minutes').replace(/\ban hour/g, '60 minutes').split(' ').map((w) => NUM[w] || w).join(' ') + ' ', at = [];
    const find = (name, put) => [name, ALSO[name]].filter(Boolean).forEach((q) => {
      const W = flat(q).split(' ').filter(Boolean).map((w) => stem(w).replace('.', '\\.')); if (!W.length) return;
      const m = T.match(new RegExp('\\b' + W.join('\\w* ') + '\\w*')); if (m) at.push({ i: m.index, e: m.index + m[0].length, put });
    });
    b.lifts.forEach((n) => find(n, (seg, pre) => ({ do: 'lift', name: n, muscle: '', kind: '', sets: setsIn(seg, pre) })));
    b.moves.map((m) => m[0]).concat(PLAY).forEach((n) => find(n, (seg, pre) => moved(n, seg, pre)));
    b.foods.forEach(([n]) => find(n, (seg, pre) => ({ do: 'food', saved: n, count: ate({ un: [] }, pre).count })));
    FOODS.concat(ODD).forEach((f) => find(f.n, (seg, pre) => ate(f, pre)));
    at.sort((x, y) => x.i - y.i || y.e - x.e);
    const L = at.reduce((a, x) => (a.length && x.i < a[a.length - 1].e ? a : a.concat(x)), []), day = / yesterday /.test(T) && b.day === b.now ? { day: key(TODAY - 1) } : {};
    return { items: L.map((x, k) => ({ ...x.put(T.slice(x.e, L[k + 1] ? L[k + 1].i : T.length), T.slice(L[k - 1] ? L[k - 1].e : 0, x.i)), ...day })), workout: '', left: '' };
  };
  const hear = async (b) => {
    if (!claude) await Promise.race([asked, new Promise((f) => setTimeout(f, 2500))]);
    if (claude) try { return [200, { got: await window.ASK.said({ ...b, send: async (text) => (await claude(text)).text }) }]; }
    catch (e) { if (e && e.code === 'rate_limited') return [429, { error: 'busy', say: 'Claude is busy right now. Try again in a minute.' }]; if (e && e.code === 'not_granted') claude = null; }
    return [200, { got: simple(b) }];
  };
  const real = window.fetch.bind(window);
  window.fetch = async (u, o = {}) => {
    const path = String(u.url || u); if (!path.startsWith('/api/')) return real(u, o);
    await new Promise((f) => setTimeout(f, path === '/api/food' || path === '/api/photo' || path === '/api/part' || path === '/api/say' ? 1100 : 40));
    const [status, x] = path === '/api/say' ? await hear(JSON.parse(o.body)) : answer(path.slice(5), o.method === 'POST', o.body ? JSON.parse(o.body) : {});
    return new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json' } });
  };
  // each visit starts from the made-up log again
  try { Object.keys(localStorage).filter((k) => k.startsWith('scoreboard')).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* nothing is kept here then */ }
  window.DEMO = { me, person };
})();

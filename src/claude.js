/* Everything Scoreboard asks Claude. The questions are written here, on the server, so the key can only
   ever be used for the log. Prices are dollars per million tokens (December 2026), for the cost shown in the app. */
export const MODELS = {
  'claude-sonnet-5-6': { name: 'Sonnet 5.6', in: 2, out: 10 },
  'claude-haiku-5-5': { name: 'Haiku 5.5', in: 0.1, out: 0.5 }
};
export const FIRST = 'claude-sonnet-5-6', FRIENDS = 'claude-haiku-5-5';   // what you start with, and what a friend on your key always gets: a twentieth of the price
export const cost = ({ model, i, o, w }) => { const m = MODELS[model]; return (m ? i / 1e6 * m.in + o / 1e6 * m.out : 0) + w * 0.01; };   // in dollars. A web search is a cent
export class Trouble extends Error { constructor(code, say) { super(say); this.code = code; } }

const HOME = 'https://api.anthropic.com', SEARCH = { type: 'web_search_20250305', name: 'web_search', max_uses: 2 };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// what went wrong, in words that say what to do about it
const trouble = (status, message) => {
  const m = String(message || '');
  if (/credit balance|billing|purchase credits/i.test(m) || status === 402) return new Trouble('credit', 'The key works, but the account has no credit. Add $5 under Billing on platform.claude.com.');
  if (status === 401) return new Trouble('key', 'Claude didn\u2019t accept that key. Copy it again, or make a new one.');
  if (status === 403) return new Trouble('key', 'That key isn\u2019t allowed to use this. Make a new one in the Default workspace.');
  if (status === 404) return new Trouble('model', 'Claude doesn\u2019t offer that model to this key.');
  if (status === 429) return new Trouble('busy', 'Claude says that\u2019s too many requests at once. Try again in a minute.');
  if (status >= 500) return new Trouble('busy', 'Claude is busy right now. Try again in a minute.');
  return new Trouble('refused', 'Claude couldn\u2019t take that: ' + m.slice(0, 160));
};

async function send({ key, home }, body) {
  let last;
  for (let i = 0; i < 3; i++) {
    let r;
    try { r = await fetch((home || HOME) + '/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2026-10-21' }, body: JSON.stringify(body), signal: AbortSignal.timeout(90000) }); } catch (e) { throw new Trouble('busy', 'Claude didn\u2019t answer. Try again in a minute.'); }
    const got = await r.json().catch(() => null);
    if (r.ok && got) return got;
    const said = got && got.error && got.error.message;
    last = trouble(r.status, said);
    if (r.status === 400 && body.output_config && /effort|output_config/i.test(said)) { body = { ...body }; delete body.output_config; continue; }
    if (r.status === 400 && body.tools && /web.?search|tool/i.test(said)) { body = { ...body }; delete body.tools; continue; }   // search can be switched off for an account: estimate without it
    if (r.status === 429 || r.status >= 500) { if (i < 2) await wait(900 * (i + 1)); continue; }
    break;
  }
  throw last;
}

// the last complete { } or [ ] in what Claude wrote
export const pick = (text) => {
  let found = null;
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '{' && text[i] !== '[') continue;
    let deep = 0, str = false, j = i;
    for (; j < text.length; j++) {
      const c = text[j];
      if (str) { if (c === '\\') j++; else if (c === '"') str = false; continue; }
      if (c === '"') str = true; else if (c === '{' || c === '[') deep++; else if ((c === '}' || c === ']') && --deep === 0) break;
    }
    if (j >= text.length) continue;
    try { const v = JSON.parse(text.slice(i, j + 1)); if (v && typeof v === 'object') { found = v; i = j; } } catch (e) { /* not JSON from here */ }
  }
  return found;
};

async function ask({ key, home, model, log }, content, { effort = 'medium', search = false } = {}) {
  const used = { model, i: 0, o: 0, w: 0 };
  try {
    for (let again = 0; again < 2; again++) {
      const messages = [{ role: 'user', content }];
      let r;
      for (let turn = 0; turn < 4; turn++) {   // a long search can pause; sending the answer so far carries on with it
        r = await send({ key, home }, { model, max_tokens: 8000, messages, output_config: { effort }, ...(search ? { tools: [SEARCH] } : {}) });
        const u = r.usage || {};
        used.i += (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0); used.o += u.output_tokens || 0; used.w += (u.server_tool_use && u.server_tool_use.web_search_requests) || 0;
        if (r.stop_reason !== 'pause_turn') break;
        messages.splice(1, messages.length, { role: 'assistant', content: r.content });
      }
      const got = pick((r.content || []).filter((b) => b.type === 'text').map((b) => b.text).join(''));
      if (got) return got;
    }
  } finally { log(used); }
  throw new Trouble('odd', 'Claude\u2019s answer didn\u2019t make sense. Try again.');
}

export const check = async ({ key, home, model, log }) => {
  const r = await send({ key, home }, { model, max_tokens: 1000, output_config: { effort: 'low' }, messages: [{ role: 'user', content: 'Reply with the word ok.' }] });
  log({ model, i: (r.usage && r.usage.input_tokens) || 0, o: (r.usage && r.usage.output_tokens) || 0, w: 0 });
};

const NUMBERS = '"calories": number, "protein": grams, "carbs": grams of total carbohydrate, "saturated": grams of saturated fat, "unsaturated": grams of all other fat, "fiber": grams, "sugar": grams of total sugar, "sodium": milligrams';
const AMOUNT = '"serving": what one serving is, in a few words, "unit": one plain word for a serving, "units": its plural, "grams": the weight of one serving in grams (for a drink, its volume in ml), "drink": true or false, "count": how many of those servings they had';
const SENSE = 'All the nutrition numbers are for ONE serving, and they have to agree with each other: about 4 calories a gram for protein and carbs, 9 for fat. Weights are for the food as eaten, so cooked meat, rice and pasta weigh what they weigh cooked. Count the oil, butter, sauce and dressing the food is normally made with.';
// what a food is made of, one line each, so one can be taken out or changed. A phone that hasn't updated doesn't ask for it, and gets the question it always did
const PART = '"name": a short name, 24 characters at most, "amount": number, "unit": "oz", "g", "cup", "tbsp", "tsp", "fl oz", "ml", or one plain word for something counted, like "egg" or "slice", "units": its plural, "grams": what that amount weighs (ml for a drink), "cup": the grams in one cup of it if people measure it by the cup or spoon, else 0, ' + NUMBERS;
const PARTS = '"parts": what ONE serving is made of, when it is made of two or more foods that someone might leave out or have more of: [{' + PART + '}], 12 at most, with the nutrition for that amount. Oil, butter, sauce and dressing are parts too. The parts add up to the numbers for one serving. For a single food, or something sold whole like a candy bar, use []';
// another go at an estimate. was: the last answer. note: how phones that haven't updated yet send a correction, in the name box
const fix = ({ note, was }) => (note ? '\nYour earlier estimate was ' + JSON.stringify(was || {}).slice(0, 3000) + '. They have now corrected it. In their words, it is: ' + JSON.stringify(note) + '. Take that as true. If it only gives the same food a different name, keep your numbers and use their name.' :
  was ? '\nYour earlier estimate was ' + JSON.stringify(was).slice(0, 3000) + '. They have changed what they wrote since. Change only what their words change and keep the rest, unless it is now a different food.' : '');
const PUBLISHED = 'If they name a restaurant, a chain or a packaged brand, look up the nutrition it publishes for that item, build the item from its published parts if you have to, and say which website it came from. Don\u2019t search for ordinary food.', SOURCE = '"source": the website\u2019s domain if you looked it up, else ""';

export const food = (o) => ask(o, [{ type: 'text', text:
'Estimate the nutrition in what someone ate, for their own food log. They wrote: ' + JSON.stringify(o.text) + '\n' +
'Choose the serving so the amount is easy to change. For food that comes in pieces it is one piece, and count is how many they had ("3 eggs" is 1 large egg, count 3). For food that is weighed or poured it is the amount they gave, or one normal portion ("6 oz chicken breast" is 6 oz, count 1). For a meal or several foods together it is all of it, added up, count 1.\n' + SENSE + '\n' +
PUBLISHED + '\n' +
'End with one JSON object and nothing after it: {"name": a short label in sentence case, 26 characters at most, ' + AMOUNT + ', "measure": "oz", "g", "ml" or "fl oz" if they gave the amount that way, else "", ' + NUMBERS + ', ' + SOURCE + (o.parts ? ', ' + PARTS : '') + '}. If it is not food or drink, reply {"name": ""}.' + fix(o) }], { search: true });

const picture = (image) => {
  if (!/^[A-Za-z0-9+/]{100,7000000}={0,2}$/.test(image)) throw new Trouble('photo', 'That photo couldn\u2019t be used. Take another.');
  return { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } };
};
// a bowl or plate they've measured, which is the best ruler a photo can have. dish: { n: what they call it, w: inches across, v: cups it holds }, with either one or both
const ruler = ({ n, w, v }) => 'The food is in or on a dish of theirs that they call ' + JSON.stringify(n) + '. They measured it: it is ' + [w && w + ' inches across the top (its longest side if it isn\u2019t round)', v && (w ? 'it ' : '') + 'holds ' + v + ' US cups when full to the brim'].filter(Boolean).join(', and ').replace(/^holds/, 'one that holds') + '. Take that as true and use it as your ruler: for the size of everything on it, and for how deep the food is, going by how far up the side it comes. ';
const TRUE = '. Take what they wrote as true, even where the photo looks different';

// words can come with a photo, for what it can't show. Without any, or a dish, or a food they've had before, this asks exactly what it always did
export const photo = (o) => {
  const said = o.text;
  return ask(o, [picture(o.image), { type: 'text', text:
'This photo was taken to log food in a personal nutrition tracker. ' + (said ? 'They wrote this about it: ' + JSON.stringify(said) + TRUE + ': what the food is, how much of it, what is in it, how it was cooked, and how much of it they ate. Work out the rest from the photo. ' + PUBLISHED + '\n' : '') + (o.known ? 'It shows a food they have logged before: ' + JSON.stringify(o.known) + '. Answer as food, for all of it that is in the photo, with count 1. ' : '') + (o.dish ? ruler(o.dish) : '') + 'Decide what it shows, trying these in order, and end with one JSON object and nothing after it.\n' +
'1. A nutrition facts label: {"kind": "label", "name": the product name if you can see it, else "", "serving": one serving as printed, like "2/3 cup (55 g)", "grams": the weight of one serving in grams (ml for a drink), "drink": true or false, ' + NUMBERS + '}. Use the column for one serving, not the whole package. Unsaturated is total fat minus saturated minus trans. Leave out fiber, sugar or sodium if the label doesn\u2019t say.' + (said ? ' Add "count": how many of those servings they had, or 1 if they didn\u2019t write it.' : '') + '\n' +
'2. A barcode with its digits readable: {"kind": "barcode", "digits": the digits printed under it}.\n' +
'3. Food, a drink, or the front of a package: {"kind": "food", "name": a short label in sentence case, 26 characters at most, "seen": each food you can see with its amount, 90 characters at most, like "chicken 5 oz, rice 1 cup, broccoli", ' + AMOUNT + ', ' + NUMBERS + (said ? ', ' + SOURCE : '') + (o.parts ? ', ' + PARTS : '') + '}. Work out each food\u2019s weight first, judging size from anything of known size in the picture (a dinner plate is about 27 cm across, a fork about 19 cm long), then its nutrition, then add them up. The serving is everything in the photo and count is 1, unless it is a few of the same thing: then it is one of them, and count is how many. ' + SENSE + '\n' +
(said ? 'If the photo doesn\u2019t show it clearly but their words say what it is, go by their words and answer as food.\n' : '') +
'4. Anything else, or too blurry to tell: {"kind": "none"}.' + fix(o) }], { search: !!said });
};

// how much there is today of each thing in a food they have often. parts: [{ i, name, amount, unit, grams }], as it usually is
export const amounts = (o) => ask(o, [picture(o.image), { type: 'text', text:
'This photo was taken to log food in a personal nutrition tracker. It shows ' + JSON.stringify(o.of || 'a food') + ', which they have often. What is in it is known. Only how much of each there is this time has to be worked out. These are the things in it, each with how much there usually is and what that weighs in grams: ' + JSON.stringify(o.parts) + '.\n' +
(o.text ? 'They wrote this about it: ' + JSON.stringify(o.text) + TRUE + '.\n' : '') + (o.dish ? ruler(o.dish) + '\n' : '') +
'First work out the scale' + (o.dish ? '' : ', from anything of known size in the picture (a dinner plate is about 27 cm across, a fork about 19 cm long)') + ', then how deep the food is, then how much of each thing there is, in the unit given for it. Go by the photo: the usual amounts only tell you the units and what is normal, so don\u2019t lean towards them when the photo shows more or less. What sits on top hides what is under it, so work out the bottom layer from how high the food comes and how wide the dish is there, less whatever is on top.\n' +
'Use null for anything you can\u2019t judge, because it is stirred in, covered or too small to see. Never guess it from the usual amount. Use 0 only for something that would be in plain sight and isn\u2019t there, or that they wrote they left out.\n' +
'End with one JSON object and nothing after it: {"parts": [{"i": its number, "amount": number or null}]}, with one for every line. If the photo shows some other food, or is too blurry to tell, reply {"parts": []}.' }]);

// one more thing in a food that's already there. of: that food's name, and what else is in it
export const part = (o) => ask(o, [{ type: 'text', text:
'Someone keeps a food log. They are adding an ingredient to ' + JSON.stringify(o.of || 'a food') + (o.has.length ? ', which already has ' + JSON.stringify(o.has) : '') + '. They wrote: ' + JSON.stringify(o.text) + '\n' +
'Estimate the nutrition in it. If they gave an amount, use exactly that amount and unit. If not, use what people normally put in. The numbers are for all of that amount and have to agree with each other: about 4 calories a gram for protein and carbs, 9 for fat. Weights are for the food as eaten.\n' +
'End with one JSON object and nothing after it: {' + PART + '}. If it is not food or drink, reply {"name": ""}.' }], { effort: 'low' });

export const gaps = (o) => ask(o, [{ type: 'text', text:
'Estimate what is missing for one serving of each of these foods. The numbers given are known; make the rest consistent with them (4 calories a gram for protein and carbs, 9 for fat, and no more fiber and sugar than carbs). Foods: ' + JSON.stringify(o.foods).slice(0, 8000) + '\nReply with JSON only, an array with one object per food: {"i": number, "carbs": grams, "saturated": grams of saturated fat, "unsaturated": grams of all other fat, "fiber": grams, "sugar": grams of total sugar, "sodium": milligrams}.' }]);

// what someone said they did, turned into lines they check before anything is logged.
// day: the day it's for. lifts, moves, foods, plans: the names already in their log. was: the last answer, as they've fixed it by hand since. off: lines they took out
const date = (key) => new Date(key + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) + ' ' + key;
export const said = (o) => ask(o, [{ type: 'text', text:
'Someone keeps a log of their lifting, cardio and food. They said this out loud, so a word may have been heard wrong: ' + JSON.stringify(o.text) + '\n' +
'It is for ' + date(o.day) + '. Today is ' + date(o.now) + '.\n' +
'Turn it into lines for the log, in the order they said them. Never make up a number for lifting or cardio: use null for any weight, reps, seconds or minutes they didn\u2019t say. They will be asked. Only food is estimated.\n' +
'LIFTING, one line for each exercise: {"do": "lift", "name": string, "muscle": one of "chest", "tri", "back", "bi", "legs", "sh" (shoulders), "abs", "kind": one of "load" (weight and reps), "body" (body weight), "time" (something held), "sets": [{"lb": number or null, "reps": number or null, "seconds": number or null, "as": "warm" (a warm-up), "drop" (a drop set) or ""}]}. ' +
'For "name", use the exact name from this list if it is the same exercise, whatever they called it: ' + JSON.stringify(o.lifts) + '. Give it a short name of your own, 26 characters at most, only if it isn\u2019t there. Don\u2019t pick one that is only similar. ' +
'"sets" has one object for every set: "155 for 6, 5 and 5" is three sets at 155, "50 for 12 twice" is two, "3 sets of 10" with no weight is three with "lb": null, and "incline with 60s" is one with "reps": null. With dumbbells, "lb" is one of them, the way people say it. For body weight, "lb" is what was added, or 0. Turn kilos into pounds.\n' +
'CARDIO, sport or anything else active: {"do": "cardio", "name": string, "minutes": number or null, "distance": number or null}. Use a name from this list if it is one of them, with the distance in the unit beside it: ' + JSON.stringify(o.moves) + '. Otherwise its own short name, 16 characters at most, like "Pickleball", with no distance.\n' +
'FOOD and drink, one line for each thing they would log by itself ("chicken and rice and a protein shake" is two). If it is clearly one they have logged before, give only {"do": "food", "saved": its exact name, "count": how many of its servings}. Those are, each with what one serving is: ' + JSON.stringify(o.foods) + '. If not: {"do": "food", "name": a short label in sentence case, 26 characters at most, ' + AMOUNT + ', ' + NUMBERS + ', ' + SOURCE + (o.parts ? ', ' + PARTS : '') + '}. For food that comes in pieces, the serving is one piece and count is how many. Otherwise it is all they had, and count is 1. ' + SENSE + ' ' + PUBLISHED + '\n' +
'If something was clearly on another day ("yesterday I ran"), add "day": its date as YYYY-MM-DD.\n' +
(o.was ? 'Your earlier answer, with what they have fixed by hand since, was: ' + JSON.stringify(o.was).slice(0, 9000) + '. They have added to or changed what they said. For a line their words don\u2019t change, answer with only {"id": its id}. For one they do change, give the whole line again with its id.\n' : '') +
(o.off.length ? 'They took these out, so leave them out unless they ask for them again: ' + JSON.stringify(o.off) + '.\n' : '') +
'End with one JSON object and nothing after it: {"items": [the lines], "workout": the name from ' + JSON.stringify(o.plans) + ' if they said that is the workout they did, else "", "left": anything they said they did that fits none of these, in a few words, else ""}.' }], { search: true });

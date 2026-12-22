/* The camera and barcodes. Everything here runs on the phone: the reader (zxing, in scan/) finds the barcode,
   and food/<n>.txt holds the packaged-food list from USDA FoodData Central (October 2026, public domain).
   Each line: barcode, name, one serving, then calories, protein, carbs, saturated and unsaturated fat per serving.
   A barcode lives in file number (barcode mod 120). */
const Scan = (() => {
  const FILES = 120, seen = {};
  let ready = null;
  const warm = () => ready = ready || new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'scan/reader.js'; s.onerror = no;
    s.onload = () => { ZXingWASM.prepareZXingModule({ overrides: { locateFile: (f) => new URL('scan/' + f, document.baseURI).href }, fireImmediately: true }).then(() => ok(ZXingWASM), no); };
    document.head.append(s);
  }).catch((e) => { ready = null; throw e; });

  const open = (file) => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error('photo')); }; i.src = u; });
  // the photo, or its middle part, drawn so its long side is `long` pixels at most
  const draw = (img, long, part = 1) => {
    const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, w = W * part, h = H * part, k = Math.min(1, long / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    c.getContext('2d', { willReadFrequently: true }).drawImage(img, (W - w) / 2, (H - h) / 2, w, h, 0, 0, c.width, c.height);
    return c;
  };
  const turn = (c, deg) => {   // bars are read along rows and columns, so a barcode held diagonally needs the photo turned first
    const t = document.createElement('canvas'), a = deg * Math.PI / 180, x = t.getContext('2d', { willReadFrequently: true });
    t.width = t.height = Math.round(Math.max(c.width, c.height) * 1.15);
    x.translate(t.width / 2, t.height / 2); x.rotate(a); x.drawImage(c, -c.width / 2, -c.height / 2);
    return t;
  };
  const good = (g) => { const d = g.padStart(14, '0'); let s = 0; for (let i = 0; i < 13; i++) s += +d[i] * (i % 2 ? 1 : 3); return d.length === 14 && (10 - s % 10) % 10 === +d[13]; };
  // short 8-digit UPC-E codes stand for a full 12-digit one
  const long = (e) => { const d = e.slice(1, 7), x = d[5], a = '34'.includes(x) ? (x === '3' ? d.slice(0, 3) + '00000' + d.slice(3, 5) : d.slice(0, 4) + '00000' + d[4]) : x < '3' ? d.slice(0, 2) + x + '0000' + d.slice(2, 5) : d.slice(0, 5) + '0000' + x; return e[0] + a + e[7]; };
  const tidy = (text, short) => { let g = String(text).replace(/\D/g, ''); if (short && g.length === 8) g = long(g); return g.length >= 8 && g.length <= 14 && good(g) ? g.replace(/^0+/, '') : null; };

  const read = async (img) => {
    const z = await warm();
    for (const [size, part, deg] of [[1300, 1, 0], [1500, 1, 40], [1500, 1, -40], [2400, 1, 0], [1600, 0.55, 0], [900, 1, 0]]) {
      const d = draw(img, size, part), c = deg ? turn(d, deg) : d, found = await z.readBarcodes(c.getContext('2d').getImageData(0, 0, c.width, c.height), { formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'], tryHarder: true, tryRotate: true, tryInvert: false, maxNumberOfSymbols: 3 });
      for (const b of found) { const g = b.isValid !== false && tidy(b.text, /UPC-?E/.test(b.format)); if (g) return g; }
    }
    return null;
  };
  const find = async (code) => {   // null when it isn't in the list; throws with no signal
    const n = Number(BigInt(code) % BigInt(FILES));
    if (!seen[n]) { const r = await fetch('food/' + n + '.txt'); if (!r.ok) throw new Error('list'); seen[n] = await r.text(); }
    const at = ('\n' + seen[n]).indexOf('\n' + code + '\t');
    if (at < 0) return null;
    const [, name, serving, c, p, k, s, u] = seen[n].slice(at, seen[n].indexOf('\n', at)).split('\t'), x = { n: name, sv: serving, c: +c, p: +p, k: +k };
    if (s !== '') x.s = +s;
    if (u !== '') x.u = +u;
    return { ...x, ...weigh(serving) };
  };
  // the weight or volume printed in a serving, like "2 tbsp (30 g)" or "12 fl oz (355 ml)"
  const weigh = (sv) => { const m = String(sv || '').match(/([\d.,]+) ?(g|grams?|ml|milliliters?)\b/i), n = m && parseFloat(m[1].replace(',', '.')); return n > 0 && n < 3000 ? { g: n, ...(/^m/i.test(m[2]) ? { ml: 1 } : {}) } : {}; };
  // a photo ready to send: base64 text, 1600 pixels at most
  const jpeg = (img) => draw(img, 1600).toDataURL('image/jpeg', 0.86).split(',')[1];

  // ----------------- live camera
  const from = (video) => navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 1920 }, height: { ideal: 1080 }, ...video } });
  const camera = async (video) => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('none');
    let s = await from({ facingMode: { ideal: 'environment' } });
    const off = (q) => q.getTracks().forEach((t) => t.stop());
    try {   // on an iPhone with several back cameras, this one switches to the close-up lens by itself, so near barcodes stay sharp
      const all = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput'), best = all.find((d) => /back (triple|dual wide)/i.test(d.label));
      if (best && best.label !== s.getVideoTracks()[0].label) { off(s); s = await from({ deviceId: { exact: best.deviceId } }).catch(() => from({ facingMode: { ideal: 'environment' } })); }
    } catch (e) { /* keep the first one */ }
    video.srcObject = s; video.muted = true; video.setAttribute('playsinline', '');
    await video.play();
    return () => { off(s); video.srcObject = null; };
  };
  // the part of the video you can see: it fills the screen, so its sides or its top and bottom are cut off
  const seenPart = (video) => { const W = video.videoWidth, H = video.videoHeight, k = Math.max(video.clientWidth / W, video.clientHeight / H) || 1, w = Math.min(W, video.clientWidth / k), h = Math.min(H, video.clientHeight / k); return { x: (W - w) / 2, y: (H - h) / 2, w, h, k }; };
  const still = (video) => { const p = seenPart(video), c = document.createElement('canvas'); c.width = Math.round(p.w); c.height = Math.round(p.h); c.getContext('2d').drawImage(video, p.x, p.y, p.w, p.h, 0, 0, c.width, c.height); return c; };
  // looks for a barcode until alive() says stop. The same one has to be read twice. Gives the code and where it is on screen
  const live = async (video, alive, hit) => {
    const z = await warm(), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    let last = '', turnNo = 0;
    while (alive()) {
      if (video.videoWidth && video.readyState > 1) {
        const p = seenPart(video), tilt = [0, 0, 0, 35, 0, 0, 0, -35][turnNo++ % 8], part = turnNo % 3 ? 0.62 : 1, w = Math.min(video.videoWidth, p.w * 1.3), h = p.h * part, s = Math.min(1, 1100 / Math.max(w, h)), a = tilt * Math.PI / 180;
        c.width = Math.round(w * s); c.height = Math.round(h * s);
        x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        x.translate(c.width / 2, c.height / 2); x.rotate(a); x.drawImage(video, (video.videoWidth - w) / 2, p.y + (p.h - h) / 2, w, h, -c.width / 2, -c.height / 2, c.width, c.height);
        const found = await z.readBarcodes(x.getImageData(0, 0, c.width, c.height), { formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'], tryHarder: true, tryRotate: true, tryInvert: false, maxNumberOfSymbols: 1 }).catch(() => []);
        const b = found[0], g = b && b.isValid !== false && tidy(b.text, /UPC-?E/.test(b.format));
        if (g && alive()) {
          if (g === last) {
            const q = b.position, pts = q ? [q.topLeft, q.topRight, q.bottomRight, q.bottomLeft].map((o) => { const dx = o.x - c.width / 2, dy = o.y - c.height / 2; return { x: (dx * Math.cos(a) + dy * Math.sin(a)) / s * p.k + video.clientWidth / 2, y: (dy * Math.cos(a) - dx * Math.sin(a)) / s * p.k + video.clientHeight / 2 }; }) : null;
            hit(g, pts); return;
          }
          last = g;
        }
      }
      await new Promise((r) => setTimeout(r, last ? 20 : 70));
    }
  };
  return { warm, open, read, find, jpeg, tidy, long, weigh, camera, still, live };
})();

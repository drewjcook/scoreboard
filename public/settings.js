/* What's behind Settings that isn't on another screen: a copy of everything, spreadsheets, and which way you want your weight to go. */
const AIMS = [['gain', 'Gain'], ['hold', 'Stay the same'], ['lose', 'Lose']];

class Settings extends Days {
  // ----------------- which way you want your weight to go. Nobody's is assumed: until you say, Trends gives the numbers and no opinion
  aim() { return Store.data.app.aim; }
  setAim(aim) { Store.setApp({ aim }); this.changed(); this.setState({}); if (this.state.sheet === 'aim') this.later(() => { if (this.state.sheet === 'aim') this.goUp(); }, 220); }
  weightNote(now, rate) {
    const avg = now ? 'Averaging ' + now.toFixed(1) + '. ' : '', aim = this.aim();
    if (rate === null) return 'Weigh in 3 or 4 times a week. After three weeks your real pace shows here, past the day-to-day water.';
    if (aim === 'gain') return avg + (rate > 0.6 ? 'Faster than a lean bulk needs (0.25 to 0.5).' : rate >= 0.2 ? 'Right on pace for a lean bulk.' : rate > -0.2 ? 'Holding steady. A lean bulk is 0.25 to 0.5.' : 'Losing. A lean bulk is 0.25 to 0.5 up.');
    if (aim === 'hold') return avg + (Math.abs(rate) <= 0.3 ? 'Holding steady.' : rate > 0 ? 'Creeping up.' : 'Creeping down.');
    if (aim === 'lose') return avg + (rate > 0.2 ? 'Going up.' : rate > -0.2 ? 'Holding steady.' : now && -rate > now * 0.01 ? 'Coming off fast. Slower keeps more muscle.' : 'Coming off at a good pace.');
    return avg.trim();
  }
  eatNote(b, now) {   // half a percent of body weight a week is a pace most people can keep. Under 1,500 a day it says nothing
    const ten = (n) => comma(Math.round(n / 10) * 10), aim = this.aim(), a = 'You\u2019ve averaged ' + ten(b.eaten) + '.', lb = Math.round((now || 0) * 0.05) / 10, less = b.cal - lb * 500;
    return a + (aim === 'gain' ? ' About ' + ten(b.cal + 190) + ' a day would gain 0.4 lb a week.' : aim === 'hold' ? ' About ' + ten(b.cal) + ' a day would keep you where you are.' : aim === 'lose' && lb && less >= 1500 ? ' About ' + ten(less) + ' a day would lose ' + lb + ' lb a week.' : '');
  }

  // ----------------- a copy of everything, as one file, and bringing it back. Only what's missing here is filled in
  saveCopy() { return this.give(new File([Store.copy()], 'scoreboard-' + this.now + '.txt', { type: 'text/plain' })); }
  async bringCopy(file) {
    const n = Store.bring(await file.text().catch(() => '')), w = (k, t) => (k ? plural(k, t) : ''), all = n && [w(n.days, 'day'), w(n.works, 'workout'), w(n.meals, 'food')].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1');
    this.changed(); this.sort(); this.menuAt = null;
    this.setState({ said: !n ? 'That isn\u2019t a Scoreboard copy.' : all ? all + ' came back.' : 'Everything in it was already here.' }); this.later(() => this.setState({ said: '' }), 6000);
  }
  // hands a file over: the share sheet on a phone, a download on a computer
  async give(file) {
    try {
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
      this.setState({ said: 'Saved' });
    } catch (e) { this.setState({ said: e && e.name === 'AbortError' ? '' : 'Not saved' }); }
    this.later(() => this.setState({ said: '' }), 3000);
  }
  async save(kind) {
    const q = (v) => (v === null || v === undefined ? '' : /[",\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : v), rows = [];
    if (kind === 'lifts') {
      rows.push(['date', 'workout', 'exercise', 'muscle', 'set', 'type', 'weight_lb', 'reps_or_seconds', 'reps_left', 'est_max_lb']);
      this.works().slice().reverse().forEach((w) => w.ex.forEach((x) => { let n = 0; x.sets.forEach((s) => { if (!s.warm) n++; const e = x.kind === 'load' && !s.warm ? Stats.score('load', s) : null; rows.push([w.date, w.name, x.n, MUSCLE[x.m], s.warm ? '' : n, s.warm ? 'warm-up' : x.kind === 'time' ? 'timed' : 'working', s.w, s.r, s.l, e === null ? '' : e.toFixed(1)]); s.d.forEach((d) => rows.push([w.date, w.name, x.n, MUSCLE[x.m], n, 'drop', d.w, d.r, '', ''])); }); }));
    } else {
      rows.push(['date', 'weight_lb', 'sleep_hours', 'deep_min', 'rem_min', 'core_min', 'awake_min', 'rested_1_to_5', 'calories', 'protein_g', 'carbs_g', 'unsaturated_fat_g', 'saturated_fat_g', 'fiber_g', 'sugar_g', 'sodium_mg', 'activity', 'activity_minutes', 'activity_distance', 'food']);
      Object.keys(Store.data.days).sort().forEach((k) => { const d = Store.data.days[k], s = Stats.sleep(d), c = Stats.cals(d), p = Stats.prot(d); rows.push([k, d.bw, s === null ? '' : s.toFixed(2), ...['d', 'r', 'c', 'a'].map((q) => (Stats.staged(d) ? d.st[q] : '')), d.five, c === null ? '' : Math.round(c), p === null ? '' : Math.round(p), ...['k', 'u', 's', 'fi', 'su', 'na'].map((f) => { const t = Stats.total(d, f); return t === null ? '' : t.toFixed(1); }), ...((C) => [C.length ? C.map((m) => m.k).join('; ') : d.mark ? d.mark.k : '', C.length ? C.reduce((q, m) => q + m.min, 0) : '', C.filter((m) => m.d).map((m) => m.k + ' ' + (this.unit(m.k).dec ? m.d.toFixed(1) : m.d) + ' ' + this.unit(m.k).t).join('; ')])(this.moves(k)), (d.eat || []).map((e) => e.q + ' x ' + e.n).join('; ')]); });
    }
    const text = rows.map((r) => r.map(q).join(',')).join('\n');
    return this.give(new File([text], (kind === 'lifts' ? 'lifts-' : 'daily-log-') + this.now + '.csv', { type: 'text/csv' }));
  }
  settingsVals() {
    const s = this.state, aim = this.aim(), aims = AIMS.map(([k, t]) => ({ n: t, on: k === aim, bg: k === aim ? '#000' : '#E4E4E4', fg: k === aim ? '#fff' : '#000', go: () => this.setAim(k) }));
    return { shAim: s.sheet === 'aim', aims, aimAsk: !aim && !s.view, aimT: (AIMS.find(([k]) => k === aim) || ['', 'Not set'])[1], prefAim: () => this.into(() => this.openSheet('aim')), saveCopy: () => this.saveCopy(), newApp: !!s.newer && !this.barOn(), renew: () => { if (!this.noClick) location.reload(); } };
  }
}

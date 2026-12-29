/* Starts everything: the passcode the first time, then straight to the app, even with no signal. */
{
  const into = document.getElementById('app'), IN = Net.name('scoreboard-in');
  const flag = (v) => { try { if (v === undefined) return localStorage.getItem(IN) === '1'; if (v) localStorage.setItem(IN, '1'); else localStorage.removeItem(IN); } catch (e) { /* private mode: asks each time */ } return false; };
  const fresh = () => { into.textContent = ''; const d = document.createElement('div'); into.append(d); return d; };
  let app = null, newer = false;
  const open = () => { flag(true); app = mount(App, document.getElementById('page'), fresh()); if (newer) app.setState({ newer }); };
  const gate = () => mount(Gate, document.getElementById('gate'), fresh(), { done: open });
  // the server no longer knows this phone: ask for the passcode again. What's saved here stays
  Net.onOut(() => { if (app) { flag(false); location.reload(); } });
  document.fonts.load("900 84px 'Sofia Sans Extra Condensed'").catch(() => {}).then(() => { if (flag()) open(); else gate(); });

  // keeps a copy of the app on the phone, so it opens at once and works in a gym with no signal
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => { newer = had; if (newer && app) app.setState({ newer }); });   // the first screen says so
    document.addEventListener('visibilitychange', () => {   // a new version waits until you come back to the app and aren't in the middle of anything
      if (document.visibilityState !== 'visible') return;
      if (newer && app && !app.state.inWork && !app.state.mini && !app.state.sheet && !app.state.cam && !Store.pending()) location.reload(); else navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {});
    });
  }
}

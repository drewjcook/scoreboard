/* Opens the app straight away: there's no passcode, no server and no offline copy in the demo.
   The few things a demo can't do say so. */
{
  const into = document.getElementById('app'), d = document.createElement('div'), A = App.prototype;
  A.give = function () { this.setState({ said: 'This demo can\u2019t save files. The real app can.' }); this.later(() => this.setState({ said: '' }), 4000); };
  A.palSend = function () { this.setState({ palS: 'This is a demo, so there\u2019s no link to send.' }); };
  // a window shorter than any phone shrinks the whole app to fit, instead of hiding the bottom
  const fit = A.fit;
  A.fit = function () {
    const is = fit.call(this), h = Screen.size().h, e = document.activeElement;
    if (innerWidth > 520 || h >= this.H * this.k || (e && /^(INPUT|TEXTAREA)$/.test(e.tagName))) return is;
    this.k = h / this.H; this.left = Math.max(0, (innerWidth - this.W * this.k) / 2); return true;
  };
  Net.onOut(() => location.reload());
  document.fonts.load("900 84px 'Sofia Sans Extra Condensed'").catch(() => {}).then(async () => {
    await Store.start(() => {}); Store.stop();   // the whole log first, so the first screen isn't empty
    into.textContent = ''; into.append(d); mount(App, document.getElementById('page'), d);
  });
}

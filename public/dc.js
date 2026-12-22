/* A very small template engine on top of Preact.
   Markup lives in <template id="app"> in index.html. Inside it:
     {{ name }}  {{ a.b }}          a value from the component's renderVals()
     <sc-if value="{{ x }}">        shows its contents when x is truthy
     <sc-for list="{{ xs }}" as="x"> repeats its contents (give the first child key="{{ x.id }}" if items move)
     data-onclick="{{ f }}"          what to do on a click (or any other event)
   Styles stay as ordinary style="" text; each property is set on its own, so motion code can own transform. */
(() => {
  const { h, Fragment, Component, render } = preact;
  const HOLE = /\{\{\s*([\w.$]+)\s*\}\}/g;
  const look = (path) => {
    if (path === 'true') return () => true;
    if (path === 'false') return () => false;
    const p = path.split('.');
    return p.length === 1 ? (s) => s[p[0]] : (s) => { let v = s; for (const k of p) { if (v == null) return undefined; v = v[k]; } return v; };
  };
  // "a {{b}} c" -> function; a lone {{b}} keeps its type (number, function, object)
  const text = (str) => {
    const only = str.match(/^\s*\{\{\s*([\w.$]+)\s*\}\}\s*$/);
    if (only) return look(only[1]);
    if (!str.includes('{{')) return () => str;
    const parts = []; let at = 0;
    str.replace(HOLE, (m, p, i) => { if (i > at) parts.push(str.slice(at, i)); parts.push(look(p)); at = i + m.length; });
    if (at < str.length) parts.push(str.slice(at));
    return (s) => { let out = ''; for (const p of parts) { const v = typeof p === 'string' ? p : p(s); out += v == null ? '' : v; } return out; };
  };
  const css = (str) => {
    const rules = str.split(/;(?![^(]*\))/).map((r) => { const i = r.indexOf(':'); return i < 0 ? null : [r.slice(0, i).trim(), text(r.slice(i + 1).trim())]; }).filter(Boolean);
    return (s) => { const o = {}; for (const [k, f] of rules) o[k] = f(s); return o; };
  };
  const kids = (node) => {
    const fs = [...node.childNodes].map(compile).filter(Boolean);
    return (s) => fs.map((f) => f(s));
  };
  function compile(node) {
    if (node.nodeType === 3) {
      const t = node.nodeValue;
      if (!t.trim() && t.includes('\n')) return null;
      const f = text(t);
      return t.includes('{{') ? (s) => { const v = f(s); return v == null || typeof v === 'boolean' ? '' : String(v); } : f;
    }
    if (node.nodeType !== 1) return null;
    const tag = node.localName;
    if (tag === 'sc-if') { const v = text(node.getAttribute('value')), c = kids(node); return (s) => (v(s) ? h(Fragment, null, c(s)) : null); }
    if (tag === 'sc-for') {
      const list = text(node.getAttribute('list')), as = node.getAttribute('as'), c = kids(node);
      const first = [...node.children].find((e) => e.hasAttribute('key')), key = first ? text(first.getAttribute('key')) : null;
      return (s) => (list(s) || []).map((item, i) => { const q = Object.create(s); q[as] = item; return h(Fragment, { key: key ? key(q) : i }, c(q)); });
    }
    const props = [], c = kids(node);
    for (const a of node.attributes) {
      if (a.name === 'key') continue;
      if (a.name === 'style') props.push(['style', css(a.value)]);
      else { const n = a.name.replace(/^data-on/, 'on'); props.push([n === 'onchange' ? 'oninput' : n, text(a.value)]); }
    }
    return (s) => { const p = {}; for (const [k, f] of props) p[k] = f(s); return h(tag, p, c(s)); };
  }
  window.mount = (Class, template, into, props) => {
    const view = kids(template.content);
    class View extends Class { render() { return h(Fragment, null, view(this.renderVals())); } }
    let app; render(h(View, { ...props, ref: (x) => { if (x) app = x; } }), into); return app;
  };
  window.DCLogic = class extends Component { };
})();

/* dc-lite: a tiny runtime that renders Design Component (.dc.html) templates in the browser.
   Supports {{holes}}, <sc-for>, <sc-if>, <dc-import>, on* event handlers, state, setState and lifecycle. */
(function () {
  'use strict';
  var TPL = {};      // name -> HTMLTemplateElement content
  var LOGIC = {};
  var DEFS = {};    // name -> factory(DCLogic) => Component class

  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (o) {
    var patch = typeof o === 'function' ? o(this.state, this.props) : o;
    this.state = Object.assign({}, this.state, patch);
    if (this.__inst) this.__inst.update();
  };
  DCLogic.prototype.forceUpdate = function () { if (this.__inst) this.__inst.update(); };
  DCLogic.prototype.renderVals = function () { return {}; };

  function lookup(scope, path) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return parseFloat(path);
    if (/^(['"]).*\1$/.test(path)) return path.slice(1, -1);
    var parts = path.split('.');
    var v = scope[parts[0]];
    for (var i = 1; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  var WHOLE = /^\s*\{\{([^}]+)\}\}\s*$/;
  var I18N = null, LANG = 'en', ALL = [], EN_TITLE = document.title;
  function setI18N(l) {
    var A = window.DC_I18N_ALL || {};
    if (!A[l]) l = 'en';
    LANG = l;
    I18N = l === 'en' ? null : A[l];
    if (I18N && !I18N.rules) I18N.rules = window.DC_I18N_RULES ? window.DC_I18N_RULES(l, I18N.dict) : [];
    document.documentElement.lang = l;
    document.title = I18N ? tr(EN_TITLE) : EN_TITLE;
  }
  try { setI18N(localStorage.getItem('fb-lang') || 'en'); } catch (e) { setI18N('en'); }
  var TR_ATTRS = { alt: 1, 'aria-label': 1, placeholder: 1, title: 1 };
  function tr(s) {
    if (!I18N || typeof s !== 'string') return s;
    var k = s.trim();
    if (!k) return s;
    var d = I18N.dict[k];
    if (d != null) return s.replace(k, d);
    var R = I18N.rules || [];
    for (var i = 0; i < R.length; i++) { var m = R[i][0].exec(k); if (m) return s.replace(k, R[i][1](m)); }
    return s;
  }
  function trTpl(raw, scope) {
    if (I18N) { var k = raw.trim(); if (k && I18N.dict[k] != null && k.indexOf('{{') >= 0) return raw.replace(k, I18N.dict[k]).replace(ANY, function (_, p) { var v = lookup(scope, p); return v == null ? '' : tr(String(v)); }); }
    return tr(interp(raw, scope));
  }
  var ANY = /\{\{([^}]+)\}\}/g;
  function interp(str, scope) {
    return str.replace(ANY, function (_, p) { var v = lookup(scope, p); return v == null ? '' : String(v); });
  }
  function camel(s) { return s.replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); }); }

  var BOOL = { disabled: 1, checked: 1, selected: 1, hidden: 1, required: 1, readonly: 1, multiple: 1, open: 1, muted: 1, autoplay: 1, loop: 1, playsinline: 1 };

  // Build a virtual tree (plain objects) from template nodes + scope.
  function build(node, scope, out, owner) {
    if (node.nodeType === 3) { out.push({ t: '#text', v: trTpl(node.nodeValue, scope) }); return; }
    if (node.nodeType !== 1) return;
    var tag = node.localName;
    if (tag === 'sc-if') {
      var cond = node.getAttribute('value');
      var m = WHOLE.exec(cond || '');
      var val = m ? lookup(scope, m[1]) : cond;
      if (val) kids(node, scope, out, owner);
      return;
    }
    if (tag === 'sc-for') {
      var lm = WHOLE.exec(node.getAttribute('list') || '');
      var list = lm ? lookup(scope, lm[1]) : null;
      var as = node.getAttribute('as') || 'item';
      if (list && list.length) {
        for (var i = 0; i < list.length; i++) {
          var s = Object.create(scope); s[as] = list[i]; s.$index = i;
          kids(node, s, out, owner);
        }
      }
      return;
    }
    if (tag === 'dc-import') {
      var props = {}; var name = node.getAttribute('name');
      for (var a = 0; a < node.attributes.length; a++) {
        var at = node.attributes[a]; var an = at.name;
        if (an === 'name' || an.indexOf('hint-') === 0) continue;
        var wm = WHOLE.exec(at.value);
        props[camel(an)] = wm ? lookup(scope, wm[1]) : interp(at.value, scope);
      }
      out.push({ t: '#comp', name: name, props: props, key: name + ':' + out.length });
      return;
    }
    var el = { t: tag, ns: node.namespaceURI, attrs: {}, on: {}, c: [] };
    for (var j = 0; j < node.attributes.length; j++) {
      var att = node.attributes[j]; var n = att.name; var raw = att.value;
      if (n.indexOf('hint-') === 0) continue;
      var w = WHOLE.exec(raw);
      if (n.length > 2 && n.slice(0, 2) === 'on' && w) {
        var fn = lookup(scope, w[1]);
        if (typeof fn === 'function') el.on[n.slice(2)] = fn;
        continue;
      }
      var v = w ? lookup(scope, w[1]) : (raw.indexOf('{{') >= 0 ? interp(raw, scope) : raw);
      if (I18N && TR_ATTRS[n] && !(tag === 'section' && n === 'aria-label')) v = w ? tr(v) : trTpl(raw, scope);
      el.attrs[n] = v;
    }
    kids(node, scope, el.c, owner);
    out.push(el);
  }
  function kids(node, scope, out, owner) {
    var src = node.localName === 'template' ? node.content : node;
    for (var c = src.firstChild; c; c = c.nextSibling) build(c, scope, out, owner);
  }

  // ---- DOM patching ----
  var PAGES = { Main: 'index.html', Historia: 'the-story.html', Projeto: 'the-project.html', Residencias: 'properties.html', Localizacao: 'location.html', Galeria: 'gallery.html', Contacto: 'contact.html' };
  function fixHref(v) {
    return String(v).replace(/(^|\/)([A-Za-z0-9-]+)\.dc\.html/, function (all, pre, name) {
      if (PAGES[name]) return pre + PAGES[name];
      var m = /^Fracao-([A-Z]+)$/.exec(name);
      return m ? pre + 'property-' + m[1].toLowerCase() + '.html' : all;
    });
  }
  function setAttr(dom, n, v) {
    if (n === 'href' && v != null && v !== false) v = fixHref(v);
    if (v === false || v == null) {
      if (BOOL[n] && n in dom) dom[n] = false;
      dom.removeAttribute(n); return;
    }
    if (BOOL[n] && v === true) { dom.setAttribute(n, ''); if (n in dom) dom[n] = true; return; }
    var s = String(v);
    if (n === 'value' && 'value' in dom && dom.value !== s && document.activeElement !== dom) dom.value = s;
    if (dom.getAttribute(n) !== s) dom.setAttribute(n, s);
  }
  function evName(dom, k) {
    if (k === 'change' && (dom.localName === 'textarea' || (dom.localName === 'input' && !/^(checkbox|radio|file)$/i.test(dom.type)))) return 'input';
    if (k === 'doubleclick') return 'dblclick';
    return k;
  }
  function bindEvents(dom, on) {
    var h = dom.__h || (dom.__h = {});
    var k;
    for (k in h) if (!on[k]) { dom.removeEventListener(evName(dom, k), h[k].l); delete h[k]; }
    for (k in on) {
      if (h[k]) { h[k].f = on[k]; continue; }
      (function (key) {
        var rec = { f: on[key] };
        rec.l = function (e) { return rec.f.call(null, e); };
        h[key] = rec;
        dom.addEventListener(evName(dom, key), rec.l, key === 'wheel' || key === 'touchmove' ? { passive: false } : false);
      })(k);
    }
  }
  function create(v, parentInst) {
    if (v.t === '#text') return document.createTextNode(v.v);
    if (v.t === '#comp') {
      var host = document.createElement('div');
      host.style.display = 'contents';
      host.__comp = new Instance(v.name, v.props, host, parentInst);
      host.__compName = v.name;
      return host;
    }
    var dom = v.ns && v.ns !== 'http://www.w3.org/1999/xhtml' ? document.createElementNS(v.ns, v.t) : document.createElement(v.t);
    for (var n in v.attrs) setAttr(dom, n, v.attrs[n]);
    bindEvents(dom, v.on);
    for (var i = 0; i < v.c.length; i++) dom.appendChild(create(v.c[i], parentInst));
    return dom;
  }
  function same(dom, v) {
    if (v.t === '#text') return dom.nodeType === 3;
    if (v.t === '#comp') return dom.__compName === v.name;
    return dom.nodeType === 1 && dom.localName === v.t && (dom.namespaceURI || '') === (v.ns || dom.namespaceURI || '');
  }
  function patchChildren(parent, vs, parentInst) {
    var doms = Array.prototype.slice.call(parent.childNodes);
    var i;
    for (i = 0; i < vs.length; i++) {
      var v = vs[i], d = doms[i];
      if (d && same(d, v)) patch(d, v, parentInst);
      else {
        var nd = create(v, parentInst);
        if (d) { unmountTree(d); parent.replaceChild(nd, d); } else parent.appendChild(nd);
        if (nd.__comp) nd.__comp.mount(); else if (nd.nodeType === 1) mountChildren(nd);
      }
    }
    for (; i < doms.length; i++) { unmountTree(doms[i]); parent.removeChild(doms[i]); }
  }
  function patch(dom, v, parentInst) {
    if (v.t === '#text') { if (dom.nodeValue !== v.v) dom.nodeValue = v.v; return; }
    if (v.t === '#comp') { var dd = DEFS[v.name] || {}, mp = {}, q; for (q in dd) mp[q] = dd[q]; for (q in v.props) if (v.props[q] !== undefined && v.props[q] !== '') mp[q] = v.props[q]; dom.__comp.props = mp; dom.__comp.logic.props = mp; dom.__comp.update(); return; }
    var old = dom.attributes, n;
    for (var a = old.length - 1; a >= 0; a--) { n = old[a].name; if (!(n in v.attrs)) dom.removeAttribute(n); }
    for (n in v.attrs) setAttr(dom, n, v.attrs[n]);
    bindEvents(dom, v.on);
    patchChildren(dom, v.c, parentInst);
  }
  function unmountTree(d) {
    if (d.__comp) d.__comp.unmount();
    if (d.childNodes) for (var i = 0; i < d.childNodes.length; i++) unmountTree(d.childNodes[i]);
  }

  // ---- component instances ----
  function Instance(name, props, host) {
    var d = DEFS[name] || {}, merged = {};
    for (var k in d) merged[k] = d[k];
    for (k in (props || {})) if (props[k] !== undefined && props[k] !== '') merged[k] = props[k];
    props = merged;
    this.name = name; this.props = props; this.host = host;
    var factory = LOGIC[name];
    var Cls = factory ? factory(DCLogic) : DCLogic;
    var logic = new Cls(this.props);
    if (!logic.props) logic.props = this.props;
    logic.props = this.props;
    if (!logic.state) logic.state = {};
    logic.__inst = this;
    this.logic = logic;
    ALL.push(this);
    this.mounted = false;
    this.render();
  }
  Instance.prototype.vtree = function () {
    var vals = {};
    try { vals = this.logic.renderVals() || {}; } catch (e) { console.error('[dc-lite] ' + this.name, e); }
    var out = [];
    var t = TPL[this.name];
    if (t) kids(t, vals, out, this);
    return out;
  };
  Instance.prototype.render = function () {
    var vs = this.vtree();
    for (var i = 0; i < vs.length; i++) this.host.appendChild(create(vs[i], this));
  };
  Instance.prototype.update = function () {
    if (this.__busy) { this.__again = true; return; }
    this.__busy = true;
    do { this.__again = false; patchChildren(this.host, this.vtree(), this); } while (this.__again);
    this.__busy = false;
  };
  Instance.prototype.mount = function () {
    if (this.mounted) return;
    this.mounted = true;
    mountChildren(this.host);
    if (typeof this.logic.componentDidMount === 'function') { try { this.logic.componentDidMount(); } catch (e) { console.error(e); } }
  };
  Instance.prototype.unmount = function () {
    if (!this.mounted) return;
    this.mounted = false;
    if (typeof this.logic.componentWillUnmount === 'function') { try { this.logic.componentWillUnmount(); } catch (e) { console.error(e); } }
  };
  function mountChildren(node) {
    for (var c = node.firstChild; c; c = c.nextSibling) {
      if (c.__comp) c.__comp.mount(); else if (c.nodeType === 1) mountChildren(c);
    }
  }

  window.DCLite = {
    define: function (name, factory) { LOGIC[name] = factory; },
    lang: function () { return LANG; },
    setLang: function (l) {
      try { localStorage.setItem('fb-lang', l); } catch (e) {}
      setI18N(l);
      for (var i = 0; i < ALL.length; i++) if (ALL[i].host && ALL[i].host.isConnected) ALL[i].update();
      document.dispatchEvent(new CustomEvent('dc:lang', { detail: l }));
    },
    defaults: function (o) { for (var k in o) DEFS[k] = o[k]; },
    mount: function (name, props, el) {
      document.querySelectorAll('template[data-dc]').forEach(function (t) { TPL[t.getAttribute('data-dc')] = t; });
      var inst = new Instance(name, props || {}, el);
      inst.mount();
      if (location.hash) {
        var id = location.hash.slice(1);
        setTimeout(function () { var t = document.getElementById(id); if (t) t.scrollIntoView(); }, 50);
      }
      return inst;
    }
  };
})();

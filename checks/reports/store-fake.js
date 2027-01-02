/* KAIROS on Firebase · a stand-in store for testing without Firebase (browser localStorage; pages share it). */
(function () {
  var L = localStorage, P = 'kfb:';
  function get(k, d) { var v = L.getItem(P + k); return v == null ? d : JSON.parse(v); } function set(k, v) { L.setItem(P + k, JSON.stringify(v)); }
  function later(v) { return new Promise(function (r) { setTimeout(function () { r(v); }, 20 + Math.random() * 30); }); }
  var cur = sessionStorage.getItem('kfb:uid');
  window.KFB_STORE = {
    kind: 'fake',
    current: function () { return later(cur || null); },
    signIn: function (e, p) { var a = get('auth', {}); if (!a[e] || a[e].p !== p) return later(null).then(function () { throw new Error('auth'); }); cur = a[e].uid; sessionStorage.setItem('kfb:uid', cur); return later(cur); },
    signOut: function () { cur = null; sessionStorage.removeItem('kfb:uid'); return later(); },
    reauth: function (e, p) { var a = get('auth', {}); return a[e] && a[e].p === p ? later() : Promise.reject(new Error('wrong')); },
    updatePassword: function (p) { var a = get('auth', {}); Object.keys(a).forEach(function (e) { if (a[e].uid === cur) a[e].p = p; }); set('auth', a); return later(); },
    member: function (uid) { return later(get('users', {})[uid] || null); },
    isSetup: function () { return later(!!get('setup', null)); },
    loadAll: function () { return later({ docs: get('kd', {}), v: get('meta', { v: 0 }).v }); },
    commit: function (baseV, changes, files, pubs, mails, people) { var me = this; return navigator.locks.request('kfb-commit', function () { return me._commit(baseV, changes, files, pubs, mails, people); }); },
    _commit: function (baseV, changes, files, pubs, mails, people) { var m = get('meta', { v: 0, log: [] }); if (m.v !== baseV) { var e = new Error('conflict'); e.conflict = true; return later().then(function () { throw e; }); }
      var kd = get('kd', {}); Object.keys(changes).forEach(function (k) { kd[k] = changes[k]; }); set('kd', kd);
      var fs = get('files', {}); (files || []).forEach(function (f) { if (f.del) delete fs[f.id]; else { var s = ''; for (var i = 0; i < f.blob.b.length; i++) s += String.fromCharCode(f.blob.b[i] & 255); fs[f.id] = { name: f.blob.n, mime: f.blob.m, data: btoa(s) }; } }); set('files', fs);
      if (mails && mails.length) { var mq = get('mq', []); mails.forEach(function (m) { mq.push({ id: m.id, to: m.to, cc: m.cc, subject: m.subject, atts: m.atts.map(function (a) { return a.blob.n + ':' + a.blob.b.length; }) }); }); set('mq', mq); }
      if (pubs && Object.keys(pubs).length) { var pb = get('pub', {}); Object.keys(pubs).forEach(function (t) { pb[t] = pubs[t]; }); set('pub', pb); }
      if (people && people.length) { var us = get('users', {}); Object.keys(us).forEach(function (i) { var p = people.filter(function (q) { return q.name.toLowerCase() === us[i].name.toLowerCase(); })[0]; us[i].active = !!(p && p.active); us[i].admin = !!(p && p.admin); }); set('users', us); }
      var tr = get('trail', []); tr.unshift({ at: Date.now(), by: (get('users', {})[cur] || {}).name || '', k: Object.keys(changes) }); set('trail', tr.slice(0, 200));
      m.log = (m.log || []).concat([{ v: m.v + 1, k: Object.keys(changes) }]).slice(-60); m.v++; set('meta', m); window.__kfbWrites = (window.__kfbWrites || 0) + Object.keys(changes).length + 1; return later(m.v); },
    fetchSince: function (v) { var m = get('meta', { v: 0, log: [] }), kd = get('kd', {}), docs = {}, keys = {};
      if (!m.log.length || m.log[0].v > v + 1) return later({ docs: kd, v: m.v, full: true });
      m.log.forEach(function (x) { if (x.v > v) x.k.forEach(function (k) { keys[k] = 1; }); }); Object.keys(keys).forEach(function (k) { docs[k] = kd[k] == null ? null : kd[k]; }); return later({ docs: docs, v: m.v }); },
    watch: function (cb, lost) { setInterval(function () { var m = cur && get('users', {})[cur]; if (m && m.active === false && lost) lost(); }, 700); var last = get('meta', { v: 0 }).v; function chk() { var v = get('meta', { v: 0 }).v; if (v !== last) { last = v; cb(v); } } window.addEventListener('storage', function (e) { if (e.key === P + 'meta') chk(); }); setInterval(chk, 700); },
    getFile: function (id) { return later(get('files', {})[id] || null); },
    trail: function (n) { return later({ on: true, rows: get('trail', []).slice(0, n) }); },
    queuePin: function (email, pass, name, admin, active) { var q = get('pinq', []); q.push({ email: email }); set('pinq', q); var a = get('auth', {}), u = get('users', {}), uid = a[email] ? a[email].uid : 'u' + Math.random().toString(36).slice(2, 9);
      a[email] = { p: pass, uid: uid }; set('auth', a); u[uid] = { name: name, admin: !!admin, active: active !== false }; set('users', u); return later(); },
    getPub: function (t) { return later(get('pub', {})[t] || null); },
    getSys: function (k) { return later(get('sys', {})[k] || null); },
    _add: function (email, pass, name, admin) { var a = get('auth', {}); 
      var uid = 'u' + Math.random().toString(36).slice(2, 9); a[email] = { p: pass, uid: uid }; set('auth', a); var u = get('users', {}); u[uid] = { name: name, admin: !!admin, active: true }; set('users', u); return later({}); },
    setup: function (name, pass, docs, people) { var me = this; return me._add(window.KFB.emailOf(name), pass, name, true).then(function () {
      set('setup', { by: name }); set('kd', docs); set('meta', { v: 1, log: [] });
      })
      .then(function () { return me.signIn(window.KFB.emailOf(name), pass); }); }
  };
})();

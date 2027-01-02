// drives a PR on the server side, step by step, the way the screens do. legacy=true: types every date, no routing (old app)
exports.drive = (p, no, upto, o = {}) => p.evaluate(async ([no, upto, o]) => {
  const call = (fn, ...a) => new Promise(r => google.script.run.withSuccessHandler(r).withFailureHandler(e => r({ ERR: e.message }))[fn](S.token, ...a)), log = [], td = '2027-01-01';
  window.__sup = window.__sup || (await call('listSuppliers')); const sup = (__sup.list || __sup)[0];
  let d = await call('getPR', no); if (d.pr.Status === 'Acknowledged' || d.pr.Status === 'For assessment') { const r = await call('startProcessing', no); if (r.ERR) log.push('start ' + r.ERR); d = await call('getPR', no); }
  const X = { eresult: 'Complied', presult: 'Responsive', pgneed: 'No', outcome: 'x', form: /DA|SVP|DC/.test(d.pr.Mode) ? 'SNOD (goods)' : 'SNOSS (services)', items: '', attached: 'Yes', venues: 'A, B, C', round: '', prevNo: '', prevSent: '', via: 'KAIROS', amount: '90000', paymode: 'Regular disbursement (PU processes)', items2: '', from: td, to: '2027-01-08', newpr: '', avail: '2', notavail: '0', term: '30 days', quotes: JSON.stringify([{ id: sup.id, name: sup.name, amount: '90000', date: td }]), lack: '', got: JSON.stringify([sup.id]), notes: '', bur: '27-01-0012', fund: 'CAF', poPrepared: td, intended: '2027-01-15', posted: td, closing: td };
  const gen = (x, f) => f.type === 'select' && f.options.indexOf(X[f.key]) < 0 ? f.options[0] : X[f.key] !== undefined ? X[f.key] : f.type === 'date' ? td : f.type === 'supplier' ? sup.id : f.type === 'select' ? String((f.options || f.opts || f.choices || [''])[0]) : f.type === 'num' ? '2' : f.type === 'money' ? '90000' : f.type === 'auto' || f.type === 'calc' || f.type === 'prlink' ? undefined : 'x';
  const ms = (d.ms || []).map(x => x.id).filter(x => x !== 'spaf'); ms.sort((a, b) => (a === 'deliv') - (b === 'deliv')); const order = ms.filter(x => !/^(filecopy|coatx|impl)$/.test(x)).concat(ms.filter(x => /^(filecopy|coatx|impl)$/.test(x)));
  for (const id of order) { if (id === upto) break; d = await call('getPR', no); let x = d.ms.filter(y => y.id === id)[0]; if (!x || !x.applicable || x.done || (o.keep && x.flag)) continue; const post = /^(filecopy|coatx|impl)$/.test(id);
    if (post && !(d.turnover || {}).receivedAt) { let r = await call('turnOver', no, { docs: [{ name: 'PR', on: true }], remarks: '' }); if (r.ERR && !o.legacy) log.push('turn ' + r.ERR); r = await call('receiveTurnover', no); if (r.ERR) log.push('recv ' + r.ERR); }
    const T = (d.tran || {})[id] || [], routed = T.reduce((a, t) => a.concat([t.out, t.back]), []).filter(Boolean);
    const val = (pred) => { const v = Object.assign({}, x.values); x.fields.forEach(f => { if (!pred(f)) return; const g = gen(x, f); if (g !== undefined && !v[f.key]) v[f.key] = g; }); return v; };
    const save = async v => { const r = post ? await call('saveMilestone', no, id, v) : await call('saveSteps', no, [[id, v]]); if (r.ERR) log.push(id + ' save: ' + r.ERR); return r; };
    const after = f => routed.includes(f.key) || /^(funded|bur|scan|presented|presult|issued|conformed|reso|resodate|hope|cleared|rcvd|rcvdBy)$/.test(f.key) && T.length;
    if (o.legacy && /^(endorse|coatx|impl|aprapp)$/.test(id)) { await save(val(f => true)); }
    else { await save(val(f => !after(f)));
      for (let i = 0; i < T.length; i++) { let r = await call('handToRP', no, id, i, ''); if (r.ERR) { log.push(id + ' hand: ' + r.ERR); continue; }
        const it = (await call('docsOut')).filter(z => z.pr === no && z.step === id && z.state !== 'done').pop(); if (!it) { log.push(id + ' no item'); continue; }
        r = await call('rpGotPapers', [it.id]); if (r.ERR) log.push('got ' + r.ERR); r = await call('rpRelease', it.id, td, 'X', ''); if (r.ERR) log.push('rel ' + r.ERR);
        if (it.back) { r = await call('rpReceiveBack', it.id, td, '', false); if (r.ERR) log.push('back ' + r.ERR); r = await call('rpForward', it.id, td); if (r.ERR) log.push('fwd ' + r.ERR); } }
      if (T.length) { const r = await call('pickUpPapers', no, 'x'); if (r.ERR) log.push('pick ' + r.ERR); }
      d = await call('getPR', no); x = d.ms.filter(y => y.id === id)[0]; if (!x.done) await save(val(f => !routed.includes(f.key))); }
    d = await call('getPR', no); x = d.ms.filter(y => y.id === id)[0]; if (!x.done) { log.push(id + ' NOT DONE missing:' + x.fields.filter(f => !f.opt && !x.values[f.key]).map(f => f.key) + ' tr ' + JSON.stringify((d.tr || []).filter(t => t.step === id)).slice(0, 400)); if (!o.go) break; } }
  d = await call('getPR', no); return { log, s: d.pr.Status, pa: d.pr.Processed_At, ms: d.ms.filter(x => x.applicable).map(x => x.id + (x.done ? '+' : '-')).join(' ') }; }, [no, upto, o]);

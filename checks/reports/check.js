// node checks/reports/check.js [index.html] : takes made-up PRs of every mode to Completed, then reads the three reports and the Dashboard.
const { open } = require('./open.js'), { drive } = require('./drive.js'); let bad = 0;
const ok = (c, n, x) => { if (!c) bad++; console.log((c ? 'ok   ' : (process.env.GITHUB_ACTIONS ? '::error::' : 'FAIL ')) + n + (c ? '' : ' ' + (JSON.stringify(x) || '').slice(0, 700))); };
(async () => {
  const p = await open(process.argv[2] || 'index.html'), td = '2027-01-01';
  const rep = async (k, q) => { const r = await p.srv('getReport', k, q); if (r.ERR) throw new Error(k + ': ' + r.ERR); return Object.fromEntries(r.rows.map(x => [x.no, x])); };
  const before = await rep('ppa', '2027-Q1');
  await drive(p, '26-0004', 'rfql');
  let r = await p.srv('saveSteps', '26-0004', [['rfql', { prepared: td, from: td, to: td, venues: 'A, B, C', sent: td, evfrom: '2027-01-20', evto: '2027-01-22' }]]); ok(!r.ERR, 'Lease of Venue event date saved', r.ERR);
  await drive(p, '26-0004', 'recommend'); ok(!(await rep('ec', '2027-01'))['26-0004'], 'Lease of Venue with only the NOA conformed is not an executed contract yet');
  const T = { '26-0001': ['SVP', '30 days'], '26-0002': ['DA', '30 working days'], '26-0003': ['DC'], '26-0004': ['Lease of Venue', 'January 20-22, 2027'], '26-0005': ['PS-DBM', 'n/a'], '26-0008': ['SVP', '30 days'] };
  for (const no in T) { r = await drive(p, no); ok(r.s === 'Completed', T[no][0] + ' ' + no + ' reaches Completed', r); }
  const ec = await rep('ec', '2027-01'), pmr = await rep('pmr', '2027-S1'), coa = await rep('ppa', '2027-Q1'), d = await p.srv('getDashboard'), dash = Object.fromEntries((d.rows || []).map(x => [x.no, x]));
  for (const no in T) { const n = T[no][0] + ' ' + no, e = ec[no], m = pmr[no], a = coa[no], h = dash[no];
    ok(!!e, n + ': listed in Executed Contracts'); ok(!!m && m.done, n + ': completed in the PMR', m); ok(!!a, n + ': listed in the COA report'); if (!e || !m || !a || !h) { bad++; continue; }
    ok(!!e.sup, n + ': supplier', e); ok(e.amt > 0, n + ': amount', e); ok(!!e.term && (!T[no][1] || e.term === T[no][1]), n + ': contract term', e);
    ok([m, a, h].every(x => x.amt === e.amt && x.conf === e.conf), n + ': same amount and conforme date in all reports and the Dashboard', [e, m, a, h]);
    const miss = Object.keys(m.dates).filter(k => !m.dates[k] && !/^(deliv|insp)$/.test(k)); ok(!miss.length, n + ': PMR dates', miss); }   // delivery and inspection are typed by staff
  const k = ['amt', 'sup', 'term', 'conf']; ok(Object.keys(before).filter(n => !T[n]).every(n => coa[n] && k.every(f => before[n][f] === coa[n][f] && (f === 'term' || before[n][f]))), 'PRs recorded in the older format still fill in');
  await p.evaluate(() => setView('rep')); await p.waitForSelector('.rpt tbody tr'); ok(!/missing/.test(await p.innerText('#repBody')), 'no "missing" on the Executed Contracts page');
  ok(!p.errs.length, 'no page errors', p.errs); await p.b.close();
  console.log(bad ? bad + ' FAILED: do not put this update live' : 'ALL OK'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log((process.env.GITHUB_ACTIONS ? '::error::' : '') + 'The check could not finish: ' + e.message); process.exit(1); });

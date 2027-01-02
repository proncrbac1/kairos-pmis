// Opens index.html in a browser with a stand-in store (made-up data only; nothing reaches Firebase) and signs in.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const page = f => { const s = fs.readFileSync(f, 'utf8'), a = s.indexOf('<script src="https://www.gstatic.com/firebasejs'), b = s.indexOf('/* KAIROS on Firebase · runtime.'), c = s.lastIndexOf('<script>', b);
  if (a < 0 || b < 0 || c < 0) throw new Error('index.html has changed: the Firebase part was not found');
  return s.slice(0, a) + '<script>' + fs.readFileSync(path.join(__dirname, 'store-fake.js'), 'utf8') + '</script>' + s.slice(c); };
exports.open = async f => {
  const b = await chromium.launch(), html = page(f), c = await b.newContext({ viewport: { width: 1280, height: 860 }, timezoneId: 'Asia/Manila' });
  await c.clock.install({ time: new Date('2027-01-05T09:00:00+08:00') });   // the same day on every run
  await c.route('**/*', r => r.request().url() === 'https://k.test/' ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort());
  const p = await c.newPage(); p.setDefaultTimeout(20000); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  const pin = String(100000 + Math.floor(Math.random() * 900000));
  await p.goto('https://k.test/'); await p.waitForSelector('#kfbSetup'); await p.fill('#kfbN', 'Admin Demo'); await p.fill('#kfbP', pin); await p.fill('#kfbP2', pin);
  await Promise.all([p.waitForNavigation(), p.click('#kfbGo')]); await p.waitForFunction(() => !document.querySelector('#kfbSetup') && document.querySelector('#lgName') && window.google); await p.waitForTimeout(300);
  await p.fill('#lgName', 'Admin Demo'); await p.fill('#lgPin', pin); await p.click('#lgBtn'); await p.waitForFunction(() => typeof S !== 'undefined' && S.token && S.user); await p.waitForTimeout(700);
  p.srv = (fn, ...a) => p.evaluate(([fn, a]) => new Promise(r => google.script.run.withSuccessHandler(r).withFailureHandler(e => r({ ERR: e.message }))[fn](S.token, ...a)), [fn, a]);
  p.b = b; return p; };

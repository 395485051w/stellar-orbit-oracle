import crypto from 'crypto'; import fs from 'fs';
const r = await fetch('https://api.coingecko.com/api/v3/derivatives');
if (!r.ok) throw new Error('CoinGecko ' + r.status);
const rows = await r.json();
const contracts = rows.filter(x => x.funding_rate != null).slice(0, 100)
  .map(x => ({ m: x.market, s: x.symbol, p: x.price, b: x.basis, f: x.funding_rate, oi: x.open_interest }))
  .sort((a, b) => (a.m + a.s).localeCompare(b.m + b.s));
const alerts = contracts.filter(c => Math.abs(c.f) >= 0.05 || Math.abs(c.b) >= 0.2 ||
  (c.f !== 0 && c.b !== 0 && Math.sign(c.f) !== Math.sign(c.b)))
  .map(c => ({ s: c.s, m: c.m, f: c.f, b: c.b }));
const snap = { ts: new Date().toISOString(), source: 'CoinGecko /derivatives', contracts, alerts };
const canonical = JSON.stringify(snap);
snap.sha256 = crypto.createHash('sha256').update(canonical).digest('hex');
fs.writeFileSync(new URL('./snapshot.json', import.meta.url), JSON.stringify(snap, null, 2));
console.log('contracts', contracts.length, 'alerts', alerts.length, 'sha256', snap.sha256);

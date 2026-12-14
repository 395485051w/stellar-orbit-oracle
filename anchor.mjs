import fs from 'fs';
import * as Stellar from '@stellar/stellar-sdk';
import { appendHistory, readHistory } from './history.mjs';
const HORIZON = 'https://horizon-testnet.stellar.org';
const server = new Stellar.Horizon.Server(HORIZON);
const keyFile = new URL('./testnet-key.json', import.meta.url);
let kp;
if (fs.existsSync(keyFile)) {
  kp = Stellar.Keypair.fromSecret(JSON.parse(fs.readFileSync(keyFile)).secret);
} else {
  kp = Stellar.Keypair.random();
  const fb = await fetch(`https://friendbot.stellar.org/?addr=${kp.publicKey()}`);
  if (!fb.ok) throw new Error('friendbot ' + fb.status);
  fs.writeFileSync(keyFile, JSON.stringify({ public: kp.publicKey(), secret: kp.secret() }), { mode: 0o600 });
  console.log('funded new testnet account', kp.publicKey());
}
const snap = JSON.parse(fs.readFileSync(new URL('./snapshot.json', import.meta.url)));
const account = await server.loadAccount(kp.publicKey());
const tx = new Stellar.TransactionBuilder(account, {
  fee: Stellar.BASE_FEE, networkPassphrase: Stellar.Networks.TESTNET,
})
  .addOperation(Stellar.Operation.manageData({ name: 'funding_snapshot_sha256', value: snap.sha256.slice(0, 64) }))
  .addOperation(Stellar.Operation.manageData({ name: 'funding_snapshot_ts', value: snap.ts }))
  .addOperation(Stellar.Operation.manageData({ name: 'funding_alerts', value: String(snap.alerts.length) }))
  .addMemo(Stellar.Memo.text('orbit-funding-oracle'))
  .setTimeout(60).build();
tx.sign(kp);
const res = await server.submitTransaction(tx);
console.log('anchored tx', res.hash, 'account', kp.publicKey());
fs.writeFileSync(new URL('./anchor-result.json', import.meta.url),
  JSON.stringify({ tx: res.hash, account: kp.publicKey(), sha256: snap.sha256, ts: snap.ts }, null, 2));
// Record in history.json (dashboard source) and archive the full snapshot
// under snapshots/ so this entry stays verifiable after later anchors
// overwrite the account's manageData entries.
const { appended } = appendHistory({
  snap, tx: res.hash, account: kp.publicKey(),
  anchoredAt: res.created_at || new Date().toISOString(),
});
console.log(appended ? 'history.json appended' : 'already in history.json',
  `(${readHistory().length} entries)`);

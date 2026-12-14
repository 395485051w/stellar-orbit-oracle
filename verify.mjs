// Verify a saved snapshot against its on-chain anchor.
//
// Latest anchor (account manageData entries):
//   node verify.mjs [accountId]
// Any historical anchor (that transaction's manageData operations — use
// this for older history.json entries, whose data entries have since been
// overwritten by newer anchors):
//   node verify.mjs --tx <txHash> --snapshot snapshots/<sha-prefix>.json
import fs from 'fs'; import crypto from 'crypto';

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};
const txHash = opt('--tx');
const snapshotPath = opt('--snapshot') || './snapshot.json';
const accountId = args.find((a) => !a.startsWith('--') && a !== txHash && a !== snapshotPath) ||
  JSON.parse(fs.readFileSync(new URL('./anchor-result.json', import.meta.url))).account;

const snap = JSON.parse(fs.readFileSync(new URL(snapshotPath, import.meta.url)));
const { sha256, ...rest } = snap;
const recomputed = crypto.createHash('sha256').update(JSON.stringify(rest)).digest('hex');

console.log('snapshot file ', snapshotPath);
console.log('snapshot hash ', sha256);
console.log('recomputed    ', recomputed);
let onChain;
if (txHash) {
  const r = await fetch(`https://horizon-testnet.stellar.org/transactions/${txHash}/operations`);
  if (!r.ok) throw new Error('Horizon ' + r.status);
  const ops = (await r.json())._embedded.records;
  const op = ops.find((o) => o.type === 'manage_data' && o.name === 'funding_snapshot_sha256');
  if (!op) throw new Error('no funding_snapshot_sha256 operation in tx ' + txHash);
  onChain = Buffer.from(op.value, 'base64').toString();
  console.log('tx            ', txHash);
} else {
  const r = await fetch(`https://horizon-testnet.stellar.org/accounts/${accountId}`);
  if (!r.ok) throw new Error('Horizon ' + r.status);
  const acct = await r.json();
  onChain = Buffer.from(acct.data.funding_snapshot_sha256, 'base64').toString();
  console.log('account       ', accountId);
}
console.log('on-chain      ', onChain);
console.log(onChain === sha256 && recomputed === sha256 ? 'MATCH ✓' : 'MISMATCH ✗');
process.exit(onChain === sha256 && recomputed === sha256 ? 0 : 1);

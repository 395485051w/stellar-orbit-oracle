// Shared history recording for Orbit Funding Oracle.
//
// history.json is the append-only (by convention) log the dashboard reads:
// one entry per anchored snapshot, with headline metrics and the alert list.
// Each anchored snapshot is also archived under snapshots/<sha-prefix>.json
// so any historical entry can be re-hashed and checked against its tx.
//
// CLI: `node history.mjs backfill` records the current snapshot.json +
// anchor-result.json pair if it is not already in history.json (used once
// to seed the first entry, which predates history recording).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.dirname(fileURLToPath(import.meta.url));
export const HISTORY_PATH = path.join(root, 'history.json');

export function computeMetrics(snap) {
  const cs = snap.contracts || [];
  const byAbs = (key) => cs.reduce((best, c) =>
    (best === null || Math.abs(c[key]) > Math.abs(best[key]) ? c : best), null);
  const fundings = cs.map((c) => c.f).sort((a, b) => a - b);
  const median = fundings.length
    ? fundings[Math.floor(fundings.length / 2)] : null;
  const maxF = byAbs('f');
  const maxB = byAbs('b');
  return {
    contracts: cs.length,
    alerts: (snap.alerts || []).length,
    extremeFunding: cs.filter((c) => Math.abs(c.f) >= 0.05).length,
    basisExtremes: cs.filter((c) => Math.abs(c.b) >= 0.2).length,
    divergences: cs.filter((c) =>
      c.f !== 0 && c.b !== 0 && Math.sign(c.f) !== Math.sign(c.b)).length,
    medianFunding: median,
    maxAbsFunding: maxF ? { s: maxF.s, m: maxF.m, f: maxF.f } : null,
    maxAbsBasis: maxB ? { s: maxB.s, m: maxB.m, b: maxB.b } : null,
  };
}

export function readHistory() {
  if (!fs.existsSync(HISTORY_PATH)) return [];
  const parsed = JSON.parse(fs.readFileSync(HISTORY_PATH, 'utf8'));
  return Array.isArray(parsed) ? parsed : (parsed.entries || []);
}

// Archive the full snapshot next to history.json; returns repo-relative path.
export function archiveSnapshot(snap) {
  const dir = path.join(root, 'snapshots');
  fs.mkdirSync(dir, { recursive: true });
  const rel = `snapshots/${snap.sha256.slice(0, 12)}.json`;
  fs.writeFileSync(path.join(root, rel), JSON.stringify(snap, null, 2));
  return rel;
}

// Append one anchored snapshot to history.json (deduped by sha256).
// Returns { entry, appended }.
export function appendHistory({ snap, tx, account, anchoredAt }) {
  const snapshotFile = archiveSnapshot(snap);
  const entries = readHistory();
  const existing = entries.find((e) => e.sha256 === snap.sha256);
  if (existing) return { entry: existing, appended: false };
  const entry = {
    ts: snap.ts,
    anchoredAt: anchoredAt || null,
    sha256: snap.sha256,
    tx,
    account,
    network: 'testnet',
    explorer: `https://stellar.expert/explorer/testnet/tx/${tx}`,
    snapshotFile,
    metrics: computeMetrics(snap),
    alerts: snap.alerts || [],
  };
  entries.push(entry);
  entries.sort((a, b) => a.ts.localeCompare(b.ts));
  fs.writeFileSync(HISTORY_PATH, JSON.stringify(entries, null, 2));
  return { entry, appended: true };
}

if (process.argv[2] === 'backfill') {
  const snap = JSON.parse(fs.readFileSync(path.join(root, 'snapshot.json'), 'utf8'));
  const anchor = JSON.parse(fs.readFileSync(path.join(root, 'anchor-result.json'), 'utf8'));
  if (anchor.sha256 !== snap.sha256) {
    throw new Error('snapshot.json does not match anchor-result.json; refusing to backfill');
  }
  let anchoredAt = null;
  try {
    const r = await fetch(`https://horizon-testnet.stellar.org/transactions/${anchor.tx}`);
    if (r.ok) anchoredAt = (await r.json()).created_at || null;
  } catch { /* anchoredAt stays null; entry is still valid */ }
  const { entry, appended } = appendHistory({
    snap, tx: anchor.tx, account: anchor.account, anchoredAt,
  });
  console.log(appended ? 'backfilled' : 'already in history', entry.ts, entry.sha256.slice(0, 12), entry.tx);
}

# Orbit Funding Oracle — Stellar Hacks: Full Orbit

Anchors perpetual funding-rate / basis crowding snapshots on Stellar testnet,
so any trader can verify later exactly what the monitor showed at a given time —
no trust in screenshots, no editable history.

Built during Stellar Hacks: Full Orbit (Dec 14–29, 2026). New work; the
off-chain funding/basis computation reuses concepts from our earlier
Funding & Basis Monitor (disclosed), the Stellar anchoring layer is new.

## How it works
1. `snapshot.mjs` fetches CoinGecko derivatives data (keyless), computes
   crowding alerts (extreme funding, basis extremes, funding/basis divergence)
   over the top 100 perpetual contracts.
2. The snapshot is canonicalized as JSON and SHA-256 hashed.
3. `anchor.mjs` writes the hash, snapshot timestamp and alert count to a
   Stellar testnet account via `manageData` entries
   (`funding_snapshot_sha256`, `funding_snapshot_ts`, `funding_alerts`) in a
   transaction memo'd `orbit-funding-oracle`, producing a verifiable
   transaction hash judges can check on Horizon / stellar.expert. It then
   appends the entry (timestamp, hash, tx, headline metrics, alerts) to
   `history.json` and archives the full snapshot under `snapshots/`, so every
   historical entry stays verifiable after later anchors overwrite the
   account's data entries.
4. `index.html` is a self-contained dashboard (no external assets/CDN) that
   reads `history.json` and shows the latest snapshot's headline metrics and
   alerts plus the full anchored history with stellar.expert links.
5. `verify.mjs` recomputes the hash from a saved snapshot and compares it
   with the on-chain value — the account's current data entry for the latest
   anchor, or a specific transaction's `manageData` operation for any
   historical entry.

## Run
```bash
npm install
node snapshot.mjs            # writes snapshot.json + prints hash
node anchor.mjs              # anchors on testnet (reuses testnet-key.json, gitignored;
                             #   friendbot-funds a new keypair if none exists),
                             #   appends history.json, archives snapshots/<sha-prefix>.json
node verify.mjs              # latest: on-chain hash vs snapshot.json → MATCH ✓
node verify.mjs --tx <txHash> --snapshot snapshots/<sha-prefix>.json
                             # any historical entry from history.json
python3 -m http.server 8000  # dashboard at http://localhost:8000
```
(`npm run snapshot|anchor|verify|dashboard` do the same.)

![Dashboard](docs/screenshot-1.png)
![Anchored history](docs/screenshot-2.png)

Demo video: `demo.mp4` (92s, slides + narration; script in `narration.txt`,
regenerate media with `python3 make-media.py`).

## Hourly anchoring
`./hourly.sh` runs snapshot → anchor → verify and appends to
`logs/hourly.log`. Cron example:
```
0 * * * * /path/to/stellar-hacks/hourly.sh
```

## Anchored so far
Testnet account `GBJ2JNMAWGOXJ7DXKF3WJMVJU7ZJYLVKC4A47R3YXJBNISRYJPTEKDLS`.
Full log in `history.json`; each hourly run adds an entry. First anchors:
- 2026-12-14T16:25:05Z (100 contracts, 37 alerts), tx
  [`372225ab…faa02`](https://stellar.expert/explorer/testnet/tx/372225abe8edaebdea5a50b982278ca7aa6a2e92c2e9d33f9900f2baf11faa02)
- 2026-12-14T16:39:56Z (49 alerts), tx `1dfed85c27c2…`
- 2026-12-14T17:31:58Z (41 alerts), tx `3406e803b139…`

## Data source
Market data from the [CoinGecko](https://www.coingecko.com/en/api) derivatives
API (keyless); funding/basis values are shown as reported by CoinGecko.
Testnet only — no real funds.

## Status
- [x] Snapshot + hashing
- [x] Testnet anchoring (manageData + memo)
- [x] History recording (`history.json` + archived snapshots)
- [x] Dashboard page showing anchored history + alert trend (`index.html`)
- [x] Hourly anchoring script (`hourly.sh`, cron-ready)
- [x] Screenshots (`docs/`) and demo video (`demo.mp4`, 92s)
- [ ] Soroban contract registry (stretch — deprioritized)

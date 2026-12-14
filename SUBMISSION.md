# DoraHacks submission draft — Stellar Hacks: Full Orbit (deadline Dec 29, 12:00 PST)

**Project:** Orbit Funding Oracle
**One-liner:** Hourly funding/basis crowding snapshots, SHA-256 hashed and
anchored on Stellar testnet, so anyone can verify what the monitor showed —
no editable history.

**Description:** Perp dashboards show positioning now, but history can be
rewritten. Orbit Funding Oracle snapshots the top 100 perpetual contracts
(CoinGecko derivatives), computes crowding alerts (extreme funding, basis
extremes, funding/basis divergence), hashes the snapshot, and writes the hash
to a Stellar testnet account via manageData in a memo'd transaction. The
dashboard shows the latest snapshot, alert trend, and full anchored history
with stellar.expert links; `verify.mjs` re-hashes any archived snapshot and
compares against the on-chain hash (MATCH ✓). Built Dec 14–29, 2026;
off-chain computation reuses concepts from our earlier Funding & Basis
Monitor (disclosed), Stellar anchoring layer is new. Testnet only.

**Links to fill at submit:**
- GitHub: https://github.com/395485051w/stellar-orbit-oracle (pending creation)
- Demo video: upload demo.mp4 (92s) to YouTube, paste link
- Screenshots: docs/screenshot-1.png, docs/screenshot-2.png
- Testnet account: GBJ2JNMAWGOXJ7DXKF3WJMVJU7ZJYLVKC4A47R3YXJBNISRYJPTEKDLS
- Sample tx: 372225abe8edaebdea5a50b982278ca7aa6a2e92c2e9d33f9900f2baf11faa02

**Repo push checklist (parent, via logged-in browser + github push_files):**
1. Create public repo `stellar-orbit-oracle` in browser (App create = 403).
2. Push all files EXCEPT testnet-key.json, node_modules/, logs/, narration.mp3.
   Include: README.md, index.html, *.mjs, hourly.sh, make-media.py,
   history.json, snapshot.json, snapshots/, docs/, slides/, demo.mp4
   (binary — push_files is UTF-8 only; upload demo.mp4 + PNGs via browser
   upload if push_files rejects binary, or host video on YouTube only).
3. Set repo About: description + website (dashboard Pages if enabled),
   topics: stellar, stellar-hacks, funding-rate, oracle.
4. Enable GitHub Pages (main/root) for live dashboard.
5. Before Dec 29: run hourly.sh via cron to accumulate anchors, refresh
   screenshots/video numbers, submit on DoraHacks (account ready, profile done).

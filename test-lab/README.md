# AI test lab (backup, 2026-12-29)
The scripts that play AI vs AI games in headless Edge on Windows. Not part of the game.
- `server.py` serves a copy of the repo (`base/`) and the AI variants on 127.0.0.1:8799.
- `run.py KEY VARIANT JOBS PARTS EXTRA` plays a job list; results go to `out/KEY.jsonl`.
- `drill.js` plays one game; `worker.js` runs the jobs. `aztecs.js`, `buffs.js`, `opens.js`, `tweaks.js`, `spam.js`, `swaps.js` and `extreme.js` hold the lists tested.
- `vs.py`, `azl.py`, `buf.py`, `opn.py` and `twk2.py` summarise results.
- `variants/full5` became the real AI in v0.11.124.
To use it again, copy the repo into `base/` and make `out/` and `prof/`.

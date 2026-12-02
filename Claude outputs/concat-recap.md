# Concat pilot — wrap-up recap (paste into a new chat)

Owner: VIEENT. Goal: replace CapCut for repeated video jobs, first for the TikTok channel **"Đĩa Nhạc Quê Hương"** (lyric videos: MV + word-by-word lyrics + title + artist). Status: staff build flow works on the owner's Mac. It is NOT part of the internal website (UI-OPS) — decided to keep it as a separate local toolkit.

## The tool
- **Concat 0.2.13** (github.com/jub0t/Concat): free, local, AGPL video editor, beta. Has an MCP server: `concat --mcp headless` (no window) which lets scripts create/edit/export projects.
- Headless MCP and the GUI window cannot share one project (project lock). Quit the Concat window before running builds.
- No official "open this folder/project" command or deep link (opening a folder errors "cannot open files in the 'folder' format"); a "live mode" is only a proposal (issue #337).
- Unsigned build notes for staff: Windows SmartScreen warning; macOS `xattr -dr com.apple.quarantine /Applications/Concat.app`.

## Where everything lives (owner's Mac)
`~/Downloads/vieent batch/concat-dia-nhac-que-huong/`
- `templates/dnqh-lyric` — Concat template, one slot (media id `m6` = the MV).
- `build_lyric_video.py` — takes a job project + LRC + title + artist (+ offset ms) and places the title/artist and one clip per word (word-by-word lyrics) into the project file.
- `make_lyric_video.py` — ONE command: MV + enhanced LRC + title + artist [+ `--offset-ms`, `--out-dir`, `--no-export`, `--crf`, `--concat`] → template_instantiate → project_save → project_close → build_lyric_video.py → project_open → export_start → export_wait → `<out>/<slug>.mp4` plus the editable job folder `<out>/<slug>/`. Refuses to overwrite an existing job folder. Talks to Concat by newline-delimited JSON-RPC over stdio.
- `zing2lrc.py` — converts Zing/ZMP3 lyric JSON to enhanced (word-timed) LRC; drops empty/stray rows.
- `dnqh_helper.py` + `start-helper.command` — local web server `http://127.0.0.1:7421` (127.0.0.1 only, offline). Vietnamese form: pick MV + LRC, title, artist, offset → progress → finished video path. API: `GET /status`, `PUT /upload`, `POST /jobs`, `GET /jobs/<id>`, `GET /jobs/<id>/open`. CORS only for `DNQH_ORIGINS`; jobs may only use files uploaded to `_inbox`. Env: `DNQH_PORT`, `DNQH_OUT`, `DNQH_ORIGINS`. Outputs go to `~/Videos/dnqh/<timestamp>/`, history in `jobs.jsonl`, uploads in `_inbox`.
- Sample files: `mv.mp4`, `nen-doi.lrc`, `bai-moi.lrc`.

## How to run
1. One-time (Homebrew Python needs a venv): `python3 -m venv .venv && source .venv/bin/activate && pip install pillow`.
2. Command line: `python3 make_lyric_video.py --mv mv.mp4 --lrc song.lrc --title "NÊN ĐÔI" --artist "NHƯ NGỌC" [--offset-ms 24930]`.
3. Or double-click `start-helper.command`, open the form, fill, wait for the video.
4. Lyric timing: the owner's own **Lyric Timer** artifact (word-by-word timing → enhanced LRC): https://claude.ai/artifact/2YEaHpVQh3E34LE8gwn1PW . Zing JSON → `zing2lrc.py`.
5. Vietnamese staff guide draft (still has [CẦN KIỂM TRA] marks; needs helper steps: venv, start-helper.command, Accessibility permission): https://claude.ai/artifact/4cDzDquazuhm7QACkK765s

## "Edit in Concat" button (helper's finished page) — works on macOS
Concat can't open a project from outside, so the helper launches Concat (`open -a Concat`, never with a folder path) and sends a REAL mouse click (JXA/CGEvent) on the first card of "Gần đây" (the newest project). Learned the hard way: System Events `click at` does not register in Concat's web view; AX name search failed; Terminal needs **Accessibility permission** (error -25211 otherwise); it only clicks if the Concat window was closed (headless `--mcp` processes of the same binary are ignored via `ps`); takes a few seconds. Fallback: staff click the project in "Gần đây" or "Mở dự án".

## Tested vs not
- Tested end to end on the owner's Mac (2026-12-01): build, render, helper form, Edit in Concat.
- NOT tested: Windows (click step is macOS-only; launch-only there; Concat path auto-detect exists), other staff machines (owner "not sure yet" which machines).

## Open questions / next steps
1. Does the title persist for the whole video? Is cropping the sides of the square MV OK? Full-length MV/audio? Is the font Dancing Script acceptable? Some Zing LRC lines share a start time for two words (e.g. "chưa"/"nên").
2. Style presets (STYLE dict in the builder + template variants) per channel.
3. Team sessions: video types, sizes, repeated CapCut tasks, subtitle style, LRC source, output folder + naming, machines; bring 2–3 real projects.
4. Then a house-style skill, fix the guide's open points, add helper steps to the guide.
5. Original idea (dropped for now): a UI-OPS page talking to the helper at 127.0.0.1:7421 and reporting finished jobs to the tracker (would need the production URL in `DNQH_ORIGINS`).

## Gotchas log
Pillow missing / "externally-managed-environment" → use a venv. "already exists: pick another --out-dir" → move/delete the old job. Raw JSON in a browser tab → stale page, hard refresh. "No osascript line" → the headless MCP counted as a running window. Doubled backslashes in a Windows path string from a sed edit → use a Python replace.

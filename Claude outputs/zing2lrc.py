#!/usr/bin/env python3
"""Zing/ZMP3 lyric JSON  ->  enhanced LRC (word-by-word).  python3 zing2lrc.py in.json out.lrc"""
import json, sys
def t(ms):
    return f"{ms//60000:02d}:{ms%60000//1000:02d}.{ms%1000//10:02d}"
data = json.load(open(sys.argv[1], encoding="utf-8"))
out, skipped = [], 0
for line in data:
    words = line.get("l") or []
    if len(words) < 2 and (not words or " " in words[0]["d"].strip()):   # empty rows / one pasted whole sentence
        skipped += 1
        continue
    out.append(f"[{t(words[0]['s'])}]" + " ".join(f"<{t(w['s'])}>{w['d']}" for w in words))
open(sys.argv[2], "w", encoding="utf-8").write("\n".join(out) + "\n")
print(f"{len(out)} lines written, {skipped} empty/stray rows skipped")

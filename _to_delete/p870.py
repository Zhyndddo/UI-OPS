def patch(p, pairs):
    s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a[:80],s.count(a))
        s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
# two cards again: "Sản phẩm mới" + ONE card for everything else (phái sinh / chuyển net / kho nhạc — picked inside the form)
s=open('lib/EntryFork.js',encoding='utf-8').read()
a=s.index('    ["phai_sinh", L("Bản phái sinh")')
b=s.index('  ];',a)
s=s[:a]+'''    // Round 870 — one card for the three derivative-like kinds; the form itself asks "Một bài gốc + các bản phái sinh / Chuyển net / Kho nhạc"
    ["phai_sinh", L("Phái sinh · Chuyển net · Kho nhạc"), L("Lofi, Remix, Speed up… của bài đã phát hành, hoặc cả danh sách bài để chuyển net / đưa vào kho nhạc.")],
'''+s[b:]
s=s.replace('flex: "1 1 220px"','flex: "1 1 260px"').replace('fontSize: 16, fontWeight: 800, color: on ? OR_DK : "#222", whiteSpace: "nowrap" }}','fontSize: 17, fontWeight: 800, color: on ? OR_DK : "#222" }}')
open('lib/EntryFork.js','w',encoding='utf-8').write(s)
for p,seg in [('lib/RightsFormPage.js','newphaisinh'),('lib/RightsFormPageDemo.js','newphaisinhdemo')]:
    patch(p,[('if (k === "phai_sinh" || k === "batch") { setCarry(','if (k === "phai_sinh") { setCarry('),
             (f'window.location.href = "/{seg}?fork=phai_sinh" + (k === "batch" ? "&batch=chuyen_net" : ""); }}',f'window.location.href = "/{seg}?fork=phai_sinh"; }}')])
for p in ['lib/EntryBridge.js','lib/EntryBridgeDemo.js']:
    patch(p,[('    let bq = ""; try { bq = new URLSearchParams(window.location.search).get("batch") || ""; } catch { /* ignore */ }\n    if (q === "phai_sinh" || q === "new") setBranch(q === "phai_sinh" && (bq === "chuyen_net" || bq === "kho_nhac") ? "batch" : q);   // Round 868 — the third card (chuyển net / kho nhạc)','    if (q === "phai_sinh" || q === "new") setBranch(q);'),
             ('bridge={{ ...c, matched, batch: branch === "batch" ? "chuyen_net" : "song", onBack:','bridge={{ ...c, matched, onBack:')])
for p in ['lib/PhaiSinhFormPage.js','lib/PhaiSinhFormPageDemo.js']:
    s=open(p,encoding='utf-8').read()
    a=s.index('  // Round 868 — the entry page card')
    b=s.index('  const setDefault = (k, v) =>')
    s=s[:a]+s[b:]
    open(p,'w',encoding='utf-8').write(s)

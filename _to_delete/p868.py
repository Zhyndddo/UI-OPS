def patch(p, pairs):
    s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a[:80],s.count(a))
        s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
patch('lib/EntryFork.js',[
('''    ["phai_sinh", L("Bản phái sinh"), L("Lofi, Remix, Speed up… của một bài hát đã phát hành (có thể gửi nhiều bản cùng lúc).")],
  ];''','''    ["phai_sinh", L("Bản phái sinh"), L("Lofi, Remix, Speed up… của một bài hát đã phát hành (có thể gửi nhiều bản cùng lúc).")],
    // Round 868 — the old second card is now two: derivatives of ONE song, and a whole LIST of songs (chuyển net = already released on Spotify, kho nhạc = not released yet). Same wording as the merged page.
    ["batch", L("Chuyển net / kho nhạc"), L("Cả danh sách bài: đã phát hành trên Spotify (chuyển net) hoặc chưa phát hành (kho nhạc).")],
  ];'''),
('flex: "1 1 260px"','flex: "1 1 220px"'),
])
for p,seg in [('lib/RightsFormPage.js','newphaisinh'),('lib/RightsFormPageDemo.js','newphaisinhdemo')]:
    s=open(p,encoding='utf-8').read()
    a=f'if (k === "phai_sinh") {{ setCarry('
    assert s.count(a)==1,p
    s=s.replace(a,'if (k === "phai_sinh" || k === "batch") { setCarry(')
    b=f'window.location.href = "/{seg}?fork=phai_sinh"; }}'
    assert s.count(b)==1,(p,'href')
    s=s.replace(b,f'window.location.href = "/{seg}?fork=phai_sinh" + (k === "batch" ? "&batch=chuyen_net" : ""); }}')
    open(p,'w',encoding='utf-8').write(s)
for p in ['lib/EntryBridge.js','lib/EntryBridgeDemo.js']:
    patch(p,[
('    if (q === "phai_sinh" || q === "new") setBranch(q);','    let bq = ""; try { bq = new URLSearchParams(window.location.search).get("batch") || ""; } catch { /* ignore */ }\n    if (q === "phai_sinh" || q === "new") setBranch(q === "phai_sinh" && (bq === "chuyen_net" || bq === "kho_nhac") ? "batch" : q);   // Round 868 — the third card (chuyển net / kho nhạc)'),
('bridge={{ ...c, matched, onBack:','bridge={{ ...c, matched, batch: branch === "batch" ? "chuyen_net" : "song", onBack:'),
    ])
for p in ['lib/PhaiSinhFormPage.js','lib/PhaiSinhFormPageDemo.js']:
    s=open(p,encoding='utf-8').read()
    a='  const setDefault = (k, v) =>'
    assert s.count(a)==1,p
    s=s.replace(a,'''  // Round 868 — the entry page card "Chuyển net / kho nhạc" (or back to "Bản phái sinh") sets the batch type through the bridge; runs again only when that choice changes
  useEffect(() => { const b = bridge?.batch; if (b === "chuyen_net" || b === "kho_nhac" || b === "song") setBatchType(b); }, [bridge?.batch]); // eslint-disable-line react-hooks/exhaustive-deps
'''+a,1)
    open(p,'w',encoding='utf-8').write(s)

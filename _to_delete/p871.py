def patch(p, pairs):
    s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a[:80],s.count(a))
        s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)

patch('lib/PhaiSinhFormPageDemo.js',[
('  const setDefault = (k, v) =>','''  // Round 871 — the merged upload page (UploadHubDemo) has ONE "Chuyển net / Kho nhạc" tab with a small checker (already released on Spotify?); it sets the batch type here through the bridge
  useEffect(() => { const b = bridge?.batch; if (b === "chuyen_net" || b === "kho_nhac") setBatchType(b); }, [bridge?.batch]); // eslint-disable-line react-hooks/exhaustive-deps
  const setDefault = (k, v) =>'''),
('<h1 style={{ fontSize: 26, margin: "26px 0 4px" }}>{L("Gửi bản phái sinh")}</h1>','<h1 style={{ fontSize: 26, margin: "26px 0 4px" }}>{bridge?.batch ? L(bridge.batch === "chuyen_net" ? "Chuyển net" : "Kho nhạc") : L("Gửi bản phái sinh")}</h1>'),
('<p style={{ color: "#555", marginTop: 0 }}>{L("Dành cho các phiên bản phái sinh (Lofi, Remix, Speed up…) của một bài hát đã phát hành. Vui lòng điền đủ các mục có dấu *.")}</p>','<p style={{ color: "#555", marginTop: 0 }}>{bridge?.batch === "chuyen_net" ? L("Chuyển cả danh sách bài đã phát hành trên Spotify sang VIEENT. Cần link Spotify hoặc mã UPC / ISRC của từng bài gốc. Vui lòng điền đủ các mục có dấu *.") : bridge?.batch === "kho_nhac" ? L("Đưa cả danh sách bài chưa phát hành vào kho nhạc của VIEENT. Vui lòng điền đủ các mục có dấu *.") : L("Dành cho các phiên bản phái sinh (Lofi, Remix, Speed up…) của một bài hát đã phát hành. Vui lòng điền đủ các mục có dấu *.")}</p>'),
])

s=open('lib/UploadHubDemo.js',encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:80]
    s=s.replace(a,b)
# header comments + kinds
rep('(Sản phẩm mới · Bản phái sinh · Kho nhạc · Chuyển net)','(Sản phẩm mới · Bản phái sinh · Chuyển net / Kho nhạc)')
rep('//  - URL: ?loai=moi|phai_sinh|kho_nhac|chuyen_net (kept in the address bar when switching, so it can be shared / reloaded)','//  - Round 871: Kho nhạc + Chuyển net are ONE tab ("batch") with a small checker "đã phát hành trên Spotify?" (yes = chuyển net: needs Spotify link or UPC / ISRC; no = kho nhạc)\n//  - URL: ?loai=moi|phai_sinh|batch[&batch=chuyen_net|kho_nhac] (old ?loai=kho_nhac / chuyen_net still open the batch tab) — kept in the address bar when switching, so it can be shared / reloaded')
a=s.index('  ["kho_nhac", "Kho nhạc"'); b=s.index('];',a)
s=s[:a]+'  ["batch", "Chuyển net / Kho nhạc", "Cả danh sách bài: đã phát hành (chuyển net) hoặc chưa (kho nhạc).", "Chọn khi bạn gửi CẢ DANH SÁCH bài gốc. Đã phát hành trên Spotify = chuyển net (cần link Spotify hoặc mã UPC / ISRC); chưa phát hành = đưa vào kho nhạc. Có file Excel mẫu và dán văn bản."],\n'+s[b:]
rep('const BATCH = { kho_nhac: "kho_nhac", chuyen_net: "chuyen_net" };\n','')
rep('function setUrl(kind) {','function setUrl(kind, bt) {')
rep('    if (BATCH[kind]) u.searchParams.set("batch", BATCH[kind]); else u.searchParams.delete("batch");','    if (kind === "batch") u.searchParams.set("batch", bt || "kho_nhac"); else u.searchParams.delete("batch");')
rep('  const [kind, setKind] = useState("");','  const [kind, setKind] = useState("");\n  const [bt, setBt] = useState("kho_nhac");   // batch type of the "Chuyển net / Kho nhạc" tab')
rep('''    let q = ""; try { q = new URLSearchParams(window.location.search).get("loai") || ""; } catch { /* ignore */ }
    const k = IDS.includes(q) ? q : "phai_sinh";
    setUrl(k);   // before the form of that tab mounts''','''    let q = "", b = ""; try { const sp = new URLSearchParams(window.location.search); q = sp.get("loai") || ""; b = sp.get("batch") || ""; } catch { /* ignore */ }
    let btype = b === "chuyen_net" ? "chuyen_net" : "kho_nhac";
    if (q === "chuyen_net" || q === "kho_nhac") { btype = q; q = "batch"; }   // old links
    const k = IDS.includes(q) ? q : "phai_sinh";
    setBt(btype); setUrl(k, btype);   // before the form of that tab mounts''')
rep('''  function pick(k) {
    if (k === kind) return;
    setUrl(k); setKind(k);''','''  function pickBt(v) { setBt(v); setUrl("batch", v); }
  function pick(k) {
    if (k === kind) return;
    setUrl(k, bt); setKind(k);''')
rep('''        {ready && !ok && (''','''        {kind === "batch" && (
          <div style={{ ...card, padding: "12px 14px", margin: "0 0 14px" }}>
            <b style={{ fontSize: 15 }}>{L("Các bài trong danh sách đã phát hành trên Spotify chưa?")}</b>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
              {[["chuyen_net", "Rồi — chuyển net"], ["kho_nhac", "Chưa — đưa vào kho nhạc"]].map(([v, t]) => (
                <button key={v} type="button" role="radio" aria-checked={bt === v} onClick={() => pickBt(v)}
                  style={{ flex: "1 1 200px", textAlign: "left", cursor: "pointer", fontFamily: "inherit", padding: "10px 12px", borderRadius: 12, fontWeight: 700, fontSize: 14, border: `2px solid ${bt === v ? OR : "#ddd"}`, background: bt === v ? "#FFF3E9" : "#fff", color: bt === v ? OR : "#222" }}>
                  {bt === v ? "● " : "○ "}{L(t)}
                </button>))}
            </div>
            <p style={{ ...hintS, margin: "8px 0 0" }}>{bt === "chuyen_net" ? L("Chuyển net: mỗi bài gốc cần link Spotify, hoặc mã UPC / ISRC.") : L("Kho nhạc: bài chưa phát hành, không cần link Spotify hay mã UPC / ISRC.")}</p>
          </div>)}
        {ready && !ok && (''')
rep('bridge={{ ...carry, matched: false, onBack: goBack, hideKind: true }} />','bridge={{ ...carry, matched: false, onBack: goBack, hideKind: true, ...(k === "batch" ? { batch: bt } : {}) }} />')
open('lib/UploadHubDemo.js','w',encoding='utf-8').write(s)

def patch(p, pairs):
    s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a[:70])
        s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
patch('lib/PhaiSinhHistory.js',[
('async function openOld(it, mode) {   // mode: "edit" | "clone"','async function openOld(it, mode) {   // mode: "edit" | "clone" | "suggest" (Round 863: after AR took it, changes become suggestions)'),
('action: mode === "edit" ? "load" : "clone"','action: mode === "edit" ? "load" : "clone"'),
('      else { sessionStorage.setItem("ps_clone_demo"','      else if (mode === "suggest") { sessionStorage.setItem("ps_suggest_demo", JSON.stringify({ code: it.code, email: email.trim(), form: f })); window.location.href = base + "&suggest=1"; }\n      else { sessionStorage.setItem("ps_clone_demo"'),
('                {demoEdit && <button type="button" style={btn} disabled={!!act} onClick={() => openOld(it, "clone")}>','                {demoEdit && it.status !== "new" && <button type="button" style={btn} disabled={!!act} onClick={() => openOld(it, "suggest")}>{act === it.code + "suggest" ? L("Đang mở…") : L("🔁 Đề xuất sửa")}</button>}\n                {demoEdit && (it.suggestions || []).length > 0 && <span style={{ fontSize: 12.5, color: "#7a4a00" }}>{(it.suggestions || []).map((x, k) => <span key={k} style={{ marginRight: 8 }}>🔁 {x.status === "pending" ? L("đề xuất đang chờ AR") : x.status === "accepted" ? L("đề xuất đã được chấp nhận") : x.status === "rejected" ? L("đề xuất bị từ chối") : `${L("đề xuất duyệt một phần")} (${x.accepted}/${x.n})`}</span>)}</span>}\n                {demoEdit && <button type="button" style={btn} disabled={!!act} onClick={() => openOld(it, "clone")}>'),
])
patch('lib/PhaiSinhFormPageDemo.js',[
('  const [clonedFrom, setClonedFrom] = useState("");','''  const [suggesting, setSuggesting] = useState(null);   // Round 863 — { code, email } while the sender proposes changes to a form AR already took
  const [sugReason, setSugReason] = useState("");
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("suggest") !== "1") return;
      const e = JSON.parse(sessionStorage.getItem("ps_suggest_demo") || "null");
      if (!e?.code || !e.form) return;
      const fm = Object.fromEntries(Object.entries(e.form).filter(([k]) => !k.startsWith("_")));
      setF({ ...EMPTY_FORM, ...fm, tracks: (fm.tracks || []).map((t) => ({ ...emptyTrack(), ...t, _k: rid() })), albums: fm.albums || [] });
      setSuggesting({ code: e.code, email: e.email });
    } catch (e2) { /* ignore */ }
  }, []);
  const [clonedFrom, setClonedFrom] = useState("");'''),
('    // Round 829 — submitting sends the confirmation e-mail:','''    if (suggesting && String(sugReason).trim().length < 5) { setSrvErr(L("Hãy ghi lý do đề xuất sửa (ít nhất 5 ký tự).")); try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e5) { /* ignore */ } return; }
    // Round 829 — submitting sends the confirmation e-mail:'''),
('      const r = editing\n        ?','      const r = suggesting\n        ? await fetch("/api/phai-sinh-form/edit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "suggest", code: suggesting.code, email: suggesting.email, form: { ...v.data, inbox_key: inboxKey }, reason: sugReason.trim() }) })\n        : editing\n        ?'),
('      if (editing) { try { sessionStorage.removeItem("ps_edit_demo"); }','      if (suggesting) { try { sessionStorage.removeItem("ps_suggest_demo"); } catch (e3) { /* ignore */ } }\n      if (editing) { try { sessionStorage.removeItem("ps_edit_demo"); }'),
('      {clonedFrom && <div role="status"','''      {suggesting && (
        <div role="status" style={{ background: "#fff6e5", border: "1px solid #f0cf94", color: "#7a4a00", borderRadius: 12, padding: "10px 14px", margin: "0 0 12px" }}>
          <div style={{ fontWeight: 700 }}>🔁 {L("Đề xuất sửa form")} {suggesting.code}</div>
          <div style={{ fontSize: 13.5, margin: "4px 0 8px" }}>{L("AR đã tiếp nhận form này nên form gốc không đổi trực tiếp. Mọi thay đổi bạn làm bên dưới sẽ gửi cho AR như một đề xuất, AR chấp nhận hay từ chối từng mục.")}</div>
          <textarea value={sugReason} onChange={(e) => setSugReason(e.target.value)} rows={2} placeholder={L("Lý do đề xuất sửa (bắt buộc)")} style={{ width: "100%", boxSizing: "border-box", padding: 8, borderRadius: 8, border: "1px solid #e0c58a", font: "inherit" }} />
        </div>
      )}
      {clonedFrom && <div role="status"'''),
])

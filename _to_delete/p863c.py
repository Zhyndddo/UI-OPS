p='lib/PhaiSinhInbox.js'
s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:70]
    s=s.replace(a,b)
rep('import { rightsSummary, rightsUsed } from "./phaiSinhRights";','import { rightsSummary, rightsUsed } from "./phaiSinhRights";\nimport { showVal } from "./phaiSinhChanges";')
rep('  const [sel, setSel] = useState({});','  const [demo, setDemo] = useState(false);   // Round 863 — ?demo=1 shows only the test forms\n  const [cs, setCs] = useState({});   // Round 863 — AR choices on sender suggestions: { [changeId]: { [index]: "accept"|"reject" } }\n  const [sel, setSel] = useState({});')
rep('`?list=${tab}`','`?list=${tab}${demo ? "&demo=1" : ""}`')
rep('}, [call, tab]); // eslint-disable-line react-hooks/exhaustive-deps\n  useEffect(() => { load(); }, [load]);','}, [call, tab, demo]); // eslint-disable-line react-hooks/exhaustive-deps\n  useEffect(() => { try { if (new URLSearchParams(window.location.search).get("demo") === "1") setDemo(true); } catch (e) { /* ignore */ } }, []);\n  useEffect(() => { load(); }, [load]);')
rep('''                    {r.status === "ticket" && <div style={{ marginTop: 8 }}>✅''','''                    {(r.changes || []).map((ch) => (
                      <div key={ch.id} style={{ marginTop: 10, padding: 10, border: "1px dashed #ff9a4a", borderRadius: 8, background: "rgba(255,154,74,.06)" }}>
                        <div style={{ fontWeight: 700 }}>🔁 Đề xuất sửa ({fmt(ch.created_at)}) — {ch.status === "pending" ? "đang chờ" : ch.status === "partial" ? "duyệt một phần" : ch.status === "accepted" ? "đã chấp nhận" : "đã từ chối"}</div>
                        <div style={{ fontSize: 13, margin: "4px 0" }}>Lý do: {ch.reason}</div>
                        {(ch.changes || []).map((c, i) => { const v = cs[ch.id]?.[i]; return (
                          <div key={i} style={{ fontSize: 13, display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap", padding: "2px 0" }}>
                            <span style={{ minWidth: 150 }}>{c.label}:</span>
                            <s style={{ color: "var(--text-faint)" }}>{showVal(c.old)}</s> → <b>{showVal(c.new)}</b>
                            {c.status === "pending" ? (
                              <span style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
                                <button type="button" style={{ ...small, padding: "2px 8px", background: v === "accept" ? "#2e7d32" : undefined, color: v === "accept" ? "#fff" : undefined }} onClick={() => setCs((o) => ({ ...o, [ch.id]: { ...(o[ch.id] || {}), [i]: "accept" } }))}>Chấp nhận</button>
                                <button type="button" style={{ ...small, padding: "2px 8px", background: v === "reject" ? "#c62828" : undefined, color: v === "reject" ? "#fff" : undefined }} onClick={() => setCs((o) => ({ ...o, [ch.id]: { ...(o[ch.id] || {}), [i]: "reject" } }))}>Từ chối</button>
                              </span>
                            ) : <span style={{ marginLeft: "auto" }}>{c.status === "accepted" ? "✅ đã chấp nhận" : "⛔ đã từ chối"}</span>}
                          </div>
                        ); })}
                        {(ch.changes || []).some((c) => c.status === "pending") && (() => {
                          const mine = cs[ch.id] || {}, pend = (ch.changes || []).map((c, i) => (c.status === "pending" ? i : -1)).filter((i) => i >= 0);
                          const accept = pend.filter((i) => mine[i] === "accept"), reject = pend.filter((i) => mine[i] === "reject");
                          return (
                            <div style={{ display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
                              <button type="button" style={small} onClick={() => setCs((o) => ({ ...o, [ch.id]: Object.fromEntries(pend.map((i) => [i, "accept"])) }))}>Chấp nhận tất cả</button>
                              <button type="button" style={{ ...small, background: "#ff7a1a", color: "#fff", border: "none" }} disabled={busy || !(accept.length + reject.length)} onClick={() => act({ action: "change_decide", id: r.id, change_id: ch.id, accept, reject }, `Đã lưu quyết định (${accept.length} chấp nhận, ${reject.length} từ chối).`)}>Lưu quyết định</button>
                            </div>
                          );
                        })()}
                        {r.status !== "new" && <div style={{ fontSize: 12, color: "var(--text-faint)", marginTop: 6 }}>Lưu ý: chấp nhận chỉ cập nhật nội dung form đã lưu — ticket, LabelMaster và lịch đã tạo KHÔNG tự đổi, AR sửa tay nếu cần.</div>}
                      </div>
                    ))}
                    {demo && (r.status === "new" || r.status === "ticket" || r.status === "rejected") && (
                      <div style={{ marginTop: 8, fontSize: 12 }}>🧪 Demo: <button type="button" style={small} disabled={busy} onClick={() => act({ action: "demo_mark", id: r.id, to: "ticket" }, "Đã đánh dấu: AR đã tiếp nhận (demo).")}>Đánh dấu AR đã tiếp nhận</button></div>
                    )}
                    {r.status === "ticket" && <div style={{ marginTop: 8 }}>✅''')
open(p,'w',encoding='utf-8').write(s)

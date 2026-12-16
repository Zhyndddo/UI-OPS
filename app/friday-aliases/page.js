"use client";
// Round 837 — "Friday học cách hỏi": suggestions from the daily review (Claude) wait here for a person to approve / edit / reject; a person can also type an
// instruction ("khi ai gõ <cụm từ> thì hiểu là <câu chuẩn>"). Approved rows are used by Friday's /ask straight away (cached up to 1 minute).
import { useCallback, useEffect, useState } from "react";
import AppShell from "../../lib/AppShell";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../lib/AuthContext";
import { canHoldRelease } from "../../lib/permissions";
import styles from "../shared.module.css";

const inp = { padding: "6px 8px", border: "1px solid var(--border)", borderRadius: 6, background: "transparent", color: "inherit", font: "inherit", boxSizing: "border-box", width: "100%" };
const btn = { padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "transparent", color: "inherit", cursor: "pointer", font: "inherit", fontSize: 12 };
const SRC = { claude: "Claude (rà soát hằng ngày)", llm: "AI hỗ trợ", manual: "Nhập tay" };

export default function FridayAliasesPage() {
  const { profile } = useAuth();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState({});   // id -> replacement being edited
  const [add, setAdd] = useState({ phrase: "", replacement: "", note: "" });

  const call = useCallback(async (method, body) => {
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch("/api/friday-aliases", { method, headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token || ""}` }, body: body ? JSON.stringify(body) : undefined });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
    return j;
  }, []);
  const load = useCallback(async () => { setErr(""); try { setData(await call("GET")); } catch (e) { setErr(e.message); setData({ aliases: [], misses: [] }); } }, [call]);
  useEffect(() => { load(); }, [load]);

  async function run(body) { setBusy(true); setErr(""); try { await call("POST", body); await load(); return true; } catch (e) { setErr(e.message); return false; } finally { setBusy(false); } }
  const allowed = canHoldRelease(profile);
  const by = (s) => (data?.aliases || []).filter((a) => a.status === s);

  return (
    <AppShell>
      <div className={styles.page}><div className={styles.container}>
        <div className={styles.eyebrow}>// Friday</div>
        <h1 className={styles.title}>Friday học cách hỏi</h1>
        <p style={{ fontSize: 13, opacity: 0.75, maxWidth: 760 }}>Mỗi sáng Claude đọc các câu nhóm hỏi Friday và đề xuất cách hiểu mới. Bạn duyệt ở đây: sau khi bấm Đồng ý, khi ai gõ cụm từ đó, Friday sẽ hiểu như câu chuẩn bên cạnh. Bạn cũng có thể tự thêm hướng dẫn.</p>
        {!allowed && <div style={{ color: "#c0392b" }}>Chỉ AR team leader trở lên, admin hoặc dev dùng được trang này.</div>}
        {err && <div style={{ color: "#c0392b", margin: "8px 0" }}>{err}</div>}
        {allowed && data && (<>
          <h3>Chờ bạn duyệt ({by("suggested").length})</h3>
          {by("suggested").length === 0 && <div style={{ opacity: 0.6, fontSize: 13 }}>Chưa có đề xuất mới.</div>}
          {by("suggested").map((a) => (
            <div key={a.id} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 10, marginBottom: 8 }}>
              <div style={{ fontSize: 13 }}>Khi ai gõ: <b>“{a.phrase}”</b></div>
              <div style={{ fontSize: 12, opacity: 0.7, margin: "2px 0 6px" }}>{SRC[a.source] || a.source}{a.example ? ` · ví dụ thật: “${a.example}”` : ""}{a.reason ? ` · ${a.reason}` : ""}</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <span style={{ fontSize: 13 }}>hiểu là:</span>
                <input style={{ ...inp, flex: "1 1 260px", width: "auto" }} value={edit[a.id] ?? a.replacement} onChange={(e) => setEdit({ ...edit, [a.id]: e.target.value })} />
                <button style={{ ...btn, background: "#1f9d55", borderColor: "#1f9d55", color: "#fff" }} disabled={busy} onClick={() => run({ action: "decide", id: a.id, status: "approved", replacement: edit[a.id] ?? a.replacement })}>Đồng ý</button>
                <button style={btn} disabled={busy} onClick={() => run({ action: "decide", id: a.id, status: "rejected" })}>Bỏ</button>
              </div>
            </div>
          ))}

          <h3 style={{ marginTop: 22 }}>Thêm hướng dẫn</h3>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input style={{ ...inp, flex: "1 1 220px", width: "auto" }} placeholder="Khi ai gõ… (vd. bao giờ ra)" value={add.phrase} onChange={(e) => setAdd({ ...add, phrase: e.target.value })} />
            <input style={{ ...inp, flex: "1 1 220px", width: "auto" }} placeholder="Hiểu là… (vd. tình trạng)" value={add.replacement} onChange={(e) => setAdd({ ...add, replacement: e.target.value })} />
            <input style={{ ...inp, flex: "1 1 160px", width: "auto" }} placeholder="Ghi chú (không bắt buộc)" value={add.note} onChange={(e) => setAdd({ ...add, note: e.target.value })} />
            <button style={btn} disabled={busy || !add.phrase.trim() || !add.replacement.trim()} onClick={async () => { if (await run({ action: "add", ...add })) setAdd({ phrase: "", replacement: "", note: "" }); }}>Thêm</button>
          </div>
          <div style={{ fontSize: 12, opacity: 0.65, marginTop: 4 }}>“Hiểu là” nên là cách nói Friday đã biết, ví dụ: <i>tình trạng</i>, <i>thiếu gì</i>, <i>phát hành tuần này</i>, <i>quá hạn</i>, <i>ticket</i>. Gõ không dấu cũng được.</div>

          <h3 style={{ marginTop: 22 }}>Đang dùng ({by("approved").length})</h3>
          {by("approved").map((a) => (
            <div key={a.id} style={{ display: "flex", gap: 8, alignItems: "center", padding: "4px 0", borderBottom: "1px solid var(--border)", fontSize: 13 }}>
              <span style={{ flex: 1 }}>“{a.phrase}” → <b>{a.replacement}</b>{a.note ? <span style={{ opacity: 0.6 }}> · {a.note}</span> : null}<span style={{ opacity: 0.5 }}> · {SRC[a.source] || a.source}{a.decided_by ? ` · ${a.decided_by}` : ""}</span></span>
              <button style={btn} disabled={busy} onClick={() => run({ action: "decide", id: a.id, status: "rejected" })}>Tắt</button>
            </div>
          ))}

          <h3 style={{ marginTop: 22 }}>Câu Friday chưa hiểu (14 ngày)</h3>
          {(data.misses || []).length === 0 && <div style={{ opacity: 0.6, fontSize: 13 }}>Không có. 🎉</div>}
          {(data.misses || []).map((m, i) => <div key={i} style={{ fontSize: 13, padding: "2px 0" }}>×{m.n} “{m.question}” <button style={{ ...btn, marginLeft: 6 }} onClick={() => setAdd({ ...add, phrase: m.question.toLowerCase().slice(0, 80) })}>Dùng làm cụm từ</button></div>)}
        </>)}
      </div></div>
    </AppShell>
  );
}

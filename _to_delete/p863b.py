p='app/api/phai-sinh-form/admin/route.js'
s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:80]
    s=s.replace(a,b)
rep('import { isDemoRow } from "../../../../lib/demoMode";','import { isDemoRow, sendMailDemoAware } from "../../../../lib/demoMode";\nimport { rightsMailer } from "../../../../lib/mailer";\nimport { applyChanges, showVal } from "../../../../lib/phaiSinhChanges";')
rep('  if (isDemoRow(sub)) return NextResponse.json({ error: "Đây là form thử (demo)','  if (isDemoRow(sub) && !["change_decide", "demo_mark"].includes(body.action)) return NextResponse.json({ error: "Đây là form thử (demo)')
rep('  if (body.action === "pull") {','''  // Round 863 — demo only: pretend AR took / rejected a demo form (no tickets are made) so the "Đề xuất sửa" flow can be tried
  if (body.action === "demo_mark") {
    if (!isDemoRow(sub)) return NextResponse.json({ error: "Chỉ dùng cho form demo." }, { status: 400, headers: noStore });
    await supabaseAdmin.from("phai_sinh_submissions").update({ status: body.to === "rejected" ? "rejected" : "ticket", handled_by: me.name || me.email, handled_at: now }).eq("id", id);
    return NextResponse.json({ ok: true }, { headers: noStore });
  }
  // Round 863 — AR decides the sender's suggestions (field by field): accepted ones are written into the stored form, rejected ones are kept as history
  if (body.action === "change_decide") {
    const { data: ch } = await supabaseAdmin.from("phai_sinh_changes").select("*").eq("id", String(body.change_id || "")).eq("submission_id", id).maybeSingle();
    if (!ch) return NextResponse.json({ error: "Không tìm thấy đề xuất sửa." }, { status: 404, headers: noStore });
    const acc = new Set((body.accept || []).map(Number)), rej = new Set((body.reject || []).map(Number));
    const before = ch.changes || [];
    const items = before.map((c, i) => (c.status === "pending" && acc.has(i) ? { ...c, status: "accepted" } : c.status === "pending" && rej.has(i) ? { ...c, status: "rejected" } : c));
    const decidedNow = items.filter((c, i) => c.status !== before[i].status);
    if (!decidedNow.length) return NextResponse.json({ error: "Chưa chọn thay đổi nào để duyệt." }, { status: 400, headers: noStore });
    const accepted = decidedNow.filter((c) => c.status === "accepted");
    if (accepted.length) {
      const np = applyChanges(sub.payload || {}, accepted);
      const rmIdx = accepted.filter((x) => x.kind === "remove_track").map((x) => Number(x.path.match(/\\[(\\d+)\\]/)[1]));
      if (rmIdx.length && np._rows) { const nr = {}; Object.keys(np._rows).forEach((k) => { const i = Number(k); if (rmIdx.includes(i)) return; nr[i - rmIdx.filter((r) => r < i).length] = np._rows[k]; }); np._rows = nr; }
      const { error: ue } = await supabaseAdmin.from("phai_sinh_submissions").update({ payload: np }).eq("id", id);
      if (ue) return NextResponse.json({ error: "Không ghi được vào form: " + ue.message }, { status: 500, headers: noStore });
    }
    const left = items.filter((c) => c.status === "pending").length;
    const status = left ? "partial" : items.every((c) => c.status === "rejected") ? "rejected" : items.every((c) => c.status === "accepted") ? "accepted" : "partial";
    await supabaseAdmin.from("phai_sinh_changes").update({ changes: items, status, decided_by: me.name || me.email, decided_at: now }).eq("id", ch.id);
    let emailed = false;
    if (!left) {
      const m = rightsMailer();
      if (m) {
        try {
          await sendMailDemoAware(m, !!ch.is_demo, { to: sub.contact_email, subject: `VIEENT — Kết quả đề xuất sửa form Phái sinh ${ch.code}`.slice(0, 150),
            html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#222"><p>AR đã xem đề xuất sửa form <b>Phái sinh</b> mã <b>${ch.code}</b>:</p><ul>${items.map((c) => `<li>${c.status === "accepted" ? "✅ Đã chấp nhận" : "⛔ Không chấp nhận"} — ${eh(c.label)}: <s>${eh(showVal(c.old))}</s> → <b>${eh(showVal(c.new))}</b></li>`).join("")}</ul></div>` });
          emailed = true;
        } catch (e) { console.error("[phai-sinh change mail]", e.message); }
      }
    }
    return NextResponse.json({ ok: true, status, emailed, accepted: accepted.length, ticketTaken: sub.status === "ticket" && accepted.length > 0 }, { headers: noStore });
  }
  if (body.action === "pull") {''')
open(p,'w',encoding='utf-8').write(s)

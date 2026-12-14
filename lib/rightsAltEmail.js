// Round 811 — extra emails the AR team allows to view-change / delete an already sent declaration (server only).
// Normally only the email that sent the declaration can unlock it. When the artist cannot use that email any more, AR adds another one
// (for example the email they use for their membership) with a reason. Nothing new in the database: it is kept in rights_declaration_log
// (action alt_email_added / alt_email_removed, reason = AR's reason, detail = { email }) and replayed in order, so the history stays complete.
export const ALT_EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;
export const ALT_ACTIONS = ["alt_email_added", "alt_email_removed"];

// -> Map(declarationId -> [{ email, reason, at, by }])  (only the emails currently allowed, oldest first)
export async function altEmailsFor(db, ids) {
  const out = new Map(), list = [...new Set((ids || []).filter(Boolean))];
  for (let i = 0; i < list.length; i += 120) {
    const { data } = await db.from("rights_declaration_log").select("declaration_id, action, reason, detail, actor, created_at").in("declaration_id", list.slice(i, i + 120)).in("action", ALT_ACTIONS).order("created_at", { ascending: true }).limit(3000);
    for (const r of data || []) {
      const email = String(r.detail?.email || "").trim().toLowerCase();
      if (!email) continue;
      const cur = new Map((out.get(r.declaration_id) || []).map((x) => [x.email, x]));
      if (r.action === "alt_email_added") cur.set(email, { email, reason: r.reason || "", at: r.created_at, by: r.actor || "" });
      else cur.delete(email);
      out.set(r.declaration_id, [...cur.values()]);
    }
  }
  return out;
}
export async function altEmailList(db, id) { return (await altEmailsFor(db, [id])).get(id) || []; }

p='app/api/phai-sinh-form/history/route.js'
s=open(p,encoding='utf-8').read()
a='  const items = (data || []).filter('
assert s.count(a)==1
s=s.replace(a,'''  // Round 863 — suggestions the sender made after AR took a form: how many are still waiting / accepted / rejected (table may not exist yet)
  const sugg = {};
  try {
    const ids = (data || []).map((x) => x.id);
    if (ids.length) {
      const { data: chs, error: ce } = await supabaseAdmin.from("phai_sinh_changes").select("submission_id, created_at, status, changes, reason").in("submission_id", ids).order("created_at", { ascending: false });
      if (!ce) (chs || []).forEach((c) => { (sugg[c.submission_id] = sugg[c.submission_id] || []).push({ created_at: c.created_at, status: c.status, reason: c.reason || "", n: (c.changes || []).length, accepted: (c.changes || []).filter((x) => x.status === "accepted").length, rejected: (c.changes || []).filter((x) => x.status === "rejected").length }); });
    }
  } catch (e) { /* SQL not run yet: no suggestions listed */ }
  const items = (data || []).filter(''')
b='return { code: refCode(r.id), created_at: r.created_at, status: r.status, editable: r.status === "new",'
assert s.count(b)==1
s=s.replace(b,b+' suggestions: sugg[r.id] || [],')
open(p,'w',encoding='utf-8').write(s)

p='app/api/phai-sinh-form/admin/route.js'
s=open(p,encoding='utf-8').read()
a='  const rows = await Promise.all((data || []).map(async (r) => ({ ...r, code: refCode(r.id), dups:'
assert s.count(a)==1
s=s.replace(a,'''  // Round 863 — the sender's suggestions (after AR took the form), newest first
  const chById = {};
  try {
    const ids = (data || []).map((x) => x.id);
    if (ids.length) { const { data: chs, error: ce } = await supabaseAdmin.from("phai_sinh_changes").select("*").in("submission_id", ids).order("created_at", { ascending: false }); if (!ce) (chs || []).forEach((c) => { (chById[c.submission_id] = chById[c.submission_id] || []).push(c); }); }
  } catch (e) { /* SQL not run yet */ }
  const rows = await Promise.all((data || []).map(async (r) => ({ ...r, changes: chById[r.id] || [], code: refCode(r.id), dups:''')
open(p,'w',encoding='utf-8').write(s)

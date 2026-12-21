const DAY=86400000;const dayStr=(v)=>(/^\d{4}-\d{2}-\d{2}/.test(String(v||""))?String(v).slice(0,10):"");
const GIVE_UP = 2 * DAY;
function scheduledAt(d) {
  const day = dayStr(d?.date); if (!day) return null;
  const m = String(d?.time || "").match(/^(\d{1,2}):(\d{2})/);
  const hh = m ? String(Math.min(23, Number(m[1]))).padStart(2, "0") : "00", mm = m ? m[2] : "00";
  const t = Date.parse(`${day}T${hh}:${mm}:00+07:00`);
  return Number.isFinite(t) ? t : null;
}
function isDueNow(d, now = Date.now()) {
  const at = scheduledAt(d); if (at == null || at > now || now - at > GIVE_UP) return false;
  const expected = d.is_premiere ? ["premiere", "public"] : ["public"];
  const checked = d.video_status_checked_at ? Date.parse(d.video_status_checked_at) : 0;
  return !(expected.includes(d.video_status) && checked >= at);
}


const now=Date.parse("2026-12-22T10:00:00+07:00");
const T=(d)=>isDueNow(d,now);
console.log("before time      ", T({date:"2026-12-22",time:"10:30"}));
console.log("exactly due      ", T({date:"2026-12-22",time:"10:00"}));
console.log("due, never checked", T({date:"2026-12-21",time:"18:00",video_status:"not_public"}));
console.log("due, checked public after due (done)", T({date:"2026-12-22",time:"09:00",video_status:"public",video_status_checked_at:"2026-12-22T02:30:00Z"}));
console.log("due, checked BEFORE due (recheck)", T({date:"2026-12-22",time:"09:00",video_status:"public",video_status_checked_at:"2026-12-21T20:00:00Z"}));
console.log("premiere ok       ", T({date:"2026-12-22",time:"09:00",is_premiere:true,video_status:"premiere",video_status_checked_at:"2026-12-22T02:30:00Z"}));
console.log("not public after due, retry", T({date:"2026-12-22",time:"09:00",video_status:"not_public",video_status_checked_at:"2026-12-22T02:30:00Z"}));
console.log("older than 48h (give up)", T({date:"2026-12-19",time:"09:00"}));
console.log("no date          ", T({}));
console.log("date only (00:00 VN)", T({date:"2026-12-22"}));

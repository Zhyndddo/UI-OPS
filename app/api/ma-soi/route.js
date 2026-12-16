// Round 576 — Ma Sói (Werewolf) game API. One POST route; every action calls a database function (sql/pending/add-round576-ma-soi.sql)
// with the CALLER'S profile id taken from the login token, so nobody can act as somebody else. The game tables are never read from the browser.
import { NextResponse } from "next/server";
import { getCallerProfile, supabaseAdmin } from "../../../lib/supabaseAdmin";
import { makeGuestToken, readGuestToken } from "../../../lib/maSoiGuest";
import { countHits, addHit, clientIp } from "../../../lib/eventRateLimit";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const ACT_KINDS = new Set(["wolf_vote", "wolf_confirm", "seer", "guard", "witch", "vote", "hunter", "cupid", "wwolf", "silence", "whisper", "detect", "scry", "medium", "model", "ghost", "rob"]);
const NIL = "00000000-0000-0000-0000-000000000000";
// Round 749 — guests (no account) may only play: look, join / leave, answer, chat. Everything that opens / starts / cancels a game or is a dev tool needs an account.
const GUEST_OK = new Set(["state", "join", "leave", "resume", "act", "chat_load", "chat_list", "chat_send", "role_token"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request) {
  const caller = await getCallerProfile(request);
  if (!supabaseAdmin) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
  let body = {};
  try { body = await request.json(); } catch (e) { body = {}; }
  // who is calling: an account, or a guest pass, or nobody yet (can only look at the lobby and join)
  const guestId = caller ? null : readGuestToken(request.headers.get("x-ms-guest"));
  if (!caller && !GUEST_OK.has(body.action)) return NextResponse.json({ error: guestId ? "Chỉ tài khoản VIEENT mới dùng được chức năng này." : "Not signed in." }, { status: guestId ? 403 : 401, headers: noStore });
  let newPass = null;
  let p = caller ? caller.id : guestId || NIL;
  if (!caller && !guestId && body.action !== "state" && body.action !== "join") return NextResponse.json({ error: "Hãy nhập biệt danh và bấm Tham gia trước." }, { status: 401, headers: noStore });
  let fn, args;
  switch (body.action) {
    case "state": fn = "ms_state"; args = { p_profile: p }; break;
    case "join": {
      // Round 749 — join with the account name, or with an alias (a guest must give an alias)
      const alias = String(body.alias || "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 24);
      const useAlias = !caller || body.as === "alias";
      if (useAlias && alias.length < 2) return NextResponse.json({ error: "Biệt danh cần ít nhất 2 ký tự." }, { status: 400, headers: noStore });
      if (!caller && !guestId) {
        const ip = clientIp(request);
        if (await countHits("ms-guest:" + ip) >= 12) return NextResponse.json({ error: "Quá nhiều lượt tham gia từ mạng này, hãy thử lại sau ít phút." }, { status: 429, headers: noStore });
        await addHit("ms-guest:" + ip);
        newPass = makeGuestToken();
        if (!newPass) return NextResponse.json({ error: "Server not configured." }, { status: 500, headers: noStore });
        p = newPass.id;
      }
      fn = "ms_join"; args = { p_profile: p, p_alias: useAlias ? alias : null, p_guest: !caller };
      break;
    }
    case "leave": fn = "ms_leave"; args = { p_profile: p }; break;
    case "resume": fn = "ms_resume"; args = { p_profile: p }; break;
    case "create": fn = "ms_create"; args = { p_profile: p, p_auto: Math.max(0, Math.min(30, parseInt(body.auto, 10) || 0)) }; break;
    case "start": fn = "ms_start"; args = { p_profile: p, p_force: true }; break;
    case "cancel": fn = "ms_cancel"; args = { p_profile: p }; break;
    case "act": {
      if (!ACT_KINDS.has(body.kind)) return NextResponse.json({ error: "Hành động không hợp lệ." }, { status: 400, headers: noStore });
      const target = body.target ? String(body.target) : null;
      if (target && !UUID.test(target)) return NextResponse.json({ error: "Mục tiêu không hợp lệ." }, { status: 400, headers: noStore });
      const data = {};
      if (body.data?.heal === true) data.heal = true;
      if (body.data?.second === true && body.data?.heal === true) data.second = true;   // Round 606 — heal the Sói con's second victim
      if (body.data?.poison === true) data.poison = true;
      if (body.kind === "cupid" || body.kind === "detect") {   // Round 589 — second lover / Round 606 — the detective compares two players
        const second = body.data?.second ? String(body.data.second) : "";
        if (!UUID.test(second)) return NextResponse.json({ error: "Hãy chọn đủ hai người." }, { status: 400, headers: noStore });
        data.second = second;
      }
      if (body.kind === "medium") {   // Round 608 — Thầy đồng picks a dead player
        const dead = body.data?.dead ? String(body.data.dead) : "";
        if (body.data?.revive === true) data.revive = true;
        if (dead) {
          if (!UUID.test(dead)) return NextResponse.json({ error: "Hãy chọn một người đã chết." }, { status: 400, headers: noStore });
          data.dead = dead;
        }
      }
      if (body.kind === "whisper" && body.data?.second) {   // Round 595 — the flute-player may enchant a second person
        const second = String(body.data.second);
        if (!UUID.test(second)) return NextResponse.json({ error: "Người thứ hai không hợp lệ." }, { status: 400, headers: noStore });
        data.second = second;
      }
      fn = "ms_act"; args = { p_profile: p, p_kind: body.kind, p_target: target, p_data: data };
      break;
    }
    // Round 596 — chat + dev test tools (rules are in sql/pending/add-round596-ma-soi-chat.sql; writing goes only through here)
    case "chat_load": fn = "ms_chat_load"; args = { p_profile: p, p_day: Number.isInteger(body.day) && body.day > 0 ? body.day : null }; break;
    case "chat_list": fn = "ms_chat_list"; args = { p_profile: p, p_room: body.room === "wolf" ? "wolf" : "day", p_day: Number.isInteger(body.day) && body.day > 0 ? body.day : null, p_after: Math.max(0, parseInt(body.after, 10) || 0) }; break;
    case "chat_send": fn = "ms_chat_send"; args = { p_profile: p, p_room: body.room === "wolf" ? "wolf" : "day", p_body: String(body.body || "").slice(0, 600) }; break;
    case "chat_toggle": fn = "ms_chat_toggle"; args = { p_profile: p, p_on: body.on === true }; break;
    case "role_token": fn = "ms_role_token"; args = { p_profile: p }; break;   // Round 600 — private link for the scan-to-see-role QR
    case "bots_add": fn = "ms_add_bots"; args = { p_profile: p, p_n: Math.max(1, Math.min(29, parseInt(body.n, 10) || 1)) }; break;
    case "dev_skip": fn = "ms_dev_skip"; args = { p_profile: p }; break;   // Round 598 — dev: close the current phase now
    case "bots_turn": fn = "ms_bot_turn"; args = { p_profile: p }; break;
    case "bots_chat": fn = "ms_bot_chat"; args = { p_profile: p, p_count: Math.max(1, Math.min(300, parseInt(body.count, 10) || 1)) }; break;
    default: return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: noStore });
  }
  const { data, error } = await supabaseAdmin.rpc(fn, args);
  if (error) {
    const missing = /Could not find the function|does not exist/i.test(error.message || "");
    console.error("ma-soi rpc failed:", fn, error.code, error.message);   // Round 617 — the real reason now shows in the Vercel logs
    const detail = caller?.role === "dev" ? ` [${fn}: ${String(error.message || "").slice(0, 160)}]` : "";   // dev accounts also see it in the game
    return NextResponse.json({ error: (missing ? "Thiếu hàm trên database — hãy chạy các file SQL Ma Sói mới nhất (round 595 / 596)." : "Lỗi hệ thống, thử lại sau.") + detail }, { status: 500, headers: noStore });
  }
  if (data && data.error) return NextResponse.json({ error: data.error }, { status: 400, headers: noStore });
  const passOut = newPass ? { guest_token: newPass.token } : {};
  // Round 584 — after a change, send the fresh game state back in the same reply so the page does not need a second round trip
  // (one fewer login check + database call per click = noticeably snappier).
  if (body.action !== "state" && !String(body.action).startsWith("chat_") && body.action !== "bots_chat" && body.action !== "role_token") {   // chat calls skip the state refetch: they must stay cheap
    const st = await supabaseAdmin.rpc("ms_state", { p_profile: p });
    if (!st.error && st.data && !st.data.error) return NextResponse.json({ ...(data && typeof data === "object" ? data : { ok: true }), ...passOut, state: st.data }, { headers: noStore });
  }
  return NextResponse.json({ ...(data || { ok: true }), ...passOut }, { headers: noStore });
}

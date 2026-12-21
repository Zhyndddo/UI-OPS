// Round 854 — DEMO MODE for the public form pages (/newrequestdemo, later /newphaisinhdemo, /newprojectdemo, /VIEENTforartistsdemo).
// The demo pages are COPIES of the real pages that send the header  x-vieent-demo: 1  with every call. On the server this file is the ONE place
// that decides where side effects go, so no route can forget:
//   - e-mail   -> only to DEMO_MAIL_TO (default an.thien@vieent.vn), subject starts with "[DEMO]", a yellow banner on top
//   - Telegram -> only to DEMO_TELEGRAM_CHAT_ID (default 5765717434), never to the AR group
//   - data     -> payload gets _demo:true; the real AR inbox hides those rows and refuses to turn them into tickets
//   - Drive    -> demo Drive calls carry demo:true (the Apps Script v19 then writes under the "_DEMO TEST" folder, README = log)
// A row that is already demo (payload._demo) stays demo even if a later call forgets the header.
export const DEMO_MAIL = (process.env.DEMO_MAIL_TO || "an.thien@vieent.vn").trim();
export const DEMO_TG_CHAT = (process.env.DEMO_TELEGRAM_CHAT_ID || "5765717434").trim();
export const DEMO_DRIVE_FOLDER_ID = (process.env.DEMO_DRIVE_FOLDER_ID || "1QawWw1LLSBTFHn6vsUlNbudNgQrqTIX9").trim();

export const isDemoRequest = (request) => { try { return request?.headers?.get?.("x-vieent-demo") === "1"; } catch { return false; } };
export const isDemoRow = (row) => !!(row && row.payload && row.payload._demo);

const BANNER = '<div style="background:#FFF3CD;border:1px solid #E0B000;padding:8px 12px;margin:0 0 12px;font:13px Arial,sans-serif;color:#6B5200">🧪 <b>DEMO</b> — thư thử nghiệm, không gửi tới đối tác thật.</div>';

// Send a mail through a rightsMailer() result. In demo the recipient, subject and body are rewritten; otherwise it is sent untouched.
export async function sendMailDemoAware(m, demo, opts) {
  if (!m) return false;
  const o = demo ? { ...opts, to: DEMO_MAIL, cc: undefined, bcc: undefined, subject: ("[DEMO] " + String(opts.subject || "")).slice(0, 150), html: BANNER + String(opts.html || "") } : opts;
  await m.transport.sendMail({ from: m.from, replyTo: m.replyTo, ...o });
  return true;
}

// The AR-group notice: real group normally, the test chat in demo.
export async function notifyArDemoAware(demo, html) {
  if (!demo) { const { notifyArGroup } = await import("./phaiSinhNotify"); return notifyArGroup(html); }
  try { const { sendTelegramTo } = await import("./telegram"); await sendTelegramTo(DEMO_TG_CHAT, "🧪 <b>DEMO</b>\n" + html); }
  catch (e) { console.error("[demo notify]", e.message); }
}

// Segment of the public URL used in links inside mails: the real pages or their demo copies.
export const formSeg = (demo, real) => (demo ? real + "demo" : real);

// Round 867 — the demo may save a PDF through the plain "file into a subfolder" upload only when Apps Script says (ping) that it puts demo files under the
// "_DEMO TEST" folder (v19c: demoUpload:true). An older script would ignore demo:true and write into the REAL folder, so then nothing is uploaded.
export async function demoUploadOk() {
  if (globalThis.__demoUploadOk > Date.now()) return true;
  const { callDrive } = await import("./releaseDriveFolder");
  const ping = await callDrive({ action: "ping" }, 15000);
  if (ping?.ok && ping.demoUpload) { globalThis.__demoUploadOk = Date.now() + 600000; return true; }
  return false;
}

// Drive call: normal in real mode. In demo the payload carries demo:true AND the script must have said (ping) that it understands it
// (Apps Script v19+): an older script would ignore the flag and write into the REAL folders, so then the call is refused instead.
export async function callDriveDemoAware(demo, payload, timeoutMs) {
  const { callDrive } = await import("./releaseDriveFolder");
  if (!demo) return callDrive(payload, timeoutMs);
  // the ping answer is remembered for 10 minutes (only a positive answer) so a demo upload does not pay one extra Apps Script round trip each time
  if (!(globalThis.__demoPingOk > Date.now())) {
    const ping = await callDrive({ action: "ping" }, 15000);
    if (ping?.ok && ping.demoRoot) globalThis.__demoPingOk = Date.now() + 600000;
  }
  if (!(globalThis.__demoPingOk > Date.now())) return { ok: false, error: "Drive demo chưa bật: cần Apps Script v19 (drive-webhook-v19.gs) — chưa ghi gì vào Drive." };
  return callDrive({ ...payload, demo: true }, timeoutMs);
}

export async function sendTelegramTo(chat, h) { globalThis.__lbm.alerts.push([chat, h]); return { ok: true }; }

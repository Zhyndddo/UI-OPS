import { REQUEST_KINDS, cleanRequestForm, buildRequestTicketData, requestTitle } from "../../lib/requestForm";
import { TICKET_CONFIGS } from "../../lib/ticketConfigs";
const base = { label: "Lbl", sender_name: "Tester", sender_role: "Artist", contact_email: "a@b.co" };
const sample = (fl) => fl.type === "select" ? fl.options[0] : fl.key.toLowerCase().includes("url") || fl.key === "adUrl" ? "https://x.com/a" : fl.key === "soLuong" ? "100" : "abc";
for (const [kind, K] of Object.entries(REQUEST_KINDS)) {
  if (K.special) { console.log(kind.padEnd(24), "special (skipped)"); continue; }
  const f = { kind, ...base }; K.fields.forEach((fl) => { f[fl.key] = sample(fl); });
  const c = cleanRequestForm(f);
  if (!c.ok) { console.log(kind.padEnd(24), "CLEAN FAIL:", c.error); continue; }
  const data = buildRequestTicketData({ kind, payload: c.data }, "Tester", "RQ-TEST", "DID1");
  const cfg = TICKET_CONFIGS[K.ticket];
  const cfgKeys = cfg ? cfg.fields.map((x) => x.key) : null;
  const req = cfg ? cfg.fields.filter((x) => x.required).map((x) => x.key) : [];
  const missReq = cfg ? req.filter((k) => !data[k]) : [];
  const unknown = cfg ? Object.keys(data).filter((k) => !cfgKeys.includes(k)) : [];
  console.log(kind.padEnd(24), "->", K.ticket.padEnd(24), cfg ? `cfg ok; required missing: [${missReq}] extra keys: [${unknown}]` : "no generic config (bespoke page) keys: " + Object.keys(data).join(","), "| title:", requestTitle({ kind, ...c.data }));
}

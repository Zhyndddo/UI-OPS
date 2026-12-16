import { cleanRequestForm, requestCode, requestStatusView, buildRequestTicketData, requestStatusUrl } from "./requestForm.mjs";
const base = { kind: "manual_claim", label: "ABC", sender_name: "Nguyen A", sender_role: "Label", contact_email: "A@X.com", ten_bai: "Bai", artist: "Ca si", url: "https://x.com/1" };
const r1 = cleanRequestForm({ ...base, proof: "https://drive.google.com/file/d/abc/view", inbox_key: "0123456789abcdef01234567" });
const r2 = cleanRequestForm({ ...base, proof: "https://evil.example.com/x", inbox_key: "ZZ" });
const r3 = cleanRequestForm({ ...base, proof: "javascript:alert(1)" });
const id = "6af6ef36-3353-490e-938f-8c4ce45401db";
const t = buildRequestTicketData({ kind: "manual_claim", payload: r1.data }, "who", requestCode(id), "");
const out = [
  r1.ok && r1.data.proof === "https://drive.google.com/file/d/abc/view" && r1.data.inbox_key === "0123456789abcdef01234567" && r1.data.contact_email === "a@x.com",
  r2.ok && r2.data.proof === undefined && r2.data.inbox_key === undefined,
  r3.ok && r3.data.proof === undefined,
  requestCode(id) === "RQ-6AF6EF36",
  /Minh chứng: https:\/\/drive\.google\.com/.test(t.note),
  requestStatusView({ status: "new" }).step === 1 && requestStatusView({ status: "rejected" }).tone === "bad",
  requestStatusView({ status: "ticket" }, "PROCESS").step === 2 && requestStatusView({ status: "ticket" }, "COMPLETE").step === 3 && requestStatusView({ status: "ticket" }, "CANCELED").tone === "bad" && requestStatusView({ status: "ticket" }, "REQUESTED").step === 1,
  requestStatusUrl("https://internal.vieent.com", "RQ-6AF6EF36") === "https://internal.vieent.com/newrequest/status?code=RQ-6AF6EF36",
];
console.log(out.map((x) => (x ? "ok" : "FAIL")).join(" "), out.every(Boolean) ? "-> all passed" : "-> FAILED");

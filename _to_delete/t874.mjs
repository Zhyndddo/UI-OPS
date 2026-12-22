import { cleanRequestForm, buildRequestTicketData, requestTitle, requestCode } from "../lib/requestForm.js";
for (const extra of [{ category: "Ads", platform: "Facebook", ads_metric: "View", soLuong: "1000" }, { category: "TikTok Channel", tiktok_col: "", linkUrl: "https://tiktok.com/x" }]) {
const form = { kind: "booking_vsounder", label: "L", sender_name: "A B", sender_role: "Label team", contact_email: "an.thien@vieent.vn", ten_bai: "Bai", artist: "Ar", did: "", release_date: "2027-01-01", note: "", ...extra };
const c = cleanRequestForm(form); console.log(JSON.stringify(c).slice(0, 400));
if (c.ok) { const t = buildRequestTicketData({ payload: c.data, id: "x", contact_email: "a@b.vn", label: "L" }, "me", "RQ-1"); console.log(Object.keys(t).join(",")); console.log(requestTitle(c.data)); }
}

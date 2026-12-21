import re
def patch(p, pairs):
    s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a[:80],s.count(a))
        s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)

# --- request kind: Booking VSounder based on the "Booking Không Trong Package (Nghệ Sĩ Trả)" ticket (Round 867)
s=open('lib/requestForm.js',encoding='utf-8').read()
a=s.index('  booking_vsounder: {')
b=s.index('  other: {',a)
new='''  // Round 867 — based on the internal "Booking Không Trong Package (Nghệ Sĩ Trả)" ticket (lib/ticketConfigs.js booking_not_in_package): a booking for a product
  // that is NOT in a package — Hạng Mục (TikTok Channel | Ads), then the TikTok link(s) or the Ads platform + metric + quantity. Marketing picks the Brand, so it is not asked here.
  booking_vsounder: { vi: "Booking VSounder", sub: "Gửi yêu cầu booking (TikTok Channel hoặc Ads) cho một sản phẩm không nằm trong package.", group: "Booking", ticket: "booking_not_in_package",
    fields: [F("ten_bai", "Tên bài / sản phẩm", { required: true }), F("artist", "Nghệ sĩ", { required: true }), F("did", "Mã DID (nếu sản phẩm đã có DID)"), F("release_date", "Ngày phát hành (nếu chưa có DID)"),
      F("category", "Hạng mục", { type: "select", options: ["TikTok Channel", "Ads"], required: true }),
      F("tiktok_col", "Loại kênh TikTok", { type: "select", options: BK_TIKTOK_COLS, required: true, showIf: { key: "category", equals: "TikTok Channel" } }),
      F("linkUrl", "Link bài đăng cần booking (mỗi dòng một link)", { type: "textarea", required: true, max: 4000, showIf: { key: "category", equals: "TikTok Channel" } }),
      F("platform", "Nền tảng chạy Ads", { type: "select", options: ["Facebook", "YouTube", "TikTok", "Spotify"], required: true, showIf: { key: "category", equals: "Ads" } }),
      F("ads_metric", "Chỉ số cần chạy", { type: "select", options: BK_ADS_METRICS, required: true, showIf: { key: "category", equals: "Ads" } }),
      F("soLuong", "Số lượng / số liệu cần đạt", { required: true, showIf: { key: "category", equals: "Ads" } }),
      NOTE] },
'''
s=s[:a]+new+s[b:]
s=s.replace('const NOTE = F("note", "Ghi chú", { type: "textarea" });','''const NOTE = F("note", "Ghi chú", { type: "textarea" });
// Round 867 — same vocabulary as the Booking Board (app/booking/page.js TIKTOK_SUBCHANNELS / ADS_METRICS); keep them in sync by hand (a lib file must not import a page)
const BK_TIKTOK_COLS = ["TIKTOK CAPCUT", "TIKTOK LYRICS", "MẪU CAPCUT", "TIKTOK NEWS", "TIKTOK REUP MV"];
const BK_ADS_METRICS = ["Lượt tiếp cận", "Lượt tương tác", "Lượt truy cập (Link click)", "Thruplay (Views)", "Lượt xem video", "Lượt theo dõi", "HPTO", "In-Stream Audio", "In-Stream Video", "In-Feed Display", "In-Feed Video"];''',1)
s=s.replace('''  for (const fl of K.fields) {
    const v = s(f[fl.key], fl.max || (fl.type === "textarea" ? 4000 : 300));''','''  for (const fl of K.fields) {
    if (fl.showIf && d[fl.showIf.key] !== fl.showIf.equals) { d[fl.key] = ""; continue; }   // Round 867 — a field that is hidden on the form is neither required nor kept
    const v = s(f[fl.key], fl.max || (fl.type === "textarea" ? 4000 : 300));''',1)
s=s.replace('  if (p.kind === "booking_vsounder") return `${p.event || ""} — ${p.artist || ""}`;','  if (p.kind === "booking_vsounder") return `${p.ten_bai || p.event || ""} — ${p.artist || ""}`;',1)
a=s.index('    case "booking_vsounder": return {')
b=s.index('\n',a)
s=s[:a]+'''    case "booking_vsounder": {   // Round 867 — the keys of booking_not_in_package; AR sees the same shape as a ticket typed in by hand. Brand is left for Marketing to pick.
      const did = relatedDid || p.did || "", ads = p.category === "Ads";
      return { relatedDid: did, productName: did ? "" : p.ten_bai, nonDidArtist: did ? "" : p.artist, nonDidReleaseDate: did ? "" : (p.release_date || ""), tenBai: p.ten_bai, label: p.label, category: p.category,
        platform: ads ? p.platform : "", hangMuc: ads ? p.ads_metric : p.tiktok_col, linkUrl: ads ? "" : p.linkUrl, soLuong: ads ? p.soLuong : "", note: [p.note, from].filter(Boolean).join("\\n") };
    }'''+s[b:]
s=s.replace('export const needsDidLookup = (kind) => ["co_trong_net_youtube",','export const needsDidLookup = (kind) => ["booking_vsounder", "co_trong_net_youtube",',1)
open('lib/requestForm.js','w',encoding='utf-8').write(s)

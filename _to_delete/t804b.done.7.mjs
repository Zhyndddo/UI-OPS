const DISTRIBUTION_GROUP = "Distribution Support - MEDIA BOOKING CHANNEL";
const norm = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toUpperCase().replace(/\s+/g, " ").trim();
const CH_TABS = [
  { key: "VIEENT", label: "VIEENT", test: (n) => n.includes("VIEENT"), first: ["VIEENT - SOCIAL", "VIEENT"] },
  { key: "VPOP", label: "VPOP", test: (n) => n.includes("VPOP"), first: ["VPOP - COMMUNITY", "VPOP - TIKTOK"] },
  { key: "INDIE", label: "INDIE", test: (n) => n.includes("INDIE"), first: ["INDIE - COMMUNITY", "INDIE - TIKTOK"] },
  { key: "ENVI", label: "ENVI", test: (n) => n.includes("ENVI"), first: ["ENVI - SOCIAL", "ENVI"] },
  { key: "BOLERO", label: "BOLERO / MIỀN TÂY", test: (n) => n.includes("BOLERO") || n.includes("MIEN TAY"), first: ["MIEN TAY/BOLERO - COMMUNITY", "TIKTOK MIEN TAY/BOLERO", "YOUTUBE MIEN TAY/BOLERO"] },
  { key: "OTHER", label: "OTHER", test: () => true, first: [] },
];
// ENVI is looked at before VIEENT/VPOP/INDIE/BOLERO; OTHER is the fallback.
const TAB_CHECK_ORDER = ["ENVI", "VIEENT", "VPOP", "INDIE", "BOLERO", "OTHER"];
function tabOfGroup(group) {
  const n = norm(group);
  for (const k of TAB_CHECK_ORDER) { const t = CH_TABS.find((x) => x.key === k); if (t.test(n)) return k; }
  return "OTHER";
}
function tabsWithGroups(groupOrder, channelsByGroup) {
  const out = Object.fromEntries(CH_TABS.map((t) => [t.key, []]));
  groupOrder.forEach((g) => {
    if (g === DISTRIBUTION_GROUP || !(channelsByGroup[g]?.length > 0)) return;
    out[tabOfGroup(g)].push(g);
  });
  CH_TABS.forEach((t) => {
    const rank = (g) => { const i = t.first.indexOf(norm(g)); if (i >= 0) return i; const y = norm(g).includes("YOUTUBE") ? 0.5 : 0; return t.first.length + y; };
    out[t.key] = out[t.key].map((g, i) => ({ g, i })).sort((x, y) => rank(x.g) - rank(y.g) || x.i - y.i).map((x) => x.g);
  });
  return out;
}


const groups=["VIEENT - SOCIAL","VPOP - COMMUNITY","VPOP - TIKTOK","INDIE - COMMUNITY","INDIE - TIKTOK","ENVI","ENVI - MIỀN TÂY/BOLERO","MIỀN TÂY/BOLERO - COMMUNITY","TIKTOK MIỀN TÂY/BOLERO","YOUTUBE MIỀN TÂY/BOLERO","VIEENT","VIEENT MEDIA","Distribution Support - MEDIA BOOKING CHANNEL","KÊNH LẠ"];
const by=Object.fromEntries(groups.map(g=>[g,[1]]));
const r=tabsWithGroups([...groups].reverse(),by);
for(const k in r) console.log(k,"=>",JSON.stringify(r[k]));

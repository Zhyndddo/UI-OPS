// Round 897 — Tết 12-zodiac chip game (PREVIEW, data lives in this browser only): sticker chips, the "pity" drop rule, and a hash-chained ledger.
// Final art is meant to live in Google Drive (each chip has an `image` field, empty for now → the emoji sticker is drawn instead).

export const ZODIAC = [
  { id: "ty", vn: "Tý", name: "Chuột", emoji: "🐭", color: "#8d99ae" },
  { id: "suu", vn: "Sửu", name: "Trâu", emoji: "🐮", color: "#8a6a4a" },
  { id: "dan", vn: "Dần", name: "Hổ", emoji: "🐯", color: "#f08a24" },
  { id: "mao", vn: "Mão", name: "Mèo", emoji: "🐱", color: "#d9a066" },
  { id: "thin", vn: "Thìn", name: "Rồng", emoji: "🐲", color: "#2f9e6f" },
  { id: "ti", vn: "Tỵ", name: "Rắn", emoji: "🐍", color: "#5b9a3c" },
  { id: "ngo", vn: "Ngọ", name: "Ngựa", emoji: "🐴", color: "#a0522d" },
  { id: "mui", vn: "Mùi", name: "Dê", emoji: "🐐", color: "#c9b79c" },
  { id: "than", vn: "Thân", name: "Khỉ", emoji: "🐵", color: "#b5651d" },
  { id: "dau", vn: "Dậu", name: "Gà", emoji: "🐔", color: "#e4572e" },
  { id: "tuat", vn: "Tuất", name: "Chó", emoji: "🐶", color: "#c08457" },
  { id: "hoi", vn: "Hợi", name: "Heo", emoji: "🐷", color: "#f4a6b8" },
];
export const CHIP = Object.fromEntries(ZODIAC.map((z) => [z.id, z]));
export const PITY = { boostAt: 5, guaranteeAt: 8, boostStep: 0.18 };
export const ME = "Tôi";

// Which chip does the next package hold? `have` = { chipId: count }, `dry` = packages opened since the last NEW chip.
// Normal: a uniformly random chip. From the 5th package without something new the chance of a new one grows; at 8 the next one is a sure new chip.
export function pickChip(have, dry, rnd = Math.random) {
  const missing = ZODIAC.filter((z) => !have[z.id]).map((z) => z.id);
  const owned = ZODIAC.filter((z) => have[z.id]).map((z) => z.id);
  if (!missing.length) return { id: ZODIAC[Math.floor(rnd() * 12)].id, isNew: false, p: 0 };
  let p = missing.length / 12;
  if (dry >= PITY.guaranteeAt) p = 1;
  else if (dry >= PITY.boostAt) p = Math.min(1, p + PITY.boostStep * (dry - PITY.boostAt + 1));
  const isNew = !owned.length || rnd() < p;
  const list = isNew ? missing : owned;
  return { id: list[Math.floor(rnd() * list.length)], isNew, p };
}

// ---- ledger: every entry carries the hash of the one before it, so changing an old entry breaks every hash after it ----
const hex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
export async function sha256(text) {
  const c = (typeof globalThis !== "undefined" && globalThis.crypto && globalThis.crypto.subtle) ? globalThis.crypto : null;
  if (!c) throw new Error("no crypto");
  return hex(await c.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}
export const entryText = (e) => [e.i, e.t, e.kind, e.token, e.chip, e.from, e.to, e.prev].join("|");
export async function makeEntry(ledger, { kind, token, chip, from, to, t = Date.now() }) {
  const prev = ledger.length ? ledger[ledger.length - 1].hash : "GENESIS";
  const e = { i: ledger.length + 1, t, kind, token, chip, from, to, prev };
  e.hash = await sha256(entryText(e));
  return e;
}
export async function verifyLedger(ledger) {
  let prev = "GENESIS";
  for (const e of ledger) {
    if (e.prev !== prev) return { ok: false, at: e.i };
    if ((await sha256(entryText(e))) !== e.hash) return { ok: false, at: e.i };
    prev = e.hash;
  }
  return { ok: true, at: 0 };
}
// replay the ledger → who holds which token
export function replay(ledger) {
  const tokens = {};
  for (const e of ledger) {
    if (e.kind === "mint") tokens[e.token] = { token: e.token, chip: e.chip, owner: e.to };
    else if (tokens[e.token]) tokens[e.token].owner = e.to;
  }
  return Object.values(tokens);
}
export const tokenId = (chip, serial) => `TET27-${chip.toUpperCase()}-${String(serial).padStart(4, "0")}`;
export const countsOf = (tokens, owner = ME) => {
  const c = {};
  for (const t of tokens) if (t.owner === owner) c[t.chip] = (c[t.chip] || 0) + 1;
  return c;
};
export const shortHash = (h) => (h && h !== "GENESIS" ? `${h.slice(0, 6)}…${h.slice(-4)}` : "GENESIS");

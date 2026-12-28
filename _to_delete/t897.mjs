import { pickChip, makeEntry, verifyLedger, replay, countsOf, tokenId, ZODIAC } from "../lib/tetChips.js";
// pity simulation
let seed = 12345; const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
let worst = 0, total = 0, runs = 2000;
for (let r = 0; r < runs; r++) {
  const have = {}; let dry = 0, n = 0, maxDry = 0;
  while (Object.keys(have).length < 12 && n < 500) {
    const p = pickChip(have, dry, rnd); n++;
    if (p.isNew) { have[p.id] = (have[p.id] || 0) + 1; dry = 0; } else { have[p.id] = (have[p.id] || 0) + 1; dry++; maxDry = Math.max(maxDry, dry); }
  }
  total += n; worst = Math.max(worst, maxDry);
}
console.log("avg packages to finish:", (total / runs).toFixed(1), "| longest dry streak:", worst, "(must be <= 8)");
// guaranteed
console.log("guarantee at 8:", pickChip({ ty: 1 }, 8, () => 0.999).isNew);
// ledger
let led = [];
led.push(await makeEntry(led, { kind: "mint", token: tokenId("dan", 1), chip: "dan", from: "VIEENT", to: "Tôi", t: 1 }));
led.push(await makeEntry(led, { kind: "mint", token: tokenId("ty", 2), chip: "ty", from: "VIEENT", to: "Tôi", t: 2 }));
led.push(await makeEntry(led, { kind: "trade", token: tokenId("ty", 2), chip: "ty", from: "Tôi", to: "Thành viên 3", t: 3 }));
console.log("verify ok:", (await verifyLedger(led)).ok, JSON.stringify(countsOf(replay(led))));
led[1] = { ...led[1], to: "Hacker" };
console.log("tampered detected:", !(await verifyLedger(led)).ok);

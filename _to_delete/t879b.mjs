import qrcode from "../lib/vendor/qrcode-generator.js";
import { qrPng } from "../lib/qrPng.js";
for (const [link, target] of [["https://vieent.com/x", 500], ["https://open.spotify.com/track/1234567890abcdefABCDEF?si=abcdef1234567890", 1000], ["https://example.com/" + "a".repeat(900), 3000]]) {
  const qr = qrcode(0, "M"); qr.addData(link); qr.make();
  const n = qr.getModuleCount() + 8, scale = Math.max(2, Math.round(target / n));
  const t0 = Date.now(); const png = qrPng(link, scale);
  console.log(link.slice(0, 40), "modules", n, "scale", scale, "px", n * scale, "bytes", png.length, "ms", Date.now() - t0, "sig", png.slice(1, 4).toString());
}

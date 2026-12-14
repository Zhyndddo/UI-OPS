import { build } from "esbuild";
const alias = { name: "alias", setup(b) {
  b.onResolve({ filter: /lbmService$/ }, () => ({ path: "lbmService", namespace: "mock" }));
  b.onResolve({ filter: /telegram$/ }, () => ({ path: "telegram", namespace: "mock" }));
  b.onLoad({ filter: /lbmService/, namespace: "mock" }, () => ({ loader: "js", contents: `export async function withLbm(db, pid, fn){ const L=globalThis.__lbm; return fn(async (name)=>{ if(name==="download_reports_get_download_report") return L.report; return "https://prod-dsp-media-assets.s3-accelerate.amazonaws.com/x/file.csv?X-Amz-Signature=abc"; }); }` }));
  b.onLoad({ filter: /telegram/, namespace: "mock" }, () => ({ loader: "js", contents: `export async function sendTelegram(h){ globalThis.__lbm.alerts.push(h); return {ok:true}; }` }));
} };
await build({ entryPoints: ["_to_delete/t807.entry.mjs"], bundle: true, platform: "node", format: "esm", outfile: "_to_delete/t807.out.mjs", plugins: [alias], logLevel: "error", external: [] });

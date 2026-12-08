import { cleanReleaseInfo } from "./.t792-o.mjs";
const vars = ["https://drive.google.com/x","https//drive.google.com/x","https:/drive.google.com/x","https：//drive.google.com/x","https: //drive.google.com/x"," https://drive.google.com/x","Link: https://drive.google.com/x.","<https://drive.google.com/x>","drive.google.com/x","htps://drive.google.com/x"];
for (const v of vars) {
  const r = cleanReleaseInfo({ files: { audio: v }, profiles: [{ p: "spotify", url: v }] }, {});
  const errs = (r.errors || []).filter(e => /bắt đầu/.test(e.error)).map(e => e.error);
  console.log(JSON.stringify(v), errs.length ? "BAD " + errs[0] : "OK");
}

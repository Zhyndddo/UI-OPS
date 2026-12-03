import { cleanReleaseInfo } from "/sessions/rcw-01g5wcsaxjvoprd6g6vdjdwa/mnt/UI-OPS/lib/releaseInfoForm.js";
const r=(a)=>cleanReleaseInfo({song_title:"x",performer:"P",composer:"C",ai_tagging:a},{intro:true});
for (const a of [null,{level:"all"},{level:"some",parts:{song:true}},{level:"some",parts:{song:true,beat:true,vocal:true}}]) console.log(JSON.stringify(a),(r(a).errors||[]).filter(e=>e.key==="ai_tagging").map(e=>e.error));
console.log(JSON.stringify(r({level:"some",parts:{vocal:true},events:[{ev:"tick_vocal",at:"2026-10-04T10:00:00.000Z"}]}).data?.ai_tagging));

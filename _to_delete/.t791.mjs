import { parseRows, parseBatchRows, COLS, BCOLS, TCOLS } from "./.t791-o.mjs";
const h = TCOLS(COLS).map(c=>c[1]);
const row = (o)=>h.map(x=>o[x]??"");
const rows=[h, row({"Tên bài gốc *":"A","Nghệ sĩ bài gốc *":"B","Tên bản phái sinh *":"A lofi","Phiên bản *":"Lofi","Nghệ sĩ trình bày *":"C","Link audio *":"https://x.com/a","AI - Song * (TRUE/FALSE)":"FALSE","AI - Beat * (TRUE/FALSE)":"TRUE","AI - Vocal * (TRUE/FALSE)":"TRUE"})];
const r=parseRows(rows,{title:"",artist:"",did:"",link:""});
console.log(JSON.stringify(r.tracks[0].ai_tagging), r.warnings, h.includes("DID bài gốc"));
const r2=parseRows([h,row({"Tên bài gốc *":"A","Tên bản phái sinh *":"x","Phiên bản *":"Lofi","Nghệ sĩ trình bày *":"C","Link audio *":"https://x.com/a"})],{title:"",artist:"",did:"",link:""});
console.log(JSON.stringify(r2.tracks?.[0]?.ai_tagging), r2.error);

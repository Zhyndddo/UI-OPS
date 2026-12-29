const fs=require('fs');
const src=fs.readFileSync('drive-webhook-v22.gs','utf8');
const a=src.indexOf('function designCatalog_'), b=src.indexOf('function designMeta_');
eval(src.slice(a,b));
const rows=[["1","Artist","Distribution","Cover Artwork (bìa nhạc số)","","3000x3000px"],["2","Artist","Distribution","Official Poster","","1638\u200a×\u200a2048px"],["8","Other","YouTube","Other","16:9","1920x1080px"],["43","Other","Youtube","Channel Cover"],["20","Social","Facebook","Feed Post - Single Image","1:1","3000x3000px"],["21","Social","Facebook","Feed Post - Single Image","4:5","1600x2000px"],["44","Other","DSPs",""]];
const bk={getRange:()=>({getValues:()=>rows})};
const cat=designCatalog_(bk); console.log(cat.length, cat[1].size);
const o=designTeamCombos_(cat,'Other'); console.log(JSON.stringify(o));
const sc=designTeamCombos_(cat,'Social'); console.log(designUniq_(sc.map(x=>x.platform)), designUniq_(sc.map(x=>x.type)), designUniq_(sc.map(x=>x.ratio)));

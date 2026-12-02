import React from "react";
import { renderToString } from "react-dom/server";
import { ReleaseInfoSections, EMPTY, TracksDetail } from "./lib/ReleaseInfoSections";
import { TermsBlock } from "./lib/ReleaseIntroStep";
import { setLang } from "./lib/i18n";
globalThis.localStorage={setItem(){},getItem(){return null}};
const strip=(h)=>h.replace(/<style[\s\S]*?<\/style>/g,"").replace(/<[^>]+>/g," ").replace(/\s+/g," ");
const f={...EMPTY,project_kind:"pitching",release_type:"EP",tiktok_demo_date:"2020-01-01",preview_extra:["1:00"],demo_links:["https://a.b"],tracks:[{title:"A"},{title:"B"},{title:"C"},{title:"D"}],release_date:"2020-02-02"};
for (const l of ["en","bi"]) { setLang(l,false);
  const h=renderToString(React.createElement(React.Fragment,null,React.createElement(ReleaseInfoSections,{token:"x",f,setF(){},core:true,n0:1,genreOpts:[]}),React.createElement(TermsBlock)));
  const t=strip(h); const words=[...new Set(t.match(/[A-Za-zÀ-ÖØ-ỹ]*[À-ÖØ-ỹ][A-Za-zÀ-ÖØ-ỹ]*/g)||[])];
  console.log("==",l,"VN-ish words:",words.length); if(l==="en") console.log(words.join(" ")); 
}
const t=strip(renderToString(React.createElement(TermsBlock))); console.log(t.slice(0,600));
setLang("en",false);
const raw=renderToString(React.createElement(ReleaseInfoSections,{token:"x",f,setF(){},core:true,n0:1,genreOpts:[]}));
console.log("ATTR VN:", (raw.match(/(?:placeholder|title|aria-label|alt)="[^"]*[À-ÖØ-ỹ][^"]*"/g)||[]).slice(0,10));
console.log((raw.match(/Preview Time[^<]{0,40}|Link sound demo|Track details[^<]{0,20}/g)||[]).slice(0,6));

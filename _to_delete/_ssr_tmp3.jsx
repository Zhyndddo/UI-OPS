import React from "react";
import { renderToString } from "react-dom/server";
import { setLang } from "./lib/i18n";
import { TermsBlock, AiPolicyBody } from "./lib/ReleaseIntroStep";
for (const m of ["vi","en","bi"]) { setLang(m); const h = renderToString(<><TermsBlock/></>); console.log(m, h.includes("03 .") , (h.match(/Suno/g)||[]).length, h.slice(h.indexOf("03 ."), h.indexOf("03 .")+90).replace(/<[^>]+>/g,"")); }

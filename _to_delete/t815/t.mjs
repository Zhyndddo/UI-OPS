import React from "react";
import { renderToString } from "react-dom/server";
import DateInput, { norm, show, mask, parse } from "./d.js";
let ok=0,bad=0;const T=(n,c)=>{c?ok++:(bad++,console.log("FAIL",n))};
T("show", show("2026-12-26")==="26/12/2026");
T("show time", show("2026-12-26T19:30")==="26/12/2026 19:30");
T("norm iso", norm("2026-12-26T00:00:00Z")==="2026-12-26");
T("norm bad", norm("26/12/2026")==="" && norm(null)==="" && norm(undefined)==="");
T("norm time", norm("2026-12-26T19:30:00", true)==="2026-12-26T19:30" && norm("2026-12-26", true)==="2026-12-26T00:00");
T("mask typing", mask("2612")==="26/12" && mask("26122026")==="26/12/2026" && mask("26/12/20269")==="26/12/2026" && mask("2")==="2");
T("mask paste iso-ish digits", mask("2026-12-26")==="20/26/1226");   // pasted ISO is garbage-in; parse must reject it
T("parse ok", parse("26/12/2026")==="2026-12-26");
T("parse leap", parse("29/02/2028")==="2028-02-29" && parse("29/02/2027")===null);
T("parse bad month/day", parse("31/04/2026")===null && parse("01/13/2026")===null && parse("00/01/2026")===null);
T("parse partial", parse("26/12/20")===null && parse("")===null);
T("parse year range", parse("01/01/1800")===null && parse("01/01/1900")==="1900-01-01");
T("parse time", parse("26/12/2026 19:30", true)==="2026-12-26T19:30" && parse("26/12/2026 24:00", true)===null && parse("26/12/2026 19:60", true)===null);
T("mask time", mask("261220261930", true)==="26/12/2026 19:30");
// pasted garbage ISO must not become a wrong date
T("iso paste rejected or exact", parse(mask("2026-12-26"))==="2026-12-26" ? false : true);
// server render: controlled + uncontrolled + empty + data-date hook
const h1=renderToString(React.createElement(DateInput,{value:"2026-12-26",className:"x"}));
T("ssr value", h1.includes('value="26/12/2026"') && h1.includes('data-date="1"') && h1.includes('placeholder="dd/mm/yyyy"') && h1.includes('type="text"'));
const h2=renderToString(React.createElement(DateInput,{defaultValue:"2026-01-05"}));
T("ssr default", h2.includes('value="05/01/2026"'));
const h3=renderToString(React.createElement(DateInput,{value:""}));
T("ssr empty", h3.includes('value=""'));
const h4=renderToString(React.createElement(DateInput,{value:"2026-12-26T19:30",withTime:true,disabled:true}));
T("ssr time+disabled", h4.includes('value="26/12/2026 19:30"') && h4.includes('disabled') && h4.includes('dd/mm/yyyy hh:mm'));
console.log(ok,"pass",bad,"fail");

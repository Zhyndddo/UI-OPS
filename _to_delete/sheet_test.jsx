import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BatchSheet, cleanCell, sheetColumns } from "../lib/PhaiSinhSheet.js";
console.log(cleanCell("release_date","31/12/2026"), cleanCell("release_date","2026-12-31"), cleanCell("release_date","abc"), cleanCell("release_time","9:30"), cleanCell("orig_upc","  123 456-7"), cleanCell("orig_isrc","vn-a 12"));
console.log(sheetColumns("kho_nhac").length, sheetColumns("chuyen_net").length);
const t = (n)=>({_k:n, ten_bai:n, artist:"A", link_audio:"", rights:{}, ai_tagging:null});
const html = renderToStaticMarkup(<BatchSheet tracks={[t("x"),t("y")]} batchType="chuyen_net" get={(r,k)=>r[k]||""} why={()=>["audio"]} onCells={()=>{}} onAddRows={()=>{}} onDelete={()=>{}} onDup={()=>{}} openRow={1} onToggle={()=>{}} renderDetail={()=><b>detail</b>} max={150} />);
console.log(html.length, (html.match(/<tr/g)||[]).length, html.includes("detail"));

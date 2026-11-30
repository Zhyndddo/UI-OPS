import { labelKey, labelSearchText } from "../lib/labelName.js";
for (const [a,b] of [["kisou","HĐ - kisou"],["Kisou","hd-kisou"],["Sơn Tùng","HĐ – Sơn Tùng"],["kisou","kisou music"]]) console.log(a,"|",b,labelKey(a)===labelKey(b), "search:",labelSearchText(b));

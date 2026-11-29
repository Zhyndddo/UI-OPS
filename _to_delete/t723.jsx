import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { findLinks, Linkified, LinkChips } from "/sessions/rcw-01g5wcsaxjvoprd6g6vdjdwa/mnt/UI-OPS/lib/Linkify.js";
const t = "xem https://drive.google.com/a?x=1&y=2. và (https://youtu.be/abc), https://x.co/z\nhttp://a.b/c";
console.log(JSON.stringify(findLinks(t).map(l=>l.url)));
console.log(renderToStaticMarkup(<Linkified text={t} />).replace(/ target[^>]*>/g,">"));
console.log(renderToStaticMarkup(<LinkChips text="không có link" />) === "", renderToStaticMarkup(<LinkChips text={t} />).includes("Link phát hiện (4)"));

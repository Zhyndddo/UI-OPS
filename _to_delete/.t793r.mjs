import React from "react";
import { renderToString } from "react-dom/server";
globalThis.window = undefined;
const m = await import("./_to_delete/t793out/EntryBridge.js");
const html = renderToString(React.createElement(m.default));
console.log(html.includes("Sản phẩm mới"), html.includes("Bản phái sinh"), html.length);

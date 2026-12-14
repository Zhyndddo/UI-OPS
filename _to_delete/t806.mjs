import React from "react";
import { renderToString } from "react-dom/server";
import RightsFormPage from "../lib/RightsFormPage.js";
import EntryBridge from "../lib/EntryBridge.js";
const a = renderToString(React.createElement(RightsFormPage, { withInfo: true, demo: true }));
console.log("newproject p0:", a.includes("Người gửi"), a.includes("Tên người gửi"), a.length);
const b = renderToString(React.createElement(EntryBridge));
console.log("bridge:", b.includes("color-scheme:light"), b.includes("Người gửi"));

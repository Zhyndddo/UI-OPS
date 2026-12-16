import { applyAliases } from "../../lib/tgAliases";
import { llmEnabled, rewriteWithLlm } from "../../lib/tgAskLlm";
const db = { from: () => ({ select: () => ({ eq: () => ({ limit: async () => ({ data: [{ phrase: "bao gio ra", replacement: "tinh trang" }] }) }) }) }) };
(async () => { console.log(await applyAliases(db, " nang am xa dan bao gio ra "), llmEnabled(), await rewriteWithLlm("x")); })();

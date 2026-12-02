// Round 695 — DEMO of the release-info form (step 2). Never indexed.
// Round 737 — the chat link preview card (Zalo / Messenger / Telegram...) shows title + this description instead of the site default.
const DESC = "Xác nhận bản quyền & thông tin phát hành — Copyrights confirmation & release information";
export const metadata = { title: "Thông tin phát hành (demo)", description: DESC, openGraph: { title: "Thông tin phát hành (demo)", description: DESC, siteName: "VIEENT" }, robots: { index: false, follow: false } };
import NoelPublic from "../../lib/NoelPublic";
export default function KhaiBaoDemoLayout({ children }) { return (<><NoelPublic />{children}</>); }

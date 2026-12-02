// Round 695 — DEMO of the release-info form (step 2). Never indexed.
// Round 737 — the chat link preview card (Zalo / Messenger / Telegram...) shows title + this description instead of the site default.
const TITLE = "Thông Tin Phát Hành & Xác Nhận Bản Quyền";
const DESC = "Release Information & Copyright Confirmation";
export const metadata = { title: TITLE, description: DESC, openGraph: { title: TITLE, description: DESC, siteName: "VIEENT" }, robots: { index: false, follow: false } };
import NoelPublic from "../../lib/NoelPublic";
export default function KhaiBaoDemoLayout({ children }) { return (<><NoelPublic />{children}</>); }

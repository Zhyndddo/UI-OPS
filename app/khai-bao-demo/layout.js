// Round 695 — DEMO of the release-info form (step 2). Never indexed.
export const metadata = { title: "Thông tin phát hành (demo)", robots: { index: false, follow: false } };
import NoelPublic from "../../lib/NoelPublic";
export default function KhaiBaoDemoLayout({ children }) { return (<><NoelPublic />{children}</>); }

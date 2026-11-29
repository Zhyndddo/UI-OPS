// Round 722 — public page (no login). Not indexed by search engines.
export const metadata = { title: "Tính phí nhạc nền VCRRM — nhiều địa điểm", robots: { index: false, follow: false } };
import NoelPublic from "../../../lib/NoelPublic";
export default function VcrrmFeeLayout({ children }) { return (<><NoelPublic />{children}</>); }

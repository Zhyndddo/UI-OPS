// Round 633 — public rights-declaration form: never indexed.
export const metadata = { title: "Khai báo bản quyền ca khúc mới", robots: { index: false, follow: false } };
import NoelPublic from "../../lib/NoelPublic";
export default function KhaiBaoLayout({ children }) { return (<><NoelPublic />{children}</>); }

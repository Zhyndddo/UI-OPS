// Round 858 — DEMO copy of /newproject (Sản phẩm mới). Never indexed. The meta tag makes DemoFetch send x-vieent-demo on every /api call.
const TITLE = "[DEMO] Sản phẩm mới — VIEENT";
export const metadata = { title: TITLE, description: "Demo — new product submission", openGraph: { title: TITLE, siteName: "VIEENT" }, robots: { index: false, follow: false }, other: { "vieent-demo": "1" } };
export default function NewProjectDemoLayout({ children }) { return children; }

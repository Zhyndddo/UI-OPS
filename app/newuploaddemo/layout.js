// Round 856 — DEMO merged upload page. Never indexed; the meta tells DemoFetch this page is a demo even under a real URL.
const TITLE = "[DEMO] Gửi nhạc — VIEENT";
export const metadata = { title: TITLE, description: "Demo — merged upload page", openGraph: { title: TITLE, siteName: "VIEENT" }, robots: { index: false, follow: false }, other: { "vieent-demo": "1" } };
export default function NewUploadDemoLayout({ children }) { return children; }

// Round 856 — DEMO copy of the partner/artist page 0. Never indexed; the meta tells DemoFetch this is a demo even when the page is shown under /vieentforartists (short-link mapping).
const TITLE = "[DEMO] VIEENT for artists";
export const metadata = { title: TITLE, description: "Demo — page 0", openGraph: { title: TITLE, siteName: "VIEENT" }, robots: { index: false, follow: false }, other: { "vieent-demo": "1" } };
export default function VIEENTforArtistsDemoLayout({ children }) { return children; }

// Round 824 — the true "page 0" for partners and artists. Never indexed.
const TITLE = "VIEENT for artists";
export const metadata = { title: TITLE, description: "Submit releases, derivative versions and requests to VIEENT", openGraph: { title: TITLE, siteName: "VIEENT" }, robots: { index: false, follow: false } };
export default function VIEENTforArtistsLayout({ children }) { return children; }

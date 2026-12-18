import PhaiSinhFormPageDemo from "../../../lib/PhaiSinhFormPageDemo";

// Round 854 — DEMO copy of the signed per-release link page.
export default function NewPhaiSinhDemoTokenPage({ params }) {
  return <PhaiSinhFormPageDemo token={decodeURIComponent(params.token || "")} />;
}

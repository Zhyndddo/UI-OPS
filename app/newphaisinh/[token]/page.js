import PhaiSinhFormPage from "../../../lib/PhaiSinhFormPage";

// Round 757 — Phái sinh form opened from a signed per-release link (copied by AR on the release page): the original song is filled in and locked.
export default function NewPhaiSinhTokenPage({ params }) {
  return <PhaiSinhFormPage token={decodeURIComponent(params.token || "")} />;
}

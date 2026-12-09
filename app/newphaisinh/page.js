import EntryBridge from "../../lib/EntryBridge";

// Round 793 — the entry page for BOTH flows (fork: Sản phẩm mới -> /newproject, Bản phái sinh -> the Phái sinh form). Round 753's form is now the second step.
// Later /newproject takes over as the only entry (it already carries the same fork cards).
export default function NewPhaiSinhPage() {
  return <EntryBridge />;
}

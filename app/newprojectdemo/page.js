import RightsFormPageDemo from "../../lib/RightsFormPageDemo";

// Round 858 — DEMO of the blank (no-link) combined form: rights + Thông tin phát hành. Everything it sends goes to the test targets (see lib/demoMode.js).
export default function NewProjectDemoPage() {
  return <RightsFormPageDemo withInfo demo noIntro />;
}

"use client";
// Round 822 (draft) — "Thông tin phát hành" (release-info forms from /newproject) now has its own ticket page; it used to be the 2nd tab of
// /tickets/khai-bao-ban-quyen, which now shows Bản quyền + Phái sinh. Same board, same API, same ?tab= links — only the home changed.
import Link from "next/link";
import AppShell from "../../../lib/AppShell";
import TypeSwitcher from "../../../lib/TypeSwitcher";
import ReleaseInfoBoard from "../../../lib/ReleaseInfoBoard";
import { useRightsCounts } from "../../../lib/RightsCounters";
import styles from "../../shared.module.css";

export default function Page() {
  const [counts] = useRightsCounts();
  const n = counts?.info?.pending || 0;
  return (
    <AppShell>
      <div className={styles.page}>
        <div className={styles.container}>
          <TypeSwitcher kind="ticket" current="rights_declaration" />
          <div className={styles.eyebrow}>// Tickets</div>
          <h1 className={styles.title}>Thông tin phát hành</h1>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 14 }}>
            <Link href="/tickets/khai-bao-ban-quyen" className={styles.btnSecondary} style={{ textDecoration: "none" }}>← Bản quyền · Phái sinh</Link>
            {counts && <span style={{ fontSize: 13 }}>Chờ xử lý: <b style={{ color: n > 0 ? "#ff7a1a" : "inherit", fontSize: 17 }}>{n}</b> · Reject {counts.info?.rejected || 0} · Archived {counts.info?.archived || 0}</span>}
          </div>
          <ReleaseInfoBoard />
        </div>
      </div>
    </AppShell>
  );
}

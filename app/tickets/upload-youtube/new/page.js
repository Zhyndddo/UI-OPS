"use client";
// Round 834 — the calendar page has its own "+ Thêm" form (the generic new-ticket form has no picker for video status), so /new just redirects there.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
export default function Page() {
  const router = useRouter();
  useEffect(() => { router.replace("/tickets/upload-youtube"); }, [router]);
  return null;
}

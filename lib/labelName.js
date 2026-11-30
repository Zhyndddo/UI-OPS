// Round 725 — label names compare WITHOUT the contract prefix ("HĐ - kisou" = "kisou"), accents / case / spacing ignored. Browser + server.
export function labelKey(s) {
  return String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase()
    .replace(/^\s*hd\s*[-–—:.]+\s*/, "").replace(/[^a-z0-9]+/g, " ").trim();
}
// the text to search the Labels list with: the typed name minus the "HĐ -" prefix
export const labelSearchText = (s) => String(s == null ? "" : s).replace(/^\s*h[dđĐD]\s*[-–—:.]+\s*/i, "").trim();

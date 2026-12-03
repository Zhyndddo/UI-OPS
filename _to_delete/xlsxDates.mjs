// Round 752 — real Excel date cells come out of SheetJS as formatted TEXT in the sheet's own display format ("2/6/25" for 2 June when the
// sheet is day-first), and the lenient date parser then reads that as US month/day. This replaces every date-formatted cell of the grid with
// an unambiguous yyyy-mm-dd, using the cell's real serial number. Anything that does not line up (or is not a date) is left exactly as before.
export function patchDateCells(XLSX, sheet, rows) {
  try {
    if (!sheet || !sheet["!ref"] || !Array.isArray(rows)) return rows;
    const rng = XLSX.utils.decode_range(sheet["!ref"]);
    if (rows.length !== rng.e.r - rng.s.r + 1) return rows;   // rows no longer line up with the sheet: do not guess
    for (let r = rng.s.r; r <= rng.e.r; r++) {
      for (let c = rng.s.c; c <= rng.e.c; c++) {
        const cell = sheet[XLSX.utils.encode_cell({ r, c })];
        if (!cell || cell.t !== "n" || typeof cell.v !== "number" || cell.v < 1 || !cell.z || !XLSX.SSF.is_date(cell.z)) continue;
        const d = XLSX.SSF.parse_date_code(cell.v);
        if (!d || !d.y || d.y < 1900 || d.y > 2200) continue;
        const row = rows[r - rng.s.r];
        if (Array.isArray(row) && c - rng.s.c < row.length) row[c - rng.s.c] = `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;
      }
    }
  } catch (e) { /* keep the original rows */ }
  return rows;
}

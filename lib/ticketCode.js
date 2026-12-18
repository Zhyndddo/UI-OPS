// Round 853 — every ticket has a code TK-XXXXXXXX (first 8 hex characters of its id, upper case). The tickets table also has a generated column `code` with the same value
// (sql/pending/add-round853-ticket-code.sql) so SQL / reports can use it; the app computes it here so it works with or without that column.
export const ticketCode = (id) => (id ? "TK-" + String(id).replace(/-/g, "").slice(0, 8).toUpperCase() : "");

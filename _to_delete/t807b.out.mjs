// _to_delete/t807lib/kworbVn.js
function normKey(s) {
  return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "");
}
function titleKey(s) {
  return normKey(String(s || "").replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/\s[-–]\s.*$/, " "));
}

// _to_delete/t807lib/csvParse.js
var KEY_VERSION = 1;
function csvStream(onHeader, onRow, preset) {
  let row = [], cell = "", q2 = false, qq = false, col = 0, has = false, skipLF = false, first = true, started = false, want = null, base = 0, at = 0;
  if (Array.isArray(preset)) {
    first = false;
    started = true;
    want = [];
    for (const i of preset) want[i] = true;
  }
  const keep = () => !want || want[col];
  const endRow = (pos) => {
    if (keep()) row[col] = cell;
    const empty = !has && col === 0;
    const cells = row;
    row = [];
    cell = "";
    col = 0;
    has = false;
    if (empty) return;
    if (first) {
      first = false;
      const idxs = onHeader(cells, pos);
      want = [];
      for (const i of idxs) want[i] = true;
      return;
    }
    onRow(cells, pos);
  };
  return {
    push(text) {
      let s = text;
      if (!started) {
        started = true;
        if (s.charCodeAt(0) === 65279) s = s.slice(1);
      }
      for (let i = 0; i < s.length; i++) {
        at = base + i + 1;
        const c = s[i];
        if (skipLF) {
          skipLF = false;
          if (c === "\n") continue;
        }
        if (qq) {
          qq = false;
          if (c === '"') {
            if (keep()) cell += '"';
            continue;
          }
          q2 = false;
        }
        if (q2) {
          if (c === '"') qq = true;
          else if (keep()) cell += c;
        } else if (c === '"') {
          q2 = true;
          has = true;
        } else if (c === ",") {
          if (keep()) row[col] = cell;
          cell = "";
          col++;
          has = true;
        } else if (c === "\n" || c === "\r") {
          if (c === "\r") skipLF = true;
          endRow(at);
        } else {
          has = true;
          if (keep()) cell += c;
        }
      }
      base += s.length;
    },
    end() {
      if (has || col > 0 || cell !== "") endRow(base);
    }
  };
}
function hash16(str) {
  let a = 2166136261, b = 16777619 ^ 2654435769;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619) >>> 0;
    b = Math.imul(b ^ c, 2246822507) >>> 0;
  }
  return a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0");
}
var norm = (h) => String(h || "").toLowerCase().replace(/[^a-z0-9]/g, "");
var dateOnly = (v) => {
  const m = String(v || "").match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
};
var NEED = ["id", "productTitle", "mainArtist"];
var WANT = { id: "id", order: "order", title: "title", titleVersion: "titleversion", upc: "upccode", isrc: "isrccode", productTitle: "producttitle", productVersion: "producttitleversion", releaseDate: "productreleasedate", label: "label", mainArtist: "mainartist", featuredArtist: "featuredartist" };
function trackReportReader(presetIdx = null) {
  let idx = presetIdx || null;
  const rows = [], seen = /* @__PURE__ */ new Set();
  const stats = { skipped: 0, noArtist: 0, noIsrc: 0, usedProductTitle: 0 };
  return {
    stats,
    rows,
    get idx() {
      return idx;
    },
    wantIdxs() {
      return Object.values(idx || {}).filter((i) => i >= 0);
    },
    onHeader(cells) {
      idx = {};
      const byName = {};
      cells.forEach((h, i) => {
        byName[norm(h)] = i;
      });
      for (const [k, name] of Object.entries(WANT)) idx[k] = byName[name] == null ? -1 : byName[name];
      for (const k of NEED) if (idx[k] < 0) throw new Error(`Column "${WANT[k]}" not found \u2014 is this the track report (ProductTrack_report)?`);
      return Object.values(idx).filter((i) => i >= 0);
    },
    onRow(r2) {
      const g = (k) => idx[k] < 0 ? "" : String(r2[idx[k]] ?? "").trim();
      const id = Number(g("id"));
      const own = g("title"), product = g("productTitle");
      const title = own || product;
      if (!Number.isFinite(id) || id <= 0 || !title || seen.has(id)) {
        stats.skipped++;
        return;
      }
      seen.add(id);
      if (!own) stats.usedProductTitle++;
      if (!g("mainArtist")) stats.noArtist++;
      if (!g("isrc")) stats.noIsrc++;
      const o = {
        id,
        isrc: g("isrc") || null,
        upc: g("upc") || null,
        title,
        track_title: own || null,
        title_version: g("titleVersion") || null,
        product_title: product || null,
        product_version: g("productVersion") || null,
        track_order: Number(g("order")) || null,
        label: g("label") || null,
        main_artist: g("mainArtist"),
        featured_artist: g("featuredArtist") || null,
        release_date: dateOnly(g("releaseDate")),
        title_key: titleKey(title)
      };
      o.row_hash = hash16([KEY_VERSION, o.id, o.isrc, o.upc, o.title, o.track_title, o.title_version, o.product_title, o.product_version, o.track_order, o.label, o.main_artist, o.featured_artist, o.release_date, o.title_key].join("|"));
      rows.push(o);
    }
  };
}
async function readTrackReport(file, onProgress) {
  const reader = trackReportReader();
  const parser = csvStream(reader.onHeader, reader.onRow);
  const dec = new TextDecoder("utf-8");
  const stream = file.stream().getReader();
  let done = 0;
  for (; ; ) {
    const { value, done: fin } = await stream.read();
    if (fin) break;
    parser.push(dec.decode(value, { stream: true }));
    done += value.byteLength;
    if (onProgress) onProgress(done, file.size);
  }
  parser.push(dec.decode());
  parser.end();
  return { rows: reader.rows, ...reader.stats };
}

// _to_delete/t807b.entry.mjs
var head = ["Id", "Order", "Title", "TitleVersion", "UpcCode", "IsrcCode", "ProductTitle", "ProductTitleVersion", "ProductReleaseDate", "Label", "Link", "MainArtist", "FeaturedArtist"];
var q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
var lines = [head.join(",")];
for (let i = 1; i <= 3e3; i++) lines.push([i, 1, q(i % 5 === 0 ? `B\xE0i, "x"
${i}` : `\u0110\xEAm ${i}`), "", "0" + i, "VN" + i, q("SP " + i), "", "2026-11-30T00:00:00Z", "VIEENT", "https://x/" + "a".repeat(100), q("Ngh\u1EC7 s\u0129 " + i % 9), ""].join(","));
var blob = new Blob(["\uFEFF" + lines.join("\r\n") + "\r\n"]);
var r = await readTrackReport(blob, () => {
});
console.log(r.rows.length === 3e3 && r.rows[4].title === 'B\xE0i, "x"\n5' && r.rows[0].main_artist === "Ngh\u1EC7 s\u0129 1" ? "PASS browser reader unchanged" : "FAIL " + r.rows.length + JSON.stringify(r.rows[4]));

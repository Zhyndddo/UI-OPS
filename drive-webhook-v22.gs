// v22 (Round 902) = v21 + the Design request lists now come from the master table BACKLOG!A4:F100 (Group | Platform | Loại Artwork | Ratio | Size), NOT from the filtered dependent-dropdown columns M:O / Q:S / U:W.
// v20 (Round 898) = v19d + the DESIGN / VIDEO REQUEST sheet ("2026 REQUEST DESIGN & VIDEO - VIEENT"): action 'designMeta' (lists for the form: users per team, platforms / design types / ratios per team, the design catalog), 'designAdd' (writes ONE request row into the team's tab ARTIST / SOCIAL / OTHER below row 8, exactly like the sheet's own input row: Request Date, Priority, TASK, Platform, Size, Description, Start date, Deadline, User, code) and 'designStatus' (reads the status / executor / dates of given codes back from BACKLOG). Paste over your script, KEEP your SECRET + FOLDER_ID, Deploy > Manage deployments > pencil > New version. The script's Google account must be an EDITOR of the design sheet (no new permission scope). Optional script properties: DESIGN_SHEET_ID (another sheet, e.g. a test COPY), DESIGN_SHEET_ID_DEMO (used when the payload has demo:true; without it demo calls are refused).
// v19d (Round 879) = v19c + action 'qrSave': a QR code PNG (made by the public /picture page for a QR access code) is saved in <FOLDER_ID>/picture-render/qr-code (demo:true -> inside _DEMO TEST), file name "<link slug> - QR code.png" (a number is added when the name exists), a README.txt is created there once, and one row per QR goes to the Google Sheet "QR code log" in that same folder (Time | Link | File | Size | Who | Drive link). Paste over your script, KEEP your SECRET + FOLDER_ID, Deploy > Manage deployments > pencil > New version. No new permission.
// v19c (Round 867) = v19b + the plain upload (filename + subfolder) honours demo:true: the file goes to <_DEMO TEST>/<subfolder> (e.g. rights-declarations) instead of the real folder; ping now also says demoUpload:true. Paste over v19b, same SECRET / FOLDER_ID / ids at the top, deploy a NEW version.
// v19b (Round 854, speed + demo log fix) = v19 + (1) the demo form log is its OWN sheet (property DECL_LOG_ID_DEMO, name "... (DEMO)") so a demo call can never move the real log; (2) the form-log sheet is checked/moved/header-fixed only ONCE (not on every row); (3) folder ids of _INBOX / PHÁI SINH / year-month and of each upload sub-folder are remembered in CacheService (6 h, verified on use) so public uploads stop searching Drive and waiting on the script-wide lock.
// v19 = v18 + DEMO MODE (Round 854): any payload with demo:true builds/reads everything under the "_DEMO TEST" folder (DEMO_ROOT_ID) instead of NEW RELEASE (RELEASE_ROOT_ID). The "ping" answer now says demoRoot:true so the app can refuse demo Drive calls when an older script is still deployed. Paste over your script, KEEP your SECRET + FOLDER_ID, Deploy > New version.
// v18 = v17 + action 'linkCopy' (Round 781): copies the Google Drive FILE / FOLDER links a partner typed into the /newproject form into that submission's folder (the _INBOX key folder, or the product's Data folder), into the same sub folders as uploads (AUDIO / ARTWORK / MV / PROMO / DESIGN-SPECS). Other hosts are never touched here (the app tells AR to download them by hand). Paste over your script, keep SECRET + FOLDER_ID + RELEASE_ROOT_ID, Deploy > New version. Google may ask to approve Drive access again.
// v17 = v16 + action 'phaiSinhPull' (Round 764): copies the Google Drive FILE / FOLDER links a sender typed on the public Phái sinh form into that form's Drive folder (sub-folder "Files from links"). Paste over your script, keep SECRET + FOLDER_ID (+ RELEASE_ROOT_ID), Deploy > New version. Google may ask to approve Drive access again.
// v16 = v15 + action 'phaiSinhKeep' (Round 756): when a public Phái sinh form is submitted, its upload folder is moved out of the temporary _INBOX (cleaned after 45 days) into NEW RELEASE / PHÁI SINH (form công khai) / yyyy-mm / <code> - <song>. Paste over your script, keep SECRET + FOLDER_ID (+ RELEASE_ROOT_ID), Deploy > New version. No new permissions.
// v15 = v14 + the form log sheet ("Khai bao ban quyen - Log") now lives in the NEW RELEASE folder (RELEASE_ROOT_ID) instead of the upload folder, an existing sheet is moved there on the next row (or run moveDeclLog once), new column 'DID'. Paste over your script, keep SECRET + FOLDER_ID (+ RELEASE_ROOT_ID), Deploy > New version. No new permissions.
// Google Apps Script v8 — v7 + RELEASE UPLOADS / FILES (Round 696): actions releaseUploadInit / releaseUploadFinalize (artist uploads straight into the product's Data sub-folders) and releaseSaveFile (PDF/.docx saved into the Data folder). Same install steps as v7.
// (was) v7 — v6 + RELEASE FOLDERS (Round 693): action 'releaseFolder' builds NEW RELEASE / SINGLE|EP-ALBUM / year / month / product folder (+ Data/ARTWORK/AUDIO). Keep SECRET + FOLDER_ID; run authorizeAll; New version.
// (was) v6 — v5 + EVENT CHECK-IN (Round 574): guests register -> QR emailed (Gmail) -> scanned at the door. Guest list = a Google Sheet.
// ORDER MATTERS (new permissions: Gmail send): 1) paste this, keep your SECRET/FOLDER_ID  2) pick `authorizeAll` in the function dropdown, Run, approve  3) Deploy > Manage deployments > pencil > New version.
// Paste over your current script, KEEP your own SECRET and FOLDER_ID, then Deploy > Manage deployments > pencil > New version.
// Google will ask to approve one extra permission (Google Sheets / spreadsheets) the first time: allow it.
// The log sheet is created automatically the first time a picture is saved (named "Picture render log", inside FOLDER_ID).
// Columns: Time (Vietnam) | Name as typed | Who (staff: email / public page) | File | Drive link
const SECRET = 'KEEP_YOUR_CURRENT_SECRET';
const FOLDER_ID = 'KEEP_YOUR_CURRENT_FOLDER_ID';
const BIG_FILES_FOLDER = 'chat-uploads';   // created inside FOLDER_ID, with one sub-folder per month (YYYY-MM)
const LOG_NAME = 'Picture render log';
const RELEASE_ROOT_ID = '1PVDjfzlR0DC0hG0iClexnpi1W-T9qlDH';   // the big NEW RELEASE folder (Shared Drive). The script's Google account must be an Editor / Content manager there.
const DEMO_ROOT_ID = '1QawWw1LLSBTFHn6vsUlNbudNgQrqTIX9';   // "_DEMO TEST" folder inside NEW RELEASE (its README doc is the test log). The script account needs Editor there (it inherits from NEW RELEASE).
let DEMO_ = false;   // set per request from the payload; the global code runs again for every call
function root_() { return DEMO_ ? DEMO_ROOT_ID : RELEASE_ROOT_ID; }

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.secret !== SECRET) return out({ ok: false, error: 'forbidden' });
    DEMO_ = d.demo === true;
    if (d.action === 'ping') return out({ ok: true, pong: true, demoRoot: true, demoUpload: true });
    if (d.action === 'init') return out(initUpload_(d));
    if (d.action === 'finalize') return out(finalizeUpload_(d));
    if (d.action === 'logList') return out(listLog_());
    if (d.action === 'evRegister') return out(evRegister_(d));
    if (d.action === 'evMail') return out(evMail_(d));
    if (d.action === 'evCheckin') return out(evCheckin_(d));
    if (d.action === 'evStats') return out(evStats_());
    if (d.action === 'releaseFolder') return out(releaseFolder_(d));
    if (d.action === 'releaseUploadInit') return out(releaseUploadInit_(d));
    if (d.action === 'releaseUploadFinalize') return out(releaseUploadFinalize_(d));
    if (d.action === 'releaseSaveFile') return out(releaseSaveFile_(d));
    if (d.action === 'releaseCopyFile') return out(releaseCopyFile_(d));
    if (d.action === 'declLogRow') return out(declLogRow_(d));
    if (d.action === 'declLogFix') return out(declLogFix_(d));
    if (d.action === 'releaseThumb') return out(releaseThumb_(d));
    if (d.action === 'inboxUploadInit') return out(inboxUploadInit_(d));
    if (d.action === 'inboxUploadFinalize') return out(inboxUploadFinalize_(d));
    if (d.action === 'inboxMove') return out(inboxMove_(d));
    if (d.action === 'inboxInfo') return out(inboxInfo_(d));
    if (d.action === 'phaiSinhKeep') return out(phaiSinhKeep_(d));
    if (d.action === 'phaiSinhPull') return out(phaiSinhPull_(d));
    if (d.action === 'linkCopy') return out(linkCopy_(d));
    if (d.action === 'qrSave') return out(qrSave_(d));
    if (d.action === 'designMeta') return out(designMeta_(d));
    if (d.action === 'designAdd') return out(designAdd_(d));
    if (d.action === 'designStatus') return out(designStatus_(d));
    if (d.action === 'yearEndSheet') return out(yearEndSheet_(d));
    // one small base64 file (the pumpkin pictures, Picture render). Optional d.subfolder like "picture-render/invitation" (max 3 levels).
    const blob = Utilities.newBlob(Utilities.base64Decode(d.dataBase64), d.mimeType || 'image/png', d.filename);
    // v19c (Round 867): a demo upload with a subfolder lands in a small folder INSIDE the demo root ("_DEMO TEST"), never in the real FOLDER_ID tree.
    let target = DriveApp.getFolderById(DEMO_ ? DEMO_ROOT_ID : FOLDER_ID);
    if (d.subfolder) {
      String(d.subfolder).split('/').slice(0, 3).forEach(function (n) {
        n = String(n).replace(/[^A-Za-z0-9 _-]/g, '').trim();
        if (n) target = child_(target, n);
      });
    }
    const f = target.createFile(blob);
    if (d.logName) { try { logRow_(d, f); } catch (err) { /* the log must never break a save */ } }
    return out({ ok: true, url: f.getUrl(), id: f.getId() });
  } catch (err) { return out({ ok: false, error: String(err) }); }
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function child_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
function monthFolder_() {
  const root = child_(DriveApp.getFolderById(FOLDER_ID), BIG_FILES_FOLDER);
  return child_(root, Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM'));
}

// ---- Picture render log (Google Sheet) ----
function safeCell_(v) {   // a name starting with = + - @ would be run as a formula; force plain text
  v = String(v == null ? '' : v).slice(0, 200);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
function logSheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PICTURE_LOG_ID');
  if (id) { try { return SpreadsheetApp.openById(id).getSheets()[0]; } catch (err) { /* deleted: make a new one */ } }
  const ss = SpreadsheetApp.create(LOG_NAME);
  const sh = ss.getSheets()[0];
  sh.appendRow(['Time (Vietnam)', 'Name as typed', 'Who', 'File', 'Drive link']);
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, 5).setFontWeight('bold');
  DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(FOLDER_ID));
  props.setProperty('PICTURE_LOG_ID', ss.getId());
  return sh;
}
function logRow_(d, file) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    logSheet_().appendRow([
      Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss'),
      safeCell_(d.logName), safeCell_(d.logSource), file.getName(), file.getUrl()
    ]);
  } finally { lock.releaseLock(); }
}
// Read the log back for the app (last 5000 rows). Dates the sheet auto-converted are turned back into text.
function listLog_() {
  const id = PropertiesService.getScriptProperties().getProperty('PICTURE_LOG_ID');
  if (!id) return { ok: true, rows: [], sheetUrl: null };
  const ss = SpreadsheetApp.openById(id);
  const sh = ss.getSheets()[0];
  const last = sh.getLastRow();
  if (last < 2) return { ok: true, rows: [], sheetUrl: ss.getUrl() };
  const from = Math.max(2, last - 4999);
  const vals = sh.getRange(from, 1, last - from + 1, 5).getValues();
  const rows = vals.map(function (r) {
    return r.map(function (c, i) { return (c instanceof Date) ? Utilities.formatDate(c, 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss') : String(c == null ? '' : c); });
  }).filter(function (r) { return r[1] !== ''; });
  return { ok: true, rows: rows, sheetUrl: ss.getUrl() };
}
// Run this once from the editor (select it, press Run) to see the log sheet's address in "Execution log".
function showLogUrl() { Logger.log(logSheet_().getParent().getUrl()); }

// Opens a Drive "resumable upload" slot and hands its address back; the browser then sends the file straight to Google.
function initUpload_(d, folderOverride) {
  const folder = folderOverride || monthFolder_();
  const headers = {
    Authorization: 'Bearer ' + ScriptApp.getOAuthToken(),
    'X-Upload-Content-Type': d.mimeType || 'application/octet-stream',
    'X-Upload-Content-Length': String(d.size)
  };
  const opts = { method: 'post', contentType: 'application/json; charset=UTF-8', payload: JSON.stringify({ name: d.name, parents: [folder.getId()] }), muteHttpExceptions: true };
  const url = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true';
  let res;
  if (d.origin) {   // lets the browser upload cross-origin (CORS). If Google Apps Script refuses this header, retry without it.
    try { res = UrlFetchApp.fetch(url, Object.assign({}, opts, { headers: Object.assign({ Origin: d.origin }, headers) })); }
    catch (err) { res = null; }
  }
  if (!res) res = UrlFetchApp.fetch(url, Object.assign({}, opts, { headers: headers }));
  const h = res.getAllHeaders();
  const loc = h['Location'] || h['location'];
  if (res.getResponseCode() !== 200 || !loc) return { ok: false, error: 'init failed ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 200) };
  return { ok: true, uploadUrl: loc };
}

function isUnder_(file, rootId, maxDepth) {
  let level = [file];
  for (let depth = 0; depth < (maxDepth || 6); depth++) {
    const next = [];
    for (const f of level) {
      const it = f.getParents();
      while (it.hasNext()) { const p = it.next(); if (p.getId() === rootId) return true; next.push(p); }
    }
    if (!next.length) return false;
    level = next;
  }
  return false;
}

// Checks the finished file really is in our folder with the expected size, shares it with the VIEENT domain (link needed), returns links.
function finalizeUpload_(d) {
  let file = null;
  if (d.fileId) { try { file = DriveApp.getFileById(d.fileId); } catch (err) { file = null; } }
  if (!file && d.name) { const it = DriveApp.getFilesByName(d.name); while (it.hasNext()) { const f = it.next(); if (isUnder_(f, FOLDER_ID)) { file = f; break; } } }
  if (!file) return { ok: false, error: 'file not found in Drive' };
  if (!isUnder_(file, FOLDER_ID)) return { ok: false, error: 'file is outside the upload folder' };
  if (d.size && Number(file.getSize()) !== Number(d.size)) return { ok: false, error: 'size mismatch: Drive has ' + file.getSize() + ', expected ' + d.size };
  try { file.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW); }
  catch (err) { return { ok: false, error: 'could not share with the domain: ' + err }; }
  const id = file.getId();
  return { ok: true, id: id, name: file.getName(), size: file.getSize(), mimeType: file.getMimeType(), url: file.getUrl(), previewUrl: 'https://drive.google.com/file/d/' + id + '/preview' };
}


// ============================ RELEASE FOLDERS (Round 693) ============================
// Layout (same as the team uses by hand):
//   NEW RELEASE / SINGLE / NĂM 2026 / Tháng 11/2026 / <Artist - Title - DDMMYY> / Data - <same name> / ARTWORK + AUDIO
//   NEW RELEASE / EP/ALBUM / EP/ALBUM 2026 / <Artist - Title - DDMMYY> / Data - <same name> / ARTWORK + AUDIO   (no month level there today)
// Everything is "create if missing" by exact name, so calling it twice returns the same folder. Old "[ĐÃ PHÁT HÀNH]" year folders are reused, never duplicated.
function anyChild_(parent, names) {
  for (let i = 0; i < names.length; i++) { const it = parent.getFoldersByName(names[i]); if (it.hasNext()) return it.next(); }
  return parent.createFolder(names[0]);
}
function cleanName_(s) { return String(s || '').normalize('NFC').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180); }
function relTarget_(d) {   // builds/finds the product + Data folders (create if missing). Caller holds the lock.
  const year = Number(d.year), month = Number(d.month);
  const name = cleanName_(d.name);
  if (!name || !(year >= 2020 && year <= 2100) || !(month >= 1 && month <= 12)) throw new Error('bad data');
  const single = d.kind !== 'epalbum';
  const root = DriveApp.getFolderById(root_());
  const top = anyChild_(root, [single ? 'SINGLE' : 'EP/ALBUM']);
  const y = String(year);
  let parent = single
    ? anyChild_(top, ['NĂM ' + y, '[ĐÃ PHÁT HÀNH] NĂM ' + y])
    : anyChild_(top, ['EP/ALBUM ' + y, 'EP/ALBUM ' + y + ' (ĐÃ PHÁT HÀNH)', 'ĐÃ PHÁT HÀNH (EP/ALBUM ' + y + ')']);
  if (single) parent = anyChild_(parent, ['Tháng ' + (month < 10 ? '0' : '') + month + '/' + y]);
  const product = anyChild_(parent, [name]);
  const data = anyChild_(product, ['Data - ' + name]);
  anyChild_(data, ['ARTWORK']);
  anyChild_(data, ['AUDIO']);
  return { product: product, data: data };
}
function releaseFolder_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const t = relTarget_(d);
    return { ok: true, id: t.product.getId(), url: t.product.getUrl(), dataUrl: t.data.getUrl() };
  } catch (err) { return { ok: false, error: 'release folder failed: ' + err }; }
  finally { lock.releaseLock(); }
}
function subName_(s) { return String(s || '').replace(/[^A-Za-z0-9 _-]/g, '').trim().slice(0, 40) || 'ARTWORK'; }
// Artist upload: resumable slot inside <product>/Data/<sub> (sub = ARTWORK, AUDIO, MV, PROMO, DESIGN-SPECS ...)
// Round 706: no timestamp prefix any more - the name the artist chose is kept; if it exists in that folder, "name (2).ext" is used. The name is returned to the caller.
function uniqueName_(folder, name) {
  const m = String(name || 'file').match(/^(.*?)(\.[A-Za-z0-9]{1,8})?$/);
  const stem = m[1] || 'file', ext = m[2] || '';
  let n = name, i = 2;
  while (folder.getFilesByName(n).hasNext() && i < 200) { n = stem + ' (' + i + ')' + ext; i++; }
  return n;
}
function releaseUploadInit_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  let sub;
  try { sub = anyChild_(relTarget_(d).data, [subName_(d.sub)]); }
  catch (err) { return { ok: false, error: 'release folder failed: ' + err }; }
  finally { lock.releaseLock(); }
  const uname = uniqueName_(sub, d.fileName);
  const r = initUpload_({ name: uname, mimeType: d.mimeType, size: d.size, origin: d.origin }, sub);
  if (r.ok) r.name = uname;
  return r;
}
// Checks the finished file is inside THIS product's folder with the expected size. No sharing change (the shared drive's rules apply).
function releaseUploadFinalize_(d) {
  let product;
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { product = relTarget_(d).product; } catch (err) { return { ok: false, error: 'release folder failed: ' + err }; } finally { lock.releaseLock(); }
  let file = null;
  if (d.fileId) { try { file = DriveApp.getFileById(d.fileId); } catch (err) { file = null; } }
  if (!file && d.fileName) { const it = DriveApp.getFilesByName(d.fileName); while (it.hasNext()) { const f = it.next(); if (isUnder_(f, product.getId(), 6)) { file = f; break; } } }
  if (!file) return { ok: false, error: 'file not found in Drive' };
  if (!isUnder_(file, product.getId(), 6)) return { ok: false, error: 'file is outside this product folder' };
  if (d.size && Number(file.getSize()) !== Number(d.size)) return { ok: false, error: 'size mismatch: Drive has ' + file.getSize() + ', expected ' + d.size };
  return { ok: true, id: file.getId(), name: file.getName(), size: file.getSize(), mimeType: file.getMimeType(), url: file.getUrl() };
}
// Round 708 — small preview (base64) of an image that sits inside THIS product's folder; the form page shows it to the artist who sent it.
function releaseThumb_(d) {
  let product;
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { product = relTarget_(d).product; } catch (err) { return { ok: false, error: 'release folder failed: ' + err }; } finally { lock.releaseLock(); }
  let file = null;
  try { file = DriveApp.getFileById(String(d.fileId || '')); } catch (err) { return { ok: false, error: 'file not found' }; }
  if (!isUnder_(file, product.getId(), 6)) return { ok: false, error: 'file is outside this product folder' };
  const mt = String(file.getMimeType() || '');
  if (mt.indexOf('image/') !== 0) return { ok: false, error: 'not an image' };
  let blob = null;
  try { blob = file.getThumbnail(); } catch (err) { blob = null; }
  if (!blob && Number(file.getSize()) <= 3 * 1024 * 1024) blob = file.getBlob();
  if (!blob) return { ok: false, error: 'no preview available' };
  return { ok: true, mimeType: blob.getContentType() || 'image/png', b64: Utilities.base64Encode(blob.getBytes()) };
}
// Saves one generated file (PDF / .docx, base64) into <product>/Data (or Data/<sub>). A file with the same name there is moved to the trash first.
function releaseSaveFile_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    let folder = relTarget_(d).data;
    if (d.sub) folder = anyChild_(folder, [subName_(d.sub)]);
    const fname = cleanName_(d.fileName).replace(/[\\/:*?"<>|]/g, ' ').slice(0, 150);
    if (!fname) return { ok: false, error: 'bad data' };
    const it = folder.getFilesByName(fname);
    while (it.hasNext()) { try { it.next().setTrashed(true); } catch (err) { /* keep going */ } }
    const f = folder.createFile(Utilities.newBlob(Utilities.base64Decode(d.dataBase64), d.mimeType || 'application/octet-stream', fname));
    return { ok: true, id: f.getId(), url: f.getUrl(), name: fname };
  } catch (err) { return { ok: false, error: 'save failed: ' + err }; }
  finally { lock.releaseLock(); }
}

// Round 725 — copy an existing Drive file (by id) into the product's Data folder (the signed rights PDF). Same name replaces the older copy.
function releaseCopyFile_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const folder = relTarget_(d).data;
    const src = DriveApp.getFileById(String(d.fileId || ''));
    const fname = cleanName_(d.fileName).replace(/[\\/:*?"<>|]/g, ' ').slice(0, 150) || src.getName();
    const it = folder.getFilesByName(fname);
    while (it.hasNext()) { try { it.next().setTrashed(true); } catch (err) { /* keep going */ } }
    const f = src.makeCopy(fname, folder);
    return { ok: true, id: f.getId(), url: f.getUrl(), name: fname };
  } catch (err) { return { ok: false, error: 'copy failed: ' + err }; }
  finally { lock.releaseLock(); }
}

// ============================ INBOX FOR UNLINKED SONGS (Round 700) ============================
// Artists who submit the blank /khai-bao form for a song that is not linked to a product yet upload here:
//   NEW RELEASE / _INBOX (chưa liên kết sản phẩm) / <random key> / <ARTWORK|AUDIO|MV|PROMO|DESIGN-SPECS> / files
// When AR links the product, inboxMove_ moves everything into <product>/Data/<same sub folders> (links keep working: same file ids).
const INBOX_NAME = '_INBOX (chưa liên kết sản phẩm)';
// v19b — remembered folder ids (CacheService, 6 h). A remembered id is used only if the folder still exists and is not trashed; otherwise the normal search runs again.
function cacheGet_(k) { try { return CacheService.getScriptCache().get(k); } catch (e) { return null; } }
function cachePut_(k, v) { try { CacheService.getScriptCache().put(k, v, 21600); } catch (e) { /* cache is optional */ } }
function cachedFolder_(k) { const id = cacheGet_(k); if (!id) return null; try { const f = DriveApp.getFolderById(id); return f.isTrashed() ? null : f; } catch (e) { return null; } }
function cachedChild_(k, getParent, names) { const c = cachedFolder_(k); if (c) return c; const f = anyChild_(getParent(), names); cachePut_(k, f.getId()); return f; }
function inboxRoot_() { return cachedChild_('ib:' + root_(), function () { return DriveApp.getFolderById(root_()); }, [INBOX_NAME]); }
function inboxKey_(k) { k = String(k || ''); if (!/^[a-f0-9]{16,40}$/.test(k)) throw new Error('bad key'); return k; }
function inboxKeyFolder_(key, create) {
  const ck = 'ik:' + root_() + ':' + key, hit = cachedFolder_(ck);
  if (hit) return hit;
  const inbox = inboxRoot_();
  let f = null;
  if (create) f = anyChild_(inbox, [key]);
  else { const it = inbox.getFoldersByName(key); f = it.hasNext() ? it.next() : null; }
  if (f) cachePut_(ck, f.getId());
  return f;
}
function inboxUploadInit_(d) {
  // v19b: a sub-folder already used by this upload session is remembered -> no lock, no search
  const sk = 'is:' + root_() + ':' + String(d.inboxKey || '') + ':' + subName_(d.sub);
  let sub = null;
  try { inboxKey_(d.inboxKey); sub = cachedFolder_(sk); } catch (err) { return { ok: false, error: 'inbox failed: ' + err }; }
  if (!sub) {
    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try { sub = anyChild_(inboxKeyFolder_(inboxKey_(d.inboxKey), true), [subName_(d.sub)]); cachePut_(sk, sub.getId()); }
    catch (err) { return { ok: false, error: 'inbox failed: ' + err }; }
    finally { lock.releaseLock(); }
  }
  const uname = uniqueName_(sub, d.fileName);
  const r = initUpload_({ name: uname, mimeType: d.mimeType, size: d.size, origin: d.origin }, sub);
  if (r.ok) r.name = uname;
  return r;
}
function inboxUploadFinalize_(d) {
  let kf;
  try { kf = inboxKeyFolder_(inboxKey_(d.inboxKey), false); } catch (err) { return { ok: false, error: 'inbox failed: ' + err }; }
  if (!kf) return { ok: false, error: 'inbox folder not found' };
  let file = null;
  if (d.fileId) { try { file = DriveApp.getFileById(d.fileId); } catch (err) { file = null; } }
  if (!file && d.fileName) { const it = DriveApp.getFilesByName(d.fileName); while (it.hasNext()) { const f = it.next(); if (isUnder_(f, kf.getId(), 4)) { file = f; break; } } }
  if (!file) return { ok: false, error: 'file not found in Drive' };
  if (!isUnder_(file, kf.getId(), 4)) return { ok: false, error: 'file is outside the inbox folder' };
  if (d.size && Number(file.getSize()) !== Number(d.size)) return { ok: false, error: 'size mismatch: Drive has ' + file.getSize() + ', expected ' + d.size };
  return { ok: true, id: file.getId(), name: file.getName(), size: file.getSize(), mimeType: file.getMimeType(), url: file.getUrl() };
}
// Round 734 — read-only: the URL of one inbox folder (for the internal notify email). { ok:true, url } or { ok:true, url:null } when nothing was uploaded under that key.
function inboxInfo_(d) {
  try { const kf = inboxKeyFolder_(inboxKey_(d.inboxKey), false); return { ok: true, url: kf ? kf.getUrl() : null }; }
  catch (err) { return { ok: false, error: 'inbox info failed: ' + err }; }
}
// d = same product fields as releaseFolder (year, month, name, kind) + inboxKey. Moves every file into <product>/Data/<sub>, then trashes the empty inbox folder.
function inboxMove_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const kf = inboxKeyFolder_(inboxKey_(d.inboxKey), false);
    if (!kf) return { ok: true, moved: 0 };
    const data = relTarget_(d).data;
    let moved = 0, failed = 0;
    const subs = kf.getFolders();
    while (subs.hasNext()) {
      const s = subs.next();
      const target = anyChild_(data, [s.getName()]);
      const files = s.getFiles();
      while (files.hasNext()) { const f = files.next(); try { f.moveTo(target); moved++; } catch (err) { failed++; } }
      if (!s.getFiles().hasNext()) { try { s.setTrashed(true); } catch (err) { /* keep going */ } }
    }
    if (!failed) { try { kf.setTrashed(true); } catch (err) { /* keep going */ } }
    return { ok: failed === 0, moved: moved, failed: failed };
  } catch (err) { return { ok: false, error: 'inbox move failed: ' + err }; }
  finally { lock.releaseLock(); }
}

// Round 756 — public Phái sinh form: keep the uploaded files for good. d = { inboxKey, code, title }. Moves the inbox key folder to
// NEW RELEASE / PHÁI SINH (form công khai) / yyyy-mm / "<code> - <title>" and returns its link ({ ok:true, url:null } when nothing was uploaded).
const PHAISINH_TOP = 'PHÁI SINH (form công khai)';
function phaiSinhKeep_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const kf = inboxKeyFolder_(inboxKey_(d.inboxKey), false);
    if (!kf) return { ok: true, url: null };
    const top = cachedChild_('pt:' + root_(), function () { return DriveApp.getFolderById(root_()); }, [PHAISINH_TOP]);
    const ymName = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM');
    const ym = cachedChild_('pm:' + root_() + ':' + ymName, function () { return top; }, [ymName]);
    kf.moveTo(ym);
    kf.setName(cleanName_(String(d.code || 'PS') + ' - ' + String(d.title || '')) || String(d.code || 'PS'));
    return { ok: true, url: kf.getUrl() };
  } catch (err) { return { ok: false, error: 'keep failed: ' + err }; }
  finally { lock.releaseLock(); }
}

// Round 704 — housekeeping: moves Inbox folders older than INBOX_KEEP_DAYS to the Drive trash (still recoverable for 30 days).
// Run it by hand, or add a time-driven trigger (Triggers > Add trigger > cleanInbox > Time-driven > Week timer).
const INBOX_KEEP_DAYS = 45;
function cleanInbox() {
  const inbox = anyChild_(DriveApp.getFolderById(root_()), [INBOX_NAME]);
  const limit = Date.now() - INBOX_KEEP_DAYS * 86400000;
  const it = inbox.getFolders();
  let n = 0;
  while (it.hasNext()) { const f = it.next(); if (f.getDateCreated().getTime() < limit) { f.setTrashed(true); n++; } }
  Logger.log('Inbox folders trashed: ' + n);
}

// ============================ EVENT CHECK-IN (Round 574) ============================
// Sheet "Event check-in" (made automatically inside FOLDER_ID). Columns:
// A Registered (Vietnam) | B Name | C Email | D Organisation | E QR token | F Mail | G Checked in | H Mails sent
const EV_NAME = 'Event check-in';
const EV_MAX_MAILS = 5;   // one guest can get their QR emailed at most this many times

function evSheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('EVENT_SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id).getSheets()[0]; } catch (err) { /* deleted: make a new one */ } }
  const ss = SpreadsheetApp.create(EV_NAME);
  const sh = ss.getSheets()[0];
  sh.appendRow(['Registered (Vietnam)', 'Name', 'Email', 'Organisation', 'QR token', 'Mail', 'Checked in', 'Mails sent']);
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, 8).setFontWeight('bold');
  DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(FOLDER_ID));
  props.setProperty('EVENT_SHEET_ID', ss.getId());
  return sh;
}
function fmt_(c) { return (c instanceof Date) ? Utilities.formatDate(c, 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss') : String(c == null ? '' : c); }
function nowVn_() { return Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss'); }
function esc_(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function findRow_(sh, col, value) {   // 1-based row number or 0
  const last = sh.getLastRow();
  if (last < 2) return 0;
  const vals = sh.getRange(2, col, last - 1, 1).getValues();
  const want = String(value).trim().toLowerCase();
  for (let i = 0; i < vals.length; i++) if (String(vals[i][0]).trim().toLowerCase() === want) return i + 2;
  return 0;
}

// Registers a guest (or recognises the same email again and hands back the ORIGINAL token). Does not send mail.
function evRegister_(d) {
  const email = String(d.email || '').trim().toLowerCase();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(email) || !d.token) return { ok: false, error: 'bad data' };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = evSheet_();
    const row = findRow_(sh, 3, email);
    if (row) return { ok: true, again: true, token: String(sh.getRange(row, 5).getValue()) };
    sh.appendRow([nowVn_(), safeCell_(d.name), safeCell_(email), safeCell_(d.org), String(d.token), 'pending', '', 0]);
    return { ok: true, again: false, token: String(d.token) };
  } finally { lock.releaseLock(); }
}

// Emails the QR for an existing token (looked up in the sheet, so the address cannot be changed by the caller).
function evMail_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = evSheet_();
    const row = findRow_(sh, 5, d.token);
    if (!row) return { ok: false, error: 'unknown token' };
    const r = sh.getRange(row, 1, 1, 8).getValues()[0];
    const sent = Number(r[7]) || 0;
    if (sent >= EV_MAX_MAILS) return { ok: false, error: 'resend limit' };
    if (MailApp.getRemainingDailyQuota() < 1) { sh.getRange(row, 6).setValue('quota - not sent'); return { ok: false, error: 'mail quota' }; }
    const ev = d.event || {};
    const png = Utilities.newBlob(Utilities.base64Decode(d.qrBase64), 'image/png', 'ma-qr.png');
    const html =
      '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#222;max-width:520px">' +
      '<p>Kính gửi <b>' + esc_(r[1]) + '</b>,</p>' +
      '<p>Cảm ơn Quý khách đã đăng ký tham dự:</p>' +
      '<p style="font-size:17px;color:#1b4286"><b>' + esc_(ev.title) + '</b></p>' +
      '<p>🕘 ' + esc_(ev.when) + '<br>📍 ' + esc_(ev.where) + '</p>' +
      '<p style="text-align:center"><img src="cid:qr" alt="Mã QR" width="240" height="240" style="border:1px solid #ccc;padding:8px;background:#fff"></p>' +
      '<p>' + esc_(ev.note) + '</p>' +
      '<p style="color:#666;font-size:13px">Mã QR dành riêng cho Quý khách, vui lòng không chia sẻ. Ảnh mã QR cũng được đính kèm trong email này.<br>— ' + esc_(ev.host) + '</p></div>';
    MailApp.sendEmail({
      to: String(r[2]), subject: 'Mã QR tham dự – ' + String(ev.title || 'Sự kiện'), htmlBody: html,
      body: 'Mã QR tham dự của Quý khách được đính kèm. ' + String(ev.note || ''),
      inlineImages: { qr: png }, attachments: [png], name: String(ev.host || 'Ban tổ chức')
    });
    sh.getRange(row, 6).setValue('sent ' + nowVn_());
    sh.getRange(row, 8).setValue(sent + 1);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: 'mail failed: ' + err };
  } finally { lock.releaseLock(); }
}

// Door scan: first scan marks the guest in, later scans say "already".
function evCheckin_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = evSheet_();
    const row = findRow_(sh, 5, d.token);
    const stats = evCounts_(sh);
    if (!row) return { ok: true, status: 'unknown', total: stats.total, checked: stats.checked };
    const r = sh.getRange(row, 1, 1, 8).getValues()[0];
    if (String(r[6]) !== '') return { ok: true, status: 'already', name: String(r[1]), org: String(r[3]), at: fmt_(r[6]), total: stats.total, checked: stats.checked };
    const at = nowVn_();
    sh.getRange(row, 7).setValue(at);
    return { ok: true, status: 'ok', name: String(r[1]), org: String(r[3]), at: at, total: stats.total, checked: stats.checked + 1 };
  } finally { lock.releaseLock(); }
}
function evCounts_(sh) {
  const last = sh.getLastRow();
  if (last < 2) return { total: 0, checked: 0 };
  const g = sh.getRange(2, 7, last - 1, 1).getValues();
  let c = 0; for (let i = 0; i < g.length; i++) if (String(g[i][0]) !== '') c++;
  return { total: last - 1, checked: c };
}
function evStats_() { const c = evCounts_(evSheet_()); return { ok: true, total: c.total, checked: c.checked }; }

// Run ONCE from the editor after pasting (Run > approve every permission: Sheets, Drive, Gmail send), THEN deploy a New version.
function authorizeAll() {
  MailApp.getRemainingDailyQuota();
  DriveApp.getFolderById(FOLDER_ID);
  Logger.log('Release root: ' + DriveApp.getFolderById(root_()).getName());
  Logger.log('Inbox folder: ' + anyChild_(DriveApp.getFolderById(root_()), [INBOX_NAME]).getUrl());
  LockService.getScriptLock();
  Logger.log('Mail quota left today: ' + MailApp.getRemainingDailyQuota());
  Logger.log('Guest sheet: ' + evSheet_().getParent().getUrl());
}
function showEventSheetUrl() { Logger.log(evSheet_().getParent().getUrl()); }


// ---- Round 727: rights-declaration log (one Google Sheet in the Drive root folder, one row per form submission) ----
const DECL_LOG_NAME = 'Khai bao ban quyen - Log';
const DECL_HEAD = ['Thoi gian (VN)', 'San pham', 'Nghe si', 'Sang tac', 'Loai hinh', 'Ngay phat hanh', 'Label', 'Nguoi gui', 'Chuc vu', 'Email', 'So huu', 'Cap phep', 'Thay the khai bao cu', 'PDF ban quyen', 'PDF thong tin', 'Thu muc san pham', 'Ma khai bao', 'DID', 'Minh chung', 'Dong y'];
function declLogSheet_() {
  const props = PropertiesService.getScriptProperties();
  const pk = DEMO_ ? 'DECL_LOG_ID_DEMO' : 'DECL_LOG_ID';   // v19b: the demo log is a separate sheet, the real one is never touched by a demo call
  const nm = DEMO_ ? DECL_LOG_NAME + ' (DEMO)' : DECL_LOG_NAME;
  const id = props.getProperty(pk);
  if (id) {
    try {
      const sh0 = SpreadsheetApp.openById(id).getSheets()[0];
      const okKey = pk + '_OK', okVal = id + ':' + DECL_HEAD.length;
      if (props.getProperty(okKey) !== okVal) {   // v19b: park-in-folder + header check run once per sheet / header version, not on every row
        try {
          const f = DriveApp.getFileById(id), ps = f.getParents();
          let inRoot = false; while (ps.hasNext()) { if (ps.next().getId() === root_()) inRoot = true; }
          if (!inRoot) f.moveTo(DriveApp.getFolderById(root_()));
          if (String(sh0.getRange(1, DECL_HEAD.length).getValue()) !== 'Dong y') sh0.getRange(1, 1, 1, DECL_HEAD.length).setValues([DECL_HEAD]).setFontWeight('bold');
          props.setProperty(okKey, okVal);
        } catch (e2) { /* keep logging even if the move is refused; checked again next time */ }
      }
      return sh0;
    } catch (err) { /* deleted: make a new one */ }
  }
  const ss = SpreadsheetApp.create(nm);
  const sh = ss.getSheets()[0];
  sh.appendRow(DECL_HEAD);
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, DECL_HEAD.length).setFontWeight('bold');
  DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(root_()));
  props.setProperty(pk, ss.getId());
  props.setProperty(pk + '_OK', ss.getId() + ':' + DECL_HEAD.length);
  return sh;
}
function declLogRow_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = declLogSheet_();
    const r = d.row || {};
    sh.appendRow([nowVn_(), safeCell_(r.title), safeCell_(r.performer), safeCell_(r.composer), safeCell_(r.type), safeCell_(r.releaseDate), safeCell_(r.label), safeCell_(r.sender), safeCell_(r.role), safeCell_(r.email), safeCell_(r.owned), safeCell_(r.licensed), safeCell_(r.replaced), String(r.pdfUrl || ''), String(r.infoPdfUrl || ''), String(r.folderUrl || ''), safeCell_(r.id), safeCell_(r.did), String(r.proof || '').slice(0, 1500), safeCell_(r.agreed)]);
    return { ok: true, sheetUrl: sh.getParent().getUrl() };
  } finally { lock.releaseLock(); }
}

// Run once by hand (function dropdown > moveDeclLog > Run) to move the log sheet into NEW RELEASE right away and print its link.
function moveDeclLog() { Logger.log(declLogSheet_().getParent().getUrl()); }

// v15: rewrite So huu / Cap phep / Minh chung of the row whose 'Ma khai bao' (col Q) equals d.id (used to repair old "[object Object]" rows).
function declLogFix_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = declLogSheet_(), n = sh.getLastRow();
    if (n < 2) return { ok: true, fixed: 0 };
    const list = d.rows || [d];
    const byId = {}; list.forEach(function (r) { byId[String(r.id)] = r; });
    const ids = sh.getRange(2, 17, n - 1, 1).getValues();
    const kl = sh.getRange(2, 11, n - 1, 2).getValues(), pf = sh.getRange(2, 19, n - 1, 1).getValues();
    let fixed = 0;
    for (let i = 0; i < ids.length; i++) {
      const r = byId[String(ids[i][0])];
      if (r) { kl[i] = [safeCell_(r.owned), safeCell_(r.licensed)]; pf[i] = [String(r.proof || '').slice(0, 1500)]; fixed++; }
    }
    sh.getRange(2, 11, n - 1, 2).setValues(kl);
    sh.getRange(2, 19, n - 1, 1).setValues(pf);
    return { ok: true, fixed: fixed };
  } finally { lock.releaseLock(); }
}


// ============================ Round 764 — Phái sinh: pull linked Drive files into the form's folder ============================
function driveIdOf_(url) {
  const u = String(url || '');
  const m = u.match(/\/folders\/([A-Za-z0-9_-]{10,})/) || u.match(/\/d\/([A-Za-z0-9_-]{10,})/) || u.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
  return m ? m[1] : '';
}
function psFolderFor_(d) {   // the folder phaiSinhKeep made ("<code> - <title>"), else a new one this month
  const code = String(d.code || 'PS').replace(/[^A-Za-z0-9-]/g, '');
  const top = anyChild_(DriveApp.getFolderById(root_()), [PHAISINH_TOP]);
  const now = new Date();
  const names = [Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', 'yyyy-MM'), Utilities.formatDate(new Date(now.getTime() - 31 * 86400000), 'Asia/Ho_Chi_Minh', 'yyyy-MM')];
  for (let i = 0; i < names.length; i++) {
    const mi = top.getFoldersByName(names[i]);
    if (!mi.hasNext()) continue;
    const it = mi.next().searchFolders("title contains '" + code + "'");
    if (it.hasNext()) return it.next();
  }
  const ym = anyChild_(top, [names[0]]);
  return ym.createFolder(cleanName_(code + ' - ' + String(d.title || '')) || code);
}
function insideFolder_(file, rootId, depth) {   // true when the file already lives under rootId (an upload made on the form itself)
  if (depth < 0) return false;
  const it = file.getParents();
  while (it.hasNext()) { const p = it.next(); if (p.getId() === rootId || insideUp_(p, rootId, depth - 1)) return true; }
  return false;
}
function insideUp_(folder, rootId, depth) {
  if (depth < 0) return false;
  const it = folder.getParents();
  while (it.hasNext()) { const p = it.next(); if (p.getId() === rootId || insideUp_(p, rootId, depth - 1)) return true; }
  return false;
}
function phaiSinhPull_(d) {
  const t0 = Date.now(), budget = Number(d.budgetMs) || 40000;
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const root = psFolderFor_(d);
    const target = child_(root, 'Files from links');
    const res = [];
    const items = Array.isArray(d.items) ? d.items.slice(0, 60) : [];
    for (let k = 0; k < items.length; k++) {
      const it = items[k];
      if (Date.now() - t0 > budget) { res.push({ i: it.i, status: 'pending' }); continue; }
      const id = driveIdOf_(it.url);
      if (!id) { res.push({ i: it.i, status: 'manual', error: 'not a Drive link' }); continue; }
      try {
        if (/\/folders\//.test(String(it.url))) {
          const src = DriveApp.getFolderById(id);
          const sub = child_(target, cleanName_(src.getName()) || 'folder');
          const files = src.getFiles();
          let n = 0, more = false;
          while (files.hasNext()) {
            if (Date.now() - t0 > budget) { more = true; break; }
            const f = files.next();
            if (!sub.getFilesByName(f.getName()).hasNext()) f.makeCopy(f.getName(), sub);
            n++;
          }
          res.push({ i: it.i, status: more ? 'pending' : 'done', n: n });
        } else {
          const f = DriveApp.getFileById(id);
          if (insideFolder_(f, root.getId(), 3)) { res.push({ i: it.i, status: 'done', n: 0, skipped: true }); continue; }
          const nm = cleanName_(f.getName()) || id;
          if (!target.getFilesByName(nm).hasNext()) f.makeCopy(nm, target);
          res.push({ i: it.i, status: 'done', n: 1 });
        }
      } catch (err) { res.push({ i: it.i, status: 'failed', error: String(err).slice(0, 160) }); }
    }
    return { ok: true, results: res, folderUrl: root.getUrl() };
  } catch (err) { return { ok: false, error: 'pull failed: ' + err }; }
  finally { lock.releaseLock(); }
}


// ============================ LINK COPY FOR /newproject (Round 781) ============================
// d = { inboxKey } OR the product fields of releaseFolder (kind, year, month, name); items = [{ i, sub, url }] (max 12).
// Each result: { i, status: 'done'|'noaccess'|'manual'|'empty'|'failed', n }.  'done' + skipped = the file already lives in our NEW RELEASE folder (our own upload).
function linkCopy_(d) {
  const t0 = Date.now(), budget = Number(d.budgetMs) || 35000;
  const items = Array.isArray(d.items) ? d.items.slice(0, 12) : [];
  const targets = {};
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  let base;
  try {
    base = d.inboxKey ? inboxKeyFolder_(inboxKey_(d.inboxKey), true) : relTarget_(d).data;
    items.forEach(function (it) { const k = subName_(it.sub); if (!targets[k]) targets[k] = anyChild_(base, [k]); });
  } catch (err) { return { ok: false, error: 'link copy folder failed: ' + err }; }
  finally { lock.releaseLock(); }
  const res = [];
  items.forEach(function (it) {
    if (Date.now() - t0 > budget) { res.push({ i: it.i, status: 'failed', error: 'time budget' }); return; }
    const id = driveIdOf_(it.url);
    if (!id) { res.push({ i: it.i, status: 'manual', error: 'not a Drive link' }); return; }
    const target = targets[subName_(it.sub)];
    try {
      if (/\/folders\//.test(String(it.url))) {
        const src = DriveApp.getFolderById(id);
        const files = src.getFiles();
        let n = 0;
        while (files.hasNext() && n < 12) {
          if (Date.now() - t0 > budget) break;
          const f = files.next();
          f.makeCopy(uniqueName_(target, cleanName_(f.getName()) || f.getId()), target);
          n++;
        }
        res.push({ i: it.i, status: n ? 'done' : 'empty', n: n });
      } else {
        const f = DriveApp.getFileById(id);
        if (isUnder_(f, root_(), 6)) { res.push({ i: it.i, status: 'done', n: 0, skipped: true }); return; }
        f.makeCopy(uniqueName_(target, cleanName_(f.getName()) || id), target);
        res.push({ i: it.i, status: 'done', n: 1 });
      }
    } catch (err) { res.push({ i: it.i, status: /access|permission|not found|No item/i.test(String(err)) ? 'noaccess' : 'failed', error: String(err).slice(0, 160) }); }
  });
  return { ok: true, results: res };
}


// ---- Round 879: QR codes (public /picture page, QR access code) ----
const QR_README = 'README - QR code.txt';
const QR_LOG_NAME = 'QR code log';
const QR_README_TEXT = [
  'QR CODE FOLDER (picture-render/qr-code)',
  '',
  'What is here: one PNG per QR code made on the public page  <site>/picture  with a QR access code (Tools > Picture render > access codes, template "QR code").',
  'File name: "<the link, shortened> - QR code.png". If the same name already exists a number is added: "... - QR code (2).png".',
  'The QR code points to the EXACT link the person pasted (nothing is shortened or tracked).',
  '',
  'LOG: the Google Sheet "QR code log" in this folder has one row per QR code: Time (Vietnam) | Link | File | Size (px) | Who (the label of the access code) | Drive link.',
  'To find which QR belongs to which link: search the Link column, or open the file name (the link is in it).',
  'Do not rename the sheet or move it out of this folder (the script finds it by its saved id, so it also survives a rename, but a deleted sheet is made again empty).',
  '',
  'Rules: PNG only, black on white, 4-module quiet zone. Sizes asked on the page: about 500 / 1000 / 2000 / 3000 px.',
  'Safe to delete old PNGs; the log rows stay.',
  'DEMO copy of this folder lives under _DEMO TEST.',
].join('\n');

function qrFolder_() {
  let t = DriveApp.getFolderById(DEMO_ ? DEMO_ROOT_ID : FOLDER_ID);
  t = child_(t, 'picture-render');
  t = child_(t, 'qr-code');
  return t;
}
function qrLogSheet_(folder) {
  const props = PropertiesService.getScriptProperties();
  const key = DEMO_ ? 'QR_LOG_ID_DEMO' : 'QR_LOG_ID';
  const id = props.getProperty(key);
  if (id) { try { return SpreadsheetApp.openById(id).getSheets()[0]; } catch (err) { /* deleted: make a new one */ } }
  const ss = SpreadsheetApp.create(QR_LOG_NAME + (DEMO_ ? ' (DEMO)' : ''));
  const sh = ss.getSheets()[0];
  sh.appendRow(['Time (Vietnam)', 'Link', 'File', 'Size (px)', 'Who', 'Drive link']);
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, 6).setFontWeight('bold');
  sh.setColumnWidth(2, 360);
  DriveApp.getFileById(ss.getId()).moveTo(folder);
  props.setProperty(key, ss.getId());
  return sh;
}
function qrCell_(v, n) { v = String(v == null ? '' : v).slice(0, n || 200); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function qrSave_(d) {
  const folder = qrFolder_();
  if (!folder.getFilesByName(QR_README).hasNext()) folder.createFile(QR_README, QR_README_TEXT, MimeType.PLAIN_TEXT);
  const name = uniqueName_(folder, String(d.filename || 'QR code.png').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 120));
  const f = folder.createFile(Utilities.newBlob(Utilities.base64Decode(d.dataBase64), 'image/png', name));
  let logged = true;
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    qrLogSheet_(folder).appendRow([Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss'), qrCell_(d.link, 2000), f.getName(), Number(d.px) || '', qrCell_(d.who, 120), f.getUrl()]);
  } catch (err) { logged = false; } finally { try { lock.releaseLock(); } catch (e2) { /* not held */ } }
  return { ok: true, url: f.getUrl(), id: f.getId(), name: f.getName(), logged: logged };
}
function showQrLogUrl() { Logger.log(qrLogSheet_(qrFolder_()).getParent().getUrl()); }


// ---- Round 898: Design / Video request sheet ----
const DESIGN_SHEET_ID_DEFAULT = '1xfSGY9OG7ctMfuN6wk_k7uYTWUO522DVPyPWUI0nRyc';
// BACKLOG columns of the per-team dropdown lists (rows 4..40): user | platform | design type | ratio
const DESIGN_TEAMS = {
  Artist: { tab: 'ARTIST', cols: ['L', 'M', 'N', 'O'] },
  Social: { tab: 'SOCIAL', cols: ['P', 'Q', 'R', 'S'] },
  Other:  { tab: 'OTHER',  cols: ['T', 'U', 'V', 'W'] }
};
function designSs_() {
  const p = PropertiesService.getScriptProperties();
  const id = DEMO_ ? p.getProperty('DESIGN_SHEET_ID_DEMO') : (p.getProperty('DESIGN_SHEET_ID') || DESIGN_SHEET_ID_DEFAULT);
  if (!id) throw new Error('Demo calls need the script property DESIGN_SHEET_ID_DEMO (a COPY of the design sheet).');
  return SpreadsheetApp.openById(id);
}
function designList_(bk, col) {
  return bk.getRange(col + '4:' + col + '40').getValues().map(function (r) { return String(r[0] || '').trim(); }).filter(function (v) { return v; });
}
// Round 902 — the TRUE list of what can be ordered: BACKLOG!A4:F100. Group = team tab, Platform, Loại Artwork (design type), Ratio, Size.
function designCatalog_(bk) {
  const clean = function (v) { return String(v == null ? '' : v).replace(/[\u200a\u00a0\u2009]/g, ' ').replace(/\s+/g, ' ').trim(); };
  return bk.getRange('A4:F100').getValues().map(function (r, i) { return { row: i + 4, group: clean(r[1]), platform: clean(r[2]), type: clean(r[3]), ratio: clean(r[4]), size: clean(r[5]) }; })
    .filter(function (r) { return r.group && r.platform; });   // a row with a platform but NO Loại Artwork yet still counts as the platform (it just has no type)
}
function designUniq_(arr) {   // distinct, case-insensitive, first spelling wins, order kept
  const seen = {}, out = [];
  arr.forEach(function (v) { const k = String(v).toLowerCase(); if (v && !seen[k]) { seen[k] = 1; out.push(v); } });
  return out;
}
function designTeamCombos_(cat, team) {   // rows of this team (Group), spelling of platform / type made one per case-insensitive name
  const rows = cat.filter(function (r) { return r.group.toLowerCase() === String(team).toLowerCase(); });
  const plat = {}, typ = {};
  rows.forEach(function (r) { if (!plat[r.platform.toLowerCase()]) plat[r.platform.toLowerCase()] = r.platform; if (r.type && !typ[r.platform.toLowerCase() + '|' + r.type.toLowerCase()]) typ[r.platform.toLowerCase() + '|' + r.type.toLowerCase()] = r.type; });
  return rows.map(function (r) { return { row: r.row, platform: plat[r.platform.toLowerCase()], type: r.type ? typ[r.platform.toLowerCase() + '|' + r.type.toLowerCase()] : '', ratio: r.ratio, size: r.size }; });
}
function designMeta_(d) {
  const ss = designSs_(), bk = ss.getSheetByName('BACKLOG');
  const teams = {}, cat = designCatalog_(bk);
  Object.keys(DESIGN_TEAMS).forEach(function (t) {
    const c = DESIGN_TEAMS[t].cols;
    const combos = designTeamCombos_(cat, t);
    teams[t] = { users: designList_(bk, c[0]), platforms: designUniq_(combos.map(function (x) { return x.platform; })), types: designUniq_(combos.map(function (x) { return x.type; })), ratios: designUniq_(combos.map(function (x) { return x.ratio; })), combos: combos };
  });
  const people = bk.getRange('H4:J60').getValues().filter(function (r) { return String(r[0]).trim(); }).map(function (r) { return { name: String(r[0]).trim(), team: String(r[1] || '').trim(), email: String(r[2] || '').trim().toLowerCase() }; });
  const catalog = cat;   // Round 902 — the same BACKLOG!A4:F100 table (was 'Trang tính13')
  return { ok: true, teams: teams, people: people, catalog: catalog, typeRequests: ['Create new', 'Resize'], priorities: ['Normal', 'Urgent'] };
}
function designDate_(v, tz) {   // 'YYYY-MM-DD' -> a Date at that day in the sheet's time zone
  const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return Utilities.parseDate(m[1] + '-' + m[2] + '-' + m[3], tz, 'yyyy-MM-dd');
}
function designAdd_(d) {
  const ss = designSs_(), bk = ss.getSheetByName('BACKLOG'), tz = ss.getSpreadsheetTimeZone();
  const T = DESIGN_TEAMS[d.team];
  if (!T) return { ok: false, error: 'Team must be Artist, Social or Other.' };
  const L = { users: designList_(bk, T.cols[0]) };
  const combos = designTeamCombos_(designCatalog_(bk), d.team);
  const s = function (v, n) { return String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, n || 500); };
  let platform = s(d.platform, 80), designType = s(d.designType, 120), ratio = s(d.ratio, 40);
  const typeRequest = s(d.typeRequest, 20),
        project = s(d.project, 300), artist = s(d.artist, 300), description = s(d.description, 6000), priority = s(d.priority, 10), user = s(d.user, 80);
  if (['Create new', 'Resize'].indexOf(typeRequest) < 0) return { ok: false, error: 'Type request must be Create new or Resize.' };
  if (['Normal', 'Urgent'].indexOf(priority) < 0) return { ok: false, error: 'Priority must be Normal or Urgent.' };
  // Round 902 — checked against BACKLOG!A4:F100 (Group = team): the platform, then the design type OF that platform, then the ratio OF that type
  const lc = function (v) { return String(v).toLowerCase(); };
  const onPlat = combos.filter(function (x) { return lc(x.platform) === lc(platform); });
  if (!onPlat.length) return { ok: false, error: 'Platform "' + platform + '" is not in BACKLOG!A4:F100 for group ' + d.team + '.' };
  const onType = onPlat.filter(function (x) { return lc(x.type) === lc(designType); });
  if (!onType.length) {
    const have = designUniq_(onPlat.map(function (x) { return x.type; }));
    return { ok: false, error: have.length ? 'Design type "' + designType + '" is not listed for ' + platform + ' in BACKLOG!A4:F100 (group ' + d.team + '). Listed: ' + have.join(', ') + '.' : 'Platform "' + platform + '" is in BACKLOG!A4:F100 (row ' + onPlat[0].row + ') but its "Loại Artwork" cell is empty: fill it in (e.g. Other).' };
  }
  platform = onType[0].platform; designType = onType[0].type;
  if (ratio) {
    const onRatio = onType.filter(function (x) { return x.ratio && lc(x.ratio) === lc(ratio); });
    if (!onRatio.length) return { ok: false, error: 'Ratio "' + ratio + '" is not listed for ' + platform + ' / ' + designType + ' in BACKLOG!A4:F100.' };
    ratio = onRatio[0].ratio;
  }
  if (L.users.indexOf(user) < 0) return { ok: false, error: 'User "' + user + '" is not in the ' + d.team + ' list.' };
  if (!project) return { ok: false, error: 'Project is required.' };
  const deadline = designDate_(d.deadline, tz);
  if (!deadline) return { ok: false, error: 'Deadline must be a date (YYYY-MM-DD).' };
  const now = new Date();
  const today = designDate_(Utilities.formatDate(now, tz, 'yyyy-MM-dd'), tz);
  // same two gates as the sheet's own "Add new request" button (Q3 = counta(A4:K4) must reach 8; BACKLOG!I1 = "yes" blocks a deadline of today)
  const filled = [typeRequest, platform, designType, ratio, project, artist, description, priority, user].filter(function (v) { return v !== ''; }).length + 1;   // +1 = deadline (checked above)
  if (filled < 8) return { ok: false, error: 'Vui lòng điền đầy đủ thông tin request! (cần ít nhất 8 trong 10 ô; đang có ' + filled + ')' };
  if (String(bk.getRange('I1').getValue()).trim() === 'yes' && Utilities.formatDate(deadline, tz, 'yyyy-MM-dd') === Utilities.formatDate(now, tz, 'yyyy-MM-dd')) {
    return { ok: false, error: 'Design Overload: hôm nay đã kín slot, hãy chọn deadline khác hoặc xin vé pass.' };
  }
  // e-mail of the user (same lookup the sheet does): BACKLOG H (name) -> J (e-mail), 'Anonymous' when missing
  let email = 'Anonymous';
  bk.getRange('H4:J60').getValues().some(function (r) { if (String(r[0]).trim() === user && String(r[2]).trim()) { email = String(r[2]).trim(); return true; } return false; });
  const code = Utilities.formatDate(now, tz, 'ddMMyyyyHHmmss') + email + typeRequest + designType;   // = the sheet's own "code" formula
  const task = typeRequest + ' - ' + designType + '\n' + project + (artist ? ' - ' + artist : '');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = ss.getSheetByName(T.tab);
    const last = Math.max(sh.getLastRow(), 7);
    const colA = last >= 8 ? sh.getRange(8, 1, last - 7, 12).getValues() : [];
    let row = 8;
    for (let i = 0; i < colA.length; i++) { if (String(colA[i][11]) === code) return { ok: false, error: 'duplicate', code: code }; }
    while (row <= last && String(sh.getRange(row, 1).getValue()).trim() !== '') row++;   // first empty Request Date cell below the header
    if (row > 2999) return { ok: false, error: 'Tab ' + T.tab + ' đã gần hết hàng (BACKLOG chỉ gom tới hàng 3000).' };
    sh.getRange(row, 1, 1, 5).setValues([[now, priority, safeCell_(task), safeCell_(platform), safeCell_(ratio)]]);   // A..E (F = formula, left alone)
    sh.getRange(row, 7, 1, 4).setValues([[safeCell_(description), today, deadline, safeCell_(user)]]);               // G..J (K = formula, left alone)
    sh.getRange(row, 12).setValue(safeCell_(code));                                                                   // L = code
    if (row > 8) sh.getRange(row - 1, 1, 1, 12).copyTo(sh.getRange(row, 1, 1, 12), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    SpreadsheetApp.flush();
    return { ok: true, tab: T.tab, row: row, code: code, task: task, email: email, requestedAt: Utilities.formatDate(now, tz, 'yyyy-MM-dd HH:mm:ss'), sheetUrl: ss.getUrl() };
  } finally { lock.releaseLock(); }
}
function designStatus_(d) {
  const ss = designSs_(), bk = ss.getSheetByName('BACKLOG'), tz = ss.getSpreadsheetTimeZone();
  const want = {}; (d.codes || []).slice(0, 300).forEach(function (c) { want[String(c)] = true; });
  const n = Math.max(bk.getLastRow() - 3, 1);
  const rows = bk.getRange(4, 61, n, 12).getValues();   // BI..BT: executor, description, start, deadline, status, code, request, receive, process, complete, refunded, archived
  const fmt = function (v) { return v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd HH:mm:ss') : String(v || ''); };
  const out = {};
  rows.forEach(function (r) {
    const code = String(r[5] || '');
    if (!code || !want[code]) return;
    out[code] = { executor: String(r[0] || ''), status: String(r[4] || 'REQUEST') || 'REQUEST', received: fmt(r[7]), processing: fmt(r[8]), completed: fmt(r[9]), refunded: fmt(r[10]), archived: fmt(r[11]) };
  });
  return { ok: true, found: out };
}

// ---- v21: year-end report as a Google Sheet ----
// The app builds VIEENT_ON_RECORD_<year>.xlsx in the browser and sends it here (base64); Drive converts it to a Google Sheet inside <FOLDER_ID>/Year-end reports.
function yearEndSheet_(d) {
  const name = String(d.name || 'VIEENT_ON_RECORD').replace(/[\\/:*?"<>|]/g, '-').slice(0, 120);
  if (!d.xlsx) return { ok: false, error: 'No file received.' };
  const bytes = Utilities.base64Decode(String(d.xlsx));
  if (bytes.length < 200) return { ok: false, error: 'The file is empty.' };
  const root = DriveApp.getFolderById(FOLDER_ID);
  const it = root.getFoldersByName('Year-end reports');
  const folder = it.hasNext() ? it.next() : root.createFolder('Year-end reports');
  const b = '-------yearend' + Date.now();
  const meta = { name: name, mimeType: 'application/vnd.google-apps.spreadsheet', parents: [folder.getId()] };
  const head = '--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--' + b + '\r\nContent-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet\r\n\r\n';
  const tail = '\r\n--' + b + '--';
  const payload = Utilities.newBlob(head).getBytes().concat(bytes).concat(Utilities.newBlob(tail).getBytes());
  const res = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,name,webViewLink', {
    method: 'post', contentType: 'multipart/related; boundary=' + b, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, payload: payload, muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  let j = {}; try { j = JSON.parse(res.getContentText()); } catch (e) {}
  if (code < 200 || code >= 300 || !j.id) return { ok: false, error: 'Drive refused the conversion (HTTP ' + code + ')' + (j.error && j.error.message ? ': ' + j.error.message : '') };
  return { ok: true, id: j.id, name: j.name, url: j.webViewLink || ('https://docs.google.com/spreadsheets/d/' + j.id + '/edit') };
}

def patch(p, pairs):
    s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a[:80],s.count(a))
        s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
for p in ['app/newrequest/page.js','app/newrequestdemo/page.js']:
    patch(p,[('{K.fields.map((fl) => <Field key={fl.key}','{K.fields.filter((fl) => !fl.showIf || f[fl.showIf.key] === fl.showIf.equals).map((fl) => <Field key={fl.key}')])

patch('lib/demoMode.js',[('// Drive call: normal in real mode.','''// Round 867 — the demo may save a PDF through the plain "file into a subfolder" upload only when Apps Script says (ping) that it puts demo files under the
// "_DEMO TEST" folder (v19c: demoUpload:true). An older script would ignore demo:true and write into the REAL folder, so then nothing is uploaded.
export async function demoUploadOk() {
  if (globalThis.__demoUploadOk > Date.now()) return true;
  const { callDrive } = await import("./releaseDriveFolder");
  const ping = await callDrive({ action: "ping" }, 15000);
  if (ping?.ok && ping.demoUpload) { globalThis.__demoUploadOk = Date.now() + 600000; return true; }
  return false;
}

// Drive call: normal in real mode.''')])

patch('app/api/rights-declaration/route.js',[
('    if (isPdf && url && secret && !demo) {   // Round 858 — demo: the PDFs are only e-mailed, nothing goes to the real "rights-declarations" folder',
 '    // Round 867 — demo: the PDFs go to a small "rights-declarations" folder INSIDE the demo Drive folder (when Apps Script v19c answers the ping); otherwise they are only e-mailed. Nothing ever goes to the real folder in demo.\n    if (isPdf && url && secret && (!demo || await demoUploadOk())) {'),
('const filename = `KhaiBao_${ascii(rel?.did) || "public"}','const filename = `${demo ? "DEMO_" : ""}KhaiBao_${ascii(rel?.did) || "public"}'),
('dataBase64: data, subfolder: "rights-declarations" }) });','dataBase64: data, subfolder: "rights-declarations", ...(demo ? { demo: true } : {}) }) });'),
('      if (pdfUrl && rel?.id) {','      if (pdfUrl && rel?.id && !demo) {'),
])

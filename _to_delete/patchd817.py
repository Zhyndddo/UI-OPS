import sys
p=sys.argv[1]
s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:60]
    s=s.replace(a,b)
if "composing = useRef" not in s:
    rep('''  const inner = useRef(null);
''','''  const inner = useRef(null);
  const lateEnd = useRef(false);     // the browser still fires compositionend (empty) right after a mid-word blur: ignore that one
  const composing = useRef(false);   // Round 817 — an input method (Vietnamese Telex/VNI…) is mid-word: don't rewrite the box until it commits
''')
    rep('''  function change(e) {
    const t = mask(e.target.value, withTime);
''','''  function change(e) {
    if (composing.current || e.nativeEvent?.isComposing) { setText(e.target.value); return; }
    apply(e.target.value);
  }
  function apply(rawText) {
    const t = mask(rawText, withTime);
''')
    rep('''  function blur() {
''','''  function blur() {
    if (composing.current) {   // left the box mid-word: take what is there, then report it
      composing.current = false; lateEnd.current = true;
      const iso = parse(mask(inner.current ? inner.current.value : text, withTime), withTime);
      const good = iso && inRange(iso) ? iso : committed;
      if (good !== committed) { apply(inner.current.value); } else { setText(show(committed)); setBad(false); }
      if (onBlur) onBlur(ev("blur", good));
      return;
    }
''')
    rep('''value={text} onChange={change} onBlur={blur} onClick={click}''','''value={text} onChange={change} onBlur={blur} onClick={click}
      onCompositionStart={() => { composing.current = true; }}
      onCompositionEnd={(e) => { composing.current = false; if (lateEnd.current) { lateEnd.current = false; return; } apply(e.target.value); }}''')
    open(p,'w',encoding='utf-8').write(s)
    s=open(p,encoding='utf-8').read()
    s=s.replace("  const [bad, setBad] = useState(false);\n","  const [bad, setBad] = useState(false);\n  const committedRef = useRef(committed);   // always the latest committed ISO (state can lag inside one browser event)\n",1)
    s=s.replace("  function commit(iso) { setCommitted(iso);","  function commit(iso) { committedRef.current = iso; setCommitted(iso);",1)
    s=s.replace("if (committed !== \"\") { setCommitted(\"\");","if (committedRef.current !== \"\") { committedRef.current = \"\"; setCommitted(\"\");",1)
    s=s.replace("{ setBad(false); setCommitted(iso); if (onChange)","{ setBad(false); committedRef.current = iso; setCommitted(iso); if (onChange)",1)
    s=s.replace("    setCommitted((c) => { if (c !== n)","    committedRef.current = n;\n    setCommitted((c) => { if (c !== n)",1)
    s=s.replace("      const good = iso && inRange(iso) ? iso : committed;\n      if (good !== committed) { apply(inner.current.value); } else { setText(show(committed)); setBad(false); }","      const good = iso && inRange(iso) ? iso : committedRef.current;\n      if (good !== committedRef.current) { apply(inner.current.value); } else { setText(show(committedRef.current)); setBad(false); }",1)
    s=s.replace("    if (bad || text !== show(committed)) { setText(show(committed)); setBad(false); }","    const cur = committedRef.current;\n    if (bad || (inner.current ? inner.current.value : text) !== show(cur)) { setText(show(cur)); setBad(false); }",1)
    s=s.replace("    if (onBlur) onBlur(ev(\"blur\", committed));\n  }","    if (onBlur) onBlur(ev(\"blur\", cur));\n  }",1)
    open(p,'w',encoding='utf-8').write(s)
    print("patched",p)

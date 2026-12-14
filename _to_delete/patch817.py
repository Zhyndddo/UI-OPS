import sys
p=sys.argv[1]
s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:60]
    s=s.replace(a,b)
if "composing = useRef" not in s:
    rep('''  const el = useRef(null);
  const setRef''','''  const el = useRef(null);
  const composing = useRef(false);      // Round 817 — an input method (Vietnamese Telex/VNI, etc.) is mid-word: the box must NOT be rewritten until it commits
  const setRef''')
    rep('''  function change(e) {
    const n = e.target;
    const before = n.value.slice(0, n.selectionStart ?? n.value.length);
    const c = clean(n.value, decimal, negative);
    dirty.current = true;
    caret.current = clean(before, decimal, negative).replace("-", "").length;
    raw.current = c;
    setText(groupNumber(c));
    if (onChange) onChange({ type: "change", target: { value: c, name: rest.name }, currentTarget: { value: c, name: rest.name } });
  }
''','''  function commit(n) {
    const before = n.value.slice(0, n.selectionStart ?? n.value.length);
    const c = clean(n.value, decimal, negative);
    dirty.current = true;
    caret.current = clean(before, decimal, negative).replace("-", "").length;
    raw.current = c;
    setText(groupNumber(c));
    if (onChange) onChange({ type: "change", target: { value: c, name: rest.name }, currentTarget: { value: c, name: rest.name } });
  }
  function change(e) {
    const n = e.target;
    if (composing.current || e.nativeEvent?.isComposing) { dirty.current = true; setText(n.value); return; }   // let the input method finish its word first (rewriting now doubles the digits)
    commit(n);
  }
''')
    rep('''  function blur(e) {
    const n = e.target;
''','''  function blur(e) {
    const n = e.target;
    if (composing.current) { composing.current = false; dirty.current = true; raw.current = clean(n.value, decimal, negative); }   // left the box mid-word: take what is there
''')
    rep('''onChange={change} onBlur={blur} />''','''onChange={change} onBlur={blur}
    onCompositionStart={() => { composing.current = true; }}
    onCompositionEnd={(e) => { composing.current = false; commit(e.target); }} />''')
open(p,'w',encoding='utf-8').write(s)
print("patched",p)

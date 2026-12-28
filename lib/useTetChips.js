"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ME, countsOf, makeEntry, pickChip, replay, tokenId, verifyLedger } from "./tetChips";

// Round 897 — chip game state (PREVIEW: kept in this browser; the real version would write the same ledger entries to the database).
const KEY = "tetChips";
const EMPTY = { ledger: [], dry: 0, found: 0, unlocked: false };
export default function useTetChips() {
  const [st, setSt] = useState(EMPTY);
  const ref = useRef(EMPTY);
  useEffect(() => { try { const j = JSON.parse(localStorage.getItem(KEY) || "null"); if (j && Array.isArray(j.ledger)) { ref.current = { ...EMPTY, ...j }; setSt(ref.current); } } catch (e) { /* ignore */ } }, []);
  const commit = useCallback((n) => { ref.current = n; setSt(n); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch (e) { /* ignore */ } }, []);
  const tokens = useMemo(() => replay(st.ledger), [st.ledger]);
  const have = useMemo(() => countsOf(tokens), [tokens]);
  const mintCount = (led) => led.filter((e) => e.kind === "mint").length;

  // open one red package: pick the chip (pity rule), mint a token to me
  const claim = useCallback(async () => {
    const cur = ref.current;
    const pick = pickChip(countsOf(replay(cur.ledger)), cur.dry);
    const token = tokenId(pick.id, mintCount(cur.ledger) + 1);
    const e = await makeEntry(cur.ledger, { kind: "mint", token, chip: pick.id, from: "VIEENT", to: ME });
    commit({ ...cur, ledger: [...cur.ledger, e], dry: pick.isNew ? 0 : cur.dry + 1, found: cur.found + 1, unlocked: true });
    return { ...pick, token, dryBefore: cur.dry };
  }, [commit]);

  // swap: I give `myToken`, the (simulated) colleague gives a fresh token of chip `give`
  const trade = useCallback(async ({ npc, give, want, myToken }) => {
    const cur = ref.current;
    const gotNew = !countsOf(replay(cur.ledger))[give];
    let led = cur.ledger;
    const newTok = tokenId(give, mintCount(led) + 1);
    for (const x of [
      { kind: "mint", token: newTok, chip: give, from: "VIEENT", to: npc },
      { kind: "trade", token: newTok, chip: give, from: npc, to: ME },
      { kind: "trade", token: myToken, chip: want, from: ME, to: npc },
    ]) led = [...led, await makeEntry(led, x)];
    commit({ ...cur, ledger: led, dry: gotNew ? 0 : cur.dry });
  }, [commit]);

  const verify = useCallback(() => verifyLedger(ref.current.ledger), []);
  const reset = useCallback(() => commit(EMPTY), [commit]);
  return { st, tokens, have, claim, trade, verify, reset };
}

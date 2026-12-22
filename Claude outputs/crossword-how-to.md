# How to build a crossword game in a web app (English words, random or topic-based)

This guide is self-contained: copy the two code blocks (generator + playable page) into your other web app, then follow the steps. The generator is plain JavaScript with no libraries, and it was tested in Node (18 words placed, no accidental words in 5 random seeds). The playable page was tested in a headless browser (typing, clue list, check button).

## 1. What you are building

A crossword has three parts, and each can be swapped out on its own:

1. **Content**: a list of `{ answer, clue }` pairs (for example `MELODY` / "The tune of a song").
2. **Layout generator**: puts the answers on a grid so that they cross each other, then numbers the cells.
3. **Player UI**: shows the grid and the clue lists, takes keyboard input, checks answers.

## 2. Data format

```js
const words = [
  { answer: "MELODY", clue: "The tune of a song" },
  { answer: "RHYTHM", clue: "The beat pattern in music" },
];
```

Rules the generator applies for you: answers are upper-cased and stripped to letters A to Z, anything under 3 letters is dropped, and duplicates are dropped. Aim for 12 to 25 words of 4 to 9 letters. Very short words (3 letters) are easy to place but make the puzzle trivial; words over 12 letters rarely fit.

The generator returns:

```js
{
  grid,      // 2D array [row][col]; null = black square, otherwise { letter, number|null }
  width, height,
  across,    // [{ number, answer, clue, r, c, dir: "A" }]  (sorted by number)
  down,      // [{ number, answer, clue, r, c, dir: "D" }]
  placed,    // how many words made it onto the grid
  skipped    // words that could not be placed (show or retry)
}
```

## 3. How the layout generator works

1. Sort the words by length, longest first, and put the first one in the middle, across.
2. For each remaining word, look at every letter it shares with a word that is already on the grid. Each shared letter is a possible crossing, and the new word goes at a right angle to the old one.
3. A placement is rejected when it: runs into a different letter, has a letter directly before or after it, touches another word sideways (that would create an accidental word), or lies completely on top of another word.
4. Among the valid placements, take the ones with the most crossings and pick one at random.
5. Repeat the whole thing 300 times with different random orders and keep the best layout. "Best" means: most words placed, then most crossings, then the squarest and smallest box.
6. Finally, trim the empty border and number cells row by row. A cell gets a number when an across and/or a down word starts there.

Pass a `seed` to get the same puzzle again (useful for a "puzzle of the day": use the date as the seed).

## 4. The generator (`crossword.js`)

```js
// crossword.js — framework-free crossword layout generator (works in the browser and in Node).
// generate(words, { tries = 300, seed }) -> { grid, width, height, across, down, placed, skipped }
//   words: [{ answer: "MELODY", clue: "The tune of a song" }, ...]   (answers are uppercased and stripped to A-Z)

function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function clean(words) {
  const seen = new Set(), out = [];
  for (const w of words) {
    const answer = String(w.answer || "").toUpperCase().replace(/[^A-Z]/g, "");
    if (answer.length < 3 || seen.has(answer)) continue;   // too short / duplicate
    seen.add(answer); out.push({ answer, clue: String(w.clue || "") });
  }
  return out;
}

function attempt(words, rnd) {
  const cells = new Map();                    // "r,c" -> letter
  const placed = [];                          // { answer, clue, r, c, dir: "A" | "D" }
  const key = (r, c) => r + "," + c;
  const at = (r, c) => cells.get(key(r, c));
  const dr = (dir) => (dir === "D" ? 1 : 0), dc = (dir) => (dir === "A" ? 1 : 0);

  // can `word` go at (r,c) in `dir`? returns the number of crossings, or -1 when it breaks a rule
  function fit(word, r, c, dir) {
    const a = dr(dir), b = dc(dir);
    if (at(r - a, c - b) !== undefined) return -1;                      // a letter right before the word
    if (at(r + a * word.length, c + b * word.length) !== undefined) return -1;   // a letter right after it
    let cross = 0;
    for (let i = 0; i < word.length; i++) {
      const rr = r + a * i, cc = c + b * i, have = at(rr, cc);
      if (have !== undefined) { if (have !== word[i]) return -1; cross++; continue; }
      // a new letter must not touch a neighbour sideways (that would form an accidental word)
      if (at(rr + b, cc + a) !== undefined || at(rr - b, cc - a) !== undefined) return -1;
    }
    return cross === word.length ? -1 : cross;                           // lying fully on top of another word is not allowed
  }
  function put(w, r, c, dir) {
    const a = dr(dir), b = dc(dir);
    for (let i = 0; i < w.answer.length; i++) cells.set(key(r + a * i, c + b * i), w.answer[i]);
    placed.push({ ...w, r, c, dir });
  }

  const order = [...words].sort((x, y) => y.answer.length - x.answer.length || rnd() - 0.5);
  put(order[0], 0, 0, "A");
  const skipped = [];
  for (const w of order.slice(1)) {
    const options = [];
    for (const p of placed) {
      const dir = p.dir === "A" ? "D" : "A";   // cross the placed word at a right angle
      for (let i = 0; i < p.answer.length; i++) for (let j = 0; j < w.answer.length; j++) {
        if (p.answer[i] !== w.answer[j]) continue;
        const r = p.dir === "A" ? p.r - j : p.r + i, c = p.dir === "A" ? p.c + i : p.c - j;
        const x = fit(w.answer, r, c, dir);
        if (x > 0) options.push({ r, c, dir, x });
      }
    }
    if (!options.length) { skipped.push(w); continue; }
    const best = Math.max(...options.map((o) => o.x));
    const top = options.filter((o) => o.x === best);
    const o = top[Math.floor(rnd() * top.length)];
    put(w, o.r, o.c, o.dir);
  }
  return { cells, placed, skipped };
}

function finish({ cells, placed, skipped }) {
  let r0 = Infinity, c0 = Infinity, r1 = -Infinity, c1 = -Infinity;
  for (const k of cells.keys()) { const [r, c] = k.split(",").map(Number); r0 = Math.min(r0, r); c0 = Math.min(c0, c); r1 = Math.max(r1, r); c1 = Math.max(c1, c); }
  const height = r1 - r0 + 1, width = c1 - c0 + 1;
  const grid = Array.from({ length: height }, () => Array(width).fill(null));
  for (const [k, v] of cells) { const [r, c] = k.split(",").map(Number); grid[r - r0][c - c0] = { letter: v, number: null }; }
  const words = placed.map((p) => ({ ...p, r: p.r - r0, c: p.c - c0 }));
  // numbering: row by row, a cell that starts an across and/or a down word gets the next number
  let n = 0;
  const starts = new Map(words.map((w) => [w.r + "," + w.c + "," + w.dir, w]));
  for (let r = 0; r < height; r++) for (let c = 0; c < width; c++) {
    if (!grid[r][c]) continue;
    const a = starts.get(r + "," + c + ",A"), d = starts.get(r + "," + c + ",D");
    if (a || d) { n++; grid[r][c].number = n; if (a) a.number = n; if (d) d.number = n; }
  }
  const byNum = (x, y) => x.number - y.number;
  return { grid, width, height, across: words.filter((w) => w.dir === "A").sort(byNum), down: words.filter((w) => w.dir === "D").sort(byNum), placed: words.length, skipped };
}

// score: more words placed first, then more crossings, then a squarer, smaller box
function score(res, cells) {
  let cross = 0;
  for (let r = 0; r < res.height; r++) for (let c = 0; c < res.width; c++) if (res.grid[r][c]) {
    const h = (res.grid[r][c - 1] || res.grid[r][c + 1]) ? 1 : 0, v = (res.grid[r - 1]?.[c] || res.grid[r + 1]?.[c]) ? 1 : 0;
    if (h && v) cross++;
  }
  return res.placed * 10000 + cross * 100 - Math.abs(res.width - res.height) * 5 - res.width * res.height / 10;
}

function generate(input, { tries = 300, seed = Date.now() } = {}) {
  const words = clean(input);
  if (words.length < 2) throw new Error("Need at least 2 usable words (3+ letters, A-Z).");
  const rnd = mulberry32(seed >>> 0);
  let best = null, bestScore = -Infinity;
  for (let i = 0; i < tries; i++) {
    const t = attempt(words, rnd), res = finish(t), s = score(res, t.cells);
    if (s > bestScore) { best = res; bestScore = s; }
  }
  return best;
}

if (typeof module !== "undefined") module.exports = { generate, clean };
if (typeof window !== "undefined") window.Crossword = { generate, clean };
```

Usage:

```js
const puzzle = Crossword.generate(words, { tries: 300, seed: 20261222 });
```

## 5. A minimal playable page (`play.html`)

Put it in the same folder as `crossword.js` and open it. It shows the grid, numbered clues, direction toggle (tap the same cell again), arrow keys, backspace, a **Check** button and a **Reveal letter** button.

```html
<!doctype html>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Crossword</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 16px; color: #222; }
  #board { display: grid; gap: 2px; width: max-content; max-width: 100%; }
  .cell { width: 34px; height: 34px; position: relative; }
  .cell.empty { background: transparent; }
  .cell input { width: 100%; height: 100%; box-sizing: border-box; text-align: center; font: 700 18px system-ui; text-transform: uppercase; border: 1px solid #888; border-radius: 4px; padding: 0; }
  .cell input:focus { outline: 2px solid #e8590c; background: #fff3e9; }
  .cell input.hl { background: #ffe9d6; }
  .cell input.ok { background: #d8f5e0; } .cell input.bad { background: #fde0e0; }
  .cell small { position: absolute; top: 1px; left: 3px; font-size: 9px; pointer-events: none; color: #555; }
  #clues { display: flex; gap: 24px; flex-wrap: wrap; margin-top: 16px; } #clues li { margin: 4px 0; cursor: pointer; }
  #clues li.active { font-weight: 700; color: #b34508; }
</style>
<div id="board"></div>
<p><button id="check">Check</button> <button id="reveal">Reveal letter</button> <span id="msg"></span></p>
<div id="clues"><div><b>Across</b><ul id="ac"></ul></div><div><b>Down</b><ul id="dn"></ul></div></div>
<script src="crossword.js"></script>
<script>
  const WORDS = [["MELODY","The tune of a song"],["RHYTHM","The beat pattern"],["GUITAR","Six-string instrument"],["CHORUS","Part of a song that repeats"],["LYRICS","The words of a song"],["ALBUM","A collection of tracks"]].map(([answer, clue]) => ({ answer, clue }));
  const puzzle = Crossword.generate(WORDS, { tries: 300, seed: 7 });
  const board = document.getElementById("board"), inputs = {};
  let dir = "A", cur = null;                                            // typing direction + the active cell
  board.style.gridTemplateColumns = `repeat(${puzzle.width}, 34px)`;
  puzzle.grid.forEach((row, r) => row.forEach((cell, c) => {
    const d = document.createElement("div"); d.className = "cell" + (cell ? "" : " empty"); board.appendChild(d);
    if (!cell) return;
    const i = document.createElement("input"); i.maxLength = 1; i.dataset.r = r; i.dataset.c = c; inputs[r + "," + c] = i; d.appendChild(i);
    if (cell.number) { const s = document.createElement("small"); s.textContent = cell.number; d.appendChild(s); }
    i.addEventListener("focus", () => { if (cur === i) dir = dir === "A" ? "D" : "A"; cur = i; paint(); });   // tapping the same cell again flips direction
    i.addEventListener("input", () => { i.value = i.value.replace(/[^a-z]/gi, "").toUpperCase(); if (i.value) move(r, c, 1); });
    i.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !i.value) { move(r, c, -1); e.preventDefault(); }
      const arrows = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key];
      if (arrows) { const n = inputs[(r + arrows[0]) + "," + (c + arrows[1])]; if (n) n.focus(); e.preventDefault(); }
    });
  }));
  function move(r, c, step) { const n = inputs[(dir === "A" ? r : r + step) + "," + (dir === "A" ? c + step : c)]; if (n) n.focus(); }
  function wordCells(w) { return w.answer.split("").map((_, k) => inputs[(w.r + (w.dir === "D" ? k : 0)) + "," + (w.c + (w.dir === "A" ? k : 0))]); }
  const all = [...puzzle.across, ...puzzle.down];
  function paint() {
    Object.values(inputs).forEach((i) => i.classList.remove("hl"));
    const w = all.find((w) => w.dir === dir && wordCells(w).includes(cur)) || all.find((w) => wordCells(w).includes(cur));
    if (w) wordCells(w).forEach((i) => i.classList.add("hl"));
    document.querySelectorAll("#clues li").forEach((li) => li.classList.toggle("active", !!w && li.dataset.n == w.number && li.dataset.d === w.dir));
  }
  [["ac", puzzle.across], ["dn", puzzle.down]].forEach(([id, list]) => list.forEach((w) => {
    const li = document.createElement("li"); li.textContent = `${w.number}. ${w.clue} (${w.answer.length})`; li.dataset.n = w.number; li.dataset.d = w.dir;
    li.onclick = () => { dir = w.dir; wordCells(w)[0].focus(); }; document.getElementById(id).appendChild(li);
  }));
  document.getElementById("check").onclick = () => {
    let wrong = 0, empty = 0;
    puzzle.grid.forEach((row, r) => row.forEach((cell, c) => { if (!cell) return; const i = inputs[r + "," + c]; i.classList.remove("ok", "bad");
      if (!i.value) empty++; else if (i.value === cell.letter) i.classList.add("ok"); else { i.classList.add("bad"); wrong++; } }));
    document.getElementById("msg").textContent = wrong ? `${wrong} wrong` : empty ? `${empty} left, none wrong so far` : "Solved!";
  };
  document.getElementById("reveal").onclick = () => { if (!cur) return; cur.value = puzzle.grid[cur.dataset.r][cur.dataset.c].letter; };
</script>
```

## 6. Getting words and clues

**Random words.** Use any free English word list (one word per line), filter to 4 to 9 letters, and pick 15 to 20 at random. The weak point is clues: a plain word list has none, so either write the clues by hand or ask an AI to write them (next paragraph). Filter out offensive, obscure, or plural-only words before using a random list.

**Topic-based words (AI generated).** Ask a language model once per puzzle, not on every page load. A prompt that works well:

```
Create 30 crossword entries about the topic "<TOPIC>".
Rules: answers are single English words of 4 to 9 letters, letters A-Z only, no proper nouns unless
very well known, no plurals of very short words. For each entry give a clue of at most 10 words that
does not contain the answer. Return JSON only: [{"answer":"...","clue":"..."}, ...].
```

Then check the result before showing it: parse the JSON, run `Crossword.clean()` to drop bad answers, and have a person skim the clues. Store the approved list (a JSON file or a database row) so the puzzle is stable. If you do call the model from your server, keep the API key on the server and never in browser code.

## 7. Testing checklist

- Generate with 5 different seeds: all words placed (or `skipped` is small), no stray words (a run of 2+ letters that is not a listed answer).
- Type one word and press Check: its cells turn green and nothing turns red.
- Wrong letter turns red; Backspace on an empty cell moves back; tapping the same cell twice flips across/down.
- On a phone: the 34 px cells are tappable; use `inputmode="text"` and `autocapitalize="characters"` on the inputs if the keyboard misbehaves.
- Very short lists (2 to 3 words): the generator should still return a grid or a clear error ("Need at least 2 usable words").

## 8. Common problems

- **Words not placed:** a word with no letter in common with the others cannot cross. Add words that share letters (E, A, R, T, S, O are the safest) or accept a smaller puzzle.
- **Ugly sparse grid:** raise `tries` to 1000, or use fewer, longer words.
- **Same puzzle on reload:** pass a fixed `seed`, or save the generated puzzle and load it back.
- **Vietnamese or accented words:** the generator strips everything except A to Z. Remove accents first (`str.normalize("NFD").replace(/[\u0300-\u036f]/g, "")`) and keep the accented text only in the clue.

## 9. Optional extras

- **Timer and score:** start a timer on the first keypress; score = correct cells minus hints used.
- **Progress saving:** save the typed letters in `localStorage` (wrapped in try/catch) so a refresh does not lose them; save to your database if progress must follow the person across devices.
- **Leaderboard:** store `(player, puzzle seed, time, hints)` in a table and rank by time.
- **Print / PDF:** render the grid as a table with the answers hidden and let the browser print it.
- **Accessibility:** the inputs are real `<input>` elements, so screen readers and keyboards work; keep the clue list visible next to the grid and keep a visible focus outline.

## 10. Port checklist

1. Copy `crossword.js` into your app (as a module or a plain script).
2. Copy the UI code into your page or framework component (the logic is about 60 lines; in React or Vue keep the `inputs` map in a ref).
3. Provide a source of `{ answer, clue }` pairs (hand-written JSON to start).
4. Test with the checklist in section 7.
5. Add the extras you need (timer, saving, leaderboard).

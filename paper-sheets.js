/* PAPER WORKSHEETS for the ready lessons that are taught with objects, talk or writing rather than
   PopSpell's online work, so every lesson has a sheet to hand a pupil.

   Each sheet belongs to a ready lesson (lessons.js), which gives it its level, subject and strand,
   and its national curriculum statements for England. build(who, h) makes the pupil's page and,
   where there are right answers, a separate page for the adult; both come from one call, so
   anything chosen at random matches. h is the teacher area's sheet kit: sheetHead, brandHead,
   handwritingRow and esc.

   WRITTEN BY tools/build.mjs (npm run build) from the files in sheets/, joined in name order: edit
   those, not paper-sheets.js. */
window.PopPaper = (() => {
  "use strict";
  const rand = n => Math.floor(Math.random() * n);
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = arr => arr[rand(arr.length)];
  // Round to dp places as a calculator does (plain toFixed turns 5527.125 into 5527.12, because of how it is stored)
  const fixDp = (x, dp) => (Math.round(Number((x * 10 ** dp).toPrecision(12))) / 10 ** dp).toFixed(dp);

  // Shared pieces
  const answersPage = (h, title, items, note = "", after = "") => `${h.brandHead(`Answers: ${title}`, "For the adult, not the pupil.")}
    ${note ? `<p>${note}</p>` : ""}<ol class="ws-answers">${items.map(a => `<li>${a}</li>`).join("")}</ol>${after}`;
  const lookForPage = (h, title, items, note = "") => `${h.brandHead(`What to look for: ${title}`, "For the adult, not the pupil.")}
    ${note ? `<p>${note}</p>` : ""}<ul class="ws-answers">${items.map(a => `<li>${a}</li>`).join("")}</ul>`;
  const blank = (w = 5) => `<span class="ws-blank" style="width:${w}em"></span>`;
  // Plain writing lines (Second level), or four-line ruling (Early and First)
  const lines = n => `<div class="ws-lines">${"<span></span>".repeat(n)}</div>`;
  const ruled = (h, n) => Array.from({ length: n }, () => h.handwritingRow("", ["blank"])).join("");
  const box = (label, inner, cls = "") => `<div class="pp-box ${cls}"><b>${label}</b>${inner}</div>`;
  const tick = labels => labels.map(l => `<span class="pp-tick">☐ ${l}</span>`).join(" ");
  const svg = (w, hgt, body, cls = "pp-pic") => `<svg class="${cls}" viewBox="0 0 ${w} ${hgt}" width="${w}" height="${hgt}" role="img">${body}</svg>`;
  // A squared grid, cells × rows, s pixels a square
  const gridLines = (cols, rows, s, x0 = 0, y0 = 0) => {
    let g = "";
    for (let c = 0; c <= cols; c++) g += `<line x1="${x0 + c * s}" y1="${y0}" x2="${x0 + c * s}" y2="${y0 + rows * s}" class="pp-grid"/>`;
    for (let r = 0; r <= rows; r++) g += `<line x1="${x0}" y1="${y0 + r * s}" x2="${x0 + cols * s}" y2="${y0 + r * s}" class="pp-grid"/>`;
    return g;
  };

  const sheets = {};
  const add = (id, lesson, title, detail, build, opts = {}) => { sheets[id] = Object.assign({ id, lesson, title, detail, build }, opts); };

  /* ===================== Maths ===================== */

  add("paper-estimate", "lesson-early-estimate-then-count", "Guess, then count", "Groups of dots to estimate, then count to check.", (who, h) => {
    const counts = shuffle([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]).slice(0, 6).sort((a, b) => a - b);
    const dots = n => {
      const pts = [];
      for (let tries = 0; pts.length < n && tries < 2000; tries++) {
        const p = [16 + rand(168), 16 + rand(98)];
        if (pts.every(q => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 > 440)) pts.push(p);
      }
      return svg(200, 130, `<rect x="1" y="1" width="198" height="128" rx="12" class="pp-frame"/>${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" class="pp-dot"/>`).join("")}`);
    };
    return {
      pupil: `${h.sheetHead("Guess, then count", who)}
        <p>Look at each box for a moment. Guess how many dots, and write your guess. Then count them carefully, touching each one.</p>
        <div class="pp-grid3">${counts.map((n, i) => `<div class="pp-cell"><p><b>${i + 1}.</b></p>${dots(n)}<p>Guess: ${blank(3)}</p><p>Count: ${blank(3)}</p></div>`).join("")}</div>
        <p><b>7.</b> Choose one box. How did you know how many, or how did you count them? Tell your adult, or draw it here.</p><div class="pp-draw pp-short"></div>`,
      answers: answersPage(h, "Guess, then count", counts.map(n => `${n} dots`).concat(["Listen for how they knew: seeing a pattern without counting (subitising), counting in twos or groups, or touching each dot once. Note if they count a dot twice or miss one."]),
        "Any sensible guess is fine: praise guesses that get closer.")
    };
  });

  add("paper-counting-20", "lesson-early-counting-to-20-and-beyond", "Counting to 20 and beyond", "Missing numbers on a track, counting back, and what comes next.", (who, h) => {
    const gaps = new Set(shuffle([...Array(18).keys()].map(i => i + 2)).slice(0, 6));
    const track = Array.from({ length: 20 }, (_, i) => i + 1);
    const back = [20, 19, 18, 17, 16, 15, 14, 13, 12, 11];
    const backGaps = new Set([2, 4, 5, 8]);
    const next = shuffle([3, 6, 9, 11, 14, 17, 19, 21, 24]).slice(0, 5).sort((a, b) => a - b);
    const cell = (n, hide) => `<span class="pp-num${hide ? " pp-gap" : ""}">${hide ? "" : n}</span>`;
    return {
      pupil: `${h.sheetHead("Counting to 20 and beyond", who)}
        <p><b>1.</b> Fill in the missing numbers.</p><div class="pp-track">${track.map(n => cell(n, gaps.has(n))).join("")}</div>
        <p><b>2.</b> Count back. Fill in the missing numbers.</p><div class="pp-track">${back.map((n, i) => cell(n, backGaps.has(i))).join("")}</div>
        <p><b>3.</b> What comes next?</p><div class="pp-next">${next.map(n => `<span>${n}, ${n + 1}, ${blank(2.5)}</span>`).join("")}</div>
        <p><b>4.</b> One more and one less.</p>
        <div class="pp-next">${[7, 12, 18, 20].map(n => `<span>${blank(2)} &lt; <b>${n}</b> &lt; ${blank(2)}</span>`).join("")}</div>
        <p class="hint">One less goes on the left and one more on the right.</p>
        <p><b>5.</b> Count the things. Write how many.</p>
        <div class="pp-things">${[["🍎", 7], ["⭐", 12], ["🐟", 9], ["🎈", 15]].map(([e, n]) => `<div><span class="pp-pile" aria-hidden="true">${Array(n).fill(e).join("")}</span><p>I counted ${blank(2)}</p></div>`).join("")}</div>`,
      answers: answersPage(h, "Counting to 20 and beyond", ["Mark each part separately: counting on, counting back, and one more or less are different skills.",
        `Missing numbers: ${[...gaps].sort((a, b) => a - b).join(", ")}`,
        `Counting back: ${back.filter((_, i) => backGaps.has(i)).join(", ")}`,
        `What comes next: ${next.map(n => n + 2).join(", ")}`,
        `One less and one more: 6 and 8; 11 and 13; 17 and 19; 19 and 21`,
        `Counting things: 7 apples, 12 stars, 9 fish, 15 balloons. Watch for touching each one once, and for losing count in a bigger group.`])
    };
  });

  add("paper-sharing-halves", "lesson-early-sharing-equally-and-halves", "Sharing and halves", "Share things equally between plates, and colour half of each shape.", (who, h) => {
    const shares = shuffle([[6, 2], [8, 2], [9, 3], [10, 2], [12, 3], [8, 4]]).slice(0, 3).sort((a, b) => a[0] - b[0]);
    const plates = n => svg(300, 90, Array.from({ length: n }, (_, i) => `<ellipse cx="${50 + i * (200 / Math.max(1, n - 1))}" cy="45" rx="42" ry="30" class="pp-frame"/>`).join(""));
    const things = n => svg(30 * n + 10, 30, Array.from({ length: n }, (_, i) => `<circle cx="${18 + i * 30}" cy="15" r="11" class="pp-dot pp-apple"/>`).join(""));
    const halves = [
      ["equal", `<circle cx="50" cy="50" r="40" class="pp-frame"/><line x1="50" y1="10" x2="50" y2="90" class="pp-cut"/>`],
      ["equal", `<rect x="10" y="20" width="80" height="60" class="pp-frame"/><line x1="10" y1="50" x2="90" y2="50" class="pp-cut"/>`],
      ["not", `<rect x="15" y="15" width="70" height="70" class="pp-frame"/><line x1="35" y1="15" x2="35" y2="85" class="pp-cut"/>`],
      ["equal", `<rect x="15" y="15" width="70" height="70" class="pp-frame"/><line x1="15" y1="15" x2="85" y2="85" class="pp-cut"/>`]];
    return {
      pupil: `${h.sheetHead("Sharing and halves", who)}
        ${shares.map(([n, p], i) => `<div class="pp-q"><p><b>${i + 1}.</b> Share these ${n} apples equally between ${p} plates. Draw them on the plates.</p>
          ${things(n)}${plates(p)}<p>Each plate has ${blank(3)} apples.</p></div>`).join("")}
        <p><b>${shares.length + 1}.</b> Has each shape been cut into two equal halves? Colour half of the ones that have. Write yes or no. Tell your adult why.</p>
        <div class="pp-row4">${halves.map(([, d]) => `<div>${svg(100, 100, d)}<p>${blank(3)}</p></div>`).join("")}</div>`,
      answers: answersPage(h, "Sharing and halves", shares.map(([n, p]) => `${n} shared between ${p}: ${n / p} each`)
        .concat([`Halves: yes, yes, no (the two parts aren't the same size), yes. Listen for "both parts are the same size", not just "it's cut in two".`]))
    };
  });

  add("paper-measure-compare", "lesson-early-longer-heavier-and-holds-more", "Longer, taller, heavier, holds more", "Compare pairs of pictures: longer, taller, heavier, holds more.", (who, h) => {
    const pairs = shuffle([
      ["Circle the longer ribbon.", lo => svg(320, 70, `<text x="4" y="24" class="pp-lab">A</text><rect x="24" y="10" width="${lo ? 270 : 160}" height="16" rx="8" class="pp-ribbon"/>
        <text x="4" y="58" class="pp-lab">B</text><rect x="24" y="44" width="${lo ? 160 : 270}" height="16" rx="8" class="pp-ribbon"/>`), "longer"],
      ["Circle the taller tower.", lo => { const t = (x, n, l) => Array.from({ length: n }, (_, i) => `<rect x="${x}" y="${130 - (i + 1) * 20}" width="30" height="20" class="pp-cube"/>`).join("") + `<text x="${x + 10}" y="148" class="pp-lab">${l}</text>`;
        return svg(200, 150, t(40, lo ? 6 : 3, "A") + t(130, lo ? 3 : 6, "B")); }, "taller"],
      ["Circle the heavier box. (The heavy side goes down.)", lo => svg(240, 120, `<polygon points="120,110 105,80 135,80" class="pp-frame"/>
        <line x1="40" y1="${lo ? 92 : 68}" x2="200" y2="${lo ? 68 : 92}" class="pp-beam"/>
        <rect x="45" y="${(lo ? 92 : 68) - 30}" width="30" height="30" class="pp-cube"/><text x="53" y="${(lo ? 92 : 68) - 8}" class="pp-lab">A</text>
        <rect x="165" y="${(lo ? 68 : 92) - 30}" width="30" height="30" class="pp-cube"/><text x="173" y="${(lo ? 68 : 92) - 8}" class="pp-lab">B</text>`), "heavier"],
      ["Circle the jug with more water.", lo => { const jug = (x, level, l) => `<rect x="${x}" y="20" width="60" height="90" rx="6" class="pp-frame"/>
        <rect x="${x + 2}" y="${108 - level}" width="56" height="${level}" class="pp-water"/><text x="${x + 24}" y="128" class="pp-lab">${l}</text>`;
        return svg(220, 132, jug(30, lo ? 70 : 30, "A") + jug(130, lo ? 30 : 70, "B")); }, "more water"],
      ["Circle the shorter pencil.", lo => svg(320, 70, `<text x="4" y="24" class="pp-lab">A</text><rect x="24" y="12" width="${lo ? 120 : 250}" height="14" class="pp-pencil"/>
        <text x="4" y="58" class="pp-lab">B</text><rect x="24" y="46" width="${lo ? 250 : 120}" height="14" class="pp-pencil"/>`), "shorter"]]).slice(0, 5)
      // draw(true) makes A the one asked for (the longer, taller, heavier, fuller or shorter)
      .map(([q, draw, word]) => { const first = Math.random() < 0.5; return { q, pic: draw(first), word, answer: first ? "A" : "B" }; });
    return {
      pupil: `${h.sheetHead("Longer, taller, heavier, holds more", who)}<p>Look carefully at each pair. Circle the right one.</p>
        <div class="pp-cols">${pairs.map((p, i) => `<div class="pp-q"><p><b>${i + 1}.</b> ${p.q}</p>${p.pic}</div>`).join("")}
        <div class="pp-q"><p><b>${pairs.length + 1}.</b> Draw something shorter than your pencil, and something heavier than a feather.</p><div class="pp-draw"></div></div></div>`,
      answers: answersPage(h, "Longer, taller, heavier, holds more", pairs.map(p => `${p.answer} is ${p.word}`).concat(["Any sensible drawings"]),
        "", "<p>Pictures are a quick check. For stronger evidence, compare real objects: two pencils side by side, two toys in the hands or on scales, two cups filled with water.</p>")
    };
  });

  add("paper-position", "lesson-early-position-direction-and-symmetry", "Where is it?", "Position words with a row of shapes, drawing to instructions, and completing a symmetrical picture.", (who, h) => {
    const shapes = shuffle(["circle", "square", "triangle", "star", "heart"]);
    const draw = (s, x) => ({ circle: `<circle cx="${x}" cy="40" r="26" class="pp-shape"/>`, square: `<rect x="${x - 25}" y="15" width="50" height="50" class="pp-shape"/>`,
      triangle: `<polygon points="${x},12 ${x + 28},66 ${x - 28},66" class="pp-shape"/>`, star: `<polygon points="${[...Array(10)].map((_, k) => { const r = k % 2 ? 12 : 28, a = Math.PI / 5 * k - Math.PI / 2; return `${(x + r * Math.cos(a)).toFixed(1)},${(40 + r * Math.sin(a)).toFixed(1)}`; }).join(" ")}" class="pp-shape"/>`,
      heart: `<path d="M${x},62 C${x - 40},35 ${x - 18},10 ${x},28 C${x + 18},10 ${x + 40},35 ${x},62 Z" class="pp-shape"/>` }[s]);
    const row = svg(420, 80, shapes.map((s, i) => draw(s, 50 + i * 80)).join(""));
    const qs = [
      [`What is first in the row?`, shapes[0]], [`What is last?`, shapes[4]],
      [`What is next to the ${shapes[1]}, on its right?`, shapes[2]], [`What is between the ${shapes[2]} and the ${shapes[4]}?`, shapes[3]],
      [`What is on the left of the ${shapes[3]}?`, shapes[2]]];
    // Half a house on a grid, to finish on the other side of the mirror line
    const s = 22, half = [[3, 2], [3, 3], [3, 4], [3, 5], [2, 3], [2, 4], [2, 5], [1, 4], [1, 5]];
    const grid = svg(8 * s + 2, 7 * s + 2, gridLines(8, 7, s, 1, 1) + half.map(([c, r]) => `<rect x="${1 + c * s}" y="${1 + r * s}" width="${s}" height="${s}" class="pp-fill"/>`).join("")
      + `<line x1="${1 + 4 * s}" y1="0" x2="${1 + 4 * s}" y2="${7 * s + 2}" class="pp-mirror"/>`);
    return {
      pupil: `${h.sheetHead("Where is it?", who)}<p><b>1.</b> Look at the row of shapes. Answer the questions.</p>${row}
        <div class="pp-cols">${qs.map(([q], i) => `<p>${String.fromCharCode(97 + i)}) ${q} ${blank(5)}</p>`).join("")}</div>
        <p><b>2.</b> Draw a sun <b>above</b> the house, a tree <b>next to</b> it, and a cat <b>in front of</b> it.</p>
        ${svg(300, 130, `<rect x="110" y="60" width="80" height="60" class="pp-frame"/><polygon points="105,60 150,25 195,60" class="pp-frame"/><rect x="140" y="90" width="20" height="30" class="pp-frame"/><line x1="0" y1="120" x2="300" y2="120" class="pp-beam"/>`)}
        <p><b>3.</b> The dotted line is a mirror. Colour squares on the right to finish the picture so both sides match.</p>${grid}`,
      answers: answersPage(h, "Where is it?", qs.map(([q, a]) => `${q} <b>${a}</b>`).concat(["2. Check the sun is above, the tree beside, and the cat in front of the house.",
        "3. The right side is a mirror image: the same squares, the same distance from the line."]), "",
        "<p>Follow up: ask the pupil to give you directions to find something in the room (behind, next to, under), and note any position words they mix up.</p>")
    };
  });

  add("paper-area-squares", "lesson-first-area-by-counting-squares", "Area by counting squares", "Shapes on squared paper: count the squares to find each area, then draw your own.", (who, h) => {
    // Shapes made of joined squares, grown one square at a time
    const grow = n => { const cells = new Set(["2,2"]); const list = [[2, 2]];
      while (cells.size < n) { const [c, r] = pick(list); const [dc, dr] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); const nc = c + dc, nr = r + dr;
        if (nc < 0 || nr < 0 || nc > 5 || nr > 4 || cells.has(`${nc},${nr}`)) continue; cells.add(`${nc},${nr}`); list.push([nc, nr]); }
      return list; };
    const sizes = shuffle([5, 6, 7, 8, 9, 10, 11, 12]).slice(0, 6).sort((a, b) => a - b);
    const s = 20;
    const shape = n => { const cells = grow(n); return svg(6 * s + 2, 5 * s + 2, gridLines(6, 5, s, 1, 1) + cells.map(([c, r]) => `<rect x="${1 + c * s}" y="${1 + r * s}" width="${s}" height="${s}" class="pp-fill"/>`).join("")); };
    return {
      pupil: `${h.sheetHead("Area by counting squares", who)}<p>Each shape is made of squares. Count the squares to find its area.</p>
        <div class="pp-grid3">${sizes.map((n, i) => `<div class="pp-cell"><p><b>${i + 1}.</b></p>${shape(n)}<p>Area: ${blank(3)} squares</p></div>`).join("")}</div>
        <p><b>7.</b> Draw two different shapes that each have an area of 8 squares.</p>${svg(12 * s + 2, 6 * s + 2, gridLines(12, 6, s, 1, 1))}
        <p><b>8.</b> Can two different shapes have the same area? How do you know?</p>${ruled(h, 1)}`,
      answers: answersPage(h, "Area by counting squares", sizes.map(n => `${n} squares`).concat(["7. Any two shapes of exactly 8 squares", "8. Yes: area is how many squares, not the shape, so different shapes can cover the same number of squares."]),
        "Watch for counting the edges (the perimeter) instead of the squares inside.")
    };
  });

  add("paper-grid-symmetry", "lesson-first-grid-references-and-symmetry", "Grid references and symmetry", "Find and write grid references, then complete a symmetrical pattern.", (who, h) => {
    const cols = "ABCDEF", s = 34;
    const marks = shuffle(["★", "♥", "●", "▲", "■", "✿"]);
    const cells = shuffle([...Array(36).keys()]).slice(0, 6).map((k, i) => ({ mark: marks[i], col: k % 6, row: Math.floor(k / 6) }));
    const ref = c => `${cols[c.col]}${6 - c.row}`;
    const grid = svg(6 * s + 30, 6 * s + 30, gridLines(6, 6, s, 26, 2)
      + [...cols].map((L, i) => `<text x="${26 + i * s + s / 2 - 5}" y="${6 * s + 22}" class="pp-lab">${L}</text>`).join("")
      + [...Array(6)].map((_, r) => `<text x="8" y="${2 + r * s + s / 2 + 6}" class="pp-lab">${6 - r}</text>`).join("")
      + cells.map(c => `<text x="${26 + c.col * s + 8}" y="${2 + c.row * s + 25}" class="pp-mark">${c.mark}</text>`).join(""));
    const ask = cells.slice(0, 3), find = cells.slice(3);
    const half = shuffle([...Array(24).keys()]).slice(0, 7).map(k => [k % 4, Math.floor(k / 4)]);
    const q = 20;
    const pattern = svg(8 * q + 2, 6 * q + 2, gridLines(8, 6, q, 1, 1) + half.map(([c, r]) => `<rect x="${1 + c * q}" y="${1 + r * q}" width="${q}" height="${q}" class="pp-fill"/>`).join("")
      + `<line x1="${1 + 4 * q}" y1="0" x2="${1 + 4 * q}" y2="${6 * q + 2}" class="pp-mirror"/>`);
    const mirrored = svg(8 * q + 2, 6 * q + 2, gridLines(8, 6, q, 1, 1) + half.flatMap(([c, r]) => [[c, r], [7 - c, r]]).map(([c, r]) => `<rect x="${1 + c * q}" y="${1 + r * q}" width="${q}" height="${q}" class="pp-fill"/>`).join("")
      + `<line x1="${1 + 4 * q}" y1="0" x2="${1 + 4 * q}" y2="${6 * q + 2}" class="pp-mirror"/>`);
    return {
      pupil: `${h.sheetHead("Grid references and symmetry", who)}<p>A grid reference gives the letter across first, then the number up.</p>
        <div class="pp-side">${grid}<div>
          ${ask.map((c, i) => `<p><b>${i + 1}.</b> What is at ${ref(c)}? ${blank(3)}</p>`).join("")}
          ${find.map((c, i) => `<p><b>${i + 4}.</b> What is the grid reference of the ${c.mark}? ${blank(3)}</p>`).join("")}
          <p><b>7.</b> Draw a smiley face at C2.</p></div></div>
        <p><b>8.</b> The dotted line is a mirror line. Shade squares on the right so the pattern is symmetrical.</p>${pattern}`,
      answers: answersPage(h, "Grid references and symmetry", ask.map(c => `${c.mark}`).concat(find.map(c => ref(c)), ["A face in column C, row 2"]),
        "Note the kind of mistake: number before letter (order), or the right letter but the wrong row (misreading an axis).", `<p><b>8.</b> The finished pattern:</p>${mirrored}`)
    };
  });

  add("paper-numbers-life", "lesson-first-numbers-in-life-work-and-history", "Numbers all around us", "A number hunt with picture clues, matching Roman numerals to numbers, and why people need numbers.", (who, h) => {
    const roman = [["I", 1], ["II", 2], ["III", 3], ["IV", 4], ["V", 5], ["VI", 6], ["VII", 7], ["VIII", 8], ["IX", 9], ["X", 10], ["XI", 11], ["XII", 12]];
    const ask = shuffle(roman).slice(0, 4);
    const nums = shuffle(ask.map(([, n]) => n));
    const places = [["🕒", "On a clock"], ["🚌", "On a bus"], ["🏷️", "On a price tag"], ["🏠", "On a door"], ["📖", "In a book"], ["📱", "On a phone"]];
    return {
      pupil: `${h.sheetHead("Numbers all around us", who)}
        <p><b>1. Number hunt.</b> Find a number in each place. Write it. Is it the time, a price, a count or a label?</p>
        <div class="pp-cols3">${places.map(([e, p]) => box(`${e} ${p}`, `<p>Number: ${blank(3)}</p><p>It is a: ${blank(4)}</p>`)).join("")}</div>
        <p><b>2. Roman numbers.</b> Some clocks use Roman numerals. Draw a line from each Roman numeral to the number it means.</p>
        <div class="pp-match"><div>${ask.map(([r]) => `<p><b>${r}</b></p>`).join("")}</div><div>${nums.map(n => `<p>${n}</p>`).join("")}</div></div>
        <p><b>3.</b> Fill in the missing Roman numbers: &nbsp; I &nbsp; II &nbsp; III &nbsp; ${blank(2)} &nbsp; V &nbsp; VI &nbsp; ${blank(2)} &nbsp; VIII &nbsp; IX &nbsp; X</p>
        ${box("4. Why do people need numbers? Circle your ideas, then draw one.", `<p class="pp-bank">telling the time · paying for things · counting animals · measuring · knowing the date · sharing fairly</p><div class="pp-draw pp-short"></div>`)}`,
      answers: answersPage(h, "Numbers all around us", ["1. Any numbers found, with a sensible meaning (the time, a bus route, a price, a house number, a page, a temperature or a channel)"]
        .concat(ask.map(([r, n]) => `${r} = ${n}`), ["3. IV (4) and VII (7)", "4. Any sensible idea: telling the time, paying, counting, measuring, sharing"]),
        "Look at how the pupil describes what each number tells us: a number can be a count, a time, a price or a label.")
    };
  });

  add("paper-order-operations", "lesson-second-order-of-operations", "Order of operations", "Calculations with brackets and mixed operations, and putting brackets in to make a sum true.", (who, h) => {
    const r = (a, b) => a + rand(b - a + 1);
    const make = [
      () => { const a = r(2, 9), b = r(2, 9), c = r(2, 6); return [`${a} + ${b} × ${c}`, a + b * c]; },
      () => { const a = r(2, 9), b = r(2, 9), c = r(2, 5); return [`(${a} + ${b}) × ${c}`, (a + b) * c]; },
      () => { const a = r(3, 9), b = r(2, 6), c = r(2, 9); return [`${a} × ${b} − ${c}`, a * b - c]; },
      () => { const b = r(5, 12), c = r(2, 4), a = r(2, 6); return [`${a} × (${b} − ${c})`, a * (b - c)]; },
      () => { const c = r(2, 6), q = r(2, 9), a = r(2, 20); return [`${a} + ${q * c} ÷ ${c}`, a + q]; },
      () => { const c = r(2, 5), q = r(2, 8), b = r(1, 9); return [`(${q * c + b} − ${b}) ÷ ${c}`, q]; },
      () => { const a = r(4, 9), b = r(3, 9), c = r(2, 4), d = r(2, 4); return a * b > c * d ? [`${a} × ${b} − ${c} × ${d}`, a * b - c * d] : [`${c} × ${d} + ${a} × ${b}`, c * d + a * b]; },
      () => { const a = r(10, 40), b = r(2, 5), c = r(2, 5); return [`${a} − ${b} × ${c}`, a - b * c]; }];
    const qs = shuffle(make).concat(shuffle(make)).slice(0, 10).map(f => f()).sort((x, y) => x[0].length - y[0].length); // shortest, simplest first
    const brackets = [["3 + 4 × 2 = 14", "(3 + 4) × 2 = 14"], ["20 − 5 × 3 = 45", "(20 − 5) × 3 = 45"], ["6 × 5 − 2 = 18", "6 × (5 − 2) = 18"], ["12 ÷ 2 + 4 = 2", "12 ÷ (2 + 4) = 2"]];
    return {
      pupil: `${h.sheetHead("Order of operations", who)}<p>Remember: brackets first, then × and ÷, then + and −.</p>
        <div class="pp-cols">${qs.map(([e], i) => `<p><b>${i + 1}.</b> ${e} = ${blank(4)}</p>`).join("")}</div>
        <p><b>Put in brackets to make each one true.</b></p>
        <div class="pp-cols">${brackets.map(([e], i) => `<p><b>${qs.length + i + 1}.</b> ${e}</p>`).join("")}</div>
        <p><b>${qs.length + brackets.length + 1}.</b> Cinema tickets cost £6 each. Mia buys 3 tickets and a £4 box of popcorn. Write one calculation for the total, then work it out.</p>${lines(1)}
        <p><b>${qs.length + brackets.length + 2}.</b> Ben says 2 + 3 × 4 = 20. Amy says it's 14. Who is right? Explain why the order matters.</p>${lines(2)}`,
      answers: answersPage(h, "Order of operations", qs.map(([e, a]) => `${e} = ${a}`).concat(brackets.map(([, a]) => a),
        ["3 × 6 + 4 = £22 (or 6 × 3 + 4)", "Amy is right: multiply before adding, so 3 × 4 = 12, then 2 + 12 = 14. Ben worked from left to right."]),
        "Watch for working left to right every time. Ask: which part do we do first, and why?")
    };
  });

  add("paper-lines-symmetry", "lesson-second-lines-of-symmetry", "Lines of symmetry", "Draw every line of symmetry on each shape and say how many there are.", (who, h) => {
    const poly = (n, r = 42, rot = -Math.PI / 2) => [...Array(n)].map((_, k) => { const a = rot + (2 * Math.PI * k) / n; return `${(55 + r * Math.cos(a)).toFixed(1)},${(55 + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
    const shapes = shuffle([
      ["square", `<rect x="18" y="18" width="74" height="74" class="pp-frame"/>`, 4],
      ["rectangle", `<rect x="8" y="28" width="94" height="54" class="pp-frame"/>`, 2],
      ["equilateral triangle", `<polygon points="${poly(3, 48)}" class="pp-frame"/>`, 3],
      ["regular pentagon", `<polygon points="${poly(5)}" class="pp-frame"/>`, 5],
      ["regular hexagon", `<polygon points="${poly(6)}" class="pp-frame"/>`, 6],
      ["isosceles triangle", `<polygon points="55,10 85,100 25,100" class="pp-frame"/>`, 1],
      ["kite", `<polygon points="55,8 88,45 55,102 22,45" class="pp-frame"/>`, 1],
      ["parallelogram", `<polygon points="30,25 100,25 80,85 10,85" class="pp-frame"/>`, 0]]).slice(0, 5)
      // One shape turned on its corner, so lines of symmetry aren't only ever up and down or across
      .concat([["square, turned", `<polygon points="55,8 102,55 55,102 8,55" class="pp-frame"/>`, 4]]);
    return {
      pupil: `${h.sheetHead("Lines of symmetry", who)}<p>Draw every line of symmetry with a ruler. Then write how many lines each shape has. A shape may have none.</p>
        <div class="pp-grid3">${shapes.map(([name, d], i) => `<div class="pp-cell"><p><b>${i + 1}.</b> ${name}</p>${svg(110, 110, d)}<p>Lines: ${blank(3)}</p></div>`).join("")}</div>
        <p><b>7.</b> Which of these capital letters have a line of symmetry, as they're printed here? <span class="pp-letters">A B F H N T Z</span></p>${lines(1)}
        <p><b>8.</b> Draw a shape of your own with exactly two lines of symmetry.</p><div class="pp-draw"></div>`,
      answers: answersPage(h, "Lines of symmetry", shapes.map(([name, , n]) => `${name}: ${n}`).concat(["7. A (1), B (1), H (2), T (1). F, N and Z have none. In some handwriting styles letters differ, so accept a reasoned answer.", "8. For example, a rectangle or an oval"]))
    };
  });

  add("paper-maths-work", "lesson-second-maths-in-inventions-life-and-work", "Maths at work", "How people use maths in their jobs, an invention that needed maths, and an interview.", (who, h) => {
    const jobs = shuffle(["builder", "nurse", "chef", "shopkeeper", "pilot", "farmer", "game designer", "footballer"]).slice(0, 5);
    return {
      pupil: `${h.sheetHead("Maths at work", who)}
        <p><b>1.</b> How might each person use maths at work? Think about measuring, money, time, shapes and data.</p>
        <table class="pp-table"><tr><th>Job</th><th>How they use maths</th></tr>${jobs.map(j => `<tr><td>${j[0].toUpperCase() + j.slice(1)}</td><td></td></tr>`).join("")}<tr><td>A job I'd like: ${blank(6)}</td><td></td></tr></table>
        <p><b>2.</b> Choose an invention (a bridge, a phone, a rocket, a clock…). What maths did its inventors need?</p>${lines(3)}
        <p><b>3.</b> Ask an adult: "How do you use maths in your life or work?" Write their answer.</p>${lines(3)}`,
      answers: lookForPage(h, "Maths at work", ["The maths itself, named: measuring, money, time, shape, data or calculating", "A real example for each job, not just \"they count things\"",
        "For the invention: a specific bit of maths (measuring lengths, angles, timing, scale)", "The interview: what the adult said, in the pupil's own words"],
        "Assess the mathematical explanation, not how much they know about the job.")
    };
  });

  /* ===================== Literacy ===================== */

  add("paper-my-story", "lesson-early-telling-and-drawing-my-own-story", "My story", "Draw and write a story in three parts: beginning, middle and end.", (who, h) => ({
    pupil: `${h.sheetHead("My story", who)}<p>Tell your adult your story first. Then draw it in the boxes and write a sentence under each picture.</p>
      <div class="pp-storyboard pp-grow">${[["1", "At the beginning…"], ["2", "In the middle…"], ["3", "At the end…"]].map(([n, t]) => `<div class="pp-sb"><span class="pp-sb-n">${n}</span><b>${t}</b><div class="pp-draw"></div>${ruled(h, 1)}</div>`).join("")}</div>`,
    answers: lookForPage(h, "My story", ["Telling the story aloud first, in order, before drawing and writing", "A clear beginning, middle and end that follow on from each other",
      "Story words such as once upon a time, then, suddenly, in the end", "Sentences that can be read back (sounding out is fine)"],
      "The telling matters as much as the page: jot down what the pupil says as they tell the story.")
  }));

  add("paper-recount", "lesson-first-planning-and-writing-a-recount", "Plan a recount", "A planning frame for a recount: who, where and when, then what happened in order.", (who, h) => ({
    pupil: `${h.sheetHead("Plan a recount", who)}<p>Plan a recount of something you did. Then use your plan to write it.</p>
      <div class="pp-cols">${[["👫", "Who was there?"], ["📍", "Where were you?"], ["📅", "When was it?"], ["😊", "How did you feel?"]].map(([e, q]) => box(`${e} ${q}`, ruled(h, 1))).join("")}</div>
      <div class="pp-timeline pp-grow">${["First…", "Next…", "Then…", "Finally…"].map((q, i) => `<div class="pp-tl"><span class="pp-sb-n">${i + 1}</span><b>${q}</b><div class="pp-draw"></div>${ruled(h, 1)}</div>`).join("")}</div>
      <p class="pp-bank"><b>Words to help:</b> first, next, then, after that, later, finally, because, so, and, but</p>`,
    answers: lookForPage(h, "Plan a recount", ["Events in the order they happened, not just a list", "Who, where and when answered, so a reader could picture it",
      "Relevant detail and a feeling, not every small thing", "Time words (first, next, then, finally) joining the events"],
      "Judge the order and the detail, not how many boxes are filled.")
  }));

  add("paper-story-planner", "lesson-first-writing-a-story-with-characters-and-a-setting", "Plan a story", "Plan a character, a setting, a problem and an ending.", (who, h) => ({
    pupil: `${h.sheetHead("Plan a story", who)}
      <div class="pp-cols pp-grow">
        ${box("My character", `<div class="pp-draw pp-short"></div><p>Name: ${blank(8)}</p><p>Looks like: ${blank(9)}</p><p>Feels: ${blank(10)}</p>`)}
        ${box("The setting", `<div class="pp-draw pp-short"></div><p>Where: ${blank(9)}</p><p>I can see: ${blank(8)}</p><p>I can hear: ${blank(8)}</p>`)}</div>
      ${box("The problem: what goes wrong?", ruled(h, 1))}${box("How is it sorted out?", ruled(h, 1))}${box("How does it end?", ruled(h, 1))}
      <p class="pp-bank"><b>Describing words:</b> tiny, enormous, gloomy, sparkling, brave, nervous, cheeky, frosty, silent, busy</p>
      <p class="hint">You can draw or tell your plan too.</p>`,
    answers: lookForPage(h, "Plan a story", ["A character with a name, a look and a feeling", "A setting described with what you can see or hear",
      "A problem that matters to the character, and an ending that sorts it out", "How the parts connect: does the setting or the character cause the problem?"],
      "A drawn or spoken plan counts as much as a written one.")
  }));

  add("paper-fact-opinion", "lesson-second-fact-opinion-and-persuasion", "Fact or opinion?", "Sort statements into facts and opinions, then write persuasive sentences with reasons.", (who, h) => {
    const all = [["Water freezes at 0 °C.", "fact"], ["Football is the best sport.", "opinion"], ["Spiders have eight legs.", "fact"],
      ["Cats make better pets than dogs.", "opinion"], ["There are seven days in a week.", "fact"], ["Winter is the most boring season.", "opinion"],
      ["The Sun is a star.", "fact"], ["Chocolate ice cream tastes nicer than vanilla.", "opinion"], ["A triangle has three sides.", "fact"],
      ["Everyone should learn to swim.", "opinion"], ["Penguins cannot fly.", "fact"], ["Homework is a waste of time.", "opinion"]];
    const items = shuffle(all).slice(0, 8).sort((a, b) => a[0].length - b[0].length); // shorter sentences first
    return {
      pupil: `${h.sheetHead("Fact or opinion?", who)}<p>A <b>fact</b> can be checked and proved. An <b>opinion</b> is what someone thinks or feels. Tick one box for each.</p>
        <table class="pp-table"><tr><th>Statement</th><th>Fact</th><th>Opinion</th></tr>${items.map(([t], i) => `<tr><td>${i + 1}. ${t}</td><td class="pp-c">☐</td><td class="pp-c">☐</td></tr>`).join("")}</table>
        <p><b>9.</b> Read this advert.</p>
        <p class="pp-advert"><b>CRUNCHO cereal!</b> The tastiest breakfast in the world! 9 out of 10 children love it. Every bowl has added vitamins. Buy CRUNCHO today!</p>
        <p>a) What does the advert want you to do? ${blank(10)}</p>
        <p>b) Write one opinion from the advert. ${blank(10)}</p>
        <p>c) "9 out of 10 children love it." How could you check if this is true? Who might have asked the children?</p>${lines(1)}
        <p>d) Would you trust this advert? Why or why not?</p>${lines(1)}
        <p><b>10.</b> Give your opinion about school dinners, with a reason using <b>because</b>, and a fact that supports it.</p>${lines(2)}`,
      answers: answersPage(h, "Fact or opinion?", items.map(([t, k]) => `${t} <b>${k}</b>`).concat([
        "9a. Buy CRUNCHO cereal.", "9b. The tastiest breakfast in the world (it can't be proved).",
        "9c. Ask how many children were asked, and who asked them: the cereal company might only have asked a few, or children who already liked it.",
        "9d. Any reasoned answer: the advert is trying to sell, so it chooses what to tell you.", "10. Any opinion with a reason, and a fact that supports it"]))
    };
  });

  add("paper-punctuation", "lesson-second-commas-speech-marks-and-apostrophes", "Commas, speech marks and apostrophes", "Rewrite sentences with capital letters, commas, speech marks and apostrophes.", (who, h) => {
    const all = [["we bought apples pears grapes and plums", "We bought apples, pears, grapes and plums."],
      ["lets go to the park said sam", "“Let’s go to the park,” said Sam."], ["the dogs bone was buried in the garden", "The dog’s bone was buried in the garden."],
      ["after lunch we played football", "After lunch, we played football."], ["where is my coat asked mia", "“Where is my coat?” asked Mia."],
      ["the childrens books are on the shelf", "The children’s books are on the shelf."], ["i cant find my shoes", "I can’t find my shoes."],
      ["my brother who is ten loves chess", "My brother, who is ten, loves chess."], ["were going to grans house on saturday", "We’re going to Gran’s house on Saturday."],
      ["mum shouted come inside now", "Mum shouted, “Come inside now!”"], ["the two girls coats were wet", "The two girls’ coats were wet."],
      ["slowly the fox crept past the hens", "Slowly, the fox crept past the hens."]];
    const items = shuffle(all).slice(0, 7).sort((a, b) => a[0].length - b[0].length); // shorter sentences first
    return {
      pupil: `${h.sheetHead("Commas, speech marks and apostrophes", who)}<p>Write each sentence correctly. Add capital letters, full stops, commas, speech marks and apostrophes.</p>
        ${items.map(([s], i) => `<div class="pp-q"><p><b>${i + 1}.</b> ${s}</p>${lines(2)}</div>`).join("")}`,
      answers: answersPage(h, "Commas, speech marks and apostrophes", items.map(([, a]) => a))
    };
  });

  add("paper-inform-persuade", "lesson-second-writing-to-inform-or-persuade", "Plan: inform or persuade", "A planning frame for writing to inform or persuade: audience, points with evidence, and devices to use.", (who, h) => ({
    pupil: `${h.sheetHead("Plan: inform or persuade", who)}
      <div class="pp-cols">${box("My topic", lines(1))}${box("I am writing to: ☐ inform ☐ persuade", `<p>My reader is: ${blank(9)}</p>`)}</div>
      ${box("Opening: catch the reader's attention", lines(2))}
      ${[1, 2, 3].map(n => box(`Point ${n}`, `${lines(1)}<p class="hint">Evidence or example:</p>${lines(1)}`)).join("")}
      ${box("Ending: sum up, or tell the reader what to do", lines(2))}
      <p><b>I will use:</b> ${tick(["a question for the reader", "a fact or number", "strong, emotive words", "“you” to talk to the reader", "firstly, furthermore, however, therefore"])}</p>`,
    answers: lookForPage(h, "Plan: inform or persuade", ["A clear purpose (inform or persuade) and a named reader", "Each point backed by evidence or an example that really supports it",
      "Language chosen for that reader and purpose", "An opening that hooks and an ending that sums up or asks the reader to act"],
      "Check the finished writing too: does the evidence support each point, or just repeat it?")
  }));

  add("paper-story-mountain", "lesson-second-writing-a-story-plot-character-and-setting", "Story mountain", "Plan a story on a story mountain: opening, build-up, problem, resolution and ending.", (who, h) => ({
    pupil: `${h.sheetHead("Story mountain", who)}<p>Plan your story up and down the mountain. The problem is at the top.</p>
      ${svg(560, 140, `<polyline points="10,130 140,90 280,32 420,90 550,130" class="pp-mountain"/>
        ${[["1 Opening", 14, 112], ["2 Build-up", 96, 74], ["3 Problem", 244, 22], ["4 Resolution", 408, 72], ["5 Ending", 478, 104]].map(([t, x, y]) => `<text x="${x}" y="${y}" class="pp-lab pp-halo">${t}</text>`).join("")}`, "pp-wide")}
      ${["1. Opening: who, where, when?", "2. Build-up: what starts to happen?", "3. Problem: what goes wrong?", "4. Resolution: how is it sorted out?", "5. Ending: how does it finish?"].map(t => box(t, lines(2))).join("")}
      <div class="pp-cols">${box("Main character: feelings and actions", lines(2))}${box("Setting: sights, sounds, atmosphere", lines(2))}</div>
      ${box("How does the problem change your character by the end?", lines(1))}`,
    answers: lookForPage(h, "Story mountain", ["Each stage leads to the next: the build-up sets up the problem", "A problem with real tension, and a resolution that follows from what has happened",
      "A character who changes or learns something because of the problem", "A setting that adds atmosphere, not just a place name"])
  }));

  add("paper-talk", "lesson-second-planning-and-giving-a-short-talk", "Plan a short talk", "Plan a two-minute talk, make cue cards, and check how it went.", (who, h) => ({
    pupil: `${h.sheetHead("Plan a short talk", who)}
      ${box("My topic", lines(1))}${box("Opening: grab the audience (a question, a fact, or a short story)", lines(2))}
      <div class="pp-cols3">${[1, 2, 3].map(n => box(`Point ${n}`, `${lines(2)}<p class="hint">Example:</p>${lines(1)}`)).join("")}</div>
      ${box("Ending: sum up, or ask the audience to think about something", lines(2))}
      <p><b>Cue cards:</b> write a few key words for each part. Cut them out and use them when you speak.</p>
      <div class="pp-cols3">${["Opening", "Points", "Ending"].map(t => `<div class="pp-card"><b>${t}</b></div>`).join("")}</div>
      <p><b>After my talk:</b> ${tick(["I looked at my audience", "I spoke loudly and clearly", "I didn't rush", "I answered a question"])}</p>`,
    answers: `${h.brandHead("What to look for: Plan a short talk", "For the adult, while you listen.")}
      <table class="pp-table"><tr><th>While they speak</th><th>Not yet</th><th>Some of the time</th><th>Yes</th></tr>
        ${["Clear opening that catches the listener", "Three points, each with an example", "Looks at the audience", "Loud and clear enough", "A steady pace, with pauses",
          "Words chosen for this audience", "A clear ending", "Answers a question thoughtfully"].map(t => `<tr><td>${t}</td><td class="pp-c">☐</td><td class="pp-c">☐</td><td class="pp-c">☐</td></tr>`).join("")}</table>
      <p>As a listener, ask one question and note how they respond.</p>`
  }));

  add("paper-handwriting-speed", "lesson-england-writing-legibly-fluently-and-at-speed-years-5-and-6", "Writing legibly and at speed", "Copy a passage in best handwriting, time a one-minute speed write, and choose print or joined for the task.", (who, h) => ({
    pupil: `${h.sheetHead("Writing legibly and at speed", who)}
      <p><b>1.</b> Copy this in your best joined handwriting.</p>
      <p class="pp-passage">The night was cold and still. Far below the castle, a light flickered in the forest, and an owl called once across the frozen lake.</p>${lines(3)}
      <p><b>2.</b> One-minute speed write. When your adult says go, copy this sentence as many times as you can, keeping it readable.</p>
      <p class="pp-passage">The quick brown fox jumps over the lazy dog.</p>${lines(4)}
      <p>Words written in one minute: ${blank(3)}</p>
      <p>Is it still easy to read? ☐ yes ☐ mostly ☐ not yet &nbsp; (Speed and how easy it is to read are judged separately.)</p>
      <p><b>3.</b> Some writing is clearer printed. Label these parts of a plant in clear print: <b>flower, leaf, stem, root</b>.</p>
      ${svg(300, 110, `<line x1="150" y1="100" x2="150" y2="35" class="pp-beam"/><circle cx="150" cy="25" r="14" class="pp-frame"/><ellipse cx="128" cy="62" rx="20" ry="8" class="pp-frame"/>
        <path d="M150,100 L135,108 M150,100 L165,108" class="pp-beam"/>${[[20, 25], [20, 62], [230, 70], [230, 104]].map(([x, y]) => `<line x1="${x + 50}" y1="${y}" x2="${x < 150 ? 125 : 155}" y2="${y}" class="pp-cut"/><rect x="${x}" y="${y - 10}" width="50" height="18" class="pp-frame"/>`).join("")}`)}`,
    answers: lookForPage(h, "Writing legibly and at speed", [
      "1. Joins used consistently, letters the right size and evenly spaced, and a clear finish to each word",
      "2. Speed: count the words, and compare with their last go rather than with other pupils",
      "2. Legibility, judged separately: could someone else read every word? Note any letters that break down at speed (often a, d, e, o, r and t)",
      "3. Clear, unjoined print for the labels, because labels need to be read at a glance"],
      "Time exactly one minute. If speed rises but legibility falls, slow down and practise the letters that broke down, then time again another day.")
  }));

  add("paper-phonics-words", "lesson-england-getting-ready-for-the-phonics-check-year-1", "Read the words", "Real words and alien words to read aloud, with a marking sheet for the adult.", (who, h) => {
    const words = h.phonicsWords ? h.phonicsWords().filter((w, i) => i % 2 === 0) : [];
    const card = w => `<span class="pp-word">${w.alien ? `<i aria-hidden="true">👽</i>` : ""}${h.esc(w.word)}</span>`;
    return {
      pupil: `${h.sheetHead("Read the words", who)}<p>Read each word to your adult. Words with an alien are alien names: sound them out and blend.</p>
        <h2 class="ws-sub">Section 1</h2><div class="pp-words">${words.filter(w => w.section === 1).map(card).join("")}</div>
        <h2 class="ws-sub">Section 2</h2><div class="pp-words">${words.filter(w => w.section === 2).map(card).join("")}</div>`,
      answers: `${h.brandHead("For the adult: Read the words", "Tick each word read correctly. Note any sounds that caused trouble.")}
        <table class="pp-table"><tr><th>Word</th><th>Real or alien</th><th>✓</th><th>Sounds to practise</th></tr>
        ${words.map(w => `<tr><td>${h.esc(w.word)}</td><td>${w.alien ? "alien" : "real"}</td><td class="pp-c">☐</td><td></td></tr>`).join("")}</table>`
    };
  }, { needsAdult: true });

  /* ===================== Literacy: choice, listening and talking, finding information ===================== */

  const faces = `<span class="pp-tick">☐ 😀 I liked it</span> <span class="pp-tick">☐ 😐 It was OK</span> <span class="pp-tick">☐ 🙁 I didn't like it</span>`;

  add("paper-favourite-story", "lesson-early-choosing-and-sharing-stories-i-like", "My favourite story", "Draw a favourite part of a story, say how it felt and why the book was chosen.", (who, h) => ({
    pupil: `${h.sheetHead("My favourite story", who)}<p>Your adult can write your words for you.</p>
      <div class="pp-cols">${box("My story is called", ruled(h, 2))}${box("I chose it because of the… (tick)", tick(["cover", "title", "pictures", "author", "someone told me about it"]))}</div>
      <div class="pp-cols3 pp-grow">${["Who is in it?", "Where does it happen?", "My favourite part"].map(x => box(x, `<div class="pp-draw"></div>`)).join("")}</div>
      ${box("How did the story make you feel? Circle a face.", `<p class="pp-faces">${[["😀", "happy"], ["😮", "surprised"], ["😢", "sad"], ["😨", "scared"], ["😂", "funny"]].map(([e, w]) => `<span><i aria-hidden="true">${e}</i>${w}</span>`).join("")}</p>`)}
      ${box("Would you tell a friend to read it?", tick(["yes!", "maybe", "no"]))}
      ${box("Tell your adult why. Then act out a part with toys or puppets.", ruled(h, 1))}`,
    answers: lookForPage(h, "My favourite story", ["A reason for choosing that's about the book: its cover, title, pictures or author",
      "Likes and dislikes shared, with a reason (\"I didn't like it when the wolf…\")", "Retelling or acting out a part in their own way, in order",
      "Talking about the characters and events, not just naming them"], "Most of this is talk: note what the pupil says as they explain and act it out.")
  }));

  add("paper-my-news", "lesson-early-sharing-my-news-and-new-words", "My news", "Draw your news in order, then tell it using a new word.", (who, h) => ({
    pupil: `${h.sheetHead("My news", who)}<p>Draw what happened, in order. Then tell your news to your adult.</p>
      <div class="pp-cols3 pp-grow">${["First…", "Then…", "At the end…"].map(t => box(t, `<div class="pp-draw"></div>`)).join("")}</div>
      ${box("How did I feel? Circle a face.", `<p class="pp-faces">${[["😀", "happy"], ["🤩", "excited"], ["😊", "proud"], ["😟", "worried"], ["😢", "sad"], ["😲", "surprised"]].map(([f, w]) => `<span><i aria-hidden="true">${f}</i>${w}</span>`).join("")}</p>`)}
      ${box("My new word", `${ruled(h, 1)}<p class="hint">Use it when you tell your news.</p>`)}
      ${box("Let's pretend: I am in a shop. I tell the shopkeeper what I want and why.", tick(["I spoke clearly", "I said please and thank you", "I used my new word"]))}`,
    answers: lookForPage(h, "My news", ["Events told in the right order (first, then, at the end)", "Feelings and ideas shared, not just what happened",
      "Talking clearly enough to be understood", "The new word used in a way that fits", "In the pretend shop: explaining what they want so the listener understands"],
      "Jot down a phrase or two the pupil says: it's the best evidence of their talk.")
  }));

  add("paper-find-it", "lesson-early-finding-information-in-signs-and-books", "Find it!", "Read a poster and a menu with an adult, find information and use it to choose.", (who, h) => ({
    pupil: `${h.sheetHead("Find it!", who)}<p>Read the signs, the poster and the menu with your adult.</p>
      <div class="pp-cols3">${box("Sign", `<p class="pp-advert">🚫🐕<br><b>NO DOGS</b></p>`)}${box("Sign", `<p class="pp-advert">🚻<br><b>TOILETS</b></p>`)}${box("Sign", `<p class="pp-advert">🅿️<br><b>CAR PARK</b></p>`)}</div>
      <p><b>1.</b> Where would you go to wash your hands? Circle the sign.</p>
      <div class="pp-cols">${box("Poster", `<p class="pp-advert"><b>PET SHOW</b><br>Saturday<br>10 o'clock<br>In the park<br>Bring your pet! 🐶 🐱 🐰</p>`)}
        ${box("Café menu", `<p class="pp-advert">🥪 Sandwich 3p<br>🍎 Apple 1p<br>🍪 Biscuit 2p<br>🥛 Milk 2p</p>`)}</div>
      <p><b>2.</b> What day is the pet show? ${blank(6)} &nbsp; <b>3.</b> Where is it? ${blank(6)}</p>
      <p><b>4.</b> You have 3p. Draw what you will buy from the menu. Can you buy two things?</p><div class="pp-draw pp-short pp-grow"></div>
      <p><b>5.</b> What pet would you take to the show? Draw it.</p><div class="pp-draw pp-short pp-grow"></div>
      <p><b>6.</b> Is a menu a story or information? Circle one: &nbsp; <b>story</b> &nbsp; <b>information</b></p>`,
    answers: answersPage(h, "Find it!", ["The toilets sign", "Saturday", "In the park", "Anything that costs 3p or less in total, for example a sandwich, or an apple and a biscuit",
      "Any pet, and a reason if they give one", "Information: it tells you facts, not a story"], "Read the poster and menu aloud with the pupil if needed: the skill here is finding and using the information.")
  }));

  add("paper-my-choices", "lesson-first-choosing-texts-and-explaining-why", "My choices", "A log of texts chosen for enjoyment or information, with reasons, then a plan for a text of your own.", (who, h) => ({
    pupil: `${h.sheetHead("My choices", who)}
      <table class="pp-table"><tr><th>What I read, watched or listened to</th><th>Who made it</th><th>For fun or to find out?</th><th>Why I liked it, or didn't</th></tr>
        ${[1, 2, 3].map(() => "<tr><td></td><td></td><td></td><td></td></tr>").join("")}</table>
      ${box("My favourite author or series, and why", lines(2))}
      ${box("I chose a book by looking at its… (tick)", tick(["cover", "title", "author", "illustrator", "blurb on the back"]))}
      <h2 class="ws-sub">Now plan a text of your own choice</h2>
      <div class="pp-cols">${box("It's about…", lines(1))}${box("It's for… (who will read it?)", lines(1))}</div>
      ${box("It will be a…", tick(["story", "comic", "poster", "letter", "fact file", "something else"]))}
      ${box("I chose that because…", lines(2))}`,
    answers: lookForPage(h, "My choices", ["Choosing for different reasons: for fun and to find something out", "Reasons about the text itself, such as the author's style, the topic or the pictures",
      "Using the cover, title, author or blurb to choose", "For their own text: a subject, a reader and a format that suit each other, with a reason"])
  }));

  add("paper-talking-together", "lesson-first-listening-and-talking-in-a-group", "Talking together", "Prepare a short talk about an object, then check how the talk and the listening went.", (who, h) => ({
    pupil: `${h.sheetHead("Talking together", who)}
      <div class="pp-cols">${box("My object or picture is", `<div class="pp-draw pp-short"></div>${lines(1)}`)}${box("Three things I will say about it", lines(3))}</div>
      ${box("A question I could ask my listener", lines(1))}
      <div class="pp-cols">
        <div class="pp-box"><b>🗣️ When I talk</b>${tick(["I spoke clearly and loudly enough", "I looked at my listener", "I made it interesting", "I showed my object or picture"])}</div>
        <div class="pp-box"><b>👂 When I listen</b>${tick(["I waited for my turn", "I looked at the speaker", "I nodded or agreed", "I asked a question that fitted"])}</div>
      </div>
      <p class="pp-faces"><span><i aria-hidden="true">👍</i>My talk went well</span><span><i aria-hidden="true">🤔</i>I could try harder</span></p>
      ${box("Next time I will…", lines(2))}`,
    answers: `${h.brandHead("What to look for: Talking together", "For the adult, while you listen and talk.")}
      <table class="pp-table"><tr><th></th><th>Not yet</th><th>Some of the time</th><th>Yes</th></tr>
        ${["Takes turns and talks at the right time", "Listens and responds respectfully (nods, agrees, asks, answers)", "Speaks clearly and audibly", "Uses eye contact, expression and body language",
          "Shares ideas in a sensible order, with useful words", "Uses the object or picture to help the listener"].map(x => `<tr><td>${x}</td><td class="pp-c">☐</td><td class="pp-c">☐</td><td class="pp-c">☐</td></tr>`).join("")}</table>
      <p>Ask one question after the talk, and note how the pupil answers.</p>`
  }));

  const HEDGEHOGS = "Hedgehogs are small, spiny animals that live in gardens, parks and woods. They come out at night to find food. They eat beetles, worms, slugs and caterpillars. In winter, when there's less food, hedgehogs hibernate in a nest of leaves. You can help them by leaving a gap under your fence so they can travel between gardens.";
  add("paper-notes-listening", "lesson-first-notes-from-listening-then-using-them", "Notes from listening", "Make notes under headings while an adult reads a short talk, then use them to write.", (who, h) => ({
    pupil: `${h.sheetHead("Notes from listening", who)}<p>Your adult will read a short talk twice. The first time, just listen. The second time, write <b>key words</b> or draw tiny pictures under each heading.</p>
      <p><b>The talk is about:</b> ${blank(12)}</p>
      <div class="pp-cols pp-grow">${[["🏡", "Where they live"], ["🍽️", "What they eat"], ["❄️", "What they do in winter"], ["🤝", "How we can help"]].map(([e, x]) => box(`${e} ${x}`, lines(2))).join("")}</div>
      <p><b>Key words are short.</b> Tick the best notes for <i>What they eat</i>:</p><p>${tick(["beetles, worms", "they eat many different things every night", "slugs"])}</p>
      ${box("Now use your notes: write three sentences, in order, for someone who didn't hear the talk.", ruled(h, 3))}`,
    answers: `${h.brandHead("For the adult: Notes from listening", "Read this aloud twice: once to listen, once for notes.")}
      <p class="pp-passage">${HEDGEHOGS}</p>
      <ul class="ws-answers"><li><b>About:</b> hedgehogs</li><li><b>Where:</b> gardens, parks, woods</li><li><b>Eat:</b> beetles, worms, slugs, caterpillars</li>
        <li><b>Winter:</b> hibernate in a nest of leaves</li><li><b>Help:</b> a gap under the fence</li><li><b>Tick the key words:</b> "beetles, worms" and "slugs"</li></ul>
      <p>Look for key words, not whole sentences, and three sentences that follow a sensible order and make sense to a new reader.</p>`
  }), { needsAdult: true });

  add("paper-fact-opinion-first", "lesson-first-fact-and-opinion-in-what-i-read", "Fact or opinion? Penguins", "Read a short text, sort facts from opinions, and write one of each.", (who, h) => {
    const items = [["Penguins are birds.", "fact"], ["Penguins cannot fly.", "fact"], ["Penguins are the cutest animals in the world.", "opinion"],
      ["Penguins use their wings to swim.", "fact"], ["Watching penguins is the best thing to do at the zoo.", "opinion"], ["I think penguins look funny when they walk.", "opinion"]];
    return {
      pupil: `${h.sheetHead("Fact or opinion? Penguins", who)}
        <div class="pp-key2"><div><b>🔍 Fact</b><p>can be checked in a book</p></div><div><b>💭 Opinion</b><p>is what someone thinks</p></div></div>
        <p><b>1.</b> Read each penguin's sentence. Is it a fact or an opinion? Colour <b>F</b> or <b>O</b>.</p>
        <div class="pp-penguins">${items.map(([t]) => `<div><span class="pp-emoji" aria-hidden="true">🐧</span><p>${t}</p><p class="pp-fo"><span>F</span><span>O</span></p></div>`).join("")}</div>
        <p><b>2.</b> Underline the words that give away an opinion, like <i>I think</i>.</p>
        <p><b>3.</b> Draw an animal you know. Write a fact and an opinion about it.</p>
        <div class="pp-animal pp-grow"><div class="pp-draw"></div><div><p><b>🔍 Fact:</b></p>${ruled(h, 1)}<p><b>💭 Opinion:</b></p>${ruled(h, 1)}</div></div>`,
      answers: answersPage(h, "Fact or opinion? Penguins", items.map(([t, k]) => `${t} <b>${k}</b>`).concat(["Opinion words: cutest, best, I think, funny",
        "Any fact that could be checked in a book, and any opinion"]), "Ask how they know: a fact can be checked; an opinion is what someone thinks.")
    };
  });

  add("paper-inform-persuade-first", "lesson-first-writing-to-share-information-or-an-opinion", "Inform or persuade", "Sort sentences that tell from sentences that persuade, then write a fact file and make a poster.", (who, h) => {
    const cards = [["Dogs have four legs.", "inform"], ["Everyone should have a dog!", "persuade"], ["A puppy needs food and water.", "inform"],
      ["Dogs are the best pets ever.", "persuade"]];
    return {
      pupil: `${h.sheetHead("Inform or persuade", who)}
        <div class="pp-key2"><div><b>📘 Inform</b><p>tells you facts</p></div><div><b>📣 Persuade</b><p>makes you want to agree</p></div></div>
        <p><b>1.</b> Read each sentence. Does it <b>inform</b> or <b>persuade</b>? Tick one.</p>
        <table class="pp-table pp-tf"><tr><th>Sentence</th><th class="pp-c">📘 Inform</th><th class="pp-c">📣 Persuade</th></tr>
          ${cards.map(([t]) => `<tr><td>${t}</td><td class="pp-c">☐</td><td class="pp-c">☐</td></tr>`).join("")}</table>
        <p><b>2.</b> <b>Inform:</b> choose a topic (a pet, a game, a place). Draw it, then write three facts.</p>
        <div class="pp-animal pp-grow"><div class="pp-draw"></div><div><p><b>My topic:</b> ${blank(9)}</p><p><b>Fact 1:</b> It has…</p>${ruled(h, 1)}<p><b>Fact 2:</b> It can…</p>${ruled(h, 1)}<p><b>Fact 3:</b></p>${ruled(h, 1)}</div></div>
        ${box("3. Persuade: make a poster. Use \"You should… because…\" and a persuading word.", `<p class="pp-bank">best · you will love · don't miss · everyone · amazing</p><div class="pp-draw pp-short"></div>`)}`,
      answers: lookForPage(h, "Inform or persuade", ["Sorting: inform, persuade, inform, persuade (persuading sentences say what to think or do, with words such as should, best, everyone and you will love)",
        "Facts chosen and organised clearly, not a mixed list of facts and opinions", "Words suited to the job: plain and clear to inform, strong and personal to persuade",
        "At least one attempt to persuade the reader, with a reason (you should… because…)"])
    };
  });

  add("paper-recommend-it", "lesson-second-choosing-texts-and-authors-and-writing-my-own-choice", "Recommend it", "A review with evidence, a note on sources, and a plan for a text of your own with its audience and form.", (who, h) => ({
    pupil: `${h.sheetHead("Recommend it", who)}
      <div class="pp-cols">${box("Title and author", lines(1))}${box("I read, watched or listened to it for…", tick(["enjoyment", "information"]))}</div>
      ${box("What the author does well, with an example from the text", lines(3))}
      ${box("Who would enjoy it, and why?", lines(2))}
      ${box("For information, I'd use this source because… (is it up to date? who made it?)", lines(2))}
      <h2 class="ws-sub">Plan a text of your own</h2>
      <div class="pp-cols">${box("Purpose (to entertain, inform, persuade, explain)", lines(1))}${box("Audience", lines(1))}</div>
      ${box("Form and style (a review, blog, comic, instructions…), and why it suits the audience", lines(2))}`,
    answers: lookForPage(h, "Recommend it", ["Preferences explained with supporting detail: an example of what the author does", "A reader who'd enjoy it, with a reason",
      "Thinking about how useful and reliable a source is", "A genre, form, structure and style that suit the purpose and audience, with a reason"])
  }));

  add("paper-discussion", "lesson-second-group-discussion-building-on-others-ideas", "Discussion: building on ideas", "Plan points for a discussion, use the starters, and note the techniques a speaker uses.", (who, h) => ({
    pupil: `${h.sheetHead("Discussion: building on ideas", who)}
      ${box("The question we're discussing", lines(1))}
      <div class="pp-cols">${box("My view and two reasons", lines(3))}${box("A view someone else might have", lines(3))}</div>
      ${box("Starters to use (tick each one you use)", tick(["I agree with… because…", "Building on what you said…", "Can you explain what you mean by…?", "I see it differently because…", "So what we're saying is…"]))}
      ${box("Something someone else said that changed or added to my thinking", lines(2))}
      ${box("Listening to a speaker: techniques they used to influence me", tick(["emphasis on key words", "changing pace", "tone of voice", "a rhetorical question", "strong vocabulary"]))}`,
    answers: `${h.brandHead("What to look for: Discussion", "For the adult, while you discuss.")}
      <table class="pp-table"><tr><th></th><th>Not yet</th><th>Some of the time</th><th>Yes</th></tr>
        ${["Contributes relevant ideas, information and opinions", "Shows respect for others' views and offers their own", "Builds on others' contributions (asks, clarifies, supports)",
          "Uses vocabulary, eye contact, body language, emphasis, pace and tone", "Spots techniques used to engage or influence a listener"].map(t => `<tr><td>${t}</td><td class="pp-c">☐</td><td class="pp-c">☐</td><td class="pp-c">☐</td></tr>`).join("")}</table>
      <p>The strongest evidence is a pupil changing or adding to their view because of what someone else said.</p>`
  }));

  const PLASTIC = "Every year, millions of tonnes of plastic end up in the sea. Some comes from rubbish dropped on beaches, and some is washed down rivers from towns. Sea animals can mistake plastic bags for jellyfish and eat them. Tiny pieces, called microplastics, have been found in fish that people eat. Scientists say that using less single-use plastic, such as straws and bags, and recycling more, would help. Some towns now hold beach clean-ups every month. This information comes from a radio programme about the ocean.";
  add("paper-notes-own-words", "lesson-second-notes-from-listening-in-my-own-words", "Notes in my own words", "Notes in your own words under your own headings while an adult reads, then a paragraph with its source.", (who, h) => ({
    pupil: `${h.sheetHead("Notes in my own words", who)}<p>Your adult will read a short talk twice. First listen for the <b>purpose</b> and <b>main ideas</b>. Then make notes in <b>your own words</b> under headings you choose.</p>
      <p><b>Purpose of the talk:</b> ${blank(16)}</p>
      <div class="pp-cols">${[1, 2, 3, 4].map(n => box(`Heading ${n}: ${blank(8)}`, lines(2))).join("")}</div>
      ${box("Use your notes: write a short paragraph explaining this to a younger pupil.", lines(4))}
      <p><b>Source:</b> where did this information come from? ${blank(14)}</p>`,
    answers: `${h.brandHead("For the adult: Notes in my own words", "Read this aloud twice: once to listen, once for notes.")}
      <p class="pp-passage">${PLASTIC}</p>
      <ul class="ws-answers"><li><b>Purpose:</b> to inform listeners about plastic in the sea and how to help</li>
        <li><b>Main ideas:</b> where the plastic comes from; how it harms sea animals; microplastics in fish; what helps (less single-use plastic, recycling, clean-ups)</li>
        <li><b>Source:</b> a radio programme about the ocean</li></ul>
      <p>Look for notes in the pupil's own words (not copied phrases), sensible headings, a paragraph that suits a younger reader, and the source credited.</p>`
  }), { needsAdult: true });

  const ADVERT = "Are you tired of boring breakfasts? Try new Sunny Crunch! Sunny Crunch is made with oats and dried fruit, and each bowl has 5 grams of fibre. It's the tastiest cereal you'll ever eat! Kids everywhere love it. Ask for Sunny Crunch at your local shop today: you won't be disappointed!";
  add("paper-what-i-heard", "lesson-second-questions-fact-and-opinion-in-what-i-hear", "What I heard", "Questions on a radio advert read aloud: literal, inferential and evaluative, fact and opinion, and how it tries to influence.", (who, h) => ({
    pupil: `${h.sheetHead("What I heard", who)}<p>Your adult will read a radio advert aloud. Listen carefully. You can hear it twice.</p>
      <p><b>1. Literal</b> (it says so): What is the cereal made with?</p>${lines(1)}
      <p><b>2. Inferential</b> (clues tell you): Who do you think the advert is aimed at? How can you tell?</p>${lines(1)}
      <p><b>3. Evaluative</b> (what do you think?): Would this advert make you want to buy Sunny Crunch? Why?</p>${lines(2)}
      <p><b>4.</b> Write one <b>fact</b> and one <b>opinion</b> from the advert.</p>${lines(2)}
      <p><b>5.</b> How does the advert try to influence you? ${tick(["a question to start", "strong words like tastiest", "saying everyone loves it", "telling you what to do"])}</p>
      <p><b>6.</b> How useful is the advert if you want to know whether the cereal is healthy? Why?</p>${lines(2)}
      <p><b>7.</b> Write your own questions about the advert: one literal, one inferential and one evaluative.</p>${lines(3)}`,
    answers: `${h.brandHead("For the adult: What I heard", "Read this aloud, like a radio advert. Read it again if asked.")}
      <p class="pp-passage">${ADVERT}</p>
      <ol class="ws-answers"><li>Oats and dried fruit</li><li>Children and families: \"kids everywhere\", \"boring breakfasts\", a fun name</li><li>Any answer with a reason</li>
        <li>Fact: made with oats and dried fruit, or 5 grams of fibre. Opinion: the tastiest cereal, kids everywhere love it, you won't be disappointed</li>
        <li>All four: a question, strong words, saying everyone loves it, telling you to buy it</li>
        <li>Not very useful on its own: it's trying to sell, so it chooses what to tell you. Check the label or another source.</li>
        <li>Three questions of the right kinds</li></ol>`
  }), { needsAdult: true });

  const HAMSTER = "Hamsters are small animals that make good pets. They sleep in the day and are busy at night, so their cage should be somewhere quiet. A hamster needs a big cage with deep bedding to dig in, a wheel to run on and a place to hide. Give your hamster fresh water every day and a small amount of hamster food. They also like small pieces of carrot or apple. Never give a hamster chocolate or sweets. Clean the cage once a week, and handle your hamster gently, close to the floor, in case it jumps.";
  add("paper-layout-page", "lesson-second-layout-and-presentation-to-engage-a-reader", "Design a page", "Turn a plain text into a leaflet page for a younger reader: headings, bullet points, pictures and captions, then explain the choices.", (who, h) => ({
    pupil: `${h.sheetHead("Design a page", who)}<p>This information is all in one block, so it's hard to read. Your reader is a child aged 7 who is getting a hamster.</p>
      <p class="pp-passage">${HAMSTER}</p>
      <p><b>1.</b> Underline the most important ideas. Which ones belong together? Group them, for example <i>home</i>, <i>food</i>, <i>care</i>.</p>
      <p><b>2.</b> Design the page in the box. Sketch where everything goes and write the words for your headings and bullet points.</p>
      <div class="pp-draw" style="height:78mm"></div>
      <p><b>I used:</b> ${tick(["a heading", "sub-headings", "bullet points", "a picture", "a caption", "a font or colour to make something stand out"])}</p>
      <p><b>3.</b> Choose one thing you used. Why does it help your reader?</p>${lines(2)}`,
    answers: lookForPage(h, "Design a page", [
      "The main ideas picked out and grouped (home, food, care and handling), not every sentence copied",
      "Features chosen for a purpose: a heading that says what the page is about, sub-headings for each group, bullet points for lists such as foods",
      "Pictures with captions that add information, not just decoration",
      "Something important made to stand out, such as never giving chocolate or sweets",
      "A reason for a choice that is about the 7-year-old reader: finding things quickly, seeing what matters most, wanting to read on"],
      "A version made on a computer or tablet counts just as much. Ask which choice helps the reader most, and whether there's a better way to show one idea.")
  }));

  /* ===================== England: sheets for the rest of the national curriculum (October 2026) ===================== */
  // The texts and poems on these sheets are written for PopSpell.

  const dotGrid = (cols, rows, s = 22) => svg(cols * s + 10, rows * s + 10, Array.from({ length: (cols + 1) * (rows + 1) }, (_, i) =>
    `<circle cx="${5 + (i % (cols + 1)) * s}" cy="${5 + Math.floor(i / (cols + 1)) * s}" r="1.8" fill="#8a9ab4"/>`).join(""), "pp-wide");

  add("paper-draw-shapes", "lesson-england-lines-and-shapes-parallel-perpendicular-and-quadrilaterals-years-3-and-4", "Draw and make shapes", "Draw shapes on a dotty grid, mark parallel sides and right angles, and make 3D shapes and draw them from different sides.", (who, h) => ({
    pupil: `${h.sheetHead("Draw and make shapes", who)}
      <p><b>1.</b> Use a ruler to draw a <b>square</b>, a <b>rectangle</b>, a <b>trapezium</b> and a <b>right-angled triangle</b> on the grid. Label each one.</p>${dotGrid(30, 9)}
      <p><b>2.</b> On your shapes, mark each <b>right angle</b> with a small square, and each pair of <b>parallel</b> sides with matching arrows.</p>
      <p><b>3.</b> Make a cube and a square-based pyramid from straws, cubes or modelling clay. Draw each one from the side and from the top.</p>
      <div class="pp-cols">${box("Cube", `<div class="pp-draw pp-short"></div>`)}${box("Square-based pyramid", `<div class="pp-draw pp-short"></div>`)}</div>
      <p><b>4.</b> Turn your cube onto another face. Is it still a cube? How do you know?</p>${ruled(h, 1)}`,
    answers: lookForPage(h, "Draw and make shapes", ["Straight sides drawn with a ruler, joining dots, and each shape correctly named",
      "Right angles marked on the square, rectangle and right-angled triangle; parallel sides marked on the square, rectangle and trapezium (the trapezium has one pair)",
      "3D shapes made with the right number of faces, edges and corners; drawings that show the square top of the cube and the triangle side of the pyramid",
      "4: Yes. Turning a shape doesn't change its faces, edges or corners."])
  }));

  add("paper-draw-accurately", "lesson-england-angles-rectangles-and-accurate-drawing-years-5-and-6", "Draw it accurately", "Draw rectangles, triangles and angles to exact lengths and angles with a ruler and protractor, and use angle facts.", (who, h) => ({
    pupil: `${h.sheetHead("Draw it accurately", who)}<p>You need a sharp pencil, a ruler and a protractor.</p>
      <p><b>1.</b> Draw a rectangle 7 cm long and 4 cm wide. Measure the diagonal: ${blank(4)} cm</p><div class="pp-draw"></div>
      <p><b>2.</b> Draw a line 6 cm long. At one end draw an angle of 50°, and at the other end an angle of 60°. Join the lines to make a triangle. Measure the third angle: ${blank(3)}°</p><div class="pp-draw"></div>
      <p><b>3.</b> Without measuring: what should the third angle be? Why?</p>${lines(1)}
      <p><b>4.</b> Draw a straight line and an angle of 135° on it. What is the angle on the other side of the line? ${blank(3)}° How do you know?</p>${lines(1)}`,
    answers: answersPage(h, "Draw it accurately", ["Diagonal about 8.1 cm (within 2 mm is fine)", "Third angle 70° (within 2°)", "180° − 50° − 60° = 70°, because the angles in a triangle add to 180°", "45°, because angles on a straight line add to 180°"],
      "Check the drawing as well as the answer: lengths within 2 mm and angles within 2°. Watch for reading the wrong scale on the protractor (130° instead of 50°).")
  }));

  add("paper-cut-draw-digits", "lesson-england-getting-ready-to-write-cutting-drawing-and-forming-digits-reception-and-year-1", "Cut, draw and write numbers", "Cut along straight, zigzag and curved lines, trace pictures carefully, then form the digits 0 to 9.", (who, h) => {
    const cut = (d, label) => `<p>${label}</p>${svg(640, 50, `<path d="${d}" fill="none" stroke="#333" stroke-width="2.5" stroke-dasharray="8 6"/><text x="0" y="34" font-size="26">✂</text>`, "pp-wide")}`;
    return {
      pupil: `${h.sheetHead("Cut, draw and write numbers", who)}
        <p><b>1.</b> Cut along each dotted line. Turn the paper, not the scissors.</p>
        ${cut("M40,25 L630,25", "A straight line")}${cut("M40,40 L100,10 L160,40 L220,10 L280,40 L340,10 L400,40 L460,10 L520,40 L580,10 L630,40", "A zigzag")}
        ${cut("M40,25 C120,-5 200,55 280,25 S440,-5 520,25 S600,45 630,25", "A wavy line")}
        <p><b>2.</b> Trace over the dotted lines slowly and carefully.</p>
        ${svg(640, 110, `<circle cx="70" cy="55" r="40" fill="none" stroke="#8a9ab4" stroke-width="3" stroke-dasharray="3 6"/>
          <path d="M180,95 L180,50 L230,15 L280,50 L280,95 Z M215,95 L215,68 L245,68 L245,95" fill="none" stroke="#8a9ab4" stroke-width="3" stroke-dasharray="3 6"/>
          <path d="M360,90 Q400,10 440,90 Q480,10 520,90 Q560,10 600,90" fill="none" stroke="#8a9ab4" stroke-width="3" stroke-dasharray="3 6"/>`, "pp-wide")}
        <p><b>3.</b> Write each number. Start at the dot your adult shows you.</p>
        ${[[0, 1], [2, 3], [4, 5], [6, 7], [8, 9]].map(([a, b]) => h.handwritingRow(`${a} ${a}  ${b} ${b}`, ["model", "grey", "dots", "blank"])).join("")}`,
      answers: lookForPage(h, "Cut, draw and write numbers", ["Holds scissors with thumb on top, and turns the paper, not the scissors, to follow the line",
        "Cuts close to the line on the straight and zigzag lines; the curve is harder, so look for steady progress",
        "Traces slowly, staying on the line, with a comfortable pencil grip",
        "Digits started in the right place and formed the right way: watch for 2, 5, 6, 9 and 3 written backwards, which is common at this age"],
        "This sheet is about control and care, not speed. Little and often works best for cutting and drawing.")
    };
  });

  add("paper-longer-words", "lesson-england-reading-longer-words-and-checking-it-makes-sense-years-1-and-2", "Longer words", "Read two-syllable words part by part, then spot and fix the word that doesn't make sense.", (who, h) => {
    const words = [["rab", "bit", "🐰"], ["gar", "den", "🌻"], ["sand", "wich", "🥪"], ["pic", "nic", "🧺"], ["chick", "en", "🐔"], ["rock", "et", "🚀"], ["sun", "set", "🌅"], ["pump", "kin", "🎃"], ["kit", "ten", "🐱"], ["thun", "der", "⛈️"]];
    const sentences = [["I put my socks on my hands.", "feet", "🧦"], ["The fish swam in the tree.", "pond (or sea, river)", "🐟"], ["We ate our soup with a fork.", "spoon", "🥣"], ["The sun came up at night.", "morning", "🌞"]];
    return {
      pupil: `${h.sheetHead("Longer words", who)}
        <p><b>1.</b> Read each part, then put them together and read the whole word. Tick the box when you can read it.</p>
        <div class="pp-wordcards">${words.map(([a, b, pic]) => `<div><span class="pp-emoji" aria-hidden="true">${pic}</span><p><span class="pp-part">${a}</span><span class="pp-part">${b}</span></p><p class="pp-whole">${a}${b} ☐</p></div>`).join("")}</div>
        <p><b>2.</b> Silly sentences! One word in each sentence doesn't make sense. Circle it, then write a better word.</p>
        <div class="pp-silly">${sentences.map(([s, , pic], i) => `<div><span class="pp-emoji" aria-hidden="true">${pic}</span><p>${s}</p><p>Better word: ${blank(6)}</p></div>`).join("")}</div>
        <p><b>3.</b> Write your own silly sentence for a friend to fix!</p><div class="pp-grow pp-lines-box">${ruled(h, 2)}</div>`,
      answers: answersPage(h, "Longer words", sentences.map(([s, a], i) => `${String.fromCharCode(97 + i)}. ${s} → ${a}`).concat(["3. Stop, go back and reread; check the sounds in the word; ask: does that make sense?"]),
        "In part 1, listen for blending each part with the sounds they know, not guessing from the first letters. Note any part that's hard to read.")
    };
  });

  const GOATS = "Once upon a time, three billy goats lived on a hillside: a little goat, a middle-sized goat and a great big goat. Across the river the grass was green and sweet, but under the bridge lived a grumpy troll. Trip, trap went the little goat over the bridge. \"Who's that trip-trapping over my bridge?\" roared the troll. \"I'm going to gobble you up!\" \"Please don't eat me,\" said the little goat. \"Wait for my brother. He's much bigger.\" So the troll let him go. Next came the middle-sized goat, and the same thing happened. Then the great big goat came over the bridge. \"Who's that trip-trapping over my bridge?\" roared the troll. \"It's me!\" said the great big goat, and he tossed the troll into the river. The three goats ate the sweet green grass, and they lived happily ever after.";
  // The story in short picture panels a five- or six-year-old can read with an adult, rather than one long paragraph
  const GOAT_PANELS = [["🐐", "Three goats want the sweet green grass over the river."], ["🌉 👹", "A grumpy troll lives under the bridge."],
    ["🐐 👹", "\"Who's that trip-trapping over my bridge?\" roars the troll."], ["🐐 💦", "The great big goat tosses the troll into the river!"]];
  add("paper-traditional-tale", "lesson-england-traditional-tales-retelling-and-story-language-years-1-and-2", "Three Billy Goats Gruff", "Read the tale in picture panels, order the goats, match who said what, draw the troll and retell the story.", (who, h) => ({
    pupil: `${h.sheetHead("The Three Billy Goats Gruff", who)}
      <p>Read the story with your adult. Point to each word as you read.</p>
      <div class="pp-strip">${GOAT_PANELS.map(([pic, text]) => `<div class="pp-panel"><span class="pp-emoji" aria-hidden="true">${pic}</span><p>${text}</p></div>`).join("")}</div>
      <p><b>1.</b> Who comes over the bridge first, next and last? Write <b>1</b>, <b>2</b> or <b>3</b> in each box.</p>
      <div class="pp-cards3">${[["l", "great big goat"], ["s", "little goat"], ["m", "middle-sized goat"]].map(([size, name]) =>
        `<div><i class="pp-goat pp-goat-${size}" aria-hidden="true">🐐</i><p>${name}</p><span class="pp-numbox"></span></div>`).join("")}</div>
      <p><b>2.</b> Who says it? Draw a line from the words to who says them.</p>
      <div class="pp-match"><div><p>"Who's that trip-trapping over my bridge?" <i class="pp-dot-end"></i></p><p>"Wait for my brother. He's much bigger." <i class="pp-dot-end"></i></p></div>
        <div><p><i class="pp-dot-start"></i> 👹 the troll</p><p><i class="pp-dot-start"></i> 🐐 the little goat</p></div></div>
      <p><b>3.</b> Draw the troll. Write a word that tells us what he is like.</p>
      <div class="pp-draw pp-troll pp-grow"></div><p>The troll is ${blank(8)}.</p>
      <p><b>4.</b> Tell the whole story to your adult. Use <b>first</b>, <b>next</b>, <b>then</b> and <b>in the end</b>.</p>`,
    answers: answersPage(h, "Three Billy Goats Gruff", ["1. Little goat 1, middle-sized goat 2, great big goat 3",
      "2. The troll: \"Who's that trip-trapping over my bridge?\" The little goat: \"Wait for my brother. He's much bigger.\"",
      "3. Any describing word that fits: grumpy, mean, hungry, big, scary", "4. A retelling in order, with the repeated line and time words"],
      `Read the fuller version to the child first if you like: ${GOATS} Ask why the troll lets the first two goats go (each says a bigger brother is coming).`)
  }));

  const COLOSSAL = "The giant was colossal: his head brushed the clouds, and his boots were the size of houses. A timid mouse peeped out from a crack in the wall, too frightened to move. The giant's gleaming sword flashed in the sunlight. When he sneezed, the mouse scurried away as fast as its legs could carry it, and hid. By the evening, the giant was exhausted. He lay down and fell asleep before the sun had even set.";
  add("paper-word-meanings", "lesson-england-words-and-what-they-mean-years-1-to-6", "Word detective", "Work out word meanings from clues in the text, check them in a dictionary, and choose favourite words and phrases.", (who, h) => ({
    pupil: `${h.sheetHead("Word detective", who)}<p>🔍 Read the story. Be a word detective: use the clues to find out what the hard words mean.</p>
      <p class="pp-passage">${COLOSSAL}</p>
      <div class="pp-detective pp-grow">${["colossal", "timid", "gleaming", "scurried", "exhausted"].map(w => `<div class="pp-case"><b class="pp-case-word">${w}</b><div><p>🔎 A clue in the story:</p>${ruled(h, 1)}</div><div><p>💭 I think it means:</p>${ruled(h, 1)}</div><div><p>📖 The dictionary says:</p>${ruled(h, 1)}</div></div>`).join("")}</div>
      <p><b>2.</b> Which word is like a word you already know? (<i>gleaming</i> is like <i>gleam</i>.) ${blank(8)}</p>
      <p><b>3.</b> Copy your favourite word or phrase from the story. Why do you like it?</p>${ruled(h, 1)}`,
    answers: answersPage(h, "Word detective", ["colossal: enormous (clue: head brushed the clouds, boots the size of houses)", "timid: shy and easily frightened (clue: too frightened to move)",
      "gleaming: shining brightly (clue: flashed in the sunlight)", "scurried: ran quickly with short steps (clue: as fast as its legs could carry it)", "exhausted: very tired (clue: fell asleep before the sun set)"],
      "Accept any meaning that fits the clue. Look for the pupil using the words around the new word, and checking the dictionary rather than guessing.")
  }));

  const PUDDLES = ["Splish goes the puddle when I jump in,", "splash goes the water right up to my chin.", "Drip go the leaves when the rain comes down,", "drop go the drops on the roofs of the town.", "Swish goes the wind and it rattles the door,", "and I'm out in my wellies to jump in some more!"];
  add("paper-poems-y2", "lesson-england-poems-to-learn-say-and-write-year-2", "Poems", "Learn a short poem by heart and say it with expression, then write a poem with the same pattern.", (who, h) => ({
    pupil: `${h.sheetHead("Poems", who)}
      <p><b>1.</b> Learn the poem two lines at a time. Colour a star when you can say a pair without looking.</p>
      <div class="pp-poem">${[0, 2, 4].map(i => `<div class="pp-poem-pair"><span class="pp-star" aria-hidden="true">☆</span><p>${PUDDLES[i]}<br>${PUDDLES[i + 1]}</p><span class="pp-poem-pic" aria-hidden="true">${["💦", "🍃", "💨"][i / 2]}</span></div>`).join("")}</div>
      <p><b>2.</b> Say the poem to your adult. Underline the words you will say <b>loudly</b>, like splash.</p>
      <p><b>3.</b> Write your own poem with the same pattern: a sound word, then what happens.</p>
      <p class="hint">For example: <i>Crunch goes the snow when I…</i></p>
      <div class="pp-grow pp-poem-own"><div class="pp-draw"></div><div class="pp-lines-box">${ruled(h, 3)}</div></div>`,
    answers: lookForPage(h, "Poems", ["Says the poem from memory, in order, with the rhymes landing at the end of each pair of lines",
      "Changes their voice to show meaning: louder for splash and rattles, a bouncy rhythm", "Their own poem keeps the pattern (sound word, sound word, what happens) and tries to rhyme in pairs",
      "Reads their own poem aloud with expression"], "Learning by heart is little and often: two lines a day works well.")
  }));

  const STORM_POEM = ["The fishing boat left at the break of the day,", "with Jen at the wheel and the gulls on the way.", "But the sky turned to slate and the waves grew so high", "that the mast seemed to scrape at the cracks in the sky.", "She held the wheel tight as the harbour came near,", "and the lighthouse blinked once, as if to say: here."];
  const FREE_POEM = ["Fog.", "The street has gone.", "Lamp posts float like matches", "somebody forgot to strike.", "A dog barks", "from nowhere."];
  add("paper-poetry-perform", "lesson-england-poetry-forms-and-performing-poems-years-3-to-6", "Perform a poem", "Compare a narrative poem and a free verse poem, learn one by heart, plan a performance and perform it.", (who, h) => ({
    pupil: `${h.sheetHead("Perform a poem", who)}
      <div class="pp-cols">${box("Poem A", `<p class="pp-passage">${STORM_POEM.join("<br>")}</p>`)}${box("Poem B", `<p class="pp-passage">${FREE_POEM.join("<br>")}</p>`)}</div>
      <p><b>1.</b> Which poem tells a story (a <b>narrative poem</b>)? ${blank(4)} Which is <b>free verse</b>, with no rhyme or regular pattern? ${blank(4)}</p>
      <p><b>2.</b> How can you tell? Give one clue for each.</p>${lines(2)}
      <p><b>3.</b> Choose one poem to learn by heart. Mark it up for performance: <b>/</b> for a pause, <b>↑</b> louder, <b>↓</b> quieter, and a note for any movement.</p>
      <p><b>4.</b> Perform it. Then perform a piece of your own writing. ${tick(["I knew it by heart", "my voice showed the meaning", "I paused in the right places", "I looked at my audience"])}</p>`,
    answers: `${h.brandHead("What to look for: Perform a poem", "For the adult, while you watch.")}
      <ol class="ws-answers"><li>A is narrative; B is free verse</li><li>A has characters and events, and rhyming couplets; B has no rhyme and no regular rhythm, and uses short lines and an image</li></ol>
      <table class="pp-table"><tr><th>While they perform</th><th>Not yet</th><th>Some of the time</th><th>Yes</th></tr>
        ${["Knows it by heart", "Tone suits the poem (tense for A, quiet and strange for B)", "Volume changes for effect", "Pauses where the meaning needs it", "Movement or gesture that helps, not distracts", "Looks at the audience", "Performs their own writing with the same care"].map(t => `<tr><td>${t}</td><td class="pp-c">☐</td><td class="pp-c">☐</td><td class="pp-c">☐</td></tr>`).join("")}</table>`
  }));

  add("paper-talk-about-writing", "lesson-england-talking-about-my-writing-saying-it-reading-it-aloud-and-improving-it-years-1-and-2", "Say it, write it, read it", "Say each sentence before writing it, read the writing aloud, then talk about it with an adult and make one change.", (who, h) => ({
    pupil: `${h.sheetHead("Say it, write it, read it", who)}<p>Write three sentences about something you did. Draw a picture to go with each one.</p>
      <div class="pp-say3 pp-grow">${[1, 2, 3].map(n => `<div class="pp-say"><span class="pp-sb-n">${n}</span><p class="pp-say-step">🗣️ Say it out loud first ☐</p><div class="pp-draw"></div>${ruled(h, 1)}</div>`).join("")}</div>
      <p><b>📖 Read it aloud</b> to your adult, clearly, so they can hear every word. ☐</p>
      <div class="pp-cols">${box("⭐ Something good", ruled(h, 1))}${box("🔧 Something to change", ruled(h, 1))}</div>
      <p><b>Make your change.</b> Write the new sentence here:</p>${ruled(h, 1)}`,
    answers: lookForPage(h, "Say it, write it, read it", ["Says the whole sentence aloud before writing, and writes the same sentence (not a shorter one)",
      "Rereads to check it makes sense", "Reads aloud clearly enough to be heard, with intonation that shows the meaning",
      "Takes part in talking about it, and makes a real change: a better word, a missing word, a capital letter or full stop"],
      "Keep the talk positive: one star and one wish. The change matters more than the amount written.")
  }));

  const MOON = "Long ago, the Moon was a round, silver plate that the Sky Mother used at her table. Every night she filled it with starlight for her children. But one winter, Raven grew hungry and jealous. Each night he flew up and took one small bite of the silver plate, until only a thin curve was left. The Sky Mother was sad, but she did not shout. Instead, she began to mend the plate, one piece each night, until it was round again. Raven was ashamed, but hunger is a hard thing, and so he took his bites again. And that is why, to this day, the Moon grows thin and then grows round, month after month.";
  add("paper-myth", "lesson-england-myths-legends-and-themes-across-books-years-3-to-6", "Myths and themes", "Read an original myth, retell it, spot the conventions of myths, and compare its theme with another book.", (who, h) => ({
    pupil: `${h.sheetHead("Myths and themes: Why the Moon changes shape", who)}<p class="pp-passage">${MOON}</p>
      <p><b>1.</b> Retell the myth in three sentences.</p>${lines(3)}
      <p><b>2.</b> Tick the conventions of a myth you can find: ${tick(["long ago", "gods or magical beings", "an animal that acts like a person", "it explains something in nature", "a lesson about how to behave"])}</p>
      <p><b>3.</b> What is the <b>theme</b>? ${tick(["greed", "forgiveness", "patience", "jealousy"])} Give evidence from the text.</p>${lines(2)}
      <p><b>4.</b> Name another book or story with the same theme. How is it similar, and how is it different?</p>${lines(3)}`,
    answers: lookForPage(h, "Myths and themes", ["1. Raven bites the Moon until it's thin; the Sky Mother mends it; Raven bites it again, which is why the Moon changes shape",
      "2. All five can be found", "3. More than one theme fits: greed or jealousy (Raven), forgiveness or patience (the Sky Mother). Look for a quotation or detail as evidence",
      "4. A real comparison: a shared theme named, with one similarity and one difference in how the stories show it"],
      "Myths explain the world or show how to behave; legends are about heroes who may once have lived. Ask the pupil which this is, and why.")
  }));

  const LIGHTHOUSE = ["Old Morag had kept the lighthouse for forty years. Every evening she climbed the hundred and twelve steps, lit the great lamp, and watched its beam sweep across the dark water.",
    "One stormy night, the lamp flickered and died. Morag's heart thudded. Somewhere out there, the little ferry would be heading home. She searched the cupboard with trembling hands and found the old brass lantern her father had used.",
    "She carried it to the top window and swung it slowly, back and forth, back and forth, until her arms ached. At dawn, a horn sounded from the harbour. The ferry had come home safe."];
  add("paper-questions-reading", "lesson-england-asking-questions-and-checking-understanding-as-i-read-years-3-to-6", "Questions as I read", "Ask questions before, during and after reading, check understanding and word meanings, and discuss answers.", (who, h) => ({
    pupil: `${h.sheetHead("Questions as I read: The Lighthouse", who)}
      <p><b>Before you read.</b> The title is <i>The Lighthouse</i>. Write a question you hope it will answer.</p>${lines(1)}
      <p class="pp-passage">${LIGHTHOUSE[0]}</p><p><b>During.</b> Write a question you have now.</p>${lines(1)}
      <p class="pp-passage">${LIGHTHOUSE[1]}</p><p>What does <b>thudded</b> tell you about how Morag felt? How do you know?</p>${lines(1)}
      <p class="pp-passage">${LIGHTHOUSE[2]}</p>
      <p><b>After.</b> Was your first question answered? What are you still wondering?</p>${lines(2)}
      <p><b>Talk about it.</b> Take turns with your adult: each share one answer and one thing you're still wondering. ☐</p>`,
    answers: lookForPage(h, "Questions as I read", ["Questions that are genuine and help understanding (why, how, what if), not just checking facts", "Stops to check understanding, and rereads when something doesn't fit",
      "thudded: her heart was beating hard because she was frightened or worried; clue: the light failed and the ferry was out there",
      "Notices what's still unclear (why did the lamp fail? how did the ferry see the lantern?) and discusses it, taking turns and listening"],
      "Ask which question helped most, and why.")
  }));

  const HARBOUR = "The wind howled across the harbour. Boats tugged at their ropes like dogs on leads, and spray burst over the wall in great white fans. Finn pulled his hood tight and ran towards the last boat. \"Grandad!\" he shouted. \"The storm's getting worse!\" Grandad looked up from the tangled net. \"Then we'd better be quick,\" he said, and grinned.";
  add("paper-plan-rehearse", "lesson-england-planning-from-a-model-rehearsing-aloud-and-improving-years-3-and-4", "Learn from a model", "Discuss a model paragraph, plan a version of your own, rehearse it aloud, improve it and read it aloud.", (who, h) => ({
    pupil: `${h.sheetHead("Learn from a model", who)}<p class="pp-passage">${HARBOUR}</p>
      <p><b>1.</b> What did the writer do? ${tick(["a short opening sentence", "a simile (like dogs on leads)", "speech with speech marks", "a new line for a new speaker", "strong verbs (howled, tugged, burst)"])}</p>
      <p><b>2.</b> Plan your own paragraph about a different place in bad weather. Borrow two things from the model.</p>
      <div class="pp-cols">${box("Place and weather", lines(1))}${box("Two characters", lines(1))}${box("A simile", lines(1))}${box("What one of them says", lines(1))}</div>
      <p><b>3.</b> Say each sentence aloud before you write it. ☐ Then write your paragraph.</p>${lines(5)}
      <p><b>4.</b> Improve it: is it clear who <i>he</i> or <i>she</i> is every time? Change a pronoun to a name if it isn't. Then read it aloud to your adult. ☐</p>`,
    answers: lookForPage(h, "Learn from a model", ["1. All five are in the model", "A plan that borrows features from the model on purpose, not copying its words",
      "Sentences rehearsed aloud, then written as said, including dialogue punctuated correctly", "Pronouns clear, with a name used where 'he' or 'she' could mean two people",
      "Read aloud with intonation, so the speech sounds like speech"], "Ask which feature they borrowed and why it works.")
  }));

  const MESSY = "Last saturday, we go to the beach. The sun was shining and the sea sparkles. My brother and me builded a huge sandcastle, then a wave knock it down. We was very dissapointed, but we laughed anyway. By the time we got home, we had ate all the sandwiches and we have forgot the bucket!";
  add("paper-edit-proofread", "lesson-england-editing-and-proofreading-tense-the-perfect-form-and-effect-years-5-and-6", "Edit it", "Edit a paragraph for tense, the perfect form, spelling and punctuation, then judge and improve its effect.", (who, h) => ({
    pupil: `${h.sheetHead("Edit it", who)}<p class="pp-passage">${MESSY}</p>
      <p><b>1. Tense.</b> The paragraph is about the past. Underline every verb in the wrong tense.</p>
      <p><b>2. The perfect form.</b> Find the last sentence. Which verbs should show what <i>had</i> happened before they got home?</p>${lines(1)}
      <p><b>3. Proofread.</b> Circle the spelling, capital letter and grammar mistakes.</p>
      <p><b>4. Rewrite</b> the paragraph correctly.</p>${lines(5)}
      <p><b>5. Effect.</b> Is it interesting to read? Change or add one thing to make it better, and say why.</p>${lines(2)}`,
    answers: answersPage(h, "Edit it", ["Tense: go → went, sparkles → sparkled, builded → built, knock → knocked, was → were",
      "Perfect form: had ate → had eaten, have forgot → had forgotten", "Proofread: saturday → Saturday, me → I (my brother and I), dissapointed → disappointed",
      "Last Saturday, we went to the beach. The sun was shining and the sea sparkled. My brother and I built a huge sandcastle, then a wave knocked it down. We were very disappointed, but we laughed anyway. By the time we got home, we had eaten all the sandwiches and we had forgotten the bucket!",
      "5. Any change with a reason linked to the reader, for example a more precise verb or an expanded noun phrase"],
      "Ask the pupil to edit in passes (tense, then spelling and punctuation, then effect), and then edit a piece of their own writing the same way.")
  }));

  /* ===== England key stage 4 ===== */

  // Numbered questions (the Third level sections below have their own, qs), and each sheet's lesson
  const q4 = (items, from = 1) => items.map((q, i) => `<div class="pp-q"><p><b>${from + i}.</b> ${q}</p></div>`).join("");
  const KS4 = id => `lesson-england-${id}-years-10-and-11`;
  const HI = " <i>(higher)</i>";
  const read4 = t => `<p class="pp-passage" style="font-size:11pt">${t}</p>`;
  // A column vector
  const cv = (a, b) => `<span style="display:inline-block;vertical-align:middle;text-align:center;line-height:1.1;border-left:1.5px solid #222;border-right:1.5px solid #222;border-radius:7px;padding:0 5px">${a}<br>${b}</span>`;
  // A graph: a squared grid with axes and labels, x from x0 to x1 and y from y0 to y1 (sx and sy pixels a
  // unit, labelled every lx and ly, with grid lines every gx and gy), and draw(X, Y) adds lines and points in graph units
  const plot = (x0, x1, y0, y1, sx, sy, lx, ly, draw = () => "", names = ["x", "y"], gx = lx, gy = ly) => {
    const pad = 26, w = (x1 - x0) * sx + pad * 2, hgt = (y1 - y0) * sy + pad * 2;
    const X = x => +(pad + (x - x0) * sx).toFixed(1), Y = y => +(pad + (y1 - y) * sy).toFixed(1);
    let g = "";
    for (let x = x0; x <= x1; x += gx) g += `<line x1="${X(x)}" y1="${Y(y0)}" x2="${X(x)}" y2="${Y(y1)}" class="pp-grid"/>`;
    for (let y = y0; y <= y1; y += gy) g += `<line x1="${X(x0)}" y1="${Y(y)}" x2="${X(x1)}" y2="${Y(y)}" class="pp-grid"/>`;
    g += `<line x1="${X(x0)}" y1="${Y(0)}" x2="${X(x1) + 8}" y2="${Y(0)}" class="pp-axis"/><line x1="${X(0)}" y1="${Y(y0)}" x2="${X(0)}" y2="${Y(y1) - 8}" class="pp-axis"/>`;
    for (let x = x0; x <= x1; x += lx) if (x) g += `<text x="${X(x)}" y="${Y(0) + 14}" text-anchor="middle" class="pp-small">${x}</text>`;
    for (let y = y0; y <= y1; y += ly) if (y) g += `<text x="${X(0) - 4}" y="${Y(y) + 4}" text-anchor="end" class="pp-small">${y}</text>`;
    g += `<text x="${X(x1) + 10}" y="${Y(0) + 4}" class="pp-small">${names[0]}</text><text x="${X(0) + 4}" y="${Y(y1) - 10}" class="pp-small">${names[1]}</text>`;
    return svg(w + 30, hgt, g + draw(X, Y));
  };
  const curve = (X, Y, f, a, b, n = 60) => `<polyline points="${Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n).map(x => `${X(x)},${Y(f(x))}`).join(" ")}" class="pp-shape"/>`;
  const dotAt = (X, Y, x, y) => `<circle cx="${X(x)}" cy="${Y(y)}" r="3.5" class="pp-dot"/>`;
  // A small sketch of a graph shape, for matching
  const mini = (...parts) => {
    const P = (x, y) => `${(50 + x * 14).toFixed(1)},${(50 - y * 14).toFixed(1)}`;
    const line = ([f, a, b]) => `<polyline points="${Array.from({ length: 41 }, (_, i) => a + (b - a) * i / 40).map(x => [x, f(x)])
      .filter(([, y]) => Math.abs(y) <= 3.3).map(([x, y]) => P(x, y)).join(" ")}" class="pp-shape" style="stroke-width:2"/>`;
    return svg(100, 100, `<line x1="4" y1="50" x2="96" y2="50" class="pp-axis"/><line x1="50" y1="4" x2="50" y2="96" class="pp-axis"/>${parts.map(line).join("")}`);
  };
  const numLine = (a = -6, b = 6, s = 24) => svg((b - a) * s + 30, 34, `<line x1="15" y1="12" x2="${(b - a) * s + 15}" y2="12" class="pp-axis"/>${Array.from({ length: b - a + 1 }, (_, i) =>
    `<line x1="${15 + i * s}" y1="7" x2="${15 + i * s}" y2="17" class="pp-axis"/><text x="${15 + i * s}" y="31" text-anchor="middle" class="pp-small">${a + i}</text>`).join("")}`);

  add("paper-ks4-powers", KS4("powers-roots-indices-and-standard-form"), "Powers, roots and standard form", "Zero, negative and fractional indices, the laws of indices, standard form, and estimating roots.", (who, h) => ({
    pupil: `${h.sheetHead("Powers, roots and standard form", who)}
      ${q4([`Work out, without a calculator: &nbsp; 5⁰ = ${blank(2)} &nbsp; 3⁻² = ${blank(2)} &nbsp; 2⁻³ = ${blank(2)} &nbsp; 16<sup>½</sup> = ${blank(2)} &nbsp; 27<sup>⅓</sup> = ${blank(2)} &nbsp; 8<sup>⅔</sup> = ${blank(2)}${HI}`,
        `Simplify: &nbsp; a⁴ × a⁵ = ${blank(3)} &nbsp; b⁹ ÷ b³ = ${blank(3)} &nbsp; (c²)⁴ = ${blank(3)} &nbsp; (2d³)³ = ${blank(3)} &nbsp; 6e⁵ × 3e⁻² = ${blank(3)}`,
        `Write in standard form: &nbsp; 340 000 = ${blank(5)} &nbsp; 0.000 72 = ${blank(5)} &nbsp; 6 020 000 000 = ${blank(5)} &nbsp; 0.05 = ${blank(5)}`,
        `Write as ordinary numbers: &nbsp; 4.1 × 10³ = ${blank(4)} &nbsp; 9 × 10⁻³ = ${blank(4)}`,
        `Work out, giving each answer in standard form: &nbsp; (3 × 10⁴) × (5 × 10⁶) = ${blank(6)} &nbsp; (8 × 10⁹) ÷ (2 × 10³) = ${blank(6)} &nbsp; (6.5 × 10⁵) + (3 × 10⁴) = ${blank(6)}`,
        `Light travels about 3 × 10⁸ metres every second. Sunlight takes about 500 seconds to reach the Earth. Estimate the distance from the Sun to the Earth, in standard form.${lines(1)}`,
        `Without a calculator, estimate √80 and ∛30 to 1 decimal place. Explain how you know.${HI}${lines(2)}`,
        `Sam says 2⁻¹ is a negative number. Explain why Sam is wrong.${lines(1)}`])}`,
    answers: answersPage(h, "Powers, roots and standard form", ["1, ⅑, ⅛, 4, 3, 4 (8<sup>⅔</sup> = (∛8)² = 2² = 4)", "a⁹, b⁶, c⁸, 8d⁹, 18e³",
      "3.4 × 10⁵, 7.2 × 10⁻⁴, 6.02 × 10⁹, 5 × 10⁻²", "4100, 0.009", "1.5 × 10¹¹ (not 15 × 10¹⁰), 4 × 10⁶, 6.8 × 10⁵ (650 000 + 30 000 = 680 000)",
      "3 × 10⁸ × 500 = 1500 × 10⁸ = 1.5 × 10¹¹ m", "√80 ≈ 8.9: 9² = 81, so just under 9. ∛30 ≈ 3.1: 3³ = 27, so just over 3",
      "A negative index means a reciprocal: 2⁻¹ = 1/2, which is positive"], "Watch for answers like 15 × 10¹⁰ that aren't in standard form: the first number must be at least 1 and less than 10.")
  }));

  add("paper-ks4-exact", KS4("exact-calculation-fractions-surds-and-recurring-decimals"), "Exact answers", "Answers in terms of π, fractions, surds, rationalising denominators, and recurring decimals.", (who, h) => ({
    pupil: `${h.sheetHead("Exact answers", who)}
      ${q4([`Give exact answers, in terms of π. &nbsp; The area of a circle with radius 5 cm: ${blank(4)} &nbsp; The circumference of a circle with diameter 7 cm: ${blank(4)} &nbsp; The area of a semicircle with radius 4 cm: ${blank(4)}`,
        `Work out, giving each answer as a fraction in its simplest form: &nbsp; ⅔ + ¾ = ${blank(3)} &nbsp; ⅚ − ¼ = ${blank(3)} &nbsp; 4/9 × 3/8 = ${blank(3)} &nbsp; 2½ ÷ ¾ = ${blank(3)}`,
        `Simplify:${HI} &nbsp; √18 = ${blank(3)} &nbsp; √75 = ${blank(3)} &nbsp; √2 × √8 = ${blank(3)} &nbsp; (√5)² = ${blank(3)} &nbsp; 3√2 + √50 = ${blank(3)}`,
        `Rationalise the denominator:${HI} &nbsp; 10/√5 = ${blank(4)} &nbsp; 3/√6 = ${blank(4)}`,
        `Expand and simplify (2 + √3)(2 − √3).${HI}${lines(1)}`,
        `Write each fraction as a recurring decimal: &nbsp; ⅓ = ${blank(4)} &nbsp; 5/11 = ${blank(4)} &nbsp; 2/7 = ${blank(6)}`,
        `Write each recurring decimal as a fraction in its simplest form. Show your method for one of them.${HI}<br>0.555… = ${blank(3)} &nbsp; 0.272727… = ${blank(3)} &nbsp; 0.1666… = ${blank(3)}${lines(2)}`,
        `A square has an area of 20 cm². Find the exact length of its side, as a simplified surd.${HI}${lines(1)}`])}`,
    answers: answersPage(h, "Exact answers", ["25π cm², 7π cm, 8π cm²", "17/12 (or 1 5/12), 7/12, 1/6, 10/3 (or 3⅓)", "3√2, 5√3, 4, 5, 8√2",
      "2√5 (10√5/5), √6/2 (3√6/6)", "4 − 3 = 1 (the √3 terms cancel: 2√3 − 2√3)", "0.333…, 0.4545…, 0.285714285714…",
      "5/9, 3/11 (27/99), 1/6. For example: x = 0.1666…, so 10x = 1.666…, 9x = 1.5, x = 1.5/9 = 15/90 = 1/6", "√20 = √(4 × 5) = 2√5 cm"])
  }));

  add("paper-ks4-bounds", KS4("limits-of-accuracy-rounding-truncating-and-bounds"), "How accurate?", "Error intervals for rounding and truncating, and upper and lower bounds in calculations.", (who, h) => ({
    pupil: `${h.sheetHead("How accurate?", who)}
      ${q4([`Write the error interval for each, using inequality notation.<br>a) A length of 12 cm, rounded to the nearest centimetre: ${blank(8)}<br>b) A mass of 3.7 kg, rounded to 1 decimal place: ${blank(8)}<br>c) A crowd of 600 people, rounded to the nearest 100: ${blank(8)}<br>d) A time of 9.2 seconds, truncated to 1 decimal place: ${blank(8)}`,
        `A number is truncated to 1 decimal place, giving 5.8. Is 5.86 a possible value? Is 5.75? Explain.${lines(1)}`,
        `A rectangle is 15 cm long and 8 cm wide, each measured to the nearest centimetre. Find the lower and upper bounds of its perimeter.${lines(1)}`,
        `A car travels 120 km, to the nearest 10 km, in 1.5 hours, to the nearest 0.1 of an hour. Find the upper and lower bounds of its average speed, to 1 decimal place.${HI}${lines(2)}`,
        `a = 7.2 and b = 2.4, both rounded to 1 decimal place. Find the upper bound of a − b.${HI}${lines(1)}`,
        `The upper bound of 12 cm (to the nearest centimetre) is 12.5 cm, but 12.5 would round to 13. Explain why we still use 12.5.${lines(2)}`])}`,
    answers: answersPage(h, "How accurate?", ["a) 11.5 ≤ l < 12.5 &nbsp; b) 3.65 ≤ m < 3.75 &nbsp; c) 550 ≤ n < 650 &nbsp; d) 9.2 ≤ t < 9.3",
      "5.86: yes (it truncates to 5.8). 5.75: no (it truncates to 5.7). The interval is 5.8 ≤ x < 5.9", "Lower: 2 × (14.5 + 7.5) = 44 cm. Upper: 2 × (15.5 + 8.5) = 48 cm",
      "Upper: 125 ÷ 1.45 = 86.2 km/h (the largest distance over the shortest time). Lower: 115 ÷ 1.55 = 74.2 km/h", "7.25 − 2.35 = 4.9 (the largest a minus the smallest b)",
      "The length can be as close to 12.5 as you like without reaching it; the &lt; sign shows 12.5 itself isn't included"])
  }));

  add("paper-ks4-factorise", KS4("factorising-quadratics-and-algebraic-fractions"), "Factorise it", "Factorising x² + bx + c, the difference of two squares, ax² + bx + c, and algebraic fractions.", (who, h) => ({
    pupil: `${h.sheetHead("Factorise it", who)}
      <p>Check every answer by expanding the brackets.</p>
      ${q4([`Factorise: &nbsp; x² + 9x + 20 = ${blank(6)} &nbsp; x² + 2x − 15 = ${blank(6)} &nbsp; x² − 10x + 21 = ${blank(6)} &nbsp; x² − 6x − 16 = ${blank(6)}`,
        `Factorise, using the difference of two squares: &nbsp; x² − 36 = ${blank(6)} &nbsp; y² − 1 = ${blank(6)} &nbsp; 4x² − 25 = ${blank(6)}`,
        `Take out a common factor first, then factorise fully: &nbsp; 2x² + 14x + 24 = ${blank(8)} &nbsp; 3x² − 27 = ${blank(8)}`,
        `Factorise:${HI} &nbsp; 2x² + 7x + 6 = ${blank(6)} &nbsp; 3x² − 7x + 2 = ${blank(6)} &nbsp; 6x² + x − 2 = ${blank(6)}`,
        `Simplify fully: (x² + 5x + 6) / (x² − 4)${HI}${lines(2)}`,
        `Write as a single fraction: 2/x + 3/(x + 1)${HI}${lines(2)}`,
        `Kim factorised x² − 3x − 10 as (x − 2)(x + 5). Explain the mistake and correct it.${lines(2)}`])}`,
    answers: answersPage(h, "Factorise it", ["(x + 4)(x + 5), (x + 5)(x − 3), (x − 3)(x − 7), (x − 8)(x + 2)", "(x + 6)(x − 6), (y + 1)(y − 1), (2x + 5)(2x − 5)",
      "2(x + 3)(x + 4), 3(x + 3)(x − 3)", "(2x + 3)(x + 2), (3x − 1)(x − 2), (3x + 2)(2x − 1)", "(x + 2)(x + 3) / ((x + 2)(x − 2)) = (x + 3)/(x − 2)",
      "(2(x + 1) + 3x) / (x(x + 1)) = (5x + 2) / (x(x + 1))", "(x − 2)(x + 5) expands to x² + 3x − 10: the signs are the wrong way round. It should be (x − 5)(x + 2)"])
  }));

  add("paper-ks4-prove", KS4("identities-algebraic-proof-and-functions"), "Prove it", "Equations and identities, algebraic proof, counter-examples, and functions, including inverse and composite functions.", (who, h) => ({
    pupil: `${h.sheetHead("Prove it", who)}
      ${q4([`Write = (an equation, true for some values) or ≡ (an identity, true for all values) in each box.<div class="pp-next"><span>4(x − 2) ☐ 4x − 8</span><span>2x + 5 ☐ 11</span><span>(x + 3)² ☐ x² + 6x + 9</span><span>x² ☐ 25</span><span>5x − 2x ☐ 3x</span></div>`,
        `Show that (n + 4)² − (n + 2)² ≡ 4n + 12. What does this tell you about the answer for any whole number n?${lines(2)}`,
        `Prove that the sum of any three consecutive even numbers is a multiple of 6.${lines(2)}`,
        `Prove that the difference between the squares of two consecutive whole numbers is always odd.${lines(2)}`,
        `f(x) = 3x − 4. Find f(5) = ${blank(3)} and f(−2) = ${blank(3)}. Solve f(x) = 20: ${blank(4)}`,
        `f(x) = 3x − 4 and g(x) = x². Find f⁻¹(x) = ${blank(5)}, fg(2) = ${blank(3)}, gf(2) = ${blank(3)} and gf(x) = ${blank(6)}${HI}`,
        `Kai says n² + n + 1 is always a prime number. Find a value of n that proves Kai wrong.${lines(1)}`])}`,
    answers: answersPage(h, "Prove it", ["≡, =, ≡, =, ≡", "n² + 8n + 16 − (n² + 4n + 4) = 4n + 12 = 4(n + 3), so the answer is always a multiple of 4",
      "2n + (2n + 2) + (2n + 4) = 6n + 6 = 6(n + 1), a multiple of 6", "(n + 1)² − n² = n² + 2n + 1 − n² = 2n + 1, which is odd (an even number plus 1)",
      "11, −10, x = 8", "f⁻¹(x) = (x + 4)/3; fg(2) = f(4) = 8; gf(2) = g(2) = 4; gf(x) = (3x − 4)²", "n = 4 gives 21 = 3 × 7 (n = 7 gives 57 = 3 × 19, also not prime)"],
      "A proof must work for every n. Checking examples is a good start, but it isn't a proof.")
  }));

  add("paper-ks4-lines", KS4("straight-line-graphs-y-mx-c-parallel-and-perpendicular-lines"), "Lines and gradients", "Gradients and intercepts, parallel and perpendicular lines, equations of lines, rates of change, and tangents to circles.", (who, h) => ({
    pupil: `${h.sheetHead("Lines and gradients", who)}
      ${q4([`Write down the gradient and the y-intercept of each line. &nbsp; y = 4x − 3: ${blank(5)} &nbsp; y = 7 − 2x: ${blank(5)} &nbsp; 2y = 6x + 10: ${blank(5)}`,
        `A: y = 3x + 2 &nbsp; B: y = 2 − 3x &nbsp; C: 2y = 6x − 8 &nbsp; D: y = ⅓x + 1 &nbsp; E: 3y = 12 − x<br>Which two lines are parallel? ${blank(4)} Which line is perpendicular to A?${HI} ${blank(3)}`,
        `Find the equation of the line through (2, 3) with a gradient of 4.${lines(1)}`,
        `Find the equation of the line through (1, 2) and (4, 11).${lines(2)}`,
        `Find the equation of the line perpendicular to y = 2x + 1 that passes through (4, 1).${HI}${lines(2)}`,
        `A plumber charges C = 40h + 60, where C is the cost in pounds and h is the number of hours. What do the 40 and the 60 mean?${lines(1)}`,
        `A circle has the equation x² + y² = 100. What is its radius? Show that (6, 8) is on the circle, then find the equation of the tangent to the circle at (6, 8).${HI}${lines(3)}`])}`,
    answers: answersPage(h, "Lines and gradients", ["4 and −3; −2 and 7; 3 and 5 (y = 3x + 5)", "A and C (both have gradient 3). E: its gradient is −⅓, and 3 × −⅓ = −1",
      "3 = 4 × 2 + c, so c = −5: y = 4x − 5", "m = (11 − 2) ÷ (4 − 1) = 3; 2 = 3 + c, so c = −1: y = 3x − 1", "m = −½; 1 = −½ × 4 + c, so c = 3: y = −½x + 3",
      "£40 for each hour (the rate of change, or gradient), plus a fixed £60 call-out charge (the intercept)",
      "Radius 10. 6² + 8² = 36 + 64 = 100. The radius to (6, 8) has gradient 8/6 = 4/3, so the tangent's gradient is −¾: 8 = −¾ × 6 + c, c = 12.5, so y = −¾x + 12.5 (or 3x + 4y = 50)"])
  }));

  add("paper-ks4-quadratics", KS4("quadratics-roots-turning-points-and-solving"), "Solve the quadratic", "Solving by factorising, roots and turning points from graphs, completing the square, and the quadratic formula.", (who, h) => ({
    pupil: `${h.sheetHead("Solve the quadratic", who)}
      ${q4([`Solve by factorising: &nbsp; x² + 7x + 10 = 0: ${blank(5)} &nbsp; x² − 3x − 18 = 0: ${blank(5)} &nbsp; x² − 25 = 0: ${blank(5)} &nbsp; x² − 8x = 0: ${blank(5)}`,
        `Rearrange, then solve: x² = 3x + 10${lines(1)}`,
        `For y = x² − 2x − 8, find the roots, the y-intercept and the turning point.${lines(2)}`])}
      <div class="pp-q pp-side" style="grid-template-columns:1fr auto"><div><p><b>4.</b> This is the graph of y = x² − 4x + 1.</p><p>a) Use it to estimate the solutions of x² − 4x + 1 = 0, to 1 decimal place. ${blank(6)}</p>
        <p>b) Write down the coordinates of the turning point. ${blank(4)}</p><p>c) Use the graph to solve x² − 4x + 1 = 3. ${blank(6)}</p></div>
        ${plot(-1, 5, -4, 7, 44, 22, 1, 1, (X, Y) => curve(X, Y, x => x * x - 4 * x + 1, -0.9, 4.9), ["x", "y"], 0.5, 1)}</div>
      ${q4([`Write x² + 6x + 4 in the form (x + p)² + q. Write down its turning point, and solve x² + 6x + 4 = 0, leaving your answers as surds.${HI}${lines(2)}`,
        `Use the quadratic formula to solve 3x² − 5x − 1 = 0. Give your answers to 2 decimal places.${HI}${lines(2)}`,
        `Solve 2x² + 3x − 2 = 0 by any method.${HI}${lines(1)}`], 5)}`,
    answers: answersPage(h, "Solve the quadratic", ["x = −2 or −5; x = 6 or −3; x = 5 or −5; x = 0 or 8", "x² − 3x − 10 = 0, (x − 5)(x + 2) = 0, so x = 5 or −2",
      "(x − 4)(x + 2): roots x = 4 and x = −2; y-intercept (0, −8); turning point halfway between the roots at x = 1, y = 1 − 2 − 8 = −9, so (1, −9)",
      "a) x ≈ 0.3 and x ≈ 3.7 (exactly 2 ± √3) &nbsp; b) (2, −3) &nbsp; c) where the curve meets y = 3: x ≈ −0.4 and x ≈ 4.4 (exactly 2 ± √6)",
      "(x + 3)² − 5; turning point (−3, −5); x = −3 ± √5", "x = (5 ± √37) / 6, so x ≈ 1.85 or x ≈ −0.18", "(2x − 1)(x + 2) = 0, so x = ½ or x = −2"])
  }));

  add("paper-ks4-two-unknowns", KS4("simultaneous-equations-and-inequalities"), "Two unknowns", "Simultaneous equations by elimination, substitution and graph, a problem to form and solve, and inequalities on a number line.", (who, h) => ({
    pupil: `${h.sheetHead("Two unknowns", who)}
      ${q4([`Solve: &nbsp; 3x + y = 14 and x − y = 2 ${lines(1)}`, `Solve: &nbsp; 2x + 3y = 13 and 4x + y = 11 ${lines(1)}`, `Solve: &nbsp; 5x − 2y = 4 and 3x + 4y = 18 ${lines(1)}`,
        `3 adult tickets and 2 child tickets cost £36. 1 adult ticket and 4 child tickets cost £32. Write two equations, and find the cost of each ticket.${lines(2)}`])}
      <div class="pp-q pp-side" style="grid-template-columns:1fr auto"><div><p><b>5.</b> The graph shows y = x + 1 and y = 5 − x. Use it to solve the simultaneous equations y = x + 1 and y = 5 − x.</p><p>x = ${blank(2)} &nbsp; y = ${blank(2)}</p></div>
        ${plot(0, 5, 0, 6, 22, 22, 1, 1, (X, Y) => curve(X, Y, x => x + 1, 0, 5, 1) + curve(X, Y, x => 5 - x, 0, 5, 1))}</div>
      ${q4([`Solve each inequality, and show the solution on the number line.<br>a) 2x + 3 > 11 ${blank(4)}${numLine()}b) 5 − 3x ≤ 17 ${blank(4)}${numLine()}c) −2 < x + 1 ≤ 4 ${blank(5)} List the integers that satisfy it: ${blank(6)}${numLine()}`,
        `Solve x² − x − 6 < 0. Write the answer in set notation.${HI}${lines(1)}`,
        `Solve the simultaneous equations y = x + 2 and x² + y² = 20.${HI}${lines(2)}`], 6)}`,
    answers: answersPage(h, "Two unknowns", ["Add: 4x = 16, so x = 4, y = 2", "y = 11 − 4x; 2x + 33 − 12x = 13, so x = 2, y = 3", "Double the first and add: 13x = 26, so x = 2, y = 3",
      "3a + 2c = 36 and a + 4c = 32: adult £8, child £6", "x = 2, y = 3 (where the lines cross)",
      "a) x > 4 (open circle at 4, arrow right) &nbsp; b) x ≥ −4 (dividing by −3 turns the sign round; filled circle at −4, arrow right) &nbsp; c) −3 < x ≤ 3 (open circle at −3, filled at 3); integers −2, −1, 0, 1, 2, 3",
      "(x − 3)(x + 2) < 0, so −2 < x < 3: {x : −2 < x < 3}", "x² + (x + 2)² = 20 gives x² + 2x − 8 = 0, (x + 4)(x − 2) = 0: x = 2, y = 4 or x = −4, y = −2"])
  }));

  add("paper-ks4-sequences", KS4("sequences-quadratic-geometric-and-the-nth-term"), "Sequence detective", "Name types of sequence, find nth terms of linear and quadratic sequences, and work with Fibonacci-type and geometric sequences.", (who, h) => ({
    pupil: `${h.sheetHead("Sequence detective", who)}
      <div class="pp-q"><p><b>1.</b> Name each type of sequence (arithmetic, geometric, Fibonacci type, square, cube or triangular) and write the next two terms.</p>
        <table class="pp-table"><tr><th>Sequence</th><th>Type</th><th>Next two terms</th></tr>
          ${["3, 7, 11, 15, …", "5, 15, 45, 135, …", "2, 3, 5, 8, 13, …", "1, 3, 6, 10, 15, …", "1, 8, 27, 64, …", "64, 32, 16, 8, …"].map(s => `<tr><td>${s}</td><td></td><td></td></tr>`).join("")}</table></div>
      ${q4([`Find the nth term: &nbsp; 6, 11, 16, 21, …: ${blank(4)} &nbsp; 20, 17, 14, 11, …: ${blank(4)} &nbsp; 1.5, 2, 2.5, 3, …: ${blank(4)}`,
        `Is 100 a term of the sequence with nth term 5n + 1? Explain.${lines(1)}`,
        `Find the nth term of each quadratic sequence:${HI} &nbsp; 2, 5, 10, 17, 26: ${blank(4)} &nbsp; 4, 10, 18, 28, 40: ${blank(4)} &nbsp; 3, 10, 21, 36, 55: ${blank(5)}`,
        `A Fibonacci-type sequence starts a, b, … Its 3rd term is 7 and its 5th term is 18. Find a and b.${lines(2)}`,
        `A geometric sequence starts at 2 and has a common ratio of √3. Write the next three terms, as simply as you can.${HI}${lines(1)}`], 2)}`,
    answers: answersPage(h, "Sequence detective", ["Arithmetic: 19, 23. Geometric (× 3): 405, 1215. Fibonacci type: 21, 34. Triangular: 21, 28. Cube: 125, 216. Geometric (× ½): 4, 2",
      "5n + 1, 23 − 3n, 0.5n + 1", "No: 5n + 1 = 100 gives n = 19.8, which isn't a whole number", "n² + 1; n² + 3n; 2n² + n",
      "The terms are a, b, a + b, a + 2b, 2a + 3b. a + b = 7 and 2a + 3b = 18, so b = 4 and a = 3 (3, 4, 7, 11, 18)", "2√3, 6, 6√3"])
  }));

  add("paper-ks4-graph-gallery", KS4("graphs-of-functions-and-their-transformations"), "Graph gallery", "Match equations to graph shapes, plot a cubic and a reciprocal graph, the sine graph, and transformations of graphs.", (who, h) => {
    const shapes = [["A", [x => x ** 3 / 3, -3, 3]], ["B", [x => 2 * x - 1, -3, 3]], ["C", [x => 1 / x, -3, -0.3], [x => 1 / x, 0.3, 3]], ["D", [x => 2 * Math.sin(x * Math.PI / 3), -3, 3]],
      ["E", [x => x * x - 3, -3, 3]], ["F", [x => 2 ** x / 2, -3, 3]]];
    return {
      pupil: `${h.sheetHead("Graph gallery", who)}
        <div class="pp-q"><p><b>1.</b> Match each equation to its sketch. Write the letter.</p>
          <div class="pp-row4" style="grid-template-columns:repeat(6,1fr)">${shapes.map(([l, ...parts]) => `<div>${mini(...parts)}<b>${l}</b></div>`).join("")}</div>
          <div class="pp-next"><span>y = x² − 3 ${blank(2)}</span><span>y = 1/x ${blank(2)}</span><span>y = 2x − 1 ${blank(2)}</span><span>y = x³ ${blank(2)}</span><span>y = 2ˣ ${blank(2)}${HI}</span><span>y = sin x ${blank(2)}${HI}</span></div></div>
        <div class="pp-q pp-side" style="grid-template-columns:1fr auto"><div><p><b>2.</b> Complete the table for y = x³ − 3x, then plot the graph.</p>
          <table class="pp-table"><tr><th>x</th>${[-2, -1, 0, 1, 2].map(x => `<td class="pp-c">${x}</td>`).join("")}</tr><tr><th>y</th>${"<td></td>".repeat(5)}</tr></table>
          <p><b>3.</b> Complete the table for y = 12/x.</p>
          <table class="pp-table"><tr><th>x</th>${[1, 2, 3, 4, 6, 12].map(x => `<td class="pp-c">${x}</td>`).join("")}</tr><tr><th>y</th>${"<td></td>".repeat(6)}</tr></table>
          <p>Why is there no value of y when x = 0? ${lines(1)}</p></div>
          ${plot(-3, 3, -3, 3, 34, 34, 1, 1)}</div>
        ${q4([`For y = sin x, between 0° and 360°: where is sin x = 0? ${blank(6)} What is its greatest value, and where? ${blank(5)} Which angle between 90° and 180° has the same sine as 30°? ${blank(3)}${HI}`,
          `Describe how the graph of y = x² is transformed to give: &nbsp; y = x² + 5 ${blank(6)} &nbsp; y = (x − 2)² ${blank(6)} &nbsp; y = −x² ${blank(6)} &nbsp; y = (x + 1)² − 4 ${blank(8)}${HI}`,
          `The graph of y = f(x) has a maximum point at (3, 7). Write down the maximum point of: &nbsp; y = f(x) − 2 ${blank(3)} &nbsp; y = f(x + 3) ${blank(3)} &nbsp; y = f(−x) ${blank(3)}${HI}`], 4)}`,
      answers: answersPage(h, "Graph gallery", ["y = x² − 3: E; y = 1/x: C; y = 2x − 1: B; y = x³: A; y = 2ˣ: F; y = sin x: D", "y = −2, 2, 0, −2, 2: an S-shaped cubic through the origin, crossing the x-axis at 0 and about ±1.7",
        "y = 12, 6, 4, 3, 2, 1. There's no value at x = 0 because you can't divide by 0: the curve never touches the y-axis",
        "0°, 180° and 360°; greatest value 1, at 90°; 150°", "Up 5 (translation by the vector 0 over 5); right 2; reflected in the x-axis; left 1 and down 4, with its turning point at (−1, −4)",
        "(3, 5), (0, 7), (−3, 7)"])
    };
  });

  add("paper-ks4-motion", KS4("real-life-graphs-gradients-areas-and-rates-of-change"), "Graphs in motion", "A velocity-time graph (acceleration and distance), the kinematics formulae, and tangents and chords on a curve.", (who, h) => ({
    pupil: `${h.sheetHead("Graphs in motion", who)}
      <div class="pp-q pp-side" style="grid-template-columns:1fr auto"><div><p><b>1.</b> The graph shows a cyclist's velocity over 16 seconds.</p>
        <p>a) Find the acceleration in the first 4 seconds. ${blank(4)}</p><p>b) Find the deceleration in the last 6 seconds. ${blank(4)}</p>
        <p>c) Use the area under the graph to find the total distance travelled. ${lines(1)}</p><p>d) Find the average speed for the whole journey. ${blank(4)}</p></div>
        ${plot(0, 16, 0, 14, 20, 18, 2, 2, (X, Y) => `<polyline points="${X(0)},${Y(0)} ${X(4)},${Y(12)} ${X(10)},${Y(12)} ${X(16)},${Y(0)}" class="pp-shape"/>`, ["t (s)", "v (m/s)"])}</div>
      ${q4([`Use the kinematics formulae v = u + at, s = ut + ½at² and v² = u² + 2as.<br>a) u = 5 m/s, a = 3 m/s², t = 4 s. Find v. ${blank(4)}<br>b) u = 0, a = 4 m/s², s = 50 m. Find v. ${blank(4)}<br>c) u = 2 m/s, a = 3 m/s², t = 4 s. Find s. ${blank(4)}`], 2)}
      <div class="pp-q pp-side" style="grid-template-columns:1fr auto"><div><p><b>3.</b> The graph shows the distance d metres of a ball rolling down a slope after t seconds.${HI}</p>
        <p>a) Draw a tangent at t = 4 and use it to estimate the speed at 4 seconds. ${blank(4)}</p><p>b) Draw a chord from t = 2 to t = 6 and find the average speed over that time. ${blank(4)}</p>
        <p>c) What do you notice? ${lines(1)}</p></div>
        ${plot(0, 6, 0, 18, 40, 12, 1, 2, (X, Y) => curve(X, Y, t => t * t / 2, 0, 6), ["t (s)", "d (m)"], 0.5, 1)}</div>`,
    answers: answersPage(h, "Graphs in motion", ["a) 12 ÷ 4 = 3 m/s² &nbsp; b) 12 ÷ 6 = 2 m/s² &nbsp; c) ½ × 4 × 12 + 6 × 12 + ½ × 6 × 12 = 24 + 72 + 36 = 132 m &nbsp; d) 132 ÷ 16 = 8.25 m/s",
      "a) v = 5 + 12 = 17 m/s &nbsp; b) v² = 0 + 400, v = 20 m/s &nbsp; c) s = 8 + 24 = 32 m",
      "a) about 4 m/s (accept 3.5 to 4.5 from a drawn tangent) &nbsp; b) (18 − 2) ÷ 4 = 4 m/s &nbsp; c) they're the same here: on this curve (d = ½t²) the average speed over 2 to 6 seconds equals the speed at the midpoint, 4 seconds"])
  }));

  add("paper-ks4-growth", KS4("growth-decay-compound-interest-and-iteration"), "Growing and shrinking", "Multipliers, compound and simple interest, depreciation, growth, reverse percentages, and iteration.", (who, h) => ({
    pupil: `${h.sheetHead("Growing and shrinking", who)}
      ${q4([`Write the multiplier for: &nbsp; an increase of 6% ${blank(3)} &nbsp; a decrease of 12% ${blank(3)} &nbsp; an increase of 150% ${blank(3)} &nbsp; a decrease of 2.5% ${blank(3)}`,
        `£3000 is invested at 4% compound interest a year. How much is it worth after 3 years? Use total = P(1 + r/100)ⁿ.${lines(1)}`,
        `How much more is that than 4% simple interest on £3000 for 3 years?${lines(1)}`,
        `A car worth £18 000 loses 15% of its value each year. What is it worth after 4 years?${lines(1)}`,
        `A colony of 50 bacteria doubles every hour. How many are there after 6 hours? Write a formula for the number after t hours.${lines(1)}`,
        `After a 20% increase, a price is £84. What was the price before the increase?${lines(1)}`,
        `£1000 is invested at 5% compound interest a year. After how many whole years is it first worth more than £1500?${lines(1)}`,
        `Use the iteration xₙ₊₁ = ∛(5 − 2xₙ) with x₀ = 1 to find x₁, x₂ and x₃, to 4 decimal places. Which equation is it helping to solve?${HI}${lines(2)}`])}`,
    answers: answersPage(h, "Growing and shrinking", ["1.06, 0.88, 2.5, 0.975", "3000 × 1.04³ = £3374.59", "Simple interest is £360 (£3360 in all), so compound interest gives £14.59 more",
      "18 000 × 0.85⁴ = £9396.11", "50 × 2⁶ = 3200; N = 50 × 2ᵗ", "84 ÷ 1.2 = £70 (not 84 − 20% = £67.20)", "1.05⁸ ≈ 1.477 (£1477.46) but 1.05⁹ ≈ 1.551 (£1551.33), so 9 years",
      "x₁ = 1.4422, x₂ = 1.2837, x₃ = 1.3449 (it settles towards about 1.328). It solves x³ = 5 − 2x, that is, x³ + 2x − 5 = 0"])
  }));

  add("paper-ks4-proportion", KS4("proportion-compound-units-and-fractions-in-ratio"), "Proportion and units", "Direct and inverse proportion, converting compound units, density and pressure, and fractions in ratio problems.", (who, h) => ({
    pupil: `${h.sheetHead("Proportion and units", who)}
      ${q4([`y is directly proportional to x, and y = 21 when x = 3. Write a formula for y in terms of x. ${blank(4)} Find y when x = 10. ${blank(3)} Find x when y = 49. ${blank(3)}`,
        `y is inversely proportional to x, and y = 10 when x = 6. Write a formula for y in terms of x. ${blank(4)} Find y when x = 4. ${blank(3)} Find x when y = 2. ${blank(3)}`,
        `d is proportional to t², and d = 45 when t = 3. Find a formula for d in terms of t, and find d when t = 4.${HI}${lines(1)}`,
        `Sketch the graph of y = kx and the graph of y = k/x for positive x. How can you tell them apart?<div class="pp-cols"><div class="pp-draw pp-short"></div><div class="pp-draw pp-short"></div></div>`,
        `Convert: &nbsp; 54 km/h to m/s: ${blank(3)} &nbsp; 8 m/s to km/h: ${blank(3)} &nbsp; 2.5 g/cm³ to kg/m³: ${blank(4)}<br>Pay of £12.60 an hour: how much for 37.5 hours? ${blank(4)}`,
        `A block of metal has a mass of 2.7 kg and a volume of 1000 cm³. Find its density in g/cm³. ${blank(3)} A force of 600 N acts on an area of 1.5 m². Find the pressure in N/m². ${blank(3)}`,
        `The ratio of pupils who walk to school to those who don't is 2 : 7. What fraction walk? ${blank(2)} ⅜ of the sweets in a bag are red. Write the ratio red : not red. ${blank(3)}`,
        `Ali and Ben share some money, and Ali gets ⅗ of it. Write the ratio Ali : Ben. If Ben gets £48, how much does Ali get?${lines(1)}`])}`,
    answers: answersPage(h, "Proportion and units", ["y = 7x; 70; 7", "y = 60/x; 15; 30", "d = 5t²; 80", "y = kx is a straight line through the origin; y = k/x is a curve that gets closer to both axes without touching them",
      "15 m/s; 28.8 km/h; 2500 kg/m³; £472.50", "2700 g ÷ 1000 cm³ = 2.7 g/cm³; 600 ÷ 1.5 = 400 N/m²", "2/9; 3 : 5", "3 : 2; each part is £24, so Ali gets £72"])
  }));

  add("paper-ks4-similar", KS4("similarity-and-enlargement"), "Similar shapes", "Missing sides in similar shapes, area and volume scale factors, and enlargement by fractional and negative scale factors.", (who, h) => ({
    pupil: `${h.sheetHead("Similar shapes", who)}
      ${q4([`Triangles ABC and PQR are similar, with A matching P, B matching Q and C matching R. AB = 6 cm, BC = 9 cm and PQ = 10 cm. Find QR.${lines(1)}`,
        `Two rectangles are similar. The small one is 4 cm by 6 cm. The long side of the large one is 15 cm. Find its short side, the length scale factor, the area scale factor, and the area of the large rectangle.${lines(2)}`,
        `Two similar bottles are 12 cm and 18 cm tall. The small one holds 400 ml. How much does the large one hold?${HI}${lines(1)}`,
        `Two similar solids have surface areas of 50 cm² and 200 cm². The smaller one has a volume of 30 cm³. Find the volume of the larger one.${HI}${lines(2)}`])}
      <div class="pp-q pp-side" style="grid-template-columns:1fr auto"><div><p><b>5.</b> Enlarge triangle T by scale factor ½, centre O. Label the image A.</p><p>Then enlarge T by scale factor −½, centre O. Label the image B.${HI}</p>
        <p>Write the coordinates of the corners of A: ${blank(8)}</p><p>and of B: ${blank(8)}</p></div>
        ${plot(0, 16, 0, 12, 20, 20, 2, 2, (X, Y) => `<polygon points="${X(12)},${Y(10)} ${X(16)},${Y(10)} ${X(16)},${Y(6)}" class="pp-shape"/><text x="${X(14.6)}" y="${Y(8.6)}" class="pp-lab">T</text>${dotAt(X, Y, 8, 6)}<text x="${X(8) - 14}" y="${Y(6) - 6}" class="pp-lab">O</text>`)}</div>
      ${q4([`Explain why all circles are similar, but not all rectangles are.${lines(2)}`], 6)}`,
    answers: answersPage(h, "Similar shapes", ["Scale factor 10/6 = 5/3, so QR = 9 × 5/3 = 15 cm", "10 cm; 2.5; 2.5² = 6.25; 24 × 6.25 = 150 cm² (or 10 × 15)", "Length factor 1.5, volume factor 1.5³ = 3.375: 400 × 3.375 = 1350 ml",
      "Area factor 4, so length factor 2 and volume factor 8: 240 cm³", "O is (8, 6) and T is (12, 10), (16, 10), (16, 6). A: (10, 8), (12, 8), (12, 6). B: (6, 4), (4, 4), (4, 6), on the other side of O and upside down",
      "A circle has only one shape (only its radius changes), so any circle is an enlargement of any other. Rectangles can have different ratios of length to width"])
  }));

  add("paper-ks4-vectors", KS4("vectors-and-combined-transformations"), "Vectors", "Calculating with column vectors, translations, vectors in a parallelogram, vector proof, and combining reflections.", (who, h) => ({
    pupil: `${h.sheetHead("Vectors", who)}
      ${q4([`a = ${cv(3, 1)}, b = ${cv(-2, 4)} and c = ${cv(0, -5)}. Work out: &nbsp; a + b ${blank(3)} &nbsp; a − b ${blank(3)} &nbsp; 3a ${blank(3)} &nbsp; 2b + c ${blank(3)} &nbsp; a − 2c ${blank(3)}`,
        `The point P(2, 3) is translated by the vector ${cv(4, -1)}. Where does it end up? ${blank(4)} Which vector would take it back? ${blank(3)}`])}
      <div class="pp-q pp-side" style="grid-template-columns:1fr auto"><div><p><b>3.</b> OABC is a parallelogram. <b>OA</b> = a and <b>OC</b> = c. M is the midpoint of OB. Write in terms of a and c:</p>
        <p><b>OB</b> = ${blank(4)} &nbsp; <b>AC</b> = ${blank(4)}</p><p><b>CB</b> = ${blank(4)} &nbsp; <b>OM</b> = ${blank(4)}</p></div>
        ${svg(230, 130, `<polygon points="20,110 150,110 210,25 80,25" class="pp-shape"/><line x1="20" y1="110" x2="210" y2="25" class="pp-dash"/><line x1="150" y1="110" x2="80" y2="25" class="pp-dash"/>
          <text x="6" y="124" class="pp-lab">O</text><text x="150" y="126" class="pp-lab">A</text><text x="214" y="24" class="pp-lab">B</text><text x="66" y="22" class="pp-lab">C</text>
          <text x="80" y="104" class="pp-lab">a</text><text x="34" y="66" class="pp-lab">c</text><text x="104" y="76" class="pp-lab">M</text>`)}</div>
      ${q4([`<b>OA</b> = a and <b>OB</b> = b. M is the midpoint of AB. Show that <b>OM</b> = ½(a + b).${HI}${lines(2)}`,
        `Show that the vectors 2a + 6b and 3a + 9b are parallel.${HI}${lines(1)}`,
        `A shape is reflected in the x-axis, then the image is reflected in the y-axis. Describe the single transformation that does the same. Which point is invariant (stays where it is)?${HI}${lines(2)}`], 4)}`,
    answers: answersPage(h, "Vectors", [`${cv(1, 5)}, ${cv(5, -3)}, ${cv(9, 3)}, ${cv(-4, 3)}, ${cv(3, 11)}`, `(6, 2); ${cv(-4, 1)}`, "OB = a + c; AC = c − a; CB = a; OM = ½(a + c)",
      "AB = b − a, so AM = ½(b − a), and OM = a + ½(b − a) = ½a + ½b = ½(a + b)", "3a + 9b = 1.5(2a + 6b): one is a multiple of the other, so they're parallel",
      "A rotation of 180° about the origin (0, 0). The origin is the only invariant point"])
  }));

  add("paper-ks4-sectors", KS4("circles-parts-arc-lengths-and-sectors"), "Arcs and sectors", "The parts of a circle, circumference and area, and arc lengths, perimeters, angles and areas of sectors.", (who, h) => ({
    pupil: `${h.sheetHead("Arcs and sectors", who)}
      <div class="pp-q"><p><b>1.</b> Name each part of a circle.</p>
        <table class="pp-table">${["A straight line from the centre to the edge", "A straight line joining two points on the circle", "A chord that passes through the centre", "A straight line that touches the circle at one point",
          "A part of the circumference", "The region between two radii and an arc", "The region between a chord and an arc", "The distance all the way round"].map(d => `<tr><td>${d}</td><td style="width:30%"></td></tr>`).join("")}</table></div>
      ${q4([`A circle has a radius of 7 cm. Find, in terms of π, its circumference ${blank(4)} and its area ${blank(4)}`,
        `A sector has a radius of 10 cm and an angle of 72°. Find its arc length and its area, in terms of π and to 2 decimal places.${lines(2)}`,
        `A sector has a radius of 6 cm and an angle of 150°. Find its perimeter, to 1 decimal place.${lines(2)}`,
        `A sector has an area of 12π cm² and a radius of 6 cm. Find its angle.${lines(1)}`,
        `An arc is 11 cm long, on a circle of radius 9 cm. Find the angle of the sector, to 1 decimal place.${lines(1)}`], 2)}`,
    answers: answersPage(h, "Arcs and sectors", ["Radius; chord; diameter; tangent; arc; sector; segment; circumference", "14π cm; 49π cm²", "Arc: 72/360 × 20π = 4π ≈ 12.57 cm. Area: 72/360 × 100π = 20π ≈ 62.83 cm²",
      "Arc: 150/360 × 12π = 5π ≈ 15.71 cm. Perimeter: 5π + 6 + 6 ≈ 27.7 cm (don't forget the two radii)", "θ/360 × 36π = 12π, so θ/360 = ⅓ and θ = 120°", "θ = 11 ÷ 18π × 360 ≈ 70.0°"])
  }));

  add("paper-ks4-circle-theorems", KS4("circle-theorems"), "Circle theorems", "Complete the theorems, use them to find angles with reasons, and prove the angle at the centre theorem.", (who, h) => ({
    pupil: `${h.sheetHead("Circle theorems", who)}
      <div class="pp-q"><p><b>1.</b> Complete each theorem.</p>
        <p>a) The angle at the centre is ${blank(5)} the angle at the circumference. &nbsp; b) The angle in a semicircle is ${blank(3)}</p>
        <p>c) Angles in the same segment are ${blank(4)} &nbsp; d) Opposite angles of a cyclic quadrilateral add up to ${blank(3)}</p>
        <p>e) A tangent and the radius meet at ${blank(3)} &nbsp; f) The two tangents from a point outside a circle are ${blank(5)}</p>
        <p>g) The perpendicular from the centre to a chord ${blank(4)} the chord. &nbsp; h) The angle between a tangent and a chord equals the angle in the ${blank(5)}</p></div>
      <p>For questions 2 to 6, sketch the diagram, find the angle, and give a reason for each step.</p>
      ${q4([`O is the centre of a circle. A, B and C are on the circle, and angle ACB = 38°. Find angle AOB.${lines(1)}`,
        `AB is a diameter of a circle, and C is on the circle. Angle CAB = 27°. Find angle ABC.${lines(1)}`,
        `PQRS is a cyclic quadrilateral. Angle P = 74° and angle Q = 101°. Find angles R and S.${lines(1)}`,
        `A tangent from T touches a circle, centre O, at A. Angle AOT = 58°. Find angle ATO.${lines(1)}`,
        `Two tangents from T touch a circle, centre O, at A and B. Angle ATB = 50°. Find angle TAB and angle AOB.${lines(2)}`,
        `Prove that the angle at the centre is twice the angle at the circumference. Hint: draw the line from C through O, and look for isosceles triangles.${lines(4)}`], 2)}`,
    answers: answersPage(h, "Circle theorems", ["a) twice b) 90° c) equal d) 180° e) 90° (a right angle) f) equal in length g) bisects h) alternate segment",
      "76°: the angle at the centre is twice the angle at the circumference", "63°: angle ACB = 90° (angle in a semicircle), and angles in a triangle add up to 180°",
      "R = 106° and S = 79°: opposite angles of a cyclic quadrilateral add up to 180°", "32°: angle OAT = 90° (tangent meets radius at 90°), and angles in a triangle add up to 180°",
      "TA = TB (tangents from a point), so triangle TAB is isosceles: angle TAB = (180 − 50) ÷ 2 = 65°. OATB has two right angles, so angle AOB = 360 − 90 − 90 − 50 = 130°",
      "OA = OC = OB (radii), so triangles OAC and OBC are isosceles. If angle OCA = x and angle OCB = y, then angle ACB = x + y. The exterior angle of triangle OAC at O is 2x, and of triangle OBC is 2y, so angle AOB = 2x + 2y = 2(x + y)"],
      "These questions are for more highly attaining pupils (bold content at GCSE).")
  }));

  add("paper-ks4-solids", KS4("3d-shapes-plans-elevations-surface-area-and-volume"), "Solid shapes", "Plans and elevations, cones, spheres, pyramids, prisms and a composite solid.", (who, h) => ({
    pupil: `${h.sheetHead("Solid shapes", who)}
      <div class="pp-q"><p><b>1.</b> A solid is made from 4 cubes: 3 in a row, and 1 on top of the cube at the left-hand end. Draw its plan, its front elevation (looking along the row from the front) and its side elevation (from the right).</p>
        <div class="pp-cols3">${["Plan", "Front elevation", "Side elevation"].map(t => `<div><p>${t}</p>${svg(130, 90, gridLines(8, 5, 16, 1, 1))}</div>`).join("")}</div></div>
      <p class="hint">For a sphere: V = 4/3πr³ and surface area = 4πr². For a cone: V = 1/3πr²h and curved surface area = πrl, where l is the slant height.</p>
      ${q4([`A cone has a radius of 6 cm, a height of 8 cm and a slant height of 10 cm. Find its volume and its total surface area, in terms of π.${lines(2)}`,
        `A sphere has a radius of 6 cm. Find its volume and its surface area, to 1 decimal place.${lines(1)}`,
        `A pyramid has a square base of side 9 cm and a height of 10 cm. Find its volume.${lines(1)}`,
        `A solid is a cylinder of radius 5 cm and height 12 cm, with a hemisphere of radius 5 cm on top. Find its volume, to 1 decimal place.${lines(2)}`,
        `A prism has a cross section in the shape of a trapezium with parallel sides of 4 cm and 10 cm, 5 cm apart. It is 20 cm long. Find its volume.${lines(1)}`,
        `A metal sphere of radius 3 cm is melted down and made into a cone with a radius of 3 cm. How tall is the cone?${lines(2)}`], 2)}`,
    answers: answersPage(h, "Solid shapes", ["Plan: 3 squares in a row. Front elevation: 3 squares in a row with 1 square on top of the left-hand one. Side elevation: 2 squares, one above the other",
      "V = ⅓ × π × 36 × 8 = 96π cm³. Surface area = π × 6 × 10 + π × 36 = 96π cm²", "V = 288π ≈ 904.8 cm³; surface area = 144π ≈ 452.4 cm²", "⅓ × 81 × 10 = 270 cm³",
      "300π + ⅔ × 125π = 383⅓π ≈ 1204.3 cm³", "Cross section ½ × (4 + 10) × 5 = 35 cm², so the volume is 35 × 20 = 700 cm³", "Sphere: 36π cm³. ⅓ × π × 9 × h = 36π, so 3h = 36 and h = 12 cm"])
  }));

  add("paper-ks4-trig", KS4("pythagoras-trigonometry-and-bearings"), "Right-angled triangles", "Pythagoras' Theorem, finding sides and angles with trigonometry, exact values, bearings, and a 3D problem.", (who, h) => ({
    pupil: `${h.sheetHead("Right-angled triangles", who)}
      <p>Sketch each triangle before you start. In every triangle ABC below, angle C = 90°.</p>
      ${q4([`Find the missing side. &nbsp; a) AC = 9 cm, BC = 12 cm: AB = ${blank(3)} &nbsp; b) AB = 13 cm, BC = 5 cm: AC = ${blank(3)} &nbsp; c) AC = 4 cm, BC = 7 cm: AB = ${blank(4)} (to 2 d.p.)`,
        `Find the length, to 2 decimal places. &nbsp; a) AB = 15 cm, angle A = 40°: BC = ${blank(4)} &nbsp; b) AB = 20 cm, angle A = 25°: AC = ${blank(4)} &nbsp; c) BC = 8 cm, angle A = 32°: AC = ${blank(4)}`,
        `Find angle A, to 1 decimal place. &nbsp; a) BC = 5 cm, AC = 9 cm: ${blank(4)} &nbsp; b) AC = 6 cm, AB = 11 cm: ${blank(4)}`,
        `Write the exact value, without a calculator: &nbsp; sin 30° ${blank(2)} &nbsp; cos 60° ${blank(2)} &nbsp; tan 45° ${blank(2)} &nbsp; sin 60° ${blank(2)} &nbsp; cos 30° ${blank(2)} &nbsp; tan 60° ${blank(2)} &nbsp; cos 0° ${blank(2)} &nbsp; sin 90° ${blank(2)} &nbsp; tan 30° ${blank(2)} &nbsp; sin 45° ${blank(2)}`,
        `Without a calculator: AB = 10 cm and angle A = 30°. Find BC and AC exactly.${lines(1)}`,
        `A ship sails 12 km on a bearing of 090°, then 5 km on a bearing of 000°. How far is it from where it started? What is its bearing from the start, and the bearing of the start from the ship?${lines(2)}`,
        `The bearing of B from A is 130°. What is the bearing of A from B? ${blank(3)}`,
        `A cuboid is 3 cm by 4 cm by 12 cm. Find the length of the diagonal from a bottom corner to the opposite top corner, and the angle it makes with the base.${HI}${lines(2)}`])}`,
    answers: answersPage(h, "Right-angled triangles", ["a) 15 cm b) 12 cm c) √65 ≈ 8.06 cm", "a) 15 sin 40° = 9.64 cm b) 20 cos 25° = 18.13 cm c) 8 ÷ tan 32° = 12.80 cm", "a) tan⁻¹(5/9) = 29.1° b) cos⁻¹(6/11) = 56.9°",
      "½, ½, 1, √3/2, √3/2, √3, 1, 1, 1/√3 (or √3/3), 1/√2 (or √2/2)", "BC = 10 sin 30° = 5 cm; AC = 10 cos 30° = 5√3 cm",
      "√(12² + 5²) = 13 km. Bearing from the start: 90° − tan⁻¹(5/12) ≈ 067°. Bearing of the start from the ship: 067° + 180° = 247°", "310° (130° + 180°)",
      "Base diagonal √(3² + 4²) = 5 cm; diagonal √(5² + 12²) = 13 cm; angle with the base tan⁻¹(12/5) ≈ 67.4°"])
  }));

  add("paper-ks4-any-triangle", KS4("the-sine-rule-cosine-rule-and-area-of-any-triangle"), "Any triangle", "The sine rule, the cosine rule, the area of any triangle, choosing a method, and a bearings problem.", (who, h) => ({
    pupil: `${h.sheetHead("Any triangle", who)}
      <p>In triangle ABC, side a is opposite angle A, side b is opposite angle B and side c is opposite angle C. Sketch each triangle first. Give lengths to 2 decimal places and angles to 1 decimal place.</p>
      <p class="hint">a/sin A = b/sin B = c/sin C &nbsp; · &nbsp; a² = b² + c² − 2bc cos A &nbsp; · &nbsp; Area = ½ab sin C</p>
      ${q4([`A = 50°, B = 70° and b = 12 cm. Find a.${lines(1)}`, `a = 9 cm, b = 7 cm and A = 80°. Find B.${lines(1)}`, `b = 8 cm, c = 11 cm and A = 35°. Find a.${lines(1)}`,
        `The sides of a triangle are 7 cm, 8 cm and 10 cm. Find its largest angle.${lines(1)}`, `Find the area of a triangle with sides of 9 cm and 14 cm and an angle of 120° between them.${lines(1)}`,
        `A triangle has an area of 30 cm², and two sides of 8 cm and 10 cm. Find the acute angle between those two sides.${lines(1)}`,
        `Which would you use: the sine rule, the cosine rule, or sin, cos and tan? &nbsp; a) Two sides and the angle between them; find the third side: ${blank(5)} &nbsp; b) A right-angled triangle with a side and an angle: ${blank(5)} &nbsp; c) Two angles and a side: ${blank(5)} &nbsp; d) Three sides; find an angle: ${blank(5)}`,
        `Two boats leave a harbour. One sails 6 km on a bearing of 040°, the other 9 km on a bearing of 110°. How far apart are they?${lines(2)}`])}`,
    answers: answersPage(h, "Any triangle", ["a = 12 sin 50° ÷ sin 70° = 9.78 cm", "sin B = 7 sin 80° ÷ 9 = 0.766, so B = 50.0°", "a² = 64 + 121 − 176 cos 35° = 40.83, so a = 6.39 cm",
      "Opposite the 10 cm side: cos C = (49 + 64 − 100) ÷ 112 = 13/112, so C = 83.3°", "½ × 9 × 14 × sin 120° = 54.56 cm²", "½ × 8 × 10 × sin C = 30, so sin C = 0.75 and C = 48.6°",
      "a) cosine rule b) sin, cos and tan c) sine rule d) cosine rule", "The angle between their paths is 110° − 40° = 70°: d² = 36 + 81 − 108 cos 70° = 80.06, so d = 8.95 km"],
      "These questions are for more highly attaining pupils (bold content at GCSE).")
  }));

  add("paper-ks4-predict", KS4("probability-exhaustive-events-models-and-predictions"), "Predict and test", "Probabilities that sum to 1, expected outcomes, relative frequency and sample size, and mutually exclusive events.", (who, h) => ({
    pupil: `${h.sheetHead("Predict and test", who)}
      <div class="pp-q"><p><b>1.</b> A spinner can land on red, blue, green or yellow. Find the probability of green.</p>
        <table class="pp-table"><tr><th>Colour</th><td class="pp-c">Red</td><td class="pp-c">Blue</td><td class="pp-c">Green</td><td class="pp-c">Yellow</td></tr><tr><th>Probability</th><td class="pp-c">0.2</td><td class="pp-c">0.35</td><td></td><td class="pp-c">0.15</td></tr></table></div>
      <div class="pp-q"><p><b>2.</b> Find x, then the probabilities of B and C.</p>
        <table class="pp-table"><tr><th>Outcome</th><td class="pp-c">A</td><td class="pp-c">B</td><td class="pp-c">C</td><td class="pp-c">D</td></tr><tr><th>Probability</th><td class="pp-c">0.1</td><td class="pp-c">2x</td><td class="pp-c">3x</td><td class="pp-c">0.3</td></tr></table>${lines(1)}</div>
      ${q4([`The probability that it rains tomorrow is 0.35. What is the probability that it doesn't? ${blank(3)}`,
        `How many times would you expect: a fair dice to land on 5 in 240 rolls? ${blank(3)} A biased coin with P(heads) = 0.6 to land on heads in 150 throws? ${blank(3)}`], 3)}
      <div class="pp-q"><p><b>5.</b> A drawing pin is dropped and lands point up or point down.</p>
        <table class="pp-table"><tr><th>Number of drops</th><td class="pp-c">20</td><td class="pp-c">100</td><td class="pp-c">500</td></tr><tr><th>Point up</th><td class="pp-c">13</td><td class="pp-c">58</td><td class="pp-c">302</td></tr><tr><th>Relative frequency</th><td></td><td></td><td></td></tr></table>
        <p>Which is the best estimate of P(point up), and why? About how many times would it land point up in 1000 drops?</p>${lines(2)}</div>
      ${q4([`A spinner has 5 equal sections numbered 1 to 5. Ellie spins it 50 times and gets an even number 26 times. Does this show the spinner is biased? Explain.${lines(2)}`,
        `Are these pairs of events mutually exclusive? Write yes or no. &nbsp; a) Rolling a 2 and rolling an odd number, on one roll ${blank(2)} &nbsp; b) Picking a king and picking a heart, from a pack of cards ${blank(2)} &nbsp; c) A bus being late and the same bus being on time ${blank(2)}`], 6)}`,
    answers: answersPage(h, "Predict and test", ["1 − (0.2 + 0.35 + 0.15) = 0.3", "0.1 + 2x + 3x + 0.3 = 1, so 5x = 0.6 and x = 0.12: P(B) = 0.24, P(C) = 0.36", "0.65", "40; 90",
      "0.65, 0.58, 0.604. 0.604, from the most drops: the more trials, the closer the relative frequency gets to the true probability. About 604",
      "Not on its own: the theoretical probability of even is 2/5 = 0.4, and 26/50 = 0.52 is higher, but 50 spins is a small sample. Spin it many more times; if the relative frequency stays well above 0.4, it's probably biased",
      "a) yes b) no (the king of hearts is both) c) yes"])
  }));

  add("paper-ks4-combined", KS4("combined-events-listing-tree-diagrams-and-conditional-probability"), "Combined events", "The product rule, listing outcomes, tree diagrams with and without replacement, and conditional probability.", (who, h) => ({
    pupil: `${h.sheetHead("Combined events", who)}
      ${q4([`A café offers 4 sandwiches, 3 drinks and 2 snacks. How many different meal deals (one of each) are there? ${blank(3)} How many 3-digit codes can be made from the digits 0 to 9? ${blank(3)} In how many orders can the letters A, B, C and D be arranged?${HI} ${blank(3)}`,
        `A coin is flipped and a 4-sided dice (1 to 4) is rolled. List all the outcomes, then find P(heads and an even number).${lines(2)}`,
        `The probability of rain on any day is 0.3, and days are independent. Draw a tree diagram for Monday and Tuesday. Find P(rain on both days), P(rain on exactly one day) and P(rain on at least one day).<div class="pp-draw"></div>`,
        `A bag holds 5 red and 3 blue counters. Two are taken out, one after the other, without replacement. Find P(both blue) and P(both the same colour).<div class="pp-draw pp-short"></div>`,
        `Would your answers to question 4 be the same with replacement? Explain what assumption each method makes.${lines(1)}`,
        `In a group of 80 pupils, 35 have a dog, 20 have a cat and 8 have both. Show this in a two-way table or a Venn diagram. Find P(has a cat, given that they have a dog) and P(has a dog, given that they have a cat).${HI}<div class="pp-draw pp-short"></div>`,
        `P(A) = 0.5, P(B) = 0.4 and P(A and B) = 0.2. Find P(A or B) and P(A given B). Are A and B independent? How do you know?${HI}${lines(2)}`])}`,
    answers: answersPage(h, "Combined events", ["24; 1000; 24 (4 × 3 × 2 × 1)", "H1, H2, H3, H4, T1, T2, T3, T4 (8 outcomes); P(H and even) = 2/8 = ¼", "0.3 × 0.3 = 0.09; 2 × 0.3 × 0.7 = 0.42; 1 − 0.7 × 0.7 = 0.51",
      "3/8 × 2/7 = 6/56 = 3/28; 5/8 × 4/7 + 3/28 = 20/56 + 6/56 = 26/56 = 13/28", "No. With replacement the second pick doesn't depend on the first (independent: 3/8 × 3/8); without replacement it does (dependent), because there's one counter fewer",
      "Dog only 27, cat only 12, both 8, neither 33. P(cat given dog) = 8/35; P(dog given cat) = 8/20 = ⅖", "P(A or B) = 0.5 + 0.4 − 0.2 = 0.7; P(A given B) = 0.2 ÷ 0.4 = 0.5. Yes: P(A) × P(B) = 0.2 = P(A and B), and P(A given B) = P(A)"])
  }));

  const SCATTER = [[1, 32], [2, 38], [2, 45], [3, 40], [3, 50], [4, 52], [5, 55], [5, 61], [6, 58], [7, 70], [8, 68], [8, 76], [9, 80], [10, 84]];
  const SALES = [12, 30, 41, 15, 14, 33, 45, 17];
  add("paper-ks4-samples", KS4("samples-time-series-and-scatter-graphs"), "Data and samples", "Fair samples, estimating for a population, a time series graph, and a scatter graph with correlation, prediction and causation.", (who, h) => ({
    pupil: `${h.sheetHead("Data and samples", who)}
      ${q4([`A council wants to know how much exercise teenagers in a town do. Which sample is best, and why? &nbsp; A: 50 people at a gym &nbsp; B: 50 pupils chosen at random from each secondary school's register &nbsp; C: your friends${lines(1)}`,
        `In a random sample of 80 pupils, 15 are left-handed. Estimate how many of the school's 1200 pupils are left-handed. ${blank(3)} What could make this estimate unreliable? ${lines(1)}`])}
      <div class="pp-q"><p><b>3.</b> Ice cream sales (thousands) each quarter for two years:</p>
        <table class="pp-table"><tr><th>Quarter</th>${["Y1 Q1", "Q2", "Q3", "Q4", "Y2 Q1", "Q2", "Q3", "Q4"].map(q => `<td class="pp-c" style="font-size:10pt">${q}</td>`).join("")}</tr><tr><th>Sales</th>${SALES.map(s => `<td class="pp-c">${s}</td>`).join("")}</tr></table>
        <div class="pp-side">${plot(0, 8, 0, 50, 34, 3.6, 1, 10, () => "", ["quarter", "sales"], 1, 5)}<div><p>Plot the time series. Describe the trend and the seasonal pattern.</p>${lines(3)}</div></div></div>
      <div class="pp-q pp-side" style="grid-template-columns:1fr auto"><div><p><b>4.</b> The scatter graph shows hours of revision and test scores.</p><p>a) Describe the correlation. ${blank(5)}</p><p>b) Draw a line of best fit. Estimate the score for 6½ hours. ${blank(3)}</p>
        <p>c) Why shouldn't you use the line to predict a score for 30 hours?${lines(1)}</p><p>d) Does this prove that revising more causes higher scores? Explain.${lines(1)}</p></div>
        ${plot(0, 10, 0, 100, 28, 2.4, 1, 10, (X, Y) => SCATTER.map(([x, y]) => dotAt(X, Y, x, y)).join(""), ["hours", "score"], 0.5, 5)}</div>`,
    answers: answersPage(h, "Data and samples", ["B: it's random and from every school, so it represents the population. A and C are biased: gym-goers exercise more than most, and friends are alike",
      "15/80 × 1200 = 225. The sample might not be random, or 80 might be too small to represent the school", "Points plotted and joined. The trend rises slightly (each quarter is a little higher in year 2); sales peak in Q3 (summer) and are lowest in Q1",
      "a) strong positive correlation b) about 65 (accept 61 to 68) c) 30 hours is far outside the data (extrapolation), and scores can't go above 100 d) No: correlation doesn't show cause. Other factors (interest, ability, attendance) may affect both"])
  }));

  add("paper-ks4-distributions", KS4("histograms-cumulative-frequency-and-box-plots"), "Distributions", "Grouped data, a cumulative frequency graph with median and quartiles, comparing box plots, and a histogram with unequal classes.", (who, h) => ({
    pupil: `${h.sheetHead("Distributions", who)}
      <div class="pp-q"><p><b>1.</b> The times 40 people took to finish a puzzle.</p>
        <table class="pp-table"><tr><th>Time t (minutes)</th>${["0 < t ≤ 10", "10 < t ≤ 20", "20 < t ≤ 30", "30 < t ≤ 40", "40 < t ≤ 50"].map(c => `<td class="pp-c" style="font-size:10pt">${c}</td>`).join("")}</tr>
          <tr><th>Frequency</th>${[4, 10, 14, 8, 4].map(f => `<td class="pp-c">${f}</td>`).join("")}</tr><tr><th>Cumulative frequency</th>${"<td></td>".repeat(5)}</tr></table>
        <p>a) Which is the modal class? ${blank(4)} b) Estimate the mean time. ${blank(4)}</p></div>
      <div class="pp-q pp-side">${plot(0, 50, 0, 40, 6, 5.5, 10, 5, () => "", ["t", "cf"], 2, 2)}<div><p><b>2.</b> Complete the cumulative frequency row, and draw the cumulative frequency graph.${HI}</p>
        <p>Estimate the median ${blank(3)}, the lower quartile ${blank(3)}, the upper quartile ${blank(3)} and the interquartile range ${blank(3)}</p></div></div>
      ${q4([`Draw box plots for two classes' test scores on one scale, then compare the classes in two ways.${HI}<br>Class A: lowest 12, lower quartile 20, median 26, upper quartile 31, highest 40. &nbsp; Class B: lowest 15, lower quartile 22, median 24, upper quartile 27, highest 35.
          ${svg(560, 60, `<line x1="20" y1="45" x2="540" y2="45" class="pp-axis"/>${[10, 15, 20, 25, 30, 35, 40, 45].map(v => `<line x1="${20 + (v - 10) * 14.8}" y1="40" x2="${20 + (v - 10) * 14.8}" y2="50" class="pp-axis"/><text x="${20 + (v - 10) * 14.8}" y="60" text-anchor="middle" class="pp-small">${v}</text>`).join("")}`, "pp-wide")}${lines(2)}`,
        `Heights of 90 plants: 150 < h ≤ 160: 20; 160 < h ≤ 165: 15; 165 < h ≤ 170: 25; 170 < h ≤ 185: 30. Work out the frequency density of each class, to draw a histogram.${HI} ${blank(10)}`,
        `A histogram bar for 30 < t ≤ 45 has a frequency density of 2.4. How many values are in that class? ${blank(3)}`,
        `Why does a histogram show continuous data better than a bar chart?${lines(1)}`], 3)}`,
    answers: answersPage(h, "Distributions", ["Cumulative frequencies 4, 14, 28, 36, 40. a) 20 < t ≤ 30 b) (5 × 4 + 15 × 10 + 25 × 14 + 35 × 8 + 45 × 4) ÷ 40 = 980 ÷ 40 = 24.5 minutes",
      "Plotted at (10, 4), (20, 14), (30, 28), (40, 36), (50, 40), starting at (0, 0). Median (20th value) about 24; lower quartile (10th) about 16; upper quartile (30th) about 32.5; interquartile range about 16.5 (accept readings within 1 minute)",
      "Class A has the higher median (26 against 24), so did better on average; Class B has the smaller interquartile range (5 against 11) and range (20 against 28), so its scores were more consistent",
      "20 ÷ 10 = 2; 15 ÷ 5 = 3; 25 ÷ 5 = 5; 30 ÷ 15 = 2", "2.4 × 15 = 36", "There are no gaps between the bars, so it covers every value, and with frequency density the area shows the frequency, even when the classes are different widths"])
  }));

  add("paper-ks4-shakespeare", KS4("shakespeare-language-character-and-context"), "Shakespeare scene study", "For any scene from the play being studied: what happens, a character in quotations, context, staging and a paragraph.", (who, h) => ({
    pupil: `${h.sheetHead("Shakespeare scene study", who)}
      <div class="pp-cols">${box("Play, act and scene", lines(1))}${box("What happens, in three steps", lines(2))}</div>
      <h2 class="ws-sub">Character focus: ${blank(10)}</h2>
      <table class="pp-table"><tr><th>Quotation</th><th>What it shows about the character</th><th>A key word, and what it suggests</th></tr>${"<tr><td style=\"height:44px\"></td><td></td><td></td></tr>".repeat(3)}</table>
      ${box("A method Shakespeare uses (soliloquy, aside, dramatic irony, imagery, a change in verse or prose…) and its effect", lines(2))}
      ${box("Context: one belief or idea from Shakespeare's time that shapes this scene, and how it changes what the scene means", lines(2))}
      <div class="pp-cols">${box("How I'd stage the key moment (movement, voice, silence)", lines(2))}${box("How the audience then might react, and how we react now", lines(2))}</div>
      ${box("How does Shakespeare present this character in the scene? Write a paragraph.", lines(6))}`,
    answers: lookForPage(h, "Shakespeare scene study", ["An accurate account of what happens, in sequence", "Short, well-chosen quotations, with comments on what they show, not just what they say",
      "A key word explored for its connotations or double meaning", "A dramatic method named accurately, with its effect on the audience", "Context linked to a specific moment, not bolted on as general history",
      "A personal, thoughtful view of how the scene could be staged and received", "A paragraph with a clear point, evidence, analysis of method and a link to context"])
  }));

  const POEM_BECK = ["Above the farm the little beck", "Runs singing down its bed of stone,", "And there I knelt, a ragged speck,", "And drank the cold, and was alone.", "",
    "The hills stood round like patient kings,", "The heather burned with purple light;", "I did not know the names of things,", "But knew the world was large and bright.", "",
    "Now grey streets hold me, year on year,", "And yet, when all the noise is gone,", "I hear that water, cold and clear,", "Still singing, singing, running on."];
  const POEM_CANAL = ["Someone has dropped a trolley in the canal.", "It lies on its side like a tired animal,", "one wheel turning when the barges pass.", "",
    "Under the bridge, a heron", "stands in its grey coat, waiting", "for the city to forget it is there.", "",
    "I stop here every morning.", "Not for long. Long enough", "to watch the water carry the light", "somewhere I am not going."];
  const poem = (title, ls) => `<p class="pp-passage" style="font-size:11pt"><b>${title}</b><br>${ls.map(l => l || "&nbsp;").join("<br>")}</p>`;
  add("paper-ks4-two-poems", KS4("poetry-analysing-and-comparing-poems"), "Two poems", "Two original poems about water and memory: language, form and structure in each, then a critical comparison.", (who, h) => ({
    pupil: `${h.sheetHead("Two poems", who)}
      <div class="pp-cols">${poem("The Beck", POEM_BECK)}${poem("Canal, Monday", POEM_CANAL)}</div>
      ${q4([`What is each poem about on the surface, and what is it really about? ${lines(2)}`,
        `Choose an image from each poem. What does it suggest, and why is it effective?${lines(2)}`,
        `Compare the form and structure: rhyme, rhythm, stanzas and line breaks. How does each poem's form suit what it says?${lines(2)}`,
        `Look again at the last stanza of each poem. How does each speaker feel about where they are now? Use a quotation from each.${lines(2)}`,
        `Which poem do you find more powerful? Explain, comparing the poets' methods.${lines(2)}`])}`,
    answers: lookForPage(h, "Two poems", ["The Beck: a remembered childhood moment in nature, and how that memory still sustains the speaker in a grey city. Canal, Monday: a moment of stillness in a city, and quiet longing for a different life",
      "Images such as \"patient kings\" (the hills as calm, protective, powerful), \"heather burned\" (vivid, alive), the trolley \"like a tired animal\" (the city's neglect, and perhaps the speaker's weariness), the heron \"waiting / for the city to forget it\" (nature surviving unnoticed)",
      "The Beck uses regular quatrains, rhyme (ABAB) and steady iambic rhythm, like the steady stream and the security of memory. Canal, Monday is free verse in tercets, with enjambment and short sentences (\"Not for long.\") that feel like real, hesitant thought",
      "Both turn in the last stanza from the place to the speaker. The Beck ends with comfort: the water is \"Still singing, singing, running on\". Canal, Monday ends with regret: the light goes \"somewhere I am not going\"",
      "A comparison that links method to effect in both poems, with a clear personal judgement; accept either poem if it's justified"],
      "Both poems were written for PopSpell. The Beck echoes the Romantic poets' memory of nature; Canal, Monday is contemporary free verse.")
  }));

  const HARRIET = "My dear Sister,<br>You will scarcely credit it, but I have travelled upon the railway, and I am alive to tell of it. We left the station at a quarter past eight, and within a few minutes the engine had gathered such a speed that the hedges flew past like the pages of a book turned by the wind. A gentleman opposite assured me that we were going at near thirty miles in the hour. I confess I held very tightly to my seat. The noise was considerable, and a great quantity of smoke and cinders blew in at the window, so that my new bonnet is quite spoiled. Yet I cannot pretend I was not thrilled. The journey which once took our father the best part of a day by coach was accomplished in less than three hours. Mother fears that such speed cannot be good for the constitution. I believe the world is changing, and I would rather change with it than be left upon the platform.<br>Your affectionate sister, Harriet";
  const COMMUTER = "<b>Commuter diary: day 212</b><br>The 7:42 was cancelled again this morning, so I squeezed onto the 7:58 with what felt like half the town. Forty minutes standing with my face in a stranger's rucksack. To be fair, when the trains run, they're quick: 60 miles in under an hour, which my grandad says would have been unthinkable when he started work. The wifi worked for exactly four minutes. I spend £4,200 a year on my season ticket, and most days I feel like I'm paying for the privilege of being late. And yet. Somewhere past the reservoir, the sun came up over the fields and everyone in the carriage went quiet and looked out of the window, just for a moment. I'll complain again tomorrow. But I did notice.";
  add("paper-ks4-two-journeys", KS4("summary-and-synthesis-across-two-non-fiction-texts"), "Two journeys", "A 19th-century letter and a 21st-century blog about train journeys: true statements, a summary of differences, and usefulness.", (who, h) => ({
    pupil: `${h.sheetHead("Two journeys", who)}
      ${read4(`<b>Source A, a letter written in the 1840s.</b> ${HARRIET}`)}
      ${read4(`<b>Source B, a blog post written this century.</b> ${COMMUTER}`)}
      <div class="pp-q"><p><b>1.</b> Read Source A again. Tick the <b>four</b> statements that are true.</p>
        <div class="pp-cols">${["A The train left at a quarter past eight.", "B Harriet sat beside a gentleman.", "C A passenger said the train was going at nearly thirty miles an hour.", "D Harriet's bonnet was damaged by smoke and cinders.",
          "E The train took longer than the coach.", "F Harriet's mother approves of the railway.", "G Harriet found the journey exciting.", "H The train was quiet."].map(s => `<span class="pp-tick">☐ ${s}</span>`).join("")}</div></div>
      ${q4([`Both writers describe a train journey. Write a summary of the differences between their experiences, using details from both sources.${lines(4)}`,
        `Scan Source B for two facts and two opinions. ${lines(1)}`,
        `A historian wants to know how people felt about train travel. How useful is each source, and why?${lines(2)}`], 2)}`,
    answers: answersPage(h, "Two journeys", ["A, C, D and G",
      "Differences such as: Harriet is new to the railway and thrilled by its speed (\"I cannot pretend I was not thrilled\"); the blogger takes it every day and is frustrated (\"cancelled again\"). Harriet compares it with a coach and sees progress; the blogger compares it with the cost and sees poor value. Harriet's discomfort is smoke and noise; the blogger's is crowding and delays. Both are moved by the view: Harriet by the speed, the blogger by a sunrise. Look for synthesis (both texts together), inference, and the pupil's own words",
      "Facts: the 7:42 was cancelled; 60 miles in under an hour; the season ticket costs £4,200. Opinions: \"they're quick\" (to be fair…), \"paying for the privilege of being late\", the wifi comment as a complaint",
      "Both are personal and one-sided, so they show feelings rather than typical facts. Source A shows the excitement and fears of early rail travel; Source B shows a modern commuter's view. Each is one person's experience on one day"],
      "Both sources were written for PopSpell: Source A in the style of the 1840s.")
  }));

  const FOUR_DAY = "<b>It's time for a four-day school week</b><br>Everyone knows that pupils are exhausted by Friday. In fact, a survey of 40 pupils at one school found that 9 out of 10 would prefer a four-day week, which proves that the whole country wants change. Schools that have tried it report happier pupils, and happier pupils obviously learn more. Critics will say that parents would struggle to find childcare on the fifth day, but these are the same people who have opposed every change in education for the last fifty years. Teachers, too, are worn out: one head teacher told me her staff \"have never been more tired\". A longer weekend would give families time together, cut energy bills for schools and reduce traffic on the roads. The only people who could possibly object are those who care more about tradition than about children. The four-day week is not a dream. It is common sense.";
  add("paper-ks4-weigh-evidence", KS4("evidence-inference-and-bias"), "Weighing the evidence", "An opinion piece to test: supported and unsupported claims, misused evidence, bias, inference and another reader's view.", (who, h) => ({
    pupil: `${h.sheetHead("Weighing the evidence", who)}${read4(FOUR_DAY)}
      ${q4([`Copy one claim that has some evidence, and one that has none.${lines(2)}`,
        `How is the survey evidence misused? Give two reasons.${lines(2)}`,
        `Find an example of bias or an unfair attack on people who disagree. Why is it unfair?${lines(2)}`,
        `What can you infer about the writer's attitude to critics? Support your inference with a quotation.${lines(2)}`,
        `What evidence would you want before you agreed with the writer?${lines(2)}`,
        `Another reader might find this article convincing. Why might they? Do you agree with them?${lines(2)}`])}`,
    answers: lookForPage(h, "Weighing the evidence", ["Some evidence: the survey, or the head teacher's quotation. No evidence: \"Everyone knows…\", \"happier pupils obviously learn more\", the claims about energy bills and traffic",
      "40 pupils at one school is a tiny, unrepresentative sample; pupils aren't the whole country; a survey of preferences can't \"prove\" anything; we don't know how the question was asked",
      "\"the same people who have opposed every change…\" and \"The only people who could possibly object…\" attack people rather than answering their argument; the childcare worry is raised and then dismissed",
      "Contempt or impatience, for example \"could possibly object\" or \"care more about tradition than about children\", with the inference explained",
      "Large, fair studies of results, attendance and wellbeing in schools that tried it; parents' and employers' views; costs",
      "A fair account of why it might persuade (confident tone, rhetorical techniques, appealing benefits, a feeling many share), weighed against its weaknesses"],
      "The article was written for PopSpell.")
  }));

  add("paper-ks4-theme-tracker", KS4("whole-novels-themes-characters-and-a-personal-response"), "Theme tracker", "For the novel being read: a theme traced through the book, a character's change, a personal response and another reading.", (who, h) => ({
    pupil: `${h.sheetHead("Theme tracker", who)}
      <div class="pp-cols">${box("Novel and writer", lines(1))}${box("The theme I'm tracking", lines(1))}</div>
      <table class="pp-table"><tr><th>Where</th><th>What happens</th><th>Quotation</th><th>What it shows about the theme</th></tr>${["Beginning", "Middle", "End"].map(w => `<tr><td>${w}</td><td style="height:48px"></td><td></td><td></td></tr>`).join("")}</table>
      <div class="pp-cols">${box("A character at the start", lines(2))}${box("The same character at the end, and what changed them", lines(2))}</div>
      ${box("How a setting or event links to the theme", lines(2))}
      ${box("My reading: what I think the writer is saying about this theme", lines(3))}
      ${box("A different reading someone could make, with evidence, and how convincing I find it", lines(3))}
      ${box("Another book I chose to read for interest, and whether I'd recommend it", lines(1))}`,
    answers: lookForPage(h, "Theme tracker", ["A theme stated as an idea (such as \"power corrupts\" or \"loneliness\"), not just a topic or the plot", "Moments from across the novel, showing how the theme develops",
      "Well-chosen quotations with comments on what they suggest", "A character's change explained, with its cause", "A personal response that is informed by the text",
      "A different interpretation stated fairly, with evidence, and evaluated rather than dismissed", "Evidence of independent reading for challenge and enjoyment"])
  }));

  add("paper-ks4-describe-narrate", KS4("descriptive-and-narrative-writing"), "Describe and narrate", "Plan and open a description or a story: purpose and viewpoint, senses, structure, sentence variety and an opening paragraph.", (who, h) => ({
    pupil: `${h.sheetHead("Describe and narrate", who)}
      <p>Choose one task. &nbsp; <b>A:</b> Describe a railway station late at night. &nbsp; <b>B:</b> Write a story that begins: \"The letter had been waiting for three days.\"</p>
      <div class="pp-cols">${box("My task, purpose and audience", lines(1))}${box("Viewpoint (first or third person) and tense", lines(1))}</div>
      <div class="pp-cols3">${box("I see…", lines(2))}${box("I hear…", lines(2))}${box("I feel, smell or taste…", lines(2))}</div>
      ${box("Structure: how will it open, shift (in time, place or focus) and end? An echo of the opening?", `<div class="pp-cols3">${["Opening", "Shift or turning point", "Ending"].map(t => `<div><p>${t}</p>${lines(1)}</div>`).join("")}</div>`)}
      ${box("One strong image (a metaphor or simile) I will use", lines(1))}
      ${box("Sentences for effect: a short one, a long one that builds, and one that starts with a verb or adverb", lines(3))}
      ${box("My opening paragraph", lines(7))}`,
    answers: lookForPage(h, "Describe and narrate", ["A clear sense of purpose and audience, with a consistent viewpoint and tense", "Detail from more than one sense, chosen for effect rather than listed",
      "A deliberate structure: a shift in focus or time, and an ending that links back", "Imagery that is original and fits the mood", "Sentences varied on purpose, for pace and emphasis",
      "Accurate spelling, punctuation and paragraphing", "Emotional impact: the reader is made to feel something"])
  }));

  add("paper-ks4-argument", KS4("writing-to-argue-and-persuade"), "Make the argument", "Name rhetorical devices in examples, then plan and open an argument about voting at 16.", (who, h) => ({
    pupil: `${h.sheetHead("Make the argument", who)}
      <div class="pp-q"><p><b>1.</b> Name the device in each sentence: rhetorical question, antithesis, parenthesis, list of three, anecdote or statistic.</p>
        <table class="pp-table">${["Is a few minutes of convenience really worth a lifetime of litter?", "We were promised a park; we were given a car park.", "The council – which, remember, closed the youth club last year – now says it cares about young people.",
          "It is cheaper, it is cleaner and it is fairer.", "Last winter, my neighbour waited two hours in the cold for a bus that never came.", "Three in five young people say they have nowhere safe to meet."].map(s => `<tr><td>${s}</td><td style="width:28%"></td></tr>`).join("")}</table></div>
      <h2 class="ws-sub">2. Plan: \"Young people should be allowed to vote at 16.\" Argue your view.</h2>
      <div class="pp-cols">${box("Form (letter, article or speech) and audience", lines(1))}${box("My view, in one sentence", lines(1))}</div>
      <table class="pp-table"><tr><th>Point, in order of strength</th><th>Evidence or example</th><th>Device I'll use</th></tr>${"<tr><td style=\"height:40px\"></td><td></td><td></td></tr>".repeat(3)}</table>
      ${box("The best argument against my view, and my answer to it", lines(2))}
      ${box("My opening paragraph", lines(6))}`,
    answers: answersPage(h, "Make the argument", ["Rhetorical question; antithesis; parenthesis; list of three; anecdote; statistic",
      "Look for: a clear view; points in a deliberate order, each with evidence; a counter-argument dealt with fairly; devices chosen for the audience, not as a checklist; Standard English and a register that suits the form"],
      "In question 1, the statistic is made up for the exercise. Ask where a real one would come from.")
  }));

  add("paper-ks4-from-notes", KS4("writing-from-notes-and-information-provided-by-others"), "From key points to a letter", "Key points from a presentation about a youth centre: choose and order them, then write a formal letter.", (who, h) => ({
    pupil: `${h.sheetHead("From key points to a letter", who)}
      ${box("Key points from a presentation by the Riverside Youth Centre", `<ul style="margin:2px 0;padding-left:20px">${["Open Monday to Friday, 4pm to 8pm", "About 120 young people use it each week", "Proposal: open on Saturdays, 10am to 4pm",
        "Saturday opening would cost £9,000 a year, for staff and heating", "Local businesses have offered £3,000", "Ideas for Saturdays: a cooking club, homework help, five-a-side football",
        "In a survey of members, 85 of 120 said they would come on Saturdays", "Some neighbours worry about noise; activities would move indoors after 3pm", "The centre's minibus is 12 years old"].map(p => `<li>${p}</li>`).join("")}</ul>`)}
      <p><b>Task:</b> Write a letter to the council's leisure committee asking it to pay for Saturday opening.</p>
      <div class="pp-cols">${box("Points I'll use, numbered in order", lines(3))}${box("Points I'll leave out, and why", lines(3))}</div>
      ${box("Turn one note into a full sentence for the letter", lines(2))}
      ${box("My letter: the address, date and greeting, then the opening paragraph", lines(6))}
      ${box("My closing paragraph: the request, and the sign-off", lines(3))}`,
    answers: lookForPage(h, "From key points to a letter", ["Points chosen for the purpose: demand (85 of 120), the cost and the £3,000 offered (so £6,000 is needed), the activities, and the plan for noise",
      "Points left out for a reason (the minibus is off the point)", "Notes turned into fluent sentences in the pupil's own words, with figures used accurately",
      "Formal letter layout, an appropriate greeting and sign-off (Dear… / Yours faithfully or sincerely)", "A logical order, with paragraphs", "Standard English and a polite, persuasive register",
      "A clear request at the end"])
  }));

  const SHELTER = "Their are lots of reasons to volunteer at Hilltop Animal Shelter. You get to help animals. Its really good. Last year we look after over 300 dogs and cats and alot of them was found new homes. Volunteers walks the dogs, clean the kennels and they also helped with fundraising. Also the shelter is easy to get to as the number 12 bus stops outside. If you only have an hour a week, you could still make a difference. we need you're help. Volunteering looks good on a CV to. Please sign up today.";
  add("paper-ks4-edit", KS4("revising-editing-and-proof-reading"), "Edit for impact", "Revise, edit and proof-read a leaflet paragraph in three passes, then improve the whole piece.", (who, h) => ({
    pupil: `${h.sheetHead("Edit for impact", who)}
      <p>This is a draft of a leaflet asking people to volunteer at an animal shelter.</p>${read4(SHELTER)}
      ${box("Pass 1, revise: does it persuade? What's weak, missing, or in the wrong place?", lines(3))}
      ${box("Pass 2, edit: rewrite the first three sentences so they grab the reader", lines(3))}
      ${box("Pass 3, proof-read: find and correct at least eight errors in spelling, punctuation and grammar", lines(4))}
      ${box("Now write the whole paragraph again, improved", lines(7))}`,
    answers: answersPage(h, "Edit for impact", ["Revise: the opening is flat; \"You get to help animals. Its really good.\" is vague; the bus detail interrupts the reasons and belongs near the end; there's no emotional appeal or detail",
      "Corrections: Their → There; Its → It's; look → looked; alot → a lot; was → were; Volunteers walks → walk; helped → help (keep the present tense); we → We; you're → your; to → too",
      "A stronger version starts with impact (for example, a question or a fact: \"Last year, over 300 dogs and cats found new homes at Hilltop. Could you help the next 300?\"), groups what volunteers do, keeps one tense, puts practical details and the request together at the end"],
      "Ask the pupil to explain three changes: one for impact, one for clarity and one for accuracy.")
  }));

  add("paper-ks4-grammar-effect", KS4("grammar-and-vocabulary-for-effect"), "Grammar for effect", "Name grammatical features in short extracts and explain their effect, rewrite a sentence for three effects, and use new vocabulary.", (who, h) => ({
    pupil: `${h.sheetHead("Grammar for effect", who)}
      <div class="pp-q"><p><b>1.</b> Name the grammatical feature in each extract and explain its effect.</p>
        <table class="pp-table"><tr><th>Extract</th><th>Feature</th><th>Effect</th></tr>${["He waited. Nothing. Then the handle turned.", "Mistakes were made, and the money was lost.", "Although the storm had passed, the village did not sleep.",
          "The old, cracked, forgotten lighthouse leaned into the wind.", "You must act now; tomorrow may be too late.", "Slowly, painfully, she climbed."].map(s => `<tr><td>${s}</td><td style="width:22%"></td><td style="width:38%;height:40px"></td></tr>`).join("")}</table></div>
      <div class="pp-q"><p><b>2.</b> Rewrite \"The dog ran across the road.\" three ways.</p><p>To build tension: ${lines(1)}</p><p>To be funny: ${lines(1)}</p><p>As a formal report: ${lines(1)}</p></div>
      <div class="pp-q"><p><b>3.</b> Match each term to its example: &nbsp; subordinate clause &nbsp; · &nbsp; modal verb &nbsp; · &nbsp; noun phrase &nbsp; · &nbsp; passive voice &nbsp; · &nbsp; adverbial</p>
        <div class="pp-next"><span>a) \"the girl in the red coat\" ${blank(5)}</span><span>b) \"might\" ${blank(5)}</span><span>c) \"The window was broken.\" ${blank(5)}</span><span>d) \"after the match\" ${blank(5)}</span><span>e) \"because it was late\" ${blank(5)}</span></div></div>
      ${box("4. A new word or construction from my reading, what it means or does, and my own sentence using it", lines(3))}`,
    answers: answersPage(h, "Grammar for effect", ["Short sentences and a minor sentence (\"Nothing.\"): slow the pace and build tension. Passive voice: hides who made the mistakes, avoiding blame. Fronted subordinate clause: delays the main point and sets up a contrast. Expanded noun phrase (a list of adjectives): a detailed image of neglect. Modal verbs (must, may) and a semicolon: urgency, and the contrast between certainty and possibility. Fronted adverbials: slow the sentence down, so we feel the effort",
      "Look for deliberate choices: short sentences or delay for tension; exaggeration or an unexpected detail for humour; the passive, formal vocabulary and no emotion for a report",
      "a) noun phrase b) modal verb c) passive voice d) adverbial e) subordinate clause", "A word or construction used accurately and on purpose in their own sentence"])
  }));

  const TRANSCRIPT = "so basically right (.) me and my mate was walking home yeah and (.) there's this like massive dog (.) and it just (.) it just comes running at us (.) I was like no way (.) honestly I ain't never ran so fast in my life";
  add("paper-ks4-registers", KS4("spoken-and-written-language-registers-and-standard-english"), "Spoken, written and Standard English", "A transcript of spontaneous speech: spoken features, non-standard forms, rewriting in Standard English, and choosing a register.", (who, h) => ({
    pupil: `${h.sheetHead("Spoken, written and Standard English", who)}
      <p>A transcript of someone telling a story to a friend. (.) shows a short pause.</p>${read4(TRANSCRIPT)}
      ${q4([`Find examples of these features of spontaneous speech: &nbsp; fillers ${blank(5)} &nbsp; a false start or repetition ${blank(5)} &nbsp; the present tense for past events ${blank(5)} &nbsp; a way of reporting what someone said or thought ${blank(4)}`,
        `Find two forms that aren't Standard English, and write the Standard English version of each.${lines(2)}`,
        `Rewrite the story in written Standard English, as if for a school magazine.${lines(3)}`,
        `Is \"I ain't never ran\" wrong? Explain when it would and wouldn't be appropriate.${lines(2)}`,
        `Write two messages saying you'll be late: one text to a friend, and one email to an employer. Then explain two differences in register.${lines(4)}`])}`,
    answers: answersPage(h, "Spoken, written and Standard English", ["Fillers: so, basically, right, yeah, like, honestly. False start or repetition: \"it just (.) it just\". Present tense for the past: \"there's\", \"comes\". Reporting: \"I was like\"",
      "\"me and my mate was\" → \"my friend and I were\"; \"I ain't never ran\" → \"I have never run\" (also \"massive\" is informal)",
      "For example: \"My friend and I were walking home when a huge dog came running towards us. I have never run so fast in my life.\"",
      "It isn't Standard English, but it follows the regular rules of some spoken varieties of English, so it's fine with friends or in dialogue in a story. It isn't appropriate where Standard English is expected: formal writing, an interview, an exam",
      "The friend's text: informal, short, maybe abbreviations or emoji. The email: Standard English, a greeting, full sentences, an apology and a reason, a polite sign-off"])
  }));

  add("paper-ks4-speech-planner", KS4("formal-presentations-and-debates"), "Speech planner", "Plan a formal presentation or debate speech, prepare for questions, and act on feedback.", (who, h) => ({
    pupil: `${h.sheetHead("Speech planner", who)}
      <div class="pp-cols">${box("Topic", lines(1))}${box("Purpose and audience", lines(1))}</div>
      ${box("Hook: the first thing I'll say (a question, a story, a striking fact)", lines(2))}
      <table class="pp-table"><tr><th>Point</th><th>Evidence or example</th></tr>${"<tr><td style=\"height:40px\"></td><td></td></tr>".repeat(3)}</table>
      ${box("For a debate: the other side's best point, and my rebuttal", lines(2))}
      ${box("Ending and call to action", lines(2))}
      ${box("Delivery: tick what I'll practise", tick(["volume", "pace", "pauses", "eye contact", "gesture", "Standard English", "cue cards, not a script"]))}
      <table class="pp-table"><tr><th>A question I might be asked</th><th>My answer</th></tr>${"<tr><td style=\"height:34px\"></td><td></td></tr>".repeat(3)}</table>
      ${box("After: feedback I was given, and what I'll do differently", lines(2))}`,
    answers: lookForPage(h, "Speech planner", ["Information and ideas selected and organised for the purpose and audience", "An opening that engages, and an ending with a clear call to action",
      "Evidence for each point; for a debate, a fair rebuttal", "Confident, audible delivery: varied pace and pauses, eye contact, Standard English", "Questions answered relevantly and politely, and feedback listened to and acted on"])
  }));

  const CHARITY = [["Maya (chair)", "We've got ten minutes to choose one idea for the charity day. Let's hear everyone first. Josh?"], ["Josh", "Sponsored silence. Easy, and it raises loads."],
    ["Priya", "That's a good start, but would people actually pay for that? Last year's quiz raised £300."], ["Josh", "The quiz was boring."],
    ["Maya", "Let's stick to the ideas, not whether things were boring. Priya, what made the quiz work?"], ["Priya", "Everyone could join in, and parents came too."],
    ["Sam", "Building on that, what if we did a quiz with a sponsored silence round?"], ["Maya", "So far we have two ideas, a sponsored silence and a quiz, and Sam's suggested combining them. Josh, could that work?"],
    ["Josh", "Yeah, actually. As long as the silence bit is short."]];
  add("paper-ks4-discussion", KS4("group-discussion-leading-listening-and-challenging"), "Leading a discussion", "Evaluate a group discussion (leading, building on, challenging), then plan and lead one of your own.", (who, h) => ({
    pupil: `${h.sheetHead("Leading a discussion", who)}
      <p class="pp-passage" style="font-size:11pt">${CHARITY.map(([w, t]) => `<b>${w}:</b> ${t}`).join("<br>")}</p>
      ${q4([`Give two things Maya does to lead and manage the discussion.${lines(2)}`,
        `Find an example of someone building on another's idea, and of someone challenging courteously.${lines(2)}`,
        `Which contribution doesn't help the group? How did Maya deal with it?${lines(1)}`,
        `Who uses evidence, and how does it help?${lines(1)}`])}
      <h2 class="ws-sub">Your turn: lead a discussion</h2>
      <div class="pp-cols">${box("The question and the goal", lines(1))}${box("Time limit and roles (chair, summariser, questioner)", lines(1))}</div>
      ${box("Phrases I'll use", tick(["\"Let's hear from…\"", "\"Building on that…\"", "\"Can you clarify…?\"", "\"I see it differently, because…\"", "\"So far we've agreed…\"", "\"We've got two minutes left.\""]))}
      ${box("After: what we decided, one point I challenged, and how I involved everyone", lines(3))}`,
    answers: lookForPage(h, "Leading a discussion", ["Maya sets the goal and time, invites everyone in turn, keeps to the ideas when Josh is dismissive, asks a question to draw Priya out, summarises, and checks Josh agrees",
      "Building on: Sam (\"Building on that…\"). Challenging courteously: Priya (\"That's a good start, but…\"), with evidence", "Josh's \"The quiz was boring.\" is dismissive and gives no reason; Maya steers back to the ideas without attacking him",
      "Priya: the £300 from last year's quiz gives a fact to compare against, not just opinion", "In their own discussion: a clear goal and time limit, everyone involved, ideas built on and challenged politely, a summary and a decision reached"],
      "The discussion was written for PopSpell.")
  }));

  const LAST_BUS = [["", "A bus stop at night. ALEX is sitting. JO runs on, out of breath."], ["JO", "Has it gone?"], ["ALEX", "(not looking up) Ten minutes ago."], ["JO", "Ten minutes. (Pause.) You could have said."],
    ["ALEX", "Said what? I didn't know you were coming."], ["JO", "You always know. (Silence.) You always know, Alex."], ["ALEX", "(standing) Don't start. Not here."], ["JO", "Where, then? Where would you like me to start?"],
    ["", "A long silence. Headlights sweep across them both."], ["ALEX", "That's not ours."], ["JO", "No. (Sitting down.) None of them are."]];
  add("paper-ks4-perform", KS4("performing-scripts-and-poetry"), "Perform it", "A short original script to mark up and perform two ways, then a poem to perform, with reflection on how choices change meaning.", (who, h) => ({
    pupil: `${h.sheetHead("Perform it", who)}
      <p><b>The Last Bus</b> &nbsp; Mark up the script: underline words to stress, / for a pause, // for a silence, and write tone, volume and movement in the margin.</p>
      <table class="pp-table">${LAST_BUS.map(([w, t]) => `<tr><td style="width:14%">${w ? `<b>${w}</b>` : ""}</td><td>${w ? t : `<i>${t}</i>`}</td><td style="width:30%"></td></tr>`).join("")}</table>
      ${box("Improvise: what happened between Alex and Jo before this scene?", lines(2))}
      <div class="pp-cols">${box("Performance 1: Jo is…", lines(2))}${box("Performance 2: Jo is…", lines(2))}</div>
      ${box("How did the meaning of \"None of them are\" change between the two performances?", lines(2))}
      ${box("A poem I will perform, where its silences and stillness go, and why", lines(3))}`,
    answers: lookForPage(h, "Perform it", ["Mark-up that shows deliberate choices of stress, pause, silence, tone and volume", "An improvisation that gives the characters a believable history (it may not be stated in the script)",
      "Two clearly different performances, for example Jo hurt in one and angry in the other", "An explanation of how the choices changed the meaning: \"None of them are\" can sound hopeless, bitter or gently sad",
      "Silence and stillness used for impact in the poem, with reasons linked to its meaning"],
      "The script was written for PopSpell.")
  }));


  /* ===== England key stage 3: the statements the Third and Fourth level lessons don't cover ===== */

  const KS3 = id => `lesson-england-${id}-years-7-to-9`;
  // A Venn diagram: two overlapping circles in a box, with set names and optional numbers in each region
  // (only A, both, only B, neither)
  const venn = (a, b, [onlyA = "", both = "", onlyB = "", neither = ""] = [], w = 300, hgt = 150) => svg(w, hgt,
    `<rect x="2" y="2" width="${w - 4}" height="${hgt - 4}" rx="6" class="pp-shape" style="fill:none"/>
    <circle cx="${w / 2 - 40}" cy="${hgt / 2 + 6}" r="52" class="pp-shape" style="fill:none"/><circle cx="${w / 2 + 40}" cy="${hgt / 2 + 6}" r="52" class="pp-shape" style="fill:none"/>
    <text x="${w / 2 - 80}" y="20" text-anchor="middle" class="pp-small">${a}</text><text x="${w / 2 + 80}" y="20" text-anchor="middle" class="pp-small">${b}</text>
    <text x="${w / 2 - 62}" y="${hgt / 2 + 11}" text-anchor="middle" class="pp-lab">${onlyA}</text><text x="${w / 2}" y="${hgt / 2 + 11}" text-anchor="middle" class="pp-lab">${both}</text>
    <text x="${w / 2 + 62}" y="${hgt / 2 + 11}" text-anchor="middle" class="pp-lab">${onlyB}</text><text x="${w - 22}" y="${hgt - 14}" text-anchor="middle" class="pp-lab">${neither}</text>`);

  add("paper-ks3-algebra", KS3("algebraic-notation-and-expanding-double-brackets"), "Algebra the short way", "Writing algebra the short way, fractions as coefficients, and expanding double brackets with a grid.", (who, h) => ({
    pupil: `${h.sheetHead("Algebra the short way", who)}
      ${q4([`Write each one the short way: &nbsp; p × q = ${blank(3)} &nbsp; n + n + n + n = ${blank(3)} &nbsp; 5 × a × b = ${blank(3)} &nbsp; m ÷ 4 = ${blank(3)} &nbsp; x × x × y = ${blank(3)} &nbsp; 0.5 × t = ${blank(3)}`,
        `Write each one out in full, using ×, ÷ and +: &nbsp; 3ab = ${blank(6)} &nbsp; c²d = ${blank(6)} &nbsp; ⅓y = ${blank(6)} &nbsp; k/2 = ${blank(6)}`,
        `Complete the grid to expand (x + 4)(x + 3), then simplify.
          <table class="pp-table" style="margin:4px 0;width:auto"><tr><th>×</th><th>x</th><th>+3</th></tr><tr><th>x</th><td style="width:4em"></td><td style="width:4em"></td></tr><tr><th>+4</th><td></td><td></td></tr></table>
          (x + 4)(x + 3) = ${blank(9)}`,
        `Expand and simplify: &nbsp; (x + 2)(x + 7) = ${blank(8)} &nbsp; (x + 5)(x − 1) = ${blank(8)} &nbsp; (x − 3)(x − 4) = ${blank(8)} &nbsp; (2x + 1)(x + 3) = ${blank(8)}`,
        `A rectangle is (x + 6) cm long and (x + 2) cm wide. Sketch it split into four parts, label each part's area, and write the total area as an expression.<div class="pp-draw pp-short"></div>`,
        `Expand (x + 5)². ${blank(8)} &nbsp; Ali says (x + 5)² = x² + 25. Explain what Ali has missed.${lines(1)}`,
        `Expand (x + 1)(x + 2)(x + 3). Do two brackets first.${lines(2)}`])}`,
    answers: answersPage(h, "Algebra the short way", ["pq, 4n, 5ab, m/4, x²y, ½t (not 0.5t)", "3 × a × b, c × c × d, ⅓ × y (or y ÷ 3), k ÷ 2",
      "x², 3x, 4x, 12: x² + 7x + 12", "x² + 9x + 14, x² + 4x − 5, x² − 7x + 12, 2x² + 7x + 3",
      "Parts x², 2x, 6x and 12: area = x² + 8x + 12 cm²", "x² + 10x + 25. Ali has missed the two 5x parts (the middle term): (x + 5)² means (x + 5)(x + 5)",
      "(x + 1)(x + 2) = x² + 3x + 2, then × (x + 3) = x³ + 6x² + 11x + 6"], "In question 4, watch the signs: −3 × −4 = +12.")
  }));

  add("paper-ks3-graphs", KS3("using-graphs-to-estimate-and-solve-and-geometric-sequences"), "Read it from the graph", "Estimating from graphs, solving simultaneous equations where lines cross, real-life graphs, and geometric sequences.", (who, h) => ({
    pupil: `${h.sheetHead("Read it from the graph", who)}
      <div style="display:flex;gap:14px;align-items:flex-start">
        <div style="flex:none">${plot(-1, 4, -1, 10, 30, 14, 1, 2, (X, Y) => curve(X, Y, x => x * x, -1, 3.15), ["x", "y"], 0.5, 1)}<p class="pp-small" style="margin:0;text-align:center">y = x²</p></div>
        <div>${q4([`Use the graph of y = x² to estimate: &nbsp; y when x = 1.5: ${blank(3)} &nbsp; y when x = 2.5: ${blank(3)} &nbsp; x when y = 3 (x is positive): ${blank(3)} &nbsp; x when y = 8 (x is positive): ${blank(3)}`,
          `On the grid, draw the lines y = x + 1 and y = 7 − x. Where do they cross? ${blank(5)} &nbsp; So the solution of y = x + 1 and y = 7 − x is x = ${blank(2)}, y = ${blank(2)}.`])}</div></div>
      <div style="display:flex;gap:14px;align-items:flex-start">
        <div style="flex:none">${plot(0, 10, 0, 14, 22, 9, 2, 2, (X, Y) => `<polyline points="${X(0)},${Y(3)} ${X(2)},${Y(3)} ${X(10)},${Y(13)}" class="pp-shape"/>`, ["miles", "£"], 1, 1)}<p class="pp-small" style="margin:0;text-align:center">A taxi fare</p></div>
        <div>${q4([`The graph shows a taxi fare. &nbsp; How much is a 6-mile journey? ${blank(3)} &nbsp; How far can you go for £10.50? ${blank(3)} &nbsp; Why is the graph flat at the start?${lines(1)}`], 3)}</div></div>
      ${q4([`Write the next two terms and the multiplier: &nbsp; 3, 6, 12, 24, ${blank(2)}, ${blank(2)} &nbsp; (× ${blank(2)}) &nbsp;&nbsp; 81, 27, 9, ${blank(2)}, ${blank(2)} &nbsp; (× ${blank(2)}) &nbsp;&nbsp; 5, 10, 20, ${blank(2)}, ${blank(2)} &nbsp; (× ${blank(2)})`,
        `Sort these into geometric (multiply each time), arithmetic (add each time) or other: &nbsp; 2, 4, 8, 16 &nbsp;·&nbsp; 2, 4, 6, 8 &nbsp;·&nbsp; 1, 4, 9, 16 &nbsp;·&nbsp; 1, 1, 2, 3, 5 &nbsp;·&nbsp; 100, 50, 25, 12.5${lines(2)}`,
        `A bacteria colony doubles every hour. It starts with 50. How many are there after 5 hours? Is this geometric or arithmetic?${lines(1)}`], 4)}`,
    answers: answersPage(h, "Read it from the graph", ["About 2.2 (exactly 2.25), about 6.2 (6.25), about 1.7, about 2.8 (any answers close to these)",
      "They cross at (3, 4), so x = 3, y = 4", "£8; 8 miles; the first 2 miles cost a fixed £3 whatever the distance, so the fare doesn't rise yet",
      "48, 96 (× 2); 3, 1 (× ⅓, or ÷ 3); 40, 80 (× 2)", "Geometric: 2, 4, 8, 16 and 100, 50, 25, 12.5. Arithmetic: 2, 4, 6, 8. Other: 1, 4, 9, 16 (square numbers) and 1, 1, 2, 3, 5 (each term adds the two before)",
      "50 × 2⁵ = 1600. Geometric: it multiplies by 2 each hour"], "Answers read from a graph are estimates: accept anything close.")
  }));

  add("paper-ks3-fraction-of", KS3("one-quantity-as-a-fraction-of-another-and-ratios-as-fractions"), "What fraction of?", "One quantity as a fraction of another (less than and greater than 1), ratios as fractions, and ratio graphs.", (who, h) => ({
    pupil: `${h.sheetHead("What fraction of?", who)}
      ${q4([`Write the first amount as a fraction of the second, in its simplest form: &nbsp; 15 of 20: ${blank(3)} &nbsp; 18 of 12: ${blank(3)} &nbsp; 40p of £2: ${blank(3)} &nbsp; 45 minutes of 1 hour: ${blank(3)} &nbsp; 750 g of 2 kg: ${blank(3)} &nbsp; 3 m of 50 cm: ${blank(3)}`,
        `A rope is 8 m long and a ribbon is 5 m long. &nbsp; The ribbon is ${blank(3)} of the rope. &nbsp; The rope is ${blank(3)} of the ribbon, or ${blank(3)} times as long.`,
        `Paint is mixed blue : yellow in the ratio 3 : 5. &nbsp; What fraction of the paint is blue? ${blank(3)} &nbsp; Yellow? ${blank(3)} &nbsp; There is ${blank(3)} as much blue as yellow.`,
        `In a class, boys : girls = 4 : 7. There are 33 pupils. How many are girls? Show your working with fractions.${lines(2)}`,
        `Complete the table for blue : yellow = 3 : 5, then plot the points on the grid. <table class="pp-table" style="margin:4px 0;width:auto"><tr><th>Blue (litres)</th><td>0</td><td>3</td><td>6</td><td>9</td></tr><tr><th>Yellow (litres)</th><td>0</td><td>5</td><td style="width:3em"></td><td style="width:3em"></td></tr></table>
          ${plot(0, 10, 0, 16, 24, 9, 2, 2, () => "", ["blue", "yellow"], 1, 1)}
          What shape do the points make? ${blank(6)} &nbsp; Complete: yellow = ${blank(3)} × blue.`,
        `Jo says that in the ratio 3 : 5, blue is ⅗ of the paint. Explain Jo's mistake.${lines(1)}`])}`,
    answers: answersPage(h, "What fraction of?", ["¾, 3/2 (1½), ⅕ (40/200), ¾ (45/60), 3/8 (750/2000), 6 (300/50)",
      "⅝; 8/5, or 1⅗ times", "⅜ blue, ⅝ yellow; ⅗ as much blue as yellow", "11 parts, each 3 pupils: girls are 7/11 of 33 = 21",
      "Yellow 10 and 15. A straight line through (0, 0). Yellow = 5/3 × blue", "⅗ compares blue with yellow. There are 8 parts in total, so blue is ⅜ of the paint"],
      "Check the units are the same before writing a fraction: 40p of £2 is 40/200.")
  }));

  add("paper-ks3-venn", KS3("sets-of-numbers-and-venn-diagrams"), "Sort it in a Venn", "Listing outcomes systematically, Venn diagrams with unions and intersections, probabilities from them, and infinite sets.", (who, h) => ({
    pupil: `${h.sheetHead("Sort it in a Venn", who)}
      <div style="display:flex;gap:14px;align-items:flex-start">
        <div style="flex:none">${venn("A: even numbers", "B: multiples of 3")}</div>
        <div>${q4([`Put the numbers 1 to 12 in the Venn diagram. Then list: &nbsp; A ∩ B (in both): ${blank(5)} &nbsp; A ∪ B (in A or B or both): ${blank(8)} &nbsp; In neither: ${blank(6)}`,
          `A number from 1 to 12 is picked at random. Find: &nbsp; P(A ∩ B) = ${blank(3)} &nbsp; P(A ∪ B) = ${blank(3)} &nbsp; P(neither) = ${blank(3)}`])}</div></div>
      <div style="display:flex;gap:14px;align-items:flex-start">
        <div style="flex:none">${venn("Football", "Tennis", ["", "", "", ""])}</div>
        <div>${q4([`30 pupils were asked. 18 play football, 12 play tennis and 5 play both. Fill in the Venn diagram (start with the overlap). &nbsp; How many play only football? ${blank(2)} &nbsp; Only tennis? ${blank(2)} &nbsp; Neither? ${blank(2)} &nbsp; P(a pupil plays football or tennis) = ${blank(3)}`], 3)}</div></div>
      ${q4([`A coin is flipped and a 1–4 spinner is spun. List every outcome systematically in a grid. How many are there? ${blank(2)}<div class="pp-draw pp-short"></div>`,
        `Is there a biggest whole number? Explain.${lines(1)}`,
        `Write three fractions between ½ and ¾. ${blank(8)} &nbsp; Could you keep going for ever? Explain how.${lines(1)}`], 4)}`,
    answers: answersPage(h, "Sort it in a Venn", ["Only A: 2, 4, 8, 10. Both: 6, 12. Only B: 3, 9. Neither: 1, 5, 7, 11. A ∩ B = {6, 12}; A ∪ B = {2, 3, 4, 6, 8, 9, 10, 12}",
      "2/12 = ⅙, 8/12 = ⅔, 4/12 = ⅓", "Both 5, only football 13, only tennis 7, neither 5. P = 25/30 = ⅚",
      "8 outcomes: H1, H2, H3, H4, T1, T2, T3, T4", "No: whatever number you name, you can add 1 to it, so the whole numbers go on for ever",
      "For example 5/8, 2/3, 7/10 (any between 0.5 and 0.75). Yes: halfway between any two fractions there is always another one, so there is no end"],
      "In question 3, the 18 who play football include the 5 who play both: only football is 18 − 5 = 13.")
  }));
  /* ===================== Third level (S1 to S3): maths ===================== */

  // Numbered questions, each with an answer space
  const qs = (items, from = 1) => items.map((q, i) => `<div class="pp-q"><p><b>${from + i}.</b> ${q}</p></div>`).join("");
  const T3 = id => `lesson-third-${id}`;
  // True or false: a statement per row with two tick boxes
  const trueFalse = (n0, items) => `<table class="pp-table pp-tf"><tr><th>${n0}. True or false? Tick one for each.</th><th class="pp-c">True</th><th class="pp-c">False</th></tr>${items.map(s => `<tr><td>${s}</td><td class="pp-c">☐</td><td class="pp-c">☐</td></tr>`).join("")}</table>`;
  // Match it: draw a line from each item on the left to its partner on the right (right side already shuffled)
  const matchUp = (n0, instruction, left, right) => `<div class="pp-q"><p><b>${n0}.</b> ${instruction}</p><div class="pp-match"><div>${left.map(l => `<p>${l}</p>`).join("")}</div><div>${right.map(r => `<p>${r}</p>`).join("")}</div></div></div>`;

  add("paper-round-sensibly", T3("rounding-to-decimal-places-and-estimating"), "Round it sensibly", "Round to 1, 2 and 3 decimal places, round to suit the problem, and estimate before calculating.", (who, h) => ({
    pupil: `${h.sheetHead("Round it sensibly", who)}
      ${qs([`Round to <b>1 decimal place</b>: 6·47 → ${blank(3)} &nbsp; 12·349 → ${blank(3)} &nbsp; 0·96 → ${blank(3)}`,
        `Round to <b>2 decimal places</b>: 3·1416 → ${blank(3)} &nbsp; 8·995 → ${blank(3)} &nbsp; 0·0749 → ${blank(3)}`,
        `Round to <b>3 decimal places</b>: 2·71828 → ${blank(3)} &nbsp; 0·66666 → ${blank(3)} &nbsp; 5·0004 → ${blank(3)}`,
        `245 pupils are going on a trip in 52-seat coaches. How many coaches are needed? Explain how you rounded.${lines(1)}`,
        `A 2 m plank is cut into 3 equal pieces. How long is each piece, to a sensible degree of accuracy? Why that accuracy?${lines(1)}`])}
      <div class="pp-q"><p><b>6.</b> Estimate first, then calculate (a calculator is fine for the exact answer).</p>
        <table class="pp-table"><tr><th>Calculation</th><th>Rounded to</th><th>Estimate</th><th>Exact answer</th></tr>
          ${["38·7 × 5·2", "61·8 ÷ 2·9", "4·96 × 19·8"].map(c => `<tr><td>${c}</td><td></td><td></td><td></td></tr>`).join("")}</table></div>
      ${qs([`A calculator shows 312·5 for 29·6 × 1·05. Use an estimate to say whether it's right.${lines(2)}`], 7)}
      ${trueFalse(8, ["4·996 rounded to 2 decimal places is 4·99", "0·0749 rounded to 1 decimal place is 0·1", "A sensible estimate for 49·7 × 2·1 is 100", "2·45 rounded to 1 decimal place is 2·4"])}`,
    answers: answersPage(h, "Round it sensibly", ["6·5, 12·3, 1·0", "3·14, 9·00, 0·07", "2·718, 0·667, 5·000",
      "245 ÷ 52 = 4·71…, so 5 coaches: round up, or some pupils have no seat", "0·666… m, so 0·667 m (66·7 cm): to the nearest millimetre, as that's as accurately as a saw can cut",
      "40 × 5 = 200, exact 201·24; 60 ÷ 3 = 20, exact 21·31 (to 2 d.p.); 5 × 20 = 100, exact 98·208", "No: 30 × 1 = 30, so the answer should be about 30 (it's 31·08). The point is in the wrong place.",
      "8. False (4·996 is 5·00 to 2 d.p.: the 6 rounds the 9 up and carries); True (0·0749 is 0·1 to 1 d.p.); True (50 × 2 = 100); False (2·45 is 2·5: the 5 rounds up)"],
      "Ask why 8·995 rounds to 9·00: the 5 thousandths round the 9 hundredths up, which carries into the tenths and the units.")
  }));

  add("paper-decimal-calcs", T3("calculating-with-whole-numbers-and-decimals"), "Decimal calculations", "Estimate before calculating, add, subtract, multiply and divide decimals, mark three students' work, and solve a shopping problem.", (who, h) => ({
    pupil: `${h.sheetHead("Decimal calculations", who)}
      <p><b>1. Estimate first.</b> Round each number to something easy, estimate, then work out the exact answer.</p>
      <table class="pp-table"><tr><th>Calculation</th><th>My estimate</th><th>Exact answer</th><th>Close? ☐ yes ☐ no</th></tr>
        ${["12·45 + 3·078", "20 − 6·375", "4·26 × 7", "9·36 ÷ 4"].map(c => `<tr><td>${c}</td><td></td><td></td><td></td></tr>`).join("")}</table>
      <p><b>2. Calculate.</b> Show your working.</p>
      <div class="pp-grid3">${["15·8 − 7·256", "3·45 × 6", "0·125 × 8", "17·5 ÷ 7", "6·03 ÷ 3", "2·5 × 1·2"]
        .map((c, i) => `<div class="pp-cell"><p><b>${String.fromCharCode(97 + i)})</b> ${c} =</p><div class="pp-draw" style="height:19mm"></div></div>`).join("")}</div>
      <p><b>3. Mark the work.</b> Three students checked their answers. Is each one right? If not, explain the mistake and write the correct answer.</p>
      <table class="pp-table pp-tf"><tr><th>Student</th><th>Their working</th><th class="pp-c">Right?</th><th>What went wrong, and the correct answer</th></tr>
        <tr><td><b>Maya</b></td><td>12·45 + 3·078 = 12·523</td><td class="pp-c">☐ yes<br>☐ no</td><td></td></tr>
        <tr><td><b>Tom</b></td><td>0·125 × 8 = 10</td><td class="pp-c">☐ yes<br>☐ no</td><td></td></tr>
        <tr><td><b>Zara</b></td><td>17·5 ÷ 7 = 2·5</td><td class="pp-c">☐ yes<br>☐ no</td><td></td></tr></table>
      <p><b>4.</b> Three tickets cost £12·85 each and a programme costs £4·50. How much change from £50?${lines(2)}</p>`,
    answers: answersPage(h, "Decimal calculations", ["Estimates will vary: for example 12 + 3 = 15, 20 − 6 = 14, 4 × 7 = 28, 9 ÷ 4 = 2 (or 8 ÷ 4). Exact: 15·528; 13·625; 29·82; 2·34",
      "a) 8·544  b) 20·7  c) 1  d) 2·5  e) 2·01  f) 3",
      "Maya: wrong. She lined up the last digits, not the decimal points: 12·450 + 3·078 = 15·528. Tom: wrong. The decimal point is in the wrong place: 125 × 8 = 1000, so 0·125 × 8 = 1. Zara: right (7 × 2·5 = 17·5)",
      "3 × 12·85 = 38·55; + 4·50 = 43·05; change £6·95"], "Look for estimates that round sensibly and for answers checked against the estimate.")
  }));

  add("paper-below-zero", T3("negative-numbers-in-calculations"), "Below zero", "Adding, subtracting, multiplying and dividing with negative numbers, then temperature, depth and money problems.", (who, h) => ({
    pupil: `${h.sheetHead("Below zero", who)}
      <div class="pp-q"><p><b>1.</b> Add and subtract. A number line may help.</p><div class="pp-next">${["−3 + 8", "4 − 9", "−6 − 4", "5 − (−3)", "−2 + (−7)", "−8 − (−10)"].map(c => `<span>${c} = ${blank(2)}</span>`).join("")}</div></div>
      <div class="pp-q"><p><b>2.</b> Multiply and divide.</p><div class="pp-next">${["−4 × 3", "−12 ÷ −4", "−5 × −6", "20 ÷ −5", "−3 × −3", "−18 ÷ 6"].map(c => `<span>${c} = ${blank(2)}</span>`).join("")}</div></div>
      <div class="pp-q"><p><b>3.</b> Midday temperatures one day in January:</p>
        <table class="pp-table"><tr><th>Edinburgh</th><th>Moscow</th><th>Oslo</th><th>Reykjavik</th></tr><tr><td>4°C</td><td>−12°C</td><td>−5°C</td><td>−1°C</td></tr></table>
        <p>a) Put the cities in order, coldest first. ${lines(1)}</p><p>b) What is the difference between the warmest and the coldest? ${blank(4)}</p>
        <p>c) Moscow warms up by 9 degrees. What is its temperature now? ${blank(4)}</p></div>
      ${qs([`A diver is at −12 m (12 m below the surface). They rise 7 m. Where are they now? ${blank(5)}`,
        `Kai has £25 in the bank and spends £40 with a card. What is the balance now? Then £30 is paid in. What is it now? ${lines(1)}`,
        `Explain why −5 × −6 is positive, using a pattern or an example.${lines(2)}`], 4)}
      ${matchUp(7, "Draw a line to join each calculation to its answer.", ["−7 + 3", "−7 − 3", "−7 × −3", "−21 ÷ 3", "7 − (−3)"], ["21", "−7", "−4", "10", "−10"])}`,
    answers: answersPage(h, "Below zero", ["5, −5, −10, 8, −9, 2", "−12, 3, 30, −4, 9, −3", "a) Moscow, Oslo, Reykjavik, Edinburgh  b) 16 degrees  c) −3°C", "−5 m (5 m below the surface)",
      "−£15 (overdrawn by £15), then £15", "A pattern such as 2 × −6 = −12, 1 × −6 = −6, 0 × −6 = 0, so −1 × −6 = 6: each step goes up by 6",
      "7. −7 + 3 = −4; −7 − 3 = −10; −7 × −3 = 21; −21 ÷ 3 = −7; 7 − (−3) = 10"])
  }));

  add("paper-factor-trees", T3("common-multiples-common-factors-and-primes"), "Factor trees and primes", "Highest common factors, lowest common multiples, factor trees, primes, and a bus timetable problem.", (who, h) => ({
    pupil: `${h.sheetHead("Factor trees and primes", who)}
      ${qs([`List the factors of each number, then circle the common factors. The highest common factor is ${blank(3)}<br>Factors of 36: ${blank(22)}<br>Factors of 48: ${blank(22)}`,
        `List the multiples of 6 and of 8 up to 50. The lowest common multiple is ${blank(3)}<br>Multiples of 6: ${blank(20)}<br>Multiples of 8: ${blank(20)}`,
        `Find the highest common factor and the lowest common multiple of 18 and 24. HCF ${blank(3)} LCM ${blank(3)}`])}
      <div class="pp-q"><p><b>4.</b> Draw a factor tree for each number, then write it as a product of primes.</p>
        <div class="pp-cols3">${[60, 84, 90].map(n => `<div class="pp-cell"><p><b>${n}</b></p><div class="pp-draw pp-short"></div><p>${n} = ${blank(6)}</p></div>`).join("")}</div></div>
      ${qs([`Circle the prime numbers: &nbsp; 2 &nbsp; 9 &nbsp; 17 &nbsp; 21 &nbsp; 29 &nbsp; 39 &nbsp; 41 &nbsp; 51 &nbsp; 57 &nbsp; 61 &nbsp; 87 &nbsp; 97`,
        `Buses to the city leave every 12 minutes and buses to the coast every 18 minutes. Both leave together at 9:00. When do they next leave together? Show how you know.${lines(1)}`,
        `Is 91 prime? Explain.${lines(1)}`], 5)}
      ${trueFalse(8, ["All prime numbers are odd", "The highest common factor of 12 and 18 is 6", "1 is a prime number", "The lowest common multiple of 4 and 6 is 24"])}`,
    answers: answersPage(h, "Factor trees and primes", ["36: 1, 2, 3, 4, 6, 9, 12, 18, 36. 48: 1, 2, 3, 4, 6, 8, 12, 16, 24, 48. Common: 1, 2, 3, 4, 6, 12. HCF 12",
      "6, 12, 18, 24, 30, 36, 42, 48 and 8, 16, 24, 32, 40, 48: LCM 24", "HCF 6, LCM 72", "60 = 2 × 2 × 3 × 5; 84 = 2 × 2 × 3 × 7; 90 = 2 × 3 × 3 × 5",
      "Primes: 2, 17, 29, 41, 61, 97 (9 = 3 × 3, 21 = 3 × 7, 39 = 3 × 13, 51 = 3 × 17, 57 = 3 × 19, 87 = 3 × 29)", "9:36: the LCM of 12 and 18 is 36", "No: 91 = 7 × 13",
      "8. False (2 is prime and even); True; False (a prime has exactly two factors, and 1 has only one); False (it is 12)"])
  }));

  add("paper-powers", T3("powers-and-indices"), "Powers", "Index notation, evaluating powers, writing numbers as powers, and a paper-folding pattern.", (who, h) => ({
    pupil: `${h.sheetHead("Powers", who)}
      ${qs([`Write in index form: 5 × 5 × 5 = ${blank(3)} &nbsp; 2 × 2 × 2 × 2 × 2 × 2 = ${blank(3)} &nbsp; 10 × 10 × 10 × 10 = ${blank(3)}`,
        `In 7⁵, the base is ${blank(2)} and the index (exponent) is ${blank(2)}. 7⁵ means ${blank(10)}`,
        `Work out: 2⁴ = ${blank(3)} &nbsp; 3³ = ${blank(3)} &nbsp; 5³ = ${blank(3)} &nbsp; 10⁴ = ${blank(4)} &nbsp; 6² = ${blank(3)} &nbsp; 1⁹ = ${blank(3)} &nbsp; 2⁷ = ${blank(3)}`,
        `Write each number as a power. Find two ways where you can. 27 = ${blank(4)} &nbsp; 81 = ${blank(6)} &nbsp; 64 = ${blank(8)} &nbsp; 1000 = ${blank(4)} &nbsp; 49 = ${blank(4)}`,
        `Which is bigger, 2⁵ or 5²? Show how you know.${lines(1)}`])}
      <div class="pp-q"><p><b>6.</b> Fold a sheet of paper in half again and again. Complete the table.</p>
        <table class="pp-table"><tr><th>Folds</th>${[1, 2, 3, 4, 5, 6].map(n => `<td class="pp-c">${n}</td>`).join("")}<th>10</th></tr>
          <tr><th>Layers</th><td class="pp-c">2</td>${"<td></td>".repeat(6)}</tr><tr><th>As a power</th><td class="pp-c">2¹</td>${"<td></td>".repeat(6)}</tr></table></div>
      ${qs([`Sam says 4³ = 12. Explain the mistake and give the right answer.${lines(2)}`], 7)}`,
    answers: answersPage(h, "Powers", ["5³, 2⁶, 10⁴", "Base 7, index 5: 7 × 7 × 7 × 7 × 7", "16, 27, 125, 10 000, 36, 1, 128", "3³; 3⁴ or 9²; 2⁶, 4³ or 8²; 10³; 7²", "2⁵ = 32 and 5² = 25, so 2⁵",
      "Layers 2, 4, 8, 16, 32, 64, and 1024 after 10 folds; powers 2¹ to 2⁶ and 2¹⁰", "4³ means 4 × 4 × 4 = 64, not 4 × 3"])
  }));

  add("paper-which-deal", T3("fractions-decimals-and-percentages-in-real-life"), "Which deal?", "Convert between fractions, decimals and percentages, calculate with them, and choose the better offer.", (who, h) => ({
    pupil: `${h.sheetHead("Which deal?", who)}
      <div class="pp-q"><p><b>1.</b> Complete the table.</p>
        <table class="pp-table"><tr><th>Fraction</th><th>Decimal</th><th>Percentage</th></tr>
          ${[["3/8", "", ""], ["", "0·875", ""], ["", "", "40%"], ["3/20", "", ""], ["", "", "12·5%"]].map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table></div>
      ${qs([`Complete: 2¾ = ${blank(2)}/4 = ${blank(3)} &nbsp; 17/5 = ${blank(4)} (mixed number) = ${blank(3)} &nbsp; 1·6 = ${blank(4)} (mixed number) = ${blank(3)} (improper)`,
        `Put in order, smallest first: ⅜ &nbsp; 0·4 &nbsp; 35% &nbsp; 0·38 ${lines(1)}`,
        `Work out: 17·5% of £240 = ${blank(4)} &nbsp; 12% of £35 = ${blank(4)} &nbsp; ⅗ of 85 = ${blank(3)} &nbsp; 42 out of 56 as a percentage = ${blank(3)}`,
        `A jacket costs £45. Shop A: ⅓ off. Shop B: 30% off. Which is cheaper, and by how much?${lines(2)}`,
        `A £60 game: 25% off, or £14 off? Which would you choose, and why?${lines(2)}`], 2)}`,
    answers: answersPage(h, "Which deal?", ["3/8 = 0·375 = 37·5%; 7/8 = 0·875 = 87·5%; 2/5 = 0·4 = 40%; 3/20 = 0·15 = 15%; 1/8 = 0·125 = 12·5%",
      "11/4 = 2·75; 3⅖ = 3·4; 1⅗ = 8/5", "35%, ⅜ (0·375), 0·38, 0·4", "£42, £4·20, 51, 75%", "Shop A: £30; Shop B: £31·50. Shop A is cheaper by £1·50", "25% off (£45) is cheaper than £14 off (£46)"])
  }));

  add("paper-fraction-sums", T3("adding-and-subtracting-fractions"), "Fraction sums", "Add and subtract fractions and mixed numbers with different denominators, spot three students' mistakes, find missing fractions and solve a jug problem.", (who, h) => ({
    pupil: `${h.sheetHead("Fraction sums", who)}
      <p>Find a common denominator first. Simplify your answers, and write improper fractions as mixed numbers.</p>
      <p><b>1. Warm up.</b> Write &lt;, &gt; or = between each pair.</p>
      <div class="pp-next">${[["⅗","⅔"],["¾","7/10"],["5/8","10/16"],["1⅓","5/4"]].map(([a,b])=>`<span>${a} ${blank(1.5)} ${b}</span>`).join("")}</div>
      <p><b>2. Calculate.</b> Show your common denominator.</p>
      <div class="pp-grid3">${["⅓ + ¼", "⅖ + ⅓", "⅚ − ¼", "¾ + ⅝", "2½ + 1⅔", "3¼ − 1⅔"]
        .map((c, i) => `<div class="pp-cell"><p><b>${String.fromCharCode(97 + i)})</b> ${c} =</p><div class="pp-draw" style="height:19mm"></div></div>`).join("")}</div>
      <p><b>3. Spot the mistake.</b> Three students checked their work. Is each one right? If not, explain the mistake and write the correct answer.</p>
      <table class="pp-table pp-tf"><tr><th>Student</th><th>Their working</th><th class="pp-c">Right?</th><th>What went wrong, and the correct answer</th></tr>
        <tr><td><b>Ali</b></td><td>½ + ⅓ = 2/5</td><td class="pp-c">☐ yes<br>☐ no</td><td></td></tr>
        <tr><td><b>Bea</b></td><td>3¼ − 1⅔ = 2 5/12</td><td class="pp-c">☐ yes<br>☐ no</td><td></td></tr>
        <tr><td><b>Cal</b></td><td>⅔ + ⅚ = 9/6 = 1½</td><td class="pp-c">☐ yes<br>☐ no</td><td></td></tr></table>
      <p><b>4. Missing fractions.</b> Work out what goes in each box.</p>
      <div class="pp-next">${["⅓ + ▢ = 7/12","▢ + ⅖ = 9/10","1 − ▢ = ⅜"].map(s=>`<span>${s} &nbsp; ▢ = ${blank(3)}</span>`).join("")}</div>
      <p><b>5.</b> A jug holds 2 litres. ¾ litre of juice and ⅖ litre of lemonade are poured in. How much more will fit?${lines(2)}</p>`,
    answers: answersPage(h, "Fraction sums", ["Warm up: ⅗ &lt; ⅔; ¾ &gt; 7/10; 5/8 = 10/16; 1⅓ &gt; 5/4 (1⅓ = 4/3 = 16/12 and 5/4 = 15/12)", "a) 7/12  b) 11/15  c) 7/12  d) 1⅜  e) 4⅙  f) 1 7/12",
      "Ali: wrong. He added the tops and added the bottoms, but the parts are different sizes: 3/6 + 2/6 = 5/6. Bea: wrong. She took ¼ − ⅔ the wrong way round; 3¼ − 1⅔ = 3 3/12 − 1 8/12 = 1 7/12. Cal: right. ⅔ = 4/6, so 4/6 + 5/6 = 9/6 = 1½",
      "¼ (7/12 − 4/12 = 3/12); ½ (9/10 − 4/10 = 5/10); ⅝ (8/8 − 3/8 = 5/8)", "¾ + ⅖ = 15/20 + 8/20 = 1 3/20 litres; 2 − 1 3/20 = 17/20 litre"])
  }));

  add("paper-recipe-crowd", T3("proportion-and-ratio"), "Recipe for a crowd", "Scale a recipe, use the unitary method, simplify and share in a ratio, and find the best buy.", (who, h) => ({
    pupil: `${h.sheetHead("Recipe for a crowd", who)}
      <div class="pp-q"><p><b>1.</b> Pasta bake for 4 people. Scale the recipe.</p>
        <table class="pp-table"><tr><th>Ingredient</th><th>For 4</th><th>For 2</th><th>For 6</th><th>For 10</th></tr>
          ${[["Pasta", "300 g"], ["Chopped tomatoes", "400 g"], ["Onions", "2"], ["Cheese", "120 g"], ["Basil leaves", "8"]].map(([i, q]) => `<tr><td>${i}</td><td>${q}</td><td></td><td></td><td></td></tr>`).join("")}</table></div>
      ${qs([`5 pens cost £3·60. How much do 8 pens cost? Show the unitary method.${lines(1)}`,
        `Simplify: 18 : 24 = ${blank(3)} &nbsp; 15 : 35 = ${blank(3)} &nbsp; 6 : 60 = ${blank(3)}`,
        `A school has 6 teachers and 60 children. Write the ratio of teachers to everyone in the school, in its simplest form. ${blank(4)}`,
        `Share £45 in the ratio 2 : 3. ${blank(8)} &nbsp; Share 35 sweets in the ratio 2 : 5. ${blank(8)}`,
        `Which is the better buy: 500 g of cereal for £1·85, or 750 g for £2·70? Show your working.${lines(2)}`,
        `A taxi costs £3 plus £1·20 a mile. Does 2 miles cost twice as much as 1 mile? Explain.${lines(2)}`], 2)}`,
    answers: answersPage(h, "Recipe for a crowd", ["For 2: 150 g, 200 g, 1, 60 g, 4. For 6: 450 g, 600 g, 3, 180 g, 12. For 10: 750 g, 1000 g, 5, 300 g, 20",
      "1 pen costs 72p, so 8 cost £5·76", "3 : 4, 3 : 7, 1 : 10", "6 : 66 = 1 : 11", "£18 and £27; 10 and 25", "500 g: 37p per 100 g; 750 g: 36p per 100 g, so 750 g is the better buy",
      "No: 1 mile is £4·20 and 2 miles is £5·40, not £8·40, because the £3 is charged once. They aren't in proportion."])
  }));

  add("paper-plan-budget", T3("best-value-budgets-and-money-words"), "Plan a budget", "A monthly budget with a saving goal, comparing two phone deals, financial words and changing currency.", (who, h) => ({
    pupil: `${h.sheetHead("Plan a budget", who)}
      <div class="pp-q"><p><b>1.</b> Jo gets £60 a month from a weekend job. Jo's phone costs £10 a month (paid by direct debit) and a bus pass costs £16 a month. Jo wants headphones costing £120 in 6 months.</p>
        <table class="pp-table"><tr><th>Each month</th><th>Amount</th></tr>${["Income", "Phone", "Bus pass", "Saving for headphones", "Left to spend"].map(r => `<tr><td>${r}</td><td></td></tr>`).join("")}</table></div>
      ${qs([`Phone A: £12 a month for 24 months. Phone B: £180 now, then £5 a month for 24 months. Work out the total cost of each. Which would you choose, and why?${lines(2)}`], 2)}
      <div class="pp-q"><p><b>3.</b> Match each word to its meaning. Write the letter.</p>
        <div class="pp-cols"><div>${["APR", "per annum", "direct debit", "standing order", "debit", "credit", "interest rate"].map(w => `<p>${w} ${blank(2)}</p>`).join("")}</div>
          <div>${["A. money coming into an account", "B. the percentage charged on borrowing, or paid on savings", "C. a regular, fixed payment you set up from your account",
            "D. the yearly cost of borrowing, including fees, as a percentage", "E. money going out of an account", "F. each year", "G. a regular payment a company collects from your account; the amount can change"].map(d => `<p>${d}</p>`).join("")}</div></div></div>
      ${qs([`£1 = €1·16. How many euros do you get for £250? ${blank(4)} How many pounds is €58? ${blank(4)}`], 4)}`,
    answers: answersPage(h, "Plan a budget", ["Income £60, phone £10, bus pass £16, saving £20 (£120 ÷ 6), left to spend £14",
      "A: £12 × 24 = £288. B: £180 + £5 × 24 = £300. A costs £12 less; a good answer also weighs paying up front, data or the phone itself",
      "APR D, per annum F, direct debit G, standing order C, debit E, credit A, interest rate B", "€290; £50"])
  }));

  add("paper-journey-planner", T3("speed-distance-and-time"), "Journey planner", "Speed, distance and time problems in hours and minutes, and durations across midnight and days.", (who, h) => ({
    pupil: `${h.sheetHead("Journey planner", who)}
      ${qs([`Complete: distance = ${blank(6)} &nbsp; speed = ${blank(6)} &nbsp; time = ${blank(6)}`,
        `A car travels at 60 mph for 2½ hours. How far does it go? ${blank(5)}`,
        `How long does it take to drive 150 km at 60 km/h? ${blank(5)}`,
        `A cyclist rides 36 km in 1 hour 30 minutes. What is the average speed? ${blank(5)}`,
        `A train travels 210 km in 1 hour 45 minutes. What is its average speed? ${blank(5)}`,
        `Lena walks at 5 km/h for 45 minutes. How far does she walk? ${blank(5)}`])}
      <div class="pp-q"><p><b>7.</b> How long is each?</p>
        <table class="pp-table"><tr><th>From</th><th>To</th><th>Duration</th></tr>
          ${[["22:40 Monday", "06:15 Tuesday"], ["21:50 Friday", "07:20 Saturday"], ["09:15 Saturday", "16:40 Sunday"]].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td><td></td></tr>`).join("")}</table></div>
      ${qs([`A coach leaves at 08:45 for a 270 km journey. Its average speed is 72 km/h. When does it arrive?${lines(2)}`,
        `Plan a journey you know: how far, how long, and the average speed.${lines(2)}`], 8)}`,
    answers: answersPage(h, "Journey planner", ["speed × time; distance ÷ time; distance ÷ speed", "150 miles", "2½ hours (2 hours 30 minutes)", "24 km/h", "120 km/h", "3·75 km",
      "7 h 35 min; 9 h 30 min; 31 h 25 min", "270 ÷ 72 = 3·75 hours = 3 h 45 min, so 12:30", "Any sensible journey with the calculation shown"],
      "Watch for minutes written as decimals: 1 hour 30 minutes is 1·5 hours, not 1·3.")
  }));

  add("paper-floor-plans", T3("area-and-volume-including-compound-shapes"), "Floor plans and boxes", "Area of compound shapes, mixed units, volume of a compound solid, conversions and choosing units.", (who, h) => {
    const lShape = svg(270, 212, `<polygon points="10,190 250,190 250,70 160,70 160,10 10,10" class="pp-shape"/>
      <text x="120" y="208" class="pp-lab">8 m</text><text x="16" y="104" class="pp-lab">6 m</text>
      <text x="70" y="28" class="pp-lab">5 m</text><text x="212" y="134" class="pp-lab">4 m</text><text x="195" y="64" class="pp-lab">3 m</text><text x="166" y="44" class="pp-lab">2 m</text>`);
    const house = svg(215, 185, `<rect x="25" y="75" width="150" height="90" class="pp-shape"/><polygon points="25,75 175,75 100,15" class="pp-shape"/>
      <line x1="100" y1="15" x2="100" y2="75" class="pp-dash"/><text x="104" y="52" class="pp-lab">4 cm</text>
      <text x="82" y="182" class="pp-lab">10 cm</text><text x="180" y="125" class="pp-lab">6 cm</text>`);
    return {
      pupil: `${h.sheetHead("Floor plans and boxes", who)}
        <div class="pp-cols"><div class="pp-q"><p><b>1.</b> Find the area of this floor plan. Show how you split it.</p>${lShape}<p>Area = ${blank(5)}</p></div>
          <div class="pp-q"><p><b>2.</b> Find the area of this shape: a rectangle with a triangle on top.</p>${house}<p>Area = ${blank(5)}</p></div></div>
        ${qs([`A rug is 2·5 m long and 80 cm wide. Find its area in m² and in cm².${lines(1)}`,
          `A step is made from two cuboids: one 6 cm long, 4 cm wide and 2 cm high, with one 3 cm long, 4 cm wide and 3 cm high on top. Find the volume of the step.${lines(1)}`,
          `Convert: 2·5 m = ${blank(3)} cm &nbsp; 1500 ml = ${blank(3)} litres &nbsp; 3·25 kg = ${blank(3)} g &nbsp; 0·75 km = ${blank(3)} m &nbsp; 84 cm³ = ${blank(3)} ml`,
          `Which units would you use for the area of a stamp, a classroom and a farm, and for the volume of a swimming pool?${lines(1)}`], 3)}`,
      answers: answersPage(h, "Floor plans and boxes", ["8 × 6 = 48 m², minus the 3 × 2 = 6 m² cut-out: 42 m² (or split into 5 × 6 + 3 × 4 = 30 + 12 = 42 m²)", "10 × 6 = 60, plus ½ × 10 × 4 = 20: 80 cm²",
        "2·5 × 0·8 = 2 m², or 250 × 80 = 20 000 cm²", "6 × 4 × 2 = 48 and 3 × 4 × 3 = 36: 84 cm³", "250 cm, 1·5 litres, 3250 g, 750 m, 84 ml", "mm² or cm²; m²; hectares or km²; m³ or litres"])
    };
  });

  add("paper-maths-changed-world", T3("researching-a-mathematician-or-a-maths-topic"), "Maths that changed the world", "Notes from two sources, the maths with a worked example, its impact, and a plan for a short talk.", (who, h) => ({
    pupil: `${h.sheetHead("Maths that changed the world", who)}
      ${box("My mathematician or topic", lines(1))}
      <div class="pp-cols">${box("Source 1: what is it, and who made it?", lines(2))}${box("Source 2: what is it, and who made it?", lines(2))}</div>
      ${box("Key facts (notes, in my own words). Tick each fact both sources agree on.", lines(4))}
      ${box("The maths: explain it with one worked example, using the right words and notation", `<div class="pp-draw"></div>`)}
      ${box("Its impact: how it changed things then, and why it matters now", lines(2))}
      <div class="pp-cols3">${box("Opening hook", lines(2))}${box("Three main points", lines(2))}${box("Ending", lines(2))}</div>`,
    answers: lookForPage(h, "Maths that changed the world", ["Two sources noted, with a sensible choice of reliable ones; facts checked against each other",
      "Notes in the pupil's own words, not copied sentences", "A correct worked example using the right vocabulary and notation", "A clear link between the maths and its impact on society, then and now",
      "A talk plan with a hook, three points in order, and an ending that sums up"])
  }));

  add("paper-find-rule", T3("sequences-and-their-rules"), "Find the rule", "Generate sequences from rules, find rules in algebra, and use them for matchsticks, car hire and gym costs.", (who, h) => ({
    pupil: `${h.sheetHead("Find the rule", who)}
      <div class="pp-q"><p><b>1.</b> Write the first five terms (n = 1, 2, 3, 4, 5).</p>
        <p>T = 4n + 6: ${blank(12)} &nbsp; T = 3n − 2: ${blank(12)} &nbsp; T = 10 − 2n: ${blank(12)}</p></div>
      <div class="pp-q"><p><b>2.</b> Find the rule for each sequence, then use it to find the 20th term.</p>
        <table class="pp-table"><tr><th>Sequence</th><th>Rule</th><th>20th term</th></tr>${["5, 9, 13, 17 …", "7, 12, 17, 22 …", "3, 9, 15, 21 …", "20, 17, 14, 11 …"].map(s => `<tr><td>${s}</td><td></td><td></td></tr>`).join("")}</table></div>
      <div class="pp-q"><p><b>3.</b> Squares made from matchsticks in a row:</p>
        ${svg(300, 50, [0, 1, 2].map(k => `<rect x="${10 + k * 100}" y="10" width="${(k + 1) * 26}" height="26" class="pp-shape"/>${Array.from({ length: k }, (_, j) => `<line x1="${10 + k * 100 + (j + 1) * 26}" y1="10" x2="${10 + k * 100 + (j + 1) * 26}" y2="36" class="pp-shape"/>`).join("")}`).join(""))}
        <p>Squares: 1, 2, 3 &nbsp; Matches: 4, 7, 10. Write a rule for the number of matches, M, for s squares. ${blank(6)}</p>
        <p>How many matches for 10 squares? ${blank(3)} How many squares can you make with 61 matches? ${blank(3)}</p></div>
      ${qs([`Car hire costs £75 plus 5p a mile: C = 0·05m + 75. Find the cost for 200 miles ${blank(4)} and 500 miles ${blank(4)}`,
        `A gym costs £20 to join, then £15 a month. Write a rule for the cost, C, for m months, and find the cost for a year.${lines(1)}`], 4)}`,
    answers: answersPage(h, "Find the rule", ["10, 14, 18, 22, 26; 1, 4, 7, 10, 13; 8, 6, 4, 2, 0", "T = 4n + 1, 81; T = 5n + 2, 102; T = 6n − 3, 117; T = 23 − 3n, −37",
      "M = 3s + 1; 31 matches; 20 squares", "£85; £100", "C = 15m + 20; £200 for 12 months"])
  }));

  add("paper-simplify-substitute", T3("simplifying-and-evaluating-expressions"), "Simplify and substitute", "Collect like terms, including squared terms, and evaluate expressions with positive and negative values.", (who, h) => ({
    pupil: `${h.sheetHead("Simplify and substitute", who)}
      <div class="pp-q"><p><b>1.</b> Simplify by collecting like terms.</p>
        <div class="pp-cols">${["3a + 2b + 4a", "6p − 2q + p + 5q", "5x² + 3x − 2x² + x", "4y − 7 + 2y + 10", "2ab + 3a − ab", "8m − 3n − 8m"].map((e, i) => `<p>${String.fromCharCode(97 + i)}) ${e} = ${blank(7)}</p>`).join("")}</div></div>
      <div class="pp-q"><p><b>2.</b> a = 3 and b = −2. Work out:</p>
        <div class="pp-cols">${["4a − 3b", "a² + 2b", "ab", "2a + b²", "5b − a"].map((e, i) => `<p>${String.fromCharCode(97 + i)}) ${e} = ${blank(5)}</p>`).join("")}</div></div>
      <div class="pp-q"><p><b>3.</b> x = −3 and y = 4. Work out:</p>
        <div class="pp-cols">${["2x² − y", "x + y", "3y − x", "xy"].map((e, i) => `<p>${String.fromCharCode(97 + i)}) ${e} = ${blank(5)}</p>`).join("")}</div></div>
      ${qs([`A rectangle is 3x long and x + 2 wide. Write an expression for its perimeter and simplify it. Find the perimeter when x = 5.${lines(2)}`,
        `Rory writes 2x + 3x² = 5x³. Explain the mistake.${lines(2)}`], 4)}`,
    answers: answersPage(h, "Simplify and substitute", ["a) 7a + 2b  b) 7p + 3q  c) 3x² + 4x  d) 6y + 3  e) ab + 3a  f) −3n", "a) 18  b) 5  c) −6  d) 10  e) −13", "a) 14  b) 1  c) 15  d) −12",
      "2 × 3x + 2 × (x + 2) = 8x + 4; 44", "x and x² are unlike terms, so 2x + 3x² can't be simplified"],
      "Check substitutions use brackets for negatives: (−3)² = 9, so 2 × 9 − 4 = 14.")
  }));

  add("paper-equations-formulae", T3("solving-equations-and-using-formulae"), "Equations and formulae", "Solve linear equations, write equations for problems, and create and use formulae.", (who, h) => ({
    pupil: `${h.sheetHead("Equations and formulae", who)}
      <div class="pp-q"><p><b>1.</b> Solve. Show each step.</p>
        <div class="pp-grid3">${["3x + 5 = 26", "4x − 7 = −15", "5y − 9 = 16", "2a + 11 = 3", "x/4 + 3 = 8", "6p − 4 = 2p + 12"].map((e, i) => `<div class="pp-cell"><p>${String.fromCharCode(97 + i)}) ${e}</p><div class="pp-draw pp-short"></div></div>`).join("")}</div></div>
      ${qs([`I think of a number, double it and subtract 7. The answer is 15. Write an equation and solve it.${lines(1)}`,
        `A rectangle's perimeter is 30 cm, and its length is twice its width. Write an equation and find the length and width.${lines(1)}`,
        `A taxi costs £3 plus £1·20 a mile. Write a formula for the cost, C, of m miles. ${blank(6)} Find the cost of 8 miles ${blank(4)}. How far can you go for £18? ${blank(4)}`,
        `Write a formula for the number of legs, L, on c chairs (4 legs each) and t stools (3 legs each). ${blank(6)} Use it for 6 chairs and 4 stools. ${blank(3)}`,
        `Write a formula for the perimeter, P, of a regular hexagon with sides of length s. ${blank(5)}`], 2)}`,
    answers: answersPage(h, "Equations and formulae", ["a) 7  b) −2  c) 5  d) −4  e) 20  f) 4", "2n − 7 = 15, n = 11", "2w + 2(2w) = 30, so 6w = 30: width 5 cm, length 10 cm",
      "C = 1·2m + 3; £12·60; 12·5 miles", "L = 4c + 3t; 36", "P = 6s"])
  }));

  add("paper-construct-shapes", T3("drawing-shapes-accurately"), "Triangles and polygons, accurately", "Draw triangles with a protractor or compasses, a regular hexagon, and measure to check.", (who, h) => ({
    pupil: `${h.sheetHead("Triangles and polygons, accurately", who)}<p>You need a sharp pencil, a ruler, a protractor and compasses. Label each shape.</p>
      <div class="pp-cols">
        <div class="pp-q"><p><b>1.</b> Triangle ABC: AB = 7 cm, angle A = 50°, AC = 5 cm. Measure BC: ${blank(3)}</p><div class="pp-draw" style="height:50mm"></div></div>
        <div class="pp-q"><p><b>2.</b> Triangle PQR (use compasses): PQ = 8 cm, QR = 6 cm, PR = 5 cm. Measure angle P: ${blank(3)}</p><div class="pp-draw" style="height:50mm"></div></div>
        <div class="pp-q"><p><b>3.</b> Triangle XYZ: XY = 6 cm, angle X = 40°, angle Y = 75°. Measure XZ: ${blank(3)}. What is angle Z? ${blank(3)}</p><div class="pp-draw" style="height:50mm"></div></div>
        <div class="pp-q"><p><b>4.</b> A regular hexagon with sides of 4 cm. Each interior angle is 120°.</p><div class="pp-draw" style="height:50mm"></div></div></div>
      ${qs([`Can you draw a triangle with sides of 3 cm, 4 cm and 10 cm? Explain.${lines(2)}`], 5)}`,
    answers: answersPage(h, "Triangles and polygons, accurately", ["BC ≈ 5·4 cm", "Angle P ≈ 49°", "XZ ≈ 6·4 cm; angle Z = 65°", "Six equal sides of 4 cm; each angle 120°; it should close up exactly",
      "No: 3 + 4 = 7, which is shorter than 10, so the two short sides can't meet"], "Allow 2 mm and 2° either way. Check lines are sharp and construction arcs are left showing.")
  }));

  add("paper-missing-angles", T3("angles-in-shapes-and-with-parallel-lines"), "Missing angles", "Corresponding, alternate and vertically opposite angles, angles in triangles and quadrilaterals, and naming angles.", (who, h) => {
    const lines2 = svg(300, 180, `<line x1="10" y1="60" x2="290" y2="60" class="pp-shape"/><line x1="10" y1="130" x2="290" y2="130" class="pp-shape"/>
      <line x1="60" y1="170" x2="240" y2="10" class="pp-shape"/>
      <path d="M36 54 L44 60 L36 66 M36 124 L44 130 L36 136" class="pp-shape"/>
      <text x="208" y="52" class="pp-lab">65°</text><text x="150" y="52" class="pp-lab">b</text><text x="140" y="80" class="pp-lab">c</text><text x="200" y="80" class="pp-lab">d</text>
      <text x="124" y="122" class="pp-lab">e</text><text x="76" y="122" class="pp-lab">f</text><text x="64" y="150" class="pp-lab">g</text><text x="120" y="150" class="pp-lab">h</text>`);
    return {
      pupil: `${h.sheetHead("Missing angles", who)}<p>Diagrams are not drawn to scale. Give a reason for every answer.</p>
        <div class="pp-side"><div>${lines2}<p class="hint">The arrows show the two lines are parallel.</p></div>
          <div class="pp-q"><p><b>1.</b> Find angles b to h.</p>${["b", "c", "d", "e", "f", "g", "h"].map(a => `<p>${a} = ${blank(2)}° because ${blank(12)}</p>`).join("")}</div></div>
        ${qs([`A triangle has angles of 47° and 68°. Find the third angle, and give a reason.${lines(1)}`,
          `An isosceles triangle has a top angle of 40°. Find the other two angles.${lines(1)}`,
          `A quadrilateral has angles of 90°, 110° and 75°. Find the fourth angle.${lines(1)}`,
          `Three angles meet at a point: 150°, 95° and x. Find x.${lines(1)}`,
          `In triangle PQR, the angle at Q is written ∠PQR. Write the three-letter name for the angle at R. ${blank(5)}`], 2)}`,
      answers: answersPage(h, "Missing angles", ["b = 115° (angles on a straight line), c = 65° (vertically opposite), d = 115° (vertically opposite b), e = 65° (corresponding), f = 115° (corresponding to b), g = 65° (vertically opposite e), h = 115° (vertically opposite f)",
        "65° (angles in a triangle add to 180°)", "70° and 70° (180 − 40 = 140, shared equally)", "85° (angles in a quadrilateral add to 360°)", "115° (angles at a point add to 360°)", "∠PRQ (or ∠QRP)"])
    };
  });

  add("paper-route-scale", T3("bearings-scale-drawings-and-enlargement"), "Route and scale", "Three-figure bearings, a scale drawing of a route, map scales, and enlarging and reducing shapes.", (who, h) => {
    const s = 26;
    const route = svg(10 * s + 4, 7 * s + 4, `${gridLines(10, 7, s, 2, 2)}<circle cx="${2 + s}" cy="${2 + 4 * s}" r="4" class="pp-dot"/><text x="${s - 4}" y="${4 * s + 20}" class="pp-lab">Start</text>
      <line x1="${2 + s}" y1="${2 + 4 * s}" x2="${2 + s}" y2="${2 + 4 * s - 40}" class="pp-shape"/><text x="${s - 2}" y="${4 * s - 42}" class="pp-lab">N</text>`);
    const shape = svg(10 * s + 4, 7 * s + 4, `${gridLines(10, 7, s, 2, 2)}<polygon points="${[[1, 1], [3, 1], [3, 2], [2, 2], [2, 4], [1, 4]].map(([x, y]) => `${2 + x * s},${2 + y * s}`).join(" ")}" class="pp-fill"/>`);
    return {
      pupil: `${h.sheetHead("Route and scale", who)}
        ${qs([`Give the three-figure bearing of: north ${blank(3)} east ${blank(3)} south ${blank(3)} west ${blank(3)} north-east ${blank(3)} south-west ${blank(3)}`])}
        <div class="pp-side"><div>${route}</div><div class="pp-q"><p><b>2.</b> 1 square = 1 km. From Start, draw the route: 4 km on a bearing of 060°, then 3 km on a bearing of 150°.</p>
          <p>How far is the end from Start? ${blank(4)}</p><p>What bearing takes you back to Start? ${blank(4)}</p></div></div>
        ${qs([`A map's scale is 1 : 50 000. What does 1 cm on the map stand for? ${blank(5)} Two villages are 7 cm apart on the map. How far apart are they really? ${blank(4)}`], 3)}
        <div class="pp-side"><div>${shape}</div><div class="pp-q"><p><b>4.</b> Enlarge the shape by scale factor 2 on the same grid.</p>
          <p><b>5.</b> A 3 cm by 5 cm photo is enlarged by scale factor 3. New size: ${blank(5)}</p>
          <p><b>6.</b> A 12 cm by 8 cm drawing is reduced by scale factor ½. New size: ${blank(5)}</p></div></div>`,
      answers: answersPage(h, "Route and scale", ["000°, 090°, 180°, 270°, 045°, 225°", "5 km (the two legs are at right angles); about 277°", "500 m; 3·5 km",
        "Every side twice as long: 4, 2, 2, 4, 2 and 6 squares (the L is 4 wide and 6 tall)", "9 cm by 15 cm", "6 cm by 4 cm"], "Allow 2° and 2 mm either way on the scale drawing.")
    };
  });

  add("paper-four-quadrants", T3("coordinates-in-four-quadrants-and-symmetry"), "Four quadrants and symmetry", "Read and plot coordinates in all four quadrants, reflect a shape, count lines of symmetry and complete a pattern.", (who, h) => {
    const s = 22, o = 6 * s + 14;
    const nums = Array.from({ length: 13 }, (_, i) => i - 6).filter(n => n);
    const axes = svg(12 * s + 28, 12 * s + 28, `${gridLines(12, 12, s, 14, 14)}
      <line x1="14" y1="${o}" x2="${12 * s + 14}" y2="${o}" class="pp-axis"/><line x1="${o}" y1="14" x2="${o}" y2="${12 * s + 14}" class="pp-axis"/>
      ${nums.filter(n => n % 2 === 0).map(n => `<text x="${o + n * s - 4}" y="${o + 12}" class="pp-small">${n}</text><text x="${o - 16}" y="${o - n * s + 4}" class="pp-small">${n}</text>`).join("")}
      <text x="${12 * s + 16}" y="${o + 4}" class="pp-small">x</text><text x="${o - 3}" y="11" class="pp-small">y</text>
      ${[["P", -5, 4], ["Q", 3, -4], ["R", 0, -3]].map(([l, x, y]) => `<circle cx="${o + x * s}" cy="${o - y * s}" r="3" class="pp-dot"/><text x="${o + x * s + 4}" y="${o - y * s - 4}" class="pp-lab pp-halo">${l}</text>`).join("")}`);
    const pat = svg(8 * 16 + 4, 8 * 16 + 4, `${gridLines(8, 8, 16, 2, 2)}${[[0, 0], [1, 0], [0, 1], [2, 1], [1, 2], [3, 3], [2, 3], [0, 3]].map(([x, y]) => `<rect x="${2 + x * 16}" y="${2 + y * 16}" width="16" height="16" class="pp-fill"/>`).join("")}
      <line x1="${2 + 64}" y1="0" x2="${2 + 64}" y2="132" class="pp-dash"/><line x1="0" y1="${2 + 64}" x2="132" y2="${2 + 64}" class="pp-dash"/>`);
    return {
      pupil: `${h.sheetHead("Four quadrants and symmetry", who)}
        <div class="pp-side"><div>${axes}</div><div>
          ${qs([`Write the coordinates of P ${blank(3)} Q ${blank(3)} R ${blank(3)}`,
            `Plot A(2, 3), B(−4, 1), C(−3, −5) and D(5, −2) on the grid.`,
            `Plot (1, 1), (4, 1) and (4, 3) and join them to make a triangle. Reflect it in the y-axis. Write the new coordinates: ${lines(1)}`,
            `Reflect (2, −3) in the y-axis: ${blank(3)} In the x-axis: ${blank(3)}`])}</div></div>
        <div class="pp-q"><p><b>5.</b> How many lines of symmetry?</p>
          <div class="pp-next">${["square", "rectangle", "kite", "regular hexagon", "regular pentagon", "parallelogram", "equilateral triangle"].map(n => `<span>${n} ${blank(2)}</span>`).join("")}</div></div>
        <div class="pp-side"><div>${pat}</div><p><b>6.</b> The dashed lines are lines of symmetry. Shade squares to make the whole pattern symmetrical about both lines.</p></div>`,
      answers: answersPage(h, "Four quadrants and symmetry", ["P(−5, 4), Q(3, −4), R(0, −3)", "A top right, B top left, C bottom left, D bottom right", "(−1, 1), (−4, 1), (−4, 3)", "(−2, −3); (2, 3)",
        "4, 2, 1, 6, 5, 0, 3", "Each shaded square mirrored into the other three quarters: 32 squares shaded in all"])
    };
  });

  add("paper-trust-data", T3("data-fair-samples-clear-graphs-and-misleading-claims"), "Can you trust it?", "Judge claims, graphs and samples as robust, vague or misleading, describe a trend, and work out a pie chart.", (who, h) => {
    const bar = (lo, label) => svg(140, 130, `<line x1="30" y1="10" x2="30" y2="110" class="pp-axis"/><line x1="30" y1="110" x2="130" y2="110" class="pp-axis"/>
      ${[[48, "A", 50], [52, "B", 90]].map(([v, n, x]) => { const top = 110 - ((v - lo) / (55 - lo)) * 95; return `<rect x="${x}" y="${top}" width="26" height="${110 - top}" class="pp-fill"/><text x="${x + 8}" y="124" class="pp-small">${n}</text>`; }).join("")}
      <text x="2" y="114" class="pp-small">${lo}</text><text x="2" y="18" class="pp-small">55</text><text x="44" y="8" class="pp-small">${label}</text>`);
    return {
      pupil: `${h.sheetHead("Can you trust it?", who)}
        ${qs([`An advert says: "9 out of 10 people prefer Fizz!" The small print says 10 people were asked, at a Fizz launch party. Is the claim robust, vague or misleading? Why?${lines(2)}`])}
        <div class="pp-side"><div class="pp-cols">${bar(0, "Graph 1")}${bar(45, "Graph 2")}</div><div class="pp-q"><p><b>2.</b> Both graphs show sales (thousands) of brands A and B. Which one is misleading, and why?</p>${lines(2)}</div></div>
        ${qs([`To find the most popular sport in the year group, Lewis asks members of the football club. Why is this biased? How should he choose his sample?${lines(2)}`,
          `A town's average temperature (°C) from January to June: 3, 4, 6, 9, 12, 15. Describe the trend.${lines(1)}`], 3)}
        <div class="pp-side"><div>${svg(130, 130, `<circle cx="65" cy="65" r="60" class="pp-shape"/><circle cx="65" cy="65" r="2" class="pp-dot"/>`)}</div>
          <div class="pp-q"><p><b>5.</b> 36 pupils were asked how they get to school. Work out each angle, then draw the pie chart.</p>
            <table class="pp-table"><tr><th>Walk</th><th>Bus</th><th>Car</th><th>Cycle</th></tr><tr><td>18</td><td>9</td><td>6</td><td>3</td></tr><tr>${"<td>°</td>".repeat(4)}</tr></table></div></div>`,
      answers: answersPage(h, "Can you trust it?", ["Misleading: a tiny sample of 10, all at a Fizz event, so they're likely to favour Fizz", "Graph 2: its scale starts at 45, so B looks more than twice as tall as A, though 52 is only a little more than 48",
        "Football club members are likely to choose football. Choose a representative sample, such as names picked at random from the whole year group", "An increasing trend: it rises every month, by more each month from March",
        "Walk 180°, bus 90°, car 60°, cycle 30° (each pupil is 360 ÷ 36 = 10°)"])
    };
  });

  add("paper-chances", T3("probability-from-0-to-1"), "Chances and choices", "The probability scale, probabilities of simple events as fractions and decimals, expected numbers, an experiment, and decisions.", (who, h) => ({
    pupil: `${h.sheetHead("Chances and choices", who)}
      <div class="pp-q"><p><b>1.</b> Mark each letter on the probability scale.</p>
        ${svg(560, 46, `<line x1="20" y1="20" x2="540" y2="20" class="pp-axis"/>${[0, 0.25, 0.5, 0.75, 1].map(p => `<line x1="${20 + p * 520}" y1="13" x2="${20 + p * 520}" y2="27" class="pp-axis"/><text x="${12 + p * 520}" y="42" class="pp-small">${p}</text>`).join("")}`)}
        <p>A: rolling a 7 on a normal dice &nbsp; B: a coin landing heads &nbsp; C: picking red from a bag of 3 red and 1 blue &nbsp; D: rolling a 6 on a normal dice &nbsp; E: the sun rising tomorrow</p></div>
      ${qs([`A 12-sided dice is numbered 1 to 12. Find the probability, as a fraction, of: a prime ${blank(3)} an even number ${blank(3)} a multiple of 3 ${blank(3)} a 13 ${blank(3)}`,
        `A bag has 3 red, 5 blue and 2 green counters. Find each probability as a fraction and a decimal: blue ${blank(5)} red ${blank(5)} not green ${blank(5)}. Do the probabilities of red, blue and green add up to 1? ${blank(3)}`,
        `You pick a counter from the bag 50 times, putting it back each time. About how many times would you expect blue? ${blank(3)}`,
        `The probability of rain on a June day is 0·25. About how many rainy days would you expect in June (30 days)? ${blank(4)}`,
        `Toss a coin 30 times and tally the heads. Heads: ${blank(3)} out of 30. How does this compare with a probability of ½?${lines(1)}`,
        `There's a 10% chance of a storm tomorrow. Would that change your plans for a sailing trip? For a trip to the cinema? Explain.${lines(2)}`], 2)}`,
    answers: answersPage(h, "Chances and choices", ["A at 0, D at about 0·17, B at 0·5, C at 0·75, E at 1", "5/12 (2, 3, 5, 7, 11); 6/12 = ½; 4/12 = ⅓; 0",
      "½ = 0·5; 3/10 = 0·3; 8/10 = 0·8; yes: 0·3 + 0·5 + 0·2 = 1", "About 25", "7·5, so about 7 or 8 days", "Close to 15 but rarely exactly: the more tosses, the closer the frequency usually gets to ½",
      "A good answer weighs the consequences as well as the probability: a storm at sea is dangerous, so even 10% matters; at the cinema it hardly matters"])
  }));

  /* ===================== Second level (P5 to P7): maths ===================== */
  // One sheet for each Second level maths lesson that had only online practice. Each sheet works on
  // paper what the screen can't: reasoning, explaining, choosing a method, reading scales and charts.
  // Uses qs, trueFalse and matchUp from the Third level sheets (they come first in name order).

  const S2 = id => `lesson-second-${id}`;
  // A number line from lo to hi, a tick every step, a label every `every` ticks; marks are [value, letter]
  const s2Line = (lo, hi, step, every, marks = [], w = 560) => {
    const n = Math.round((hi - lo) / step), x = i => 20 + (i * (w - 40)) / n;
    const fmt = v => String(Math.round(v * 1000) / 1000).replace("-", "−").replace(".", "·");
    return svg(w, 62, `<line x1="14" y1="30" x2="${w - 14}" y2="30" class="pp-axis"/>
      ${Array.from({ length: n + 1 }, (_, i) => `<line x1="${x(i)}" y1="${i % every ? 24 : 20}" x2="${x(i)}" y2="${i % every ? 36 : 40}" class="pp-axis"/>${i % every ? "" : `<text x="${x(i)}" y="56" text-anchor="middle" class="pp-small">${fmt(lo + i * step)}</text>`}`).join("")}
      ${marks.map(([v, l]) => `<text x="${x((v - lo) / step)}" y="14" text-anchor="middle" class="pp-lab">${l}</text><line x1="${x((v - lo) / step)}" y1="16" x2="${x((v - lo) / step)}" y2="27" class="pp-axis"/>`).join("")}`);
  };

  add("paper-round-estimate", S2("rounding-large-numbers-and-decimals"), "Round and estimate", "Round big numbers and decimals, estimate before calculating, and decide which way to round in real problems.", (who, h) => ({
    pupil: `${h.sheetHead("Round and estimate", who)}
      <p><b>1.</b> Round each number.</p>
      <table class="pp-table"><tr><th>Number</th><th>to the nearest 1000</th><th>to the nearest 10 000</th><th>to the nearest 100 000</th></tr>
        ${["487 362", "1 253 849", "65 501"].map(n => `<tr><td>${n}</td><td></td><td></td><td></td></tr>`).join("")}</table>
      <p><b>2.</b> Round each decimal.</p>
      <table class="pp-table"><tr><th>Decimal</th><th>to the nearest whole number</th><th>to 1 decimal place</th><th>to 2 decimal places</th></tr>
        ${["7·463", "12·083", "0·958"].map(n => `<tr><td>${n}</td><td></td><td></td><td></td></tr>`).join("")}</table>
      <p><b>3.</b> Estimate first, then work out the exact answer.</p>
      <table class="pp-table"><tr><th>Calculation</th><th>My estimate</th><th>Exact answer</th></tr>
        ${["4 978 + 3 104", "9 012 − 2 897", "61 × 39"].map(c => `<tr><td>${c}</td><td></td><td></td></tr>`).join("")}</table>
      ${qs([`Rolls come in packs of 6. 38 people each need one roll. How many packs should you buy? Did you round up or down, and why?${lines(1)}`,
        `A stadium holds 67 482 people. One headline says "Nearly 70 000 fans", another says "67 000 fans". Which is more useful for a reader, and why?${lines(1)}`], 4)}
      ${trueFalse(6, ["3 499 rounded to the nearest 1000 is 4 000", "2·95 rounded to 1 decimal place is 3·0", "149 999 rounded to the nearest 100 000 is 100 000", "0·45 rounded to the nearest whole number is 1"])}`,
    answers: answersPage(h, "Round and estimate", ["487 000, 490 000, 500 000; 1 254 000, 1 250 000, 1 300 000; 66 000, 70 000, 100 000",
      "7, 7·5, 7·46; 12, 12·1, 12·08; 1, 1·0, 0·96",
      "5 000 + 3 000 = 8 000 (exact 8 082); 9 000 − 3 000 = 6 000 (exact 6 115); 60 × 40 = 2 400 (exact 2 379)",
      "38 ÷ 6 = 6 r 2, so 7 packs: round up, or two people go without", "Either, with a reason: 67 000 is closer (to the nearest thousand); \"nearly 70 000\" gives the size quickly",
      "6. False (3 000); True; True; False (0)"], "Listen for why a real problem rounds up or down, not only the rule.")
  }));

  add("paper-millions", S2("place-value-to-a-million"), "Numbers to a million", "Read, write and order numbers to a million, the value of each digit, and adding and taking away 1000s and 10 000s.", (who, h) => ({
    pupil: `${h.sheetHead("Numbers to a million", who)}
      ${qs([`Write in figures: four hundred and six thousand, two hundred and fifty ${blank(5)} · seventy thousand and nine ${blank(5)} · one million ${blank(5)}`,
        `Write in words: 503 018 ${lines(1)} 240 600 ${lines(1)}`,
        `What is the 7 worth in each number? 372 145 ${blank(4)} &nbsp; 917 004 ${blank(4)} &nbsp; 700 321 ${blank(4)}`,
        `Put in order, smallest first: 504 300 · 540 030 · 54 300 · 503 400 · 500 430 ${lines(1)}`])}
      <p><b>5.</b> Fill in the table.</p>
      <table class="pp-table"><tr><th>Number</th><th>+ 1000</th><th>+ 10 000</th><th>− 100</th></tr>
        ${["48 950", "299 100", "990 000"].map(n => `<tr><td>${n}</td><td></td><td></td><td></td></tr>`).join("")}</table>
      ${qs([`Use the digits 3, 0, 8, 5, 1 and 6 once each. Make the largest six-digit number ${blank(5)} and the smallest ${blank(5)}`,
        `Sam says 99 999 is bigger than 100 000 because it has more nines. Is Sam right? Explain.${lines(2)}`], 6)}`,
    answers: answersPage(h, "Numbers to a million", ["406 250; 70 009; 1 000 000", "five hundred and three thousand and eighteen; two hundred and forty thousand, six hundred",
      "70 000; 7 000; 700 000", "54 300, 500 430, 503 400, 504 300, 540 030",
      "49 950, 58 950, 48 850; 300 100, 309 100, 299 000; 991 000, 1 000 000, 989 900",
      "865 310; 103 568 (a number can't start with 0)", "No: 100 000 has six digits, so it has a hundred thousands. 99 999 is one less than 100 000."],
      "Watch the zeros in 70 009 and 503 018: pupils often write 7 009 or 50 318. Ask what each digit is worth.")
  }));

  add("paper-thousandths", S2("decimals-to-three-places"), "Tenths, hundredths, thousandths", "The value of each digit in a decimal, partitioning, ordering and comparing decimals, and placing them on a line.", (who, h) => ({
    pupil: `${h.sheetHead("Tenths, hundredths, thousandths", who)}
      ${qs([`What is the 4 worth? 3·45 ${blank(4)} &nbsp; 0·074 ${blank(4)} &nbsp; 2·148 ${blank(4)} &nbsp; 41·6 ${blank(4)}`,
        `Fill in the gaps. 6·27 = 6 ones, ${blank(2)} tenths and ${blank(2)} hundredths &nbsp; · &nbsp; 3·6 = ${blank(2)} tenths &nbsp; · &nbsp; 0·45 = ${blank(2)} hundredths &nbsp; · &nbsp; 1·205 = 1 + ${blank(2)} + ${blank(3)}`,
        `Put in order, smallest first: 0·5 · 0·45 · 0·405 · 0·054 · 0·54 ${lines(1)}`,
        `Write &lt;, &gt; or =. &nbsp; 0·7 ${blank(1)} 0·70 &nbsp; · &nbsp; 0·08 ${blank(1)} 0·8 &nbsp; · &nbsp; 1·305 ${blank(1)} 1·35 &nbsp; · &nbsp; 2·1 ${blank(1)} 2·099`])}
      <div class="pp-q"><p><b>5.</b> Draw an arrow to show where each number goes: <b>0·3 &nbsp; 0·75 &nbsp; 0·05 &nbsp; 0·96</b></p>${s2Line(0, 1, 0.05, 2)}</div>
      ${qs([`Times in a 100 m race: Ava 14·08 s, Ben 14·8 s, Cara 14·085 s, Dev 14·18 s. Put them in finishing order. Who won?${lines(1)}`,
        `Lily says 0·25 is bigger than 0·3 because 25 is bigger than 3. Explain her mistake.${lines(2)}`], 6)}`,
    answers: answersPage(h, "Tenths, hundredths, thousandths", ["4 tenths (0·4); 4 hundredths (0·04); 4 hundredths (0·04); 4 tens (40)", "2 and 7; 36; 45; 0·2 + 0·005",
      "0·054, 0·405, 0·45, 0·5, 0·54", "=, &lt;, &lt;, &gt;", "Arrows at 0·3, three-quarters of the way (0·75), halfway between 0 and the first tick (0·05), and just before 1",
      "Ava (14·08), Cara (14·085), Dev (14·18), Ben (14·8). Ava won: the smallest time is the fastest.",
      "0·3 is 3 tenths, which is 30 hundredths; 0·25 is only 25 hundredths. Compare the tenths first."],
      "\"Longer means bigger\" is the common mistake (0·405 &gt; 0·45). Ask pupils to write each number with the same number of decimal places.")
  }));

  add("paper-big-sums", S2("adding-and-subtracting-large-numbers-and-decimals"), "Big numbers and decimals", "Written and mental adding and subtracting with large numbers and decimals, missing digits, and checking with the inverse.", (who, h) => ({
    pupil: `${h.sheetHead("Big numbers and decimals", who)}
      <p><b>1.</b> Work these out. Show your working.</p>
      <div class="pp-grid3">${["45 678 + 27 945", "304 015 − 128 760", "512 400 + 98 650", "6·75 + 12·8", "20 − 7·36", "15·4 − 8·75"]
        .map((c, i) => `<div class="pp-cell"><p><b>${String.fromCharCode(97 + i)})</b> ${c} =</p><div class="pp-draw" style="height:18mm"></div></div>`).join("")}</div>
      ${qs([`Would you work these out in your head or on paper? Choose, then explain why. &nbsp; 3 000 − 1 999 &nbsp; · &nbsp; 46 381 + 29 754${lines(2)}`,
        `Find the missing digits: &nbsp; 3 ☐ 6 + 1 4 ☐ = 5 1 3`,
        `A festival sold 128 450 tickets on Saturday and 96 875 on Sunday. How many tickets altogether? How many more on Saturday?${lines(2)}`,
        `Jo has £20. She buys a book for £7·49 and a pen for £2·85. How much change does she get?${lines(1)}`,
        `Mark says 8 004 − 3 567 = 4 547. Check with an addition. Is he right? If not, find the right answer.${lines(2)}`], 2)}`,
    answers: answersPage(h, "Big numbers and decimals", ["a) 73 623  b) 175 255  c) 611 050  d) 19·55  e) 12·64  f) 6·65",
      "3 000 − 1 999: in your head, as 3 000 − 2 000 + 1 = 1 001. 46 381 + 29 754 = 76 135: on paper, as there are many exchanges.",
      "3 6 6 + 1 4 7 = 5 1 3", "225 325 tickets; 31 575 more on Saturday", "£7·49 + £2·85 = £10·34, so £9·66 change",
      "4 547 + 3 567 = 8 114, not 8 004, so he's wrong. 8 004 − 3 567 = 4 437."],
      "For decimals, look for the points lined up (6·75 + 12·80). For 20 − 7·36, look for 20·00.")
  }));

  add("paper-facts-powers-ten", S2("multiplication-and-division-facts-and-10-100-1000"), "Facts and powers of ten", "Times tables and division facts, multiplying and dividing by 10, 100 and 1000, and using a fact to work out others.", (who, h) => ({
    pupil: `${h.sheetHead("Facts and powers of ten", who)}
      <div class="pp-q"><p><b>1.</b> Quick facts.</p><div class="pp-next">${["7 × 8", "9 × 6", "8 × 8", "6 × 7", "9 × 4", "7 × 9", "63 ÷ 9", "72 ÷ 8", "48 ÷ 6", "81 ÷ 9", "56 ÷ 7", "42 ÷ 6"].map(c => `<span>${c} = ${blank(2)}</span>`).join("")}</div></div>
      <p><b>2.</b> Fill in the table.</p>
      <table class="pp-table"><tr><th>Number</th><th>× 10</th><th>× 100</th><th>× 1000</th></tr><tr><td>3·7</td><td></td><td></td><td></td></tr><tr><td>0·06</td><td></td><td></td><td></td></tr>
        <tr><th>Number</th><th>÷ 10</th><th>÷ 100</th><th>÷ 1000</th></tr><tr><td>45</td><td></td><td></td><td></td></tr><tr><td>2 300</td><td></td><td></td><td></td></tr></table>
      ${qs([`Missing numbers: ${blank(3)} × 100 = 2 300 &nbsp; · &nbsp; 5·2 × ${blank(3)} = 520 &nbsp; · &nbsp; 8 400 ÷ ${blank(3)} = 8·4 &nbsp; · &nbsp; ${blank(3)} ÷ 10 = 0·9`,
        `7 × 8 = 56. Use this to work out: 70 × 8 = ${blank(3)} &nbsp; 7 × 80 = ${blank(3)} &nbsp; 0·7 × 8 = ${blank(3)} &nbsp; 5 600 ÷ 8 = ${blank(3)}`,
        `A box holds 1 000 sheets of paper. How many boxes hold 45 000 sheets? ${blank(3)} &nbsp; A metre of ribbon costs £0·85. How much do 100 metres cost? ${blank(3)}`,
        `Josh says "to multiply by 10, add a zero", so 3·5 × 10 = 3·50. Explain why that's wrong, and what really happens.${lines(2)}`], 3)}`,
    answers: answersPage(h, "Facts and powers of ten", ["56, 54, 64, 42, 36, 63; 7, 9, 8, 9, 8, 7", "37, 370, 3 700; 0·6, 6, 60; 4·5, 0·45, 0·045; 230, 23, 2·3",
      "23; 100; 1 000; 9", "560; 560; 5·6; 700", "45 boxes; £85",
      "3·50 is the same as 3·5. Multiplying by 10 makes every digit worth ten times as much, so each digit moves one place to the left: 35."],
      "Look for digits moving, not the decimal point \"jumping\". Place value charts help.")
  }));

  add("paper-long-multiply", S2("multiplying-by-2-digits-and-dividing-with-decimal-answers"), "Multiply and divide on paper", "Multiplying by two-digit numbers, decimals times a digit, dividing with decimal answers, and choosing what to do with a remainder.", (who, h) => ({
    pupil: `${h.sheetHead("Multiply and divide on paper", who)}
      <p><b>1.</b> Estimate first, then calculate. Use any written method.</p>
      <div class="pp-grid3">${["34 × 26", "58 × 47", "125 × 32"].map((c, i) => `<div class="pp-cell"><p><b>${String.fromCharCode(97 + i)})</b> ${c}</p><p>Estimate: ${blank(3)}</p><div class="pp-draw" style="height:26mm"></div></div>`).join("")}</div>
      <div class="pp-q"><p><b>2.</b> Decimals times a digit.</p><div class="pp-next">${["4·6 × 3", "2·35 × 4", "0·78 × 6"].map(c => `<span>${c} = ${blank(3)}</span>`).join("")}</div></div>
      <div class="pp-q"><p><b>3.</b> Divide. Give each answer as a decimal, not a remainder.</p><div class="pp-next">${["43 ÷ 5", "27 ÷ 4", "9·6 ÷ 3", "52 ÷ 8"].map(c => `<span>${c} = ${blank(3)}</span>`).join("")}</div></div>
      ${qs([`28 pupils each pay £14 for a trip. How much is paid altogether?${lines(1)}`,
        `A 7·5 m rope is cut into 6 equal pieces. How long is each piece?${lines(1)}`,
        `150 eggs are packed in boxes of 12. How many boxes are needed to pack all the eggs? Explain what you did with the remainder.${lines(2)}`], 4)}`,
    answers: answersPage(h, "Multiply and divide on paper", ["a) 30 × 30 = 900; 884  b) 60 × 50 = 3 000; 2 726  c) 100 × 30 = 3 000 (or 125 × 30 = 3 750); 4 000",
      "13·8; 9·4; 4·68", "8·6; 6·75; 3·2; 6·5", "£392", "1·25 m", "150 ÷ 12 = 12 r 6 (12·5), so 13 boxes: the last 6 eggs still need a box"],
      "Check estimates are made before calculating, and used to check the answer.")
  }));

  add("paper-negatives-line", S2("negative-numbers"), "Negative numbers", "Negative numbers on a line, in temperatures, lifts and money, and ordering them.", (who, h) => ({
    pupil: `${h.sheetHead("Negative numbers", who)}
      <div class="pp-q"><p><b>1.</b> Write the letter of each number above the line: <b>A −7 &nbsp; B 3 &nbsp; C −2 &nbsp; D 8 &nbsp; E −10</b></p>${s2Line(-10, 10, 1, 5)}</div>
      ${qs([`Put these temperatures in order, coldest first: 3°C · −5°C · 0°C · −1°C · −8°C · 6°C ${lines(1)}`,
        `It is −3°C and gets 5 degrees warmer. What is the temperature now? ${blank(3)}`,
        `It is 4°C and the temperature drops by 7 degrees. What is it now? ${blank(3)}`,
        `In the morning it was −6°C. By the afternoon it was 2°C. How many degrees did it rise? ${blank(3)}`,
        `A lift starts on floor 4. The car park is floor −2. How many floors does the lift go down? ${blank(3)}`,
        `Kim has £5 in her bank account and pays £8 with her card. What does her account show now? ${blank(3)}`,
        `Write three places where we use negative numbers in real life.${lines(2)}`], 2)}
      ${trueFalse(9, ["−9 is bigger than −2", "−1 is bigger than −10", "0 is bigger than −5", "−4 and 4 are the same distance from 0"])}`,
    answers: answersPage(h, "Negative numbers", ["E at −10, A at −7, C at −2, B at 3, D at 8", "−8, −5, −1, 0, 3, 6", "2°C", "−3°C", "8 degrees", "6 floors", "−£3 (£3 overdrawn)",
      "For example: temperatures, below sea level, bank accounts, lift floors below ground, golf scores", "9. False; True; True; True"],
      "If a pupil thinks −9 is bigger than −2, use a thermometer: which is colder?")
  }));

  add("paper-factors-primes", S2("multiples-factors-and-primes"), "Multiples, factors and primes", "Find multiples and factors, spot primes, sort numbers in a table and solve a common multiple problem.", (who, h) => ({
    pupil: `${h.sheetHead("Multiples, factors and primes", who)}
      ${qs([`Write the first five multiples of 7: ${blank(8)} &nbsp; and of 12: ${blank(8)}`,
        `Write all the factors of 24: ${blank(8)} &nbsp; 36: ${blank(9)} &nbsp; 17: ${blank(3)}`,
        `Circle the prime numbers: &nbsp; 2 &nbsp; 9 &nbsp; 11 &nbsp; 15 &nbsp; 19 &nbsp; 21 &nbsp; 23 &nbsp; 27 &nbsp; 29 &nbsp; 31`])}
      <div class="pp-q"><p><b>4.</b> Write each number in the right box: &nbsp; 2 &nbsp; 4 &nbsp; 6 &nbsp; 9 &nbsp; 12 &nbsp; 15 &nbsp; 18 &nbsp; 20 &nbsp; 27 &nbsp; 36</p>
        <table class="pp-table"><tr><th></th><th>A factor of 36</th><th>Not a factor of 36</th></tr><tr><th>A multiple of 3</th><td style="height:40px"></td><td></td></tr><tr><th>Not a multiple of 3</th><td style="height:40px"></td><td></td></tr></table></div>
      ${qs([`One bus leaves every 6 minutes and another every 8 minutes. Both leave at 9:00. When do they next leave together? Show how you know.${lines(2)}`,
        `Why is 1 not a prime number? Why is 2 the only even prime?${lines(2)}`], 5)}`,
    answers: answersPage(h, "Multiples, factors and primes", ["7, 14, 21, 28, 35; 12, 24, 36, 48, 60", "1, 2, 3, 4, 6, 8, 12, 24; 1, 2, 3, 4, 6, 9, 12, 18, 36; 1, 17",
      "2, 11, 19, 23, 29, 31", "Multiple of 3 and factor of 36: 6, 9, 12, 18, 36. Multiple of 3, not a factor: 15, 27. Factor, not a multiple of 3: 2, 4. Neither: 20.",
      "9:24 (24 is the lowest common multiple of 6 and 8)", "A prime has exactly two factors; 1 has only one. Every other even number has 2 as a factor as well as 1 and itself."],
      "Listen for factor pairs (1 × 24, 2 × 12, 3 × 8, 4 × 6) as a way to find them all.")
  }));

  add("paper-same-value", S2("fractions-decimals-and-percentages-are-linked"), "Same value, different forms", "Fractions, decimals and percentages for the same amount, ordering them, choosing the easiest form, and a deal to compare.", (who, h) => {
    const grid = svg(162, 162, gridLines(10, 10, 16, 1, 1));
    return {
      pupil: `${h.sheetHead("Same value, different forms", who)}
        <p><b>1.</b> Fill in the table.</p>
        <table class="pp-table"><tr><th>Fraction</th><th>Decimal</th><th>Percentage</th></tr>
          ${[["1/2", "0·5", "50%"], ["1/4", "", ""], ["", "0·75", ""], ["", "", "10%"], ["2/5", "", ""], ["", "0·07", ""], ["", "", "30%"]].map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>
        ${qs([`Put in order, smallest first: 0·6 · 55% · ¾ · 0·08 · ½ ${lines(1)}`,
          `Choose the easiest form, then work it out: 25% of 48 = ${blank(3)} &nbsp; 0·5 × 36 = ${blank(3)} &nbsp; 10% of 70 = ${blank(3)}`,
          `A jacket costs £40. Shop A takes ¼ off. Shop B takes 20% off. Which shop is cheaper, and by how much?${lines(2)}`], 2)}
        <div class="pp-side"><div>${grid}</div><div>${qs([`Shade 0·35 of the grid. What percentage is shaded? ${blank(3)} What fraction? ${blank(3)}`], 5)}
          ${trueFalse(6, ["0·4 = 4%", "3/10 = 30%", "0·25 = ¼", "⅓ = 0·3"])}</div></div>`,
      answers: answersPage(h, "Same value, different forms", ["1/4 = 0·25 = 25%; 3/4 = 0·75 = 75%; 1/10 = 0·1 = 10%; 2/5 = 0·4 = 40%; 7/100 = 0·07 = 7%; 3/10 = 0·3 = 30%",
        "0·08, ½, 55%, 0·6, ¾", "12 (¼ of 48); 18 (half of 36); 7", "A: £40 − £10 = £30. B: £40 − £8 = £32. Shop A is £2 cheaper.", "35 squares; 35%; 35/100 = 7/20",
        "6. False (40%); True; True; False (0·333…)"], "Ask why ¼ off is more than 20% off: ¼ is 25%.")
    };
  });

  add("paper-amounts", S2("percentages-and-fractions-of-amounts"), "Fractions and percentages of amounts", "Find fractions and percentages of amounts, sale prices, a class survey, and how to build 15% from 10% and 5%.", (who, h) => ({
    pupil: `${h.sheetHead("Fractions and percentages of amounts", who)}
      <div class="pp-q"><p><b>1.</b> Fractions of amounts.</p><div class="pp-next">${["⅓ of 27", "⅗ of 60", "⅔ of 45", "¾ of 120", "⅝ of 40", "7/10 of 200"].map(c => `<span>${c} = ${blank(3)}</span>`).join("")}</div></div>
      <div class="pp-q"><p><b>2.</b> Percentages of amounts.</p><div class="pp-next">${["10% of 350", "25% of 84", "50% of £6·40", "15% of 60", "5% of 240", "75% of 48"].map(c => `<span>${c} = ${blank(3)}</span>`).join("")}</div></div>
      ${qs([`Trainers cost £80. In a sale they are 15% off. How much is taken off? ${blank(3)} What is the sale price? ${blank(3)}`,
        `A £24 game has 25% off. What is the sale price? ${blank(3)}`,
        `In a class of 30, 40% walk to school, ⅓ come by bus and the rest come by car. How many come each way? Show your working.${lines(2)}`,
        `Explain how you can find 15% of any amount using 10% and 5%. Use 15% of £60 as your example.${lines(2)}`], 3)}`,
    answers: answersPage(h, "Fractions and percentages of amounts", ["9; 36; 30; 90; 25; 140", "35; 21; £3·20; 9; 12; 36", "£12 off; £68", "£18",
      "Walk 12 (10% is 3, × 4); bus 10; car 8", "Find 10% (divide by 10: £6), halve it for 5% (£3), then add: 15% = £9"],
      "For ⅗ of 60, look for \"divide by the bottom, multiply by the top\": 60 ÷ 5 = 12, × 3 = 36.")
  }));

  add("paper-equivalent", S2("equivalent-fractions-and-simplest-form"), "Equivalent fractions", "Make equivalent fractions, simplify, order fractions with different denominators, and explain with a diagram.", (who, h) => ({
    pupil: `${h.sheetHead("Equivalent fractions", who)}
      ${qs([`Fill in the missing numbers: &nbsp; 1/2 = ${blank(1)}/8 &nbsp; · &nbsp; 3/4 = 9/${blank(1)} &nbsp; · &nbsp; 2/5 = ${blank(1)}/20 &nbsp; · &nbsp; 6/9 = 2/${blank(1)} &nbsp; · &nbsp; 10/15 = ${blank(1)}/3`,
        `Write each fraction in its simplest form: &nbsp; 6/8 ${blank(2)} &nbsp; 10/12 ${blank(2)} &nbsp; 15/25 ${blank(2)} &nbsp; 14/21 ${blank(2)} &nbsp; 20/50 ${blank(2)} &nbsp; 9/27 ${blank(2)}`,
        `Put in order, smallest first: 3/4 · 2/3 · 5/12 · 1/2 · 5/6. Hint: change them all to twelfths. ${lines(1)}`,
        `Draw two bars the same length to show that 2/3 = 4/6.<div class="pp-draw pp-short"></div>`,
        `Ali ate 3/8 of a pizza. Beth ate 1/4 of a pizza the same size. Who ate more? How do you know?${lines(1)}`,
        `Which is the odd one out? 2/3 · 4/6 · 6/9 · 8/10. Explain.${lines(1)}`])}`,
    answers: answersPage(h, "Equivalent fractions", ["4; 12; 8; 3; 2", "3/4; 5/6; 3/5; 2/3; 2/5; 1/3", "5/12, 1/2 (6/12), 2/3 (8/12), 3/4 (9/12), 5/6 (10/12)",
      "One bar in 3 equal parts with 2 shaded; the other in 6 equal parts with 4 shaded; the shaded lengths match", "Ali: 1/4 = 2/8, and 3/8 is more than 2/8",
      "8/10: the others all equal 2/3, but 8/10 = 4/5"], "Ask what you did to the top and the bottom, and why that keeps the fraction the same size.")
  }));

  add("paper-budget", S2("budgets-best-value-profit-and-loss"), "Budget and best value", "Plan a meal for three on a £25 budget, compare best value, work out profit and loss, and think about paying by card.", (who, h) => ({
    pupil: `${h.sheetHead("Budget and best value", who)}
      <div class="pp-side"><table class="pp-table"><tr><th colspan="2">Café prices</th></tr>${[["Pizza", "£6·50"], ["Burger", "£5·25"], ["Salad", "£4·80"], ["Smoothie", "£2·90"], ["Juice", "£1·35"], ["Ice cream", "£2·15"], ["Cookie", "£0·95"]].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join("")}</table>
        <div><p><b>1.</b> Plan lunch for 3 people. Each needs a main meal and a drink. Spend no more than <b>£25</b>.</p>
          <table class="pp-table"><tr><th>Item</th><th>How many</th><th>Cost</th></tr>${"<tr><td></td><td></td><td></td></tr>".repeat(5)}<tr><th colspan="2">Total</th><td></td></tr></table>
          <p>Change from £25: ${blank(3)}</p></div></div>
      ${qs([`Pack A: 6 rolls for £1·80. Pack B: 10 rolls for £2·70. Which is better value? Show how you know.${lines(2)}`,
        `4 cinema tickets cost £34. How much is one ticket? ${blank(3)}`,
        `A class spends £14·60 on ingredients and sells 36 cakes at 50p each. Did they make a profit or a loss? How much?${lines(1)}`,
        `Ravi bought a comic for £4·50 and sold it for £3·75. Profit or loss? How much? ${blank(4)}`,
        `Give one good thing and one risk about paying with a bank card or phone instead of cash.${lines(2)}`], 2)}`,
    answers: answersPage(h, "Budget and best value", ["Answers vary. Check: three mains and three drinks, correct total, total no more than £25, correct change. For example 3 burgers (£15·75) and 3 juices (£4·05) = £19·80, £5·20 change.",
      "A: 30p a roll. B: 27p a roll. B is better value.", "£8·50", "36 × 50p = £18; £18 − £14·60 = £3·40 profit", "Loss of 75p",
      "For example: good: quick, no need to carry cash, a record of spending. Risk: easy to overspend, lost or stolen card, someone could copy details."])
  }));

  add("paper-timetables", S2("12-and-24-hour-time-and-timetables"), "Timetable time", "Change between 12- and 24-hour time, plan a journey from a bus timetable, and work with dates.", (who, h) => ({
    pupil: `${h.sheetHead("Timetable time", who)}
      <p><b>1.</b> Change to the other kind of time.</p>
      <table class="pp-table"><tr><th>12-hour</th><th>24-hour</th><th>12-hour</th><th>24-hour</th></tr>
        <tr><td>3:45 pm</td><td></td><td></td><td>18:20</td></tr><tr><td>9:05 am</td><td></td><td></td><td>23:55</td></tr><tr><td>12:30 am</td><td></td><td></td><td>00:15</td></tr></table>
      <p><b>2.</b> Use the bus timetable.</p>
      <table class="pp-table"><tr><th>Town Centre</th><td>08:15</td><td>09:40</td><td>11:05</td></tr><tr><th>Library</th><td>08:27</td><td>09:52</td><td>11:17</td></tr>
        <tr><th>Park</th><td>08:41</td><td>10:06</td><td>11:31</td></tr><tr><th>Station</th><td>08:58</td><td>10:23</td><td>11:48</td></tr></table>
      ${qs([`How long does the bus take from the Town Centre to the Station? ${blank(4)}`,
        `You get on at the Library and need to be at the Station by 10:30. Which bus do you catch? ${blank(4)}`,
        `You reach the Library at 09:57. How long must you wait for the next bus? ${blank(4)}`,
        `Write the time the 11:05 bus reaches the Park in 12-hour time. ${blank(4)}`,
        `A swimming course starts on Monday 3 March and runs every Monday for 4 weeks. What is the date of the last lesson? ${blank(4)}`], 3)}`,
    answers: answersPage(h, "Timetable time", ["15:45; 09:05; 00:30; 6:20 pm; 11:55 pm; 12:15 am", "(The timetable is for questions 3 to 7.)", "43 minutes", "The 09:52 (it arrives at 10:23)", "1 hour 20 minutes (until 11:17)", "11:31 am", "Monday 24 March"],
      "12:30 am is half past midnight (00:30). Pupils often write 12:30.")
  }));

  add("paper-durations", S2("durations-units-of-time-speed-and-distance"), "How long, how far, how fast", "Convert units of time, work out durations across hours, choose the right timer, and use speed, distance and time.", (who, h) => ({
    pupil: `${h.sheetHead("How long, how far, how fast", who)}
      <div class="pp-q"><p><b>1.</b> Convert.</p><div class="pp-next">${["1¾ hours = ___ minutes", "2½ hours = ___ minutes", "200 seconds = ___ min ___ s", "90 minutes = ___ hours", "3 days = ___ hours"].map(c => `<span>${c.replace(/___/g, blank(2))}</span>`).join("")}</div></div>
      <p><b>2.</b> How long is it from the start to the end?</p>
      <table class="pp-table"><tr><th>Start</th><th>End</th><th>How long?</th></tr><tr><td>10:45</td><td>13:20</td><td></td></tr><tr><td>21:50</td><td>00:15 the next day</td><td></td></tr><tr><td>7:35 am</td><td>4:10 pm</td><td></td></tr></table>
      ${matchUp(3, "Match each thing to the best way to time it.", ["A 100 m sprint", "Boiling an egg", "A flight to Spain", "Growing a sunflower"], ["Days or weeks", "Minutes on a kitchen timer", "A stopwatch, to hundredths of a second", "Hours and minutes"])}
      ${qs([`A car travels at 60 km per hour for 2½ hours. How far does it go? ${blank(3)}`,
        `Mo walks at 4 km per hour. How long does a 10 km walk take? ${blank(3)}`,
        `A train goes 240 km in 2 hours. What is its average speed? ${blank(3)}`,
        `Ella ran 100 m in 12·47 s and Finn in 12·5 s. Who was faster, and by how much? ${blank(5)}`], 4)}`,
    answers: answersPage(h, "How long, how far, how fast", ["105; 150; 3 min 20 s; 1½; 72", "2 h 35 min; 2 h 25 min; 8 h 35 min",
      "Sprint: stopwatch to hundredths. Egg: minutes on a kitchen timer. Flight: hours and minutes. Sunflower: days or weeks.", "150 km", "2½ hours (2 h 30 min)", "120 km per hour", "Ella, by 0·03 s"],
      "For durations, look for counting on to the next hour, then on again, rather than taking away the times.")
  }));

  add("paper-measure-convert", S2("estimate-measure-and-convert-metric-units"), "Measure and convert", "Estimate with familiar objects, read scales, convert metric units and solve measuring problems.", (who, h) => ({
    pupil: `${h.sheetHead("Measure and convert", who)}
      ${matchUp(1, "Match each thing to the best estimate.", ["The height of a door", "A bag of sugar", "A mug of tea", "A new pencil"], ["300 ml", "15 cm", "2 m", "1 kg"])}
      <div class="pp-q"><p><b>2.</b> What does each arrow show? &nbsp; A ${blank(3)} ml &nbsp; B ${blank(3)} kg</p>${s2Line(0, 500, 20, 5, [[340, "A"]])}${s2Line(0, 2, 0.1, 5, [[1.3, "B"]])}</div>
      <div class="pp-q"><p><b>3.</b> Convert.</p><div class="pp-next">${["550 cm = ___ m", "2·4 km = ___ m", "3 750 g = ___ kg", "0·6 l = ___ ml", "85 mm = ___ cm", "1·25 l = ___ ml"].map(c => `<span>${c.replace("___", blank(3))}</span>`).join("")}</div></div>
      ${qs([`Put in order, lightest first: 1·5 kg · 1 450 g · 0·9 kg · 1 kg 20 g ${lines(1)}`,
        `A recipe needs 750 g of flour. A bag holds 1·5 kg. How many times can you make the recipe? ${blank(3)}`,
        `A 3 m ribbon is cut into 40 cm pieces. How many pieces? How much is left over?${lines(1)}`], 4)}`,
    answers: answersPage(h, "Measure and convert", ["Door: 2 m. Sugar: 1 kg. Mug: 300 ml. Pencil: 15 cm.", "A 340 ml; B 1·3 kg", "5·5 m; 2 400 m; 3·75 kg; 600 ml; 8·5 cm; 1 250 ml",
      "0·9 kg, 1 kg 20 g, 1 450 g, 1·5 kg", "2 times", "7 pieces (280 cm), 20 cm left"],
      "For the scales, ask what each small step is worth before reading the arrow.")
  }));

  add("paper-area-volume", S2("perimeter-area-and-volume"), "Perimeter, area and volume", "Perimeter and area of rectangles, triangles and an L-shape, volume of cuboids, and drawing a shape to a given area and perimeter.", (who, h) => {
    const s = 14;
    const shapes = svg(600, 150, `<rect x="10" y="20" width="${8 * s}" height="${5 * s}" class="pp-shape"/><text x="${10 + 4 * s}" y="14" text-anchor="middle" class="pp-small">8 cm</text><text x="${16 + 8 * s}" y="${24 + 2.5 * s}" class="pp-small">5 cm</text><text x="10" y="${40 + 5 * s}" class="pp-lab">A</text>
      <polygon points="220,${20 + 6 * s} ${220 + 8 * s},${20 + 6 * s} 220,20" class="pp-shape"/><text x="${220 + 4 * s}" y="${36 + 6 * s}" text-anchor="middle" class="pp-small">8 cm</text><text x="182" y="${24 + 3 * s}" class="pp-small">6 cm</text><text x="${226 + 4 * s}" y="${16 + 3 * s}" class="pp-small">10 cm</text><text x="200" y="${48 + 6 * s}" class="pp-lab">B</text>
      <polygon points="400,20 ${400 + 10 * s},20 ${400 + 10 * s},${20 + 6 * s} ${400 + 4 * s},${20 + 6 * s} ${400 + 4 * s},${20 + 3 * s} 400,${20 + 3 * s}" class="pp-shape"/>
      <text x="${400 + 5 * s}" y="14" text-anchor="middle" class="pp-small">10 cm</text><text x="${406 + 10 * s}" y="${24 + 3 * s}" class="pp-small">6 cm</text><text x="362" y="${24 + 1.5 * s}" class="pp-small">3 cm</text><text x="${400 + 7 * s}" y="${36 + 6 * s}" text-anchor="middle" class="pp-small">6 cm</text><text x="400" y="${48 + 6 * s}" class="pp-lab">C</text>`);
    return {
      pupil: `${h.sheetHead("Perimeter, area and volume", who)}<p><b>1.</b> Find the perimeter and area of each shape. Show your working.</p>${shapes}
        <table class="pp-table"><tr><th>Shape</th><th>Perimeter</th><th>Area</th></tr><tr><td>A (rectangle)</td><td></td><td></td></tr><tr><td>B (right-angled triangle)</td><td></td><td></td></tr><tr><td>C (L-shape)</td><td></td><td></td></tr></table>
        ${qs([`A cuboid is 5 cm long, 4 cm wide and 3 cm high. What is its volume? ${blank(3)}`, `What is the volume of a cube with edges of 4 cm? ${blank(3)}`], 2)}
        <div class="pp-side"><div>${svg(12 * 16 + 4, 8 * 16 + 4, gridLines(12, 8, 16, 2, 2))}</div>
          <div>${qs([`On the squared grid (each square is 1 cm²), draw a rectangle with an area of 24 cm² and a perimeter of 20 cm.`, `Draw a different shape that also has an area of 24 cm². Is its perimeter the same?${lines(1)}`], 4)}</div></div>`,
      answers: answersPage(h, "Perimeter, area and volume", ["A: 26 cm, 40 cm². B: 24 cm, 24 cm² (half of 8 × 6). C: 32 cm, 48 cm² (10 × 6 − 4 × 3, or 10 × 3 + 6 × 3).", "60 cm³", "64 cm³",
        "6 cm by 4 cm", "For example 8 by 3 (perimeter 22 cm) or 12 by 2 (28 cm): the same area can have different perimeters."],
      "Check units: cm for perimeter, cm² for area, cm³ for volume.")
    };
  });

  add("paper-special-numbers", S2("square-triangular-and-fibonacci-numbers"), "Special number patterns", "Square, triangular and Fibonacci numbers: continue them, draw them and find links between them.", (who, h) => {
    const dots = (pts, w) => svg(w, 70, pts.map(([x, y]) => `<circle cx="${10 + x * 14}" cy="${10 + y * 14}" r="4" class="pp-dot"/>`).join(""));
    const sq = n => Array.from({ length: n * n }, (_, i) => [i % n, Math.floor(i / n)]);
    const tri = n => Array.from({ length: n }, (_, r) => Array.from({ length: r + 1 }, (_, c) => [c + (n - 1 - r) / 2, r])).flat();
    return {
      pupil: `${h.sheetHead("Special number patterns", who)}
        <div style="display:flex;gap:48px;align-items:flex-end;margin:4px 0">${[[dots(sq(3), 60), "The 3rd square number: 9"], [dots(tri(3), 60), "The 3rd triangular number: 6"]].map(([d, t]) => `<div>${d}<p class="pp-small" style="margin:2px 0">${t}</p></div>`).join("")}</div>
        ${qs([`Draw the 4th square number and the 4th triangular number as dots.<div class="pp-draw pp-short"></div>`])}
        ${qs([`Square numbers: 1, 4, 9, 16, 25, ${blank(2)}, ${blank(2)}, ${blank(2)}`,
          `Triangular numbers: 1, 3, 6, 10, 15, ${blank(2)}, ${blank(2)}, ${blank(2)}`,
          `Fibonacci numbers: 1, 1, 2, 3, 5, 8, ${blank(2)}, ${blank(2)}, ${blank(2)}. What is the rule?${lines(1)}`,
          `Add next-door triangular numbers: 1 + 3 = ${blank(2)} &nbsp; 3 + 6 = ${blank(2)} &nbsp; 6 + 10 = ${blank(2)} &nbsp; 10 + 15 = ${blank(2)}. What do you notice?${lines(1)}`,
          `Which number between 2 and 50 is both a square number and a triangular number? ${blank(3)}`,
          `A pattern starts at 5 and adds 4 each time. Write the first five terms, then find the 10th term without writing them all.${lines(2)}`], 2)}`,
      answers: answersPage(h, "Special number patterns", ["A 4 × 4 square of 16 dots; a triangle of 10 dots (rows of 1, 2, 3, 4)", "36, 49, 64", "21, 28, 36", "13, 21, 34. Add the two numbers before.",
        "4, 9, 16, 25: they make the square numbers", "36", "5, 9, 13, 17, 21. 10th term: 5 + 9 × 4 = 41."],
        "Ask pupils to explain why square numbers are called square, using the dots.")
    };
  });

  add("paper-solve-it", S2("solving-simple-equations"), "Solve it", "Solve one-step and two-step equations, write equations from words, and check an answer by substituting.", (who, h) => ({
    pupil: `${h.sheetHead("Solve it", who)}
      <div class="pp-q"><p><b>1.</b> Find the value of each letter.</p><div class="pp-next">${["a − 30 = 40", "4b = 20", "c + 17 = 52", "d ÷ 6 = 9", "7g = 63", "50 − f = 18", "3e + 2 = 23", "h ÷ 2 + 5 = 12"].map(c => `<span>${c} &nbsp; ${c.match(/[a-h]/)[0]} = ${blank(2)}</span>`).join("")}</div></div>
      ${qs([`I think of a number and multiply it by 5. The answer is 45. Write an equation and solve it.${lines(1)}`,
        `A pen and a £3 notebook cost £4·20 altogether. Write an equation for the cost of the pen, p, and solve it.${lines(1)}`,
        `3 bags of marbles and 4 loose marbles are 19 marbles altogether. Each bag holds the same number. How many marbles are in a bag? Show your equation.${lines(2)}`,
        `Ella solved 2x + 6 = 20 and got x = 13. Put 13 back into the equation to check. Is she right? If not, find x.${lines(2)}`,
        `Write your own equation whose answer is 8. Swap with a partner.${lines(1)}`], 2)}`,
    answers: answersPage(h, "Solve it", ["a = 70, b = 5, c = 35, d = 54, g = 9, f = 32, e = 7, h = 14", "5n = 45, n = 9", "p + 3 = 4·20, p = £1·20", "3m + 4 = 19, 3m = 15, m = 5",
      "2 × 13 + 6 = 32, not 20, so no. 2x = 14, x = 7.", "Any equation with 8 as its answer, such as y + 12 = 20"],
      "Look for the inverse being used to undo each step, and for checking by substituting.")
  }));

  add("paper-nets-circles", S2("shape-properties-nets-and-circles"), "Shapes, nets and circles", "Parts of a circle, radius and diameter, which nets make a cube, naming 3D objects from their properties and diagonals.", (who, h) => {
    const s = 16;
    const net = (cells, label) => `<div class="pp-cell">${svg(4 * s + 4, 3 * s + 4, cells.map(([x, y]) => `<rect x="${2 + x * s}" y="${2 + y * s}" width="${s}" height="${s}" class="pp-shape"/>`).join(""))}<p>${label} ${tick(["Yes", "No"])}</p></div>`;
    const circle = svg(150, 130, `<circle cx="70" cy="65" r="55" class="pp-shape"/><circle cx="70" cy="65" r="3" class="pp-dot"/><line x1="70" y1="65" x2="109" y2="26" class="pp-shape"/><line x1="15" y1="65" x2="125" y2="65" class="pp-shape"/>
      <text x="92" y="40" class="pp-lab">A</text><text x="40" y="60" class="pp-lab">B</text><text x="128" y="110" class="pp-lab">C</text><line x1="118" y1="102" x2="110" y2="96" class="pp-shape"/>`);
    return {
      pupil: `${h.sheetHead("Shapes, nets and circles", who)}
        <div class="pp-side"><div>${circle}</div><div>${qs([`Label A, B and C: radius, diameter or circumference? A ${blank(4)} B ${blank(4)} C ${blank(4)}`,
          `A circle has a radius of 4 cm. Its diameter is ${blank(2)} &nbsp; Another has a diameter of 15 cm. Its radius is ${blank(2)}`])}</div></div>
        <div class="pp-q"><p><b>3.</b> Which of these nets fold to make a cube? Tick yes or no.</p>
          <div class="pp-grid3" style="grid-template-columns:repeat(4,1fr)">${net([[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]], "a)")}${net([[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 0]], "b)")}${net([[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]], "c)")}${net([[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], "d)")}</div></div>
        ${qs([`Name each 3D object. &nbsp; Six faces, all squares: ${blank(4)} &nbsp; Two triangle faces and three rectangles: ${blank(5)} &nbsp; One curved face and one circular flat face: ${blank(4)}`,
          `Draw a regular hexagon and an irregular hexagon. Draw all the diagonals from one corner of each.<div class="pp-draw pp-short"></div>`,
          `How many diagonals does a pentagon have altogether? ${blank(2)} A hexagon? ${blank(2)}`], 4)}`,
      answers: answersPage(h, "Shapes, nets and circles", ["A radius, B diameter, C circumference", "8 cm; 7·5 cm", "a) yes  b) no (the two end squares fold onto the same face)  c) yes  d) no",
        "Cube; triangular prism; cone", "A regular hexagon has equal sides and angles; an irregular one doesn't. From one corner there are 3 diagonals in each.", "5; 9"],
      "Let pupils cut out and fold the nets if they're unsure.")
    };
  });

  add("paper-angles-measure", S2("classifying-and-measuring-angles"), "Measure and name angles", "Classify angles, measure them with a protractor, draw angles and find complementary and supplementary angles.", (who, h) => {
    const degs = shuffle([40, 75, 110, 135, 160]);
    // The vertex sits left for an acute angle and in the middle for an obtuse one, so both arms fit
    const ang = d => { const r = (d * Math.PI) / 180, vx = d > 90 ? 80 : 20;
      return svg(150, 95, `<line x1="${vx}" y1="80" x2="${vx + 66}" y2="80" class="pp-shape"/><line x1="${vx}" y1="80" x2="${(vx + 66 * Math.cos(r)).toFixed(1)}" y2="${(80 - 66 * Math.sin(r)).toFixed(1)}" class="pp-shape"/>`); };
    return {
      pupil: `${h.sheetHead("Measure and name angles", who)}
        <div class="pp-q"><p><b>1.</b> Acute, right, obtuse, straight or reflex?</p><div class="pp-next">${["35°", "90°", "145°", "180°", "260°", "89°", "91°"].map(c => `<span>${c} ${blank(3)}</span>`).join("")}</div></div>
        <div class="pp-q"><p><b>2.</b> Measure each angle with a protractor.</p><div class="pp-grid3" style="grid-template-columns:repeat(5,1fr)">${degs.map((d, i) => `<div class="pp-cell">${ang(d)}<p><b>${String.fromCharCode(97 + i)})</b> ${blank(2)}°</p></div>`).join("")}</div></div>
        <div class="pp-cols pp-grow">${box("3. Draw an angle of 65°", '<div class="pp-draw"></div>')}${box("4. Draw an angle of 120°", '<div class="pp-draw"></div>')}</div>
        ${qs([`Complementary angles add to 90°. Find the partner of 35° ${blank(2)} and of 72° ${blank(2)}`,
          `Supplementary angles add to 180°. Find the partner of 110° ${blank(2)} and of 45° ${blank(2)}`,
          `Two angles sit on a straight line. One is 128°. What is the other, and how do you know?${lines(1)}`], 5)}`,
      answers: answersPage(h, "Measure and name angles", ["acute, right, obtuse, straight, reflex, acute, obtuse", `${degs.map((d, i) => `${String.fromCharCode(97 + i)}) ${d}°`).join(", ")} (accept within 2°)`,
        "Check with a protractor: within 2°", "Check with a protractor: within 2°", "55°; 18°", "70°; 135°", "52°, because angles on a straight line add to 180°"],
      "Watch for reading the wrong scale on the protractor: an obtuse angle measured as acute is a sign.")
    };
  });

  add("paper-maps-coordinates", S2("compass-points-scale-and-coordinates"), "Maps and coordinates", "The eight compass points and turns between them, map scales, and reading and plotting coordinates.", (who, h) => {
    const s = 20, o = 8 * s + 14;
    const grid = svg(8 * s + 30, 8 * s + 30, `${gridLines(8, 8, s, 14, 14)}<line x1="14" y1="${o}" x2="${8 * s + 14}" y2="${o}" class="pp-axis"/><line x1="14" y1="14" x2="14" y2="${o}" class="pp-axis"/>
      ${Array.from({ length: 9 }, (_, i) => `<text x="${14 + i * s - 3}" y="${o + 13}" class="pp-small">${i}</text>${i ? `<text x="2" y="${o - i * s + 4}" class="pp-small">${i}</text>` : ""}`).join("")}
      ${[["P", 3, 6], ["Q", 7, 2], ["R", 0, 5]].map(([l, x, y]) => `<circle cx="${14 + x * s}" cy="${o - y * s}" r="3.5" class="pp-dot"/><text x="${14 + x * s + 5}" y="${o - y * s - 5}" class="pp-lab pp-halo">${l}</text>`).join("")}`);
    const rose = svg(200, 190, `<circle cx="100" cy="95" r="4" class="pp-dot"/>${Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4 - Math.PI / 2, l = i % 2 ? 40 : 56, b = l + 20;
      return `<line x1="100" y1="95" x2="${(100 + l * Math.cos(a)).toFixed(1)}" y2="${(95 + l * Math.sin(a)).toFixed(1)}" class="pp-shape"/>${i === 0 ? '<text x="94" y="28" class="pp-lab">N</text>' : `<rect x="${(100 + b * Math.cos(a) - 14).toFixed(1)}" y="${(95 + b * Math.sin(a) - 9).toFixed(1)}" width="28" height="18" class="pp-frame"/>`}`; }).join("")}`);
    return {
      pupil: `${h.sheetHead("Maps and coordinates", who)}
        <div class="pp-side"><div>${rose}</div><div>${qs([`Fill in the other seven compass points.`,
          `How many degrees clockwise from N to E? ${blank(2)} From N to SW? ${blank(2)}`,
          `You face W and turn 135° clockwise. Which way do you face now? ${blank(2)}`])}</div></div>
        ${qs([`A map has a scale of 1 cm : 2 km. On the map, the school is 3·5 cm from the park. How far is that really? ${blank(3)} &nbsp; Two towns are 6 cm apart on the map: ${blank(3)} &nbsp; A real 15 km walk is how long on the map? ${blank(3)}`], 4)}
        <div class="pp-side"><div>${grid}</div><div>${qs([`Write the coordinates of P ${blank(3)} Q ${blank(3)} R ${blank(3)}`,
          `Plot A(1, 1), B(5, 1) and C(5, 4). Where must D go to make a rectangle ABCD? Plot it and write its coordinates. ${blank(3)}`,
          `Explain why (2, 5) and (5, 2) are not the same point.${lines(2)}`], 5)}</div></div>`,
      answers: answersPage(h, "Maps and coordinates", ["Clockwise from N: NE, E, SE, S, SW, W, NW", "90°; 225°", "NE", "7 km; 12 km; 7·5 cm", "P(3, 6), Q(7, 2), R(0, 5)", "D(1, 4)",
        "The first number is how far across, the second how far up: (2, 5) is 2 across and 5 up, (5, 2) is 5 across and 2 up."],
      "\"Along the corridor, then up the stairs\" helps pupils remember the order.")
    };
  });

  add("paper-data-charts", S2("graphs-pie-charts-and-reliable-data"), "Charts and data you can trust", "Make a frequency table, draw a bar chart, read a pie chart and a line graph, and judge whether a claim is reliable.", (who, h) => {
    const fruit = "A B G A O B A G G A B A O A G B A G A B".split(" ");
    const pie = svg(130, 130, `<circle cx="65" cy="65" r="55" class="pp-shape"/><line x1="65" y1="10" x2="65" y2="120" class="pp-shape"/><line x1="65" y1="65" x2="120" y2="65" class="pp-shape"/><line x1="65" y1="65" x2="${65 + 55 * Math.cos(Math.PI / 4)}" y2="${65 + 55 * Math.sin(Math.PI / 4)}" class="pp-shape"/>
      <text x="22" y="70" class="pp-small">Walk</text><text x="80" y="45" class="pp-small">Bus</text><text x="94" y="80" class="pp-small">Car</text><text x="70" y="108" class="pp-small">Bike</text>`);
    const temps = [[6, 4], [9, 7], [12, 11], [15, 13], [18, 9], [21, 6]], gx = t => 40 + (t - 6) * 18, gy = v => 130 - v * 8;
    const line = svg(340, 150, `${[0, 5, 10, 15].map(v => `<line x1="40" y1="${gy(v)}" x2="320" y2="${gy(v)}" class="pp-grid"/><text x="18" y="${gy(v) + 4}" class="pp-small">${v}°</text>`).join("")}
      <line x1="40" y1="130" x2="320" y2="130" class="pp-axis"/><line x1="40" y1="${gy(15)}" x2="40" y2="130" class="pp-axis"/>
      ${temps.map(([t]) => `<text x="${gx(t) - 12}" y="146" class="pp-small">${t > 12 ? t - 12 : t}${t >= 12 ? "pm" : "am"}</text>`).join("")}
      <polyline points="${temps.map(([t, v]) => `${gx(t)},${gy(v)}`).join(" ")}" class="pp-frame"/>${temps.map(([t, v]) => `<circle cx="${gx(t)}" cy="${gy(v)}" r="3" class="pp-dot"/>`).join("")}`);
    return {
      pupil: `${h.sheetHead("Charts and data you can trust", who)}
        <p><b>1.</b> 20 pupils chose their favourite fruit (A apple, B banana, G grapes, O orange): &nbsp; <b>${fruit.join(" ")}</b></p>
        <div class="pp-cols"><table class="pp-table"><tr><th>Fruit</th><th>Tally</th><th>Frequency</th></tr>${["Apple", "Banana", "Grapes", "Orange"].map(f => `<tr><td>${f}</td><td></td><td></td></tr>`).join("")}</table>
          ${box("2. Draw a bar chart of your table, with a title and labels.", '<div class="pp-draw pp-short"></div>')}</div>
        <div class="pp-side"><div>${pie}</div><div>${qs([`The pie chart shows how 24 pupils travel to school. How many walk? ${blank(2)} Take the bus? ${blank(2)} Come by car? ${blank(2)}`], 3)}</div></div>
        <div class="pp-side"><div>${line}</div><div>${qs([`What was the highest temperature, and when? ${blank(4)}`, `How much did it rise between 9 am and 12 noon? ${blank(2)}`], 4)}</div></div>
        ${qs([`5 pupils in one class were asked, and all 5 said they love maths. A poster says "Everyone in the school loves maths!" Is that a fair claim? Explain.${lines(2)}`], 6)}`,
      answers: answersPage(h, "Charts and data you can trust", ["Apple 8, banana 5, grapes 5, orange 2 (total 20)", "Bars of 8, 5, 5 and 2, with a title, labelled axes and a sensible scale",
        "Walk 12 (half), bus 6 (a quarter), car 3 (an eighth), and bike 3", "13°C at 3 pm", "4 degrees (7°C to 11°C)",
        "No: 5 pupils from one class is a tiny sample and may not be like the rest of the school. Ask more pupils from every class."],
      "In question 6, look for sample size and who was asked.")
    };
  });

  add("paper-chance", S2("probability-and-chance-experiments"), "Chance experiments", "Describe chance in words, fractions and percentages, place events on a scale, run an experiment and judge whether a game is fair.", (who, h) => {
    const cols = ["#ef4444", "#ef4444", "#ef4444", "#ef4444", "#3b82f6", "#3b82f6", "#22c55e", "#facc15"], names = ["R", "R", "R", "R", "B", "B", "G", "Y"];
    const spin = svg(130, 130, names.map((n, i) => { const a0 = (i * Math.PI) / 4 - Math.PI / 2, a1 = a0 + Math.PI / 4, m = a0 + Math.PI / 8;
      return `<path d="M65 65 L${65 + 55 * Math.cos(a0)} ${65 + 55 * Math.sin(a0)} A55 55 0 0 1 ${65 + 55 * Math.cos(a1)} ${65 + 55 * Math.sin(a1)} Z" fill="${cols[i]}" fill-opacity=".35" class="pp-shape"/><text x="${60 + 36 * Math.cos(m)}" y="${70 + 36 * Math.sin(m)}" class="pp-lab">${n}</text>`; }).join(""));
    return {
      pupil: `${h.sheetHead("Chance experiments", who)}
        <p><b>1.</b> Describe each chance as a word (impossible, unlikely, even chance, likely, certain), a fraction and a percentage where you can.</p>
        <table class="pp-table"><tr><th>Event</th><th>Word</th><th>Fraction</th><th>Percentage</th></tr>${["Rolling a 6 on a dice", "A coin landing heads", "Picking red from 3 red and 1 blue counter", "Rolling a number less than 7 on a dice"].map(e => `<tr><td>${e}</td><td></td><td></td><td></td></tr>`).join("")}</table>
        <div class="pp-q"><p><b>2.</b> Write the letter of each event above the scale. &nbsp; <b>A</b> It snows in Scotland in July &nbsp; <b>B</b> A baby born today is a girl &nbsp; <b>C</b> You pick a vowel from the letters of BANANA &nbsp; <b>D</b> The sun rises tomorrow</p>${s2Line(0, 1, 0.125, 2)}</div>
        <div class="pp-side"><div>${spin}</div><div>${qs([`What is the chance of landing on red? ${blank(2)} On blue? ${blank(2)} On green? ${blank(2)}`,
          `If you spin it 80 times, about how many times would you expect red? ${blank(2)}`], 3)}</div></div>
        ${qs([`Flip a coin 20 times and tally heads and tails. Heads ${blank(4)} Tails ${blank(4)} How close is it to what you expected? Why might it not be exactly 10?${lines(1)}`,
          `A game with a dice: you win on an even number; your friend wins on a 1 or a 2. Is it fair? Explain.${lines(2)}`], 5)}`,
      answers: answersPage(h, "Chance experiments", ["Unlikely, 1/6, about 17%; even chance (fifty-fifty), 1/2, 50%; likely, 3/4, 75%; certain, 1 (6/6), 100%",
        "A near 0 (very unlikely), B at ½, C at ½ (3 of the 6 letters are A), D at 1", "4/8 = 1/2; 2/8 = 1/4; 1/8", "About 40",
        "Results vary. Each flip is random, so a small number of flips rarely gives exactly 10; more flips get closer to half.", "Not fair: you win with 3 of 6 numbers (2, 4, 6), your friend with only 2 of 6 (and nobody wins on 3 or 5)."],
      "Look for the difference between what we expect and what happens in a small experiment.")
    };
  });
  /* ===================== Third level (S1 to S3): literacy ===================== */

  add("paper-reading-viewing", T3("choosing-texts-and-explaining-how-well-they-meet-my-needs"), "My reading and viewing", "A log of texts chosen, a review with evidence, and a plan for a text of my own.", (who, h) => ({
    pupil: `${h.sheetHead("My reading and viewing", who)}
      <table class="pp-table"><tr><th>Date</th><th>Title and type (book, article, podcast, film…)</th><th>Why I chose it</th><th>Met my needs? (1–5)</th></tr>${"<tr><td></td><td></td><td></td><td></td></tr>".repeat(4)}</table>
      <h2 class="ws-sub">Review one of them</h2>
      ${box("What I expected or wanted from it", lines(1))}
      ${box("How well it met my needs, with evidence: an example or a short quotation", lines(3))}
      ${box("Who else it would suit, and why", lines(1))}
      ${box("Where I could find more like it, and how far I'd trust that source", lines(1))}
      <h2 class="ws-sub">Plan a text of my own</h2>
      <div class="pp-cols">${box("Subject", lines(1))}${box("Purpose and audience", lines(1))}</div>
      ${box("Form and style (review, blog post, story, report…), and why they suit my audience", lines(2))}`,
    answers: lookForPage(h, "My reading and viewing", ["Texts chosen regularly, for enjoyment or for information", "A personal response justified with evidence from the text, not just \"it was good\"",
      "A clear judgement of how well the text met their needs and expectations", "Some thought about where to find more and how reliable those sources are", "A plan where the form and style clearly suit the purpose and audience"])
  }));

  add("paper-discussion-third", T3("discussion-contributing-building-on-others-and-respecting-other-views"), "Discussion: plan and reflect", "Plan points with evidence before a discussion, track how you built on others, and reflect on spoken language and register.", (who, h) => ({
    pupil: `${h.sheetHead("Discussion: plan and reflect", who)}
      <h2 class="ws-sub">Before</h2>
      ${box("The issue", lines(1))}
      <div class="pp-cols">${box("My view", lines(2))}${box("My evidence (facts, examples, experience)", lines(2))}</div>
      ${box("A question I could ask others", lines(1))}
      <h2 class="ws-sub">During: tick what you used</h2>
      <p>${tick(["\"Building on that…\"", "\"Can you clarify…?\"", "\"I see it differently because…\"", "\"So far we've said…\"", "\"That's a good point, but…\""])}</p>
      <h2 class="ws-sub">After</h2>
      ${box("Someone else's point that made me think again, and how my view changed or grew", lines(2))}
      ${box("Spoken language I used on purpose", tick(["eye contact", "gesture", "pace", "pauses", "emphasis", "tone", "rhetorical question"]))}
      ${box("Was my register formal or informal? Did it suit the audience? Why?", lines(2))}`,
    answers: lookForPage(h, "Discussion: plan and reflect", ["Relevant contributions backed by evidence, not just opinion", "Building on others: asking, clarifying, summarising, supporting or challenging, politely",
      "Respect for the right to hold a different view, even while disagreeing", "A specific example of how their thinking developed or changed", "Features of spoken language used deliberately, and a register suited to the audience"])
  }));

  const TALK_COUNCIL = "Good evening. From the first of March, the High Street will be closed to cars between ten in the morning and four in the afternoon, as a six-month trial. Buses, bikes and blue badge holders will still be able to use it, and deliveries can be made before ten or after four. The council is running the trial because traffic on the High Street has been rising, and many people have told us they would like more space to walk and sit. We will count visitors and ask shops and shoppers for their views every month. At the end of the trial, councillors will look at the results and decide whether to keep the scheme.";
  const TALK_BAKER = "I've run the bakery on the High Street for twenty years, and I'm worried. Lots of my customers are older people who drive in, park for ten minutes and pick up their bread. Where will they go now? To the supermarket on the ring road, that's where. The council says people want more space to sit. Well, I'd like to see who they asked. Nobody asked me, and nobody asked my customers. A trial sounds harmless, but six months is a long time for a small shop. If the street goes quiet, some of us won't be here to see the results.";
  add("paper-listen-note-compare", T3("listening-for-purpose-and-main-ideas-and-making-notes"), "Listen, note, compare", "Notes on two short talks about one issue, comparing their purpose and style, an inference, and a summary.", (who, h) => ({
    pupil: `${h.sheetHead("Listen, note, compare", who)}<p>Your adult will read two short talks about the same plan. Listen once, then make notes the second time: key words, not sentences.</p>
      <table class="pp-table"><tr><th></th><th>Talk 1</th><th>Talk 2</th></tr>
        ${["Who is speaking?", "Purpose", "Main points", "Style: formal or informal? facts or opinions?"].map(r => `<tr><th>${r}</th><td style="height:${r === "Main points" ? 70 : 34}px"></td><td></td></tr>`).join("")}</table>
      ${box("One way the talks are similar, and one way they're different", lines(2))}
      ${box("The second speaker says \"I'd like to see who they asked.\" What is the speaker suggesting?", lines(2))}
      ${box("Use your notes: sum up the plan and the views on it for someone who missed both talks", lines(4))}`,
    answers: `${h.brandHead("For the adult: Listen, note, compare", "Read each talk aloud twice: once to listen, once for notes.")}
      <p><b>Talk 1: a council officer</b></p><p class="pp-passage">${TALK_COUNCIL}</p>
      <p><b>Talk 2: a baker on the High Street</b></p><p class="pp-passage">${TALK_BAKER}</p>
      <ul class="ws-answers"><li><b>Purpose:</b> Talk 1 informs about the trial; Talk 2 gives an opinion and tries to persuade.</li>
        <li><b>Main points:</b> closed to cars 10 to 4 for six months; buses, bikes, blue badges and early or late deliveries allowed; traffic rising; checked monthly, then councillors decide. Talk 2: older customers drive in; they'll go to the supermarket; not consulted; small shops may close.</li>
        <li><b>Style:</b> Talk 1 formal and factual; Talk 2 informal and personal, with a rhetorical question.</li>
        <li><b>Inference:</b> that the council didn't ask people fairly, or only asked people who agreed, so its claim may not be reliable.</li></ul>
      <p>Look for notes in key words, an accurate account of each purpose, and a summary that is balanced and in the pupil's own words.</p>`
  }), { needsAdult: true });

  const SPEECH_PARK = "Friends, neighbours, everyone who has ever kicked a ball on Millfield Green: thank you for coming. Imagine our town without its only park. Imagine children with nowhere to play but the street. That is what will happen if the plan to build forty flats on the green goes ahead. We are not against new homes. We are against losing the one place where everyone, young and old, can breathe. Eight hundred people have already signed our petition. Eight hundred! Doctors tell us that time outdoors makes us healthier and happier. So why would anyone take it away? The council meets on Thursday. Come with us. Bring your family. Bring your voice. Together, we can save Millfield Green.";
  add("paper-spot-persuasion", T3("commenting-on-spoken-texts-and-recognising-persuasion"), "Spot the persuasion", "Name the persuasive techniques in a campaign speech, explain their effect, and judge how reliable it is.", (who, h) => ({
    pupil: `${h.sheetHead("Spot the persuasion", who)}<p>Your adult will read a campaign speech aloud, twice. Listen for how the speaker tries to persuade you.</p>
      ${box("What does the speaker want the audience to do?", lines(1))}
      <table class="pp-table"><tr><th>Technique</th><th>What the speaker said</th><th>The effect on the audience</th></tr>
        ${["Emotive language", "Repetition", "Rhetorical question", "Statistic", "Speaking directly to the audience", "Appeal to experts"].map(t => `<tr><td>${t}</td><td style="height:38px"></td><td></td></tr>`).join("")}</table>
      ${box("Comment on the speech's form and style: how is it organised, and how does it end?", lines(2))}
      ${box("How reliable is this speaker as a source? Which claims could you check, and which are vague?", lines(3))}
      ${box("What would you want to hear from the other side before deciding?", lines(2))}`,
    answers: `${h.brandHead("For the adult: Spot the persuasion", "Read the speech aloud twice, with expression.")}
      <p class="pp-passage">${SPEECH_PARK}</p>
      <ul class="ws-answers"><li><b>Wants:</b> people to come to the council meeting on Thursday and oppose the flats.</li>
        <li><b>Emotive:</b> \"children with nowhere to play but the street\", \"breathe\". <b>Repetition:</b> \"Imagine…\", \"Bring your…\", \"Eight hundred\". <b>Rhetorical question:</b> \"So why would anyone take it away?\"
          <b>Statistic:</b> 800 signatures. <b>Direct address:</b> \"Friends, neighbours\", \"Come with us\". <b>Experts:</b> \"Doctors tell us\".</li>
        <li><b>Form:</b> a greeting, a picture of the loss, the facts, then a call to action, ending on short commands and \"Together\".</li>
        <li><b>Reliability:</b> a campaigner, so one-sided. The petition total and the council date can be checked; \"doctors tell us\" is vague (which doctors?); \"nowhere to play\" may exaggerate.</li>
        <li><b>Other side:</b> why the flats are needed, who would live there, and whether any green space would be kept.</li></ul>`
  }), { needsAdult: true });

  add("paper-talk-planner", T3("giving-a-talk-clear-structured-and-engaging"), "Talk planner", "Plan a three-minute talk: hook, signposted points with evidence, conclusion, resources, delivery, and feedback.", (who, h) => ({
    pupil: `${h.sheetHead("Talk planner", who)}
      <div class="pp-cols">${box("Topic", lines(1))}${box("Audience and purpose", lines(1))}</div>
      ${box("Hook: how I'll grab attention in the first 15 seconds", lines(2))}
      ${[1, 2, 3].map(n => box(`Point ${n}: signpost words, the point, and my evidence or example`, lines(2))).join("")}
      ${box("Conclusion: sum up and leave them thinking", lines(2))}
      <div class="pp-cols">${box("Resource (picture, object, slides) and how it helps", lines(2))}${box("Delivery: tick when rehearsed", tick(["pace", "pauses", "eye contact", "emphasis", "tone"]))}</div>
      <div class="pp-cols">${box("Feedback: one strength", lines(1))}${box("Feedback: one next step", lines(1))}</div>`,
    answers: lookForPage(h, "Talk planner", ["An opening that tries to engage the audience", "Points in a logical order, with clear signposts (topic sentences, linking phrases)",
      "Ideas backed by detail or evidence", "A conclusion that sums up", "Tone, vocabulary and non-verbal techniques suited to the audience", "A resource that helps rather than distracts"])
  }));

  const BELL_ROCK = ["Eleven miles off the coast of Angus lies the Inchcape reef, a treacherous ridge of rock that is submerged by the sea at every high tide. For centuries, ships struck it in the dark and were wrecked.",
    "In 1807, the engineer Robert Stevenson began a project many people thought impossible: a stone lighthouse on the reef itself. The perilous work could only be done at low tide, for a few hours at a time, and the men lived on a ship anchored nearby. Each granite block was cut on land and shaped so that it dovetailed into its neighbours, locking the tower together against the waves.",
    "The ingenious design worked. The Bell Rock Lighthouse was first lit in 1810, and it still stands today: the oldest surviving sea-washed lighthouse in the world."];
  add("paper-reading-toolkit", T3("reading-fluently-and-using-reading-strategies"), "Reading toolkit", "Skim, scan, work out new words from roots and context, read aloud with expression, and summarise.", (who, h) => ({
    pupil: `${h.sheetHead("Reading toolkit", who)}
      ${BELL_ROCK.map((p, i) => `<p class="pp-passage"><b>${i + 1}</b> &nbsp;${p}</p>`).join("")}
      ${qs([`<b>Skim</b> the text in 20 seconds. What is it about, in one sentence?${lines(1)}`,
        `<b>Scan</b> for the facts: when was the lighthouse first lit? ${blank(4)} Who built it? ${blank(7)}`,
        `<b>Word work.</b> Use roots and context clues to explain: submerged (sub- means under) ${blank(10)} treacherous ${blank(10)} perilous ${blank(10)} dovetailed ${blank(10)} ingenious ${blank(10)}`,
        `<b>Read aloud.</b> In paragraph 2, mark / where you'd pause and underline two words to stress. Read it aloud twice.`,
        `<b>Summarise</b> each paragraph in one sentence.${lines(3)}`,
        `<b>Question.</b> Write one thing you'd still like to find out, and where you'd look.${lines(1)}`])}`,
    answers: answersPage(h, "Reading toolkit", ["The building of a lighthouse on a dangerous reef that's underwater at high tide", "1810; the engineer Robert Stevenson",
      "submerged: under the water; treacherous: dangerous, ready to cause harm; perilous: full of danger; dovetailed: fitted together tightly like interlocking pieces; ingenious: very clever and inventive",
      "Pauses at commas and full stops; stress words such as impossible, low tide, locking", "1: A hidden reef wrecked ships for centuries. 2: Stevenson built a lighthouse on it, working at low tide with interlocking stone blocks. 3: It worked, and it's still standing as the oldest of its kind.",
      "Any sensible question and a suitable source"], "Ask which strategy helped most, and listen to the reading for pace, pauses and expression.")
  }));

  const SOURCE_A = "The Forth Bridge carries the railway across the Firth of Forth between South Queensferry and North Queensferry. It opened in 1890 and was one of the first major structures in Britain built mainly of steel. Its design is called a cantilever bridge: three huge diamond-shaped towers support arms that reach out towards each other. The bridge is about 2.5 kilometres long. In 2015 it was named a UNESCO World Heritage Site.";
  const SOURCE_B = "Honestly, photos don't do it justice. Standing under the Forth Bridge, you feel tiny: it's this enormous red monster of steel stretching off across the water. Trains still rattle over it all day; we watched one from the beach at South Queensferry and it took ages to cross. People say painting it is a job that never ends, but a guide told us it was given a new coat between 2002 and 2011 that should last for decades. Definitely worth a day trip!";
  add("paper-two-sources", T3("finding-summarising-and-noting-information-from-more-than-one-source"), "Two sources", "Make linked notes from an information board and a travel blog, judge each source, then write a summary from both.", (who, h) => ({
    pupil: `${h.sheetHead("Two sources", who)}
      <p><b>Source A: a visitor information board</b></p><p class="pp-passage">${SOURCE_A}</p>
      <p><b>Source B: a travel blog</b></p><p class="pp-passage">${SOURCE_B}</p>
      <table class="pp-table"><tr><th>Question</th><th>Source A</th><th>Source B</th></tr>
        ${["When was it built, and what of?", "How long is it, and what is its design?", "Painting and colour", "What it's like to visit"].map(q => `<tr><td>${q}</td><td></td><td></td></tr>`).join("")}</table>
      ${box("Which source is better for facts, and which for what it's like? Why?", lines(2))}
      ${box("Summary in your own words, using both sources. Say which source each point came from.", lines(4))}`,
    answers: lookForPage(h, "Two sources", ["A: opened 1890, mainly steel, cantilever, about 2.5 km, World Heritage Site 2015. B: steel, red, repainted 2002 to 2011 to last decades, trains still use it, feels enormous, worth a visit",
      "Both: steel, railway, South Queensferry", "A is better for facts: it's an official information board giving dates and figures. B is better for the experience, but is personal opinion, and its painting fact is second-hand (\"a guide told us\"), so check it",
      "A summary in their own words that links both sources and names them, not copied sentences"])
  }));

  const STORM = ["The storm had been building all afternoon. By six o'clock, the sky over the harbour was the colour of a bruise, and the wind screamed through the rigging of the moored boats. Isla stood at the window, her hands pressed flat against the cold glass.",
    "Her father's boat was not in the harbour.",
    "She had checked three times. She checked again. The other boats rocked and tugged at their ropes like nervous dogs, but the space at the end of the pier, where the Morning Star always sat, was empty: a gap of black water.",
    "Behind her, the radio crackled. Isla did not turn round. If she did not hear the message, she told herself, it could not be bad news."];
  add("paper-close-reading", T3("close-reading-purpose-inference-and-language"), "Close reading", "A short story opening with literal, inferential, language and evaluative questions.", (who, h) => ({
    pupil: `${h.sheetHead("Close reading", who)}
      <div class="pp-passage" style="font-size:12.5pt">${STORM.map(p => `<p style="margin:0 0 6px">${p}</p>`).join("")}</div>
      ${qs([`<i>Literal.</i> What time is it, and where is Isla standing? ${lines(1)}`,
        `<i>Inferential.</i> How is Isla feeling? Give two pieces of evidence. ${lines(2)}`,
        `<i>Inferential.</i> Why does Isla not turn round when the radio crackles? ${lines(1)}`,
        `<i>Language.</i> "the wind screamed": name the technique and explain its effect. ${lines(1)}`,
        `<i>Language.</i> "the sky … was the colour of a bruise": what does this suggest about the storm? ${lines(1)}`,
        `<i>Language.</i> Why is "Her father's boat was not in the harbour." a paragraph on its own? ${lines(1)}`,
        `<i>Evaluative.</i> How well does this opening build tension? Refer to two techniques. ${lines(2)}`])}`,
    answers: answersPage(h, "Close reading", ["Six o'clock; at a window overlooking the harbour", "Afraid or anxious: hands pressed flat against the glass; checking again and again; not turning round to the radio",
      "She fears it's bad news about her father; while she doesn't hear it, she can still hope", "Personification: the wind sounds human, violent and frightening, adding to the danger and fear",
      "Dark, purple and painful-looking: the storm is threatening, and it hints at injury or harm", "It's short and stark, so the key fact stands out, shocks the reader and builds tension",
      "A judgement with evidence, such as the short paragraph, the personification, the simile \"like nervous dogs\", or the delayed radio message"],
      "Good language answers quote, name the technique, then explain the effect on the reader.")
  }));

  const SPRINT_ADVERT = "NEW SprintMax trainers! Run faster from the very first step. Our revolutionary FlexSpring sole gives you the edge every champion needs. Why settle for second best? 9 out of 10 runners agree: SprintMax makes you faster!* Don't get left behind: get yours today!<br><small>*Survey of 20 SprintMax staff, March.</small>";
  const SPRINT_TEST = "We tested SprintMax against three other running shoes priced between £50 and £90. Six club runners ran the same 5 km course in each pair, on different days. Their average times in SprintMax were within a few seconds of the other shoes, a difference too small to show the shoe made them faster. Testers found SprintMax comfortable, but the sole wore down after about 300 km, sooner than two of the others. Our verdict: a comfortable shoe at a fair price, but no evidence for the speed claims.";
  add("paper-trust-this", T3("persuasion-and-reliable-sources-in-reading"), "Can I trust this?", "An advert and a product test about the same trainers: persuasive techniques, facts and claims, reliability, and an informed view.", (who, h) => ({
    pupil: `${h.sheetHead("Can I trust this?", who)}
      <p><b>Text A: an advert</b></p><div class="pp-advert">${SPRINT_ADVERT}</div>
      <p><b>Text B: a product test in a consumer magazine</b></p><p class="pp-passage">${SPRINT_TEST}</p>
      <table class="pp-table"><tr><th>Technique in Text A</th><th>Quotation</th><th>Effect on the reader</th></tr>${"<tr><td></td><td></td><td></td></tr>".repeat(3)}</table>
      ${box("Read the small print in Text A. Why does it matter?", lines(2))}
      <table class="pp-table"><tr><th></th><th>Text A</th><th>Text B</th></tr>${["Who wrote it, and why?", "What evidence does it give?", "How reliable is it? (1–5)"].map(r => `<tr><th>${r}</th><td></td><td></td></tr>`).join("")}</table>
      ${box("Your informed view: would you buy SprintMax to run faster? Use both texts.", lines(3))}`,
    answers: answersPage(h, "Can I trust this?", ["Techniques: exaggerated word choice (\"revolutionary\", \"every champion\"), rhetorical question (\"Why settle for second best?\"), statistic (\"9 out of 10\"), commands and urgency (\"Don't get left behind\"), direct address (\"you\")",
      "The \"9 out of 10\" is from just 20 people, all working for SprintMax, so it's biased and tells us nothing", "A: the company, to sell trainers; no fair evidence; low. B: a consumer tester, to inform buyers; a test with six runners on the same course; higher, though six runners is a small test",
      "No for speed: the fair test found no real difference; a good answer may still choose them for comfort or price, weighing up both texts"])
  }));

  add("paper-under-surface", T3("character-setting-theme-and-the-writer-s-style"), "Under the surface", "For any story or novel: how a character changes, setting and mood, structure, theme, and the writer's style, with evidence.", (who, h) => ({
    pupil: `${h.sheetHead("Under the surface", who)}
      ${box("Text and author", lines(1))}
      <div class="pp-cols3">${["At the start", "In the middle", "At the end"].map(t => box(`Main character: ${t.toLowerCase()} (a quotation)`, lines(3))).join("")}</div>
      ${box("How and why the character changes", lines(2))}
      <div class="pp-cols">${box("Setting: a quotation", lines(2))}${box("The mood it creates, and how", lines(2))}</div>
      ${box("Structure: how the story is organised (order, chapters, viewpoint), and why the writer might have chosen it", lines(2))}
      ${box("Theme in one sentence, and how it links to my life or others' experiences", lines(2))}
      ${box("One feature of the writer's style or the genre, an example, and its effect", lines(2))}`,
    answers: lookForPage(h, "Under the surface", ["Evaluative comments on character, setting and structure, backed by quotations", "A theme stated as an idea, not a plot summary, and linked to real experience",
      "A feature of style or genre identified, with an example and its effect explained", "Evidence chosen from across the text, not just the opening"])
  }));

  const SUBJECT_WORDS = [["Science", ["hypothesis", "experiment", "temperature"]], ["Maths", ["perpendicular", "parallel", "equation"]], ["Social subjects", ["parliament", "government", "environment"]], ["English", ["rhythm"]]];
  add("paper-subject-spellings", T3("spelling-specialist-and-tricky-words-accurately"), "Subject spellings", "Syllables, roots, memory tricks, a dictation of specialist words, self-checking, and what a spellchecker misses.", (who, h) => ({
    pupil: `${h.sheetHead("Subject spellings", who)}
      ${qs([`<b>Syllables.</b> Split each word: photosynthesis ${blank(9)} temperature ${blank(8)} vocabulary ${blank(8)} environment ${blank(8)}`,
        `<b>Roots.</b> Write two words for each root: photo (light) ${blank(9)} graph (write) ${blank(9)} tele (far) ${blank(9)} bio (life) ${blank(9)} micro (small) ${blank(9)}`,
        `<b>Memory tricks.</b> Make up a trick for two of these: necessary, separate, rhythm, definitely, government.${lines(2)}`])}
      <div class="pp-q"><p><b>4. Dictation.</b> Your adult will say ten words. Write them, then circle any you're unsure of and check them in a dictionary.</p>
        <div class="pp-cols">${Array.from({ length: 10 }, (_, i) => `<p>${i + 1}. ${blank(10)}</p>`).join("")}</div></div>
      ${qs([`<b>Spellcheckers.</b> Correct this sentence: "Their going too the libary to by a knew dictionary." Which mistakes would a spellchecker miss, and why?${lines(2)}`,
        `<b>My list.</b> Five specialist words from my subjects this week:${lines(1)}`], 5)}`,
    answers: `${h.brandHead("For the adult: Subject spellings", "Say each word, use it in a sentence, then say it again.")}
      <table class="pp-table"><tr><th>Subject</th><th>Words to say</th></tr>${SUBJECT_WORDS.map(([s, ws]) => `<tr><td>${s}</td><td>${ws.join(", ")}</td></tr>`).join("")}</table>
      <ol class="ws-answers"><li>pho-to-syn-the-sis; tem-per-a-ture; vo-cab-u-la-ry; en-vi-ron-ment</li><li>For example photograph, photocopy; autograph, paragraph; telephone, television; biology, biography; microscope, microphone</li>
        <li>Any trick that works for the pupil, such as \"necessary: one collar, two sleeves\" or \"rhythm helps your two hips move\"</li><li>The ten words above</li>
        <li>They're going to the library to buy a new dictionary. A spellchecker misses their, too, by and knew because they're real words; it would catch libary.</li><li>Words from the pupil's own subjects</li></ol>`
  }), { needsAdult: true });

  add("paper-sentence-workshop", T3("sentences-punctuation-and-paragraphs"), "Sentence workshop", "Fix run-on sentences, build complex sentences, use colons, brackets, semicolons, ellipses and inverted commas, vary openings, and plan a paragraph.", (who, h) => ({
    pupil: `${h.sheetHead("Sentence workshop", who)}
      ${qs([`Fix this run-on sentence in three ways (a full stop, a semicolon, a conjunction): "The match was cancelled, it rained all day."${lines(3)}`,
        `Join into one complex sentence: "It was late. We kept walking. We wanted to reach the hut."${lines(1)}`,
        `Punctuate: <br>a) You will need three things a torch, a map and a warm coat.${lines(1)}b) My cousin who lives in Oban is visiting next week.${lines(1)}c) Where are you going asked Mum${lines(1)}d) I love summer my brother prefers winter.${lines(1)}`,
        `Write a sentence that ends with an ellipsis to build suspense.${lines(1)}`,
        `Rewrite so each sentence starts differently: "I got up late. I ran to the bus stop. I saw the bus leave."${lines(2)}`,
        `Write a paragraph on <i>the best way to spend a Saturday</i>. Include a topic sentence, one complex sentence, a colon, a pair of brackets and a linking phrase (However, As a result, In addition…).${lines(5)}`])}`,
    answers: answersPage(h, "Sentence workshop", ["The match was cancelled. It rained all day. / The match was cancelled; it rained all day. / The match was cancelled because it rained all day.",
      "For example: Although it was late, we kept walking because we wanted to reach the hut.", "a) things: a torch…  b) My cousin (who lives in Oban) is visiting next week.  c) \"Where are you going?\" asked Mum.  d) I love summer; my brother prefers winter.",
      "Any sentence where the ellipsis creates suspense, such as \"The door creaked open, and there, in the dark…\"", "For example: Waking up late, I ran to the bus stop. Just as I got there, the bus pulled away.",
      "A clear topic sentence, a complex sentence, and the colon, brackets and linking phrase used correctly"])
  }));

  const LITTER = "On saturday our class done a litter pick in the park. we picked up loads and loads of litter. there was crisp packets, cans, and loads of plastic bottles. It was good. Mr Reid said we had collected 14 bags wich is the most ever. The park looked much better after, people walking there thanked us. We are going to do it agian next term and anyone can come";
  add("paper-edit-design", T3("editing-and-layout-that-helps-the-reader"), "Edit and design", "Edit a report in three passes (meaning, language, accuracy), then design a poster for a different reader and explain the layout.", (who, h) => ({
    pupil: `${h.sheetHead("Edit and design", who)}
      <p class="pp-passage">${LITTER}</p>
      ${qs([`<b>Pass 1: meaning.</b> What would a reader from another school need to know that's missing?${lines(1)}`,
        `<b>Pass 2: language.</b> Replace the vague or repeated words (loads, good) with better ones.${lines(1)}`,
        `<b>Pass 3: accuracy.</b> Mark every spelling, punctuation and grammar mistake on the text.`,
        `Rewrite the report so it's clear at first reading.${lines(5)}`])}
      <div class="pp-side"><div class="pp-draw" style="width:70mm;height:60mm"></div><div class="pp-q"><p><b>5.</b> Sketch a poster inviting families to the next litter pick. Use a heading, bullet points and a picture.</p>
        <p><b>6.</b> Explain two of your layout choices: what does each do for your reader?</p>${lines(3)}</div></div>`,
    answers: answersPage(h, "Edit and design", ["Which park, why the class did it, and when the next one is and how to join", "For example: dozens of, a huge amount of; worthwhile, satisfying",
      "saturday → Saturday; done → did; we → We; there → There; was → were; wich → which; after, people → after. People; agian → again; full stop at the end",
      "For example: On Saturday, our class held a litter pick in Victoria Park. We collected a huge amount of rubbish: crisp packets, cans and dozens of plastic bottles. Mr Reid said our 14 bags were the most ever collected. The park looked much better afterwards, and people walking there thanked us. We will do it again next term, and anyone is welcome to join us.",
      "A heading, key details in bullet points (when, where, what to bring) and a picture", "Choices explained by their effect on the reader, such as finding the date quickly"])
  }));

  const BEES = "Honeybees live together in colonies. In summer, a strong colony can have more than 50,000 bees, but only one of them is the queen, who lays the eggs. The worker bees, which are all female, collect nectar and pollen from flowers. When a worker finds a good patch of flowers, she returns to the hive and performs a \"waggle dance\" that tells the others which direction to fly and how far to go. As they move from flower to flower, bees carry pollen with them, which helps many plants, including fruit crops such as apples, to produce seeds and fruit.";
  add("paper-notes-to-writing", T3("using-notes-and-sources-in-my-writing"), "From notes to writing", "Make notes from a source, put a point in your own words, quote correctly, record sources, and plan and start a short report.", (who, h) => ({
    pupil: `${h.sheetHead("From notes to writing", who)}
      <p><b>Source: an information leaflet</b></p><p class="pp-passage">${BEES}</p>
      ${qs([`Make notes: key words only, under headings you choose.${lines(3)}`,
        `Put this in your own words: "When a worker finds a good patch of flowers, she returns to the hive and performs a 'waggle dance'."${lines(2)}`,
        `Choose a short phrase worth quoting exactly. Write a sentence that uses it, in quotation marks.${lines(1)}`,
        `Find a second source on bees. Record it: title, author or organisation, date, web address.${lines(2)}`])}
      <div class="pp-cols">${box("Report plan: introduction", lines(1))}${box("Point 1, with detail", lines(1))}${box("Point 2, with detail", lines(1))}${box("Conclusion", lines(1))}</div>
      ${box("Write your opening paragraph", lines(3))}`,
    answers: lookForPage(h, "From notes to writing", ["Notes in key words, organised under headings, not copied sentences", "A rewording that keeps the meaning but changes the words and sentence structure",
      "A short, well-chosen quotation, correctly punctuated and fitted into the pupil's sentence", "A second source recorded with enough detail for someone else to find it, and a sensible choice of source",
      "A plan in a logical order, and an opening that introduces the topic for the reader"])
  }));

  add("paper-explain-it", T3("writing-to-inform-describe-and-explain"), "Explain it", "Plan and write an explanation of a process: reader, stages with topic sentences, cause and effect words, technical words and a diagram.", (who, h) => ({
    pupil: `${h.sheetHead("Explain it", who)}
      <div class="pp-cols">${box("The process I'll explain (for example: how a bill becomes a law, how a volcano erupts, how a phone finds its location)", lines(2))}${box("My reader, and what they already know", lines(2))}</div>
      ${box("Title, and an introduction: what it is and why it matters", lines(2))}
      <div class="pp-flow">${[1, 2, 3].map(n => `<div class="pp-box"><b>Stage ${n}</b><p class="pp-small">Topic sentence, then the detail. What happens, and what does it cause?</p>${lines(1)}</div>${n < 3 ? `<div class="pp-arrow" aria-hidden="true">⬇ <i>and so…</i></div>` : ""}`).join("")}</div>
      <div class="pp-cols">${box("Technical words and what they mean", lines(3))}${box("Draw a labelled diagram of the process", `<div class="pp-draw pp-short"></div>`)}</div>
      <p class="pp-bank"><b>Cause and effect words to use:</b> because · so · as a result · this means that · which causes · first · next · finally</p>
      ${box("Conclusion: why does understanding this process matter?", lines(2))}`,
    answers: lookForPage(h, "Explain it", ["A style and format suited to the reader, with features of an explanation (title, introduction, stages, technical words, diagram)",
      "Relevant information with supporting detail, in a logical order", "Topic sentences that signpost each paragraph", "Linking words that show sequence and cause and effect, such as because and as a result", "A tone and vocabulary that suit the reader, with technical words explained"])
  }));

  add("paper-make-case", T3("writing-to-persuade-and-argue"), "Make your case", "Plan a persuasive article: hook, view, points with evidence, the other side and an answer, techniques, and a conclusion.", (who, h) => ({
    pupil: `${h.sheetHead("Make your case", who)}
      <div class="pp-cols">${box("The issue (for example: should the school day start later? should phones be banned in class? should fast food be taxed?)", lines(2))}${box("My view, in one sentence", lines(2))}</div>
      ${box("Hook to open with: a question, a surprising fact or a short scene", lines(1))}
      <table class="pp-table pp-pee"><tr><th>My argument</th><th>My evidence (fact, statistic, expert or example)</th><th>Why it matters</th></tr>
        ${[1, 2, 3].map(n => `<tr><td><b>${n}.</b></td><td></td><td></td></tr>`).join("")}</table>
      <div class="pp-cols"><div class="pp-box"><b>⚖️ The other side says…</b>${lines(2)}</div><div class="pp-box"><b>…but my answer is</b>${lines(2)}</div></div>
      ${box("Techniques I'll use on purpose: tick, then underline them in your draft", tick(["rhetorical question", "rule of three", "repetition", "emotive language", "statistic", "direct address", "expert quotation"]))}
      ${box("Conclusion: sum up my line of thought and end with a call to action", lines(2))}`,
    answers: lookForPage(h, "Make your case", ["A clear point of view, stated early, with an introduction that engages", "Points in a logical order with relevant evidence, signposted by topic sentences and linking phrases",
      "Evidence that is a fact, statistic, expert view or example, with an explanation of why it matters", "The other side answered, not ignored", "Persuasive language used on purpose, without relying on it instead of evidence", "A conclusion that sums up the argument"])
  }));

  add("paper-moment-mattered", T3("writing-about-a-personal-experience"), "A moment that mattered", "Plan personal writing: a feelings graph, setting from the senses, showing not telling, and reflection.", (who, h) => {
    const labels = ["Before", "It started", "Turning point", "Straight after", "Now"];
    return {
      pupil: `${h.sheetHead("A moment that mattered", who)}
        ${box("The experience, in one sentence", lines(1))}
        <p><b>1. Feelings graph.</b> Plot how you felt at each stage with a dot. Join the dots. Label the lowest and highest points.</p>
        <div class="pp-emograph"><div class="pp-ylabels"><span>Excited</span><span>Happy</span><span>Calm</span><span>Worried</span><span>Upset</span></div><div class="pp-plot">${labels.map(t => `<span>${t}</span>`).join("")}</div></div>
        <div class="pp-cols3">${box("I could see…", lines(1))}${box("I could hear…", lines(1))}${box("I could feel or smell…", lines(1))}</div>
        ${box("Show, don't tell: rewrite \"I was nervous\" in two ways without using the word", lines(2))}
        ${box("Reflection: Looking back, I realise… / It taught me…", lines(2))}
        ${box("My opening paragraph", lines(3))}`,
      answers: lookForPage(h, "A moment that mattered", ["A clear context and setting for the events", "Events described with feelings and reactions made clear, changing as the experience goes on, as the graph shows",
        "Feelings shown through actions, thoughts and the senses, not only named", "Some reflection on the experience", "Language, style and tone that engage the reader"])
    };
  });

  add("paper-story-builder", T3("creating-texts-in-a-genre-characters-and-settings"), "Story builder", "Plan a story in a chosen genre: its features, a convincing character, a setting with mood, a structure, then the opening scene.", (who, h) => ({
    pupil: `${h.sheetHead("Story builder", who)}
      <div class="pp-cols">${box("Genre (mystery, horror, sci-fi, adventure, realistic…)", lines(1))}${box("Three features readers expect from it", lines(2))}</div>
      <div class="pp-cols"><div class="pp-box pp-profile"><b>🧑 Character profile</b><p>Name: ${blank(8)}</p><p>Wants: ${blank(8)}</p><p>Fears: ${blank(8)}</p><p>A secret: ${blank(7)}</p></div>${box("How they speak, and one line of their dialogue", lines(4))}</div>
      ${box("Setting: write one thing for each sense, and one detail that hints at the mood", lines(2))}
      <p><b>Story mountain.</b> Write one short note at each point.</p>
      ${svg(600, 130, `<polyline points="20,115 130,70 250,40 330,15 450,65 580,115" class="pp-mountain"/>${[[20, 115, "1"], [130, 70, "2"], [250, 40, "3"], [330, 15, "4"], [450, 65, "5"], [580, 115, "6"]].map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="11" class="pp-mdot"/><text x="${x - 4}" y="${y + 4}" class="pp-mnum">${n}</text>`).join("")}`, "pp-pic pp-mount")}
      <div class="pp-cols3">${["1 Hook: grab the reader", "2 Problem begins", "3 Tension rises", "4 Climax", "5 Turning point", "6 Ending or cliffhanger"].map(t => box(t, lines(1))).join("")}</div>
      ${box("The opening scene: start in the middle of the action, with a hook", lines(4))}`,
    answers: lookForPage(h, "Story builder", ["Key features of the chosen genre used on purpose", "A character with believable wants, fears and a voice of their own",
      "A setting that comes to life through detail, and creates mood", "A structure planned to engage the reader, with an opening hook and a build to a climax", "Language chosen for effect"])
  }));

  /* ===================== Fourth level (S3): maths ===================== */

  const T4 = id => `lesson-fourth-${id}`;
  // A four-quadrant grid, -n to n each way, s pixels a square, with optional labelled points
  const axesGrid = (n, s, pts = []) => {
    const o = n * s + 14, w = 2 * n * s + 28;
    return svg(w, w, `${gridLines(2 * n, 2 * n, s, 14, 14)}
      <line x1="14" y1="${o}" x2="${w - 14}" y2="${o}" class="pp-axis"/><line x1="${o}" y1="14" x2="${o}" y2="${w - 14}" class="pp-axis"/>
      ${Array.from({ length: 2 * n + 1 }, (_, i) => i - n).filter(k => k && k % 2 === 0).map(k => `<text x="${o + k * s - 4}" y="${o + 12}" class="pp-small">${k}</text><text x="${o - 16}" y="${o - k * s + 4}" class="pp-small">${k}</text>`).join("")}
      <text x="${w - 12}" y="${o + 4}" class="pp-small">x</text><text x="${o - 3}" y="11" class="pp-small">y</text>
      ${pts.map(([l, x, y]) => `<circle cx="${o + x * s}" cy="${o - y * s}" r="3" class="pp-dot"/><text x="${o + x * s + 4}" y="${o - y * s - 4}" class="pp-lab pp-halo">${l}</text>`).join("")}`);
  };

  add("paper-accurate-enough", T4("significant-figures-tolerance-and-error"), "Accurate enough?", "Significant figures, the cost of rounding too early, sensible accuracy, and checking measurements against a tolerance.", (who, h) => ({
    pupil: `${h.sheetHead("Accurate enough?", who)}
      <div class="pp-q"><p><b>1.</b> Round to the number of significant figures (s.f.) given.</p>
        <div class="pp-cols">${[["48 263", 1], ["48 263", 3], ["0·004 72", 2], ["0·060 49", 3], ["7·996", 3], ["152 841", 2]].map(([n, f]) => `<p>${n} to ${f} s.f. = ${blank(5)}</p>`).join("")}</div></div>
      ${qs([`A square floor has sides of 3·64 m. Find its area exactly. Then round the side to 1 decimal place first and find the area again. What is the difference, and what does it show?${lines(2)}`,
        `Fuel costs 142·9p a litre. A car uses 6·4 litres for every 100 km. How much does fuel cost for a 350 km trip? Give your answer to a sensible accuracy.${lines(2)}`,
        `A machine part must be 235 mm ± 1 mm. What are the smallest and largest acceptable lengths? ${blank(8)}`], 2)}
      <div class="pp-q"><p><b>5.</b> Bolts must be 50 mm ± 0·5 mm. Tick the ones that pass.</p>
        <table class="pp-table"><tr><th>Bolt</th>${["A", "B", "C", "D", "E"].map(b => `<th>${b}</th>`).join("")}</tr><tr><td>Length</td>${["49·3 mm", "49·5 mm", "50·2 mm", "50·6 mm", "49·9 mm"].map(l => `<td>${l}</td>`).join("")}</tr><tr><td>Pass?</td>${"<td class=\"pp-c\">☐</td>".repeat(5)}</tr></table></div>
      ${qs([`Why might a part need a tighter tolerance in an aircraft than in a garden shed?${lines(2)}`], 6)}`,
    answers: answersPage(h, "Accurate enough?", ["50 000; 48 300; 0·0047; 0·0605; 8·00; 150 000", "13·2496 m² exactly; 3·6 × 3·6 = 12·96 m²; difference 0·2896 m², nearly 0·3 m²: rounding early carries the error through",
      "6·4 × 3·5 = 22·4 litres; 22·4 × £1·429 = £32·0096, so £32·01", "234 mm and 236 mm", "B, C and E pass (49·5 to 50·5 mm is acceptable); A and D fail", "A small error matters far more where safety depends on parts fitting exactly"])
  }));

  add("paper-step-by-step", T4("multi-step-problems-and-the-order-of-operations"), "Plan it step by step", "The order of operations with brackets and powers, placing brackets, and multi-step problems with a written plan.", (who, h) => ({
    pupil: `${h.sheetHead("Plan it step by step", who)}
      ${qs([`Work out: 8 + 4 × 3 = ${blank(3)} &nbsp; (8 + 4) × 3 = ${blank(3)} &nbsp; 36 ÷ (4 + 2) × 3 − 2² = ${blank(3)} &nbsp; 5 + 3² × 2 − (10 − 4) ÷ 3 = ${blank(3)}`,
        `Put brackets into 2 + 6 × 5 − 3 to make each answer: 37 ${blank(9)} 14 ${blank(9)} 16 ${blank(9)}`,
        `A class of 28 pupils goes on a trip. The coach costs £540 for the group. Entry is £12·50 each, with a 10% group discount. A £150 deposit has already been paid. How much is still to pay in total, and how much is that per pupil?${lines(3)}`,
        `A garden is 12 m by 8 m. A path 1 m wide runs all the way round inside the edge. Turf for the area inside the path costs £4·75 per m². How much does the turf cost?${lines(3)}`,
        `Choose question 3 or 4. Write your plan: what you knew, what you needed, and the steps in order. Which earlier problem was it like?${lines(3)}`])}`,
    answers: answersPage(h, "Plan it step by step", ["20; 36; 14; 21", "(2 + 6) × 5 − 3 = 37; 2 + 6 × (5 − 3) = 14; (2 + 6) × (5 − 3) = 16",
      "Entry 28 × £12·50 = £350, less 10% = £315; total £540 + £315 = £855; less £150 deposit = £705 to pay; £705 ÷ 28 = £25·18 each (rounding up, so the total is covered)",
      "Inside the path: 10 m by 6 m = 60 m²; 60 × £4·75 = £285", "A clear plan in order, naming what was known and needed, and a sensible link to an earlier problem"])
  }));

  add("paper-big-small", T4("powers-roots-and-scientific-notation"), "Big and small numbers", "Roots as the inverse of powers, positive and negative square roots, and scientific notation in context.", (who, h) => ({
    pupil: `${h.sheetHead("Big and small numbers", who)}
      ${qs([`Evaluate. Give both answers where there are two: √81 = ${blank(3)} &nbsp; ∛64 = ${blank(3)} &nbsp; ∛125 = ${blank(3)} &nbsp; ⁴√81 = ${blank(3)} &nbsp; √0·25 = ${blank(3)} &nbsp; ∛(−8) = ${blank(3)}`,
        `2⁵ = 32. What is the fifth root of 32? Explain how you know.${lines(1)}`,
        `Write in scientific notation: 3 200 000 = ${blank(5)} &nbsp; 0·000 46 = ${blank(5)} &nbsp; 150 000 000 = ${blank(5)} &nbsp; 0·000 008 = ${blank(5)} &nbsp; 72 000 = ${blank(5)}`,
        `Write as ordinary numbers: 6·02 × 10⁵ = ${blank(7)} &nbsp; 9·1 × 10⁻³ = ${blank(7)} &nbsp; 1·08 × 10⁹ = ${blank(9)}`,
        `Use a calculator. Give the answers in scientific notation: (3 × 10⁴) × (2·5 × 10³) = ${blank(6)} &nbsp; (8·4 × 10⁶) ÷ (2·1 × 10²) = ${blank(6)}`,
        `Light travels about 3 × 10⁸ metres every second. How far does it travel in one minute?${lines(1)}`,
        `Put in order, smallest first: 4·5 × 10⁻³ &nbsp; 4·5 × 10² &nbsp; 5 × 10⁻⁴ &nbsp; 3·9 × 10²${lines(1)}`,
        `Why does √16 have two answers but ∛27 only one?${lines(2)}`])}`,
    answers: answersPage(h, "Big and small numbers", ["±9; 4; 5; 3; ±0·5; −2", "2: taking the fifth root undoes raising to the power 5", "3·2 × 10⁶; 4·6 × 10⁻⁴; 1·5 × 10⁸; 8 × 10⁻⁶; 7·2 × 10⁴",
      "602 000; 0·0091; 1 080 000 000", "7·5 × 10⁷; 4 × 10⁴", "1·8 × 10¹⁰ m", "5 × 10⁻⁴, 4·5 × 10⁻³, 3·9 × 10², 4·5 × 10²", "A negative times a negative is positive, so 4² and (−4)² are both 16; a cube of a negative is negative, so only 3 cubes to 27"])
  }));

  add("paper-up-or-down", T4("percentage-change-and-choosing-the-best-form"), "Up or down?", "Choose the quickest form, calculate percentage increases and decreases, use multipliers, and compare price changes.", (who, h) => ({
    pupil: `${h.sheetHead("Up or down?", who)}
      <div class="pp-q"><p><b>1.</b> Work these out in your head. Write the form you used (fraction, decimal or percentage).</p>
        <div class="pp-cols">${["25% of 48", "0·125 × 64", "20% of 35", "⅗ of 45"].map(c => `<p>${c} = ${blank(3)} &nbsp; form: ${blank(5)}</p>`).join("")}</div></div>
      <div class="pp-q"><p><b>2.</b> Find each percentage change. Say whether it is an increase or a decrease.</p>
        <table class="pp-table"><tr><th>Before</th><th>After</th><th>Change (%)</th></tr>${[["£240", "£276"], ["£450", "£378"], ["80 kg", "68 kg"], ["1250 visitors", "1400 visitors"]].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td><td></td></tr>`).join("")}</table></div>
      ${qs([`Use a multiplier: increase £80 by 12·5% ${blank(4)} &nbsp; decrease £65 by 20% ${blank(4)} &nbsp; increase 360 by 5% ${blank(4)}`,
        `Shop A's £50 trainers go up 8%. Shop B's £48 trainers go up 12%. Which are cheaper now, and by how much?${lines(2)}`,
        `A £200 coat goes up 10%, then down 10%. Is it back to £200? Explain.${lines(2)}`], 3)}`,
    answers: answersPage(h, "Up or down?", ["12 (¼); 8 (⅛); 7 (⅕ or 10% doubled); 27 (⅕ is 9, × 3)", "+15%; −16%; −15%; +12%", "£90 (× 1·125); £52 (× 0·8); 378 (× 1·05)",
      "A: £54; B: £53·76. B is cheaper by 24p", "No: £200 × 1·1 = £220, then × 0·9 = £198. The fall is 10% of a bigger amount, so overall it's 1% lower"])
  }));

  add("paper-fractions-at-work", T4("calculating-with-fractions-and-mixed-numbers"), "Fractions at work", "Add, subtract and multiply fractions and mixed numbers, then solve problems with lengths, recipes, distances and pay.", (who, h) => ({
    pupil: `${h.sheetHead("Fractions at work", who)}
      <div class="pp-grid3">${["2⅓ + 1¾", "5⅙ − 2¾", "⅔ × ¾", "2⅖ × 1¼", "1½ × 2½", "4 × 2⅝"].map((c, i) => `<div class="pp-cell"><p><b>${i + 1}.</b> ${c} =</p><div class="pp-draw pp-short"></div></div>`).join("")}</div>
      ${qs([`A plank is 3¾ m long. ⅖ of it is cut off. How long is the piece cut off, and how much is left?${lines(2)}`,
        `A recipe needs 1½ cups of flour. You make 2½ times the recipe. How much flour do you need?${lines(1)}`,
        `Mo runs 2⅓ km on Monday and 3½ km on Tuesday. The target for the week is 8 km. How much further does Mo need to run?${lines(2)}`,
        `A tutor charges £12 an hour. How much is a 1¾-hour session?${lines(1)}`], 7)}`,
    answers: answersPage(h, "Fractions at work", ["4 1/12", "2 5/12", "½", "3", "3¾", "10½", "15/4 × 2/5 = 1½ m cut off; 2¼ m left", "3¾ cups", "2⅓ + 3½ = 5⅚ km; 8 − 5⅚ = 2⅙ km", "£21"])
  }));

  add("paper-proportion-problems", T4("direct-and-inverse-proportion"), "Proportion problems", "Direct and inverse proportion problems, sorting real situations, and a question to make you think.", (who, h) => ({
    pupil: `${h.sheetHead("Proportion problems", who)}
      ${qs([`A car uses 6 litres of fuel to travel 84 km. How far will it go on 10 litres?${lines(1)}`,
        `A journey takes 3 hours at 60 km/h. How long does it take at 45 km/h?${lines(1)}`,
        `250 g of flour makes 12 biscuits. How much flour do you need for 30 biscuits?${lines(1)}`,
        `5 workers take 12 days to build a wall. How many workers would build it in 4 days?${lines(1)}`,
        `4 painters take 6 days to paint a school. How long would 8 painters take? How much paint would they use, compared with 4 painters?${lines(2)}`])}
      <div class="pp-q"><p><b>6.</b> Direct proportion, inverse proportion, or neither?</p>
        <table class="pp-table"><tr><th>Situation</th><th>Direct</th><th>Inverse</th><th>Neither</th></tr>${["the cost of apples and how many you buy", "the time to fill a pool and the number of hoses", "a person's age and their height", "pay and hours worked, at a fixed hourly rate", "speed and journey time, for a fixed distance", "a taxi fare (with a fixed charge) and the miles travelled"].map(s => `<tr><td>${s}</td>${"<td class=\"pp-c\">☐</td>".repeat(3)}</tr>`).join("")}</table></div>`,
    answers: answersPage(h, "Proportion problems", ["140 km (14 km per litre)", "4 hours (the distance is 180 km)", "625 g", "15 workers (60 worker-days of work)", "3 days; the same amount of paint: it's the same school",
      "Direct, inverse, neither, direct, inverse, neither (the fixed charge means double the miles isn't double the fare)"])
  }));

  add("paper-my-payslip", T4("earnings-deductions-and-net-pay"), "My payslip", "Hourly pay against salary, overtime, commission, and working out net pay from a payslip with practice rates.", (who, h) => ({
    pupil: `${h.sheetHead("My payslip", who)}<p class="hint">The rates on this sheet are for practice only. Real tax and National Insurance rates change, and are published by the government each year.</p>
      ${qs([`Job A pays £11·50 an hour for 30 hours a week. Job B pays £18 000 a year. Which pays more each week, and by how much?${lines(2)}`,
        `Ali works 37 hours at £12 an hour, and 4 hours' overtime at time and a half. Find Ali's gross pay. If £68·40 is deducted, what is the net pay?${lines(2)}`])}
      <div class="pp-q"><p><b>3.</b> Complete this monthly payslip. Practice rates: income tax 20% and National Insurance 8%, each on pay above £1 048 a month; pension 5% of gross pay.</p>
        <table class="pp-table"><tr><th>Gross pay</th><td>£1 950·00</td></tr>${["Income tax", "National Insurance", "Pension", "Total deductions", "Net pay"].map(r => `<tr><th>${r}</th><td></td></tr>`).join("")}</table></div>
      ${qs([`A salesperson earns £1 400 a month plus 3% commission on sales. One month they sell £12 500. What is their gross pay?${lines(1)}`,
        `Using your answer to question 3, what is the net pay for a whole year?${lines(1)}`], 4)}`,
    answers: answersPage(h, "My payslip", ["A: £345 a week; B: £18 000 ÷ 52 = £346·15 a week, so B pays £1·15 more", "37 × £12 = £444; 4 × £18 = £72; gross £516; net £447·60",
      "Pay above £1 048: £902. Tax £180·40; NI £72·16; pension £97·50; total deductions £350·06; net pay £1 599·94", "£375 commission; £1 775 gross", "£1 599·94 × 12 = £19 199·28"])
  }));

  add("paper-borrow-save", T4("credit-debt-and-choosing-financial-products"), "Borrow, save or wait?", "The real cost of credit, comparing savings accounts and exchange offers, and deciding what someone can afford.", (who, h) => ({
    pupil: `${h.sheetHead("Borrow, save or wait?", who)}
      ${qs([`A laptop costs £600 now, or £55 a month for 12 months. How much more does paying monthly cost? As a percentage?${lines(1)}`,
        `Option 1: borrow £900 now and repay £80 a month for 12 months. Option 2: save £75 a month for 12 months, then buy. Compare the cost of each, and say what else matters.${lines(2)}`])}
      <div class="pp-q"><p><b>3.</b> Two savings accounts for one year. Which earns more for each amount?</p>
        <table class="pp-table"><tr><th>Saved</th><th>Account A: 3% a year</th><th>Account B: 2·5% a year + £10 bonus</th><th>Better</th></tr>${["£1 000", "£3 000"].map(a => `<tr><td>${a}</td><td></td><td></td><td></td></tr>`).join("")}</table></div>
      <div class="pp-q"><p><b>4.</b> Holiday money. Exchange A: €1·15 for every £1, no fee. Exchange B: €1·18 for every £1, but a £5 fee is taken first.</p>
        <table class="pp-table"><tr><th>Change</th><th>A gives</th><th>B gives</th><th>Better</th></tr>${["£300", "£100"].map(a => `<tr><td>${a}</td><td></td><td></td><td></td></tr>`).join("")}</table></div>
      ${qs([`Jamie's net income is £1 600 a month. Rent £650, bills £220, food £250, travel £90, and an existing loan of £120. Can Jamie afford car finance at £180 a month? Explain the impact.${lines(3)}`], 5)}`,
    answers: answersPage(h, "Borrow, save or wait?", ["£660 in all: £60 more, 10%", "Borrowing costs £960 but you have it now; saving costs £900 but you wait a year. Also: interest, the risk of missing payments, and whether you need it now",
      "£1 000: A £30, B £35, so B. £3 000: A £90, B £85, so A", "£300: A €345, B €348·10, so B. £100: A €115, B €112·10, so A",
      "Costs £1 330, leaving £270. Finance would leave only £90 for everything else and no savings, so it's risky: one unexpected bill could mean missed payments and more debt"])
  }));

  add("paper-around-world", T4("time-zones-planning-and-speed-with-decimal-hours"), "Around the world", "Time zones and midnight, decimal hours, speed, distance and time, durations across months, and a revision plan.", (who, h) => ({
    pupil: `${h.sheetHead("Around the world", who)}
      ${qs([`A flight leaves Glasgow at 21:40 and takes 7 hours 50 minutes. New York is 5 hours behind the UK. What is the time in New York when it lands?${lines(2)}`,
        `In winter, Tokyo is 9 hours ahead of the UK. A meeting is at 19:00 in Tokyo. What time is that in the UK? ${blank(4)}`,
        `Convert: 36 minutes = ${blank(3)} hours &nbsp; 1 hour 24 minutes = ${blank(3)} hours &nbsp; 2·75 hours = ${blank(6)} &nbsp; 0·2 hours = ${blank(4)}`,
        `A train travels 186 km in 1 hour 33 minutes. What is its average speed?${lines(1)}`,
        `A cyclist rides at 18 km/h for 2 hours 20 minutes. How far do they go?${lines(1)}`,
        `How long does it take to travel 165 km at 66 km/h?${lines(1)}`,
        `How many days is it from 18 March to 4 May?${lines(1)}`])}
      ${box("8. Plan a revision evening from 16:30 to 21:30: include fixed times (tea at 18:00 for 45 minutes), three study blocks with breaks, and the time spent studying in hours as a decimal.", lines(3))}`,
    answers: answersPage(h, "Around the world", ["It lands at 05:30 UK time the next day, which is 00:30 in New York", "10:00", "0·6; 1·4; 2 hours 45 minutes; 12 minutes", "1 hour 33 minutes = 1·55 hours; 186 ÷ 1·55 = 120 km/h",
      "2⅓ hours × 18 = 42 km", "2·5 hours (2 hours 30 minutes)", "13 + 30 + 4 = 47 days", "Any workable plan that adds up, with study time correctly given in decimal hours"])
  }));

  add("paper-wrap-it-up", T4("surface-area-and-using-materials-efficiently"), "Wrap it up", "Areas of trapeziums, kites and parallelograms, and surface areas of cuboids, prisms and cylinders, for packaging.", (who, h) => ({
    pupil: `${h.sheetHead("Wrap it up", who)}
      ${qs([`Find the area of: a trapezium with parallel sides 7 cm and 11 cm, and height 5 cm ${blank(4)}; a kite with diagonals 10 cm and 6 cm ${blank(4)}; a parallelogram with base 9 cm and height 4 cm ${blank(4)}`,
        `Two boxes both hold 1000 cm³: a 10 cm cube, and a cuboid 20 cm × 10 cm × 5 cm. Find the surface area of each. Which needs less card?${lines(2)}`,
        `A triangular prism is 10 cm long. Its ends are right-angled triangles with sides 3 cm, 4 cm and 5 cm. Find its surface area. Sketch the net first.${lines(1)}<div class="pp-draw pp-short"></div>`,
        `Find the surface area of a closed cylinder with radius 3 cm and height 10 cm.${lines(2)}`,
        `A label wraps round the curved side of a tin with radius 4 cm and height 11 cm. What area of paper does each label need?${lines(1)}`,
        `Why should you keep full accuracy (and use the π key) until the last step?${lines(1)}`])}`,
    answers: answersPage(h, "Wrap it up", ["45 cm²; 30 cm²; 36 cm²", "Cube: 6 × 100 = 600 cm². Cuboid: 2(200 + 50 + 100) = 700 cm². The cube needs less card", "Two triangles 2 × 6 = 12, plus rectangles 30 + 40 + 50 = 120: 132 cm²",
      "Curved 60π, ends 18π: 78π ≈ 245·0 cm²", "2π × 4 × 11 = 88π ≈ 276·5 cm²", "Rounding early (for example using π = 3·14 or rounding a radius) adds errors that grow through the calculation"])
  }));

  add("paper-fill-it-up", T4("volume-of-prisms-and-cylinders"), "Fill it up", "Volumes of triangular and trapezium prisms and cylinders, converting to litres, and working backwards.", (who, h) => ({
    pupil: `${h.sheetHead("Fill it up", who)}
      ${qs([`Find the volume of a triangular prism: triangle base 6 cm, triangle height 4 cm, length 15 cm.${lines(1)}`,
        `Find the volume of a cylinder with radius 5 cm and height 12 cm.${lines(1)}`,
        `A tent is a triangular prism. Its end is a triangle 2 m wide and 1·5 m high, and it is 3 m long. How much air does it hold?${lines(1)}`,
        `A skip's end is a trapezium with parallel sides 1·2 m and 2 m, and height 0·8 m. The skip is 3 m long. Find its volume.${lines(2)}`,
        `A cylindrical tank has radius 20 cm and height 50 cm. How many litres does it hold? How many full 330 ml cans would it fill?${lines(2)}`,
        `Convert: 1500 cm³ = ${blank(3)} litres &nbsp; 1 m³ = ${blank(4)} litres`,
        `A 1 litre cylinder has radius 5 cm. How tall must it be?${lines(2)}`])}`,
    answers: answersPage(h, "Fill it up", ["12 × 15 = 180 cm³", "300π ≈ 942·5 cm³", "1·5 × 3 = 4·5 m³", "½ × 3·2 × 0·8 = 1·28 m²; × 3 = 3·84 m³", "20 000π ≈ 62 832 cm³ ≈ 62·8 litres; 190 full cans",
      "1·5; 1000", "1000 ÷ (25π) ≈ 12·7 cm"])
  }));

  add("paper-maths-at-work", T4("maths-in-careers-and-the-workplace"), "Maths in careers", "Research the maths in three careers, with a worked example from one, then plan a presentation with others.", (who, h) => ({
    pupil: `${h.sheetHead("Maths in careers", who)}
      <table class="pp-table"><tr><th>Career</th><th>Maths used, and what for</th><th>Where I found this</th></tr>${"<tr><td style=\"height:52px\"></td><td></td><td></td></tr>".repeat(3)}</table>
      ${box("A worked example of the maths in one of these jobs", `<div class="pp-draw"></div>`)}
      ${box("Which maths skill came up most? Why might that be?", lines(2))}
      <div class="pp-cols">${box("Presentation: who does which part", lines(3))}${box("Our opening, our three points, and our ending", lines(3))}</div>
      ${box("A STEM career I hadn't thought of, and the maths it needs", lines(2))}`,
    answers: lookForPage(h, "Maths in careers", ["Three careers researched from reliable sources, such as official careers information", "Maths described accurately and linked to real tasks in each job",
      "A correct worked example using the right vocabulary", "A sensible conclusion about the skills that matter most", "A shared presentation with a clear structure and contributions from each person"])
  }));

  add("paper-nth-term", T4("sequences-finding-the-nth-term"), "nth term", "Find nth-term formulae for linear sequences, use them forwards and backwards, and decide whether a number is in a sequence.", (who, h) => ({
    pupil: `${h.sheetHead("nth term", who)}
      <div class="pp-q"><p><b>1.</b> Tables in a row: 1 table seats 6, 2 tables seat 10, 3 tables seat 14.</p>
        ${svg(330, 60, [1, 2, 3].map((k, i) => { const x0 = [10, 80, 190][i]; return `${Array.from({ length: k }, (_, j) => `<rect x="${x0 + j * 30}" y="20" width="30" height="20" class="pp-shape"/>`).join("")}`; }).join(""))}
        <p>Formula for the seats, S, for n tables: ${blank(5)} &nbsp; Seats for 25 tables: ${blank(3)} &nbsp; Tables needed to seat 150: ${blank(3)}</p></div>
      <div class="pp-q"><p><b>2.</b> Find the nth term, then use it.</p>
        <table class="pp-table"><tr><th>Sequence</th><th>nth term</th><th>Question</th><th>Answer</th></tr>
          ${[["7, 11, 15, 19 …", "Which term is 123?"], ["5, 8, 11, 14 …", "Find the 100th term."], ["20, 17, 14, 11 …", "Find the 15th term."], ["−3, 2, 7, 12 …", "Find the 10th term."]].map(([s, q]) => `<tr><td>${s}</td><td></td><td>${q}</td><td></td></tr>`).join("")}</table></div>
      ${qs([`Is 200 in the sequence 7, 11, 15, 19 …? Is 99 in 5, 8, 11, 14 …? Explain each answer.${lines(2)}`,
        `Make up a growing pattern of your own. Draw the first three, and write its nth term.<div class="pp-draw pp-short"></div>`], 3)}`,
    answers: answersPage(h, "nth term", ["S = 4n + 2; 102 seats; 4n + 2 = 150 gives n = 37 tables", "4n + 3, 30th term; 3n + 2, 302; 23 − 3n, −22; 5n − 8, 42",
      "No: 4n + 3 = 200 gives n = 49·25, not a whole number. No: 3n + 2 = 99 gives n = 32⅓", "Any pattern with a correct linear nth term"])
  }));

  add("paper-slopes-lines", T4("gradient-and-straight-line-graphs"), "Slopes and lines", "Gradients from coordinates, ramps against a building rule, horizontal and vertical lines, and plotting y = 2x − 1.", (who, h) => ({
    pupil: `${h.sheetHead("Slopes and lines", who)}
      <div class="pp-side"><div>${axesGrid(6, 15)}</div><div>
        ${qs([`Find the gradient of the line through: (1, 2) and (5, 10) ${blank(3)}; (−2, 5) and (4, 2) ${blank(3)}; (0, 3) and (6, 3) ${blank(3)}`,
          `Write the equation of: the line through (3, −1) and (3, 4) ${blank(4)}; the horizontal line through (2, −4) ${blank(4)}`,
          `Complete the table for y = 2x − 1, plot the points on the grid and join them.
            <table class="pp-table"><tr><th>x</th>${[-2, -1, 0, 1, 2, 3].map(x => `<td class="pp-c">${x}</td>`).join("")}</tr><tr><th>y</th>${"<td></td>".repeat(6)}</tr></table>`,
          `From your graph: y when x = 2·5 ${blank(3)}; x when y = 0 ${blank(3)}`])}</div></div>
      ${qs([`A rule says a ramp can be no steeper than 1 in 12 (a gradient of 1 ÷ 12). Ramp A rises 0·5 m over 5 m. Ramp B rises 0·4 m over 6 m. Does each meet the rule? Show your working.${lines(3)}`,
        `Why does a vertical line have no gradient?${lines(1)}`], 5)}`,
    answers: answersPage(h, "Slopes and lines", ["2; −½; 0", "x = 3; y = −4", "y = −5, −3, −1, 1, 3, 5: a straight line through (0, −1) with gradient 2", "4; 0·5",
      "A: 0·5 ÷ 5 = 0·1, steeper than 1 ÷ 12 ≈ 0·083, so it fails. B: 0·4 ÷ 6 ≈ 0·067 (1 in 15), so it meets the rule", "The horizontal change is 0, and you can't divide by 0"])
  }));

  add("paper-expand-factorise", T4("brackets-and-factorising"), "Expand and factorise", "Expand brackets with the distributive law, simplify, evaluate, and factorise using the highest common factor.", (who, h) => ({
    pupil: `${h.sheetHead("Expand and factorise", who)}
      <div class="pp-q"><p><b>1.</b> Expand.</p><div class="pp-cols">${["3(x + 5)", "4(2a − 3)", "−2(x − 3)", "x(x + 4)"].map((e, i) => `<p>${String.fromCharCode(97 + i)}) ${e} = ${blank(7)}</p>`).join("")}</div></div>
      <div class="pp-q"><p><b>2.</b> Expand and simplify.</p><div class="pp-cols">${["5(2y + 1) − 3y", "2(3a − 4) + 5a", "4(2x + 1) − 3(x − 2)", "3(p + 2) + 2(p − 5)"].map((e, i) => `<p>${String.fromCharCode(97 + i)}) ${e} = ${blank(7)}</p>`).join("")}</div></div>
      <div class="pp-q"><p><b>3.</b> Factorise fully.</p><div class="pp-cols">${["6x + 9", "8y − 12", "15a − 20", "14 + 21m", "12x − 18", "10ab + 15a"].map((e, i) => `<p>${String.fromCharCode(97 + i)}) ${e} = ${blank(7)}</p>`).join("")}</div></div>
      ${qs([`Find 5(2p − 3) when p = −1 ${blank(4)}, and 2(a − b) when a = 3 and b = −4 ${blank(4)}`,
        `A rectangle is 4 cm wide and (x + 7) cm long. Write and simplify an expression for its area. ${blank(8)}`,
        `Sam factorises 12x − 18 as 2(6x − 9). Is that fully factorised? Explain.${lines(2)}`], 4)}`,
    answers: answersPage(h, "Expand and factorise", ["a) 3x + 15  b) 8a − 12  c) −2x + 6  d) x² + 4x", "a) 7y + 5  b) 11a − 8  c) 5x + 10  d) 5p − 4",
      "a) 3(2x + 3)  b) 4(2y − 3)  c) 5(3a − 4)  d) 7(2 + 3m)  e) 6(2x − 3)  f) 5a(2b + 3)", "−25; 14", "4(x + 7) = 4x + 28 cm²", "No: 6 is the highest common factor, so 6(2x − 3)"])
  }));

  add("paper-balance-it", T4("harder-equations-and-inequalities"), "Balance it", "Equations with unknowns on both sides and brackets, inequalities on a number line, and real problems.", (who, h) => ({
    pupil: `${h.sheetHead("Balance it", who)}
      <div class="pp-q"><p><b>1.</b> Solve.</p><div class="pp-grid3">${["5x + 4 = 2x + 19", "7x − 3 = 4x + 9", "2x + 10 = 5x − 8", "3(x − 2) = x + 8", "4(x + 1) = 2(x + 7)", "5(2x − 1) = 3(2x + 5)"].map((e, i) => `<div class="pp-cell"><p>${String.fromCharCode(97 + i)}) ${e}</p><div class="pp-draw pp-short"></div></div>`).join("")}</div></div>
      ${qs([`Solve and show each on a number line: 4x − 3 > 13 ${blank(4)} &nbsp; 3x − 5 ≤ 16 ${blank(4)} &nbsp; 2x + 7 ≥ 1 ${blank(4)}`,
        `Solve −2 ≤ x + 3 < 5 and list the whole numbers that fit.${lines(1)}`,
        `Phone plan A: £15 plus £2 a gigabyte. Plan B: £25 plus £1 a gigabyte. Write an equation to find when they cost the same, and solve it. When is plan A cheaper?${lines(2)}`,
        `A rectangle's length is 3 cm more than its width, and its perimeter is 46 cm. Write an equation and find its length and width.${lines(2)}`,
        `Solve −2x > 6. Why does the sign change?${lines(1)}`], 2)}`,
    answers: answersPage(h, "Balance it", ["a) 5  b) 4  c) 6  d) 7  e) 5  f) 5", "x > 4; x ≤ 7; x ≥ −3", "−5 ≤ x < 2: −5, −4, −3, −2, −1, 0, 1", "15 + 2g = 25 + g, so g = 10 GB; A is cheaper below 10 GB",
      "2w + 2(w + 3) = 46: width 10 cm, length 13 cm", "x < −3: dividing by a negative reverses the order (for example 2 < 3 but −2 > −3)"])
  }));

  add("paper-right-triangles", T4("pythagoras-and-trigonometry-in-right-angled-triangles"), "Pythagoras and trigonometry", "Pythagoras' theorem for any side, trigonometry for sides and angles, and choosing the right tool in context.", (who, h) => ({
    pupil: `${h.sheetHead("Pythagoras and trigonometry", who)}<p>Sketch and label each triangle first. Give lengths to 1 decimal place and angles to the nearest 0·1°.</p>
      ${qs([`Find the hypotenuse when the other two sides are 9 cm and 12 cm ${blank(3)}, and when they are 5 cm and 12 cm ${blank(3)}`,
        `The hypotenuse is 10 cm and one side is 6 cm. Find the other side. ${blank(3)}`,
        `A 5 m ladder leans against a wall with its foot 3 m from the wall. How high up the wall does it reach?${lines(1)}`,
        `A TV screen is 80 cm wide and 45 cm tall. How long is its diagonal?${lines(1)}`,
        `An angle is 35° and the side next to it (not the hypotenuse) is 8 cm. Find the side opposite the angle.${lines(1)}`,
        `The hypotenuse is 12 cm and one angle is 40°. Find the side opposite that angle.${lines(1)}`,
        `A ramp rises 1·2 m over a horizontal distance of 6 m. Find the angle it makes with the ground.${lines(1)}`,
        `A kite is flown on a 30 m string. It is 18 m above the ground. Find the angle between the string and the ground.${lines(1)}`,
        `Is a triangle with sides 7 cm, 24 cm and 25 cm right-angled? Show how you know.${lines(1)}`])}`,
    answers: answersPage(h, "Pythagoras and trigonometry", ["15 cm; 13 cm", "8 cm", "4 m", "√8425 ≈ 91·8 cm", "8 × tan 35° ≈ 5·6 cm", "12 × sin 40° ≈ 7·7 cm", "tan⁻¹(1·2 ÷ 6) ≈ 11·3°", "sin⁻¹(18 ÷ 30) ≈ 36·9°", "Yes: 7² + 24² = 49 + 576 = 625 = 25²"])
  }));

  add("paper-round-and-round", T4("circles-circumference-and-area"), "Round and round", "Circumference and area of circles, working back to the radius or diameter, and a wheel problem.", (who, h) => ({
    pupil: `${h.sheetHead("Round and round", who)}<p>Use the π key. Give answers to 1 decimal place.</p>
      <table class="pp-table"><tr><th>Circle</th><th>Circumference</th><th>Area</th></tr>${["diameter 14 cm", "radius 6 m", "radius 2·5 cm"].map(c => `<tr><td>${c}</td><td></td><td></td></tr>`).join("")}</table>
      ${qs([`A circle has a circumference of 50 cm. Find its diameter.${lines(1)}`,
        `A circular pond has an area of 50 m². Find its radius.${lines(1)}`,
        `A bike wheel has a diameter of 66 cm. How far does the bike travel, in metres, when the wheel turns 100 times?${lines(2)}`,
        `Find the area of a semicircle with radius 10 cm.${lines(1)}`], 2)}
      <div class="pp-q"><p><b>6.</b> Measure three round objects at home or school.</p>
        <table class="pp-table"><tr><th>Object</th><th>Circumference</th><th>Diameter</th><th>Circumference ÷ diameter</th></tr>${"<tr><td></td><td></td><td></td><td></td></tr>".repeat(3)}</table></div>`,
    answers: answersPage(h, "Round and round", ["Diameter 14 cm: C ≈ 44·0 cm, A ≈ 153·9 cm². Radius 6 m: C ≈ 37·7 m, A ≈ 113·1 m². Radius 2·5 cm: C ≈ 15·7 cm, A ≈ 19·6 cm²",
      "50 ÷ π ≈ 15·9 cm", "√(50 ÷ π) ≈ 4·0 m", "66π ≈ 207·3 cm per turn; 100 turns ≈ 207·3 m", "½ × π × 100 ≈ 157·1 cm²", "Each ratio should be close to 3·14"])
  }));

  add("paper-circles-similar", T4("circle-angle-facts-and-similar-shapes"), "Circles and similar shapes", "Tangent and semicircle angle facts, isosceles triangles from radii, and lengths and areas of similar shapes.", (who, h) => {
    const fig = svg(220, 170, `<circle cx="90" cy="85" r="60" class="pp-shape"/><circle cx="90" cy="85" r="2.5" class="pp-dot"/><text x="78" y="82" class="pp-lab">O</text>
      <line x1="30" y1="85" x2="150" y2="85" class="pp-shape"/><line x1="30" y1="85" x2="126" y2="37" class="pp-shape"/><line x1="150" y1="85" x2="126" y2="37" class="pp-shape"/>
      <text x="14" y="90" class="pp-lab">A</text><text x="154" y="98" class="pp-lab">B</text><text x="126" y="30" class="pp-lab">C</text><text x="52" y="81" class="pp-lab">35°</text>`);
    return {
      pupil: `${h.sheetHead("Circles and similar shapes", who)}<p>Diagrams are not to scale. Give a reason for each angle.</p>
        ${qs([`A tangent touches a circle at T. O is the centre. A point P on the tangent is joined to O. Angle TOP = 52°. Sketch it, then find angle OPT.${lines(1)}`])}
        <div class="pp-side"><div>${fig}</div><div class="pp-q"><p><b>2.</b> AB is a diameter and C is on the circle. Angle CAB = 35°. Find angle ACB ${blank(2)} and angle CBA ${blank(2)}, with reasons.</p>${lines(2)}</div></div>
        ${qs([`O is the centre, and A and B are on the circle. Angle AOB = 110°. Find angle OAB. Why is triangle AOB isosceles?${lines(2)}`,
          `Two similar photos are 6 cm and 15 cm wide. The small one is 4 cm tall. How tall is the large one? How many times bigger is its area?${lines(2)}`,
          `A triangle with sides 3 cm, 4 cm and 5 cm is enlarged so its shortest side is 7·5 cm. Find the other two sides.${lines(1)}`,
          `A 5 cm by 8 cm rectangle is enlarged to a similar rectangle with an area of 360 cm². What is the scale factor?${lines(2)}`], 3)}`,
      answers: answersPage(h, "Circles and similar shapes", ["38° (angle OTP = 90°, as a tangent meets a radius at right angles; 180 − 90 − 52)", "ACB = 90° (angle in a semicircle); CBA = 55° (angles in a triangle)",
        "35°: OA and OB are both radii, so the base angles are equal: (180 − 110) ÷ 2", "Scale factor 2·5: 10 cm tall; area 2·5² = 6·25 times bigger", "Scale factor 2·5: 10 cm and 12·5 cm", "Area 40 → 360 is × 9, so the scale factor is 3"])
    };
  });

  add("paper-move-turn", T4("transformations-and-rotational-symmetry"), "Move it and turn it", "Reflect and translate on a four-quadrant grid, describe transformations, and find orders of rotational symmetry.", (who, h) => {
    const pat = svg(8 * 16 + 4, 8 * 16 + 4, `${gridLines(8, 8, 16, 2, 2)}${[[1, 0], [2, 1], [3, 1], [0, 2], [3, 2], [2, 3]].map(([x, y]) => `<rect x="${2 + x * 16}" y="${2 + y * 16}" width="16" height="16" class="pp-fill"/>`).join("")}<circle cx="66" cy="66" r="3" class="pp-dot"/>`);
    return {
      pupil: `${h.sheetHead("Move it and turn it", who)}
        <div class="pp-side"><div>${axesGrid(6, 15, [["P", 1, 1], ["Q", 3, 1], ["R", 3, 4]])}</div><div>
          ${qs([`Reflect triangle PQR in the x-axis. New coordinates: ${blank(9)}`,
            `Reflect PQR in the y-axis. New coordinates: ${blank(9)}`,
            `Translate PQR 2 left and 5 down. New coordinates: ${blank(9)}`,
            `A triangle at (1, 1), (2, 1), (1, 3) moves to (4, −1), (5, −1), (4, 1). Describe the transformation fully.${lines(1)}`,
            `Reflect the point (2, 5) in the line x = 1. ${blank(3)}`])}</div></div>
        <div class="pp-q"><p><b>6.</b> Give the order of rotational symmetry.</p>
          <div class="pp-next">${["square", "regular hexagon", "rectangle", "equilateral triangle", "letter S", "letter H", "kite", "parallelogram"].map(n => `<span>${n} ${blank(2)}</span>`).join("")}</div></div>
        <div class="pp-side"><div>${pat}</div><p><b>7.</b> Complete the design so it has rotational symmetry of order 4 about the dot in the centre. Tracing paper helps.</p></div>`,
      answers: answersPage(h, "Move it and turn it", ["(1, −1), (3, −1), (3, −4)", "(−1, 1), (−3, 1), (−3, 4)", "(−1, −4), (1, −4), (1, −1)", "A translation 3 right and 2 down", "(0, 5)",
        "4, 6, 2, 3, 2, 2, 1 (no rotational symmetry), 2", "The six shaded squares rotated a quarter, half and three-quarter turn about the centre: 24 squares shaded in all"])
    };
  });

  add("paper-which-average", T4("averages-and-spread"), "Which average?", "Mean, median, mode and range, choosing the right average, comparing spread, and a missing value.", (who, h) => ({
    pupil: `${h.sheetHead("Which average?", who)}
      ${qs([`For 4, 7, 7, 9, 12, 15 find: mean ${blank(3)} median ${blank(3)} mode ${blank(3)} range ${blank(3)}`,
        `Five people earn £18 000, £20 000, £21 000, £22 000 and £150 000. Find the mean and the median. A company says its "average" pay is the mean. Why could that mislead?${lines(3)}`,
        `A shoe shop sold these sizes: 5, 6, 6, 7, 7, 7, 8, 8, 9, 10. Which average helps the shop decide what to order? Find it. ${lines(1)}`,
        `Class A and class B both have a mean test score of 62. Class A's range is 20 and class B's is 55. What does this tell you?${lines(2)}`])}
      <div class="pp-q"><p><b>5.</b> Which average would you use, and why?</p>
        <table class="pp-table"><tr><th>Situation</th><th>Average</th><th>Why</th></tr>${["house prices in a town", "the most popular coat size", "the average temperature over a week"].map(s => `<tr><td>${s}</td><td></td><td></td></tr>`).join("")}</table></div>
      ${qs([`Five numbers have a mean of 8. Four of them are 6, 9, 10 and 4. What is the fifth?${lines(1)}`], 6)}`,
    answers: answersPage(h, "Which average?", ["Mean 9; median 8; mode 7; range 11", "Mean £46 200; median £21 000. One very high salary pulls the mean up: four of the five earn far less than £46 200", "The mode, size 7: the size sold most",
      "Same average, but class B's scores are much more spread out (less consistent)", "Median (a few very expensive houses distort the mean); mode (the size people buy most); mean (no extreme values)", "5 × 8 = 40; 40 − 29 = 11"])
  }));

  add("paper-data-says", T4("interpreting-data-correlation-and-choosing-diagrams"), "What does the data say?", "Describe correlation on a scatter graph, make a stem and leaf diagram, sort data types and choose diagrams.", (who, h) => {
    const pts = [[150, 22], [155, 23], [158, 23], [160, 24], [162, 24], [165, 25], [168, 26], [170, 25], [172, 27], [175, 27], [178, 28], [182, 29], [163, 26], [176, 26]];
    const scatter = svg(250, 190, `<line x1="40" y1="160" x2="240" y2="160" class="pp-axis"/><line x1="40" y1="10" x2="40" y2="160" class="pp-axis"/>
      ${pts.map(([x, y]) => `<circle cx="${40 + (x - 145) * 5.5}" cy="${160 - (y - 21) * 17}" r="3" class="pp-dot"/>`).join("")}
      <text x="96" y="182" class="pp-small">Height (cm), 145 to 180</text><text x="2" y="90" class="pp-small">Foot</text><text x="2" y="102" class="pp-small">(cm)</text>`);
    return {
      pupil: `${h.sheetHead("What does the data say?", who)}
        <div class="pp-side"><div>${scatter}</div><div>${qs([`Describe the correlation between height and foot length. How strong is it?${lines(2)}`,
          `Ice cream sales and sunburn cases are positively correlated. Does ice cream cause sunburn? Explain.${lines(2)}`])}</div></div>
        <div class="pp-q"><p><b>3.</b> Reaction times (hundredths of a second): 23, 31, 27, 35, 42, 29, 33, 38, 25, 31, 44, 36, 28, 31, 39. Make an ordered stem and leaf diagram, then find the median, mode and range.</p>
          <div class="pp-cols"><div class="pp-draw pp-short"></div><div><p>Median ${blank(3)}</p><p>Mode ${blank(3)}</p><p>Range ${blank(3)}</p></div></div></div>
        <div class="pp-q"><p><b>4.</b> Discrete or continuous? shoe size ${blank(5)} height ${blank(5)} reaction time ${blank(5)} number of pets ${blank(5)}</p></div>
        <div class="pp-q"><p><b>5.</b> Choose the best diagram and justify it.</p>
          <table class="pp-table"><tr><th>Data</th><th>Diagram</th><th>Why</th></tr>${["30 reaction times", "favourite colours of a class", "temperature every hour for a day", "height and arm span of 20 people"].map(d => `<tr><td>${d}</td><td></td><td></td></tr>`).join("")}</table></div>`,
      answers: answersPage(h, "What does the data say?", ["Positive correlation, fairly strong: taller people tend to have longer feet", "No: correlation doesn't show cause. Both rise in hot, sunny weather",
        "2 | 3 5 7 8 9; 3 | 1 1 1 3 5 6 8 9; 4 | 2 4 (key 2 | 3 = 0·23 s). Median 31; mode 31; range 21", "discrete; continuous; continuous; discrete",
        "Stem and leaf or grouped frequency (shows every value and the spread); bar chart or pie chart (categories); line graph (change over time); scatter graph (relationship between two variables)"])
    };
  });

  add("paper-risky-business", T4("probability-expectation-and-risk"), "Risky business", "Expected outcomes of a game, faults in a batch, relative frequency, a spinner, and weighing risk and consequence.", (who, h) => ({
    pupil: `${h.sheetHead("Risky business", who)}
      ${qs([`A game costs £1 to play. You win £5 if you roll a 6. If you play 60 times, how many wins do you expect? Would you expect to win or lose money overall, and how much?${lines(2)}`,
        `The probability a phone is faulty is 0·02. How many faulty phones would you expect in a batch of 1500?${lines(1)}`,
        `A drawing pin landed point up 63 times in 150 throws. Estimate the probability it lands point up. How many times would you expect it in 400 throws?${lines(2)}`,
        `A spinner: P(red) = 0·3, P(blue) = 0·45, and the rest is green. Find P(green). How many greens would you expect in 200 spins?${lines(2)}`,
        `Choice A: a 1% chance of losing £1 000. Choice B: a 50% chance of losing £10. Work out the expected loss for each. Which would you choose, and why?${lines(3)}`,
        `There's a 70% chance of heavy rain during an outdoor football final. What would you decide, and what would you put in place? Think about probability and consequences.${lines(3)}`])}`,
    answers: answersPage(h, "Risky business", ["About 10 wins: £50 won, £60 paid, so about £10 lost", "30", "63 ÷ 150 = 0·42; about 168 times", "0·25; about 50", "A: £10; B: £5. A good answer weighs the consequence too: losing £1 000 may be unaffordable, so B is safer even though both are losses",
      "A reasoned decision weighing the high probability against the consequences (safety, the pitch, spectators), with a back-up plan"])
  }));

  /* ===================== Fourth level (S3): literacy ===================== */

  add("paper-reading-purpose", T4("reading-widely-and-developing-my-own-style"), "Reading with purpose", "A reading plan that fills gaps, a response justified by the text, and an experiment with another writer's style.", (who, h) => ({
    pupil: `${h.sheetHead("Reading with purpose", who)}
      ${box("What I've read, watched or listened to this term, and what's missing (a genre, a period, non-fiction, poetry…)", lines(2))}
      <div class="pp-cols">${box("Two new sources to fill the gap, and how I found them", lines(2))}${box("Why I trust those recommendations", lines(2))}</div>
      ${box("My response to one text: my opinion, with two short quotations that justify it", lines(4))}
      ${box("A writer's style I admire: one feature and its effect", lines(2))}
      ${box("My paragraph trying that feature, for my own audience", lines(5))}
      ${box("The choice I made on purpose, and why it suits my audience", lines(1))}`,
    answers: lookForPage(h, "Reading with purpose", ["Independent, regular choices that widen the range of reading, with sources found deliberately", "An opinion justified by relevant reference to the text, not just retelling",
      "A clear judgement of how well the text met their needs", "A style feature identified accurately and used deliberately in their own paragraph", "Choices of genre, form, structure and style explained in terms of the audience"])
  }));

  add("paper-chair-toolkit", T4("leading-and-sustaining-a-discussion"), "Chair's toolkit", "Prepare to chair a discussion, track who has contributed, and evaluate how it went and the spoken language used.", (who, h) => ({
    pupil: `${h.sheetHead("Chair's toolkit", who)}
      ${box("The question for discussion", lines(1))}
      <div class="pp-cols">${box("My opening (what's at stake, and the ground rules)", lines(3))}${box("Questions to bring in other views", lines(3))}</div>
      ${box("Who has spoken? (tally) and who still needs to be invited in", `<table class="pp-table"><tr><th>Name</th><th>Contributions</th><th>Name</th><th>Contributions</th></tr>${"<tr><td></td><td></td><td></td><td></td></tr>".repeat(3)}</table>`)}
      ${box("Summaries I gave during the discussion", lines(2))}
      ${box("When I was challenged: what was said, how I responded, and whether my view changed", lines(3))}
      ${box("A feature of spoken language someone used well, and its effect on the listeners", lines(2))}
      ${box("My register: how formal was I, and was it right for this group?", lines(1))}`,
    answers: lookForPage(h, "Chair's toolkit", ["Full participation with relevant ideas and convincing evidence", "Everyone given a chance to contribute; quieter voices invited in", "A positive response to challenge, with thinking adapted where appropriate",
      "Contributions explored, expanded, clarified, summarised or challenged", "Features of spoken language identified with their effect on the listener; a register sustained to suit the group"])
  }));

  const VOICE_HEAD = "We've looked carefully at the idea of a four-day week for senior pupils, with Fridays for independent study and work placements. The appeal is real: pupils would get more time for coursework, and some would gain experience of the workplace. But there are serious questions. Not every pupil has a quiet place to study at home, and not every family can supervise a teenager on a weekday. We'd also have to fit the same teaching into fewer days, which means longer days. So our position is that we'd only consider a trial, with a study space open in school every Friday, and we'd want to hear from families first.";
  const VOICE_PARENT = "Honestly, I think it's madness. I work full time, my partner works full time, and you're telling me my fifteen-year-old is going to sit at home every Friday and study? Come on. He'll be on his games console by nine o'clock. And what about the kids who need school the most, the ones who get a proper breakfast there and a bit of calm? They're the ones who'll lose out. Work placements sound lovely, but who's checking they're real? I'm all for giving young people responsibility, but this isn't the way.";
  add("paper-two-voices", T4("listening-comparing-texts-and-synthesising-notes"), "Two voices", "Notes on two spoken texts about a four-day school week, a comparison of purpose and style, an inference, and a synthesised briefing.", (who, h) => ({
    pupil: `${h.sheetHead("Two voices", who)}<p>Your adult will read two spoken texts about the same idea: a head teacher in an interview, and a parent on a radio phone-in. Listen once, then make notes the second time.</p>
      <table class="pp-table"><tr><th></th><th>Head teacher</th><th>Parent</th></tr>${["Purpose and audience", "Main points", "Style and language (with an example)"].map(r => `<tr><th>${r}</th><td style="height:${r === "Main points" ? 70 : 44}px"></td><td></td></tr>`).join("")}</table>
      ${box("Synthesis: where do they agree, where do they differ, and whose evidence is stronger?", lines(3))}
      ${box("What does the parent suggest, without saying it directly, about who the plan would suit?", lines(2))}
      ${box("A briefing for a parents' meeting that combines both views, in your own words", lines(5))}`,
    answers: `${h.brandHead("For the adult: Two voices", "Read each text aloud twice, the second in a more heated, informal voice.")}
      <p><b>A head teacher, in an interview</b></p><p class="pp-passage" style="font-size:12pt">${VOICE_HEAD}</p>
      <p><b>A parent, on a radio phone-in</b></p><p class="pp-passage" style="font-size:12pt">${VOICE_PARENT}</p>
      <ul class="ws-answers"><li><b>Purpose:</b> the head teacher informs and sets out a cautious position for families; the parent persuades listeners against the idea.</li>
        <li><b>Agree:</b> both worry about pupils without study space or supervision at home. <b>Differ:</b> the head teacher sees real benefits and would consider a trial; the parent rejects it.</li>
        <li><b>Style:</b> formal, balanced and conditional (\"we'd only consider…\") against informal, emotive and one-sided, with rhetorical questions (\"who's checking they're real?\").</li>
        <li><b>Inference:</b> that the plan would suit families with time and space at home, and widen the gap for pupils who rely on school.</li>
        <li><b>Look for:</b> notes in their own words, a synthesis by theme rather than by speaker, and a fair briefing.</li></ul>`
  }), { needsAdult: true });

  const SPEECH_CENTRE = "Fellow residents, for too long this town has been forgotten. Our young people have nowhere to go, our older people have nowhere to swim, and our old leisure centre has been crumbling for decades. Decades! Today I am asking you to back a new centre: a pool, a gym, a sports hall and a café, open seven days a week. It will cost £14 million, but think what it will save. Every pound spent on sport saves the health service four pounds, the experts say. Every child who learns to swim is a life that might be saved. Can we really put a price on that? Our neighbours in the next town built theirs five years ago, and they have never looked back. So vote for the leisure centre on Thursday. Vote for your health. Vote for your children. Vote for a town that is forgotten no more.";
  add("paper-weigh-speech", T4("evaluating-spoken-texts-persuasion-and-credibility"), "Weighing a speech", "Identify and evaluate the persuasive techniques in a councillor's speech, and judge the credibility of its claims.", (who, h) => ({
    pupil: `${h.sheetHead("Weighing a speech", who)}<p>Your adult will read a councillor's speech aloud, twice.</p>
      <table class="pp-table"><tr><th>Technique</th><th>Example</th><th>How effective for this audience? Why?</th></tr>${["Hyperbole", "Repetition", "Emotive language", "Statistic or expert claim", "Rhetorical question", "Comparison"].map(t => `<tr><td>${t}</td><td style="height:40px"></td><td></td></tr>`).join("")}</table>
      ${box("How is the speech structured, and how effective is its ending?", lines(2))}
      ${box("Credibility: which claims could be checked, which are vague, and what interest does the speaker have?", lines(3))}
      ${box("What important information is missing? What would you ask the councillor?", lines(2))}`,
    answers: `${h.brandHead("For the adult: Weighing a speech", "Read the speech aloud twice, like a rally speech.")}
      <p class="pp-passage">${SPEECH_CENTRE}</p>
      <ul class="ws-answers"><li><b>Hyperbole:</b> \"crumbling for decades\", \"never looked back\". <b>Repetition:</b> \"Decades!\", \"Vote for…\" three times. <b>Emotive:</b> \"forgotten\", \"a life that might be saved\".
        <b>Statistic or expert claim:</b> £14 million; \"saves the health service four pounds, the experts say\". <b>Rhetorical question:</b> \"Can we really put a price on that?\" <b>Comparison:</b> the next town.</li>
        <li><b>Structure:</b> a problem, the proposal, its benefits, then a call to action ending in a triple \"Vote for…\" that echoes the opening (\"forgotten\").</li>
        <li><b>Credibility:</b> a councillor backing their own proposal. The £14 million and the other town's centre can be checked; \"the experts say\" names no source, so its figure can't be trusted as it stands.</li>
        <li><b>Missing:</b> running costs, where the money comes from, what else would be cut, and where it would be built.</li></ul>
      <p>Look for evaluation, not just naming: how well each technique works on residents, with evidence.</p>`
  }), { needsAdult: true });

  add("paper-five-minute-talk", T4("presenting-with-confidence-sustaining-a-point-of-view"), "Five-minute talk", "Plan a talk that sustains a point of view: position, hook, three sections with evidence and links, conclusion, audience and delivery.", (who, h) => ({
    pupil: `${h.sheetHead("Five-minute talk", who)}
      <div class="pp-cols">${box("My position, in one sentence", lines(2))}${box("Audience, and how I'll adapt for them", lines(2))}</div>
      ${box("Hook (and how my conclusion will echo it)", lines(2))}
      ${[1, 2, 3].map(n => box(`Section ${n}: point, evidence, and a link back to my position`, lines(2))).join("")}
      ${box("Conclusion: sum up, return to the hook, and leave them with one thought", lines(2))}
      <div class="pp-cols">${box("Resources, and why they help", lines(2))}${box("Delivery: tick when rehearsed", tick(["timing", "pauses", "eye contact", "emphasis", "tone", "notes, not a script"]))}</div>
      <div class="pp-cols">${box("Feedback: one strength", lines(1))}${box("Feedback: one target", lines(1))}</div>`,
    answers: lookForPage(h, "Five-minute talk", ["Confidence, and a point of view sustained with relevant evidence throughout", "A clear, coherent structure with signposts and concluding statements",
      "An introduction and conclusion that interest and engage the audience", "Tone, vocabulary and non-verbal skills adapted to the audience", "Well-chosen resources that add to the talk"])
  }));

  const NOTIFY = ["We have become a nation of twitchers. Not the birdwatching kind, whose patience is legendary, but the kind who flinch at every buzz in a pocket. The average notification is trivial: a sale, a 'like', a reminder about something we had not forgotten. Yet each one exacts a toll. Attention, once fractured, is slow to mend; the thought we were holding drifts off like a balloon released by a careless child.",
    "It is tempting to blame the technology, and the companies who design it to be irresistible certainly deserve scrutiny. But the remedy lies, at least partly, in our own hands. Silence is a setting. We can choose it. The question is whether we still have the discipline to do so, or whether, like the twitchers, we have trained ourselves to wait for the next small, insistent call."];
  add("paper-annotate-it", T4("reading-complex-texts-annotating-and-interrogating"), "Annotate it", "Annotate an opinion column: main claim, tone shifts, vocabulary from roots and context, imagery, summaries and questions.", (who, h) => ({
    pupil: `${h.sheetHead("Annotate it", who)}<p>Annotate the column in the margins: circle unfamiliar words, underline the main claim, mark where the tone changes, and write questions.</p>
      <div style="display:grid;grid-template-columns:1fr 34mm;gap:8px">${NOTIFY.map(p => `<p class="pp-passage" style="font-size:12.5pt;margin:0 0 6px">${p}</p><div class="pp-draw" style="height:auto"></div>`).join("")}</div>
      ${qs([`"Twitchers" has two meanings here. What are they, and why does the writer use the word?${lines(2)}`,
        `Work out from roots and context: exacts a toll ${blank(9)} fractured ${blank(9)} scrutiny ${blank(9)} remedy ${blank(9)}`,
        `Explain the simile in the first paragraph and its effect.${lines(2)}`,
        `How does the tone change in the second paragraph? Quote to support your answer.${lines(2)}`,
        `Sum up each paragraph in five words or fewer.${lines(2)}`])}`,
    answers: answersPage(h, "Annotate it", ["Birdwatchers, famous for patience, and people who twitch nervously at every alert: the pun mocks us by contrast", "costs us something; broken; close examination; a cure or solution",
      "The thought \"drifts off like a balloon released by a careless child\": once let go it can't be got back, it was lost carelessly, and it's slightly childish", "From mocking and amused to more serious and balanced: it admits companies \"deserve scrutiny\", then challenges the reader (\"Silence is a setting. We can choose it.\")",
      "1: Notifications break our attention. 2: We can choose silence"], "Look for annotations that show active questioning, not just highlighting.")
  }));

  const LIB_A = "Council report summary (Kirkbank, 2026): Kirkbank Library opened on Sundays as a one-year trial. Sunday visits averaged 180 a week, compared with 410 on a typical Saturday. Opening on Sundays cost £950 a week in staff and heating. Most Sunday visitors were families with young children and students. Officers recommend continuing Sunday opening from 11:00 to 15:00 only, which would cut the cost to about £600 a week.";
  const LIB_B = "Local newspaper: Sunday opening at Kirkbank Library has been a hit with families, with nearly 200 visitors a week. Mum of two Priya Shah said: \"It's the only day we're all free. The kids love the story sessions.\" But with the council facing a budget gap, the future of the trial is uncertain.";
  const LIB_C = "Resident's blog: I walked past the library at 4pm last Sunday and it was practically empty. Why are we paying to heat a building nobody uses? The council should put the money into fixing the roads instead.";
  add("paper-three-sources", T4("synthesising-information-from-different-sources"), "Three sources", "Sort essential information from three sources about a library's Sunday opening, synthesise by theme, and handle disagreement.", (who, h) => ({
    pupil: `${h.sheetHead("Three sources", who)}<p>Question: should Kirkbank Library keep opening on Sundays?</p>
      ${[["A", LIB_A], ["B", LIB_B], ["C", LIB_C]].map(([k, t]) => `<p class="pp-passage" style="font-size:12pt"><b>Source ${k}.</b> ${t}</p>`).join("")}
      <table class="pp-table"><tr><th>Theme</th><th>What the sources say (A, B, C)</th></tr>${["How many people use it", "Who uses it", "The cost", "Options"].map(t => `<tr><td>${t}</td><td style="height:34px"></td></tr>`).join("")}</table>
      ${box("Where the sources disagree, which do you trust more, and why?", lines(2))}
      ${box("Summary in your own words: each sentence should draw on at least two sources", lines(4))}`,
    answers: lookForPage(h, "Three sources", ["Use: A 180 a week on average (official count); B \"nearly 200\" (rounded up); C one visit late on one Sunday (not reliable as evidence of use)",
      "Who: families with young children and students (A and B)", "Cost: £950 a week, or about £600 with shorter hours (A); a budget gap (B); C suggests roads instead",
      "Trust: A is most reliable for figures (official, a year's data); B is fair but selective; C is one observation at 4pm, an hour after the shorter hours A proposes would close",
      "A synthesis by theme, in their own words, that notes the shorter-hours option as a possible middle way"])
  }));

  const MIST = ["The mist came down without warning. One moment the ridge stretched ahead of us, a knife-edge of grey rock against a pale sky; the next, the world had shrunk to a circle of wet stones and the boots of the person in front. Sound changed first. The wind, which had been roaring, seemed to hold its breath, and every footstep rang out, loud and lonely.",
    "We stopped. Nobody said what we were all thinking.",
    "I had climbed this hill a dozen times. I knew its moods, or believed I did. But a hill in mist is a stranger, and strangers owe you nothing. The path, so obvious an hour before, split and split again into sheep tracks that led nowhere in particular. Our leader took out the compass, turned it in her hands, and frowned at it as if it had told her a joke she did not find funny."];
  add("paper-close-depth", T4("close-reading-detailed-analysis-and-evaluation"), "Close reading in depth", "A passage about a hill walk in mist, with understanding, analysis of word choice, imagery and sentence structure, and evaluation.", (who, h) => ({
    pupil: `${h.sheetHead("Close reading in depth", who)}
      <div class="pp-passage" style="font-size:12.5pt">${MIST.map(p => `<p style="margin:0 0 6px">${p}</p>`).join("")}</div>
      ${qs([`<i>Understanding.</i> In your own words, explain two ways the walkers' situation changes in the first paragraph.${lines(2)}`,
        `<i>Analysis.</i> Explore the connotations of "a knife-edge of grey rock".${lines(1)}`,
        `<i>Analysis.</i> "seemed to hold its breath": name the technique and analyse its effect.${lines(1)}`,
        `<i>Analysis.</i> How does the sentence structure of the second paragraph add to the tension?${lines(1)}`,
        `<i>Analysis.</i> "a hill in mist is a stranger, and strangers owe you nothing": what does this suggest about the writer's attitude?${lines(1)}`,
        `<i>Analysis.</i> What does the final simile suggest about the leader?${lines(1)}`,
        `<i>Evaluation.</i> How effectively does the writer create a sense of danger? Refer to two techniques.${lines(2)}`])}`,
    answers: answersPage(h, "Close reading in depth", ["They can no longer see far ahead (only the stones and the boots in front); the noise of the wind stops and their own steps sound loud",
      "Sharp, narrow and dangerous: one slip could hurt you; \"grey\" is cold and bleak", "Personification: an eerie, unnatural stillness, as if the hill is waiting, which builds suspense",
      "Two very short sentences: an abrupt stop, and the unspoken fear hangs in the silence", "Humble and wary: the familiar hill has become unknowable and won't help them, so the writer's confidence has gone",
      "She's puzzled and uneasy: the compass isn't giving a clear answer, though she tries to stay calm; the dry humour masks the danger", "A judgement with evidence, such as the shrinking world, the sudden silence, the short sentences, or the paths that lead nowhere"],
      "Strong answers quote, explore connotations, and explain the effect on the reader.")
  }));

  const SLANT_A = "<b>Council invests £14m in town's future.</b> Kirkbank's future looks brighter after councillors voted last night to build a state-of-the-art leisure centre. The £14 million centre, with a pool, gym and café, is due to open in 2028. The council leader said: \"This is a once-in-a-generation investment in our young people.\" A local swimming club coach welcomed the news: \"Our members have waited years for this.\"";
  const SLANT_B = "<b>Council gambles £14m as libraries face cuts.</b> Councillors last night voted to gamble £14 million on a new leisure centre, just weeks after warning that two branch libraries may close. An opposition councillor called the decision \"reckless\". The council has not published how much the centre will cost to run each year. One resident, who asked not to be named, said: \"They've got money for a swimming pool but not for books?\"";
  add("paper-spot-slant", T4("bias-persuasion-and-credibility-in-what-i-read"), "Spot the slant", "Two news reports of the same council vote: headlines, loaded words, whose voices are heard, what's left out, and credibility.", (who, h) => ({
    pupil: `${h.sheetHead("Spot the slant", who)}
      <p class="pp-passage" style="font-size:12.5pt">A: ${SLANT_A}</p><p class="pp-passage" style="font-size:12.5pt">B: ${SLANT_B}</p>
      <table class="pp-table"><tr><th></th><th>Report A</th><th>Report B</th></tr>${["The headline's verb and its effect", "Loaded words", "Whose voices are quoted", "What it leaves out", "Its slant"].map(r => `<tr><th>${r}</th><td style="height:34px"></td><td></td></tr>`).join("")}</table>
      ${box("Facts both reports agree on", lines(1))}
      ${box("How credible is the anonymous resident in B? And the council leader in A?", lines(2))}
      ${box("Your informed view: what would you need to know to decide whether this was a good decision?", lines(3))}`,
    answers: answersPage(h, "Spot the slant", ["A: \"invests\" (positive, sensible). B: \"gambles\" (risky, irresponsible)", "A: brighter, state-of-the-art, once-in-a-generation. B: gamble, reckless, cuts",
      "A: the council leader and a swimming coach, both in favour. B: an opposition councillor and an anonymous resident, both against", "A leaves out the library warning and running costs. B leaves out what the centre offers and who supports it",
      "Both agree: a £14 million leisure centre was approved by councillors last night", "Anonymous: can't be checked, and chosen to make a point. The leader: has an interest in praising the decision. Neither is neutral",
      "A view that recognises both slants and names what's needed: running costs, funding, the library decision and the evidence of need"])
  }));

  add("paper-critical-planner", T4("critical-response-to-literature-structure-theme-and-style"), "Critical response planner", "For any text: trace the theme through key moments, evaluate structure and style with terminology, and plan a critical paragraph.", (who, h) => ({
    pupil: `${h.sheetHead("Critical response planner", who)}
      <div class="pp-cols">${box("Text and writer", lines(1))}${box("The theme, in one sentence", lines(1))}</div>
      <table class="pp-table"><tr><th>Key moment</th><th>Quotation</th><th>How it develops the theme</th></tr>${"<tr><td style=\"height:48px\"></td><td></td><td></td></tr>".repeat(3)}</table>
      <div class="pp-cols">${box("A structural choice (flashback, twist, ending…) and how effective it is", lines(3))}${box("A choice of style (voice, imagery, dialogue…) and its effect, with terminology", lines(3))}</div>
      ${box("How the theme relates to my own or others' experiences", lines(2))}
      ${box("A critical paragraph: point, evidence, analysis, evaluation, link to the theme", lines(6))}`,
    answers: lookForPage(h, "Critical response planner", ["A theme stated as an idea and traced through the text, not a plot summary", "Evaluative comments on structure, characterisation or setting, with relevant reference to the text",
      "Style and genre features identified with detailed reference and correct terminology (for example, foreshadowing, juxtaposition, first-person narration)", "A personal evaluation of effectiveness, linked to the writer's purpose",
      "A paragraph that analyses and evaluates rather than retells"])
  }));

  const SCIENCE = "In are science experiment we tested weather the temprature of water effects how quickly sugar disolves. We used a seperate beaker for each temprature and kept the amount of sugar the same, which made it a fair test. Are hypothosis was that the sugar would disolve faster in hotter water, and the results supported it. Next time we will measure more accuratly and repeat each test three times to make our evidence more reliable, and we should of recorded the time in seconds rather then minutes.";
  add("paper-spelling-log", T4("independent-spelling-accuracy"), "My spelling log", "Proofread a science report for spelling, sort errors by type with a strategy for each, and pin down easily confused pairs.", (who, h) => ({
    pupil: `${h.sheetHead("My spelling log", who)}
      <p class="pp-passage" style="font-size:12.5pt">${SCIENCE}</p>
      ${qs([`Proofread the report in a separate pass for spelling only. Underline every mistake. How many did you find? ${blank(3)}`])}
      <table class="pp-table"><tr><th>I wrote</th><th>Correct</th><th>Type of error</th><th>Strategy to fix it</th></tr>${"<tr><td></td><td></td><td></td><td></td></tr>".repeat(5)}</table>
      <p class="pp-bank"><b>Types:</b> homophone · double letter · suffix rule · unstressed vowel · specialist word · grammar (should of)</p>
      ${qs([`Write a sentence that shows the meaning of each: affect / effect ${lines(1)} practice / practise ${lines(1)} principal / principle ${lines(1)}`,
        `Look back at your own recent writing. Add three of your own errors to the log above, with strategies.`], 2)}`,
    answers: answersPage(h, "My spelling log", ["13: are → our (twice), weather → whether, temprature → temperature (twice), effects → affects, disolves → dissolves, seperate → separate, hypothosis → hypothesis, disolve → dissolve, accuratly → accurately, should of → should have, then → than",
      "Types: homophones (our, whether, affects, than), specialist words (temperature, hypothesis), double letters (dissolve), unstressed vowels (separate), suffix rule (accurately), grammar (should have)",
      "For example: affect is usually the verb, effect the noun; practice is the noun and practise the verb (in UK English); a principal is a head or main, a principle is a rule or belief", "The pupil's own errors, each with a matching strategy"])
  }));

  add("paper-punctuation-effect", T4("sentences-and-punctuation-for-effect"), "Punctuation for effect", "Semicolons, colons and dashes, a complex list, minor sentences, and revising a flat paragraph with deliberate choices.", (who, h) => ({
    pupil: `${h.sheetHead("Punctuation for effect", who)}
      ${qs([`Add a semicolon: "The rain stopped the match continued" ${lines(1)}`,
        `Use semicolons in this list: "We visited Perth, Scotland, Perth, Australia and Perth, Ontario" ${lines(1)}`,
        `Add a dash for a sharp turn: "She opened the box and found nothing" ${lines(1)}`,
        `Add a colon: "There was only one problem the door was locked" ${lines(1)}`,
        `Revise this flat paragraph. Use at least one minor sentence, one long complex sentence, and one dash or semicolon.<br><i>"We walked into the old house. It was dark and it was cold and it smelled of damp. We heard a noise upstairs. We decided to leave very quickly."</i>${lines(5)}`,
        `Explain the effect of two of your choices in question 5.${lines(3)}`,
        `Write a paragraph about a place you know, with a topic sentence and a linking phrase that signposts a turn in your line of thought (however, by contrast, even so).${lines(4)}`])}`,
    answers: answersPage(h, "Punctuation for effect", ["The rain stopped; the match continued.", "We visited Perth, Scotland; Perth, Australia; and Perth, Ontario.", "She opened the box – and found nothing.", "There was only one problem: the door was locked.",
      "For example: Darkness. As we stepped inside, the cold wrapped round us and the smell of damp rose from the boards; somewhere upstairs, something moved. We didn't wait to find out what.",
      "Effects explained: a minor sentence for impact, a long sentence building atmosphere, a semicolon linking cause and dread, a short sentence for decision", "A clear topic sentence and a signposted turn, with accurate punctuation"])
  }));

  add("paper-edit-editor", T4("independent-editing-and-justifying-layout"), "Edit like an editor", "Edit a draft of your own for structure, language and accuracy with a change log, then design and justify two layouts.", (who, h) => ({
    pupil: `${h.sheetHead("Edit like an editor", who)}<p>Use a draft of your own (at least 300 words).</p>
      <table class="pp-table"><tr><th>Level</th><th>What I changed</th><th>Why it's better</th></tr>${["Structure: order, paragraphs, what to cut or add", "Structure", "Language: precise words, varied sentences, no padding", "Language", "Accuracy: spelling, punctuation, grammar"].map(r => `<tr><td>${r}</td><td style="height:38px"></td><td></td></tr>`).join("")}</table>
      ${box("Read it once as your reader would. Does it meet its purpose at first reading? What still gets in the way?", lines(2))}
      <div class="pp-cols">${box("Sketch it as a web page", `<div class="pp-draw"></div>`)}${box("Sketch it as a printed leaflet", `<div class="pp-draw"></div>`)}</div>
      ${box("Justify two layout choices by their impact on the reader", lines(3))}`,
    answers: lookForPage(h, "Edit like an editor", ["Independent editing at structure level, not only corrections", "Improvements to content, language and structure, each with a reason",
      "A final check for clarity at first reading", "Layout features chosen for each medium (for example links and short sections online; headings and white space in print)", "Choices justified by their impact on the reader"])
  }));

  const HOLYROOD = "The Scottish Parliament first met in 1999, nearly three hundred years after the previous Parliament of Scotland was adjourned in 1707. Since 2004 it has met in its building at Holyrood in Edinburgh. There are 129 Members of the Scottish Parliament (MSPs). Each voter has two votes: one for a constituency MSP and one for a list of candidates for their region, a system intended to make the number of seats each party wins closer to its share of the vote.";
  add("paper-sources-well", T4("responsible-use-of-sources-referencing-and-synthesising"), "Using sources well", "Paraphrase, quote and summarise a source, spot plagiarism, write a reference, and plan a report organised by argument.", (who, h) => ({
    pupil: `${h.sheetHead("Using sources well", who)}
      <p class="pp-passage" style="font-size:12.5pt">${HOLYROOD}</p>
      <p class="hint">An example source for practice: "How the Scottish Parliament works", a civics website, published 2024.</p>
      ${qs([`Which student used the source responsibly? Write P (plagiarised), Q (quoted correctly) or O (own words) for each.<br>
          a) The Scottish Parliament first met in 1999, nearly three hundred years after the previous Parliament of Scotland was adjourned. ${blank(2)}<br>
          b) According to the source, the voting system is "intended to make the number of seats each party wins closer to its share of the vote". ${blank(2)}<br>
          c) Scotland had no parliament of its own from 1707 until 1999, when a new one opened. ${blank(2)}`,
        `Put the last sentence of the source into your own words.${lines(2)}`,
        `Summarise the whole source in one sentence.${lines(1)}`,
        `Write a reference for this source, including the date you accessed it.${lines(1)}`,
        `You use an AI chatbot or a search summary to find a fact. What should you do before you use it in your report, and why?${lines(2)}`])}
      <div class="pp-cols">${box("Report plan, organised by argument: introduction", lines(1))}${box("Argument 1, with sources", lines(1))}${box("Argument 2, with sources", lines(1))}${box("Conclusion", lines(1))}</div>`,
    answers: answersPage(h, "Using sources well", ["a) P (copied without quotation marks or credit)  b) Q  c) O (own words; still needs a reference)",
      "For example: each voter chooses a local MSP and also votes for a party's regional list, which helps match a party's seats to its votes", "For example: Scotland's Parliament returned in 1999 and has 129 MSPs elected by two votes each",
      "For example: \"How the Scottish Parliament works\", civics website, 2024, accessed (today's date). A real reference would add the author or organisation and web address",
      "Check it against an original, reliable source (such as the Parliament's own website), because summaries and chatbots can be wrong or out of date, and cite that source, not the tool"])
  }));

  add("paper-report-planner", T4("writing-reports-information-with-evidence"), "Report planner", "Plan a report on a real issue: purpose and reader, sections with headings, topic sentences and evidence, and an objective tone.", (who, h) => ({
    pupil: `${h.sheetHead("Report planner", who)}
      <div class="pp-cols">${box("Issue (in my school or community)", lines(1))}${box("Purpose and reader", lines(1))}</div>
      ${box("Title and introduction: what the report covers and why it matters", lines(2))}
      <table class="pp-table"><tr><th>Heading</th><th>Topic sentence</th><th>Evidence (data, quotation, example) and source</th></tr>${"<tr><td style=\"height:46px\"></td><td></td><td></td></tr>".repeat(3)}</table>
      ${box("Synthesis: where do different sources or views agree or conflict?", lines(2))}
      ${box("Conclusion and recommendations", lines(2))}
      ${box("Objective tone: three phrases I'll use, and two I'll avoid", lines(2))}`,
    answers: lookForPage(h, "Report planner", ["A style and format well suited to purpose and reader, with the features of a report", "Information and explanation supported by substantiating evidence",
      "Ideas from different sources synthesised, not listed", "A clear structure signposted with headings, topic sentences and linking phrases", "A consistently objective tone"])
  }));

  add("paper-weigh-it-up", T4("discursive-and-argumentative-essays"), "Weigh it up", "Plan a discursive essay: the debate, alternating arguments with evidence, linking phrases, and a conclusion that weighs and judges.", (who, h) => ({
    pupil: `${h.sheetHead("Weigh it up", who)}
      ${box("The issue, as a question", lines(1))}
      ${box("Introduction: why it matters, and the two sides", lines(2))}
      <table class="pp-table"><tr><th></th><th>Argument</th><th>Evidence</th><th>Linking phrase</th></tr>${["For", "Against", "For", "Against"].map(s => `<tr><th>${s}</th><td style="height:44px"></td><td></td><td></td></tr>`).join("")}</table>
      <p class="pp-bank"><b>Linking phrases:</b> Furthermore · However · On the other hand · Admittedly…, yet · Nevertheless · Consequently</p>
      ${box("Which side is stronger, and why? (Weigh it; don't just repeat the points.)", lines(3))}
      ${box("Conclusion: my justified judgement", lines(3))}
      ${box("Language I'll use for effect, and where", lines(1))}`,
    answers: lookForPage(h, "Weigh it up", ["A point of view presented or sustained with essential detail and supporting evidence", "A clear line of thought, with effective linking phrases and topic sentences",
      "An effective introduction that sets out the debate", "A conclusion that weighs the arguments and reaches a justified judgement", "Language used deliberately to create effects or influence the reader"])
  }));

  add("paper-looking-back", T4("reflective-personal-writing"), "Looking back", "Plan reflective writing around a turning point: before and after, the moment in slow motion, and reflection that goes beyond a simple lesson.", (who, h) => ({
    pupil: `${h.sheetHead("Looking back", who)}
      ${box("The turning point, in one sentence", lines(1))}
      <div class="pp-cols">${box("Before: who I was, what I thought", lines(3))}${box("After: what changed, and how I know", lines(3))}</div>
      ${box("The moment in slow motion: what I saw, heard and felt, second by second", lines(4))}
      ${box("Changing feelings: three words for how I felt, in order, and what caused each change", lines(2))}
      ${box("Reflection that goes deeper than \"I learned a lesson\": what I understand now that I didn't then", lines(3))}
      ${box("My opening: start in the moment", lines(4))}`,
    answers: lookForPage(h, "Looking back", ["Events recounted convincingly, with a clear context and setting", "Feelings and reactions conveyed as they change with the circumstances",
      "Reflection with a sense of involvement and genuine insight, not a stock moral", "Language, style and tone that engage the reader", "A structure that moves purposefully between narrating and reflecting"])
  }));

  add("paper-story-craft", T4("creative-writing-mood-dialogue-and-narrative-structure"), "Story craft", "Plan a story around a changing relationship: genre conventions, structure and narrative device, mood, and dialogue with subtext.", (who, h) => ({
    pupil: `${h.sheetHead("Story craft", who)}
      <div class="pp-cols">${box("Genre, and three conventions I'll use", lines(2))}${box("The relationship, and how it changes", lines(2))}</div>
      ${box("Structure: where I'll start (in the middle? a flashback? a change of viewpoint?) and why", lines(2))}
      ${box("Mood and atmosphere: setting, weather, pace and sentence length", lines(2))}
      ${box("Dialogue with subtext: what each character says, and what they really mean", `<table class="pp-table"><tr><th>Says</th><th>Means</th></tr>${"<tr><td></td><td></td></tr>".repeat(3)}</table>`)}
      ${box("A scene with dialogue (set out correctly)", lines(7))}`,
    answers: lookForPage(h, "Story craft", ["Conventions of the chosen genre used effectively", "An appropriate mood or atmosphere created and sustained", "Convincing relationships, actions and dialogue, with subtext",
      "Narrative structure and devices used to engage the reader and achieve particular effects", "Dialogue punctuated and set out correctly"])
  }));

  /* ===================== Quick drills =====================
     Short one-page drills for a tutoring session, in the way Sara's tutoring sheets work: a strip
     that says it is a quick drill, a rule or word box where one helps, then two or three short tasks
     that practise one thing. Every word and sentence is PopSpell's own. Each print picks a fresh mix
     from the drill's pool, so the same drill can be done again next week, and the answers page
     always matches the sheet it came with. */

  const drillStrip = (level, mins = 10) => `<p class="qd-strip"><b>Quick drill</b><span>${level} level</span><span>About ${mins} minutes</span><span>Done ☐</span></p>`;
  const drillHead = (h, title, who, level, mins) => `${h.sheetHead(title, who)}${drillStrip(level, mins)}`;
  const task = (n, text) => `<p class="qd-task"><span class="qd-n">${n}</span> ${text}</p>`;
  const cells = (arr, cls = "") => `<span class="qd-cells ${cls}">${arr.map(c => `<span class="qd-cell${c === "" ? " qd-gap" : ""}">${c}</span>`).join("")}</span>`;
  const soundBoxes = n => `<span class="qd-cells">${"<span class=\"qd-cell qd-gap\"></span>".repeat(n)}</span>`;
  const pickN = (arr, n) => shuffle(arr).slice(0, n);
  const ALPHABET = "abcdefghijklmnopqrstuvwxyz";

  // ---------- Early level ----------

  add("paper-drill-missing-letters", "lesson-early-letter-sounds-and-blending-to-read", "Quick drill: missing letters",
    "Fill the gaps in runs of the alphabet, small letters then capitals, and say each letter's sound. A fresh mix every print.", (who, h) => {
      const run = upper => {
        const start = rand(ALPHABET.length - 5), letters = [...ALPHABET.slice(start, start + 5)].map(c => upper ? c.toUpperCase() : c);
        const gaps = pickN([1, 2, 3, 4], 2);
        return { show: letters.map((c, i) => gaps.includes(i) ? "" : c), all: letters };
      };
      const rows = [false, false, false, true, true, true].map(run);
      const around = pickN([...ALPHABET.slice(1, 25)], 4);
      return {
        pupil: `${drillHead(h, "Missing letters", who, "Early")}
        ${task(1, "Write the missing letters. Say the sound of each letter as you go.")}
        <div class="qd-rows">${rows.map(r => `<div class="qd-row">${cells(r.show)}</div>`).join("")}</div>
        ${task(2, "Write the letter that comes before and the letter that comes after.")}
        <div class="qd-rows qd-two">${around.map(c => `<div class="qd-row">${cells(["", c, ""])}</div>`).join("")}</div>`,
        answers: answersPage(h, "Missing letters", rows.map(r => r.all.join(" ")).concat(around.map(c => {
          const i = ALPHABET.indexOf(c); return `${ALPHABET[i - 1]} ${c} ${ALPHABET[i + 1]}`;
        })), "Rows 1 to 6 are task 1; the last four are task 2. Listen for the sound as well as the letter name.")
      };
    });

  add("paper-drill-different-one", "lesson-early-reading-tricky-words", "Quick drill: circle the different one",
    "Look along each row and circle the one that is not the same: letters that look alike (b and d, p and q) and words that are easy to mix up (was and saw).", (who, h) => {
      const PAIRS = [["b", "d"], ["d", "b"], ["p", "q"], ["q", "p"], ["m", "n"], ["n", "u"], ["h", "n"], ["f", "t"], ["i", "j"],
        ["was", "saw"], ["on", "no"], ["it", "in"], ["my", "by"], ["the", "he"], ["pat", "tap"], ["dog", "bog"], ["and", "an"], ["big", "dig"], ["top", "pot"], ["of", "off"]];
      const rows = pickN(PAIRS, 8).map(([same, odd]) => { const at = rand(5); return { items: Array.from({ length: 5 }, (_, i) => i === at ? odd : same), at, odd }; });
      return {
        pupil: `${drillHead(h, "Circle the different one", who, "Early")}
        ${task(1, "Look along each row. Four are the same. Circle the one that is different.")}
        <ol class="qd-odd">${rows.map(r => `<li>${r.items.map(x => `<span>${x}</span>`).join("")}</li>`).join("")}</ol>
        ${task(2, "Pick two of the different ones. Write each one carefully.")}${ruled(h, 1)}`,
        answers: answersPage(h, "Circle the different one", rows.map(r => `<b>${r.odd}</b> (number ${r.at + 1} along)`),
          "If a pupil circles the wrong one, ask them to point to each one and say it aloud: b and d mix-ups usually show up here.")
      };
    });

  add("paper-drill-sh-ch-th", "lesson-early-two-letters-one-sound-sh-ch-and-th", "Quick drill: sh, ch and th",
    "Two letters, one sound: finish words with sh, ch or th from a clue, then put each sound of a word in its own box.", (who, h) => {
      const CLUES = [["a boat", "", "sh", "ip"], ["you sit on it", "", "ch", "air"], ["it swims in the sea", "fi", "sh", ""], ["the opposite of thick", "", "th", "in"],
        ["a baby hen", "", "ch", "ick"], ["you buy things in it", "", "sh", "op"], ["one, two, ...", "", "th", "ree"], ["you wash in it", "ba", "th", ""],
        ["a lot", "mu", "ch", ""], ["you eat your dinner from it", "di", "sh", ""], ["it is below your mouth", "", "ch", "in"], ["you do this to a door", "", "sh", "ut"]]
        .map(([clue, before, gap, after]) => ({ clue, before, gap, after }));
      const clues = pickN(CLUES, 5);
      const BOX = [["shop", 3], ["chin", 3], ["moth", 3], ["fish", 3], ["chip", 3], ["path", 3], ["shed", 3], ["much", 3], ["thick", 3], ["rush", 3], ["chat", 3], ["with", 3]];
      const boxes = pickN(BOX, 4);
      return {
        pupil: `${drillHead(h, "sh, ch and th", who, "Early")}
        <div class="pp-box qd-rule"><b>Two letters, one sound</b><p class="qd-big">sh &nbsp; ch &nbsp; th</p></div>
        ${task(1, "Read the clue. Write <b>sh</b>, <b>ch</b> or <b>th</b> to finish the word.")}
        <ol class="qd-list">${clues.map(c => `<li>${c.clue}: <span class="qd-word">${c.before}${blank(2.2)}${c.after}</span></li>`).join("")}</ol>
        ${task(2, "Say the word. Write one sound in each box. Two letters that make one sound go in one box.")}
        <div class="qd-rows qd-two">${boxes.map(([w, n]) => `<div class="qd-row"><span class="qd-say">${w}</span>${soundBoxes(n)}</div>`).join("")}</div>`,
        answers: answersPage(h, "sh, ch and th", clues.map(c => `${c.before}<b>${c.gap}</b>${c.after}`).concat(boxes.map(([w]) => {
          const parts = w.match(/sh|ch|th|ck|[a-z]/g); return `${w}: ${parts.map(p => `[${p}]`).join(" ")}`;
        })), "The first answers are task 1, then the sound boxes for task 2.")
      };
    });

  add("paper-drill-tiny-story", "lesson-early-writing-a-sentence", "Quick drill: read, draw and find",
    "Read a three-sentence story, draw it, then find and circle the little words that come up again and again.", (who, h) => {
      const STORIES = [
        ["The cat sat on a mat.", "A dog ran to the cat.", "The cat ran up to the top of a tree."],
        ["Sam had a red hat.", "The wind got the hat.", "Sam ran and got the hat back."],
        ["I can see a big ship.", "It is on the sea.", "I wish I was on the ship."],
        ["Mum got a box.", "In the box was a pup.", "The pup was for me!"],
        ["We went to the shop.", "I got a bun and a jam pot.", "The bun was the best."]];
      const story = pick(STORIES), text = story.join(" ").toLowerCase();
      const look = ["the", "a", "to", "was", "i", "and", "is", "on", "we"].filter(w => new RegExp(`\\b${w}\\b`).test(text)).slice(0, 3);
      const count = w => (text.match(new RegExp(`\\b${w}\\b`, "g")) || []).length;
      return {
        pupil: `${drillHead(h, "Read, draw and find", who, "Early")}
        ${task(1, "Read the story to your adult.")}
        <div class="pp-passage qd-story">${story.map(s => `<p>${s}</p>`).join("")}</div>
        ${task(2, "Draw the story.")}<div class="pp-draw"></div>
        ${task(3, `Find these words in the story and circle them: <b class="qd-look">${look.map(w => w === "i" ? "I" : w).join(" &nbsp; ")}</b>`)}
        ${task(4, "Copy one sentence.")}${ruled(h, 1)}`,
        answers: answersPage(h, "Read, draw and find", look.map(w => `<b>${w === "i" ? "I" : w}</b>: ${count(w)} time${count(w) > 1 ? "s" : ""} (count "The" at the start of a sentence too)`),
          "Look for: reading the story in order, a drawing that shows what happened, and a copied sentence with a capital letter, finger spaces and a full stop.")
      };
    });

  // ---------- First level ----------

  add("paper-drill-word-box", "lesson-first-common-words-and-spelling-strategies", "Quick drill: words from the word box",
    "Ten sentences, each missing one common tricky word: choose it from the word box and spell it right. A fresh mix every print.", (who, h) => {
      const SENT = [["said", "\"Come and play,\" ___ Mia."], ["were", "We ___ late for the bus."], ["there", "Is ___ any milk left?"], ["because", "I put my coat on ___ it was cold."],
        ["could", "She ___ not reach the top shelf."], ["would", "___ you like a drink?"], ["friend", "My best ___ lives next door."], ["people", "Lots of ___ came to the party."],
        ["once", "___ upon a time, there was a king."], ["again", "Can we play that game ___?"], ["does", "Where ___ your gran live?"], ["water", "Plants need sun and ___."],
        ["school", "We walk to ___ every morning."], ["many", "How ___ sweets are in the jar?"], ["laugh", "Funny jokes make me ___."], ["who", "___ ate the last biscuit?"],
        ["were", "The shops ___ shut on Sunday."], ["any", "Have you got ___ pens?"], ["they", "The birds sing when ___ wake up."], ["come", "Please ___ in and sit down."]];
      const used = new Set(), pickd = shuffle(SENT).filter(([w]) => used.has(w) ? false : (used.add(w), true)).slice(0, 10);
      const fill = s => s.replace("___", blank(5.5));
      return {
        pupil: `${drillHead(h, "Words from the word box", who, "First")}
        <div class="pp-box qd-rule"><b>Word box</b><p class="qd-bank">${shuffle(pickd.map(([w]) => w)).join(" &nbsp; · &nbsp; ")}</p></div>
        ${task(1, "Choose a word from the box to finish each sentence. Use each word once.")}
        <ol class="qd-list">${pickd.map(([, s]) => `<li>${fill(s)}</li>`).join("")}</ol>
        ${task(2, "Pick two words from the box. Write a sentence of your own with each.")}${ruled(h, 2)}`,
        answers: answersPage(h, "Words from the word box", pickd.map(([w, s]) => s.replace("___", `<b>${w}</b>`)),
          "A capital letter is right where the word starts the sentence. Spelling counts: the word is copied from the box.")
      };
    });

  add("paper-drill-vowel-teams", "lesson-first-vowel-teams-ai-ee-oa-igh", "Quick drill: ai, ee, oa and igh",
    "Sort words by their vowel team, then use a clue to add the missing team. A fresh mix every print.", (who, h) => {
      const TEAMS = { ai: ["rain", "tail", "snail", "paint", "wait", "train"], ee: ["tree", "feet", "sleep", "green", "sheep", "seed"],
        oa: ["boat", "coat", "road", "goat", "soap", "toast"], igh: ["night", "light", "high", "right", "fight", "bright"] };
      const sort = shuffle(Object.entries(TEAMS).flatMap(([t, ws]) => pickN(ws, 2).map(w => [w, t])));
      const CLUES = [["it falls from clouds", "r", "ai", "n"], ["you have two of them on your legs", "f", "ee", "t"], ["it floats on water", "b", "oa", "t"],
        ["the sun gives us this", "l", "igh", "t"], ["a dog wags it", "t", "ai", "l"], ["you do this in bed", "sl", "ee", "p"], ["you wash with it", "s", "oa", "p"],
        ["the opposite of day", "n", "igh", "t"], ["the colour of grass", "gr", "ee", "n"], ["a farm animal with a beard", "g", "oa", "t"], ["it runs on a track", "tr", "ai", "n"]];
      const clues = pickN(CLUES, 6);
      return {
        pupil: `${drillHead(h, "ai, ee, oa and igh", who, "First")}
        ${task(1, "Read each word. Write it in the right column.")}
        <p class="qd-bank">${sort.map(([w]) => w).join(" &nbsp; · &nbsp; ")}</p>
        <table class="pp-table qd-sort"><thead><tr>${Object.keys(TEAMS).map(t => `<th>${t}</th>`).join("")}</tr></thead>
          <tbody>${"<tr><td></td><td></td><td></td><td></td></tr>".repeat(2)}</tbody></table>
        ${task(2, "Read the clue. Write the missing letters: <b>ai</b>, <b>ee</b>, <b>oa</b> or <b>igh</b>.")}
        <ol class="qd-list">${clues.map(([c, a, , z]) => `<li>${c}: <span class="qd-word">${a}${blank(2.4)}${z}</span></li>`).join("")}</ol>`,
        answers: answersPage(h, "ai, ee, oa and igh", Object.keys(TEAMS).map(t => `<b>${t}</b>: ${sort.filter(([, x]) => x === t).map(([w]) => w).join(", ")}`)
          .concat(clues.map(([, a, t, z]) => `${a}<b>${t}</b>${z}`)), "The first four lines are the columns for task 1; then the words for task 2.")
      };
    });

  add("paper-drill-magic-e", "lesson-first-silent-e-a-e-i-e-o-e-u-e", "Quick drill: add an e",
    "Add a silent e to change a word (cap to cape), read both, then choose the right word for a clue.", (who, h) => {
      const PAIRS = [["kit", "kite"], ["hop", "hope"], ["cub", "cube"], ["tap", "tape"], ["pin", "pine"], ["rod", "rode"], ["man", "mane"],
        ["tub", "tube"], ["hat", "hate"], ["not", "note"], ["cut", "cute"], ["fin", "fine"], ["rip", "ripe"], ["can", "cane"], ["us", "use"]];
      const adds = pickN(PAIRS, 6);
      const CLUES = [["you fly it on a windy day", "kit", "kite"], ["a little message", "not", "note"], ["a lion has one round its neck", "man", "mane"],
        ["a baby bear or lion", "cub", "cube"], ["fruit that is ready to eat", "rip", "ripe"], ["water comes out of it", "tap", "tape"],
        ["you wear it on your head", "hat", "hate"], ["a box shape with six square sides", "cub", "cube"], ["you have a bath in it", "tub", "tube"], ["a tall tree with needles", "pin", "pine"]];
      const seen = new Set(), clues = shuffle(CLUES).filter(([, a]) => seen.has(a) ? false : (seen.add(a), true)).slice(0, 5)
        .map(([c, a, b, right = ["a baby bear or lion", "water comes out of it", "you wear it on your head", "you have a bath in it"].includes(c) ? a : b]) => ({ c, opts: shuffle([a, b]), right }));
      return {
        pupil: `${drillHead(h, "Add an e", who, "First")}
        <div class="pp-box qd-rule"><b>Silent e</b><p>An <b>e</b> on the end is silent, but it makes the vowel say its name: c<b>a</b>p → c<b>a</b>p<b>e</b>.</p></div>
        ${task(1, "Read the word. Add an <b>e</b> and write the new word. Read both words.")}
        <div class="qd-rows qd-two">${adds.map(([a]) => `<div class="qd-row"><span class="qd-say">${a}</span> → ${blank(5)}</div>`).join("")}</div>
        ${task(2, "Read the clue. Circle the right word.")}
        <ol class="qd-list">${clues.map(c => `<li>${c.c}: <span class="qd-pick">${c.opts.join("</span> <span class=\"qd-pick\">")}</span></li>`).join("")}</ol>`,
        answers: answersPage(h, "Add an e", adds.map(([a, b]) => `${a} → <b>${b}</b>`).concat(clues.map(c => `${c.c}: <b>${c.right}</b>`)),
          "Listen for the vowel changing from its short sound to its name.")
      };
    });

  add("paper-drill-joining-words", "lesson-first-joining-sentences-and-but-because-so", "Quick drill: and, but, because, so",
    "Join two short sentences with the right joining word, then write one of your own.", (who, h) => {
      const PAIRS = [["It was raining", "we took an umbrella", "so"], ["I like apples", "I don't like pears", "but"], ["We went to the park", "we played on the swings", "and"],
        ["The baby cried", "she was hungry", "because"], ["I was tired", "I went to bed early", "so"], ["Tom ran fast", "he still missed the bus", "but"],
        ["I put on my coat", "it was cold outside", "because"], ["We had soup", "then we had ice cream", "and"], ["The road was icy", "Dad drove slowly", "so"],
        ["I wanted to play", "it was time for tea", "but"], ["The dog barked", "it heard a noise", "because"], ["She picked up her bag", "she ran to school", "and"]];
      const rows = shuffle(["and", "but", "because", "so"].flatMap(j => pickN(PAIRS.filter(p => p[2] === j), 2)));
      return {
        pupil: `${drillHead(h, "and, but, because, so", who, "First")}
        <div class="pp-box qd-rule"><b>Joining words</b><p><b>and</b> adds more &nbsp; · &nbsp; <b>but</b> something different &nbsp; · &nbsp; <b>because</b> gives a reason &nbsp; · &nbsp; <b>so</b> says what happened next</p></div>
        ${task(1, "Write the best joining word in each gap.")}
        <ol class="qd-list">${rows.map(([a, b]) => `<li>${a} ${blank(5)} ${b}.</li>`).join("")}</ol>
        ${task(2, "Finish these with your own idea.")}
        <p class="qd-finish">I was happy because ${blank(16)}</p><p class="qd-finish">I wanted to go out, but ${blank(14)}</p>`,
        answers: answersPage(h, "and, but, because, so", rows.map(([a, b, j]) => `${a} <b>${j}</b> ${b}.`),
          "Task 2: any ending that gives a reason after because, and something different after but.")
      };
    });

  add("paper-drill-end-marks", "lesson-first-full-stops-question-marks-and-exclamation-marks", "Quick drill: sentence endings",
    "Choose a full stop, question mark or exclamation mark for each sentence, then put capital letters and full stops into three sentences.", (who, h) => {
      const S = [["Where is my bag", "?"], ["I had toast for breakfast", "."], ["Watch out", "!"], ["What time is it", "?"], ["The cat is asleep", "."], ["Help", "!"],
        ["Can I have a turn", "?"], ["We went to the beach", "."], ["Ouch, that hurt", "!"], ["Do you like pizza", "?"], ["My sister is seven", "."], ["Who is at the door", "?"],
        ["Look at that huge spider", "!"], ["It is my birthday today", "."]];
      const rows = pickN(S, 8);
      const FIX = [["my dog is called max", "My dog is called Max."], ["on saturday we went to the zoo", "On Saturday we went to the zoo."], ["amy and i like to read", "Amy and I like to read."],
        ["we live in glasgow", "We live in Glasgow."], ["tom has a new bike", "Tom has a new bike."]];
      const fix = pickN(FIX, 3);
      return {
        pupil: `${drillHead(h, "Sentence endings", who, "First")}
        <div class="pp-box qd-rule"><b>Sentence endings</b><p><b>.</b> tells you something &nbsp; · &nbsp; <b>?</b> asks something &nbsp; · &nbsp; <b>!</b> shows a strong feeling or a warning</p></div>
        ${task(1, "Put <b>.</b> <b>?</b> or <b>!</b> in the box.")}
        <ol class="qd-list qd-cols2">${rows.map(([s]) => `<li>${s}<span class="qd-cell qd-gap qd-mark"></span></li>`).join("")}</ol>
        ${task(2, "Write each sentence again with capital letters and a full stop.")}
        ${fix.map(([s]) => `<p class="qd-copy">${s}</p>${ruled(h, 1)}`).join("")}`,
        answers: answersPage(h, "Sentence endings", rows.map(([s, m]) => `${s}<b>${m}</b>`).concat(fix.map(([, s]) => s)),
          "In task 1 an exclamation mark is fine for a sentence said with strong feeling, if the pupil can say why.")
      };
    });

  add("paper-drill-past-tense", "lesson-first-past-tense-and-checking-my-writing", "Quick drill: yesterday I…",
    "Write verbs in the past tense, using the -ed rules, then match words that change in their own way (go, went).", (who, h) => {
      const ED = [["play", "played"], ["walk", "walked"], ["smile", "smiled"], ["clap", "clapped"],
        ["carry", "carried"], ["help", "helped"], ["skip", "skipped"], ["like", "liked"], ["tidy", "tidied"], ["shout", "shouted"]];
      const ed = pickN(ED, 8);
      const ODD = [["go", "went"], ["see", "saw"], ["eat", "ate"], ["run", "ran"], ["have", "had"], ["come", "came"], ["sit", "sat"], ["make", "made"]];
      const odd = pickN(ODD, 5), shown = shuffle(odd.map(([, b]) => b));
      return {
        pupil: `${drillHead(h, "Yesterday I…", who, "First")}
        <div class="pp-box qd-rule"><b>Adding -ed</b><p>Most words: add <b>ed</b> (jump → jumped). Ends in e: add <b>d</b> (bake → baked).
          Short vowel and one last letter: double it (hop → hopped). Ends in a consonant then y: y becomes <b>ied</b> (cry → cried).</p></div>
        ${task(1, "Write each word as if it happened yesterday.")}
        <div class="qd-rows qd-two">${ed.map(([a]) => `<div class="qd-row"><span class="qd-say">${a}</span> → ${blank(5.5)}</div>`).join("")}</div>
        ${task(2, "These words change in their own way. Draw a line to match each one.")}
        <div class="qd-match">${odd.map(([a], i) => `<span>${a}</span><span></span><span>${shown[i]}</span>`).join("")}</div>`,
        answers: answersPage(h, "Yesterday I…", ed.map(([a, b]) => `${a} → <b>${b}</b>`).concat(odd.map(([a, b]) => `${a} → <b>${b}</b>`)),
          "Mistakes here usually show which rule to practise: doubling (hoped / hopped) or y to ied.")
      };
    });

  add("paper-drill-quick-read", "lesson-first-answering-questions-about-a-text", "Quick drill: read and answer",
    "A short text with its key words in a box, then questions to find the answers in the text and one to think about.", (who, h) => {
      const TEXTS = [
        { title: "The lost kitten", key: ["kitten", "shed", "noise", "torch", "milk"], text: "Ava heard a small noise coming from the shed. She took a torch and looked inside. Behind a pile of old pots was a tiny grey kitten. It was shaking. Ava gave it a saucer of milk, and soon it began to purr.",
          qs: [["Where did the noise come from?", "the shed"], ["What did Ava take with her?", "a torch"], ["What colour was the kitten?", "grey"], ["What did Ava give it?", "a saucer of milk"]],
          think: ["How do you know the kitten felt better at the end?", "It began to purr (and stopped shaking)."] },
        { title: "Sports day", key: ["race", "sack", "fell", "cheered", "medal"], text: "It was sports day at school. Leo was in the sack race. Halfway down the track he fell over, but he got back up and kept hopping. He came last, but everyone cheered. His teacher gave him a medal for not giving up.",
          qs: [["Which race was Leo in?", "the sack race"], ["What happened halfway?", "he fell over"], ["Where did Leo come?", "last"], ["Why did he get a medal?", "for not giving up"]],
          think: ["Why do you think everyone cheered?", "Because he kept going after he fell (any sensible reason)."] },
        { title: "The snow day", key: ["snow", "window", "sledge", "hill", "cocoa"], text: "When Isla woke up, the world outside her window was white. Snow had fallen all night. She found her sledge in the garage and ran to the hill behind her house. After hours of sledging, her hands were frozen, so Gran made her a mug of hot cocoa.",
          qs: [["What did Isla see from her window?", "snow / everything was white"], ["Where was her sledge?", "in the garage"], ["Where did she go sledging?", "the hill behind her house"], ["Who made the cocoa?", "Gran"]],
          think: ["Why did Gran make her hot cocoa?", "Her hands were frozen / she was cold."] }];
      const t = pick(TEXTS);
      return {
        pupil: `${drillHead(h, "Read and answer", who, "First", 15)}
        <div class="pp-box qd-rule"><b>Key words: read these first</b><p class="qd-bank">${t.key.join(" &nbsp; · &nbsp; ")}</p></div>
        ${task(1, `Read “${t.title}”.`)}<div class="pp-passage">${t.text}</div>
        ${task(2, "Find the answers in the text.")}
        <ol class="qd-list">${t.qs.map(([q]) => `<li>${q}<br>${blank(18)}</li>`).join("")}</ol>
        ${task(3, t.think[0])}${lines(2)}`,
        answers: answersPage(h, `Read and answer: ${t.title}`, t.qs.map(([q, a]) => `${q} <b>${a}</b>`).concat([`${t.think[0]} <b>${t.think[1]}</b>`]),
          "Short answers are fine for task 2. For task 3, look for a reason that comes from the text.")
      };
    });

  // ---------- Second level ----------

  add("paper-drill-plurals-ing", "lesson-second-spelling-rules-ing-plurals-and-endings", "Quick drill: plurals and -ing",
    "Make plurals with the s, es, ies and ves rules, then add -ing with the doubling and drop-the-e rules. A fresh mix every print.", (who, h) => {
      const PL = [["cat", "cats"], ["bus", "buses"], ["box", "boxes"], ["church", "churches"], ["wish", "wishes"], ["baby", "babies"], ["city", "cities"], ["day", "days"],
        ["leaf", "leaves"], ["knife", "knives"], ["fox", "foxes"], ["party", "parties"], ["toy", "toys"], ["wolf", "wolves"], ["glass", "glasses"], ["lorry", "lorries"]];
      const ING = [["read", "reading"], ["run", "running"], ["ride", "riding"], ["jump", "jumping"], ["shop", "shopping"], ["smile", "smiling"],
        ["play", "playing"], ["write", "writing"], ["sit", "sitting"], ["cook", "cooking"]];
      const pl = pickN(PL, 8), ing = pickN(ING, 8);
      return {
        pupil: `${drillHead(h, "Plurals and -ing", who, "Second")}
        <div class="pp-cols">
          <div class="pp-box qd-rule"><b>More than one</b><p>Most words add <b>s</b>. After s, x, ch, sh add <b>es</b>. Consonant + y: change y to <b>ies</b>. Most f or fe endings: <b>ves</b>. Vowel + y: just add s.</p></div>
          <div class="pp-box qd-rule"><b>Adding -ing</b><p>Short vowel and one last consonant: double it (swim → swimming). Ends in e: drop the e (make → making). Otherwise just add <b>ing</b>.</p></div></div>
        ${task(1, "Write the plural.")}
        <div class="qd-rows qd-two">${pl.map(([a]) => `<div class="qd-row"><span class="qd-say">${a}</span> → ${blank(6)}</div>`).join("")}</div>
        ${task(2, "Add <b>ing</b>.")}
        <div class="qd-rows qd-two">${ing.map(([a]) => `<div class="qd-row"><span class="qd-say">${a}</span> → ${blank(6)}</div>`).join("")}</div>
        ${task(3, "Write one sentence using a plural and an -ing word from this sheet.")}${lines(2)}`,
        answers: answersPage(h, "Plurals and -ing", pl.map(([a, b]) => `${a} → <b>${b}</b>`).concat(ing.map(([a, b]) => `${a} → <b>${b}</b>`)),
          "The first eight are task 1. Ask which rule each one used: knowing the rule matters more than the one word.")
      };
    });

  add("paper-drill-prefixes", "lesson-england-years-3-and-4-word-list-roots-prefixes-and-suffixes", "Quick drill: un, dis, re, mis and pre",
    "Learn what five prefixes mean, write the prefix that fits each meaning, then circle the prefix in longer words.", (who, h) => {
      const P = [["not happy", "un", "happy"], ["not kind", "un", "kind"], ["do again", "re", "do"], ["not agree", "dis", "agree"], ["spell wrongly", "mis", "spell"],
        ["heat before", "pre", "heat"], ["fill again", "re", "fill"], ["not honest", "dis", "honest"], ["not lucky", "un", "lucky"], ["behave badly", "mis", "behave"],
        ["not appear (vanish)", "dis", "appear"], ["view before", "pre", "view"], ["build again", "re", "build"], ["not lock", "un", "lock"], ["understand wrongly", "mis", "understand"]];
      const rows = pickN(P, 8);
      const CIRCLE = ["unfair", "rewrite", "disobey", "misread", "prepay", "untidy", "replay", "dislike", "mistake", "preschool"];
      const circ = pickN(CIRCLE, 6);
      return {
        pupil: `${drillHead(h, "un, dis, re, mis and pre", who, "Second")}
        <div class="pp-box qd-rule"><b>Prefixes go at the start of a word and change its meaning</b>
          <p><b>un</b> and <b>dis</b> = not &nbsp; · &nbsp; <b>re</b> = again &nbsp; · &nbsp; <b>mis</b> = wrongly or badly &nbsp; · &nbsp; <b>pre</b> = before</p></div>
        ${task(1, "Write the prefix that gives the meaning. Then write the whole word.")}
        <table class="pp-table qd-prefix"><thead><tr><th>Meaning</th><th>Prefix</th><th>Word</th><th>Whole word</th></tr></thead>
          <tbody>${rows.map(([m, , w]) => `<tr><td>${m}</td><td></td><td>${w}</td><td></td></tr>`).join("")}</tbody></table>
        ${task(2, "Circle the prefix in each word.")}
        <p class="qd-bank">${circ.join(" &nbsp; · &nbsp; ")}</p>
        ${task(3, "Write a sentence that uses two of your whole words.")}${lines(3)}`,
        answers: answersPage(h, "un, dis, re, mis and pre", rows.map(([m, p, w]) => `${m}: <b>${p}</b> → ${p}${w}`)
          .concat([`Circle: ${circ.map(w => { const p = ["pre", "dis", "mis", "un", "re"].find(x => w.startsWith(x)); return `<b>${p}</b>${w.slice(p.length)}`; }).join(", ")}`]),
          "The spelling of the root word never changes: dis + satisfied, mis + spell (two s's).")
      };
    });

  add("paper-drill-syllables", "lesson-second-reading-fluently-with-pace-and-expression", "Quick drill: chop it into syllables",
    "Clap and split longer words into syllables with a line, count the beats, then sort words by how many syllables they have.", (who, h) => {
      const W = [["rabbit", "rab/bit"], ["sandwich", "sand/wich"], ["tomato", "to/ma/to"], ["elephant", "el/e/phant"], ["umbrella", "um/brel/la"], ["computer", "com/pu/ter"],
        ["helicopter", "hel/i/cop/ter"], ["fantastic", "fan/tas/tic"], ["dinosaur", "di/no/saur"], ["kitten", "kit/ten"], ["calculator", "cal/cu/la/tor"], ["banana", "ba/na/na"],
        ["hospital", "hos/pi/tal"], ["caterpillar", "cat/er/pil/lar"], ["pencil", "pen/cil"], ["remember", "re/mem/ber"], ["alligator", "al/li/ga/tor"]];
      const split = pickN(W, 8), rest = shuffle(W.filter(w => !split.includes(w))).slice(0, 8);
      const beats = w => w[1].split("/").length;
      return {
        pupil: `${drillHead(h, "Chop it into syllables", who, "Second")}
        <div class="pp-box qd-rule"><b>Syllables</b><p>A syllable is one beat in a word. Clap it, and every syllable has a vowel sound: but/ter/fly has 3.</p></div>
        ${task(1, "Clap each word. Write it with a line between the syllables, then the number of beats.")}
        <div class="qd-rows qd-two">${split.map(([w]) => `<div class="qd-row"><span class="qd-say">${w}</span> ${blank(7.5)} <span class="qd-cell qd-gap"></span></div>`).join("")}</div>
        ${task(2, "Sort these words by their number of syllables.")}
        <p class="qd-bank">${rest.map(([w]) => w).join(" &nbsp; · &nbsp; ")}</p>
        <table class="pp-table qd-sort"><thead><tr><th>2 syllables</th><th>3 syllables</th><th>4 syllables</th></tr></thead><tbody>${"<tr><td></td><td></td><td></td></tr>".repeat(3)}</tbody></table>`,
        answers: answersPage(h, "Chop it into syllables", split.map(w => `${w[1]} <b>(${beats(w)})</b>`)
          .concat([2, 3, 4].map(n => `<b>${n} syllables</b>: ${rest.filter(w => beats(w) === n).map(w => w[0]).join(", ") || "none this time"}`)),
          "Where to split can vary a little (ele/phant); the number of beats is what to check.")
      };
    });

  add("paper-drill-apostrophes", "lesson-second-commas-speech-marks-and-apostrophes", "Quick drill: apostrophes",
    "Shorten words with an apostrophe (do not, don't), then use an apostrophe to show who something belongs to.", (who, h) => {
      const SHORT = [["I am", "I'm"], ["cannot", "can't"], ["it is", "it's"], ["we are", "we're"], ["they have", "they've"], ["did not", "didn't"],
        ["she will", "she'll"], ["you are", "you're"], ["is not", "isn't"], ["I would", "I'd"], ["could not", "couldn't"], ["we have", "we've"], ["he is", "he's"]];
      const short = pickN(SHORT, 8);
      const OWN = [["the bike belonging to Sam", "Sam's bike"], ["the ball belonging to the dog", "the dog's ball"], ["the coat belonging to my mum", "my mum's coat"],
        ["the nest belonging to the bird", "the bird's nest"], ["the house belonging to Gran", "Gran's house"], ["the tail belonging to the cat", "the cat's tail"], ["the book belonging to Leo", "Leo's book"]];
      const own = pickN(OWN, 5);
      return {
        pupil: `${drillHead(h, "Apostrophes", who, "Second")}
        <div class="pp-cols">
          <div class="pp-box qd-rule"><b>Shortening</b><p>The apostrophe goes where letters are missed out: do n<b>o</b>t → don<b>'</b>t.</p></div>
          <div class="pp-box qd-rule"><b>Belonging</b><p>Add <b>'s</b> to the owner: the bike of Sam → Sam<b>'s</b> bike.</p></div></div>
        ${task(1, "Write the short form.")}
        <div class="qd-rows qd-two">${short.map(([a]) => `<div class="qd-row"><span class="qd-say">${a}</span> → ${blank(5.5)}</div>`).join("")}</div>
        ${task(2, "Write it a shorter way, using an apostrophe.")}
        <ol class="qd-list">${own.map(([a]) => `<li>${a} → ${blank(9)}</li>`).join("")}</ol>
        ${task(3, "Write a sentence with one short form and one belonging apostrophe.")}${lines(2)}`,
        answers: answersPage(h, "Apostrophes", short.map(([a, b]) => `${a} → <b>${b}</b>`).concat(own.map(([a, b]) => `${a} → <b>${b}</b>`)),
          "Watch for it's: it only has an apostrophe when it means it is or it has.")
      };
    });

  add("paper-drill-build-sentences", "lesson-second-varying-sentences-and-using-paragraphs", "Quick drill: build a better sentence",
    "Put jumbled words in order to make a sentence, then improve plain sentences with describing words and a when or where opener.", (who, h) => {
      const JUMBLE = ["The old fox crept quietly into the farmyard.", "After lunch, we walked to the river.", "My little brother hid under the stairs.",
        "Suddenly, the lights went out.", "A huge wave crashed onto the rocks.", "Every morning, the baker opens his shop.", "The children laughed at the silly clown.",
        "Last night, a storm blew our fence down."];
      const jum = pickN(JUMBLE, 4).map(s => ({ s, tiles: shuffle(s.replace(/[.,]/g, "").split(" ")) }));
      const PLAIN = ["The dog ran.", "A car stopped.", "The girl smiled.", "The door opened.", "A bird sang.", "The boy shouted."];
      const plain = pickN(PLAIN, 3);
      return {
        pupil: `${drillHead(h, "Build a better sentence", who, "Second")}
        ${task(1, "Put the words in order to make a sentence. Remember the capital letter, commas and full stop.")}
        ${jum.map(j => `<p class="qd-tiles">${j.tiles.map(t => `<span>${t}</span>`).join("")}</p>${lines(1)}`).join("")}
        ${task(2, "Make each sentence better: add a describing word and start with when or where it happened.")}
        <p class="qd-example">The cat slept. → <i>In the warm kitchen, the fat cat slept.</i></p>
        ${plain.map(s => `<p class="qd-copy">${s}</p>${lines(1)}`).join("")}`,
        answers: answersPage(h, "Build a better sentence", jum.map(j => j.s),
          "Some jumbles can go another way that still makes sense (moving the opener to the end): accept it if the punctuation fits. Task 2: look for an adjective, a when or where opener, and a comma after it.")
      };
    });
  /* ===================== Quick drills: secondary maths (Years 7 to 11) =====================
     The same one-page shape as the quick drills above (strip, a box of what to remember, short numbered
     tasks), for the maths that England's Years 7 to 9 (key stage 3) and Years 10 and 11 (GCSE)
     cover, and the Third and Fourth level lessons that match. Every print is a fresh set of numbers,
     and the answers page gives each answer by task and letter (1a, 1b …) so marking is quick. */

  const mdHead = (h, title, who, years, mins) => `${h.sheetHead(title, who)}<p class="qd-strip"><b>Quick drill</b><span>Maths · ${years}</span><span>About ${mins} minutes</span><span>Done ☐</span></p>`;
  const mdR = (lo, hi) => lo + rand(hi - lo + 1);
  const mdNZ = (lo, hi) => { for (;;) { const v = mdR(lo, hi); if (v) return v; } };
  const mdM = n => (n < 0 ? `−${-n}` : `${n}`);
  const mdB = n => (n < 0 ? `(−${-n})` : `${n}`);
  const mdGcd = (a, b) => (b ? mdGcd(b, a % b) : Math.abs(a));
  const mdSup = n => String(n).replace(/-/g, "⁻").replace(/\d/g, d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
  const mdD = (x, p = 2) => String(Math.round(x * 10 ** p) / 10 ** p).replace("-", "−");
  // A fraction in simplest form, as a mixed number when it is bigger than 1
  const mdFrac = (n, d, mixed = true) => {
    if (d < 0) { n = -n; d = -d; }
    const g = mdGcd(n, d) || 1; n /= g; d /= g;
    if (d === 1) return mdM(n);
    const sign = n < 0 ? "−" : "", a = Math.abs(n);
    return mixed && a > d ? `${sign}${Math.floor(a / d)} ${a % d}/${d}` : `${sign}${a}/${d}`;
  };
  // An expression from [coefficient, letter] terms, in order: mdX([3, "x"], [-2, ""]) is 3x − 2
  const mdX = (...terms) => {
    const t = terms.filter(([k]) => k !== 0);
    if (!t.length) return "0";
    return t.map(([k, v], i) => { const mag = Math.abs(k) === 1 && v ? v : `${Math.abs(k)}${v}`; return i ? `${k < 0 ? " − " : " + "}${mag}` : (k < 0 ? `−${mag}` : mag); }).join("");
  };
  const mdRule = (title, html) => `<div class="pp-box qd-rule"><b>${title}</b>${html}</div>`;
  // n items from a maker, no two the same question
  const mdMany = (n, maker) => { const out = [], seen = new Set(); for (let i = 0; out.length < n && i < 400; i++) { const it = maker(); if (it && !seen.has(it[0])) { seen.add(it[0]); out.push(it); } } return out; };
  const LETTERS = "abcdefghijklmnop";

  // A drill: build() gives { rule, tasks: [{ text, items: [[question, answer]], cols, work, w }], note }
  const mdDrill = (id, lesson, name, detail, years, mins, build) => add(id, lesson, `Quick drill: ${name}`, detail, (who, h) => {
    const { rule = "", tasks, note = "" } = build(), title = name[0].toUpperCase() + name.slice(1);
    // A sum gets "= ____"; a question or instruction gets the space after it; w: 0 is no space (the pupil writes on the question)
    const space = (t, q) => (t.w === 0 ? "" : `${/[?.:]$/.test(q.trim()) ? " " : " = "}${blank(t.w || 4)}`);
    const item = t => ([q]) => `<li>${q}${t.work ? `<span class="md-work" style="height:${t.work * 7}mm"></span>` : space(t, q)}</li>`;
    return {
      pupil: `${mdHead(h, title, who, years, mins)}${rule}
        ${tasks.map((t, i) => `${task(i + 1, t.text)}<ol class="qd-list md-list${t.cols === 1 ? "" : " qd-cols2"}" type="a">${t.items.map(item(t)).join("")}</ol>`).join("")}`,
      answers: answersPage(h, title, tasks.flatMap((t, i) => t.items.map(([, a], j) => `<b>${i + 1}${LETTERS[j]}</b> &nbsp;${a}`)), note)
        .replace('class="ws-answers"', 'class="ws-answers md-answers"')
    };
  });
  const Y79 = "Years 7 to 9", Y1011 = "Years 10 and 11 (GCSE)";

  // ---------- Years 7 to 9 (key stage 3; Third and Fourth level) ----------

  mdDrill("paper-drill-ks3-negatives", "lesson-third-negative-numbers-in-calculations", "negative numbers",
    "Add, subtract, multiply and divide with negative numbers, put numbers in order, and solve temperature problems.", Y79, 10, () => {
      const calc = mdMany(10, () => {
        const a = mdNZ(-12, 12), b = mdNZ(-9, 9), k = rand(4);
        if (k === 0) return [`${mdM(a)} + ${mdB(b)}`, mdM(a + b)];
        if (k === 1) return [`${mdM(a)} − ${mdB(b)}`, mdM(a - b)];
        if (k === 2) return [`${mdM(a)} × ${mdB(b)}`, mdM(a * b)];
        return [`${mdM(a * b)} ÷ ${mdB(b)}`, mdM(a)];
      });
      const sets = Array.from({ length: 2 }, () => { const s = new Set(); while (s.size < 5) s.add(mdR(-15, 15)); return [...s]; });
      const temps = mdMany(2, () => { const lo = mdR(-12, -2), hi = mdR(1, 14); return [`At night it was ${mdM(lo)}°C. By midday it was ${hi}°C. How many degrees did it rise?`, `${hi - lo}°C`]; });
      return {
        rule: mdRule("Remember", `<p>Taking away a negative is the same as adding: 5 − (−3) = 5 + 3. When you multiply or divide, two signs the same give a positive answer; two different signs give a negative.</p>`),
        tasks: [{ text: "Work these out.", items: calc, w: 3.5 },
          { text: "Write each set of numbers in order, smallest first.", cols: 1, items: sets.map(s => [shuffle(s).map(mdM).join(", &nbsp;"), s.slice().sort((p, q) => p - q).map(mdM).join(", ")]), w: 14 },
          { text: "Answer these.", cols: 1, items: temps, w: 4 }]
      };
    });

  mdDrill("paper-drill-ks3-order-of-operations", "lesson-fourth-multi-step-problems-and-the-order-of-operations", "order of operations",
    "Brackets, powers, then × and ÷, then + and −: work out mixed calculations, and put brackets in to make a sum true.", Y79, 10, () => {
      const calc = mdMany(10, () => {
        const a = mdR(2, 12), b = mdR(2, 9), c = mdR(2, 6), k = rand(6);
        return [[`${a} + ${b} × ${c}`, a + b * c], [`(${a} + ${b}) × ${c}`, (a + b) * c], [`${a * c} ÷ ${c} − ${b}`, a - b], [`${a} + ${b}²`, a + b * b],
          [`${b * c} − ${b} × ${c} + ${a}`, a], [`(${a + b} − ${b})²`, a * a]][k].map(String);
      }).map(([q, v]) => [q, mdM(Number(v))]);
      const fix = mdMany(3, () => { const a = mdR(2, 9), b = mdR(2, 9), c = mdR(2, 6); return [`${a} + ${b} × ${c} = ${(a + b) * c}`, `(${a} + ${b}) × ${c} = ${(a + b) * c}`]; });
      return {
        rule: mdRule("The order", `<p><b>B</b>rackets → <b>I</b>ndices (powers and roots) → <b>D</b>ivision and <b>M</b>ultiplication, left to right → <b>A</b>ddition and <b>S</b>ubtraction, left to right.</p>`),
        tasks: [{ text: "Work these out. Do them in the right order.", items: calc, w: 3.5 },
          { text: "Put one pair of brackets in each calculation to make it true.", cols: 1, items: fix, w: 0 }],
        note: "Task 2: the brackets go round the addition."
      };
    });

  mdDrill("paper-drill-ks3-fractions", "lesson-fourth-calculating-with-fractions-and-mixed-numbers", "fractions: the four operations",
    "Add, subtract, multiply and divide fractions and mixed numbers, and find fractions of amounts, with answers in simplest form.", Y79, 15, () => {
      const pf = () => { const d = mdR(2, 9), n = mdR(1, d - 1); return mdGcd(n, d) === 1 ? [n, d] : [1, d]; };
      const addSub = mdMany(4, () => { const [a, b] = pf(), [c, d] = pf(), plus = rand(2); if (b === d && !plus && a <= c) return null;
        const n = plus ? a * d + c * b : a * d - c * b; if (n <= 0) return null; return [`${a}/${b} ${plus ? "+" : "−"} ${c}/${d}`, mdFrac(n, b * d)]; });
      const mulDiv = mdMany(4, () => { const [a, b] = pf(), [c, d] = pf(), times = rand(2); return times ? [`${a}/${b} × ${c}/${d}`, mdFrac(a * c, b * d)] : [`${a}/${b} ÷ ${c}/${d}`, mdFrac(a * d, b * c)]; });
      const mixed = mdMany(2, () => { const w = mdR(1, 3), [a, b] = pf(), v = mdR(2, 4); return [`${w} ${a}/${b} × ${v}`, mdFrac((w * b + a) * v, b)]; });
      const of = mdMany(4, () => { const [a, b] = pf(), amt = b * mdR(2, 12); return [`${a}/${b} of ${amt}`, String(amt / b * a)]; });
      return {
        rule: mdRule("Remember", `<p><b>+ and −</b>: make the denominators the same first. <b>×</b>: multiply the tops and the bottoms. <b>÷</b>: flip the second fraction and multiply. Change mixed numbers to improper fractions before × or ÷.</p>`),
        tasks: [{ text: "Add or subtract.", items: addSub }, { text: "Multiply or divide.", items: mulDiv.concat(mixed) }, { text: "Find these amounts.", items: of, w: 3 }]
      };
    });

  mdDrill("paper-drill-ks3-percentages", "lesson-third-fractions-decimals-and-percentages-in-real-life", "percentages without a calculator",
    "Find percentages of amounts by building from 10% and 1%, change between fractions, decimals and percentages, and increase or decrease.", Y79, 15, () => {
      const pc = mdMany(6, () => { const p = pick([10, 20, 5, 15, 25, 30, 75, 1, 2.5, 35, 60]), a = pick([40, 60, 80, 120, 160, 240, 300, 360, 420, 500]); const v = p * a / 100; return Number.isInteger(v * 10) ? [`${p}% of £${a}`, `£${mdD(v)}`] : null; });
      const F = [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 10], [7, 10], [1, 8], [3, 8], [1, 20], [9, 20], [3, 25]];
      const conv = mdMany(4, () => { const [n, d] = pick(F), k = rand(3), dec = n / d, p = n * 100 / d;
        return k === 0 ? [`${n}/${d} as a decimal`, String(dec)] : k === 1 ? [`${p}% as a fraction (simplest form)`, `${n}/${d}`] : [`${dec} as a percentage`, `${p}%`]; });
      const change = mdMany(4, () => { const p = pick([10, 20, 25, 5, 15, 30]), a = pick([20, 40, 60, 80, 120, 200, 360]), up = rand(2), v = a * (100 + (up ? p : -p)) / 100;
        return [`${up ? "Increase" : "Decrease"} £${a} by ${p}%`, `£${mdD(v)}`]; });
      return {
        rule: mdRule("Build it up", `<p>10% = ÷ 10 &nbsp;·&nbsp; 1% = ÷ 100 &nbsp;·&nbsp; 5% = half of 10% &nbsp;·&nbsp; 50% = ÷ 2 &nbsp;·&nbsp; 25% = ÷ 4. So 35% = 10% + 10% + 10% + 5%.</p>`),
        tasks: [{ text: "Work out.", items: pc }, { text: "Change these.", items: conv }, { text: "Find the new amount.", items: change }]
      };
    });

  mdDrill("paper-drill-ks3-ratio", "lesson-third-proportion-and-ratio", "ratio",
    "Simplify ratios, share amounts in a ratio, and scale recipes up and down.", Y79, 10, () => {
      const simp = mdMany(4, () => { const a = mdR(1, 6), b = mdR(1, 7), m = mdR(2, 8); if (a === b || mdGcd(a, b) !== 1) return null; return [`${a * m} : ${b * m}`, `${a} : ${b}`]; });
      const share = mdMany(4, () => { const a = mdR(1, 5), b = mdR(1, 5), p = mdR(2, 15) * 5; if (a === b) return null; return [`Share £${(a + b) * p} in the ratio ${a} : ${b}.`, `£${a * p} and £${b * p}`]; });
      const rec = mdMany(2, () => { const s = pick([2, 4, 6]), w = pick([3, 8, 9, 12]), g = pick([150, 200, 300, 240, 120]); const n = g / s * w; return Number.isInteger(n) && w !== s ? [`A recipe for ${s} people uses ${g} g of flour. How much for ${w} people?`, `${n} g`] : null; });
      return {
        rule: mdRule("Remember", `<p>To share in a ratio, add the parts, find what one part is worth, then multiply. £40 in 3 : 1 → 4 parts → £10 a part → £30 and £10.</p>`),
        tasks: [{ text: "Write each ratio in its simplest form.", items: simp, w: 3 }, { text: "Share these amounts.", cols: 1, items: share, w: 8 }, { text: "Solve.", cols: 1, items: rec, w: 4 }]
      };
    });

  mdDrill("paper-drill-ks3-algebra", "lesson-england-algebraic-notation-and-expanding-double-brackets-years-7-to-9", "simplify, expand and factorise",
    "Collect like terms, multiply out single and double brackets, and factorise by taking out a common factor.", Y79, 15, () => {
      const like = mdMany(4, () => { const a = mdR(2, 9), b = mdNZ(-6, 6), c = mdR(1, 9), d = mdNZ(-8, 8); if (a + b === 0) return null; return [`${a}x + ${c} ${b < 0 ? "−" : "+"} ${Math.abs(b)}x ${d < 0 ? "−" : "+"} ${Math.abs(d)}`, mdX([a + b, "x"], [c + d, ""])]; });
      const single = mdMany(3, () => { const a = mdR(2, 7), b = mdNZ(-9, 9), v = pick(["x", "y", "a"]); return [`${a}(${v} ${b < 0 ? "−" : "+"} ${Math.abs(b)})`, mdX([a, v], [a * b, ""])]; });
      const dbl = mdMany(3, () => { const p = mdNZ(-7, 7), q = mdNZ(-7, 7); return [`(x ${p < 0 ? "−" : "+"} ${Math.abs(p)})(x ${q < 0 ? "−" : "+"} ${Math.abs(q)})`, mdX([1, "x²"], [p + q, "x"], [p * q, ""])]; });
      const fac = mdMany(4, () => { const f = mdR(2, 6), a = mdR(1, 5), b = mdR(1, 9); if (mdGcd(a, b) !== 1) return null; return [`${f * a}x + ${f * b}`, `${f}(${mdX([a, "x"], [b, ""])})`]; });
      return {
        rule: mdRule("Remember", `<p>Like terms have the same letters: 3x and 5x, not 3x and 5. In (x + 2)(x + 5), multiply each term in one bracket by each term in the other: x² + 5x + 2x + 10 = x² + 7x + 10.</p>`),
        tasks: [{ text: "Simplify.", items: like, w: 5 }, { text: "Multiply out the brackets and simplify.", items: single.concat(dbl), w: 6 }, { text: "Factorise fully.", items: fac, w: 5 }]
      };
    });

  mdDrill("paper-drill-ks3-equations", "lesson-third-solving-equations-and-using-formulae", "solving equations",
    "Solve two-step equations, equations with brackets and with the unknown on both sides, and use a formula.", Y79, 15, () => {
      const two = mdMany(4, () => { const a = mdR(2, 9), x = mdNZ(-6, 12), b = mdNZ(-15, 15); return [`${mdX([a, "x"], [b, ""])} = ${mdM(a * x + b)}`, `x = ${mdM(x)}`]; });
      const brk = mdMany(2, () => { const a = mdR(2, 6), b = mdNZ(-7, 7), x = mdR(-4, 10); return [`${a}(x ${b < 0 ? "−" : "+"} ${Math.abs(b)}) = ${mdM(a * (x + b))}`, `x = ${mdM(x)}`]; });
      const both = mdMany(3, () => { const c = mdR(1, 5), a = c + mdR(1, 5), b = mdNZ(-9, 9), x = mdR(-3, 9), d = (a - c) * x + b; return [`${mdX([a, "x"], [b, ""])} = ${mdX([c, "x"], [d, ""])}`, `x = ${mdM(x)}`]; });
      const form = mdMany(2, () => { const u = mdR(0, 12), a = mdR(2, 6), t = mdR(2, 9); return [`v = u + at. Find v when u = ${u}, a = ${a} and t = ${t}.`, `v = ${u + a * t}`]; });
      return {
        rule: mdRule("Remember", `<p>Do the same to both sides. Undo + and − first, then × and ÷. With x on both sides, take the smaller number of x's from both sides first. Check by putting your answer back in.</p>`),
        tasks: [{ text: "Solve.", items: two.concat(brk), w: 4 }, { text: "Solve. These have x on both sides.", items: both, w: 4 }, { text: "Use the formula.", cols: 1, items: form, w: 4 }]
      };
    });

  mdDrill("paper-drill-ks3-angles", "lesson-third-angles-in-shapes-and-with-parallel-lines", "angle facts",
    "Find missing angles on a line, around a point, in triangles, quadrilaterals and polygons, and with parallel lines, giving the reason.", Y79, 15, () => {
      const qsList = mdMany(10, () => {
        const a = mdR(25, 80), b = mdR(30, 75), k = rand(9);
        return [[`Two angles on a straight line. One is ${a + 40}°. The other?`, `${140 - a}° (angles on a line add to 180°)`],
          [`Angles around a point: ${a + 60}°, ${b + 90}° and x. Find x.`, `${210 - a - b}° (angles round a point add to 360°)`],
          [`A triangle has angles ${a}° and ${b}°. The third angle?`, `${180 - a - b}° (angles in a triangle add to 180°)`],
          [`An isosceles triangle has a top angle of ${2 * a}°. Each base angle?`, `${90 - a}° ((180 − ${2 * a}) ÷ 2)`],
          [`A quadrilateral has angles ${a + 50}°, ${b + 40}° and ${a + b}°. The fourth?`, `${270 - 2 * a - 2 * b}° (angles in a quadrilateral add to 360°)`],
          [`Two parallel lines are crossed by a line. One angle is ${a + 30}°. What is the alternate angle?`, `${a + 30}° (alternate angles are equal)`],
          [`Two parallel lines are crossed by a line. One angle is ${a + 30}°. What is the co-interior angle?`, `${150 - a}° (co-interior angles add to 180°)`],
          [`What do the interior angles of a ${pick(["pentagon", "hexagon", "octagon"])} add up to?`, null],
          [`What is each exterior angle of a regular ${pick(["pentagon", "hexagon", "octagon", "decagon"])}?`, null]][k];
      }).map(([q, ans]) => {
        if (ans) return [q, ans];
        const n = { pentagon: 5, hexagon: 6, octagon: 8, decagon: 10 }[q.match(/(pentagon|hexagon|octagon|decagon)/)[1]];
        return [q, /exterior/.test(q) ? `${360 / n}° (360 ÷ ${n})` : `${(n - 2) * 180}° ((${n} − 2) × 180)`];
      });
      return {
        rule: mdRule("Angle facts", `<p>Line 180° · point 360° · triangle 180° · quadrilateral 360° · polygon (n − 2) × 180° · vertically opposite, alternate and corresponding angles are equal · co-interior angles add to 180°.</p>`),
        tasks: [{ text: "Find each angle. Say which fact you used.", cols: 1, items: qsList, w: 7 }]
      };
    });

  mdDrill("paper-drill-ks3-area-volume", "lesson-third-area-and-volume-including-compound-shapes", "area and volume",
    "Areas of rectangles, triangles, parallelograms, trapeziums and circles, and volumes of cuboids and prisms.", Y79, 15, () => {
      const its = mdMany(10, () => {
        const a = mdR(3, 12), b = mdR(2, 10), c = mdR(2, 9), k = rand(7);
        if (k === 0) return (a * b) % 2 ? null : [`Triangle: base ${a} cm, height ${b} cm. Area?`, `${a * b / 2} cm²`];
        if (k === 1) return [`Parallelogram: base ${a} cm, perpendicular height ${b} cm. Area?`, `${a * b} cm²`];
        if (k === 2) return ((a + b) * c) % 2 ? null : [`Trapezium: parallel sides ${a} cm and ${b} cm, height ${c} cm. Area?`, `${(a + b) * c / 2} cm²`];
        if (k === 3) return [`Circle: radius ${c} cm. Area? (π = 3.14)`, `${mdD(3.14 * c * c)} cm²`];
        if (k === 4) return [`Circle: diameter ${2 * c} cm. Circumference? (π = 3.14)`, `${mdD(3.14 * 2 * c)} cm`];
        if (k === 5) return [`Cuboid: ${a} cm by ${b} cm by ${c} cm. Volume?`, `${a * b * c} cm³`];
        const A = pick([6, 8, 12, 15, 20]); return [`Prism: cross-section ${A} cm², length ${a} cm. Volume?`, `${A * a} cm³`];
      });
      return {
        rule: mdRule("Formulae", `<p>Triangle ½ × b × h · parallelogram b × h · trapezium ½(a + b)h · circle area πr², circumference πd · cuboid l × w × h · prism area of cross-section × length.</p>`),
        tasks: [{ text: "Work these out. Give the units.", cols: 1, items: its, w: 6 }]
      };
    });

  mdDrill("paper-drill-ks3-sequences", "lesson-fourth-sequences-finding-the-nth-term", "sequences and the nth term",
    "Continue sequences, find the nth term of linear sequences, and use an nth term to find terms.", Y79, 10, () => {
      const lin = () => { const a = mdNZ(-5, 9), b = mdR(-8, 10); return [a, b, [1, 2, 3, 4].map(n => a * n + b)]; };
      const next = mdMany(3, () => { const [a, b, s] = lin(); return [`${s.map(mdM).join(", ")}, …, … &nbsp;(next two)`, `${mdM(a * 5 + b)}, ${mdM(a * 6 + b)}`]; });
      const nth = mdMany(4, () => { const [a, b, s] = lin(); return [`${s.map(mdM).join(", ")}, …`, mdX([a, "n"], [b, ""])]; });
      const use = mdMany(3, () => { const a = mdR(2, 9), b = mdNZ(-9, 9), n = mdR(10, 30); return [`nth term ${mdX([a, "n"], [b, ""])}: the ${n}th term`, mdM(a * n + b)]; });
      return {
        rule: mdRule("The nth term", `<p>Find the difference between terms: that is the number in front of n. Then compare with the first term. 5, 8, 11, 14: difference 3 → 3n; 3 × 1 = 3 and the first term is 5, so add 2: <b>3n + 2</b>.</p>`),
        tasks: [{ text: "Write the next two terms.", cols: 1, items: next, w: 6 }, { text: "Find the nth term.", items: nth, w: 4 }, { text: "Use the nth term.", items: use, w: 3 }]
      };
    });

  mdDrill("paper-drill-ks3-averages", "lesson-fourth-averages-and-spread", "averages and range",
    "Find the mean, median, mode and range of small sets of data, and use them to compare.", Y79, 15, () => {
      const sets = Array.from({ length: 3 }, () => {
        for (;;) {
          const n = pick([5, 6, 7]), d = Array.from({ length: n }, () => mdR(1, 20)); d[rand(n)] = d[0];
          const s = d.slice().sort((p, q) => p - q), sum = d.reduce((t, v) => t + v, 0), counts = {}; d.forEach(v => { counts[v] = (counts[v] || 0) + 1; });
          const top = Math.max(...Object.values(counts)), modes = Object.keys(counts).filter(k => counts[k] === top);
          if (sum % n || modes.length > 1) continue;
          const med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
          return { d, mean: sum / n, med, mode: modes[0], range: s[n - 1] - s[0] };
        }
      });
      const [p, q] = sets;
      const items = sets.map(s => [`<b>${s.d.join(", &nbsp;")}</b><br>mean ${blank(3)} &nbsp; median ${blank(3)} &nbsp; mode ${blank(3)} &nbsp; range ${blank(3)}`,
        `mean ${s.mean}, median ${s.med}, mode ${s.mode}, range ${s.range}`]);
      const higher = p => p.mean === q.mean ? `The means are the same (${p.mean})` : `Set ${p.mean > q.mean ? 1 : 2} has the higher mean (${p.mean} and ${q.mean})`;
      return {
        rule: mdRule("Remember", `<p><b>Mean</b>: add them up and divide by how many. <b>Median</b>: the middle one when in order. <b>Mode</b>: the most common. <b>Range</b>: biggest − smallest (it measures spread).</p>`),
        tasks: [{ text: "For each set, find the mean, median, mode and range.", cols: 1, items, w: 0 },
          { text: "Compare sets 1 and 2: which is higher on average, and which is more spread out?", cols: 1, items: [["Answer with the mean (or median) and the range", `${higher(p)}; ${p.range === q.range ? "the ranges are the same" : `set ${p.range > q.range ? 1 : 2} is more spread out`} (ranges ${p.range} and ${q.range})`]], work: 2 }]
      };
    });

  // ---------- Years 10 and 11 (GCSE) ----------

  mdDrill("paper-drill-ks4-indices", "lesson-england-powers-roots-indices-and-standard-form-years-10-and-11", "indices and standard form",
    "Use the laws of indices, zero, negative and fractional indices, and calculate in standard form.", Y1011, 15, () => {
      const laws = mdMany(6, () => { const m = mdR(2, 9), n = mdR(2, 6), k = rand(3), v = pick(["x", "a", "y"]);
        return k === 0 ? [`${v}${mdSup(m)} × ${v}${mdSup(n)}`, `${v}${mdSup(m + n)}`] : k === 1 ? [`${v}${mdSup(m)} ÷ ${v}${mdSup(n)}`, `${v}${mdSup(m - n)}`] : [`(${v}${mdSup(m)})${mdSup(n)}`, `${v}${mdSup(m * n)}`]; });
      const vals = mdMany(5, () => pick([["7⁰", "1"], ["5⁻¹", "1/5"], ["2⁻³", "1/8"], ["10⁻²", "1/100"], ["49<sup>1/2</sup>", "7"], ["64<sup>1/3</sup>", "4"], ["8<sup>2/3</sup>", "4"], ["27<sup>2/3</sup>", "9"], ["16<sup>3/4</sup>", "8"], ["(1/4)<sup>−1/2</sup>", "2"], ["25<sup>−1/2</sup>", "1/5"], ["4<sup>3/2</sup>", "8"]]));
      const sf = mdMany(5, () => { const a = mdR(2, 9), b = mdR(2, 9), p = mdR(2, 7), q = mdR(-4, 6), k = rand(2);
        if (k === 0) { const pr = a * b; return [`(${a} × 10${mdSup(p)}) × (${b} × 10${mdSup(q)})`, pr >= 10 ? `${pr / 10} × 10${mdSup(p + q + 1)}` : `${pr} × 10${mdSup(p + q)}`]; }
        const n = mdR(11, 99) * 10 ** mdR(2, 6), dg = String(n).replace(/0+$/, ""), e = String(n).length - 1; return [n.toLocaleString("en-GB").replace(/,/g, " "), `${dg[0]}${dg.length > 1 ? "." + dg.slice(1) : ""} × 10${mdSup(e)}`]; });
      return {
        rule: mdRule("Laws of indices", `<p>aᵐ × aⁿ = aᵐ⁺ⁿ · aᵐ ÷ aⁿ = aᵐ⁻ⁿ · (aᵐ)ⁿ = aᵐⁿ · a⁰ = 1 · a⁻ⁿ = 1/aⁿ · a<sup>1/n</sup> = ⁿ√a. Standard form: A × 10ⁿ with 1 ≤ A &lt; 10.</p>`),
        tasks: [{ text: "Simplify.", items: laws, w: 3 }, { text: "Work out, without a calculator.", items: vals, w: 3 }, { text: "Give each answer in standard form.", cols: 1, items: sf, w: 6 }]
      };
    });

  mdDrill("paper-drill-ks4-quadratics", "lesson-england-quadratics-roots-turning-points-and-solving-years-10-and-11", "factorise and solve quadratics",
    "Factorise x² + bx + c and the difference of two squares, then solve quadratic equations by factorising.", Y1011, 15, () => {
      const br = c => `(x ${c < 0 ? "−" : "+"} ${Math.abs(c)})`;
      const fac = mdMany(4, () => { const p = mdNZ(-8, 8), q = mdNZ(-8, 8); if (p + q === 0) return null; return [mdX([1, "x²"], [p + q, "x"], [p * q, ""]), `${br(p)}${br(q)}`]; });
      const dots = mdMany(2, () => { const a = pick([1, 1, 2, 3]), c = mdR(2, 9); return [mdX([a * a, "x²"], [-c * c, ""]), `(${mdX([a, "x"], [c, ""])})(${mdX([a, "x"], [-c, ""])})`]; });
      const solve = mdMany(4, () => { const p = mdNZ(-7, 7), q = mdNZ(-7, 7); if (p === q) return null; return [`${mdX([1, "x²"], [p + q, "x"], [p * q, ""])} = 0`, `x = ${mdM(-p)} or x = ${mdM(-q)}`]; });
      return {
        rule: mdRule("Remember", `<p>x² + bx + c: find two numbers that multiply to c and add to b. x² − a² = (x + a)(x − a). To solve, get 0 on one side, factorise, then set each bracket to 0.</p>`),
        tasks: [{ text: "Factorise.", items: fac.concat(dots), w: 6 }, { text: "Solve.", items: solve, w: 6 }]
      };
    });

  mdDrill("paper-drill-ks4-simultaneous", "lesson-england-simultaneous-equations-and-inequalities-years-10-and-11", "simultaneous equations and inequalities",
    "Solve pairs of linear simultaneous equations by elimination, and solve linear inequalities.", Y1011, 15, () => {
      const pairs = mdMany(4, () => { const x = mdR(-4, 8), y = mdR(-4, 8), a = mdR(1, 5), b = mdR(1, 5), c = mdR(1, 5), d = -mdR(1, 5); if (a * d - b * c === 0) return null;
        return [`${mdX([a, "x"], [b, "y"])} = ${mdM(a * x + b * y)} &nbsp; and &nbsp; ${mdX([c, "x"], [d, "y"])} = ${mdM(c * x + d * y)}`, `x = ${mdM(x)}, y = ${mdM(y)}`]; });
      const ineq = mdMany(3, () => { const a = mdR(2, 6), b = mdNZ(-9, 9), x = mdR(-3, 8), s = pick(["<", ">", "≤", "≥"]); return [`${mdX([a, "x"], [b, ""])} ${s} ${mdM(a * x + b)}`, `x ${s} ${mdM(x)}`]; });
      return {
        rule: mdRule("Elimination", `<p>Make the number in front of x (or y) the same in both equations, then add or subtract to get rid of it. Solve, then put your answer back in to find the other letter. Check in the other equation.</p>`),
        tasks: [{ text: "Solve each pair. Show your working.", cols: 1, items: pairs, work: 3 }, { text: "Solve.", items: ineq, w: 4 }]
      };
    });

  mdDrill("paper-drill-ks4-graphs", "lesson-england-straight-line-graphs-y-mx-c-parallel-and-perpendicular-lines-years-10-and-11", "straight-line graphs",
    "Gradients and intercepts, the equation of a line through two points, and parallel and perpendicular lines.", Y1011, 15, () => {
      const read = mdMany(4, () => { const m = mdNZ(-5, 5), c = mdR(-8, 8), d = pick([1, 1, 2, 3]); return [`${d === 1 ? "y" : `${d}y`} = ${mdX([m * d, "x"], [c * d, ""])}: gradient and y-intercept`, `${mdM(m)} and ${mdM(c)}`]; });
      const grad = mdMany(3, () => { const x1 = mdR(-4, 4), y1 = mdR(-5, 5), dx = mdR(1, 6), dy = mdNZ(-8, 8); return [`gradient through (${mdM(x1)}, ${mdM(y1)}) and (${mdM(x1 + dx)}, ${mdM(y1 + dy)})`, mdFrac(dy, dx, false)]; });
      const eq = mdMany(2, () => { const m = mdNZ(-4, 4), c = mdR(-6, 6), x1 = mdR(-2, 2), x2 = x1 + mdR(1, 3); return [`the equation of the line through (${mdM(x1)}, ${mdM(m * x1 + c)}) and (${mdM(x2)}, ${mdM(m * x2 + c)})`, `y = ${mdX([m, "x"], [c, ""])}`]; });
      const perp = mdMany(2, () => { const m = mdNZ(-5, 5); return [`the gradient of a line perpendicular to y = ${mdX([m, "x"], [mdR(-5, 5), ""])} (higher)`, mdFrac(-1, m, false)]; });
      return {
        rule: mdRule("y = mx + c", `<p>m is the gradient (change in y ÷ change in x) and c is where the line crosses the y-axis. Parallel lines have the same gradient. Perpendicular gradients multiply to −1.</p>`),
        tasks: [{ text: "Write down the gradient and the y-intercept.", cols: 1, items: read, w: 6 }, { text: "Find…", cols: 1, items: grad.concat(eq, perp), w: 6 }]
      };
    });

  mdDrill("paper-drill-ks4-trigonometry", "lesson-england-pythagoras-trigonometry-and-bearings-years-10-and-11", "Pythagoras and trigonometry",
    "Use Pythagoras' theorem and sin, cos and tan to find sides and angles in right-angled triangles. Calculator needed.", Y1011, 15, () => {
      const T = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [20, 21, 29]];
      const py = mdMany(3, () => { const [a, b, c] = pick(T); return rand(2) ? [`Shorter sides ${a} cm and ${b} cm. The hypotenuse?`, `${c} cm`] : [`Hypotenuse ${c} cm, one side ${a} cm. The other side?`, `${b} cm`]; });
      const rad = d => d * Math.PI / 180;
      const trig = mdMany(5, () => { const ang = mdR(20, 70), s = mdR(5, 20), k = rand(4);
        if (k === 0) return [`Hypotenuse ${s} cm, angle ${ang}°. The side opposite the angle?`, `${mdD(s * Math.sin(rad(ang)), 1)} cm`];
        if (k === 1) return [`Hypotenuse ${s} cm, angle ${ang}°. The side next to the angle?`, `${mdD(s * Math.cos(rad(ang)), 1)} cm`];
        if (k === 2) return [`Side next to a ${ang}° angle is ${s} cm. The side opposite it?`, `${mdD(s * Math.tan(rad(ang)), 1)} cm`];
        const o = mdR(3, 12), a = mdR(3, 12); return [`Opposite ${o} cm, adjacent ${a} cm. The angle?`, `${mdD(Math.atan(o / a) * 180 / Math.PI, 1)}°`]; });
      return {
        rule: mdRule("Right-angled triangles", `<p>a² + b² = c² (c is the hypotenuse) · <b>SOH</b> sin = opp ÷ hyp · <b>CAH</b> cos = adj ÷ hyp · <b>TOA</b> tan = opp ÷ adj. To find an angle, use sin⁻¹, cos⁻¹ or tan⁻¹.</p>`),
        tasks: [{ text: "Use Pythagoras' theorem.", cols: 1, items: py, w: 5 }, { text: "Use trigonometry. Give answers to 1 decimal place.", cols: 1, items: trig, w: 5 }],
        note: "Accept answers 0.1 either side if the pupil rounded part-way through."
      };
    });

  mdDrill("paper-drill-ks4-growth", "lesson-england-growth-decay-compound-interest-and-iteration-years-10-and-11", "multipliers, compound interest and reverse percentages",
    "Write percentage changes as multipliers, work out compound interest and depreciation, and find the original amount. Calculator needed.", Y1011, 15, () => {
      const mult = mdMany(4, () => { const p = pick([3, 4, 5, 12, 15, 20, 35, 2.5, 7]), up = rand(2); return [`${up ? "Increase" : "Decrease"} by ${p}%`, `× ${mdD(up ? 1 + p / 100 : 1 - p / 100, 3)}`]; });
      const ci = mdMany(3, () => { const P = pick([500, 800, 1000, 2000, 2500]), r = pick([2, 3, 4, 5]), n = mdR(2, 5), up = rand(2);
        return up ? [`£${P} at ${r}% compound interest for ${n} years`, `£${fixDp((P * (1 + r / 100) ** n), 2)}`] : [`A £${P * 10} car loses ${r * 3}% a year. Its value after ${n} years`, `£${fixDp((P * 10 * (1 - r * 3 / 100) ** n), 2)}`]; });
      const rev = mdMany(3, () => { const p = pick([10, 20, 25, 40, 15]), up = rand(2), old = mdR(4, 40) * 20, now = old * (100 + (up ? p : -p)) / 100;
        return [`After a ${p}% ${up ? "rise" : "cut"} a price is £${mdD(now)}. The original price?`, `£${old}`]; });
      return {
        rule: mdRule("Multipliers", `<p>Up 6% → × 1.06 · down 6% → × 0.94. Compound: amount × multiplierⁿ. Reverse: new amount ÷ multiplier (not take the percentage off the new amount).</p>`),
        tasks: [{ text: "Write the multiplier.", items: mult, w: 3 }, { text: "Work out.", cols: 1, items: ci, w: 5 }, { text: "Find the original.", cols: 1, items: rev, w: 4 }]
      };
    });

  mdDrill("paper-drill-ks4-probability", "lesson-england-combined-events-listing-tree-diagrams-and-conditional-probability-years-10-and-11", "combined events",
    "Use the AND and OR rules, tree diagrams with and without replacement, and the product rule for counting.", Y1011, 15, () => {
      const r = mdR(3, 7), g = mdR(2, 6), t = r + g;
      const bag = [[`P(red, then red), putting the first back`, mdFrac(r * r, t * t, false)], [`P(red, then red), not putting it back`, mdFrac(r * (r - 1), t * (t - 1), false)],
        [`P(one of each colour), not putting it back`, mdFrac(2 * r * g, t * (t - 1), false)], [`P(at least one green), not putting it back`, mdFrac(t * (t - 1) - r * (r - 1), t * (t - 1), false)]];
      const pa = pick([0.2, 0.3, 0.4, 0.6, 0.7]), pb = pick([0.1, 0.2, 0.5, 0.8]);
      const rules = [[`P(A) = ${pa}, P(B) = ${pb}, independent. P(A and B)`, mdD(pa * pb)], [`P(A) = ${pa}. P(not A)`, mdD(1 - pa)],
        [`P(rain) = ${pb} each day, independently. P(no rain on two days)`, mdD((1 - pb) ** 2, 4)]];
      const a = mdR(2, 5), b = mdR(3, 6), c = mdR(2, 4), pin = mdR(3, 4);
      const count = [[`${a} shirts, ${b} pairs of trousers and ${c} jackets. How many outfits?`, String(a * b * c)], [`How many ${pin}-digit codes use the digits 0 to 9?`, String(10 ** pin)]];
      return {
        rule: mdRule("Rules", `<p><b>AND</b>: multiply along the branches · <b>OR</b>: add the results · without replacement, the second fraction has one fewer on top and bottom · P(not A) = 1 − P(A).</p>`),
        tasks: [{ text: `A bag has ${r} red and ${g} green counters. Two are taken. Find (as fractions):`, cols: 1, items: bag, w: 4 }, { text: "Work out.", cols: 1, items: rules, w: 4 }, { text: "Count.", cols: 1, items: count, w: 4 }]
      };
    });

  mdDrill("paper-drill-ks4-bounds", "lesson-england-limits-of-accuracy-rounding-truncating-and-bounds-years-10-and-11", "bounds and error intervals",
    "Write error intervals for rounded and truncated numbers, and use upper and lower bounds in calculations.", Y1011, 10, () => {
      const err = mdMany(4, () => { const k = rand(3);
        if (k === 0) { const t = mdR(11, 99); return [`x = ${fixDp((t / 10), 1)} to 1 decimal place`, `${fixDp(((t * 10 - 5) / 100), 2)} ≤ x &lt; ${fixDp(((t * 10 + 5) / 100), 2)}`]; }
        if (k === 1) { const v = mdR(12, 95) * 10; return [`y = ${v} to the nearest 10`, `${v - 5} ≤ y &lt; ${v + 5}`]; }
        const t = mdR(11, 99); return [`z = ${fixDp((t / 10), 1)}, truncated to 1 decimal place`, `${fixDp((t / 10), 1)} ≤ z &lt; ${fixDp(((t + 1) / 10), 1)}`]; });
      const calc = mdMany(3, () => { const a = mdR(4, 15), b = mdR(3, 12), k = rand(3);
        if (k === 0) return [`A rectangle is ${a} cm by ${b} cm, both to the nearest cm. Upper bound of the area?`, `${(a + 0.5) * (b + 0.5)} cm²`];
        if (k === 1) return [`A square has sides of ${a} cm to the nearest cm. Lower bound of the perimeter?`, `${4 * (a - 0.5)} cm`];
        const d = a * 10, tt = b; return [`${d} m (nearest 10 m) in ${tt} s (nearest second). Upper bound of the speed? (2 d.p.)`, `${mdD((d + 5) / (tt - 0.5))} m/s`]; });
      return {
        rule: mdRule("Remember", `<p>Rounded to the nearest 10: half of 10 either side, so 70 → 65 ≤ x &lt; 75. Truncated: from the number up to the next one. For the biggest answer to a ÷ b, use the upper bound of a and the lower bound of b.</p>`),
        tasks: [{ text: "Write the error interval.", items: err, w: 6 }, { text: "Use bounds.", cols: 1, items: calc, w: 5 }]
      };
    });
  /* ===================== Quick drills: Third and Fourth level =====================
     The same one-page shape as the Early to Second drills (10-quick-drills.js), for older pupils:
     the harder spelling rules, word meaning in a short text, sentence building and punctuation,
     and reading for bias and word choice. Every word and text is PopSpell's own. */

  const meaningRow = (label, opts) => `<span class="qd-opts">${label}${opts.map(o => `<span class="qd-pick">${o}</span>`).join("")}</span>`;

  // ---------- Third level ----------

  add("paper-drill-number-prefixes", "lesson-third-spelling-specialist-and-tricky-words-accurately", "Quick drill: number prefixes",
    "Prefixes that count (uni, bi, tri, quad, oct, cent, multi): underline them, say what number they mean, and build words from definitions.", (who, h) => {
      const PRE = { uni: "one", mono: "one", bi: "two", tri: "three", quad: "four", oct: "eight", dec: "ten", cent: "a hundred", multi: "many" };
      const SPOT = ["unicycle", "monorail", "biannual", "tripod", "quadruple", "octopus", "decade", "century", "multicoloured", "bilingual", "triangle", "uniform",
        "monologue", "quadrilateral", "octagon", "centipede", "multistorey", "decathlon"];
      const spot = pickN(SPOT, 9).map(w => [w, Object.keys(PRE).find(p => w.startsWith(p))]);
      const BUILD = [["having one common form", "uni", "form"], ["a vehicle with two wheels", "bi", "cycle"], ["able to speak two languages", "bi", "lingual"],
        ["a shape with three sides", "tri", "angle"], ["a speech by one person", "mono", "logue"], ["a shape with eight sides", "oct", "agon"],
        ["a period of ten years", "dec", "ade"], ["a hundred years", "cent", "ury"], ["with many colours", "multi", "coloured"], ["a stand with three legs", "tri", "pod"],
        ["four times as much", "quad", "ruple"], ["a rail with one track", "mono", "rail"]];
      const build = pickN(BUILD.filter(b => !spot.some(([w]) => w === b[1] + b[2])), 6);
      return {
        pupil: `${drillHead(h, "Number prefixes", who, "Third")}
        <div class="pp-box qd-rule"><b>Some prefixes count</b><p>${Object.entries(PRE).map(([p, n]) => `<b>${p}</b> = ${n}`).join(" &nbsp; · &nbsp; ")}</p></div>
        ${task(1, "Underline the prefix in each word, then write the number it means.")}
        <div class="qd-rows qd-three">${spot.map(([w]) => `<div class="qd-row"><span class="qd-say">${w}</span> ${blank(4)}</div>`).join("")}</div>
        ${task(2, "Write the prefix and the whole word that match each definition.")}
        <table class="pp-table qd-prefix"><thead><tr><th>Definition</th><th>Prefix</th><th>Root</th><th>Whole word</th></tr></thead>
          <tbody>${build.map(([d, , r]) => `<tr><td>${d}</td><td></td><td>${r}</td><td></td></tr>`).join("")}</tbody></table>
        ${task(3, "Think of one more word for any two of the prefixes. Use each in a sentence.")}${lines(2)}`,
        answers: answersPage(h, "Number prefixes", spot.map(([w, p]) => `<b>${p}</b>${w.slice(p.length)}: ${PRE[p]}`).concat(build.map(([d, p, r]) => `${d}: <b>${p}</b> + ${r} = <b>${p}${r}</b>`)),
          "The first nine are task 1. Task 3: any real word that uses the prefix with its number meaning (bicentenary, triplet, monotone…).")
      };
    });

  add("paper-drill-suffix-rules", "lesson-third-spelling-specialist-and-tricky-words-accurately", "Quick drill: adding suffixes",
    "Add suffixes such as -able, -ful, -ity, -ness, -ment and -ous using the y to i, drop the e and doubling rules, then use the new words.", (who, h) => {
      const SUM = [["happy", "ness", "happiness"], ["plenty", "ful", "plentiful"], ["rely", "able", "reliable"], ["beauty", "ful", "beautiful"], ["vary", "ous", "various"],
        ["adore", "able", "adorable"], ["fame", "ous", "famous"], ["secure", "ity", "security"], ["value", "able", "valuable"], ["popular", "ity", "popularity"],
        ["enjoy", "ment", "enjoyment"], ["hope", "ful", "hopeful"], ["forget", "able", "forgettable"], ["begin", "er", "beginner"], ["equip", "ment", "equipment"],
        ["adapt", "able", "adaptable"], ["lazy", "ness", "laziness"], ["pity", "ful", "pitiful"], ["care", "less", "careless"], ["admire", "ation", "admiration"]];
      const sums = pickN(SUM, 10);
      const CHOOSE = [["The old map was very", ["valuable", "valueable"], 0], ["She showed great", ["couragous", "courageous"], 1], ["The weather here is", ["changeable", "changable"], 0],
        ["He gave a", ["truthful", "truthfull"], 0], ["The rules caused a lot of", ["argument", "arguement"], 0], ["The puppy was", ["adoreable", "adorable"], 1]];
      const choose = pickN(CHOOSE, 4);
      return {
        pupil: `${drillHead(h, "Adding suffixes", who, "Third")}
        <div class="pp-box qd-rule"><b>Suffix rules</b><p>Consonant + y: change y to <b>i</b> (happy → happiness), but keep y before -ing.
          Ends in e and the suffix starts with a vowel: drop the <b>e</b> (fame → famous); keep it after soft c or g (courage → courageous) and before a consonant (hope → hopeful).
          Stressed last syllable ending in one vowel + one consonant: <b>double</b> it (forget → forgettable).</p></div>
        ${task(1, "Add the suffix. Write the new word.")}
        <div class="qd-rows qd-two">${sums.map(([b, s]) => `<div class="qd-row"><span class="qd-say">${b} + ${s}</span> = ${blank(8)}</div>`).join("")}</div>
        ${task(2, "Circle the correct spelling.")}
        <ol class="qd-list">${choose.map(([s, o]) => `<li>${meaningRow(`${s} `, o)}</li>`).join("")}</ol>
        ${task(3, "Use two of your new words from task 1 in one sentence.")}${lines(2)}`,
        answers: answersPage(h, "Adding suffixes", sums.map(([b, s, w]) => `${b} + ${s} = <b>${w}</b>`).concat(choose.map(([s, o, k]) => `${s} <b>${o[k]}</b>`)),
          "Ask which rule each word used. Mistakes cluster: y to i, the dropped e, or doubling.")
      };
    });

  add("paper-drill-homophones", "lesson-third-editing-and-layout-that-helps-the-reader", "Quick drill: homophones",
    "Words that sound the same but are spelt differently (their, there, they're; affect, effect): choose the right one, then correct a short paragraph.", (who, h) => {
      const S = [["___ going to be late.", ["Their", "There", "They're"], 2], ["Leave your bags over ___.", ["their", "there", "they're"], 1], ["The team lost ___ match.", ["their", "there", "they're"], 0],
        ["Is this ___ coat?", ["your", "you're"], 0], ["___ the tallest in the class.", ["Your", "You're"], 1], ["The dog wagged ___ tail.", ["its", "it's"], 0], ["___ been raining all day.", ["Its", "It's"], 1],
        ["I don't know ___ to laugh or cry.", ["weather", "whether"], 1], ["The cold ___ the crops.", ["affected", "effected"], 0], ["The medicine had no ___.", ["affect", "effect"], 1],
        ["She was ___ tired to walk.", ["to", "too", "two"], 1], ["I ___ the ball over the fence.", ["threw", "through"], 0], ["We walked ___ the forest.", ["threw", "through"], 1],
        ["Please be ___ in the library.", ["quiet", "quite"], 0], ["The film was ___ good.", ["quiet", "quite"], 1], ["He ___ the race easily.", ["one", "won"], 1]];
      const rows = pickN(S, 10);
      const PARA = [["Their going to the park after school, but its to cold to stay long. Your welcome to join them if you bring you're coat.",
        "They're going to the park after school, but it's too cold to stay long. You're welcome to join them if you bring your coat.", 5],
        ["The whether was so bad that the match was cancelled. The team new there coach would be disappointed, but it was the right choice for they're safety.",
        "The weather was so bad that the match was cancelled. The team knew their coach would be disappointed, but it was the right choice for their safety.", 4]];
      const para = pick(PARA);
      return {
        pupil: `${drillHead(h, "Homophones", who, "Third")}
        ${task(1, "Circle the word that fits.")}
        <ol class="qd-list qd-cols2">${rows.map(([s, o]) => `<li>${s.replace("___", blank(3))}<br>${o.map(x => `<span class="qd-pick">${x}</span>`).join("")}</li>`).join("")}</ol>
        ${task(2, `This paragraph has ${para[2]} homophone mistakes. Underline them, then write it out correctly.`)}
        <div class="pp-passage">${para[0]}</div>${lines(3)}`,
        answers: answersPage(h, "Homophones", rows.map(([s, o, k]) => s.replace("___", `<b>${o[k]}</b>`)).concat([para[1]]),
          "Quick checks to teach: they're and you're can be read as they are and you are; it's as it is or it has; affect is usually the verb, effect the noun.")
      };
    });

  add("paper-drill-complex-sentences", "lesson-third-sentences-punctuation-and-paragraphs", "Quick drill: although, unless, while",
    "Join ideas into complex sentences with subordinating conjunctions (although, because, unless, while, since, when), with a comma when the clause comes first.", (who, h) => {
      const P = [["I enjoyed the film", "it was very long", "although"], ["We will miss the bus", "we leave now", "unless"], ["Dad cooked dinner", "I set the table", "while"],
        ["The match was cancelled", "the pitch was flooded", "because"], ["I have lived here", "I was five", "since"], ["You can go out", "you have finished your homework", "when"],
        ["She kept running", "her legs ached", "although"], ["The plant will die", "you water it", "unless"], ["I read a book", "I waited for the train", "while"],
        ["Our team won", "we practised every day", "because"]];
      const rows = pickN(P, 6);
      const FRONT = pickN(P.filter(p => !rows.includes(p)), 3);
      const cap = s => s[0].toUpperCase() + s.slice(1), low = s => (/^I\b/.test(s) ? s : s[0].toLowerCase() + s.slice(1));
      return {
        pupil: `${drillHead(h, "Although, unless, while", who, "Third")}
        <div class="pp-box qd-rule"><b>Complex sentences</b><p>A subordinating conjunction starts a clause that can't stand alone: <b>although, because, unless, while, since, when, if, until</b>.
          When that clause comes first, put a comma after it: <i>Although it rained, we played outside.</i></p></div>
        ${task(1, "Choose the best conjunction to fill each gap.")}
        <p class="qd-bank">although · unless · while · because · since · when</p>
        <ol class="qd-list">${rows.map(([a, b]) => `<li>${a} ${blank(6)} ${b}.</li>`).join("")}</ol>
        ${task(2, "Write each pair as one sentence, starting with the conjunction. Remember the comma.")}
        ${FRONT.map(([a, b, c]) => `<p class="qd-copy">${a}. ${cap(b)}. <i>(${c})</i></p>${lines(1)}`).join("")}`,
        answers: answersPage(h, "Although, unless, while", rows.map(([a, b, c]) => `${a} <b>${c}</b> ${b}.`).concat(FRONT.map(([a, b, c]) => `${cap(c)} ${b}, ${low(a)}.`)),
          "Task 1: accept another conjunction if the meaning works (when / while). Task 2: check the comma after the first clause.")
      };
    });

  add("paper-drill-word-meaning", "lesson-third-close-reading-purpose-inference-and-language", "Quick drill: words in a text",
    "A short text with harder words: choose the best meaning from the text, give synonyms, split words into syllables and circle suffixes.", (who, h) => {
      const TEXTS = [
        { title: "The night ferry", text: "The ferry left the harbour just after midnight. Mara stood on the deck, gripping the cold rail as the lights of the town grew faint. The sea was <u>tranquil</u> at first, but soon a <u>relentless</u> wind began to rise. Passengers hurried inside, clutching their bags. Mara stayed, <u>fascinated</u> by the white spray. By the time the island appeared, a pale glow was <u>gradually</u> spreading across the sky.",
          mean: [["tranquil", ["calm and still", "very deep", "freezing cold"], 0], ["relentless", ["gentle", "never stopping", "sudden"], 1]],
          syn: [["faint", "dim, weak"], ["clutching", "gripping, holding tightly"]], syl: ["fascinated", "gradually", "passengers"], suf: ["gradually", "relentless", "fascinated"] },
        { title: "The allotment", text: "Grandad's allotment looked <u>neglected</u> when he first took it on: brambles everywhere and a shed with half a roof. He worked on it every weekend, <u>persistent</u> even in the rain. By the second summer it was <u>abundant</u> with beans, potatoes and enormous marrows. Neighbours stopped to admire it, and Grandad, usually so <u>modest</u>, could not hide his pride.",
          mean: [["neglected", ["not looked after", "very small", "recently built"], 0], ["abundant", ["empty", "full of plenty", "expensive"], 1]],
          syn: [["enormous", "huge, vast"], ["admire", "look at with approval, praise"]], syl: ["persistent", "neighbours", "enormous"], suf: ["neglected", "usually", "persistent"] },
        { title: "The museum visit", text: "The class filed into the museum hall in silence. Above them hung the <u>immense</u> skeleton of a whale, its bones pale and <u>fragile</u>. A guide explained that the whale had been found on a beach over a hundred years ago. Jonah felt <u>insignificant</u> beneath it. He took out his notebook and began sketching, <u>determined</u> to remember every detail.",
          mean: [["immense", ["very old", "extremely large", "very heavy"], 1], ["fragile", ["easily broken", "very white", "strong"], 0]],
          syn: [["explained", "described, told"], ["sketching", "drawing"]], syl: ["skeleton", "insignificant", "determined"], suf: ["explained", "sketching", "insignificant"] }];
      const t = pick(TEXTS);
      const SUF = /(ly|ing|ed|ness|ful|less|ent|ant|ous|ive|ion|able)$/;
      return {
        pupil: `${drillHead(h, "Words in a text", who, "Third")}
        ${task(1, `Read “${t.title}”.`)}<div class="pp-passage">${t.text}</div>
        ${task(2, "Circle the best meaning of each word as it is used in the text.")}
        <ol class="qd-list">${t.mean.map(([w, o]) => `<li><b>${w}</b>: ${o.map(x => `<span class="qd-pick">${x}</span>`).join("")}</li>`).join("")}</ol>
        ${task(3, "Write a synonym for each word.")}
        <div class="qd-rows qd-two">${t.syn.map(([w]) => `<div class="qd-row"><span class="qd-say">${w}</span> ${blank(9)}</div>`).join("")}</div>
        ${task(4, "Split each word into syllables (fas/ci/nat/ed).")}
        <div class="qd-rows qd-three">${t.syl.map(w => `<div class="qd-row"><span class="qd-say">${w}</span> ${blank(7)}</div>`).join("")}</div>
        ${task(5, `Circle the suffix in: <b>${t.suf.join(" &nbsp; · &nbsp; ")}</b>`)}
        ${task(6, "Find another underlined word. What does it tell you about the place or the person?")}${lines(2)}`,
        answers: answersPage(h, `Words in a text: ${t.title}`, t.mean.map(([w, o, k]) => `${w}: <b>${o[k]}</b>`)
          .concat(t.syn.map(([w, s]) => `${w}: <b>${s}</b> (or any word with the same meaning)`))
          .concat([`Syllables: ${t.syl.map(w => ({ fascinated: "fas/ci/nat/ed", gradually: "grad/u/al/ly", passengers: "pas/sen/gers", persistent: "per/sis/tent", neighbours: "neigh/bours", enormous: "e/nor/mous", skeleton: "skel/e/ton", insignificant: "in/sig/nif/i/cant", determined: "de/ter/mined" })[w] || w).join(", ")}`,
            `Suffixes: ${t.suf.map(w => { const m = w.match(SUF); return m ? `${w.slice(0, -m[1].length)}<b>${m[1]}</b>` : w; }).join(", ")}`]),
          "Task 2: the clue is in the sentence around the word; ask the pupil which words helped. Syllable splits can vary a little.")
      };
    });

  add("paper-drill-cause-effect", "lesson-third-reading-fluently-and-using-reading-strategies", "Quick drill: cause and effect",
    "Match causes to their effects, then link them with because, as a result, therefore and so that.", (who, h) => {
      const CE = [["The river burst its banks", "the town centre flooded"], ["The factory closed", "many people lost their jobs"], ["She trained every morning", "she won the race"],
        ["The bridge was icy", "a lorry skidded off the road"], ["The ticket prices went up", "fewer people came to the concert"], ["The power went off", "the freezer began to defrost"],
        ["Bees are disappearing", "some crops are not being pollinated"], ["He forgot his password", "he could not log in"], ["The road was closed", "the bus took a longer route"]];
      const rows = pickN(CE, 5), effects = shuffle(rows.map(([, e]) => e));
      const LINK = pickN(CE.filter(c => !rows.includes(c)), 3);
      const linkers = ["As a result,", "Therefore,", "because"];
      return {
        pupil: `${drillHead(h, "Cause and effect", who, "Third")}
        <div class="pp-box qd-rule"><b>Cause and effect</b><p>The <b>cause</b> is why something happens. The <b>effect</b> is what happens. Writers link them with
          <b>because, so, as a result, therefore, due to, which meant that</b>.</p></div>
        ${task(1, "Match each cause to its effect. Write the letter.")}
        <div class="qd-ce">${rows.map(([c], i) => `<span>${i + 1}. ${c}</span><span class="qd-cell qd-gap qd-mark"></span><span>${"ABCDE"[i]}. ${effects[i]}</span>`).join("")}</div>
        ${task(2, "Join each cause and effect into one or two sentences, using the linking words given.")}
        ${LINK.map(([c, e], i) => `<p class="qd-copy">${c} / ${e} <i>(${linkers[i]})</i></p>${lines(1)}`).join("")}`,
        answers: answersPage(h, "Cause and effect", rows.map(([c, e], i) => `${i + 1} → <b>${"ABCDE"[effects.indexOf(e)]}</b> (${e})`)
          .concat(LINK.map(([c, e], i) => i === 2 ? `${e[0].toUpperCase() + e.slice(1)} <b>because</b> ${c[0].toLowerCase() + c.slice(1)}.` : `${c}. <b>${linkers[i]}</b> ${e}.`)),
          "Task 2 with because puts the effect first. Check that the pupil can say which part is the cause.")
      };
    });

  // ---------- Fourth level ----------

  add("paper-drill-roots", "lesson-fourth-independent-spelling-accuracy", "Quick drill: Greek and Latin roots",
    "Use word roots (bio, graph, tele, port, scrib, aud, dict, chron, geo, phon) to work out and spell unfamiliar words.", (who, h) => {
      const R = { bio: "life", graph: "write, draw", tele: "far", port: "carry", scrib: "write", aud: "hear", dict: "say", chron: "time", geo: "earth", phon: "sound",
        spect: "look", rupt: "break", struct: "build", vis: "see" };
      const WORDS = [["biography", ["bio", "graph"]], ["telephone", ["tele", "phon"]], ["portable", ["port"]], ["inscription", ["scrib"]], ["audience", ["aud"]],
        ["prediction", ["dict"]], ["chronological", ["chron"]], ["geography", ["geo", "graph"]], ["spectator", ["spect"]], ["eruption", ["rupt"]], ["construct", ["struct"]],
        ["visible", ["vis"]], ["transport", ["port"]], ["autograph", ["graph"]], ["dictionary", ["dict"]], ["synchronise", ["chron"]], ["microphone", ["phon"]], ["television", ["tele", "vis"]]];
      const roots = pickN(Object.keys(R), 6);
      const words = pickN(WORDS, 6);
      const GUESS = [["A chronometer is a device that measures…", "time"], ["Audible means able to be…", "heard"], ["A biologist studies…", "living things"],
        ["Something disruptive breaks up…", "order or an activity"], ["Geology is the study of the…", "earth (rocks)"], ["Retrospective means looking…", "back"]];
      const guess = pickN(GUESS, 3);
      return {
        pupil: `${drillHead(h, "Greek and Latin roots", who, "Fourth")}
        ${task(1, "Write what each root means. Then write one word that uses it.")}
        <table class="pp-table qd-roots"><thead><tr><th>Root</th><th>Meaning</th><th>A word with it</th></tr></thead>
          <tbody>${roots.map(r => `<tr><td><b>${r}</b></td><td></td><td></td></tr>`).join("")}</tbody></table>
        <p class="qd-example">Roots to choose meanings from: ${shuffle(roots.map(r => R[r])).join(" · ")}</p>
        ${task(2, "Underline the root (or roots) in each word and explain the word's meaning using the root.")}
        <div class="qd-rows qd-two">${words.map(([w]) => `<div class="qd-row"><span class="qd-say">${w}</span> ${blank(9)}</div>`).join("")}</div>
        ${task(3, "Use the root to finish each definition.")}
        <ol class="qd-list">${guess.map(([g]) => `<li>${g} ${blank(9)}</li>`).join("")}</ol>`,
        answers: answersPage(h, "Greek and Latin roots", roots.map(r => `<b>${r}</b>: ${R[r]}`).concat(words.map(([w, rs]) => `${w}: <b>${rs.join(" + ")}</b> (${rs.map(r => R[r]).join(" + ")})`))
          .concat(guess.map(([g, a]) => `${g} <b>${a}</b>`)), "Any real word with the root counts in task 1. Explanations in task 2 should use the root's meaning.")
      };
    });

  add("paper-drill-tricky-plurals", "lesson-fourth-independent-spelling-accuracy", "Quick drill: tricky plurals",
    "Plurals that break the usual rules: -o words, -f words, words from Latin and Greek, compound nouns and nouns that don't change.", (who, h) => {
      const PL = [["volcano", "volcanoes"], ["studio", "studios"], ["piano", "pianos"], ["potato", "potatoes"], ["echo", "echoes"], ["chief", "chiefs"], ["thief", "thieves"],
        ["roof", "roofs"], ["half", "halves"], ["cactus", "cacti"], ["fungus", "fungi"], ["crisis", "crises"], ["analysis", "analyses"], ["phenomenon", "phenomena"],
        ["criterion", "criteria"], ["sister-in-law", "sisters-in-law"], ["passer-by", "passers-by"], ["sheep", "sheep"], ["series", "series"], ["aircraft", "aircraft"],
        ["mystery", "mysteries"], ["journey", "journeys"], ["appendix", "appendices"], ["medium", "media"]];
      const rows = pickN(PL, 12);
      const FIX = [["The scientist checked all the datas before writing her analysises.", "data · analyses"], ["Three thiefs climbed onto the roofs of the studioes.", "thieves · studios"],
        ["Both of my brother-in-laws grow potatos.", "brothers-in-law · potatoes"], ["The criterias for the competition were unclear.", "criteria"],
        ["We saw two volcanos and several cactuses.", "volcanoes · cacti (cactuses is also accepted)"]];
      const fix = pickN(FIX, 3);
      return {
        pupil: `${drillHead(h, "Tricky plurals", who, "Fourth")}
        <div class="pp-box qd-rule"><b>When s or es is not enough</b><p>Consonant + o often adds <b>es</b> (potatoes), vowel + o adds <b>s</b> (studios). Some f words take <b>ves</b> (halves), others just s (roofs).
          Latin and Greek words keep their own endings (cactus → cacti, crisis → crises, phenomenon → phenomena). Compound nouns pluralise the main word (sisters-in-law). Some never change (sheep).</p></div>
        ${task(1, "Write the plural.")}
        <div class="qd-rows qd-three">${rows.map(([s]) => `<div class="qd-row"><span class="qd-say">${s}</span> ${blank(6)}</div>`).join("")}</div>
        ${task(2, "Each sentence has plural mistakes. Write the correct plurals.")}
        <ol class="qd-list">${fix.map(([s]) => `<li>${s}<br>${blank(20)}</li>`).join("")}</ol>`,
        answers: answersPage(h, "Tricky plurals", rows.map(([s, p]) => `${s} → <b>${p}</b>`).concat(fix.map(([s, a]) => `${s} → <b>${a}</b>`)),
          "Some words have two accepted plurals (cactuses, funguses, mediums in some senses); accept them if the pupil can say so.")
      };
    });

  add("paper-drill-colons-semicolons", "lesson-fourth-sentences-and-punctuation-for-effect", "Quick drill: colons and semicolons",
    "Decide whether a sentence needs a colon, a semicolon or a comma, then write sentences that use each for effect.", (who, h) => {
      const S = [["The rain didn't stop ^ the match went ahead anyway.", ";"], ["You will need three things ^ a torch, a map and a whistle.", ":"],
        ["She had one goal ^ to win.", ":"], ["I love the coast ^ my brother prefers the mountains.", ";"], ["After the storm ^ the streets were covered in branches.", ","],
        ["The results were clear ^ the plan had worked.", ":"], ["Some people read on trains ^ others stare out of the window.", ";"], ["Although it was late ^ nobody wanted to leave.", ","],
        ["There was only one problem ^ nobody had the key.", ":"], ["The museum opens at nine ^ the café opens at ten.", ";"], ["We visited Paris, France ^ Rome, Italy; and Vienna, Austria.", ";"]];
      const rows = pickN(S, 8);
      return {
        pupil: `${drillHead(h, "Colons and semicolons", who, "Fourth")}
        <div class="pp-box qd-rule"><b>Colon or semicolon?</b><p>A <b>colon</b> introduces what comes next: a list, an explanation or a dramatic reveal. What comes before it is a full sentence.
          A <b>semicolon</b> joins two full sentences that are closely linked, or separates items in a list that already has commas.</p></div>
        ${task(1, "Write a colon, semicolon or comma in each box.")}
        <ol class="qd-list">${rows.map(([s]) => `<li>${s.replace(" ^ ", `<span class="qd-cell qd-gap qd-mark"></span> `)}</li>`).join("")}</ol>
        ${task(2, "Write your own sentences.")}
        <p class="qd-copy">A colon before a dramatic reveal:</p>${lines(1)}
        <p class="qd-copy">A semicolon joining two contrasting ideas:</p>${lines(1)}
        ${task(3, "Why might a writer choose a semicolon instead of a full stop? Explain in one sentence.")}${lines(1)}`,
        answers: answersPage(h, "Colons and semicolons", rows.map(([s, m]) => s.replace(" ^ ", `<b>${m}</b> `)),
          "Task 1: a full stop would also be correct where a semicolon is shown; the point is that a comma alone would not. Task 3: it shows the two ideas are closely linked or contrasting.")
      };
    });

  add("paper-drill-fact-opinion-bias", "lesson-fourth-bias-persuasion-and-credibility-in-what-i-read", "Quick drill: fact, opinion and bias",
    "Sort statements into fact and opinion, find the loaded words that show bias, and rewrite a biased sentence neutrally.", (who, h) => {
      const ST = [["The new leisure centre opened in March.", "F"], ["The new leisure centre is a shocking waste of money.", "O"], ["Over 2,000 people signed the petition.", "F"],
        ["Only a handful of selfish residents complained.", "O"], ["The bus fare will rise by 20p next year.", "F"], ["This greedy fare rise will hurt ordinary families.", "O"],
        ["Scotland has over 30,000 lochs.", "F"], ["Our town has the most beautiful beach in Scotland.", "O"], ["The council voted 7 to 5 in favour.", "F"],
        ["Everyone knows the plan is a disaster.", "O"]];
      const rows = pickN(ST, 8);
      const LOADED = [["Protesters stormed the meeting, shouting their ridiculous demands.", "stormed · ridiculous", "Protesters entered the meeting and called out their demands."],
        ["The heroic volunteers bravely rescued the helpless animals.", "heroic · bravely · helpless", "The volunteers rescued the animals."],
        ["The council has finally admitted its embarrassing mistake.", "finally · admitted · embarrassing", "The council has said the decision was a mistake."]];
      const loaded = pick(LOADED);
      return {
        pupil: `${drillHead(h, "Fact, opinion and bias", who, "Fourth")}
        <div class="pp-box qd-rule"><b>Spotting bias</b><p>A <b>fact</b> can be checked. An <b>opinion</b> is a view or judgement. <b>Bias</b> shows in loaded words that push you to feel one way, in what is left out, and in opinions presented as facts.</p></div>
        ${task(1, "Write F for fact or O for opinion.")}
        <ol class="qd-list">${rows.map(([s]) => `<li>${s}<span class="qd-cell qd-gap qd-mark"></span></li>`).join("")}</ol>
        ${task(2, "Underline the loaded words in this sentence.")}
        <div class="pp-passage">${loaded[0]}</div>
        ${task(3, "Rewrite it so it is neutral.")}${lines(1)}
        ${task(4, "Choose one opinion from task 1. What would you need to know to check whether it is fair?")}${lines(2)}`,
        answers: answersPage(h, "Fact, opinion and bias", rows.map(([s, a]) => `${s} <b>${a}</b>`).concat([`Loaded words: <b>${loaded[1]}</b>`, `Neutral, for example: ${loaded[2]}`]),
          "A fact can be wrong and still be a fact statement (it can be checked). Task 4: look for evidence the pupil would ask for: costs, numbers, who says so.")
      };
    });

  add("paper-drill-word-choice", "lesson-fourth-close-reading-detailed-analysis-and-evaluation", "Quick drill: word choice",
    "Analyse a writer's word choice: what a word suggests (connotation), its effect on the reader, and how changing it would change the meaning.", (who, h) => {
      const TEXTS = [
        { title: "The city at dawn", text: "The city <u>crawled</u> awake. Buses <u>groaned</u> along the empty streets, and the first commuters <u>shuffled</u> towards the station, clutching coffee like a lifeline. Above them, the office towers stood <u>cold and indifferent</u>, their windows still dark.",
          words: [["crawled", "slow, reluctant, like an animal or a baby; the city is tired"], ["groaned", "the buses seem to complain, like tired people; it is noisy and effortful"], ["shuffled", "people are slow and sleepy, not walking with purpose"], ["cold and indifferent", "the towers seem not to care about the people; a lonely, uncaring place"]],
          swap: ["walked", "shuffled"] },
        { title: "The storm", text: "By evening the storm had <u>arrived</u> in earnest. Wind <u>hurled</u> rain against the windows, and the old oak at the end of the garden <u>writhed</u> as if in pain. Somewhere a gate <u>slammed</u>, again and again, like someone trying to get in.",
          words: [["hurled", "violent and deliberate, as if the wind is attacking"], ["writhed", "twisting in pain; the tree is personified and seems to suffer"], ["slammed", "loud, sudden, aggressive; creates tension"], ["like someone trying to get in", "a simile that makes the noise threatening"]],
          swap: ["moved", "writhed"] }];
      const t = pick(TEXTS), ws = pickN(t.words, 3);
      return {
        pupil: `${drillHead(h, "Word choice", who, "Fourth", 15)}
        <div class="pp-box qd-rule"><b>Analysing word choice</b><p>Quote the word, say what it <b>suggests</b> (its connotations), then say the <b>effect</b> on the reader. Avoid "it makes you want to read on".</p></div>
        ${task(1, `Read “${t.title}”.`)}<div class="pp-passage">${t.text}</div>
        ${task(2, "For each underlined word, write what it suggests and its effect.")}
        <table class="pp-table qd-tall"><thead><tr><th>Word</th><th>What it suggests</th><th>Effect on the reader</th></tr></thead>
          <tbody>${ws.map(([w]) => `<tr><td><b>${w}</b></td><td></td><td></td></tr>`).join("")}</tbody></table>
        ${task(3, `If the writer had used <b>${t.swap[0]}</b> instead of <b>${t.swap[1]}</b>, what would be lost?`)}${lines(2)}
        ${task(4, "What mood does the whole paragraph create? Give one piece of evidence.")}${lines(2)}`,
        answers: lookForPage(h, `Word choice: ${t.title}`, ws.map(([w, a]) => `<b>${w}</b>: ${a}`).concat([`Task 3: ${t.swap[0]} is neutral; ${t.swap[1]} carries the feeling (tired, pained) the writer wants.`,
          "Task 4: a clear mood word (bleak, tense, weary, threatening) backed by a quotation and a comment on it."]),
          "Credit any well-explained connotation; the comment matters more than matching these words.")
      };
    });

  add("paper-drill-formal-register", "lesson-fourth-writing-reports-information-with-evidence", "Quick drill: formal or informal",
    "Spot informal language and rewrite it formally for a report: no contractions or slang, precise vocabulary, and the passive where it fits.", (who, h) => {
      const S = [["Loads of kids reckon the canteen food is rubbish.", "Many pupils consider the quality of the canteen food to be poor."],
        ["We asked a bunch of people and most of them said yes.", "A survey was carried out and the majority of respondents agreed."],
        ["The results were way better than we thought they'd be.", "The results were considerably better than expected."],
        ["It's pretty obvious the bins need emptying more.", "It is clear that the bins need to be emptied more often."],
        ["Tons of litter gets chucked on the field after lunch.", "A large amount of litter is dropped on the field after lunch."],
        ["Basically, the bus is always late so folk get annoyed.", "The bus is frequently late, which causes frustration among passengers."],
        ["We didn't get enough money to buy all the stuff.", "Insufficient funds were raised to purchase all the equipment."]];
      const rows = pickN(S, 4);
      const WORDS = [["get", "obtain / receive"], ["find out", "discover / establish"], ["a lot of", "a large number of / considerable"], ["kids", "children / young people"],
        ["show", "demonstrate / indicate"], ["help", "assist / support"], ["start", "begin / commence"], ["enough", "sufficient / adequate"], ["about", "approximately"], ["think", "consider / believe"]];
      const words = pickN(WORDS, 6);
      return {
        pupil: `${drillHead(h, "Formal or informal", who, "Fourth")}
        <div class="pp-box qd-rule"><b>Formal register</b><p>Formal writing avoids contractions (it's → it is), slang and chatty words (loads, stuff, basically). It uses precise vocabulary and often the passive voice (<i>a survey was carried out</i>) to keep the focus on the facts.</p></div>
        ${task(1, "Write a more formal word or phrase for each.")}
        <div class="qd-rows qd-three">${words.map(([w]) => `<div class="qd-row"><span class="qd-say">${w}</span> ${blank(6)}</div>`).join("")}</div>
        ${task(2, "Underline the informal language, then rewrite each sentence for a report.")}
        ${rows.map(([s]) => `<p class="qd-copy">${s}</p>${lines(1)}`).join("")}`,
        answers: answersPage(h, "Formal or informal", words.map(([w, f]) => `${w} → <b>${f}</b>`).concat(rows.map(([s, f]) => `For example: ${f}`)),
          "Task 2 has many right answers: check that contractions, slang and vague words have gone and the meaning is kept.")
      };
    });
  /* ===================== GCSE maths exam climb (England) =====================
     Stage 1 takes a pupil from GCSE grade 1 to grade 3 on the Foundation tier: a baseline, a tracker,
     an exam-style sheet for each of the 14 topics, the "what the exam expects" and technique sheets,
     and one-page mini papers. Questions come from the same bank as the online practice
     (PopActivities.examBank in activities.js), so each print is a fresh set and its answers page is a
     mark scheme: the answer, then which line of working earns which mark. Questions are PopSpell's own,
     not past papers; exam facts are the published GCSE (9 to 1) format, which every board shares. */

  const GX = () => window.PopActivities.examBank;
  const GX_LESSON = slug => `lesson-england-gcse-climb-${slug}`;
  const gxMk = n => `${n} mark${n > 1 ? "s" : ""}`;
  const gxStrip = (what, calc, marks) => `<p class="qd-strip gx-strip"><b>GCSE maths climb</b><span>${what}</span><span>${calc}</span>${marks ? `<span>Total ___ / ${marks}</span>` : "<span>Done ☐</span>"}</p>`;
  // One exam question on paper: the question, a picture, room for working (more for more marks), the answer line and the marks
  const gxQ = (it, i, roomy = 1) => {
    const opts = it.options ? `<p class="gx-opts">Tick one: ${shuffle([it.answer].concat(it.options)).map(o => `<span>☐ ${o}</span>`).join("")}</p>` : "";
    const work = it.options ? 0 : Math.max(0, it.marks - 1) * roomy;
    return `<div class="pp-q gx-q"><p><b>${i}.</b> ${it.q.replace(/ \((£|°C|°|cm²|cm³|cm|g|km|m|degrees|minutes|mph|miles|km\/h|m\/s|g\/cm³|N\/m²|ml|litres|days|years|m²|square units|%)\)$/, "")}${it.calc ? " <i>(calculator)</i>" : ""}</p>
      ${it.pic ? `<div class="gx-pic">${it.pic.replace('class="q-pic"', 'class="pp-pic"')}</div>` : ""}${opts}
      ${work ? `<span class="md-work gx-work" style="height:${+(work * 9).toFixed(1)}mm"></span>` : ""}
      <p class="gx-ans">${it.options ? "" : `Answer ${it.unit === "£" ? "£" : ""}${blank(6)} ${it.unit && it.unit !== "£" ? it.unit : ""}`}<span class="gx-mk">(${gxMk(it.marks)})</span></p></div>`;
  };
  const gxScheme = items => items.map(it => `<b>${it.answer}</b> <span class="gx-of">(${gxMk(it.marks)})</span><br><span class="gx-how">${it.scheme}</span>`);
  const gxTotal = items => items.reduce((t, it) => t + it.marks, 0);
  const gxAfter = `<p class="gx-note"><b>Marking like an examiner:</b> give the method marks for the right working even when the answer is wrong, but no answer marks without it.
    An answer with no working gets full marks only if it is right; a wrong answer with no working gets nothing. Mark on the sheet: ✓ M (method), ✓ A (answer).</p>`;

  // ---------- Start here: the baseline and the tracker ----------

  add("paper-gx-baseline", GX_LESSON("start-here-baseline-and-plan"), "GCSE maths climb: baseline check",
    "Two quick questions on each of the 14 Foundation topics, in the order of the climb. The answers page shows which topics to teach first.", (who, h) => {
      const items = GX().baseline(), T = GX().TOPICS;
      const row = t => { const two = items.filter(it => it.topic === t);
        return `<tr><td class="gx-topic">${t.n}. ${t.short}</td>${two.map((it, j) => `<td><b>${String.fromCharCode(97 + j)}</b> ${it.q.replace(/ \((£|°C|°|cm²|cm³|cm|g|km|m|degrees|minutes|mph|miles)\)$/, "")}${it.options ? ` <i>(${shuffle([it.answer].concat(it.options)).join(" / ")})</i>` : ""}<br><span class="gx-line">${blank(7)}</span></td>`).join("")}</tr>`; };
      return {
        pupil: `${h.sheetHead("Baseline check", who)}${gxStrip("Grade 1 to 3", "No calculator", 28)}
          <p class="gx-intro">Answer what you can, in any order. Leave a question you haven't met yet: that's useful to know, not a fail. Write working anywhere on the page.</p>
          <table class="gx-base">${T.map(row).join("")}</table>`,
        answers: `${answersPage(h, "Baseline check", T.map(t => { const two = items.filter(it => it.topic === t);
            return `<b>${t.n}. ${t.short}</b>: a ${two[0].answer}; b ${two[1].answer} &nbsp; <span class="gx-of">score ___ / 2</span>`; }),
          "One mark each. Copy each topic's score onto the tracker.")}
          <p class="gx-note"><b>What to teach first:</b> the topics scoring 0 or 1, in the climb's order (1 to 14): the early topics carry the most marks at grade 1 to 3, and later topics lean on them. A topic scoring 2 still gets its exam-style sheet as a quick check before you tick it off.</p>`
      };
    });

  add("paper-gx-tracker", GX_LESSON("start-here-baseline-and-plan"), "GCSE maths climb: tracker",
    "One page to plan and track the climb from grade 1 to grade 3: baseline score, lesson, online practice and exam-style sheet for each topic, and mini paper scores.", (who, h) => {
      const cell = '<td class="gx-cell"></td>';
      return {
        pupil: `${h.sheetHead("Road to grade 3: tracker", who)}${gxStrip("Stage 1: Foundation, grade 1 to 3", "Keep this with the pupil's work", 0)}
          <p class="gx-plan">Exam date: ${blank(7)} &nbsp; Weeks left: ${blank(3)} &nbsp; Sessions a week: ${blank(3)} &nbsp; Target grade: <b>3</b> &nbsp; Then: grade 4 and 5 (stage 2)</p>
          <table class="gx-track"><thead><tr><th>Topic, in climb order</th><th>Baseline<br>/ 2</th><th>Lesson<br>(date)</th><th>Online<br>best %</th><th>Exam sheet<br>score</th><th>Secure<br>✓</th></tr></thead>
          <tbody>${GX().TOPICS.map(t => `<tr><td>${t.n}. ${t.title}</td>${cell.repeat(5)}</tr>`).join("")}</tbody></table>
          <p class="gx-plan"><b>Secure</b> means about three-quarters of the exam sheet's marks, with working shown, on two different days.</p>
          <table class="gx-track gx-papers"><thead><tr><th>Mini paper</th><th>Date</th><th>Score</th><th>Topics to go back to</th></tr></thead>
          <tbody>${Array.from({ length: 4 }, () => `<tr>${cell.repeat(4)}</tr>`).join("")}</tbody></table>`,
        answers: lookForPage(h, "Road to grade 3: tracker", [
          "Plan with the baseline: teach topics scoring 0 or 1 first, in the climb's order. The first six (number, calculating, factors, fractions, percentages, ratio) are worth the most at grade 1 to 3.",
          "Each topic: the lesson, then the online practice (aim for 80% or more), then the exam-style sheet marked like an examiner.",
          "Every three or four sessions, a mini paper. Note the topics it shows up and go back to them.",
          "When most topics are secure and mini papers score about half or more, the pupil is working around grade 3. Move on to stage 2 (grades 4 and 5).",
          "Scores here come from PopSpell's work and your marking. They are a guide for planning, not a predicted grade."])
      };
    });

  // ---------- An exam-style sheet for each topic ----------

  // The 14 topics, as in the bank (activities.js), listed here so the sheets exist before the bank loads
  const GX_TOPICS = [["number", "Place value, negatives and rounding"], ["calc", "Calculating without a calculator"], ["factors", "Factors, multiples, primes and powers"],
    ["fractions", "Fractions"], ["percent", "Fractions, decimals and percentages"], ["ratio", "Ratio, proportion and best buys"],
    ["algebra", "Algebra: simplify, substitute and expand"], ["equations", "Equations, inequalities and sequences"], ["graphs", "Coordinates and straight-line graphs"],
    ["measures", "Units, time and speed"], ["angles", "Angles and shapes"], ["area", "Perimeter, area and volume"], ["probability", "Probability"], ["statistics", "Averages and charts"]];
  GX_TOPICS.forEach(([slug, title], i) => {
    const t = { id: `gf-${slug}`, n: i + 1, title };
    add(`paper-gx-${slug}`, GX_LESSON(slug), `Exam practice ${t.n}: ${t.title}`,
      `Seven exam-style questions with marks, easiest first, and a mark-scheme answers page. New numbers every print.`, (who, h) => {
        const items = GX().items(t.id, 7).sort((a, b) => a.marks - b.marks || (a.pic ? 1 : 0) - (b.pic ? 1 : 0));
        const anyCalc = items.some(it => it.calc), total = gxTotal(items);
        return {
          pupil: `${h.sheetHead(`Exam practice: ${t.title}`, who)}${gxStrip(`Topic ${t.n} of 14`, anyCalc ? "Calculator only where it says" : "No calculator", total)}
            ${items.map((it, i) => gxQ(it, i + 1)).join("")}`,
          answers: answersPage(h, `Exam practice: ${t.title}`, gxScheme(items), `Total ${total} marks. The answer, then where each mark comes from.`, gxAfter)
        };
      });
  });

  // ---------- What the exam expects, and exam technique ----------

  add("paper-gx-expects", GX_LESSON("what-the-exam-expects"), "What the exam expects: grade 1 to 3",
    "The GCSE maths Foundation exam in a page: the papers, what a grade 3 takes, where marks come from, and a model answer marked line by line.", (who, h) => ({
      pupil: `${h.sheetHead("What the exam expects", who)}${gxStrip("Grade 1 to 3", "Read, then talk it through", 0)}
        ${box("The exam", `<p>GCSE maths (9 to 1), Foundation tier: <b>three papers</b>, each <b>1 hour 30 minutes</b> and <b>80 marks</b>. Paper 1 is <b>non-calculator</b>; papers 2 and 3 allow a calculator. Foundation grades go from 1 to 5. Every exam board (AQA, Edexcel, OCR) uses this shape.</p>`)}
        ${box("What a grade 3 takes", `<p>Grade boundaries change every year, but a grade 3 has usually needed somewhere around a third to two-fifths of the 240 marks, and a grade 4 roughly half. So a grade 3 does <b>not</b> need every question: it needs the marks that are there for the taking.</p>
          <p>Half the marks test <b>doing maths you've been taught</b> (work out, simplify, solve). A quarter test <b>reasoning</b> (explain, show that, give a reason) and a quarter <b>solving problems</b> in context (best buys, plans, costs).</p>`)}
        ${box("Where marks come from", `<p><b>M</b> marks are for a correct method, even if the answer then goes wrong. <b>A</b> marks are for the right answer, and need the method. <b>B</b> marks are for a fact or value on its own.</p>
          <p><b>So: always write your working.</b> A wrong answer with working can still score; a wrong answer on its own scores nothing.</p>`)}
        ${box("A model answer", `<p><b>Question:</b> A jacket costs £60. It is reduced by 35% in a sale. Work out the sale price. <i>(3 marks)</i></p>
          <p><b>Answer A</b> (3 marks): 10% = £6, 30% = £18, 5% = £3, so 35% = £21 <b>M1</b>. £60 − £21 <b>M1</b> = £39 <b>A1</b>.</p>
          <p><b>Answer B</b> (2 marks): 10% = £6, 30% = £18, 5% = £3, 35% = £22 <b>M1</b> (slip in adding). £60 − £22 <b>M1</b> = £38 <b>✗</b>.</p>
          <p><b>Answer C</b> (0 marks): £38. No working, wrong answer.</p>`)}
        ${box("On the day", `<p>Read each question twice and underline what it asks for. Do the ones you can first, then come back. Never leave a gap: write the first step. Check units, money to 2 decimal places, and that the answer is sensible.</p>`)}`,
      answers: lookForPage(h, "What the exam expects", [
        "Talk through the model answers: why does B still get 2 marks? (The method was right; only the adding slipped.) Why does C get nothing?",
        "Ask the pupil to say, in their own words, what M, A and B marks are for.",
        "Exam facts are the GCSE (9 to 1) Foundation format shared by AQA, Edexcel and OCR. Check the exam board's own page for this year's dates and last year's grade boundaries.",
        "Grade boundaries quoted are rough recent ranges, to show a 3 is within reach; they are not a promise for any year."])
    }));

  const GX_WORDS = [["Write down", "The answer only. No working needed: it's usually 1 mark."], ["Work out / Calculate", "Show your working, then the answer."],
    ["Estimate", "Round each number first (usually to 1 significant figure), then work it out. An exact answer gets no marks."],
    ["Simplify", "Collect terms or cancel to the simplest form."], ["Solve", "Find the value of the letter, step by step."], ["Expand", "Multiply out the brackets."],
    ["Factorise", "Put brackets back in: take out the common factor."], ["Show that", "Every step written down, ending with the number you were given."],
    ["Explain / Give a reason", "Write a sentence. In angles, use the proper reason (\"angles on a straight line add up to 180°\")."],
    ["Is … correct? / Which is better value?", "Work it out, then say yes or no and why. The decision alone gets no marks."]];
  add("paper-gx-command-words", GX_LESSON("what-the-exam-expects"), "Exam command words and showing working",
    "What each command word asks for, then three answers for the pupil to mark like an examiner. The questions change every print.", (who, h) => {
      const pool = ["gf-percent", "gf-ratio", "gf-fractions", "gf-equations", "gf-area", "gf-statistics"].map(id => GX().items(id, 1, it => it.marks >= 2 && !it.options && !it.pic)[0]).filter(Boolean);
      const three = shuffle(pool).slice(0, 3);
      return {
        pupil: `${h.sheetHead("Command words and showing working", who)}${gxStrip("Grade 1 to 3", "No calculator", 0)}
          <table class="gx-words">${GX_WORDS.map(([w, d]) => `<tr><th>${w}</th><td>${d}</td></tr>`).join("")}</table>
          <p class="qd-task"><span class="qd-n">1</span> Underline the command word in each question below. What does it ask you to do?</p>
          <p class="qd-task"><span class="qd-n">2</span> Answer each question. Show every step: each line can earn a mark.</p>
          ${three.map((it, i) => gxQ(it, i + 1)).join("")}`,
        answers: answersPage(h, "Command words and showing working", gxScheme(three), "Mark the pupil's working against each scheme, then ask: which marks would they have kept if the last step had slipped?", gxAfter)
      };
    });

  add("paper-gx-calculator", GX_LESSON("what-the-exam-expects"), "Calculator paper skills",
    "Six calculator questions that catch people out: brackets, money, rounding at the end, time as a decimal, fractions and checking with an estimate.", (who, h) => {
      const a = rand(40) + 21, b = rand(9) + 2, c = rand(7) + 3, d = 2 + rand(8), e = rand(80) + 15, pr = (rand(400) + 120) / 100;
      const [hrs, mins] = pick([[2.75, "2 hours 45 minutes"], [1.4, "1 hour 24 minutes"], [3.2, "3 hours 12 minutes"], [0.85, "51 minutes"]]);
      const items = [
        [`Work out (${a} + ${b}) ÷ ${c}. Give your answer to 1 decimal place.`, fixDp(((a + b) / c), 1), `Type the brackets, or press = after the top: ${a + b} ÷ ${c} = ${fixDp(((a + b) / c), 3)}… → ${fixDp(((a + b) / c), 1)}. Without brackets the calculator does ${b} ÷ ${c} first.`],
        [`Work out ${d} × £${fixDp(pr, 2)}. Give your answer in pounds.`, `£${fixDp((d * pr), 2)}`, `The display may show ${+fixDp((d * pr), 2)}: money always has 2 decimal places, £${fixDp((d * pr), 2)}.`],
        [`Work out √${e} × ${b}. Give your answer to 2 decimal places.`, fixDp((Math.sqrt(e) * b), 2), `Keep the full √${e} on the screen and round only at the end: ${fixDp((Math.sqrt(e) * b), 2)}. Rounding √${e} first gives a different answer.`],
        [`A calculator shows ${hrs} hours. Write this in hours and minutes.`, mins, `Only the decimal part is minutes: ${gfrac(hrs)} × 60. Not ${String(hrs).split(".")[1]} minutes.`],
        [`Work out 3/8 + 2/5 using the fraction button. Give your answer as a fraction.`, "31/40", "Use the fraction key (a b/c or ▭/▭). 15/40 + 16/40 = 31/40."],
        [`Kai works out 48.7 × 21.3 and gets 10 373.1. Use an estimate to show he is wrong.`, "50 × 20 = 1000, so 10 373.1 is about ten times too big (it is 1037.31)", "1 mark for the estimate 50 × 20 = 1000, 1 mark for saying it doesn't match."]];
      return {
        pupil: `${h.sheetHead("Calculator paper skills", who)}${gxStrip("Grade 1 to 3", "Calculator", 12)}
          ${box("Calculator habits that save marks", `<p>Use brackets for a sum on top of a fraction. Keep long decimals on the screen and round only at the end. Write money with 2 decimal places. A decimal of an hour is not minutes: × 60. Write down what you typed, so a slip still earns method marks. Estimate first, then check the answer is near it.</p>`)}
          ${items.map(([q], i) => `<div class="pp-q gx-q"><p><b>${i + 1}.</b> ${q}</p><span class="md-work gx-work" style="height:9mm"></span><p class="gx-ans">Answer ${blank(8)}<span class="gx-mk">(2 marks)</span></p></div>`).join("")}`,
        answers: answersPage(h, "Calculator paper skills", items.map(([, ans, how]) => `<b>${ans}</b><br><span class="gx-how">${how}</span>`), "2 marks each: 1 for the working or what was typed, 1 for the answer in the form asked.")
      };
    });
  const gfrac = x => String(Math.round((x % 1) * 100) / 100);

  // ---------- Mini papers ----------

  // One page, mixed topics in climb order, a fresh paper every print
  const gxPaper = (keep, n = 7) => {
    const T = shuffle(GX().TOPICS).slice(0, n).sort((a, b) => a.n - b.n);
    return T.map(t => GX().items(t.id, 1, keep)[0] || GX().items(t.id, 1)[0]).sort((a, b) => a.marks - b.marks);
  };
  [["noncalc", "Mini paper: non-calculator", "Seven questions from across the topics, like paper 1: no calculator. About 20 minutes.", it => !it.calc && it.marks >= 2 && !it.pic, "No calculator"],
    ["calc", "Mini paper: calculator", "Seven questions from across the topics, like papers 2 and 3, with a calculator. About 20 minutes.", it => it.marks >= 2 && !it.pic, "Calculator allowed"],
    ["problems", "Mini paper: problem solving", "Five longer problems in context (3 or 4 marks each), where the marks are for planning the steps and showing them. About 20 minutes.", it => it.ps && !it.pic, "Calculator allowed"]]
    .forEach(([slug, title, detail, keep, calc]) => add(`paper-gx-mini-${slug}`, GX_LESSON("mini-papers"), title, detail, (who, h) => {
      const items = slug === "problems"
        ? shuffle(GX().TOPICS).map(t => GX().items(t.id, 1, keep)[0]).filter(Boolean).slice(0, 5).sort((a, b) => a.marks - b.marks)
        : gxPaper(keep);
      const total = gxTotal(items);
      return {
        pupil: `${h.sheetHead(title.replace("Mini paper: ", "Mini paper, "), who)}${gxStrip("Grade 1 to 3", calc, total)}
          <p class="gx-intro">Like the real exam: show your working on every question. You may do them in any order.</p>
          ${items.map((it, i) => gxQ(Object.assign({}, it, { calc: false }), i + 1, slug === "problems" ? 1.4 : 1)).join("")}`,
        answers: answersPage(h, title, gxScheme(items), `Total ${total} marks. Note the topic of each question dropped on the tracker.`, gxAfter)
      };
    }));

  // ===================== Stages 2 and 3: grades 4 and 5, then Higher (grades 6 to 9) =====================
  // The same kinds of sheet as stage 1, for each later stage: a stage check, a tracker, an exam-style
  // sheet for each topic, what the exam expects at that stage, and mini papers.
  const GX_LATER = [
    { key: "g5", n: 2, grades: "4 and 5", name: "Grades 4 and 5", tag: "grades 4 and 5", target: 5, tier: "Foundation or Higher",
      topics: [["indices", "Index laws and standard form"], ["growth", "Percentage change, reverse percentages and interest"], ["proportion", "Ratio problems and proportion"],
        ["brackets", "Expanding and factorising"], ["solving", "Harder equations, simultaneous equations and formulae"], ["sequences", "Sequences and the nth term"],
        ["lines", "Gradients, straight lines and quadratic graphs"], ["pythagoras", "Pythagoras' theorem"], ["trig", "Trigonometry in right-angled triangles"],
        ["circles", "Circles, cylinders and prisms"], ["polygons", "Polygons, bearings and similar shapes"], ["compound", "Speed, density and pressure"],
        ["trees", "Tree diagrams, Venn diagrams and relative frequency"], ["grouped", "Grouped data and comparing distributions"]] },
    { key: "gh", n: 3, grades: "6 to 9", name: "Higher, grades 6 to 9", tag: "Higher", target: 7, tier: "Higher",
      topics: [["surds", "Surds, and negative and fractional indices"], ["quadratics", "Solving quadratic equations"], ["algebra", "Algebraic fractions and harder simultaneous equations"],
        ["functions", "Functions, iteration and harder sequences"], ["graphs", "Perpendicular lines, circles and turning points"], ["variation", "Direct and inverse proportion, and bounds"],
        ["trig", "Sine rule, cosine rule and 3D trigonometry"], ["circles", "Circle theorems"], ["solids", "Arcs, sectors, cones and spheres"],
        ["similar", "Similar shapes: lengths, areas and volumes, and congruence"], ["vectors", "Vectors"], ["probability", "Conditional probability and set notation"],
        ["statistics", "Histograms, cumulative frequency and box plots"], ["proof", "Proof, recurring decimals and quadratic inequalities"]] }
  ];
  // A later stage's topic slug is its id after the stage key: g5-indices → g5-indices (slugs repeat across stages, so the key stays)
  const gxStrip2 = (st, what, calc, marks) => gxStrip(`${st.name}${what ? `: ${what}` : ""}`, calc, marks);
  const gxPlain = q => q.replace(/ \((£|°C|°|cm²|cm³|cm|g|km|m|degrees|minutes|mph|miles|km\/h|m\/s|g\/cm³|N\/m²|ml|litres|days|years|m²|square units|%)\)$/, "");

  GX_LATER.forEach(st => {
    const L = slug => GX_LESSON(`${st.key}-${slug}`);
    const T = () => GX().stage(st.key).topics;

    add(`paper-gx-${st.key}-check`, L("start-here"), `GCSE maths climb: stage ${st.n} check (${st.tag})`,
      `One exam question on each of the 14 topics for ${st.tag}, in the order of the climb. The answers page shows which topics to work on first.`, (who, h) => {
        // A rare draw of long questions and mark schemes can push the answers onto a third A4 page, so draw
        // ten checks and keep the shortest
        const size = list => list.reduce((t, it) => t + it.q.length + it.scheme.length + (it.options ? it.options.join(" / ").length + String(it.answer).length : 0), 0);
        const items = Array.from({ length: 10 }, () => GX().check(st.key)).sort((x, y) => size(x) - size(y))[0];
        return {
          pupil: `${h.sheetHead(`Stage ${st.n} check`, who)}${gxStrip2(st, "", "Calculator allowed", gxTotal(items))}
            <p class="gx-intro">Answer what you can, in any order, and write your working beside each question. A topic you haven't met yet is useful to know, not a fail.</p>
            <table class="gx-base gx-check">${items.map(it => `<tr><td class="gx-topic">${it.topic.n}. ${it.topic.short}</td><td>${gxPlain(it.q)}${it.options ? ` <i>(${shuffle([it.answer].concat(it.options)).join(" / ")})</i>` : ""}<br><span class="gx-line">${blank(7)} <span class="gx-mk">(${gxMk(it.marks)})</span></span></td></tr>`).join("")}</table>`,
          answers: `${answersPage(h, `Stage ${st.n} check`, items.map(it => `<b>${it.topic.short}</b>: ${it.answer} <span class="gx-of">(${gxMk(it.marks)})</span><br><span class="gx-how">${it.scheme}</span>`), "Copy each topic's score onto the stage tracker. Work first on the topics that lost marks, in the climb's order.")}`
        };
      });

    add(`paper-gx-${st.key}-tracker`, L("start-here"), `GCSE maths climb: stage ${st.n} tracker (${st.tag})`,
      `One page to plan and track stage ${st.n}: the check score, lesson, online practice and exam-style sheet for each topic, and mini paper scores.`, (who, h) => {
        const cell = '<td class="gx-cell"></td>';
        return {
          pupil: `${h.sheetHead(`Road to grade ${st.target}: tracker`, who)}${gxStrip2(st, "", "Keep this with the pupil's work", 0)}
            <p class="gx-plan">Exam date: ${blank(7)} &nbsp; Tier: ${blank(5)} &nbsp; Sessions a week: ${blank(3)} &nbsp; Target grade: <b>${st.n === 2 ? "4, then 5" : "6 and up"}</b>${st.n === 2 ? " &nbsp; Then: Higher (stage 3)" : ""}</p>
            <table class="gx-track"><thead><tr><th>Topic, in climb order</th><th>Check<br>marks</th><th>Lesson<br>(date)</th><th>Online<br>best %</th><th>Exam sheet<br>score</th><th>Secure<br>✓</th></tr></thead>
            <tbody>${st.topics.map(([, title], i) => `<tr><td>${i + 1}. ${title}</td>${cell.repeat(5)}</tr>`).join("")}</tbody></table>
            <p class="gx-plan"><b>Secure</b> means about three-quarters of the exam sheet's marks, with working shown, on two different days.</p>
            <table class="gx-track gx-papers"><thead><tr><th>Mini paper</th><th>Date</th><th>Score</th><th>Topics to go back to</th></tr></thead>
            <tbody>${Array.from({ length: 4 }, () => `<tr>${cell.repeat(4)}</tr>`).join("")}</tbody></table>`,
          answers: lookForPage(h, `Road to grade ${st.target}: tracker`, [
            "Plan with the stage check: work on the topics that lost marks first, in the climb's order.",
            "Each topic: the lesson, then the online practice (aim for 80% or more), then the exam-style sheet marked like an examiner.",
            "Every three or four sessions, a mini paper. Note the topics it shows up and go back to them.",
            st.n === 2 ? "Most topics secure and mini papers at about two-thirds or more: the pupil is working around grade 5. Talk about the tier, and move to stage 3 if they're sitting Higher."
              : "Higher marks come from accuracy and full method on long questions: re-do the mini paper questions that lost marks, not just new ones.",
            "Scores here come from PopSpell's work and your marking. They are a guide for planning, not a predicted grade."])
        };
      });

    st.topics.forEach(([slug, title], i) => {
      add(`paper-gx-${st.key}-${slug}`, L(slug), `Exam practice (${st.tag}) ${i + 1}: ${title}`,
        "Six exam-style questions with marks, easiest first, and a mark-scheme answers page. New numbers every print.", (who, h) => {
          // At most two pictures, so the page fits A4 (every question says all it needs in words)
          let pics = 0;
          const items = GX().items(`${st.key}-${slug}`, 6).sort((a, b) => a.marks - b.marks || (a.pic ? 1 : 0) - (b.pic ? 1 : 0))
            .map(it => (it.pic && ++pics > 2 ? Object.assign({}, it, { pic: "" }) : it));
          const anyCalc = items.some(it => it.calc), total = gxTotal(items);
          return {
            pupil: `${h.sheetHead(`Exam practice: ${title}`, who)}${gxStrip2(st, `topic ${i + 1} of 14`, anyCalc ? "Calculator only where it says" : "No calculator", total)}
              ${items.map((it, j) => gxQ(it, j + 1)).join("")}`,
            answers: answersPage(h, `Exam practice: ${title}`, gxScheme(items), `Total ${total} marks. The answer, then where each mark comes from.`, gxAfter)
          };
        });
    });

    [["noncalc", "Mini paper: non-calculator", "Six questions from across the topics, like paper 1: no calculator. About 20 minutes.", it => !it.calc && it.marks >= 2 && !it.pic, "No calculator"],
      ["calc", "Mini paper: calculator", "Six questions from across the topics, like papers 2 and 3, with a calculator. About 20 minutes.", it => it.marks >= 2 && !it.pic, "Calculator allowed"],
      ["problems", "Mini paper: problem solving", "Five longer problems (3 or 4 marks each), where the marks are for planning the steps and showing them. About 20 minutes.", it => it.ps && !it.pic, "Calculator allowed"]]
      .forEach(([slug, title, detail, keep, calc]) => add(`paper-gx-${st.key}-mini-${slug}`, L("mini-papers"), `${title} (${st.tag})`, detail, (who, h) => {
        const pickFrom = shuffle(T());
        const items = (slug === "problems" ? pickFrom.map(t => GX().items(t.id, 1, keep)[0]).filter(Boolean).slice(0, 5)
          : pickFrom.map(t => GX().items(t.id, 1, keep)[0]).filter(Boolean).slice(0, 6)).sort((a, b) => a.marks - b.marks);
        const total = gxTotal(items);
        return {
          pupil: `${h.sheetHead(`${title.replace("Mini paper: ", "Mini paper, ")}`, who)}${gxStrip2(st, "", calc, total)}
            <p class="gx-intro">Like the real exam: show your working on every question. You may do them in any order.</p>
            ${items.map((it, j) => gxQ(Object.assign({}, it, { calc: false }), j + 1, slug === "problems" ? 1.3 : 1)).join("")}`,
          answers: answersPage(h, `${title} (${st.tag})`, gxScheme(items), `Total ${total} marks. Note the topic of each question dropped on the tracker.`, gxAfter)
        };
      }));
  });

  // ---------- What the exam expects at grades 4 and 5, and at Higher ----------

  add("paper-gx-g5-expects", GX_LESSON("g5-what-the-exam-expects"), "What the exam expects: grades 4 and 5",
    "Grades 4 and 5 in a page: what a standard and a strong pass take, choosing Foundation or Higher, the habits that earn the extra marks, and a model answer marked line by line.", (who, h) => ({
      pupil: `${h.sheetHead("What the exam expects: grades 4 and 5", who)}${gxStrip("Grades 4 and 5", "Read, then talk it through", 0)}
        ${box("Why 4 and 5 matter", `<p>A <b>4 is a standard pass</b> and a <b>5 a strong pass</b>. In England, a student without a 4 at 16 keeps studying maths and resits it after Year 11, and many college courses and sixth forms ask for a 4 or 5.</p>`)}
        ${box("Foundation or Higher?", `<p>Both tiers can give a 4 or 5. <b>Foundation</b> goes up to grade 5 and its questions are more familiar, so it is the safer road to a 4. <b>Higher</b> goes from 4 to 9 (with a 3 allowed just below), and a 4 or 5 needs fewer of its marks, but every question is harder. The topics on this stage are the ones both tiers share. Decide the tier with the teacher, using mini paper results.</p>`)}
        ${box("Roughly what it takes", `<p>Boundaries change every year. Recently, on Foundation, a 4 has needed somewhere around two-fifths to a half of the 240 marks and a 5 around three-fifths or more. On Higher, a 4 has needed around a fifth and a 5 around a third. Check last year's boundaries on the exam board's website.</p>`)}
        ${box("The habits that lift a 3 to a 4 and 5", `<p><b>Finish multi-step questions:</b> 3, 4 and 5 mark questions are where these grades are won; write each step even if you can't see the end. <b>Use multipliers</b> (× 1.15, × 0.85) for percentages. <b>Know the formulae</b>, even if a formulae sheet is given, so you spend time using them, not finding them. <b>Round only at the end</b>, and give the accuracy asked for.</p>`)}
        ${box("A model answer", `<p><b>Question:</b> After a 20% rise a bike costs £300. Work out the price before the rise. <i>(3 marks)</i></p>
          <p><b>Answer A</b> (3 marks): £300 is 120% <b>M1</b>. 1% = £300 ÷ 120 = £2.50 <b>M1</b>. 100% = £250 <b>A1</b>.</p>
          <p><b>Answer B</b> (0 marks): 20% of £300 = £60, £300 − £60 = £240. Taking 20% of the new price is the wrong method, so no method marks.</p>`)}`,
      answers: lookForPage(h, "What the exam expects: grades 4 and 5", [
        "Talk through why answer B scores nothing: the method itself is wrong, so there is nothing to give method marks for.",
        "Ask which tier the pupil is sitting and why. If unsure, compare their stage 2 mini paper scores on a Foundation-style and a Higher-style paper.",
        "Exam facts are the GCSE (9 to 1) format shared by AQA, Edexcel and OCR. Grade boundaries quoted are rough recent ranges; check the board's site for this year's details and whether a formulae sheet is given.",
        "The resit rule in England: students without a grade 4 by 16 continue maths post-16 (check the current funding guidance for the detail)."])
    }));

  add("paper-gx-gh-expects", GX_LESSON("gh-what-the-exam-expects"), "What the exam expects: Higher, grades 6 to 9",
    "The Higher paper in a page: what grades 6 to 9 take, where top marks are lost, exact answers and proof, and a model answer marked line by line.", (who, h) => ({
      pupil: `${h.sheetHead("What the exam expects: Higher", who)}${gxStrip("Higher, grades 6 to 9", "Read, then talk it through", 0)}
        ${box("The Higher papers", `<p>Three papers, each <b>1 hour 30 minutes</b> and <b>80 marks</b>; paper 1 non-calculator. Grades 4 to 9 (with a 3 allowed just below 4). Boundaries change every year: recently a 7 has needed somewhere around half the marks and a 9 around three-quarters or more. Check last year's boundaries on the exam board's website.</p>`)}
        ${box("Where top grades are won and lost", `<p><b>Accuracy:</b> keep full values on the calculator and give the accuracy asked (3 significant figures if none is given). <b>Exact answers:</b> "in terms of π" or "in surd form" means no decimals. <b>Show that:</b> every step written, ending with the value given. <b>Proof:</b> use n for any number, and finish with the form that shows the result (for example 2(n + 1) is even). An example is never a proof.</p>`)}
        ${box("The long questions", `<p>The last questions of each paper join two or three topics (for example similar shapes then volume, or a quadratic from an area). Plan first: what do I need, what do I know, which topic links them? Write each step: these questions have 4 or 5 marks, and most are for method.</p>`)}
        ${box("A model answer", `<p><b>Question:</b> Solve x² + 4x − 7 = 0, giving your answers to 2 decimal places. <i>(3 marks)</i></p>
          <p><b>Answer A</b> (3 marks): x = (−4 ± √(16 + 28)) ÷ 2 <b>M1</b> = (−4 ± √44) ÷ 2 <b>M1</b>; x = 1.32 or x = −5.32 <b>A1</b>.</p>
          <p><b>Answer B</b> (1 mark): x = −4 ± √(16 − 28) ÷ 2 <b>M1</b> for the formula, then the sign of c is lost (−4ac is +28 here) and the √ of a negative stops the answer.</p>`)}`,
      answers: lookForPage(h, "What the exam expects: Higher", [
        "Talk through answer B: where exactly did it go wrong, and which mark did it keep? (The formula was set up, then −4 × 1 × (−7) became −28.)",
        "Ask the pupil to show what \"in terms of π\", \"exact\" and \"show that\" ask for, with an example of each.",
        "Grade boundaries quoted are rough recent ranges to show what a grade takes; check the board's site for this year's details and whether a formulae sheet is given."])
    }));

  // ---------- A route for a pupil working on their own ----------

  add("paper-gx-route", GX_LESSON("my-next-step"), "GCSE maths climb: my route from grade 1 to 9",
    "One page for a pupil working on their own (at home, or homeschooled): the three stages, what to do in each session, how to mark their own work and when to move on.", (who, h) => ({
      pupil: `${h.sheetHead("My route: grade 1 to 9", who)}${gxStrip("GCSE maths climb", "Self-guided", 0)}
        ${box("The three stages", `<p><b>Stage 1, grades 1 to 3</b> (Foundation): number, fractions, percentages, ratio, basic algebra, shape and data. <b>Stage 2, grades 4 and 5</b>: what both tiers share, from standard form to trigonometry. <b>Stage 3, grades 6 to 9</b> (Higher only): surds, quadratics, circle theorems, vectors, proof and more. Start where your check says; you don't have to go to the top.</p>`)}
        ${box("Each session (about 45 minutes)", `<p><b>1.</b> Open <b>popspell.com/climb.html</b> and press <b>My next step</b>. <b>2.</b> Do what it says: the stage check, a topic's practice, or a mini paper. <b>3.</b> After every question, read the mark scheme, even when you were right: it shows which lines earn marks. <b>4.</b> Write any question you got wrong in your notebook, with the right working, and try it again next session.</p><p><b>No internet, or rather work on paper?</b> Download the pack for your stage from <b>popspell.com/pack.html</b>: every sheet, a plan to tick off, and the answers at the back.</p>`)}
        ${box("Marking your own work", `<p>Each question says its marks. Give yourself the marks for each step you wrote that matches the mark scheme, even if your final answer was wrong. No working, wrong answer: no marks. Be strict: the exam will be.</p>`)}
        ${box("When to move on", `<p>A topic is <b>secure</b> when you score about three-quarters of the marks in one set of its practice (on paper, aim to do it twice on different days). When all of a stage's topics are secure, do a mini paper. Scoring about half or more on it? Start the next stage.</p>`)}
        <p class="gx-plan">My exam date: ${blank(7)} &nbsp; My target grade: ${blank(3)} &nbsp; Stage I'm on: ${blank(3)} &nbsp; Sessions a week: ${blank(3)}</p>`,
      answers: lookForPage(h, "My route: grade 1 to 9", [
        "For the adult at home: the climb page keeps progress on this device only, in this browser. Nothing is sent anywhere, so use the same device each time.",
        "Check in once a week: look at the topics marked secure on the climb page, and ask the pupil to explain one question they got wrong and how they fixed it.",
        "If a topic stays below half its marks after three sessions, it needs teaching, not more practice: use the topic's lesson in PopSpell's library, or ask a tutor.",
        "Scores are a guide for planning, not a predicted grade."])
    }));

  /* ===================== SQA maths exam climb (Scotland) =====================
     The GCSE climb's sheets in Scotland's terms, for S4 to S6: National 4 skills, then National 5, then
     Higher, then Advanced Higher. For each stage: a check, a tracker, an exam-style sheet for each of its 14 topics, "what the
     exam expects", and mini papers; then an exam technique sheet and a route for a pupil working alone.
     Questions come from PopActivities.examBank.scotland (activities.js), so every print is a fresh set, and
     the answers pages are marked the SQA way, one bullet a mark. Questions are PopSpell's own, never SQA
     past papers. Exam facts are from SQA's course specifications (2023 onwards). */

  const SQX = () => window.PopActivities.examBank.scotland;
  const SQ_LESSON = slug => `lesson-sqa-climb-${slug}`;
  const sqStrip = (what, calc, marks) => `<p class="qd-strip gx-strip"><b>SQA maths climb</b><span>${what}</span><span>${calc}</span>${marks ? `<span>Total ___ / ${marks}</span>` : "<span>Done ☐</span>"}</p>`;
  const sqAfter = `<p class="gx-note"><b>Marking the SQA way:</b> each bullet (•1, •2…) is one mark for one step, so give each step its mark even when the final answer is wrong.
    An error is followed through: later steps done correctly with a wrong value still earn their marks. An answer with no working may get no marks at all. Tick each bullet you award.</p>`;

  // The stages and their 14 topics, as in the bank (activities.js), listed here so the sheets exist before the bank loads
  const SQ_STAGE_LIST = [
    { key: "n4", n: 1, course: "National 4", name: "National 4 skills", next: "National 5",
      topics: [["number", "Whole numbers, negatives, rounding and significant figures"], ["calc", "Calculating without a calculator"], ["fractions", "Fractions and mixed numbers"],
        ["percent", "Percentages"], ["ratio", "Ratio and proportion"], ["algebra", "Expressions and formulae"], ["equations", "Equations and inequations"],
        ["graphs", "Coordinates, straight-line graphs and gradient"], ["measures", "Time, speed and measurement"], ["angles", "Angles, shapes, bearings and scale"],
        ["area", "Area, volume and circles"], ["pythagoras", "Pythagoras' theorem"], ["trig", "Right-angled trigonometry"], ["data", "Statistics and probability"]] },
    { key: "n5", n: 2, course: "National 5", name: "National 5", next: "Higher",
      topics: [["surds", "Surds, indices and scientific notation"], ["percent", "Percentages, appreciation and depreciation, and mixed numbers"], ["brackets", "Expanding, factorising and completing the square"],
        ["fractions", "Algebraic fractions"], ["equations", "Equations, inequations and changing the subject"], ["simultaneous", "Simultaneous equations"], ["lines", "Straight lines and gradient"],
        ["quadratics", "Quadratic functions and equations"], ["shapes", "Pythagoras, angles and similarity"], ["solids", "Arcs, sectors and volumes"],
        ["trig", "Trigonometry: area, sine rule, cosine rule and bearings"], ["trigeq", "Trigonometric graphs, equations and identities"], ["vectors", "Vectors"], ["statistics", "Statistics: comparing data and lines of best fit"]] },
    { key: "nh", n: 3, course: "Higher", name: "Higher", next: "Advanced Higher",
      topics: [["lines", "The straight line"], ["functions", "Functions: composite, inverse and domain"], ["graphs", "Graphs of functions and transformations"],
        ["polynomials", "Polynomials and the factor theorem"], ["quadratics", "Quadratic theory: discriminant, inequations and tangency"], ["recurrence", "Recurrence relations"],
        ["differentiation", "Differentiation"], ["calculus", "Stationary points, optimisation and rates of change"], ["integration", "Integration and area"],
        ["trig", "Radians, exact values and trigonometric equations"], ["formulae", "Addition and double angle formulae, and the wave function"], ["circles", "The circle"],
        ["vectors", "Vectors in three dimensions"], ["logs", "Logarithms and exponentials"]] },
    { key: "ah", n: 4, course: "Advanced Higher", name: "Advanced Higher", next: "",
      topics: [["algebra", "Partial fractions and the binomial theorem"], ["differentiation", "Differentiation: product, quotient and chain rules"],
        ["implicit", "Implicit, parametric and inverse trig differentiation"], ["integration", "Integration: standard results, substitution and partial fractions"],
        ["parts", "Integration by parts, volumes and integration in context"], ["de1", "First-order differential equations"], ["de2", "Second-order differential equations"],
        ["functions", "Functions and graphs: asymptotes, odd and even, modulus"], ["series", "Sequences, series and Maclaurin expansions"], ["proof", "Proof and number theory"],
        ["matrices", "Matrices: products, determinants, inverses and transformations"], ["systems", "Systems of equations: Gaussian elimination"],
        ["vectors", "Vectors: the vector product, lines and planes"], ["complex", "Complex numbers and de Moivre's theorem"]] }
  ];

  SQ_STAGE_LIST.forEach(st => {
    const L = slug => SQ_LESSON(`${st.key}-${slug}`);
    const T = () => SQX().stage(st.key).topics;

    add(`paper-sq-${st.key}-check`, L("start-here"), `SQA maths climb: ${st.course} check`,
      `One exam question on each of the 14 ${st.course} topics, in the order of the climb. The answers page shows which topics to work on first.`, (who, h) => {
        // A draw of long questions and mark schemes can push a page onto another sheet, so draw again (up to 80 times)
        // and keep the shortest, stopping once the questions are no longer than a normal check
        const size = list => list.reduce((t, it) => t + it.q.length + 2 * (it.scheme.length + String(it.answer).length) + (it.options ? it.options.join(" / ").length + String(it.answer).length : 0), 0);
        let items = SQX().check(st.key);
        for (let i = 0; i < 80 && size(items) > 3300; i++) { const next = SQX().check(st.key); if (size(next) < size(items)) items = next; }
        return {
          pupil: `${h.sheetHead(`${st.course} check`, who)}${sqStrip(st.name, "Calculator allowed", gxTotal(items))}
            <p class="gx-intro">Answer what you can, in any order, and write your working beside each question. A topic you haven't met yet is useful to know, not a fail.</p>
            <table class="gx-base gx-check">${items.map(it => `<tr><td class="gx-topic">${it.topic.n}. ${it.topic.short}</td><td>${gxPlain(it.q)}${it.options ? ` <i>(${shuffle([it.answer].concat(it.options)).join(" / ")})</i>` : ""}<br><span class="gx-line">${blank(7)} <span class="gx-mk">(${gxMk(it.marks)})</span></span></td></tr>`).join("")}</table>`,
          answers: `${answersPage(h, `${st.course} check`, items.map(it => `<b>${it.topic.short}</b>: ${it.answer} <span class="gx-of">(${gxMk(it.marks)})</span><br><span class="gx-how">${it.scheme.replace(/ \(1 mark\)/g, "")}</span>`), "Each bullet is one mark. Copy each topic's score onto the tracker. Work first on the topics that lost marks, in the climb's order.")}`
        };
      });

    add(`paper-sq-${st.key}-tracker`, L("start-here"), `SQA maths climb: ${st.course} tracker`,
      `One page to plan and track ${st.name}: the check score, lesson, online practice and exam-style sheet for each topic, and mini paper scores.`, (who, h) => {
        const cell = '<td class="gx-cell"></td>';
        return {
          pupil: `${h.sheetHead(`${st.name}: tracker`, who)}${sqStrip(st.name, "Keep this with the pupil's work", 0)}
            <p class="gx-plan">${st.n === 1 ? "Aiming for National 5 in: " : "Exam date: "}${blank(7)} &nbsp; Sessions a week: ${blank(3)} &nbsp; Target grade: ${blank(3)}${st.next ? ` &nbsp; Then: ${st.next}` : ""}</p>
            <table class="gx-track"><thead><tr><th>Topic, in climb order</th><th>Check<br>marks</th><th>Lesson<br>(date)</th><th>Online<br>best %</th><th>Exam sheet<br>score</th><th>Secure<br>✓</th></tr></thead>
            <tbody>${st.topics.map(([, title], i) => `<tr><td>${i + 1}. ${title}</td>${cell.repeat(5)}</tr>`).join("")}</tbody></table>
            <p class="gx-plan"><b>Secure</b> means about three-quarters of the exam sheet's marks, with working shown, on two different days.</p>
            <table class="gx-track gx-papers"><thead><tr><th>Mini paper</th><th>Date</th><th>Score</th><th>Topics to go back to</th></tr></thead>
            <tbody>${Array.from({ length: 4 }, () => `<tr>${cell.repeat(4)}</tr>`).join("")}</tbody></table>`,
          answers: lookForPage(h, `${st.name}: tracker`, [
            "Plan with the check: work on the topics that lost marks first, in the climb's order.",
            "Each topic: the lesson, then the online practice (aim for 80% or more), then the exam-style sheet marked the SQA way.",
            "Every three or four sessions, a mini paper. Note the topics it shows up and go back to them.",
            st.n === 1 ? "When most topics are secure and mini papers score about half or more, the pupil has the skills National 5 assumes. Move on to the National 5 stage."
              : st.n === 2 ? "Most topics secure and mini papers at about two-thirds or more: the pupil is working at a secure pass. Higher needs a strong National 5 (usually an A or B), so talk about that before moving on."
              : st.n === 3 ? "Higher marks come from complete, accurate working on long questions: re-do the mini paper questions that lost marks, not just new ones. Advanced Higher usually follows a Higher at grade A or B."
              : "Advanced Higher questions are long and build on Higher's calculus and algebra: when a topic loses marks, check the Higher skill under it (differentiation, integration, vectors, logs) before practising more.",
            "Scores here come from PopSpell's work and your marking. They are a guide for planning, not an estimate of an SQA grade."])
        };
      });

    st.topics.forEach(([slug, title], i) => {
      add(`paper-sq-${st.key}-${slug}`, L(slug), `Exam practice (${st.course}) ${i + 1}: ${title}`,
        "Six exam-style questions with marks, easiest first, and an answers page marked the SQA way. New numbers every print.", (who, h) => {
          let pics = 0;
          const items = SQX().items(`${st.key}-${slug}`, 6).sort((a, b) => a.marks - b.marks || (a.pic ? 1 : 0) - (b.pic ? 1 : 0))
            .map(it => (it.pic && ++pics > 2 ? Object.assign({}, it, { pic: "" }) : it));
          const anyCalc = items.some(it => it.calc), total = gxTotal(items);
          return {
            pupil: `${h.sheetHead(`Exam practice: ${title}`, who)}${sqStrip(`${st.name}: topic ${i + 1} of 14`, anyCalc ? "Calculator only where it says" : "No calculator", total)}
              ${items.map((it, j) => gxQ(it, j + 1)).join("")}`,
            answers: answersPage(h, `Exam practice: ${title}`, gxScheme(items), `Total ${total} marks. The answer, then where each mark comes from.`, sqAfter)
          };
        });
    });

    [["noncalc", "Mini paper: non-calculator", "Six questions from across the topics, like Paper 1: no calculator. About 20 minutes.", it => !it.calc && it.marks >= 2 && !it.pic, "No calculator"],
      ["calc", "Mini paper: calculator", "Six questions from across the topics, like Paper 2, with a calculator. About 20 minutes.", it => it.marks >= 2 && !it.pic, "Calculator allowed"],
      ["reasoning", "Mini paper: longer questions", "Four longer questions (3 or 4 marks each), where most marks are for the steps of working. About 20 minutes.", it => it.marks >= 3 && !it.pic, "Calculator allowed"]]
      .forEach(([slug, title, detail, keep, calc]) => add(`paper-sq-${st.key}-mini-${slug}`, L("mini-papers"), `${title} (SQA ${st.course})`, detail, (who, h) => {
        const items = shuffle(T()).map(t => SQX().items(t.id, 1, keep)[0]).filter(Boolean).slice(0, slug === "reasoning" ? 4 : 6).sort((a, b) => a.marks - b.marks);
        const total = gxTotal(items);
        return {
          pupil: `${h.sheetHead(`${title.replace("Mini paper: ", "Mini paper, ")}`, who)}${sqStrip(st.name, calc, total)}
            <p class="gx-intro">Like the real exam: show your working on every question. You may do them in any order.</p>
            ${items.map((it, j) => gxQ(Object.assign({}, it, { calc: false }), j + 1, slug === "reasoning" ? 1.3 : 1)).join("")}`,
          answers: answersPage(h, `${title} (SQA ${st.course})`, gxScheme(items), `Total ${total} marks. Note the topic of each question that lost marks on the tracker.`, sqAfter)
        };
      }));
  });

  // ---------- What the exam expects, for each stage ----------

  add("paper-sq-n4-expects", SQ_LESSON("n4-what-national-5-expects"), "What National 5 expects: the National 4 skills",
    "From National 4 to National 5 in a page: how National 4 is passed, what National 5's papers assume you can already do, and the habits to start now.", (who, h) => ({
      pupil: `${h.sheetHead("What National 5 expects", who)}${sqStrip("National 4 skills", "Read, then talk it through", 0)}
        ${box("National 4", `<p>National 4 Mathematics has <b>no exam</b>. It is passed (or not) through assessments done and marked in school, including an added value unit test. There are no grades: it is a pass.</p>`)}
        ${box("What National 5 takes for granted", `<p>National 5's Paper 1 has <b>no calculator</b>. It expects you to calculate with whole numbers, decimals, fractions and percentages by hand, to round, to work with negative numbers, and to use Pythagoras and SOH CAH TOA without being shown how. Nearly every National 5 question uses one of this stage's 14 topics as a step.</p>`)}
        ${box("Habits to start now", `<p><b>Write every step.</b> In SQA marking, each step earns its own mark, and an answer with no working may get nothing. <b>Set out working down the page</b>, one step a line, with = signs that are true. <b>Give units</b> and round only at the end. <b>Check</b> the answer is sensible.</p>`)}
        ${box("A model answer", `<p><b>Question:</b> A jacket costs £60. It is reduced by 35%. Find the sale price. <i>(3 marks)</i></p>
          <p><b>Answer A</b> (3 marks): •1 10% = £6, so 35% = £18 + £3 = £21. •2 £60 − £21. •3 £39.</p>
          <p><b>Answer B</b> (2 marks): •1 35% = £22 ✗ (an adding slip). •2 £60 − £22 ✓. •3 £38 ✓ followed through: correct for their £22.</p>
          <p><b>Answer C</b> (0 marks): £38. No working, wrong answer.</p>`)}`,
      answers: lookForPage(h, "What National 5 expects", [
        "Talk through answer B: the slip cost one mark, and the steps after it still earned theirs. That is follow-through, and it's why working matters.",
        "Ask the pupil which of this stage's topics they would least like to do without a calculator. Start there.",
        "National 4 is assessed in school: check with the school which unit assessments are still to do."])
    }));

  add("paper-sq-n5-expects", SQ_LESSON("n5-what-the-exam-expects"), "What the exam expects: National 5",
    "The National 5 Mathematics exam in a page: the two papers, what a pass takes, how SQA marks working, the formulae list, and a model answer marked bullet by bullet.", (who, h) => ({
      pupil: `${h.sheetHead("What the exam expects: National 5", who)}${sqStrip("National 5", "Read, then talk it through", 0)}
        ${box("The exam", `<p>Two papers. <b>Paper 1</b>: non-calculator, <b>1 hour</b>, <b>40 marks</b>. <b>Paper 2</b>: calculator allowed, <b>1 hour 30 minutes</b>, <b>50 marks</b>. That's 90 marks, all from the exam, graded A to D (A to C are passes).</p>`)}
        ${box("What a pass takes", `<p>SQA sets the grade boundaries each year after marking. It aims for a C at about half the marks and an A at about 70%, and the real boundaries move from year to year, so a C does <b>not</b> need every question. It needs the marks that are there for the taking: the first parts of questions, and every step you can write down.</p>`)}
        ${box("How SQA marks", `<p>Every mark is a bullet: <b>•1, •2, •3</b>, one for each step (a strategy, then each process, then the answer). An error is <b>followed through</b>: after a slip, correct steps still earn their marks. A correct answer with <b>no working may get no marks</b>. Answers need units and the rounding asked for, and "justify" or "give a reason" needs a sentence.</p>`)}
        ${box("The formulae list", `<p>The paper gives some formulae (such as the quadratic formula, the sine and cosine rules, the area of a triangle, the volumes of a sphere, cone and pyramid, and standard deviation). Look at the list in a past paper on SQA's website, and learn the ones it doesn't give: Pythagoras, circles, gradient, SOH CAH TOA.</p>`)}
        ${box("A model answer", `<p><b>Question:</b> Express x² − 8x + 3 in the form (x − a)² + b. <i>(2 marks)</i></p>
          <p><b>Answer A</b> (2 marks): •1 (x − 4)² •2 (x − 4)² − 13.</p>
          <p><b>Answer B</b> (1 mark): •1 (x − 4)² ✓ •2 (x − 4)² + 3 ✗: the 16 that (x − 4)² adds wasn't taken away.</p>`)}`,
      answers: lookForPage(h, "What the exam expects: National 5", [
        "Ask the pupil to explain follow-through in their own words, and why it means they should never leave a question blank.",
        "Look at a real National 5 paper's formulae list together (SQA's website has past papers): which formulae must they know by heart?",
        "Paper times and marks are from SQA's National 5 Mathematics course specification (2023 onwards). Grade boundaries change every year: check SQA's site."])
    }));

  add("paper-sq-nh-expects", SQ_LESSON("nh-what-the-exam-expects"), "What the exam expects: Higher",
    "The Higher Mathematics exam in a page: the two papers, what a pass takes, where marks are won and lost, and a model answer marked bullet by bullet.", (who, h) => ({
      pupil: `${h.sheetHead("What the exam expects: Higher", who)}${sqStrip("Higher", "Read, then talk it through", 0)}
        ${box("The exam", `<p>Two papers. <b>Paper 1</b>: non-calculator, <b>1 hour 15 minutes</b>, <b>55 marks</b>. <b>Paper 2</b>: calculator allowed, <b>1 hour 30 minutes</b>, <b>65 marks</b>. That's 120 marks, graded A to D (A to C are passes). Boundaries are set each year; SQA aims for a C at about half the marks.</p>`)}
        ${box("Where marks are won and lost", `<p><b>State what you're doing:</b> "dy/dx = 0 for stationary points", "for a limit, −1 < a < 1", "a.b = 0 as they're perpendicular": these statements are often a mark on their own. <b>Exact values</b> in Paper 1: surds and π, not decimals. <b>Radians or degrees:</b> answer in the units the question uses. <b>Nature tables</b> need the signs of the derivative either side, and a conclusion.</p>`)}
        ${box("Long questions", `<p>Many questions have parts (a), (b), (c) that build: "hence" means use the part before. If you can't do part (a), use the value it asked you to show and carry on with (b).</p>`)}
        ${box("The formulae list", `<p>The paper gives the circle's general equation, the scalar product, the addition and double angle formulae, and the derivatives and integrals of sin ax and cos ax. Everything else, such as the laws of logs and the wave function method, you need to know.</p>`)}
        ${box("A model answer", `<p><b>Question:</b> Find the stationary points of y = x³ − 3x² + 4. <i>(4 marks)</i></p>
          <p><b>Answer A</b> (4 marks): •1 dy/dx = 3x² − 6x •2 3x² − 6x = 0 •3 x = 0 and x = 2 •4 (0, 4) and (2, 0).</p>
          <p><b>Answer B</b> (3 marks): 3x² − 6x, then x = 0 and x = 2, then (0, 4) and (2, 0). Setting the derivative to 0 was never written, so •2 is lost.</p>`)}`,
      answers: lookForPage(h, "What the exam expects: Higher", [
        "Talk through answer B: the maths is right, but a step that wasn't written can't be given a mark.",
        "Ask the pupil for three statements that are worth a mark on their own (for example dy/dx = 0, −1 < a < 1, a.b = 0).",
        "Paper times and marks are from SQA's Higher Mathematics course specification (2023 onwards). Check SQA's site for the current formulae list and grade boundaries."])
    }));

  add("paper-sq-ah-expects", SQ_LESSON("ah-what-the-exam-expects"), "What the exam expects: Advanced Higher",
    "The Advanced Higher Mathematics exam in a page: the two papers, what a pass takes, where marks are won and lost, and a model answer marked bullet by bullet.", (who, h) => ({
      pupil: `${h.sheetHead("What the exam expects: Advanced Higher", who)}${sqStrip("Advanced Higher", "Read, then talk it through", 0)}
        ${box("The exam", `<p>Two papers. <b>Paper 1</b>: non-calculator, <b>1 hour</b>, <b>35 marks</b>. <b>Paper 2</b>: calculator allowed, <b>2 hours 30 minutes</b>, <b>80 marks</b>. That's 115 marks, all from the exam, graded A to D (A to C are passes). Boundaries are set each year after marking.</p>`)}
        ${box("What it builds on", `<p>Almost every question uses Higher as a step: differentiating and integrating, the laws of logs, exact values, vectors and solving equations. A slip in a Higher skill costs Advanced Higher marks, so keep those sharp. The new ideas are the three areas of the course: <b>calculus</b> (more rules, integration methods, differential equations); <b>algebra, proof and number theory</b>; and <b>matrices, vectors and complex numbers</b>.</p>`)}
        ${box("Where marks are won and lost", `<p><b>Name the method:</b> "by parts, u = x", "the integrating factor is e^(2x)", "the auxiliary equation is…" are each a mark. <b>Constants:</b> + c on every indefinite integral, and find it when you're given a condition. <b>Proof:</b> in induction, write all of it: the base case, the assumption for n = k, the step to n = k + 1, and a conclusion sentence. <b>Exact answers</b> in Paper 1: fractions, surds, ln and π, not decimals.</p>`)}
        ${box("The formulae list", `<p>The paper gives a list of formulae, including some standard derivatives and integrals. Look at it in a past paper on SQA's website, so you know what is given and what you must know, such as the integrating factor method and the Maclaurin expansion.</p>`)}
        ${box("A model answer", `<p><b>Question:</b> Use integration by parts to find ∫ xe^(2x) dx. <i>(3 marks)</i></p>
          <p><b>Answer A</b> (3 marks): •1 u = x, dv/dx = e^(2x) •2 (1/2)xe^(2x) − ∫ (1/2)e^(2x) dx •3 (1/2)xe^(2x) − (1/4)e^(2x) + c.</p>
          <p><b>Answer B</b> (2 marks): •1 ✓ •2 ✓ •3 (1/2)xe^(2x) − (1/4)e^(2x): the + c is missing, so the last mark is lost.</p>`)}`,
      answers: lookForPage(h, "What the exam expects: Advanced Higher", [
        "Talk through answer B: one missing + c cost a mark. Ask the pupil where else a small habit (a constant, a modulus sign, a conclusion) is a mark on its own.",
        "Ask which Higher topics they feel least sure of: differentiation, integration, logs and vectors come up inside most Advanced Higher questions.",
        "Paper times and marks are from SQA's Advanced Higher Mathematics course specification (2019 onwards). Check SQA's site for the current formulae list and grade boundaries."])
    }));

  // ---------- Exam technique: SQA command words, then three questions to set out properly ----------

  const SQ_WORDS = [["State / Write down", "The answer only, usually 1 mark."], ["Calculate / Find / Evaluate", "Working, then the answer. Evaluate means give a value."],
    ["Solve", "Find every value that works, step by step, in the range given."], ["Simplify", "As far as it goes: collect terms, cancel, use the laws of indices."],
    ["Express … in the form …", "Your answer must look exactly like the form given."], ["Hence", "Use the part before. \"Hence, or otherwise\" lets you use another method."],
    ["Show that", "Every step written, ending with exactly what you were given."], ["Justify / Give a reason / Explain", "A sentence, with the maths that supports it."],
    ["Determine the nature", "Say which kind (maximum, minimum, real and distinct roots…) and show the reason."], ["Sketch", "The right shape, with the key points labelled (roots, intercepts, turning points)."]];
  add("paper-sq-technique", SQ_LESSON("exam-technique"), "SQA exam technique: command words and setting out",
    "What each SQA command word asks for, then three questions to set out step by step, one bullet a mark. The questions change every print.", (who, h) => {
      const pool = ["n5-percent", "n5-brackets", "n5-equations", "n5-quadratics", "n5-trig", "n5-solids", "n5-statistics"].map(id => SQX().items(id, 1, it => it.marks >= 2 && !it.options && !it.pic)[0]).filter(Boolean);
      const three = shuffle(pool).slice(0, 3);
      return {
        pupil: `${h.sheetHead("Command words and setting out", who)}${sqStrip("National 5 and Higher", "Calculator only where it says", 0)}
          <table class="gx-words">${SQ_WORDS.map(([w, d]) => `<tr><th>${w}</th><td>${d}</td></tr>`).join("")}</table>
          <p class="qd-task"><span class="qd-n">1</span> Underline the command word in each question below.</p>
          <p class="qd-task"><span class="qd-n">2</span> Set out each answer one step a line. Number the steps •1, •2… to match the marks.</p>
          ${three.map((it, i) => gxQ(it, i + 1)).join("")}`,
        answers: answersPage(h, "Command words and setting out", gxScheme(three), "Compare the pupil's bullets with the scheme: does each step they wrote match a mark?", sqAfter)
      };
    });

  // ---------- A route for a pupil working on their own ----------

  add("paper-sq-route", SQ_LESSON("my-next-step"), "SQA maths climb: my route from National 5 to Advanced Higher",
    "One page for a pupil working on their own (at home, homeschooled or resitting): the four stages, what to do each session, how to mark their own work and when to move on.", (who, h) => ({
      pupil: `${h.sheetHead("My route: National 5 to Advanced Higher", who)}${sqStrip("SQA maths climb", "Self-guided", 0)}
        ${box("The four stages", `<p><b>Stage 1, National 4 skills</b>: what National 5 takes for granted, from fractions and percentages to Pythagoras and SOH CAH TOA. <b>Stage 2, National 5</b>: the full course, from surds to standard deviation. <b>Stage 3, Higher</b>: from the straight line to calculus, vectors and logs. <b>Stage 4, Advanced Higher</b>: more calculus, differential equations, proof, matrices and complex numbers. Start where your check says.</p>`)}
        ${box("Each session (about 45 minutes)", `<p><b>1.</b> Open <b>popspell.com/climb.html?course=sqa</b> and press <b>My next step</b>. <b>2.</b> Do what it says: a check, a topic's practice, or a mini paper. <b>3.</b> After every question, read the marking, even when you were right: it shows which steps earn marks. <b>4.</b> Copy any question you got wrong into your notebook with the right working, and try it again next session.</p>`)}
        ${box("Marking your own work", `<p>Each question says its marks, and the marking lists one bullet (•1, •2…) for each. Give yourself every bullet your working shows, even after a slip: SQA follows errors through. No working, wrong answer: no marks.</p>`)}
        ${box("When to move on", `<p>A topic is <b>secure</b> at about three-quarters of the marks in one set of its practice. When all of a stage's topics are secure, do a mini paper: about half or more, and you're ready for the next stage.</p>`)}
        <p class="gx-plan">My exam: ${blank(6)} &nbsp; Date: ${blank(6)} &nbsp; Target grade: ${blank(3)} &nbsp; Sessions a week: ${blank(3)}</p>`,
      answers: lookForPage(h, "My route: National 5 to Advanced Higher", [
        "For the adult at home: the climb page keeps progress on this device only, in this browser. Nothing is sent anywhere, so use the same device each time.",
        "Check in once a week: look at the topics marked secure, and ask the pupil to explain one question they got wrong and how they fixed it.",
        "If a topic stays below half its marks after three sessions, it needs teaching, not more practice: use the topic's lesson in PopSpell's library, or ask a tutor.",
        "A pupil sitting National 5, Higher or Advanced Higher as a private candidate needs an SQA exam centre: ask a local school or college early in the year.",
        "Scores are a guide for planning, not an estimate of an SQA grade."])
    }));
  /* ===================== GCSE English exam climb (England) =====================
     The same climb as the maths one, for GCSE English Language (and Literature where it's practical):
     stage 1 takes a pupil from grade 1 to 3, stage 2 to grades 4 and 5, stage 3 to grades 6 to 9.
     For each stage: a stage check, a tracker and "what the exam expects"; an exam practice sheet for
     each topic (the text, quick questions, then the exam-style written question, with an answers page of
     reasons, what to look for, the marking levels and a model answer); the stage's two writing tasks with
     a plan, self-check list and a model; and two mini papers. Plus the whole exam in a page, a route for a
     pupil working alone, and four Literature sheets.
     The questions and texts come from exam-english/ (PopEnglishExam), the same bank as the online practice.
     Texts are PopSpell's own or out of copyright; nothing comes from a past paper. Pages that print sheets
     without that bank (it loads before paper-sheets.js in index.html) just don't list these. */

  // Shared by both English climbs' sheets (this file, GCSE; 15-sqa-english-climb.js, SQA), so they're out here
  const EXB = window.PopEnglishExam;
  const exEsc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const exMk = n => `${n} mark${n === 1 ? "" : "s"}`;
  const exStrip = (what, how, marks, label = "GCSE English climb") => `<p class="qd-strip gx-strip"><b>${label}</b><span>${what}</span><span>${how}</span>${marks ? `<span>Total ___ / ${marks}</span>` : "<span>Done ☐</span>"}</p>`;
  // Prose in paragraphs (a blank line between), lines of a poem or play kept as lines
  const exParas = s => String(s).split(/\n\s*\n/).map(p => `<p>${exEsc(p).replace(/\n/g, "<br>")}</p>`).join("");
  // A text as the exam prints it: title, writer and date, then the extract
  const exText = (id, cls = "") => {
    const t = EXB.text(id);
    // a long poem (over 20 lines) goes in two columns, so it leaves room for the questions
    const long = t && t.kind === "poem" && t.text.split("\n").length > 20 ? "ex-long" : "";
    return t ? `<div class="ex-text ${t.kind === "poem" || t.kind === "play" ? "ex-verse" : ""} ${long} ${cls}"><p class="ex-src"><b>${exEsc(t.title)}</b> · ${exEsc(t.by)}</p>${exParas(t.text)}</div>` : "";
  };
  const exTexts = ids => ids.length > 1 ? `<div class="ex-two">${ids.map(id => exText(id)).join("")}</div>` : ids.map(id => exText(id)).join("");
  const exTextsOf = w => (w.texts || (w.t ? [w.t] : []));

  // A quick question on paper: a question about a text on the sheet, about no text, or about lines quoted
  // from another text (printed with it). A question about the whole of a text that isn't on the sheet can't be asked.
  const exUsable = (it, on) => !it.t || on.includes(it.t) || it.x;
  const exQuick = (it, i, on) => {
    const quote = it.t && !on.includes(it.t) ? `<p class="ex-quote">From “${exEsc(EXB.text(it.t).title)}”: “${exEsc(it.x)}”</p>` : "";
    return `<div class="pp-q ex-q"><p><b>${i}.</b> ${exEsc(it.q)}${it.also ? " <i>More than one reading can be supported: tick each one the text backs up.</i>" : ""}</p>${quote}
      <p class="ex-opts">${shuffle([it.a].concat(it.also || [], it.o)).map(o => `<span>☐ ${exEsc(o)}</span>`).join("")}</p></div>`;
  };
  const exQuickAns = it => it.also ? `<b>${exEsc(it.a)}</b> and <b>${exEsc(it.also[0])}</b> (either or both)<br><span class="gx-how">${exEsc(it.why)} ${exEsc(it.alsoWhy)}</span>`
    : `<b>${exEsc(it.a)}</b><br><span class="gx-how">${exEsc(it.why)}</span>`;
  // Quick questions for a sheet: the ones about its own texts first, then the rest, in the bank's order
  const exPick = (t, on, n) => {
    const ok = shuffle(t.items.filter(it => exUsable(it, on)));
    // The page has room for about n average questions. At most one "more than one reading" question (it adds an option
    // and a line), and long ones with a quoted extract only while there's room, so the sheet stays on one A4 page.
    const size = it => [it.q, it.a].concat(it.o, it.also || []).join(" ").length + 90 + (it.t && !on.includes(it.t) ? (it.x || "").length + 80 : 0) + (it.also ? 90 : 0);
    let room = n * 300, also = 0;
    const ordered = ok.filter(it => it.t && on.includes(it.t)).concat(ok.filter(it => !(it.t && on.includes(it.t))));
    const picked = [];
    for (const it of ordered) {
      if (picked.length >= n || (it.also && also) || size(it) > room) continue;
      picked.push(it); room -= size(it); if (it.also) also++;
    }
    // Not enough short ones: the shortest of the rest
    for (const it of ordered.filter(it => !picked.includes(it)).sort((a, b) => size(a) - size(b))) if (picked.length < n) picked.push(it);
    return picked.sort((a, b) => a.n - b.n);
  };
  const exLevels = levels => levels && levels.length ? `<table class="ex-levels">${levels.map(([m, d]) => `<tr><th>${exEsc(m)}</th><td>${exEsc(d)}</td></tr>`).join("")}</table>` : "";
  const exModel = (label, s) => s ? `<div class="pp-box ex-model"><b>${label}</b>${exParas(s)}</div>` : "";
  // Weaker answers with the mark they'd get and what would lift them, so the levels can be seen, not just read
  const exMarked = arr => arr && arr.length ? `<p class="ex-sub">Weaker answers, marked</p>${arr.map(m => `<div class="pp-box ex-model ex-marked"><b>${exEsc(m.mark)}</b>${exParas(m.text)}<p class="ex-why"><i>Why:</i> ${exEsc(m.why)}</p></div>`).join("")}` : "";
  // "Rank the answers": the task, its marking levels and three answers to it (two weaker ones and the model),
  // in a new order each print. The pupil puts them in order, gives each a mark and says what would lift the
  // weakest; the answers page gives each one's mark and why. A pupil learns the levels by using them.
  const exRank = (add, id, lesson, title, task, levels, model, top, marked, h0 = "") => add(id, lesson, `Rank the answers: ${title}`,
    "Three answers to one exam task, from weak to strong, in a new order each time. Put them in order and mark them with the levels; the answers page gives each one's mark and why.", (who, h) => {
      const all = shuffle([{ mark: top, text: model, why: "The strongest of the three: it does everything the top level asks." }].concat(marked)), ABC = "ABC";
      return {
        pupil: `${h.sheetHead(`Rank the answers: ${title}`, who)}${h0}
          <p class="ex-h"><b>The task:</b> ${exEsc(task)}</p>${levels}
          ${all.map((m, i) => `<div class="pp-box ex-model ex-marked"><b>Answer ${ABC[i]}</b>${exParas(m.text)}</div>`).join("")}
          <p class="ex-h"><b>1.</b> Put the answers in order, weakest first: ____ ____ ____ &nbsp; <b>2.</b> Give each a mark or level from the table. &nbsp; <b>3.</b> Write one thing that would lift the weakest answer.</p>${lines(2)}`,
        answers: `${h.brandHead(`Rank the answers: ${title}`, "For the adult, or to check your own.")}
          ${all.map((m, i) => `<div class="pp-box ex-model ex-marked"><b>Answer ${ABC[i]}: ${exEsc(m.mark)}</b><p class="ex-why">${exEsc(m.why)}</p></div>`).join("")}
          <p class="ex-sub">Weakest to strongest</p><p>${all.map((m, i) => [m, ABC[i]]).sort((a, b) => (a[0].mark === top) - (b[0].mark === top) || marked.indexOf(a[0]) - marked.indexOf(b[0])).map(x => x[1]).join(", ")}</p>
          <p class="gx-note">Talk about what moves an answer up a level: usually explaining what a quotation suggests, not finding more quotations.</p>`
      };
    });
  const exList = (items, cls = "ex-look") => `<ul class="${cls}">${items.map(s => `<li>${exEsc(s)}</li>`).join("")}</ul>`;
  const exTicks = items => `<ul class="ex-ticks">${items.map(s => `<li>☐ ${exEsc(s)}</li>`).join("")}</ul>`;
  const exLinesFor = marks => marks >= 8 ? 8 : marks >= 4 ? 5 : 7; // the page's spare room is added as more lines
  // The exam question part of a sheet: the task (and a paragraph to correct, for an edit), then room to write
  const exWritten = (w, n) => {
    const more = w.marks >= 8 || w.kind === "write" ? `<p class="ex-more">Carry on on lined paper if you need more room.</p>` : "";
    return `<div class="ex-task"><p><b>${n}.</b> ${exEsc(w.q)}${w.marks ? ` <span class="gx-mk">(${exMk(w.marks)})</span>` : ""}</p>
      ${w.given ? `<div class="ex-given">${exParas(w.given)}</div>` : ""}
      ${w.tip ? `<p class="ex-tip"><b>Tip:</b> ${exEsc(w.tip)}</p>` : ""}
      ${lines(exLinesFor(w.marks))}${more}
      ${w.check ? `<div class="ex-self"><b>Check your answer:</b>${exTicks(w.check)}</div>` : ""}</div>`;
  };
  const exWrittenAns = (w, n) => `<div class="ex-ans-part"><p class="ex-h"><b>${n}. The exam question${w.marks ? `, ${exMk(w.marks)}` : ""}</b></p>
    ${w.look && w.look.length ? `<p class="ex-sub">${w.kind === "edit" ? "The corrections" : "Look for"}</p>${exList(w.look)}` : ""}
    ${exLevels(w.levels)}${exModel(w.kind === "write" ? "A model to compare with" : w.kind === "edit" ? "Corrected" : "A model answer", w.model)}</div>`;

  const exTrack = rows => `<table class="gx-track"><thead><tr><th>Topic, in climb order</th><th>Check<br>✓ / ✗</th><th>Lesson<br>(date)</th><th>Online<br>best %</th><th>Exam sheet<br>marks</th><th>Secure<br>✓</th></tr></thead>
    <tbody>${rows.map(r => `<tr><td>${r}</td>${'<td class="gx-cell"></td>'.repeat(5)}</tr>`).join("")}</tbody></table>`;

  if (EXB && EXB.course("gcse")) {
    const EX = EXB, EC = EX.course("gcse");
    const EX_LESSON = slug => `lesson-england-english-climb-${slug}`;
    // Writing is marked in two parts on every paper: content and organisation (24), accuracy (16)
    const EX_WRITING_LEVELS = [
      ["Content and organisation, 24 marks", ""],
      ["19–24", "Compelling and crafted: tone matched to the reader all the way through, ambitious and precise words, structure used for effect."],
      ["13–18", "Clear and engaging: suits the task and reader, words chosen for effect, paragraphs linked and ideas developed."],
      ["7–12", "Some success: mostly suits the task, some words chosen for effect, paragraphs used, some links."],
      ["1–6", "Simple: an attempt at the task, simple words, ideas in a list more than paragraphs."],
      ["Accuracy, 16 marks", ""],
      ["13–16", "A wide range of sentences and punctuation used accurately for effect; ambitious words spelled right."],
      ["9–12", "Sentences varied and mostly accurate; a range of punctuation; most spelling right, including harder words."],
      ["5–8", "Mostly secure sentence ends; some variety; simple punctuation and spelling mostly right."],
      ["1–4", "Sentence ends sometimes missing; little variety; frequent spelling errors."]];
    // The two scales side by side, so they fit under a model answer
    const exWritingLevels = () => `<div class="ex-cols ex-wlevels">${[EX_WRITING_LEVELS.slice(0, 5), EX_WRITING_LEVELS.slice(5)].map(band => `<table class="ex-levels">${band.map(([m, d]) => d ? `<tr><th>${m}</th><td>${d}</td></tr>` : `<tr><th colspan="2" class="ex-band">${m}</th></tr>`).join("")}</table>`).join("")}</div>`;

    // ---------- An exam practice sheet for each topic (stages 1 to 3, then Literature) ----------
    EX.stagesOf(EC).forEach(st => st.topics.forEach(t => {
      const w = t.written, on = exTextsOf(w), where = st.optional ? "English Literature" : `Stage ${st.n}, topic ${t.n} of ${st.topics.length}`;
      const nQuick = on.length > 1 ? 3 : on.length ? 4 : w.given ? 4 : 5;
      add(`paper-ex-${t.id}`, EX_LESSON(t.id), `English exam practice ${st.optional ? "(Literature)" : `${st.n}.${t.n}`}: ${t.title}`,
        `${on.length ? `${on.length > 1 ? "Two texts" : "A text"} to read, ` : ""}${nQuick} quick questions, then an exam-style question (${t.paper}). The answers page has the reasons, what to look for, the marking levels and a model answer.`, (who, h) => {
          const quick = exPick(t, on, nQuick);
          return {
            pupil: `${h.sheetHead(`Exam practice: ${t.title}`, who)}${exStrip(where, t.paper, 0)}
              ${exTexts(on)}
              <p class="ex-h"><b>Quick questions</b> Tick one answer each.</p>
              <div class="ex-quick">${quick.map((it, i) => exQuick(it, i + 1, on)).join("")}</div>
              <p class="ex-h"><b>Exam question</b></p>${exWritten(w, quick.length + 1)}`,
            answers: answersPage(h, `Exam practice: ${t.title}`, quick.map(exQuickAns), "Quick questions: the answer, and why.", exWrittenAns(w, quick.length + 1))
          };
        });
      if (w.marked) exRank(add, `paper-ex-rank-${t.id}`, EX_LESSON(t.id), t.title, w.q, exLevels(w.levels), w.model, w.levels[0][0], w.marked,
        on.length === 1 ? `<p class="ex-tip">The answers are about “${exEsc((EX.text(on[0]) || {}).title || "")}”: you don't need the text to rank them.</p>` : "");
    }));

    // ---------- Each stage: the check, the tracker, what the exam expects, the writing tasks and the mini papers ----------
    EC.STAGES.forEach(st => {
      const tag = `grade${st.n === 1 ? " 1 to 3" : st.n === 2 ? "s 4 and 5" : "s 6 to 9"}`;
      const L = slug => EX_LESSON(`${st.key}-${slug}`);
      const writing = EC.WRITING.filter(w => w.id.startsWith(`${st.key}-`));
      const minis = EC.MINI.filter(m => m.id.startsWith(`${st.key}-`));

      add(`paper-ex-${st.key}-check`, L("start-here"), `GCSE English climb: stage ${st.n} check (${tag})`,
        `One question on each of the ${st.topics.length} stage ${st.n} topics, in the order of the climb, with the reasons on the answers page. It shows which topics to work on first.`, (who, h) => {
          const items = st.topics.map(t => shuffle(t.items.filter(it => exUsable(it, [])))[0]);
          return {
            pupil: `${h.sheetHead(`Stage ${st.n} check`, who)}${exStrip(st.title, "About 15 minutes", items.length)}
              <p class="gx-intro">Tick one answer for each question. A question you can't do yet is useful to know, not a fail: leave it and move on.</p>
              ${items.map((it, i) => `<div class="ex-check"><p class="ex-topic">${it.topic.n}. ${exEsc(it.topic.short)}</p>${exQuick(it, i + 1, [])}</div>`).join("")}`,
            answers: `${answersPage(h, `Stage ${st.n} check`, items.map(it => `<b>${it.topic.n}. ${exEsc(it.topic.short)}</b>: ${exQuickAns(it)}`), "One mark each. Put ✓ or ✗ beside each topic on the stage tracker.")}
              <p class="gx-note"><b>What to work on first:</b> the topics marked ✗, in the climb's order. One question is a quick look, not a verdict: a topic marked ✓ still gets its exam practice sheet before it's ticked off. The online stage check asks ${st.n === 1 ? "two questions" : "one question"} a topic and marks itself.</p>`
          };
        });

      add(`paper-ex-${st.key}-tracker`, L("start-here"), `GCSE English climb: stage ${st.n} tracker (${tag})`,
        `One page to plan and track stage ${st.n}: each topic's check, lesson, online practice and exam sheet, the two writing tasks and the mini papers.`, (who, h) => ({
          pupil: `${h.sheetHead(`Road to grade ${st.target}: tracker`, who)}${exStrip(st.title, "Keep this with the pupil's work", 0)}
            <p class="gx-plan">Exam date: ${blank(7)} &nbsp; Exam board: ${blank(5)} &nbsp; Sessions a week: ${blank(3)} &nbsp; Target grade: <b>${st.n === 1 ? "3 (or 4)" : st.n === 2 ? "4, then 5" : "6 and up"}</b></p>
            ${exTrack(st.topics.map(t => `${t.n}. ${exEsc(t.title)}`))}
            <table class="gx-track gx-papers"><thead><tr><th>Writing task or mini paper</th><th>Date</th><th>Self-check ✓</th><th>Marks</th><th>What to work on next</th></tr></thead>
            <tbody>${writing.map(w => `${w.kind}: ${exEsc(w.q.length > 60 ? `${w.q.slice(0, 57)}…` : w.q)}`).concat(minis.map(m => exEsc(m.title))).map(r => `<tr><td>${r}</td>${'<td class="gx-cell"></td>'.repeat(4)}</tr>`).join("")}</tbody></table>
            <p class="gx-plan"><b>Secure</b> means about three-quarters of the online practice right, and the exam sheet's question answered at the level the answers page describes for ${st.goal}.</p>`,
          answers: lookForPage(h, `Road to grade ${st.target}: tracker`, [
            "Plan with the stage check: start with the topics marked ✗, in the climb's order. Reading topics and writing topics alternate well: one of each a session.",
            "Each topic: the lesson, then the online practice (aim for 75% or more), then the exam practice sheet. Mark its exam question with the levels on the answers page, then compare with the model together.",
            "The two writing tasks are the most valuable work of the stage: the writing question is half of each paper. Do each one, timed, after the writing topics.",
            "Then the mini papers. A mini paper at about 60% or more, and both writing tasks ticked off on the self-check, means the stage is done.",
            "Marks here come from PopSpell's work and your marking. They are a guide for planning, not a predicted grade."])
        }));

      const grade = EC.GRADES[st.n - 1];
      add(`paper-ex-${st.key}-expects`, L("start-here"), `What the exam expects: English ${tag}`,
        `What ${st.goal} takes in GCSE English Language, in reading and in writing: the questions to aim at, how answers are marked in levels, and the stage's writing checklist.`, (who, h) => ({
          pupil: `${h.sheetHead(`What the exam expects: ${tag}`, who)}${exStrip(st.title, "Read, then talk it through", 0)}
            ${box(`What ${grade[0].toLowerCase()} looks like`, `<p>${exEsc(grade[1]).replace("Writing:", "<br><b>Writing:</b>").replace("Reading:", "<b>Reading:</b>")}</p>`)}
            ${box("This stage", `<p>${exEsc(st.about)} The topics: ${st.topics.map(t => exEsc(t.short.toLowerCase())).join(", ")}.</p>
              ${st.n === 1 ? "<p>A grade 3 does not need every question. Questions 1 and 2 on each paper are quick marks for careful reading, and the writing question is half the paper: clear, accurate writing in paragraphs is the biggest step to a 3 or 4.</p>"
                : st.n === 2 ? "<p>Grades 4 and 5 are won on the analysis questions (how does the writer…?) and on writing that is organised and varied. Every point needs a short quotation and an explanation of its effect.</p>"
                : "<p>Grades 6 to 9 are won with a judgement: why the writer chose this, how it shapes the whole text, and how well it works. In writing, every choice is deliberate.</p>"}`)}
            ${box("Reading answers are marked in levels", `<p>An 8-mark question is marked like this (longer questions use the same steps, with more marks):</p>${exLevels(EC.LEVELS_8)}`)}
            ${box("The writing question: 40 marks on each paper", `<p>${exEsc(EC.EXAM.writing)} For ${st.goal}, check your writing for:</p>
              <div class="ex-cols">${exTicks(EC.CHECK[st.key].content)}${exTicks(EC.CHECK[st.key].accuracy)}</div>`)}`,
          answers: lookForPage(h, `What the exam expects: ${tag}`, [
            `Read the "${grade[0]}" box together and ask the pupil to put it in their own words: what does their reading need, and their writing?`,
            "Look at the 8-mark levels. Take an answer the pupil wrote recently and decide together which level it reaches, and what would lift it one level.",
            "The writing checklist is the same one on the stage's writing task sheets and on the My next step page. Use it before every piece of writing is handed in.",
            "Exam facts are AQA's GCSE English Language papers, the most widely sat. Edexcel and OCR test the same skills with their own question numbers: check the board's specification.",
            "Grade descriptions here are PopSpell's plain-words summary, not the board's own wording."])
        }));

      writing.forEach(w => {
        const check = EC.CHECK[st.key];
        if (w.marked) exRank(add, `paper-ex-rank-${w.id}`, L("writing"), `${w.kind.toLowerCase()} (${tag})`, w.q, exLevels((EC.GRADES || []).map(([g, d]) => [g, d.replace(/^.*Writing: /, "")])), w.model, `about ${w.grade}`, w.marked);
        add(`paper-ex-write-${w.id}`, L("writing"), `English writing task: ${w.kind.toLowerCase()} (${tag})`,
          `${w.paper}, ${w.minutes} minutes: plan, write, then check against the stage's list. The answers page has a model answer with notes and the two marking scales.`, (who, h) => ({
            pupil: `${h.sheetHead(`Writing task: ${w.kind.toLowerCase()}`, who)}${exStrip(`${st.title}, aiming at ${w.grade}`, `${w.paper} · ${w.minutes} minutes`, 40)}
              ${box("The task", `<p class="ex-big">${exEsc(w.q)}</p><p><i>(40 marks: 24 for content and organisation, 16 for accuracy)</i></p>`)}
              ${box("Plan (5 minutes)", `<ol class="ex-plan">${w.plan.map(p => `<li>${exEsc(p)}</li>`).join("")}</ol><div class="pp-draw ex-planbox"></div>`)}
              <p class="ex-more"><b>Write (about 30 minutes)</b> on lined paper, or on the My next step page. Then <b>check (5 minutes)</b>: tick each line you can honestly tick, and fix what you can't.</p>
              <div class="ex-cols ex-self">${exTicks(check.content)}${exTicks(check.accuracy)}</div>`,
            answers: `${h.brandHead(`Model and marking: ${w.kind.toLowerCase()}`, "For the adult, not the pupil.")}
              ${exModel(`A model answer, about ${w.grade}`, w.model)}
              <p class="ex-sub">Why it works</p>${exList(w.notes)}
              <p class="ex-sub">How writing is marked (both papers)</p>${exWritingLevels()}
              <p class="gx-note">Mark content and organisation first, then accuracy. Find the level that fits best, then go up or down within it. Talk about one thing that would lift it, not ten.</p>`
          }));
      });

      minis.forEach(m => {
        const on = m.texts || (m.t ? [m.t] : []);
        // The parts of a mini paper, as questions: a written question of its own, a topic's question (ref),
        // true-or-false statements (tf), or a writing task (write)
        const parts = m.parts.map(p => {
          if (p.ref) { const w = EX.topic(p.ref).written; return { kind: "read", ref: p.ref, q: w.q, marks: w.marks, minutes: p.minutes, w, texts: exTextsOf(w) }; }
          if (p.write) { const w = EC.WRITING.find(x => x.id === p.write); return { kind: "write", q: w.q, marks: 40, minutes: p.minutes, writing: w }; }
          if (p.tf) return { kind: "tf", q: `Read “${EX.text(p.tf).title}” again. Choose four statements below that are TRUE. Tick the boxes of the ones you think are true; choose a maximum of four.`, marks: 4, minutes: p.minutes, statements: p.statements };
          return { kind: "read", q: p.q, marks: p.marks, minutes: p.minutes, w: p, texts: p.texts || (p.t ? [p.t] : []) };
        });
        const total = parts.reduce((s, p) => s + p.marks, 0);
        add(`paper-ex-${m.id}`, L("mini-papers"), `${m.title} (${tag})`,
          `An hour, like one paper cut down: ${parts.map(p => `${p.marks} marks`).join(", ")}. Answers on lined paper; the answers page has what to look for, the levels and models.`, (who, h) => ({
            pupil: `${h.sheetHead(m.title.replace("Mini paper: ", "Mini paper, "), who)}${exStrip(st.title, `${m.minutes} minutes · answer on lined paper`, total)}
              ${exTexts(on)}
              ${parts.map((p, i) => `<div class="pp-q ex-mq"><p><b>${i + 1}.</b> ${exEsc(p.q)} <span class="gx-mk">(${exMk(p.marks)}, about ${p.minutes} minutes)</span></p>
                ${p.kind === "tf" ? `<p class="ex-opts ex-tf">${p.statements.map(([s], j) => `<span>☐ ${String.fromCharCode(65 + j)}. ${exEsc(s)}</span>`).join("")}</p>` : ""}
                ${p.kind === "write" ? `<p class="ex-tip">Plan for 5 minutes. Check for the last 5.</p>` : ""}</div>`).join("")}`,
            answers: `${h.brandHead(`Mark scheme: ${m.title}`, "For the adult, not the pupil.")}
              <p>Total ${total} marks. Pass mark for the climb: about 60%. Note each part's marks on the stage tracker.</p>
              <div class="ex-mini">${parts.map((p, i) => p.kind === "tf" ? `<div class="ex-ans-part"><p class="ex-h"><b>${i + 1}. True statements, 4 marks</b></p><p>${p.statements.map(([, ok], j) => ok ? String.fromCharCode(65 + j) : "").filter(Boolean).join(", ")}. One mark for each true statement ticked. More than four ticked: mark only the first four.</p></div>`
                : p.kind === "write" ? `<div class="ex-ans-part"><p class="ex-h"><b>${i + 1}. Writing, 40 marks</b></p><p>Mark with the two writing scales: 24 for content and organisation, 16 for accuracy. The task's own sheet ("English writing task: ${exEsc(p.writing.kind.toLowerCase())}") has a model answer and the scales in full.</p></div>`
                : exWrittenAns(Object.assign({}, p.w, { q: p.q, marks: p.marks }, p.ref ? { model: "" } : {}), i + 1)
                  + (p.ref ? `<p class="ex-tip">A model answer is on the answers page of "${exEsc(EX.topic(p.ref).title)}" (English exam practice ${EX.topic(p.ref).stage.n}.${EX.topic(p.ref).n}).</p>` : "")).join("")}</div>`
          }));
      });
    });

    // ---------- The whole exam in a page, and a route for a pupil working alone ----------
    add("paper-ex-exam", EX_LESSON("e1-start-here"), "GCSE English Language: the exam in a page",
      "Both papers at a glance: what each question asks, its marks and how long to spend, plus what grades 3, 5 and 7 look like.", (who, h) => ({
        pupil: `${h.sheetHead("GCSE English Language: the exam", who)}${exStrip("All stages", "Read, then keep it in your folder", 0)}
          ${EC.EXAM.papers.map(p => box(`${exEsc(p.name)} (${p.time}, ${p.marks} marks)`, `<p><i>${exEsc(p.text)}</i></p>
            <table class="ex-paper"><thead><tr><th>Q</th><th>What it asks</th><th>Marks</th><th>Time</th></tr></thead><tbody>${p.qs.map(([n, what, mk, time]) => `<tr><td>${n}</td><td>${exEsc(what)}</td><td>${mk}</td><td>${time}</td></tr>`).join("")}</tbody></table>`)).join("")}
          ${box("Good to know", `<p>${exEsc(EC.EXAM.reading)} ${exEsc(EC.EXAM.writing)}</p><p>${exEsc(EC.EXAM.spoken)}</p>`)}
          ${box("What the grades look like", `<table class="ex-levels">${EC.GRADES.map(([g, d]) => `<tr><th>${g}</th><td>${exEsc(d)}</td></tr>`).join("")}</table>`)}`,
        answers: lookForPage(h, "GCSE English Language: the exam", [
          "These are AQA's two papers, the most widely sat. " + EC.EXAM.boards,
          "Ask the pupil: which question carries the most marks on each paper? (The writing, 40 marks: half the paper.) How long should question 1 take? (About 5 minutes: it's 4 marks.)",
          "A common way to lose marks is spending 30 minutes on a 4-mark question and rushing the writing. Practise to the times in the tables.",
          "Grade descriptions are PopSpell's plain-words summary, not the board's own wording. Check the board's website for this year's dates."])
      }));

    add("paper-ex-route", EX_LESSON("my-next-step"), "GCSE English climb: my route from grade 1 to 9",
      "One page for a pupil working on their own (at home, or homeschooled): the three stages, what to do each session, marking your own answers against the levels and models, and when to move on.", (who, h) => ({
        pupil: `${h.sheetHead("My route: GCSE English, grade 1 to 9", who)}${exStrip("GCSE English climb", "Self-guided", 0)}
          ${box("The three stages", `${EC.STAGES.map(s => `<p><b>${exEsc(s.title)}.</b> ${exEsc(s.about)}</p>`).join("")}<p>Start where your stage check says. You don't have to go to the top: a 4 for college is a fine place to stop.</p>`)}
          ${box("Each session (about 45 minutes)", `<p><b>1.</b> Open <b>popspell.com/english-climb.html</b> and press <b>My next step</b>. <b>2.</b> Do what it says: the stage check, a topic's questions, a writing task, or a mini paper. <b>3.</b> Read the reason after every question, even when you were right. <b>4.</b> For written answers, compare yours with the levels and the model: which level is yours at, and what one thing would lift it?</p>`)}
          ${box("Reading every day", `<p>Ten minutes a day of anything well written (a news article, a novel, a long read online) does more for your reading marks than any trick. Pick one sentence a day and ask: why did the writer choose that word?</p>`)}
          ${box("When to move on", `<p>A topic is <b>secure</b> when you get about three-quarters of a set of its questions right. When a stage's topics are secure and you've done its two writing tasks, take a mini paper. About 60% or more? Start the next stage.</p>`)}
          <p class="gx-plan">My exam date: ${blank(7)} &nbsp; My exam board: ${blank(5)} &nbsp; My target grade: ${blank(3)} &nbsp; Stage I'm on: ${blank(3)}</p>`,
        answers: lookForPage(h, "My route: GCSE English, grade 1 to 9", [
          "For the adult at home: the climb page keeps progress on this device only, in this browser. Nothing is sent anywhere, so use the same device each time.",
          "Once a week, ask to see one piece of writing and the self-check list beside it. Ask which line of the list was hardest to tick.",
          "Written answers can't mark themselves. The levels and model answers make self-marking honest, but a teacher or tutor's look at the writing tasks now and then is worth a lot.",
          "If a topic stays below half its questions right after three sessions, it needs teaching, not more practice: use the topic's lesson in PopSpell's library, or ask a tutor.",
          "Scores are a guide for planning, not a predicted grade."])
      }));
  }
  /* ===================== SQA English exam climb (Scotland) =====================
     The GCSE English climb's sheets (14-english-climb.js), for Scotland: stage 1 builds the National 4
     skills that National 5 takes for granted, stage 2 is National 5, stage 3 is Higher, stage 4 is Advanced
     Higher (textual analysis, the Literary Study essay, the dissertation and one portfolio piece). For each stage: a
     check, a tracker and "what the exam expects"; an exam practice sheet for each topic (the passage, quick
     questions, then an RUAE, Scottish text or critical essay question, with an answers page of reasons,
     what to look for, SQA-style marking and a model answer); two portfolio (folio) writing tasks with a
     plan, self-check and a model; and two mini papers. Plus both exams in a page and a route for a pupil
     working alone. The helpers (exText, exQuick, exWritten…) are 14-english-climb.js's, in the same scope.
     Questions and texts are exam-english/sqa.js's and texts.js's: PopSpell's own passages, Burns and
     Stevenson; nothing comes from an SQA past paper. */

  if (EXB && EXB.course("sqa")) {
    const EX = EXB, SC = EX.course("sqa");
    const SE_LESSON = slug => `lesson-sqa-english-climb-${slug}`;
    const seStrip = (what, how, marks) => exStrip(what, how, marks, "SQA English climb");
    const seTag = st => st.n === 1 ? "National 4 skills" : st.goal;
    // Portfolio pieces are marked out of 15 (PopSpell's plain-words summary of SQA's bands)
    const SE_FOLIO = [
      ["15–13", "Skilfully done: a clear, sustained purpose; a confident structure; expression that is precise and varied; techniques that work; very few errors."],
      ["12–10", "Done well: a clear purpose; a structure that helps the reader; expression that is effective; techniques used with some skill; few errors."],
      ["9–7", "Done adequately (about a pass at C): a purpose that's mostly clear; a sensible structure; some effective expression; errors don't get in the way."],
      ["6–4", "Some attempt: purpose and structure unclear in places; plain expression; errors that sometimes get in the way."],
      ["3–1", "Little sense of purpose or structure; errors that make it hard to follow."]];
    const seEssayLevels = `<p class="ex-sub">How a full critical essay is marked (out of 20)</p>${exLevels(SC.ESSAY_20)}`;
    // Advanced Higher's written tasks: the Literary Study essay has its own bands; the portfolio piece has the folio's
    const seWriteLevels = t => t.stage.key !== "enah" ? seEssayLevels
      : t.id === "enah-essay" ? `<p class="ex-sub">How a Literary Study essay is marked (out of 20)</p>${exLevels(SC.LIT_20)}`
      : t.id === "enah-portfolio" ? `<p class="ex-sub">How the portfolio piece is marked (out of 15, doubled to 30)</p>${exLevels(SE_FOLIO)}` : "";

    // ---------- An exam practice sheet for each topic ----------
    SC.STAGES.forEach(st => st.topics.forEach(t => {
      const w = t.written, on = exTextsOf(w), where = `Stage ${st.n}, topic ${t.n} of ${st.topics.length}`;
      const nQuick = on.length > 1 ? 3 : on.length ? 4 : w.given ? 4 : 5;
      add(`paper-ex-${t.id}`, SE_LESSON(t.id), `SQA English practice ${st.n}.${t.n}: ${t.title}`,
        `${on.length ? `${on.length > 1 ? "Two passages" : "A passage"} to read, ` : ""}${nQuick} quick questions, then an exam-style question (${t.paper}). The answers page has the reasons, what to look for, how SQA-style marking works and a model answer.`, (who, h) => {
          const quick = exPick(t, on, nQuick);
          return {
            pupil: `${h.sheetHead(`Exam practice: ${t.title}`, who)}${seStrip(where, t.paper, 0)}
              ${exTexts(on)}
              <p class="ex-h"><b>Quick questions</b> Tick one answer each.</p>
              <div class="ex-quick">${quick.map((it, i) => exQuick(it, i + 1, on)).join("")}</div>
              <p class="ex-h"><b>Exam question</b></p>${exWritten(w, quick.length + 1)}`,
            answers: answersPage(h, `Exam practice: ${t.title}`, quick.map(exQuickAns), "Quick questions: the answer, and why.",
              exWrittenAns(w, quick.length + 1) + (w.kind === "write" ? seWriteLevels(t) : ""))
          };
        });
      if (w.marked) exRank(add, `paper-ex-rank-${t.id}`, SE_LESSON(t.id), t.title, w.q, exLevels(w.levels), w.model, `${w.marks} marks out of ${w.marks}`, w.marked,
        on.length === 1 ? `<p class="ex-tip">The answers are about “${exEsc((EX.text(on[0]) || {}).title || "")}”: you don't need the text to rank them.</p>` : "");
    }));

    // ---------- Each stage: the check, the tracker, what the exam expects, the folio tasks and the mini papers ----------
    SC.STAGES.forEach(st => {
      const tag = seTag(st);
      const L = slug => SE_LESSON(`${st.key}-${slug}`);
      const writing = SC.WRITING.filter(w => w.stage === st.key);
      const minis = SC.MINI.filter(m => m.id.startsWith(`${st.key}-`));

      add(`paper-ex-${st.key}-check`, L("start-here"), `SQA English climb: ${tag} check`,
        `One question on each of the ${st.topics.length} stage ${st.n} topics, in the order of the climb, with the reasons on the answers page. It shows which topics to work on first.`, (who, h) => {
          const items = st.topics.map(t => shuffle(t.items.filter(it => exUsable(it, [])))[0]);
          return {
            pupil: `${h.sheetHead(`${tag}: check`, who)}${seStrip(st.title, "About 15 minutes", items.length)}
              <p class="gx-intro">Tick one answer for each question. A question you can't do yet is useful to know, not a fail: leave it and move on.</p>
              ${items.map((it, i) => `<div class="ex-check"><p class="ex-topic">${it.topic.n}. ${exEsc(it.topic.short)}</p>${exQuick(it, i + 1, [])}</div>`).join("")}`,
            answers: `${answersPage(h, `${tag}: check`, items.map(it => `<b>${it.topic.n}. ${exEsc(it.topic.short)}</b>: ${exQuickAns(it)}`), "One mark each. Put ✓ or ✗ beside each topic on the stage tracker.")}
              <p class="gx-note"><b>What to work on first:</b> the topics marked ✗, in the climb's order. One question is a quick look, not a verdict: a topic marked ✓ still gets its exam practice sheet before it's ticked off. The online check asks ${st.n === 1 ? "two questions" : "one question"} a topic and marks itself.</p>`
          };
        });

      add(`paper-ex-${st.key}-tracker`, L("start-here"), `SQA English climb: ${tag} tracker`,
        `One page to plan and track stage ${st.n}: each topic's check, lesson, online practice and exam sheet, the two folio pieces and the mini papers.`, (who, h) => ({
          pupil: `${h.sheetHead(`Road to ${st.goal}: tracker`, who)}${seStrip(st.title, "Keep this with the pupil's work", 0)}
            <p class="gx-plan">Exam date: ${blank(7)} &nbsp; Folio deadline: ${blank(7)} &nbsp; Sessions a week: ${blank(3)} &nbsp; Aim: <b>${st.n === 1 ? "National 4, ready for 5" : `${st.goal}, grade ${blank(2)}`}</b></p>
            ${exTrack(st.topics.map(t => `${t.n}. ${exEsc(t.title)}`))}
            <table class="gx-track gx-papers"><thead><tr><th>Folio piece or mini paper</th><th>Date</th><th>Self-check ✓</th><th>Marks</th><th>What to work on next</th></tr></thead>
            <tbody>${writing.map(w => `${w.kind}: ${exEsc(w.q.length > 60 ? `${w.q.slice(0, 57)}…` : w.q)}`).concat(minis.map(m => exEsc(m.title))).map(r => `<tr><td>${r}</td>${'<td class="gx-cell"></td>'.repeat(4)}</tr>`).join("")}</tbody></table>
            <p class="gx-plan"><b>Secure</b> means about three-quarters of the online practice right, and the exam sheet's question answered at the level the answers page describes for ${st.goal}.</p>`,
          answers: lookForPage(h, `Road to ${st.goal}: tracker`, [
            "Plan with the check: start with the topics marked ✗, in the climb's order. Reading topics and writing topics alternate well: one of each a session.",
            "Each topic: the lesson, then the online practice (aim for 75% or more), then the exam practice sheet. Mark its exam question with the marking on the answers page, then compare with the model together.",
            st.n === 1 ? "National 4 is assessed in class, with no exam. The two writing pieces here are good evidence for it, and the habit National 5's folio needs."
              : st.n === 4 ? "The portfolio piece and the dissertation are 30% of the course mark each, written over the year. Use the two writing tasks to practise for the portfolio (only one piece is submitted), and the dissertation topic to plan early."
              : "The two folio pieces are 30% of the course mark, written in class over weeks. Use these tasks to practise: plan, draft, self-check, then redraft once.",
            "Then the mini papers. About 50% or more on a mini paper is roughly a C; 60% or more is a good sign the stage is done.",
            "Marks here come from PopSpell's work and your marking. They are a guide for planning, not a predicted grade."])
        }));

      const grade = SC.GRADES[st.n - 1];
      add(`paper-ex-${st.key}-expects`, L("start-here"), `What the exam expects: SQA ${tag} English`,
        `What ${st.goal} English takes: the kinds of question, how SQA-style marking works (own words, analysis, the Scottish text and the essay), and the stage's folio checklist.`, (who, h) => ({
          pupil: `${h.sheetHead(`What the exam expects: ${tag}`, who)}${seStrip(st.title, "Read, then talk it through", 0)}
            ${box(`What ${grade[0]} looks like`, `<p>${exEsc(grade[1]).replace("Writing:", "<br><b>Writing:</b>").replace("Reading:", "<b>Reading:</b>")}</p>`)}
            ${box("This stage", `<p>${exEsc(st.about)}</p>
              ${st.n === 1 ? "<p>National 4 has no exam: your teacher assesses reading, writing, talking and listening in class, plus an added value unit. Every skill here is one National 5's RUAE and essay expect you to have already.</p>"
                : st.n === 2 ? "<p>National 5 is two exam papers (RUAE 30 marks, Critical Reading 40) plus the folio (30). Most RUAE marks come from own-words and analysis questions: a reference plus a clear comment, every time.</p>"
                : st.n === 3 ? "<p>Higher has the same three parts as National 5, but the RUAE has two passages and ends with a 5-mark comparison, and every answer needs more precise, insightful comment.</p>"
                : "<p>Advanced Higher is four parts: two question papers of 1 hour 30 minutes and 20 marks each (Literary Study: one critical essay on texts you've studied; Textual Analysis: a critical analysis of one unseen text), a portfolio piece (30 marks) and a 2,500 to 3,500 word dissertation (30 marks).</p>"}`)}
            ${box("How answers are marked", st.n === 1
              ? `<p><b>Own words:</b></p>${exLevels(SC.OWN_WORDS)}<p><b>Analysis (word choice, imagery, sentence structure, tone):</b></p>${exLevels(SC.MARKS_2)}`
              : st.n === 4 ? `<p><b>Textual Analysis</b> (out of 20):</p>${exLevels(SC.TA_20)}<p><b>Literary Study</b> (out of 20):</p>${exLevels(SC.LIT_20)}`
              : `<p><b>Analysis:</b> up to 2 marks for each reference with its comment.</p>${exLevels(SC.MARKS_2)}<p><b>The Scottish text's final 10-mark question:</b></p>${exLevels(SC.FINAL_10)}<p><b>The critical essay</b> is marked out of 20; 10 is about a pass.</p>`)}
            ${box(st.n === 1 ? "Writing: what to check" : st.n === 4 ? "The portfolio: one piece, 15 marks doubled" : "The folio: two pieces, 15 marks each", `${st.n === 1 ? "" : `<p>${exEsc((SC.writingFor || {})[st.key] || SC.EXAM.writing)}</p>`}
              <div class="ex-cols">${exTicks(SC.CHECK[st.key].content)}${exTicks(SC.CHECK[st.key].accuracy)}</div>`)}`,
          answers: lookForPage(h, `What the exam expects: ${tag}`, [
            `Read the "${grade[0]}" box together and ask the pupil to put it in their own words: what does their reading need, and their writing?`,
            "Look at how analysis is marked: a reference alone gets nothing. Take an answer the pupil wrote recently and count its marks together: which comment was basic (1) and which detailed (2)?",
            "The writing checklist is the same one on the stage's folio task sheets and on the My next step page. Use it before every draft is handed in.",
            `Exam facts are from SQA's published course specifications for ${st.n === 4 ? "Advanced Higher English (2025 onwards)" : "National 5 and Higher English"}. Check SQA's website for this year's dates${st.n === 4 ? " and rules" : " and set Scottish texts"}.`,
            "Grade descriptions and marking here are PopSpell's plain-words summary, not SQA's own wording."])
        }));

      writing.forEach(w => {
        const check = SC.CHECK[st.key];
        if (w.marked) exRank(add, `paper-ex-rank-${w.id}`, L("writing"), `${w.kind.toLowerCase()} (${tag})`, w.q, exLevels(SE_FOLIO), w.model, `about ${w.grade}`, w.marked);
        add(`paper-ex-write-${w.id}`, L("writing"), `SQA English folio task: ${w.kind.toLowerCase()} (${tag})`,
          `${w.paper}: plan, draft in about ${w.minutes} minutes, then check against the stage's list. The answers page has a model with notes and the 15-mark folio bands.`, (who, h) => ({
            pupil: `${h.sheetHead(`Folio task: ${w.kind.toLowerCase()}`, who)}${seStrip(`${st.title}, aiming at ${w.grade}`, `${w.paper} · first draft ${w.minutes} minutes`, w.marks)}
              ${box("The task", `<p class="ex-big">${exEsc(w.q)}</p><p><i>(${w.marks} marks: content, structure, expression and technical accuracy${st.n === 1 ? "" : st.n === 4 ? ". At Advanced Higher there is no word limit, and the mark is doubled" : `. A final folio piece is up to ${st.n === 2 ? "1,000" : "1,300"} words`})</i></p>`)}
              ${box("Plan (10 minutes)", `<ol class="ex-plan">${w.plan.map(p => `<li>${exEsc(p)}</li>`).join("")}</ol><div class="pp-draw ex-planbox"></div>`)}
              <p class="ex-more"><b>Draft</b> on lined paper, or on the My next step page. Then <b>check</b>: tick each line you can honestly tick, and fix what you can't. A folio piece is redrafted: one redraft after feedback is normal.</p>
              <div class="ex-cols ex-self">${exTicks(check.content)}${exTicks(check.accuracy)}</div>`,
            answers: `${h.brandHead(`Model and marking: ${w.kind.toLowerCase()}`, "For the adult, not the pupil.")}
              ${exModel(`A model, about ${w.grade}`, w.model)}
              <p class="ex-sub">Why it works</p>${exList(w.notes)}
              <p class="ex-sub">How a folio piece is marked (out of 15)</p>${exLevels(SE_FOLIO)}
              <p class="gx-note">Find the band that fits best overall, then go up or down within it. In feedback, name one thing that would lift it, not ten: a folio draft is for improving. Bands are PopSpell's plain-words summary of SQA's marking.</p>`
          }));
      });

      minis.forEach(m => {
        const on = m.texts || (m.t ? [m.t] : []);
        // The parts of a mini paper: a topic's question (ref), a question of its own, or a critical essay
        const parts = m.parts.map(p => {
          if (p.ref) { const w = EX.topic(p.ref).written; return { ref: p.ref, q: w.q, marks: w.marks, minutes: p.minutes, w }; }
          return { q: p.q, marks: p.marks, minutes: p.minutes, w: p, essay: p.essay };
        });
        const total = parts.reduce((s, p) => s + p.marks, 0);
        // The short questions' marking (own words, 2 marks a reference) is shown once at the top, not under every part
        const SHARED = [[SC.OWN_WORDS, "Own-words questions"], [SC.MARKS_2, "Analysis questions: each reference with its comment"]];
        const shared = SHARED.filter(([lv]) => parts.some(p => !p.ref && p.w.levels === lv));
        const partLevels = p => SHARED.some(([lv]) => p.w.levels === lv) || p.essay || p.ref ? { levels: [] } : {};
        add(`paper-ex-${m.id}`, L("mini-papers"), `${m.title} (SQA English)`,
          `${m.minutes} minutes, like a paper cut down: ${parts.map(p => `${p.marks} marks`).join(", ")}. Answers on lined paper; the answers page has what to look for and the marking.`, (who, h) => ({
            pupil: `${h.sheetHead(m.title.replace("Mini paper: ", "Mini paper, "), who)}${seStrip(st.title, `${m.minutes} minutes · answer on lined paper`, total)}
              ${exTexts(on)}
              ${parts.map((p, i) => `<div class="pp-q ex-mq"><p><b>${i + 1}.</b> ${exEsc(p.q)} <span class="gx-mk">(${exMk(p.marks)}, about ${p.minutes} minutes)</span></p>
                ${p.essay ? `<p class="ex-tip">Plan for 5 minutes: a line of thought and three or four points. Check for the last 3.</p>` : ""}</div>`).join("")}`,
            answers: `${h.brandHead(`Marking: ${m.title}`, "For the adult, not the pupil.")}
              <p class="gx-note">Total ${total} marks. About 50% is roughly a C; 60% or more and the stage is going well. Note each part's marks on the stage tracker.</p>
              ${shared.length ? `<div class="ex-cols">${shared.map(([lv, name]) => `<div><p class="ex-sub">${name}</p>${exLevels(lv)}</div>`).join("")}</div>` : ""}
              <div class="ex-mini">${parts.map((p, i) => exWrittenAns(Object.assign({}, p.w, { q: p.q, marks: p.marks }, partLevels(p), p.ref ? { model: "" } : {}), i + 1)
                + (p.essay ? `<p class="ex-tip">Mark out of 20 with the critical essay bands on the answers page of "${exEsc(EX.topic(`${st.key}-essay`).title)}" (SQA English practice ${st.n}.${EX.topic(`${st.key}-essay`).n}). 10 is about a pass.</p>` : "")
                + (p.ref ? `<p class="ex-tip">The marking and a model answer are on the answers page of "${exEsc(EX.topic(p.ref).title)}" (SQA English practice ${EX.topic(p.ref).stage.n}.${EX.topic(p.ref).n}).</p>` : "")).join("")}</div>`
          }));
      });
    });

    // ---------- Both exams in a page, and a route for a pupil working alone ----------
    add("paper-ex-sqa-exam", SE_LESSON("en5-start-here"), "SQA National 5 and Higher English: the exams in a page",
      "Both question papers and the folio at a glance: what each part asks, its marks and how long to spend, plus what National 4, 5 and Higher look like.", (who, h) => ({
        pupil: `${h.sheetHead("National 5 and Higher English: the exams", who)}${seStrip("All stages", "Read, then keep it in your folder", 0)}
          ${SC.EXAM.papers.map(p => box(`${exEsc(p.name)} (${p.marks} marks)`, `<p><i>${exEsc(p.time)}. ${exEsc(p.text)}</i></p>
            <table class="ex-paper"><thead><tr><th>Q</th><th>What it asks</th><th>Marks</th><th>Time</th></tr></thead><tbody>${p.qs.map(([n, what, mk, time]) => `<tr><td>${n}</td><td>${exEsc(what)}</td><td>${mk}</td><td>${time}</td></tr>`).join("")}</tbody></table>`)).join("")}
          ${box("The portfolio (30 marks)", `<p>${exEsc(SC.EXAM.writing)} Up to 1,000 words a piece at National 5, 1,300 at Higher.</p>`)}
          ${box("Good to know", `<p>${exEsc(SC.EXAM.reading)}</p><p>${exEsc(SC.EXAM.spoken)}</p>`)}
          ${box("What each level looks like", `<table class="ex-levels">${SC.GRADES.map(([g, d]) => `<tr><th>${g}</th><td>${exEsc(d)}</td></tr>`).join("")}</table>`)}`,
        answers: lookForPage(h, "National 5 and Higher English: the exams", [
          SC.EXAM.boards,
          "Ask the pupil: how many marks is the folio worth? (30, as much as the RUAE paper.) How long should a 2-mark question take? (About two minutes: a minute a mark.)",
          "The critical essay must be on a different genre from the Scottish text answered in Section 1. Check which texts the pupil has studied for each.",
          "A common way to lose marks is writing long answers to 2-mark questions and running out of time for the final question. Practise to the times in the tables.",
          "Level descriptions are PopSpell's plain-words summary, not SQA's own wording."])
      }));

    add("paper-ex-sqa-route", SE_LESSON("my-next-step"), "SQA English climb: my route from National 4 to Advanced Higher",
      "One page for a pupil working on their own (at home, or homeschooled): the four stages, what to do each session, marking your own answers honestly, and when to move on.", (who, h) => ({
        pupil: `${h.sheetHead("My route: SQA English, National 4 to Advanced Higher", who)}${seStrip("SQA English climb", "Self-guided", 0)}
          ${box("The four stages", `${SC.STAGES.map(s => `<p><b>${exEsc(s.title)}.</b> ${exEsc(s.about)}</p>`).join("")}<p>Start where your check says. You don't have to go to the top: a National 5 pass is a fine place to stop.</p>`)}
          ${box("Each session (about 45 minutes)", `<p><b>1.</b> Open <b>popspell.com/english-climb.html?course=sqa</b> and press <b>My next step</b>. <b>2.</b> Do what it says: a check, a topic's questions, a folio task, or a mini paper. <b>3.</b> Read the reason after every question, even when you were right. <b>4.</b> For written answers, count your marks honestly: a reference with no comment scores nothing.</p>`)}
          ${box("Reading every day", `<p>Ten minutes a day of good journalism (a long read in a Scottish or UK newspaper) is the best RUAE practice there is. Pick one sentence a day and ask: why did the writer choose that word?</p>`)}
          ${box("When to move on", `<p>A topic is <b>secure</b> when you get about three-quarters of a set of its questions right. When a stage's topics are secure and you've drafted its two folio pieces, take a mini paper. About 60% or more? Start the next stage.</p>`)}
          <p class="gx-plan">My exam date: ${blank(7)} &nbsp; My course: ${blank(5)} &nbsp; My Scottish text: ${blank(6)} &nbsp; Stage I'm on: ${blank(3)}</p>`,
        answers: lookForPage(h, "My route: SQA English, National 4 to Advanced Higher", [
          "For the adult at home: the climb page keeps progress on this device only, in this browser. Nothing is sent anywhere, so use the same device each time.",
          "Once a week, ask to see one written answer and count its marks together with the marking on the answers page.",
          "Folio pieces and essays can't mark themselves. The bands and models make self-marking honest, but a teacher or tutor's look now and then is worth a lot.",
          "Scottish set texts are chosen by the school from SQA's list. The Scottish text practice here uses Burns and Stevenson; the method (extract questions, then the 10-mark question) is the same for any set text.",
          "Scores are a guide for planning, not a predicted grade."])
      }));
  }
  /* ===================== EA Literacy Stages 4 to 7 ===================== */

  // Block 35: the ch in loch. There's no online list for it (the voice can't say the sound), so this sheet is the practice.
  add("paper-ea47-scots-ch", "lesson-second-ea-stages-4-7-block-35-scots-ch", "Scots words with ch (as in loch)",
    "Say and spell Scots words where ch is the sound at the back of the throat, match them to English words, and spot the pattern.", (who, h) => {
    const pairs = shuffle([["nicht", "night"], ["licht", "light"], ["bricht", "bright"], ["richt", "right"], ["micht", "might"],
      ["fecht", "fight"], ["dochter", "daughter"], ["eneuch", "enough"]]).slice(0, 6);
    return {
      pupil: `${h.sheetHead("Scots words with ch (as in loch)", who)}
        <p>In Scots, and in Scottish English, <b>ch</b> can be a sound made at the back of the throat, as in <b>loch</b> and <b>och</b>. Your teacher will say these words with you.</p>
        <p class="pp-bank"><b>Say them:</b> loch, och, dreich, bricht, nicht, licht, clachan, pibroch</p>
        ${box("1. Write the English word for each Scots word", `<table class="pp-table"><tr><th>Scots</th><th>English</th></tr>${pairs.map(([s]) => `<tr><td>${s}</td><td>${blank(8)}</td></tr>`).join("")}</table>`)}
        ${box("2. What do you notice?", `<p>Look at the Scots and English words. Which letters does English write where Scots writes <b>ch</b>?</p>${lines(2)}`)}
        ${box("3. Places with ch", `<p>Lochgelly, Auchtermuchty and Ecclefechan all have the sound. Find three more Scottish places or names with it.</p>${lines(2)}`)}
        ${box("4. Use a Scots word", `<p>Write a sentence about the weather using <b>dreich</b> (dull, grey and wet).</p>${lines(2)}`)}`,
      answers: answersPage(h, "Scots words with ch (as in loch)", pairs.map(([s, e]) => `${s}: <b>${e}</b>`).concat([
        "2. English writes <b>gh</b> (night, light, bright). Long ago English said that sound too, and the spelling kept it after the sound stopped.",
        "3. Any names with the sound: for example Loch Lomond, Lochaber, Auchinleck, Mauchline, Buchan, Strachan, Murdoch.",
        "4. Any sentence that uses dreich to describe dull, wet weather."]),
        "Say the words to the pupil: the online voice can't make this sound.")
    };
  });
  // England's Reception maths (the Early Learning Goals): one sheet for each lesson in
  // content/lessons/20-england-reception-maths.json. Big, simple pictures; the adult reads the instructions.
  // Pictures at a set printed size (young sheets otherwise stretch them to the page width)
  const sized = (mm, html) => `<span style="display:inline-block;width:${mm}mm;vertical-align:middle">${html}</span>`;
  const DICE = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[25, 25], [50, 50], [75, 75]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]] };
  const dotsBox = (pts, w = 100) => svg(w, w, `<rect x="2" y="2" width="${w - 4}" height="${w - 4}" rx="14" class="pp-frame"/>${pts.map(([x, y]) => `<circle cx="${x * w / 100}" cy="${y * w / 100}" r="${w / 11}" class="pp-dot"/>`).join("")}`);
  const scatter = (n, w = 100) => {
    const pts = [];
    for (let tries = 0; pts.length < n && tries < 3000; tries++) {
      const p = [16 + rand(68), 16 + rand(68)];
      if (pts.every(q => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 > 380)) pts.push(p);
    }
    return pts;
  };
  // A ten frame: filled counters first, then a second colour (open circles), then empty squares
  const tenFrame = (filled, other = 0) => svg(250, 104, `${[0, 1].map(r => [0, 1, 2, 3, 4].map(c => {
    const i = r * 5 + c, x = 5 + c * 48, y = 5 + r * 48;
    return `<rect x="${x}" y="${y}" width="48" height="48" class="pp-frame"/>${i < filled ? `<circle cx="${x + 24}" cy="${y + 24}" r="16" class="pp-dot"/>` : i < filled + other ? `<circle cx="${x + 24}" cy="${y + 24}" r="16" fill="none" stroke="#333" stroke-width="3"/>` : ""}`;
  }).join("")).join("")}`);

  add("paper-r-how-many", "lesson-england-reception-seeing-how-many-up-to-5", "How many dots?", "Dice patterns and jumbles of 1 to 5 dots: say how many without counting, then write it.", (who, h) => {
    const boxes = shuffle([1, 2, 3, 4, 5].map(n => ({ n, pts: DICE[n] })).concat(shuffle([2, 3, 4, 5]).slice(0, 4).map(n => ({ n, pts: scatter(n) })))).slice(0, 9);
    return {
      pupil: `${h.sheetHead("How many dots?", who)}
        <p>Look quickly. How many dots? Say it, then write the number.</p>
        <div class="pp-grid3">${boxes.map((b, i) => `<div class="pp-cell"><p><b>${i + 1}.</b></p>${dotsBox(b.pts)}<p>${blank(3)}</p></div>`).join("")}</div>
        <p><b>10.</b> Draw 4 dots in your own pattern.</p><div class="pp-draw pp-short"></div>`,
      answers: answersPage(h, "How many dots?", boxes.map(b => `${b.n}`).concat(["Any 4 dots. Ask: how would someone see 4 quickly? (2 and 2, or 3 and 1)"]),
        "Watch: do they see the number, or point and count each dot? Seeing it is the goal; counting is fine to check.")
    };
  });

  add("paper-r-number-parts", "lesson-england-reception-what-numbers-are-made-of", "What's inside the number?", "Ten frames with two colours: write the two parts and the whole.", (who, h) => {
    const rows = shuffle([[3, 2], [4, 1], [2, 3], [5, 2], [4, 3], [6, 2], [5, 4], [3, 3]]).slice(0, 6);
    return {
      pupil: `${h.sheetHead("What's inside the number?", who)}
        <p>Count the full circles, then the empty circles. Write the two parts, then how many altogether.</p>
        <div class="pp-grid3">${rows.map(([a, b], i) => `<div class="pp-cell"><p><b>${i + 1}.</b></p>${sized(52, tenFrame(a, b))}<p>${blank(2)} and ${blank(2)} make ${blank(2)}</p></div>`).join("")}</div>`,
      answers: answersPage(h, "What's inside the number?", rows.map(([a, b]) => `${a} and ${b} make ${a + b}`),
        "Ask: can you make the same number a different way? (For 5: 4 and 1, 3 and 2, 5 and 0.)")
    };
  });

  add("paper-r-bonds-5", "lesson-england-reception-number-bonds-to-5", "Pairs that make 5", "Missing parts of 5 with dots, and take-away pictures within 5.", (who, h) => {
    const parts = shuffle([0, 1, 2, 3, 4, 5]).slice(0, 4);
    const takes = shuffle([[5, 2], [4, 1], [5, 3], [3, 1], [4, 2]]).slice(0, 3);
    const apples = (n, gone) => svg(230, 50, Array.from({ length: n }, (_, i) => `<circle cx="${25 + i * 45}" cy="25" r="18" fill="none" stroke="#333" stroke-width="3"/>${i >= n - gone ? `<line x1="${9 + i * 45}" y1="9" x2="${41 + i * 45}" y2="41" stroke="#333" stroke-width="3"/>` : ""}`).join(""));
    return {
      pupil: `${h.sheetHead("Pairs that make 5", who)}
        <p><b>Make 5.</b> How many more dots make 5? Draw them, then write the number.</p>
        <div class="pp-grid3">${parts.map((p, i) => `<div class="pp-cell"><p><b>${i + 1}.</b></p>${dotsBox(DICE[p] || [], 100)}<p>${p} and ${blank(2)} make 5</p></div>`).join("")}</div>
        <p><b>Take away.</b> Some have been eaten (crossed out). How many are left?</p>
        ${takes.map(([n, g], i) => `<div class="pp-cell"><p><b>${i + 5}.</b> ${sized(55, apples(n, g))} &nbsp; ${n} take away ${g} leaves ${blank(2)}</p></div>`).join("")}`,
      answers: answersPage(h, "Pairs that make 5", parts.map(p => `${p} and ${5 - p} make 5`).concat(takes.map(([n, g]) => `${n} take away ${g} leaves ${n - g}`)),
        "The pairs to know by heart: 0 and 5, 1 and 4, 2 and 3 (and the other way round).")
    };
  });

  add("paper-r-ten-frames", "lesson-england-reception-number-bonds-to-10-and-doubles", "Ten frames and doubles", "How many more to make 10 on a ten frame, and doubles with dice.", (who, h) => {
    const tens = shuffle([9, 8, 7, 6, 5, 3]).slice(0, 4);
    const dbl = shuffle([1, 2, 3, 4, 5]).slice(0, 3);
    return {
      pupil: `${h.sheetHead("Ten frames and doubles", who)}
        <p><b>Make 10.</b> How many empty squares? Write the pair that makes 10.</p>
        <div class="pp-grid3">${tens.map((n, i) => `<div class="pp-cell"><p><b>${i + 1}.</b></p>${sized(52, tenFrame(n))}<p>${n} and ${blank(2)} make 10</p></div>`).join("")}</div>
        <p><b>Doubles.</b> Both dice are the same. How many altogether?</p>
        <div class="pp-grid3">${dbl.map((n, i) => `<div class="pp-cell"><p><b>${i + 5}.</b></p>${sized(22, dotsBox(DICE[n], 70))} ${sized(22, dotsBox(DICE[n], 70))}<p>double ${n} is ${blank(2)}</p></div>`).join("")}</div>`,
      answers: answersPage(h, "Ten frames and doubles", tens.map(n => `${n} and ${10 - n} make 10`).concat(dbl.map(n => `double ${n} is ${2 * n}`)),
        "Count the empty squares, or see them: a full row is 5.")
    };
  });

  add("paper-r-more-fewer", "lesson-england-reception-more-fewer-the-same", "More, fewer or the same", "Two groups of dots: circle the one with more (or tick the same), then compare numbers.", (who, h) => {
    const pairs = shuffle([[3, 5], [6, 4], [7, 7], [2, 6], [8, 5], [4, 4]]).slice(0, 4);
    const nums = shuffle([[4, 7], [9, 6], [3, 8], [10, 5]]).slice(0, 3);
    return {
      pupil: `${h.sheetHead("More, fewer or the same", who)}
        <p>Circle the box with <b>more</b> dots. If they are the same, tick ☐ the same.</p>
        ${pairs.map(([a, b], i) => `<div class="pp-cell"><p><b>${i + 1}.</b> ${sized(32, dotsBox(scatter(a), 90))} &nbsp; ${sized(32, dotsBox(scatter(b), 90))} &nbsp; ☐ the same</p></div>`).join("")}
        <p>Circle the number that is <b>more</b>.</p>
        ${nums.map(([a, b], i) => `<p><b>${i + 5}.</b> <span style="font: 700 22pt Arial, sans-serif">${a}</span> &nbsp; or &nbsp; <span style="font: 700 22pt Arial, sans-serif">${b}</span></p>`).join("")}`,
      answers: answersPage(h, "More, fewer or the same", pairs.map(([a, b]) => (a === b ? `The same (${a} and ${b})` : `The ${a > b ? "first" : "second"} box (${Math.max(a, b)} is more than ${Math.min(a, b)})`))
        .concat(nums.map(([a, b]) => `${Math.max(a, b)}`)), "Ask them to check by matching dots one to one, or counting.")
    };
  });

  add("paper-r-pairs-sharing", "lesson-england-reception-odd-and-even-and-sharing", "Pairs and sharing", "Ring dots in pairs to see odd or even, and share things fairly between two plates.", (who, h) => {
    const ns = shuffle([4, 5, 6, 7, 8, 9]).slice(0, 4);
    const share = shuffle([4, 6, 8, 10]).slice(0, 2);
    return {
      pupil: `${h.sheetHead("Pairs and sharing", who)}
        <p>Ring the dots in pairs. Is there one left over? Tick <b>odd</b> (one left over) or <b>even</b> (all in pairs).</p>
        <div class="pp-grid3">${ns.map((n, i) => `<div class="pp-cell"><p><b>${i + 1}.</b></p>${dotsBox(scatter(n))}<p>☐ odd ☐ even</p></div>`).join("")}</div>
        ${share.map((n, i) => `<p><b>${i + 5}.</b> Share ${n} sweets fairly between the two plates. Draw them. Each plate gets ${blank(2)}</p>
          ${sized(115, svg(300, 90, `<ellipse cx="75" cy="45" rx="68" ry="38" class="pp-frame"/><ellipse cx="225" cy="45" rx="68" ry="38" class="pp-frame"/>`))}`).join("")}`,
      answers: answersPage(h, "Pairs and sharing", ns.map(n => `${n}: ${n % 2 ? "odd (one left over)" : "even (all in pairs)"}`).concat(share.map(n => `${n} shared between 2: ${n / 2} each`)),
        "Even numbers share fairly between two; odd numbers leave one over.")
    };
  });

  add("paper-r-past-20", "lesson-england-reception-counting-past-20", "Counting past 20", "Fill the gaps on number tracks from 18 to 40, and what comes next.", (who, h) => {
    const start = pick([18, 20, 21]);
    const track = Array.from({ length: 20 }, (_, i) => start + i);
    const gaps = new Set(shuffle(track.slice(1)).slice(0, 7));
    const next = shuffle([19, 23, 26, 29, 31, 35, 39]).slice(0, 4).sort((a, b) => a - b);
    const cell = (n, hide) => `<span class="pp-num${hide ? " pp-gap" : ""}">${hide ? "" : n}</span>`;
    return {
      pupil: `${h.sheetHead("Counting past 20", who)}
        <p><b>1.</b> Count along. Fill in the missing numbers.</p><div class="pp-track">${track.map(n => cell(n, gaps.has(n))).join("")}</div>
        <p><b>2.</b> What comes next?</p>${next.map(n => `<p>${n}, ${blank(3)}</p>`).join("")}
        <p><b>3.</b> What comes just before 30? ${blank(3)}</p>`,
      answers: answersPage(h, "Counting past 20", [`Missing: ${[...gaps].sort((a, b) => a - b).join(", ")}`, ...next.map(n => `${n}, ${n + 1}`), "29"],
        "Listen for twenty-nine, thirty: the tens change and the ones start again.")
    };
  });

  /* ===================== A level maths exam climb (England, Years 12 and 13) =====================
     The GCSE and SQA climbs' sheets for A level Mathematics: stage 1 is Year 12 (the AS content), stage 2 is
     Year 13. For each stage: a check, a tracker, an exam-style sheet for each of its 14 topics and mini papers;
     then "what the exam expects", exam technique and a route for a student working alone. Questions come from
     PopActivities.examBank.alevel (activities.js), so every print is a fresh set. Pure, statistics and
     mechanics follow the DfE's GCE AS and A level subject content for mathematics (2016), which every exam
     board (AQA, Edexcel, OCR, OCR MEI) follows. Questions are PopSpell's own, never exam board papers. */

  const ALX = () => window.PopActivities.examBank.alevel;
  const AL_LESSON = slug => `lesson-alevel-maths-${slug}`;
  const alStrip = (what, calc, marks) => `<p class="qd-strip gx-strip"><b>A level maths climb</b><span>${what}</span><span>${calc}</span>${marks ? `<span>Total ___ / ${marks}</span>` : "<span>Done ☐</span>"}</p>`;
  const alAfter = `<p class="gx-note"><b>Marking the A level way:</b> each bullet (•1, •2…) is one mark. Exam boards call them M marks (a correct method), A marks (an accurate answer from a correct method) and B marks (a fact or result on its own).
    A slip is followed through: later steps done correctly with a wrong value still earn their method marks. An answer with no working may get no marks, and "show that" needs every step.</p>`;

  const AL_STAGE_LIST = [
    { key: "y12", n: 1, course: "Year 12", name: "Year 12 (AS content)", next: "Year 13",
      topics: [["proof", "Proof, surds and indices"], ["quadratics", "Quadratics, the discriminant and inequalities"], ["polynomials", "Polynomials, the factor theorem and graphs"],
        ["coordinates", "Coordinate geometry: lines and circles"], ["binomial", "The binomial expansion"], ["trig", "Trigonometry: the sine and cosine rules, graphs and equations"],
        ["logs", "Exponentials and logarithms"], ["differentiation", "Differentiation from first principles to stationary points"], ["integration", "Integration and the area under a curve"],
        ["vectors", "Vectors in two dimensions"], ["sampling", "Statistical sampling and data"], ["probability", "Probability and the binomial distribution"],
        ["hypothesis", "Hypothesis testing with the binomial distribution"], ["mechanics", "Mechanics: kinematics and Newton's laws"]] },
    { key: "y13", n: 2, course: "Year 13", name: "Year 13 (the full A level)", next: "",
      topics: [["proof", "Proof by contradiction and disproof"], ["functions", "Functions, inverses and the modulus"], ["algebra", "Partial fractions and the binomial series"],
        ["sequences", "Sequences and series"], ["radians", "Radians, small angles and reciprocal trig functions"], ["identities", "Trig identities: compound and double angles, and R cos(x − α)"],
        ["differentiation", "Differentiation: chain, product and quotient rules"], ["implicit", "Implicit and parametric differentiation, and rates of change"],
        ["integration", "Integration: substitution, by parts and partial fractions"], ["differential", "Differential equations"], ["numerical", "Numerical methods"],
        ["normal", "The normal distribution"], ["testing", "Conditional probability, and testing a mean and correlation"], ["mechanics", "Mechanics: projectiles, friction, moments and variable acceleration"]] }
  ];

  const AL_APPLIED = /-(sampling|probability|hypothesis|mechanics|normal|testing)$/;
  AL_STAGE_LIST.forEach(st => {
    const L = slug => AL_LESSON(`${st.key}-${slug}`);
    const T = () => ALX().stage(st.key).topics;

    add(`paper-al-${st.key}-check`, L("start-here"), `A level maths climb: ${st.course} check`,
      `One exam question on each of the 14 ${st.course} topics, in the order of the climb. The answers page shows which topics to work on first.`, (who, h) => {
        const size = list => list.reduce((t, it) => t + it.q.length + 2 * (it.scheme.length + String(it.answer).length) + (it.options ? it.options.join(" / ").length + String(it.answer).length : 0), 0);
        let items = ALX().check(st.key);
        for (let i = 0; i < 80 && size(items) > 3300; i++) { const next = ALX().check(st.key); if (size(next) < size(items)) items = next; }
        return {
          pupil: `${h.sheetHead(`${st.course} check`, who)}${alStrip(st.name, "Calculator allowed", gxTotal(items))}
            <p class="gx-intro">Answer what you can, in any order, and write your working beside each question. A topic you haven't met yet is useful to know, not a fail.</p>
            <table class="gx-base gx-check">${items.map(it => `<tr><td class="gx-topic">${it.topic.n}. ${it.topic.short}</td><td>${gxPlain(it.q)}${it.options ? ` <i>(${shuffle([it.answer].concat(it.options)).join(" / ")})</i>` : ""}<br><span class="gx-line">${blank(7)} <span class="gx-mk">(${gxMk(it.marks)})</span></span></td></tr>`).join("")}</table>`,
          answers: `${answersPage(h, `${st.course} check`, items.map(it => `<b>${it.topic.short}</b>: ${it.answer} <span class="gx-of">(${gxMk(it.marks)})</span><br><span class="gx-how">${it.scheme.replace(/ \(1 mark\)/g, "")}</span>`), "Each bullet is one mark. Copy each topic's score onto the tracker. Work first on the topics that lost marks, in the climb's order.")}`
        };
      });

    add(`paper-al-${st.key}-tracker`, L("start-here"), `A level maths climb: ${st.course} tracker`,
      `One page to plan and track ${st.name}: the check score, lesson, online practice and exam-style sheet for each topic, and mini paper scores.`, (who, h) => {
        const cell = '<td class="gx-cell"></td>';
        return {
          pupil: `${h.sheetHead(`${st.name}: tracker`, who)}${alStrip(st.name, "Keep this with the student's work", 0)}
            <p class="gx-plan">Exam board: ${blank(5)} &nbsp; Exam dates: ${blank(6)} &nbsp; Sessions a week: ${blank(3)} &nbsp; Target grade: ${blank(3)}</p>
            <table class="gx-track"><thead><tr><th>Topic, in climb order</th><th>Check<br>marks</th><th>Lesson<br>(date)</th><th>Online<br>best %</th><th>Exam sheet<br>score</th><th>Secure<br>✓</th></tr></thead>
            <tbody>${st.topics.map(([, title], i) => `<tr><td>${i + 1}. ${title}</td>${cell.repeat(5)}</tr>`).join("")}</tbody></table>
            <p class="gx-plan"><b>Secure</b> means about three-quarters of the exam sheet's marks, with working shown, on two different days.</p>
            <table class="gx-track gx-papers"><thead><tr><th>Mini paper</th><th>Date</th><th>Score</th><th>Topics to go back to</th></tr></thead>
            <tbody>${Array.from({ length: 4 }, () => `<tr>${cell.repeat(4)}</tr>`).join("")}</tbody></table>`,
          answers: lookForPage(h, `${st.name}: tracker`, [
            "Plan with the check: work on the topics that lost marks first, in the climb's order.",
            "Each topic: the lesson, then the online practice (aim for 80% or more), then the exam-style sheet marked one bullet a mark.",
            "Every three or four sessions, a mini paper. Note the topics it shows up and go back to them.",
            st.n === 1 ? "Year 12 is the AS content: pure maths about two-thirds, statistics and mechanics a sixth each. When most topics are secure and mini papers score about half or more, move on to Year 13."
              : "Year 13 questions lean on Year 12's algebra, trigonometry and calculus: when a topic loses marks, check the Year 12 skill under it before practising more.",
            "Scores here come from PopSpell's work and your marking. They are a guide for planning, not a predicted grade."])
        };
      });

    st.topics.forEach(([slug, title], i) => {
      add(`paper-al-${st.key}-${slug}`, L(slug), `Exam practice (A level ${st.course}) ${i + 1}: ${title}`,
        "Six exam-style questions with marks, easiest first, and an answers page marked one bullet a mark. New numbers every print.", (who, h) => {
          let pics = 0;
          const items = ALX().items(`${st.key}-${slug}`, 6).sort((a, b) => a.marks - b.marks || (a.pic ? 1 : 0) - (b.pic ? 1 : 0))
            .map(it => (it.pic && ++pics > 2 ? Object.assign({}, it, { pic: "" }) : it));
          const anyCalc = items.some(it => it.calc), total = gxTotal(items);
          return {
            pupil: `${h.sheetHead(`Exam practice: ${title}`, who)}${alStrip(`${st.course}: topic ${i + 1} of 14`, anyCalc ? "Calculator only where it says" : "No calculator", total)}
              ${items.map((it, j) => gxQ(it, j + 1)).join("")}`,
            answers: answersPage(h, `Exam practice: ${title}`, gxScheme(items), `Total ${total} marks. The answer, then where each mark comes from.`, alAfter)
          };
        });
    });

    [["pure", "Mini paper: pure maths", "Six questions from the pure topics, like Paper 1. About 25 minutes.", it => it.marks >= 2 && !it.pic, "Calculator allowed", t => !AL_APPLIED.test(t.id)],
      ["applied", "Mini paper: statistics and mechanics", "Five questions from the statistics and mechanics topics, like the applied paper. About 20 minutes.", it => it.marks >= 2 && !it.pic, "Calculator allowed", t => AL_APPLIED.test(t.id)],
      ["reasoning", "Mini paper: longer questions", "Four longer questions (3 or 4 marks each), where most marks are for the steps of working. About 20 minutes.", it => it.marks >= 3 && !it.pic, "Calculator allowed", () => true]]
      .forEach(([slug, title, detail, keep, calc, which]) => add(`paper-al-${st.key}-mini-${slug}`, L("mini-papers"), `${title} (A level ${st.course})`, detail, (who, h) => {
        const items = shuffle(T().filter(which)).map(t => ALX().items(t.id, 1, keep)[0]).filter(Boolean).slice(0, slug === "reasoning" ? 4 : slug === "applied" ? 5 : 6).sort((a, b) => a.marks - b.marks);
        const total = gxTotal(items);
        return {
          pupil: `${h.sheetHead(`${title.replace("Mini paper: ", "Mini paper, ")}`, who)}${alStrip(st.name, calc, total)}
            <p class="gx-intro">Like the real exam: show your working on every question, and give answers to 3 significant figures unless the question says otherwise.</p>
            ${items.map((it, j) => gxQ(Object.assign({}, it, { calc: false }), j + 1, slug === "reasoning" ? 1.3 : 1)).join("")}`,
          answers: answersPage(h, `${title} (A level ${st.course})`, gxScheme(items), `Total ${total} marks. Note the topic of each question that lost marks on the tracker.`, alAfter)
        };
      }));
  });

  // ---------- What the exam expects ----------
  add("paper-al-expects", AL_LESSON("what-the-exam-expects"), "What the exam expects: A level Mathematics",
    "A level Mathematics in a page: the three papers, what each board shares, the large data set, how marks are given, and a model answer marked step by step.", (who, h) => ({
      pupil: `${h.sheetHead("What the exam expects: A level Mathematics", who)}${alStrip("Years 12 and 13", "Read, then talk it through", 0)}
        ${box("The exams", `<p>All of A level Mathematics is examined at the end of Year 13: <b>three papers of 2 hours</b>, each 100 marks, all calculator allowed. Most boards give two papers to pure maths and one to statistics and mechanics (OCR MEI and AQA split them a little differently). Grades are A* to E. There's no coursework.</p>`)}
        ${box("AS level, if you take it", `<p>Some students sit AS Mathematics at the end of Year 12: two papers on the Year 12 content. AS marks don't count towards the A level; the A level exams cover everything again.</p>`)}
        ${box("What every board shares", `<p>The content is the same for AQA, Edexcel, OCR and OCR MEI (it's set by the Department for Education). The boards differ in the order of papers, the formulae booklet and the <b>large data set</b>: a real data set (weather, cars, countries…) that statistics questions use. Download your board's large data set and get to know it: questions assume you've explored it.</p>`)}
        ${box("How marks are given", `<p>M marks for a correct method, A marks for accurate answers (which depend on the M mark before them), B marks for a fact or result on its own. Give answers to 3 significant figures unless told otherwise, and keep full accuracy until the end. "Show that" means every step, ending exactly where the question does. Statistics conclusions must be <b>in context</b>.</p>`)}
        ${box("A model answer", `<p><b>Question:</b> X ~ B(20, 0.3). Test H₀: p = 0.3 against H₁: p > 0.3 at the 5% level, given x = 10. <i>(4 marks)</i></p>
          <p><b>Answer A</b> (4 marks): •1 X ~ B(20, 0.3) under H₀ •2 P(X ≥ 10) = 1 − P(X ≤ 9) = 0.0480 •3 0.0480 < 0.05, reject H₀ •4 there is evidence that the probability is greater than 0.3.</p>
          <p><b>Answer B</b> (3 marks): the same, but ends "reject H₀". With no conclusion in context, the last mark is lost.</p>`)}`,
      answers: lookForPage(h, "What the exam expects: A level Mathematics", [
        "Talk through answer B: the maths is right, but statistics marks need a conclusion in the words of the question.",
        "Find out which exam board the student will sit, download its specification, formulae booklet and large data set, and keep them with the tracker.",
        "A student sitting A levels as a private candidate needs an exam centre: contact one early in Year 12 (centres take bookings months ahead).",
        "Paper details are from the DfE's subject content (2016) and the boards' specifications: check your board's site for this year's dates."])
    }));

  add("paper-al-technique", AL_LESSON("exam-technique"), "A level exam technique: command words and setting out",
    "What each A level command word asks for, then three questions to set out step by step, one bullet a mark. The questions change every print.", (who, h) => {
      const WORDS = [["Write down / State", "The answer only; little or no working needed."], ["Find / Calculate / Determine", "Working, then the answer."], ["Show that", "Every step, ending with exactly what's given."],
        ["Hence", "Use the part before."], ["Hence or otherwise", "Use the part before, or another method."], ["Prove", "A complete logical argument, with a conclusion."],
        ["Exact", "Surds, fractions, π, ln and e: no decimals."], ["Sketch", "The right shape, with intercepts, turning points and asymptotes labelled."],
        ["Interpret / In context", "Say what it means in the situation, in its words and units."], ["Criticise / Comment on the model", "Name an assumption and why it might not hold."]];
      const pool = ["y12-differentiation", "y12-integration", "y12-probability", "y12-mechanics", "y13-integration", "y13-normal", "y13-numerical"].map(id => ALX().items(id, 1, it => it.marks >= 2 && !it.options && !it.pic)[0]).filter(Boolean);
      const three = shuffle(pool).slice(0, 3);
      return {
        pupil: `${h.sheetHead("Command words and setting out", who)}${alStrip("Years 12 and 13", "Calculator allowed", 0)}
          <table class="gx-words">${WORDS.map(([w, d]) => `<tr><th>${w}</th><td>${d}</td></tr>`).join("")}</table>
          <p class="qd-task"><span class="qd-n">1</span> Underline the command word in each question below.</p>
          <p class="qd-task"><span class="qd-n">2</span> Set out each answer one step a line. Number the steps •1, •2… to match the marks.</p>
          ${three.map((it, i) => gxQ(it, i + 1)).join("")}`,
        answers: answersPage(h, "Command words and setting out", gxScheme(three), "Compare the student's bullets with the scheme: does each step they wrote match a mark?", alAfter)
      };
    });

  add("paper-al-route", AL_LESSON("my-next-step"), "A level maths climb: my route through Years 12 and 13",
    "One page for a student working on their own (homeschooled or studying independently): the two stages, what to do each session, how to mark their own work and when to move on.", (who, h) => ({
      pupil: `${h.sheetHead("My route: A level Mathematics", who)}${alStrip("A level maths climb", "Self-guided", 0)}
        ${box("The two stages", `<p><b>Stage 1, Year 12</b>: proof, algebra, coordinate geometry, the binomial expansion, trig, logs, differentiation, integration, vectors, sampling, probability, hypothesis testing and kinematics. <b>Stage 2, Year 13</b>: functions, series, trig identities, more calculus, differential equations, numerical methods, the normal distribution and harder mechanics.</p>`)}
        ${box("Each session (about an hour)", `<p><b>1.</b> Open <b>popspell.com/climb.html?course=alevel</b> and press <b>My next step</b>. <b>2.</b> Do what it says: a check, a topic's practice, or a mini paper. <b>3.</b> After every question, read the marking, even when you were right. <b>4.</b> Copy any question you got wrong into a notebook with the right working. <b>5.</b> Once a week, an exam-style sheet on paper.</p>`)}
        ${box("Marking your own work", `<p>Each question says its marks, and the marking lists one bullet (•1, •2…) for each. Give yourself every bullet your working shows, even after a slip. No working, wrong answer: no marks.</p>`)}
        ${box("When to move on", `<p>A topic is <b>secure</b> at about three-quarters of the marks in one set of its practice. When all of a stage's topics are secure, do a mini paper: about half or more, and you're ready for the next stage. Then real past papers from your board.</p>`)}
        <p class="gx-plan">Exam board: ${blank(5)} &nbsp; Exam centre: ${blank(6)} &nbsp; Target grade: ${blank(3)} &nbsp; Sessions a week: ${blank(3)}</p>`,
      answers: lookForPage(h, "My route: A level Mathematics", [
        "For the adult at home: the climb page keeps progress on this device only. Nothing is sent anywhere, so use the same device each time.",
        "Check in once a week: look at the topics marked secure, and ask the student to explain one question they got wrong and how they fixed it.",
        "If a topic stays below half its marks after three sessions, it needs teaching, not more practice: use the topic's lesson, or a tutor.",
        "Private candidates need an exam centre: book early in Year 12.",
        "Scores are a guide for planning, not a predicted grade."])
    }));
  /* ===================== A level English climb (England, Years 12 and 13) =====================
     The GCSE and SQA English climbs' sheets (14-english-climb.js, 15-sqa-english-climb.js), for A level:
     stage 1 is English Literature, stage 2 is English Language. For each stage: a check, a tracker and
     "what the exam expects"; an exam practice sheet for each topic (the text, quick questions, then an
     A level question, with an answers page of reasons, what to look for, mark bands and a model answer);
     a writing task with a plan, self-check and a model; and two mini papers. Plus a route for a student
     working alone. The helpers (exText, exQuick, exWritten…) are 14-english-climb.js's, in the same scope.
     Questions and texts are exam-english/alevel.js's and texts.js's: PopSpell's own transcripts and articles
     and public-domain literature; nothing comes from any board's past paper. */

  if (EXB && EXB.course("alevel")) {
    const EX = EXB, AC = EX.course("alevel");
    const AE_LESSON = slug => `lesson-alevel-english-${slug}`;
    const aeStrip = (what, how, marks) => exStrip(what, how, marks, "A level English climb");
    const aeShort = st => st.n === 1 ? "Literature" : "Language";

    // ---------- An exam practice sheet for each topic ----------
    AC.STAGES.forEach(st => st.topics.forEach(t => {
      const w = t.written, on = exTextsOf(w), where = `${aeShort(st)}, topic ${t.n} of ${st.topics.length}`;
      const nQuick = on.length > 1 ? 3 : on.length ? 4 : 5;
      add(`paper-ex-${t.id}`, AE_LESSON(t.id), `A level English practice ${st.n}.${t.n}: ${t.title}`,
        `${on.length ? `${on.length > 1 ? "Two texts" : "A text"} to read, ` : ""}${nQuick} quick questions, then an A level question (${t.paper}). The answers page has the reasons, what to look for, the mark bands and a model answer.`, (who, h) => {
          const quick = exPick(t, on, nQuick);
          return {
            pupil: `${h.sheetHead(`A level practice: ${t.title}`, who)}${aeStrip(where, t.paper, 0)}
              ${exTexts(on)}
              <p class="ex-h"><b>Quick questions</b> Tick one answer each.</p>
              <div class="ex-quick">${quick.map((it, i) => exQuick(it, i + 1, on)).join("")}</div>
              <p class="ex-h"><b>Exam question</b></p>${exWritten(w, quick.length + 1)}`,
            answers: answersPage(h, `A level practice: ${t.title}`, quick.map(exQuickAns), "Quick questions: the answer, and why.",
              exWrittenAns(w, quick.length + 1) + `<p class="gx-note">Find the band that fits best overall, then go up or down within it. Bands are PopSpell's plain-words summary of how A level answers are marked, not any board's own wording.</p>`)
          };
        });
    }));

    // ---------- Each stage: the check, the tracker, what the exam expects, the writing task and the mini papers ----------
    AC.STAGES.forEach(st => {
      const short = aeShort(st);
      const L = slug => AE_LESSON(`${st.key}-${slug}`);
      const writing = AC.WRITING.filter(w => w.stage === st.key);
      const minis = AC.MINI.filter(m => m.id.startsWith(`${st.key}-`));
      const check = AC.CHECK[st.key];

      add(`paper-ex-${st.key}-check`, L("start-here"), `A level English climb: ${short} check`,
        `One question on each of the ${st.topics.length} ${short} topics, in the order of the climb, with the reasons on the answers page. It shows which topics to work on first.`, (who, h) => {
          const items = st.topics.map(t => shuffle(t.items.filter(it => exUsable(it, [])))[0]);
          return {
            pupil: `${h.sheetHead(`A level ${short}: check`, who)}${aeStrip(st.title, "About 15 minutes", items.length)}
              <p class="gx-intro">Tick one answer for each question. A question you can't do yet is useful to know, not a fail: leave it and move on.</p>
              ${items.map((it, i) => `<div class="ex-check"><p class="ex-topic">${it.topic.n}. ${exEsc(it.topic.short)}</p>${exQuick(it, i + 1, [])}</div>`).join("")}`,
            answers: `${answersPage(h, `A level ${short}: check`, items.map(it => `<b>${it.topic.n}. ${exEsc(it.topic.short)}</b>: ${exQuickAns(it)}`), "One mark each. Put ✓ or ✗ beside each topic on the tracker.")}
              <p class="gx-note"><b>What to work on first:</b> the topics marked ✗, in the climb's order. One question is a quick look, not a verdict: a topic marked ✓ still gets its practice sheet before it's ticked off. The online check asks two questions a topic and marks itself.</p>`
          };
        });

      add(`paper-ex-${st.key}-tracker`, L("start-here"), `A level English climb: ${short} tracker`,
        `One page to plan and track ${st.goal}: each topic's check, lesson, online practice and practice sheet, the writing task and the mini papers.`, (who, h) => ({
          pupil: `${h.sheetHead(`${st.goal}: tracker`, who)}${aeStrip(st.title, "Keep this with the student's work", 0)}
            <p class="gx-plan">Exam board: ${blank(6)} &nbsp; Exam dates: ${blank(7)} &nbsp; Coursework deadline: ${blank(6)} &nbsp; Target grade: ${blank(2)}</p>
            ${exTrack(st.topics.map(t => `${t.n}. ${exEsc(t.title)}`))}
            <table class="gx-track gx-papers"><thead><tr><th>Writing task or mini paper</th><th>Date</th><th>Self-check ✓</th><th>Marks</th><th>What to work on next</th></tr></thead>
            <tbody>${writing.map(w => exEsc(w.kind)).concat(minis.map(m => exEsc(m.title))).map(r => `<tr><td>${r}</td>${'<td class="gx-cell"></td>'.repeat(4)}</tr>`).join("")}</tbody></table>
            <p class="gx-plan"><b>Secure</b> means about three-quarters of the online practice right, and the practice sheet's question answered in the 16–20 band or above.</p>`,
          answers: lookForPage(h, `${st.goal}: tracker`, [
            "Plan with the check: start with the topics marked ✗, in the climb's order. One topic a week suits most sixth-form timetables.",
            "Each topic: the lesson, then the online practice (aim for 75% or more), then the practice sheet. Mark its exam question with the bands on the answers page, then compare with the model together.",
            "Coursework is about 20% of the A level. Use the coursework topic early in the year: choosing texts or data takes time.",
            "Then the mini papers. About 60% or more is a good sign the stage is going well.",
            "Marks here come from PopSpell's work and your marking. They are a guide for planning, not a predicted grade."])
        }));

      add(`paper-ex-${st.key}-expects`, L("start-here"), `What the exam expects: ${st.goal}`,
        `What ${st.goal} takes: the papers and coursework, how answers are marked in bands, what each grade looks like, and the writing checklist.`, (who, h) => {
          const paper = AC.EXAM.papers[st.n - 1];
          return {
            pupil: `${h.sheetHead(`What the exam expects: ${st.goal}`, who)}${aeStrip(st.title, "Read, then talk it through", 0)}
              ${box(`${exEsc(paper.name)}`, `<p><i>${exEsc(paper.time)}. ${exEsc(paper.marks)}.</i> ${exEsc(paper.text)}</p>
                <table class="ex-paper"><thead><tr><th>Q</th><th>What it asks</th><th>Marks</th><th>Time</th></tr></thead><tbody>${paper.qs.map(([n, what, mk, time]) => `<tr><td>${n}</td><td>${exEsc(what)}</td><td>${mk}</td><td>${time}</td></tr>`).join("")}</tbody></table>`)}
              ${box("How long answers are marked (out of 25)", exLevels(st.n === 1 ? AC.LIT_25 : AC.LANG_25))}
              ${box("What each grade looks like", `<table class="ex-levels">${AC.GRADES.map(([g, d]) => `<tr><th>${g}</th><td>${exEsc(d)}</td></tr>`).join("")}</table>`)}
              ${box("Writing: what to check", `<div class="ex-cols">${exTicks(check.content)}${exTicks(check.accuracy)}</div>`)}`,
            answers: lookForPage(h, `What the exam expects: ${st.goal}`, [
              AC.EXAM.boards,
              "Ask the student to find their board's specification (from their school or college, or the board) and note the set texts or topics, the papers and the coursework rules.",
              "Look at the bands together: take an answer the student wrote recently and find its band. What would lift it to the next?",
              AC.EXAM.writing,
              "Exam facts are from the DfE's subject content, which every board follows. Band and grade descriptions are PopSpell's plain-words summary, not any board's own wording."])
          };
        });

      writing.forEach(w => {
        add(`paper-ex-write-${w.id}`, L("writing"), `A level English writing task: ${w.kind.toLowerCase()} (${st.goal})`,
          `${w.paper}: plan, draft in about ${w.minutes} minutes, then check against the list. The answers page has a model with notes and the bands.`, (who, h) => ({
            pupil: `${h.sheetHead(`Writing task: ${w.kind.toLowerCase()}`, who)}${aeStrip(`${st.title}, aiming at ${w.grade}`, `${w.paper} · about ${w.minutes} minutes`, w.marks)}
              ${box("The task", `<p class="ex-big">${exEsc(w.q)}</p>`)}
              ${box("Plan (10 minutes)", `<ol class="ex-plan">${w.plan.map(p => `<li>${exEsc(p)}</li>`).join("")}</ol><div class="pp-draw ex-planbox"></div>`)}
              <p class="ex-more"><b>Draft</b> on lined paper, or on the My next step page. Then <b>check</b>: tick each line you can honestly tick, and fix what you can't.</p>
              <div class="ex-cols ex-self">${exTicks(check.content)}${exTicks(check.accuracy)}</div>`,
            answers: `${h.brandHead(`Model and marking: ${w.kind.toLowerCase()}`, "For the adult, not the student.")}
              ${exModel(`A model, about ${w.grade}`, w.model)}
              <p class="ex-sub">Why it works</p>${exList(w.notes)}
              <p class="ex-sub">How it is marked (out of ${w.marks})</p>${exLevels(st.n === 1 ? AC.LIT_25 : AC.LANG_25)}
              <p class="gx-note">Find the band that fits best overall, then go up or down within it. In feedback, name one thing that would lift it, not ten. Coursework rules on feedback differ by board: check before commenting on a final draft.</p>`
          }));
      });

      minis.forEach(m => {
        const on = m.texts || (m.t ? [m.t] : []);
        const parts = m.parts.map(p => {
          if (p.ref) { const w = EX.topic(p.ref).written; return { ref: p.ref, q: w.q, marks: w.marks, minutes: p.minutes, w }; }
          return { q: p.q, marks: p.marks, minutes: p.minutes, w: p };
        });
        const total = parts.reduce((s, p) => s + p.marks, 0);
        add(`paper-ex-${m.id}`, L("mini-papers"), m.title,
          `${m.minutes} minutes, like a paper cut down: ${parts.map(p => `${p.marks} marks`).join(", ")}. Answers on lined paper; the answers page has what to look for and the bands.`, (who, h) => ({
            pupil: `${h.sheetHead(m.title.replace("Mini paper: ", "Mini paper, "), who)}${aeStrip(st.title, `${m.minutes} minutes · answer on lined paper`, total)}
              ${exTexts(on)}
              ${parts.map((p, i) => `<div class="pp-q ex-mq"><p><b>${i + 1}.</b> ${exEsc(p.q)} <span class="gx-mk">(${exMk(p.marks)}, about ${p.minutes} minutes)</span></p></div>`).join("")}
              <p class="ex-tip">Plan before you write: a one-sentence argument and three or four points.</p>`,
            answers: `${h.brandHead(`Marking: ${m.title}`, "For the adult, not the student.")}
              <p class="gx-note">Total ${total} marks. About 60% or more and the stage is going well. Note each part's marks on the tracker.</p>
              <div class="ex-mini">${parts.map((p, i) => exWrittenAns(Object.assign({}, p.w, { q: p.q, marks: p.marks }, p.ref ? { model: "" } : {}), i + 1)
                + (p.ref ? `<p class="ex-tip">A model answer is on the answers page of "${exEsc(EX.topic(p.ref).title)}" (A level English practice ${EX.topic(p.ref).stage.n}.${EX.topic(p.ref).n}).</p>` : "")).join("")}</div>`
          }));
      });
    });

    // ---------- A route for a student working alone ----------
    add("paper-ex-alevel-route", AE_LESSON("my-next-step"), "A level English climb: my route through Years 12 and 13",
      "One page for a student working on their own (at home, or homeschooled): the two courses, what to do each session, marking your own answers honestly with the bands, and when to move on.", (who, h) => ({
        pupil: `${h.sheetHead("My route: A level English", who)}${aeStrip("A level English climb", "Self-guided", 0)}
          ${box("The two stages", `${AC.STAGES.map(s => `<p><b>${exEsc(s.title)}.</b> ${exEsc(s.about)}</p>`).join("")}<p>Most students take one of the two A levels: do the stage for yours. Both share close reading and argued writing.</p>`)}
          ${box("Each session (about an hour)", `<p><b>1.</b> Open <b>popspell.com/english-climb.html?course=alevel</b> and press <b>My next step</b>. <b>2.</b> Do what it says: a check, a topic's questions, a writing task, or a mini paper. <b>3.</b> Read the reason after every question, even when you were right. <b>4.</b> Mark written answers with the bands honestly: find the best fit, then say what would lift it.</p>`)}
          ${box("Reading every day", `<p>Literature: your set texts, plus one poem or short story a week you haven't studied (unseen practice). Language: one article and one piece of real talk (a podcast, a conversation) a day, noticing one feature of each.</p>`)}
          ${box("When to move on", `<p>A topic is <b>secure</b> when you get about three-quarters of its questions right and its practice answer reaches the 16–20 band. When a stage's topics are secure and you've done its writing task, take a mini paper.</p>`)}
          ${box("Sitting A levels as a private candidate", `<p>Homeschooled students sit the exams at an exam centre that accepts private candidates; ask early, as places and fees vary. Coursework (about 20%) must be supervised and marked by the centre, so agree it with them before you start.</p>`)}
          <p class="gx-plan">My board: ${blank(6)} &nbsp; My exam centre: ${blank(7)} &nbsp; Exam dates: ${blank(6)} &nbsp; Target: ${blank(2)}</p>`,
        answers: lookForPage(h, "My route: A level English", [
          "For the adult at home: the climb page keeps progress on this device only, in this browser. Nothing is sent anywhere, so use the same device each time.",
          "Once a week, ask to see one written answer and find its band together with the answers page.",
          "Essays can't mark themselves. The bands and models make self-marking honest, but a teacher or tutor's look now and then is worth a lot.",
          "Set texts are chosen from the board's list. The practice here uses public-domain texts and PopSpell's own; the method works for any set text.",
          "Scores are a guide for planning, not a predicted grade."])
      }));
  }
  /* ===================== SQA Applications of Mathematics climb (Scotland: National 5 and Higher) =====================
     The SQA and A level maths climbs' sheets for Applications of Mathematics: stage 1 is National 5, stage 2 is Higher.
     For each stage: a check, a tracker, an exam-style sheet for each topic and two mini papers; then "what the exam
     expects" and a route for a learner working alone. Questions come from PopActivities.examBank.apps (activities.js),
     so every print is a fresh set. Content follows SQA's National 5 and Higher Applications of Mathematics course
     specifications. Questions are PopSpell's own, never SQA past papers. */

  const APX = () => window.PopActivities.examBank.apps;
  const AP_LESSON = slug => `lesson-sqa-apps-${slug}`;
  const apStrip = (what, calc, marks) => `<p class="qd-strip gx-strip"><b>SQA Applications of Maths climb</b><span>${what}</span><span>${calc}</span>${marks ? `<span>Total ___ / ${marks}</span>` : "<span>Done ☐</span>"}</p>`;
  const apAfter = `<p class="gx-note"><b>Marking the SQA way:</b> each bullet (•1, •2…) is one mark, for one step. A slip is followed through: later steps done correctly with a wrong value still earn their marks. Money answers need units and two decimal places, and a decision (which deal, is it acceptable) needs a reason from the working.</p>`;

  const AP_STAGE_LIST = [
    { key: "ap5", n: 1, course: "National 5", name: "National 5 Applications of Mathematics",
      topics: [["numeracy", "Numeracy: rounding, estimating and calculating in context"], ["pay", "Finance: pay, deductions and budgets"], ["deals", "Finance: best deals, exchange rates, saving and borrowing"],
        ["statistics", "Statistics: averages, spread and comparing data sets"], ["scatter", "Scattergraphs, probability and expected frequency"], ["geometry", "Geometry: Pythagoras, gradient and area"],
        ["volume", "Measurement: volume, surface area and packing"], ["scale", "Scale drawings, bearings and navigation"], ["time", "Time, speed, time zones and planning tasks"],
        ["logic", "Tolerance, tariffs, flowcharts and reading charts"]] },
    { key: "aph", n: 2, course: "Higher", name: "Higher Applications of Mathematics",
      topics: [["borrowing", "Finance: borrowing, loans and mortgages"], ["saving", "Finance: saving, investing and inflation"], ["sampling", "Statistics: sampling, summaries and outliers"],
        ["regression", "Correlation and linear regression"], ["probability", "Probability, conditional probability and expected value"], ["planning", "Planning and decision making: critical paths and float"],
        ["modelling", "Mathematical modelling: linear and exponential"]] }
  ];

  AP_STAGE_LIST.forEach(st => {
    const L = slug => AP_LESSON(`${st.key}-${slug}`);
    const T = () => APX().stage(st.key).topics, nT = st.topics.length;

    add(`paper-ap-${st.key}-check`, L("start-here"), `SQA Applications of Maths climb: ${st.course} check`,
      `One exam question on each of the ${nT} ${st.name} topics, in the order of the climb. The answers page shows which topics to work on first.`, (who, h) => {
        const items = APX().check(st.key);
        return {
          pupil: `${h.sheetHead(`${st.course} Applications: check`, who)}${apStrip(st.name, "Calculator allowed", gxTotal(items))}
            <p class="gx-intro">Answer what you can, in any order, and write your working beside each question. A topic you haven't met yet is useful to know, not a fail.</p>
            <table class="gx-base gx-check">${items.map(it => `<tr><td class="gx-topic">${it.topic.n}. ${it.topic.short}</td><td>${gxPlain(it.q)}${it.options ? ` <i>(${shuffle([it.answer].concat(it.options)).join(" / ")})</i>` : ""}<br><span class="gx-line">${blank(7)} <span class="gx-mk">(${gxMk(it.marks)})</span></span></td></tr>`).join("")}</table>`,
          answers: answersPage(h, `${st.course} Applications: check`, items.map(it => `<b>${it.topic.short}</b>: ${it.answer} <span class="gx-of">(${gxMk(it.marks)})</span><br><span class="gx-how">${it.scheme.replace(/ \(1 mark\)/g, "")}</span>`), "Each bullet is one mark. Copy each topic's score onto the tracker. Work first on the topics that lost marks, in the climb's order.")
        };
      });

    add(`paper-ap-${st.key}-tracker`, L("start-here"), `SQA Applications of Maths climb: ${st.course} tracker`,
      `One page to plan and track ${st.name}: the check score, lesson, online practice and exam-style sheet for each topic, and mini paper scores.`, (who, h) => {
        const cell = '<td class="gx-cell"></td>';
        return {
          pupil: `${h.sheetHead(`${st.name}: tracker`, who)}${apStrip(st.name, "Keep this with the learner's work", 0)}
            <p class="gx-plan">Exam date: ${blank(6)} &nbsp; Exam centre: ${blank(6)} &nbsp; Sessions a week: ${blank(3)} &nbsp; Target grade: ${blank(3)}</p>
            <table class="gx-track"><thead><tr><th>Topic, in climb order</th><th>Check<br>marks</th><th>Lesson<br>(date)</th><th>Online<br>best %</th><th>Exam sheet<br>score</th><th>Secure<br>✓</th></tr></thead>
            <tbody>${st.topics.map(([, title], i) => `<tr><td>${i + 1}. ${title}</td>${cell.repeat(5)}</tr>`).join("")}</tbody></table>
            <p class="gx-plan"><b>Secure</b> means about three-quarters of the exam sheet's marks, with working shown, on two different days.</p>
            <table class="gx-track gx-papers"><thead><tr><th>Mini paper</th><th>Date</th><th>Score</th><th>Topics to go back to</th></tr></thead>
            <tbody>${Array.from({ length: 4 }, () => `<tr>${cell.repeat(4)}</tr>`).join("")}</tbody></table>`,
          answers: lookForPage(h, `${st.name}: tracker`, [
            "Plan with the check: work on the topics that lost marks first, in the climb's order.",
            "Each topic: the lesson, then the online practice (aim for 80% or more), then the exam-style sheet marked one bullet a mark.",
            "Every three or four sessions, a mini paper. Note the topics it shows up and go back to them.",
            st.n === 1 ? "Applications questions are set in real contexts: ask the learner to say what each answer means (is the deal cheaper, is the part acceptable) as well as working it out."
              : "Higher Applications leans on National 5's finance and statistics: when a topic loses marks, check the National 5 skill under it first. The course also has a project (a statistical or modelling investigation): plan it early with the school or exam centre.",
            "Scores here come from PopSpell's work and your marking. They are a guide for planning, not a predicted grade."])
        };
      });

    st.topics.forEach(([slug, title], i) => {
      add(`paper-ap-${st.key}-${slug}`, L(slug), `Exam practice (${st.course} Applications) ${i + 1}: ${title}`,
        "Six exam-style questions with marks, easiest first, and an answers page marked one bullet a mark. New numbers every print.", (who, h) => {
          let pics = 0;
          const items = APX().items(`${st.key}-${slug}`, 6).sort((a, b) => a.marks - b.marks || (a.pic ? 1 : 0) - (b.pic ? 1 : 0))
            .map(it => (it.pic && ++pics > 2 ? Object.assign({}, it, { pic: "" }) : it));
          const total = gxTotal(items);
          return {
            pupil: `${h.sheetHead(`Exam practice: ${title}`, who)}${apStrip(`${st.course}: topic ${i + 1} of ${nT}`, "Calculator allowed", total)}
              ${items.map((it, j) => gxQ(Object.assign({}, it, { calc: false }), j + 1)).join("")}`,
            answers: answersPage(h, `Exam practice: ${title}`, gxScheme(items), `Total ${total} marks. The answer, then where each mark comes from.`, apAfter)
          };
        });
    });

    [["mixed", "Mini paper: mixed questions", "Six questions from across the stage, like a paper cut down. About 25 minutes.", it => it.marks >= 2 && !it.pic, 6],
      ["reasoning", "Mini paper: longer questions", "Four longer questions, where most marks are for the steps and the decision at the end. About 20 minutes.", it => it.marks >= 3 && !it.pic, 4]]
      .forEach(([slug, title, detail, keep, n]) => add(`paper-ap-${st.key}-mini-${slug}`, L("mini-papers"), `${title} (${st.course} Applications)`, detail, (who, h) => {
        const items = shuffle(T()).map(t => APX().items(t.id, 1, keep)[0]).filter(Boolean).slice(0, n).sort((a, b) => a.marks - b.marks);
        const total = gxTotal(items);
        return {
          pupil: `${h.sheetHead(`${title.replace("Mini paper: ", "Mini paper, ")}`, who)}${apStrip(st.name, "Calculator allowed", total)}
            <p class="gx-intro">Like the real exam: show your working on every question, give money to two decimal places, and say what each answer means.</p>
            ${items.map((it, j) => gxQ(Object.assign({}, it, { calc: false }), j + 1, slug === "reasoning" ? 1.3 : 1)).join("")}`,
          answers: answersPage(h, `${title} (${st.course} Applications)`, gxScheme(items), `Total ${total} marks. Note the topic of each question that lost marks on the tracker.`, apAfter)
        };
      }));
  });

  add("paper-ap-expects", AP_LESSON("what-the-exam-expects"), "What the exam expects: SQA Applications of Mathematics",
    "National 5 and Higher Applications of Mathematics in a page: the papers, the Higher project, how marks are given, and a model answer marked step by step.", (who, h) => ({
      pupil: `${h.sheetHead("What the exam expects: Applications of Mathematics", who)}${apStrip("National 5 and Higher", "Read, then talk it through", 0)}
        ${box("What the course is for", `<p>Applications of Mathematics is maths for life, work and further study: money, statistics, measurement, planning and modelling, always in a real context. It suits learners who want strong practical maths rather than the algebra and calculus of National 5 and Higher Mathematics.</p>`)}
        ${box("National 5", `<p>Two question papers: <b>Paper 1</b>, no calculator, and <b>Paper 2</b>, calculator allowed. Questions mix numeracy, finance, statistics, geometry and measurement, often several in one context (a holiday, a job, a building project).</p>`)}
        ${box("Higher", `<p>Two question papers (finance, statistics, planning and decision making, modelling) and a <b>project</b>: a statistical or modelling investigation the learner plans, carries out and writes up. A private candidate needs to agree how the project will be supervised with their exam centre.</p>`)}
        ${box("How marks are given", `<p>One mark for each step (•1, •2…). Show the calculation, not just the answer. Money to two decimal places with £. When a question asks you to decide or compare, the last mark is for the decision <b>with a reason from your working</b>.</p>`)}
        ${box("A model answer", `<p><b>Question:</b> Contract A: £50 up front, then £18 a month. Contract B: £21 a month. Which is cheaper over 24 months? <i>(3 marks)</i></p>
          <p><b>Answer A</b> (3 marks): •1 A: £50 + 24 × £18 = £482 •2 B: 24 × £21 = £504 •3 A is cheaper, by £22.</p>
          <p><b>Answer B</b> (2 marks): the same totals, then "A". With no reason or comparison, the last mark is lost.</p>`)}`,
      answers: lookForPage(h, "What the exam expects: Applications of Mathematics", [
        "Talk through answer B: the working is right, but the decision mark needs a reason that comes from the working.",
        "Get the current course specification and specimen papers from SQA (or through the school or exam centre), and check this year's exam dates.",
        "A private candidate needs an exam centre that accepts them: ask early in the year. For Higher, agree how the project will be supervised.",
        "Paper details here are a plain-words summary of SQA's course specifications, not SQA's own wording."])
    }));

  add("paper-ap-route", AP_LESSON("my-next-step"), "SQA Applications of Maths climb: my route through National 5 and Higher",
    "One page for a learner working on their own (homeschooled, or an adult): the two stages, what to do each session, how to mark their own work and when to move on.", (who, h) => ({
      pupil: `${h.sheetHead("My route: Applications of Mathematics", who)}${apStrip("SQA Applications of Maths climb", "Self-guided", 0)}
        ${box("The two stages", `<p><b>Stage 1, National 5</b>: numeracy, pay and budgets, best deals and borrowing, statistics, scattergraphs and probability, geometry, volume and packing, scale and bearings, time and planning, and tolerance and charts. <b>Stage 2, Higher</b>: borrowing and mortgages, saving and inflation, sampling, regression, probability, critical paths and modelling.</p>`)}
        ${box("Each session (about 45 minutes)", `<p><b>1.</b> Open <b>popspell.com/climb.html?course=apps</b> and press <b>My next step</b>. <b>2.</b> Do what it says: a check, a topic's practice, or a mini paper. <b>3.</b> After every question, read the marking, even when you were right. <b>4.</b> Copy any question you got wrong into a notebook with the right working. <b>5.</b> Once a week, an exam-style sheet on paper.</p>`)}
        ${box("Marking your own work", `<p>Each question says its marks, and the marking lists one bullet (•1, •2…) for each. Give yourself every bullet your working shows, even after a slip. No working, wrong answer: no marks.</p>`)}
        ${box("When to move on", `<p>A topic is <b>secure</b> at about three-quarters of the marks in one set of its practice. When all of a stage's topics are secure, do a mini paper: about half or more, and you're ready for the next stage. Then SQA's specimen and past papers (ask SQA, your school or your exam centre for copies).</p>`)}
        <p class="gx-plan">Exam centre: ${blank(6)} &nbsp; Exam date: ${blank(6)} &nbsp; Target grade: ${blank(3)} &nbsp; Sessions a week: ${blank(3)}</p>`,
      answers: lookForPage(h, "My route: Applications of Mathematics", [
        "For the adult at home: the climb page keeps progress on this device only. Nothing is sent anywhere, so use the same device each time.",
        "Check in once a week: look at the topics marked secure, and ask the learner to explain one question they got wrong and how they fixed it.",
        "If a topic stays below half its marks after three sessions, it needs teaching, not more practice: use the topic's lesson, or a tutor.",
        "Scores are a guide for planning, not a predicted grade."])
    }));
  /* ===================== Spoken assessment: GCSE Spoken Language and SQA talk =====================
     Support for the parts of GCSE English Language and SQA English that are assessed by talking, not writing:
     England's Spoken Language endorsement (a prepared presentation, questions and feedback, in Standard English,
     reported as Pass, Merit or Distinction) and SQA's spoken language performance in National 5 and Higher English
     (an individual presentation or a group discussion, which must be achieved for the course award). A guide in
     plain words, a planner, a rehearsal record, topics, and a group discussion sheet. The criteria are PopSpell's
     plain-words summaries of the DfE's GCSE subject content and SQA's course specifications, not the boards' wording.
     Private candidates: the endorsement and the talk performance are assessed by a teacher at the centre. */

  const spStrip = (what, how) => `<p class="qd-strip gx-strip"><b>Spoken assessment</b><span>${what}</span><span>${how}</span><span>Done ☐</span></p>`;
  const spTable = rows => `<table class="ex-levels">${rows.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join("")}</table>`;
  const spTicks = items => `<ul class="ex-ticks">${items.map(s => `<li>☐ ${s}</li>`).join("")}</ul>`;
  const SP_GCSE = "lesson-england-english-climb-spoken", SP_N5 = "lesson-sqa-talk-n5", SP_H = "lesson-sqa-talk-higher";

  add("paper-sp-gcse-guide", SP_GCSE, "GCSE Spoken Language: what the endorsement asks",
    "England's Spoken Language endorsement in a page: the presentation, the questions and feedback, Standard English, and what Pass, Merit and Distinction look like, in plain words.", (who, h) => ({
      pupil: `${h.sheetHead("GCSE Spoken Language: the endorsement", who)}${spStrip("GCSE English Language", "Read, then talk it through")}
        ${box("What it is", `<p>Alongside the GCSE English Language exams, every student gives a <b>prepared spoken presentation</b> to an audience, then <b>answers questions and responds to feedback</b>. It is assessed by a teacher and reported separately from the 9 to 1 grade, as <b>Pass, Merit or Distinction</b> (or Not Classified). Some presentations are filmed so the board can check the marking.</p>`)}
        ${box("What you must do", spTicks(["Choose a topic you can speak about with knowledge and interest.", "Plan it for a real audience and purpose: to inform, persuade or explain.", "Speak in <b>Standard English</b> (no slang, full sentences, clear grammar).", "Use notes or prompt cards, not a script to read.", "Listen to questions and answer them properly, adding detail.", "Take feedback and respond to it."]))}
        ${box("What each level looks like", spTable([
          ["Pass", "A prepared presentation on a topic, in Standard English; listens to questions and answers them, even if briefly."],
          ["Merit", "Well organised and well expressed, with the audience in mind; answers questions with relevant, developed detail."],
          ["Distinction", "Sophisticated ideas, skilfully organised and delivered; answers questions perceptively and engages with the audience throughout."]]))}
        ${box("Good topics", `<p>Something you care about and can explain: a hobby, a job you'd like, a local issue, a book or film that changed your mind, a debate (should…?). You'll need three clear points, evidence or examples for each, and an ending.</p>`)}`,
      answers: lookForPage(h, "GCSE Spoken Language: the endorsement", [
        "The endorsement doesn't change the GCSE grade, but colleges and employers see it on the certificate, and Not Classified looks poor: it is worth preparing for properly.",
        "Standard English is the most common reason for missing a Pass: listen for slang, \"like\" as a filler, and dropped sentence endings in practice.",
        "Private candidates: the endorsement must be assessed by a teacher at the exam centre. Ask the centre early how and when they arrange it.",
        "Level descriptions here are PopSpell's plain-words summary of the DfE's GCSE English Language subject content, not any board's own wording."])
    }));

  add("paper-sp-plan", SP_GCSE, "Spoken presentation planner",
    "One page to plan a talk or presentation: purpose and audience, an opening hook, three points with evidence, a counter-argument, an ending, and the questions to expect. Works for GCSE, SQA and everyday talks.", (who, h) => ({
      pupil: `${h.sheetHead("Presentation planner", who)}${spStrip("GCSE and SQA talk", "Plan, then make prompt cards")}
        <p class="gx-plan">Topic: ${blank(16)} &nbsp; Purpose (inform / persuade / explain): ${blank(6)}</p>
        <p class="gx-plan">Audience: ${blank(10)} &nbsp; Time: about ${blank(2)} minutes &nbsp; Visual aid (optional): ${blank(8)}</p>
        ${box("Opening hook (a question, a fact, a short story)", lines(2))}
        ${box("Point 1, and its evidence or example", lines(2))}
        ${box("Point 2, and its evidence or example", lines(2))}
        ${box("Point 3, and its evidence or example", lines(2))}
        ${box("What someone who disagrees would say, and my answer", lines(2))}
        ${box("Ending (a summary, a call to action, or back to the hook)", lines(2))}
        ${box("Three questions I might be asked, and the gist of my answers", lines(3))}
        <p class="ex-more"><b>Prompt cards:</b> one card per section, with key words only. If you can read it out in full, there's too much on it.</p>`,
      answers: lookForPage(h, "Presentation planner", [
        "Check the purpose and audience are clear: a talk to persuade classmates sounds different from one to inform adults.",
        "Each point needs its own evidence or example. Ask \"how do you know?\" for each one.",
        "The counter-argument shows thinking at Merit or Distinction (GCSE) and helps SQA's \"content\" criterion.",
        "Rehearse answering the three questions out loud: answers are assessed too, and short answers lose credit."])
    }));

  add("paper-sp-rehearse", SP_GCSE, "Spoken presentation: rehearsal record",
    "Three rehearsals, each with a checklist for the listener (voice, pace, eye contact, Standard English, structure, answering questions) and one thing to improve next time. Works for GCSE and SQA.", (who, h) => {
      const CHECK = ["Clear and loud enough to hear at the back", "Steady pace, with pauses at the important points", "Looks at the audience, not only at the cards", "Standard English: no slang or fillers (\"like\", \"basically\")", "A clear opening, three points and an ending", "Uses evidence or examples", "Answers questions with detail, not one word"];
      return {
        pupil: `${h.sheetHead("Rehearsal record", who)}${spStrip("GCSE and SQA talk", "Rehearse three times")}
          <p class="gx-intro">Give your talk to a listener (or film it and watch it back). The listener ticks what went well, then you both agree <b>one</b> thing to improve.</p>
          <table class="gx-track"><thead><tr><th>Checklist</th><th>Rehearsal 1</th><th>Rehearsal 2</th><th>Rehearsal 3</th></tr></thead>
          <tbody>${CHECK.map(c => `<tr><td>${c}</td>${'<td class="gx-cell"></td>'.repeat(3)}</tr>`).join("")}
          <tr><td>Time taken</td>${'<td class="gx-cell"></td>'.repeat(3)}</tr>
          <tr><td><b>One thing to improve</b></td>${'<td class="gx-cell"></td>'.repeat(3)}</tr></tbody></table>
          ${box("After rehearsal 3: what I'm most confident about, and what I'll watch for on the day", lines(3))}`,
        answers: lookForPage(h, "Rehearsal record", [
          "Be the audience: sit at the far side of the room, and ask two real questions at the end.",
          "Give one target at a time. Pace and Standard English usually improve fastest; eye contact comes with knowing the talk well.",
          "Filming on a phone and watching it back together is the quickest way for a student to hear their own fillers.",
          "By rehearsal 3 the talk should run to time with prompt cards only."])
      };
    });

  add("paper-sp-topics", SP_GCSE, "Presentation topics and the questions to expect",
    "Twelve presentation topics, each with the questions an audience might ask, to choose from or to practise answering on the spot.", (who, h) => {
      const TOPICS = [
        ["Should the school day start later for teenagers?", "What would it cost? Wouldn't you just stay up later?"],
        ["The job I'd most like to do, and how to get there", "What would you do if it didn't work out? What's the hardest part?"],
        ["A book, film or game that changed how I think", "Who else should read or play it? Did anything about it annoy you?"],
        ["Should mobile phones be banned in schools?", "What about emergencies? Who would enforce it?"],
        ["A local place that deserves more visitors", "Why don't more people go? What would you change?"],
        ["Is it better to be good at one thing or several?", "Which are you? Can you give a real example?"],
        ["A skill everyone should learn before 18", "Why isn't it taught already? Who should teach it?"],
        ["Should young people have to do volunteering?", "Would forcing people make it worse? How many hours?"],
        ["The best invention of the last hundred years", "What would life be like without it? Has it caused problems?"],
        ["Fast fashion: should we buy fewer clothes?", "Isn't it cheaper for families who need it? What can one person do?"],
        ["My hobby, and why you should try it", "How much does it cost to start? What's the hardest bit?"],
        ["Should voting age be 16 everywhere in the UK?", "Do most 16-year-olds know enough? What happened in Scotland?"]];
      return {
        pupil: `${h.sheetHead("Topics and questions to expect", who)}${spStrip("GCSE and SQA talk", "Choose one, or practise answering")}
          <table class="ex-levels">${TOPICS.map(([t, q], i) => `<tr><th>${i + 1}</th><td><b>${t}</b><br><i>Questions to expect: ${q}</i></td></tr>`).join("")}</table>
          <p class="ex-more"><b>Practice game:</b> an adult picks a topic and asks one of its questions. Answer for 30 seconds, in Standard English, with a reason and an example.</p>`,
        answers: lookForPage(h, "Topics and questions to expect", [
          "The best topic is one the student already knows and cares about: they'll speak more naturally and answer questions better.",
          "Debate topics (\"should…?\") make it easy to include a counter-argument.",
          "In the 30-second game, listen for a clear answer first, then a reason, then an example.",
          "The topics are PopSpell's own suggestions; any topic the centre agrees is fine."])
      };
    });

  add("paper-sp-sqa-guide", SP_N5, "SQA talk: what the spoken language performance asks",
    "SQA's spoken language performance for National 5 and Higher English in a page: what counts, the individual presentation or group discussion, and what an assessor looks for, in plain words.", (who, h) => ({
      pupil: `${h.sheetHead("SQA English: the spoken language performance", who)}${spStrip("National 5 and Higher English", "Read, then talk it through")}
        ${box("What it is", `<p>National 5 and Higher English include a <b>spoken language performance</b>, assessed by your teacher. It isn't marked out of a number: it must be <b>achieved</b>, and you can't get the course award without it. It can be an <b>individual presentation</b> or a <b>group discussion</b>, on a topic linked to your course or your interests.</p>`)}
        ${box("What the assessor looks for", spTable([
          ["Content", "Ideas and information that suit the purpose and audience, developed with detail."],
          ["Structure", "A clear order: an opening, ideas that link together, and an ending."],
          ["Language", "Words and expressions chosen for the purpose and audience; accurate and clear."],
          ["Non-verbal", "Eye contact, gesture, posture and voice that help the listener."],
          ["Listening and responding", "In a discussion: listening, building on others' ideas, asking and answering questions, supporting and challenging politely."]]))}
        ${box("National 5 or Higher?", `<p><b>Higher</b> asks for more: ideas that are more complex, more precisely expressed, and (in a discussion) more skilful at moving the talk on and challenging others' views.</p>`)}
        ${box("What helps", spTicks(["Plan with the presentation planner.", "Rehearse at least three times with the rehearsal record.", "For a discussion, prepare facts and two questions to ask others.", "Use prompt cards, not a script."]))}`,
      answers: lookForPage(h, "SQA English: the spoken language performance", [
        "The performance must be achieved for the National 5 or Higher English award, so plan it early rather than leave it to the end of the year.",
        "Private candidates: it is assessed by a teacher at the centre. Ask the exam centre how they arrange it (some use a recorded presentation).",
        "Group discussion is often easier for quieter learners: they can prepare questions and build on others' points.",
        "The criteria here are PopSpell's plain-words summary of SQA's course specification, not SQA's own wording."])
    }));

  add("paper-sp-sqa-discussion", SP_N5, "Group discussion: plan, roles and observation",
    "For a group discussion assessment or practice: a short plan, the roles people can take, phrases for building on and challenging ideas, and an observation grid for the adult.", (who, h) => {
      const PHRASES = [["Building on", "\"That's a good point, and it also means…\""], ["Asking", "\"What makes you think that?\" \"Can you give an example?\""], ["Challenging politely", "\"I see why you'd say that, but…\""], ["Bringing someone in", "\"What do you think, Sam?\""], ["Summarising", "\"So far we've agreed… but we still disagree about…\""]];
      const OBS = ["Makes relevant points with detail", "Listens and builds on others' ideas", "Asks questions", "Challenges politely", "Brings others in or summarises", "Clear voice and eye contact"];
      return {
        pupil: `${h.sheetHead("Group discussion", who)}${spStrip("National 5 and Higher English", "Plan, then discuss")}
          <p class="gx-plan">Question for discussion: ${blank(22)}</p>
          ${box("My view, and two reasons", lines(3))}
          ${box("Two facts or examples I can bring in", lines(2))}
          ${box("Two questions I'll ask the others", lines(2))}
          ${box("Phrases that earn credit", spTable(PHRASES))}
          <table class="gx-track"><thead><tr><th>Observation (for the adult)</th><th>Often</th><th>Sometimes</th><th>Not yet</th></tr></thead>
          <tbody>${OBS.map(o => `<tr><td>${o}</td>${'<td class="gx-cell"></td>'.repeat(3)}</tr>`).join("")}</tbody></table>`,
        answers: lookForPage(h, "Group discussion", [
          "At home, a discussion can be the learner, an adult and one other person (or a video call with a friend). Pick a question with two sides.",
          "Tick the observation grid during the discussion, then share one strength and one target.",
          "A learner who only gives their own view and never responds won't meet the listening and responding criterion: prompt them to use the building-on phrases.",
          "Good questions for practice: Should school uniform be scrapped? Is social media good for young people? Should Scotland have more four-day weeks?"])
      };
    });

  add("paper-sp-sqa-higher", SP_H, "Higher talk: developing and challenging an argument",
    "For Higher English's spoken language performance: how to develop an idea in depth, use evidence, handle a counter-argument and challenge others' views with precision, with practice prompts.", (who, h) => ({
      pupil: `${h.sheetHead("Higher talk: developing an argument", who)}${spStrip("Higher English", "Plan, then practise aloud")}
        ${box("Develop each idea in three steps", `<p><b>Claim</b> (what you think) → <b>evidence</b> (a fact, example or quotation) → <b>so what?</b> (why it matters, or what follows). A Higher talk does this for every main point.</p>${lines(2)}`)}
        ${box("Answer the other side", `<p>Name the strongest counter-argument fairly, then explain why your view still holds, or adjust it: "It's true that…, but…"</p>${lines(2)}`)}
        ${box("Precise language", `<p>Swap vague words for exact ones: not "a lot of people" but "about a third of S5 pupils in a survey"; not "bad" but "unfair", "costly" or "short-sighted".</p>${lines(2)}`)}
        ${box("Practice prompts (two minutes each, then questions)", `<ol class="ex-plan"><li>Should exams be replaced by coursework?</li><li>Is it ever right to break a rule?</li><li>Has the internet made us better informed?</li><li>Should Scots be taught in every Scottish school?</li></ol>`)}`,
      answers: lookForPage(h, "Higher talk: developing an argument", [
        "Listen for the \"so what?\" step: it is what lifts a National 5 point to Higher.",
        "Ask one challenging question after each practice talk, and see if the learner defends or refines their view rather than repeating it.",
        "Precision matters in talk as in writing: praise exact words and numbers.",
        "The performance must be achieved for the Higher English award; check with the centre how it will be assessed."])
    }));
  /* ===================== Comprehension ladder, reading tests and novel task maps =====================
     In the way tutoring comprehension sheets work: one page, a short text, a word box, then questions
     that climb from finding information to inference and the writer's choices, with the answers on the back.
     Eight rungs, from about age 6 to about age 14 (CfE First to Third level). Then four reading tests (P4 to P7,
     England Years 3 to 6) with marks, like the end-of-year tests schools use, and task maps for reading a whole
     novel. Every text is PopSpell's own, or a public-domain novel for the task maps. */

  const lqStrip = (what, how) => `<p class="qd-strip"><b>${what}</b><span>${how}</span><span>Done ☐</span></p>`;
  const lqMk = it => it.m ? ` <span class="gx-mk">(${it.m} mark${it.m > 1 ? "s" : ""})</span>` : "";
  const lqQ = (it, i) => it.o
    ? `<div class="pp-q"><p><b>${i}.</b> ${it.q}${lqMk(it)}</p><p class="lq-opts">${shuffle([it.a].concat(it.o)).map(o => `<span>☐ ${o}</span>`).join("")}</p></div>`
    : `<div class="pp-q"><p><b>${i}.</b> ${it.q}${lqMk(it)}</p>${lines(it.l || 1)}</div>`;
  const lqParas = s => s.split(/\n\s*\n/).map(p => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
  // q: question; a: answer; o: wrong options (a tick question); l: lines to write on; s: skill; m: marks (tests)
  const LADDER = [
    { n: 1, age: "about 6 to 7", level: "First", title: "The lost mitten", words: [["mitten", "a glove with one part for the thumb"], ["path", "a narrow way to walk along"], ["puffed", "breathed hard"]],
      text: "Lily had one red mitten. The other one was lost. She looked in her bag. She looked under the bed. It was not there.\n\nShe went out to the garden. The snow was deep and white. Then Lily saw a little red dot by the path. She ran to it and puffed. It was her mitten! A robin was sitting on it.",
      qs: [{ q: "What colour was the mitten?", a: "Red", o: ["Blue", "White"], s: "finding information" }, { q: "Where did Lily look first?", a: "In her bag", o: ["Under the bed", "In the garden"], s: "finding information" },
        { q: "Where was the mitten in the end?", a: "In the garden, by the path", l: 1, s: "finding information" }, { q: "What was sitting on the mitten?", a: "A robin", l: 1, s: "finding information" },
        { q: "How do you think Lily felt when she saw the red dot? Why?", a: "Excited or happy, because she thought it might be her mitten (she ran to it).", l: 2, s: "inference" }],
      gap: ["Lily lost a red ___. She found it in the ___, by the ___.", ["mitten", "garden", "path"]] },
    { n: 2, age: "about 7 to 8", level: "First", title: "Sports day", words: [["nervous", "a bit worried"], ["wobbled", "shook from side to side"], ["cheered", "shouted to help someone"]],
      text: "It was sports day, and Omar felt nervous. His race was the egg and spoon. He held the spoon very still, but the egg wobbled every time he took a step.\n\nWhen the whistle went, the other children ran fast. Two eggs fell on the grass. Omar walked slowly and kept his eyes on his egg. His gran cheered from the fence.\n\nOmar did not come first. He came third. But his egg was still on his spoon at the end, and he got a sticker that said \"Steady hands\".",
      qs: [{ q: "What race did Omar do?", a: "The egg and spoon race", o: ["The sack race", "The running race"], s: "finding information" }, { q: "Who cheered for Omar?", a: "His gran", o: ["His dad", "His teacher"], s: "finding information" },
        { q: "What place did Omar come?", a: "Third", l: 1, s: "finding information" }, { q: "Find and copy a word that tells you how Omar felt at the start.", a: "nervous", l: 1, s: "vocabulary" },
        { q: "Why do you think Omar walked slowly?", a: "So his egg would not fall off (he kept his eyes on it).", l: 2, s: "inference" }, { q: "Why did Omar get the \"Steady hands\" sticker?", a: "Because his egg stayed on his spoon all the way to the end.", l: 2, s: "inference" }],
      gap: ["Omar did the ___ and spoon race. He came ___. His egg stayed on his ___.", ["egg", "third", "spoon"]] },
    { n: 3, age: "about 8 to 9", level: "First", title: "How hedgehogs spend the winter", words: [["hibernate", "sleep through the winter"], ["burrow", "dig into"], ["shelter", "a safe, dry place"]],
      text: "Hedgehogs are small animals covered in sharp spines. They come out at night to look for beetles, worms and slugs to eat.\n\nWhen the weather gets cold, there is not much food about. So in autumn, hedgehogs eat as much as they can to get fat. Then they find a shelter, such as a pile of leaves or a space under a shed, and burrow inside. They hibernate there until the spring.\n\nYou can help hedgehogs by leaving a wild corner in your garden, and by checking bonfires before they are lit.",
      qs: [{ q: "When do hedgehogs look for food?", a: "At night", o: ["In the morning", "At lunchtime"], s: "finding information" }, { q: "Name two things hedgehogs eat.", a: "Two of: beetles, worms, slugs.", l: 1, s: "finding information" },
        { q: "Why do hedgehogs eat a lot in autumn?", a: "To get fat, because there isn't much food in winter.", l: 2, s: "finding information" }, { q: "What does \"hibernate\" mean?", a: "Sleep through the winter", o: ["Run very fast", "Hide from people"], s: "vocabulary" },
        { q: "Why should people check bonfires before they are lit?", a: "A hedgehog might be hiding (hibernating) in the pile.", l: 2, s: "inference" }, { q: "Is this text a story or an information text? How do you know?", a: "Information text: it gives facts about real animals, not characters and events.", l: 2, s: "type of text" }],
      gap: ["Hedgehogs eat a lot in ___ and then ___ until spring in a ___.", ["autumn", "hibernate", "shelter"]] },
    { n: 4, age: "about 9 to 10", level: "Second", title: "The night the lights went out", words: [["flickered", "went on and off quickly"], ["fumbled", "felt about clumsily"], ["gloom", "near darkness"]],
      text: "The storm had been growling all evening. At eight o'clock, the kitchen light flickered twice and went out. The fridge stopped humming. Somewhere upstairs, Ellie's little brother began to wail.\n\nEllie fumbled in the drawer for the torch. Her fingers found string, a ruler and a sticky spoon before they closed round it. She clicked the switch. Nothing.\n\n\"Batteries,\" said Mum from the gloom. \"Top shelf.\"\n\nTen minutes later, they were all in the living room with three candles, a pack of cards and a tin of biscuits. Rain hammered the window. Ellie's brother had stopped crying and was trying to cheat at snap. Ellie realised, with some surprise, that this was the best evening they'd had all month.",
      qs: [{ q: "What time did the light go out?", a: "Eight o'clock", o: ["Ten o'clock", "Seven o'clock"], s: "finding information" }, { q: "List two things Ellie found in the drawer before the torch.", a: "Two of: string, a ruler, a sticky spoon.", l: 1, s: "finding information" },
        { q: "Why didn't the torch work?", a: "Its batteries were flat (Mum says the new batteries are on the top shelf).", l: 2, s: "inference" }, { q: "\"The storm had been growling.\" What does \"growling\" make the storm sound like?", a: "An angry or dangerous animal: it makes the storm sound threatening.", l: 2, s: "writer's choices" },
        { q: "How did Ellie's brother feel at first, and at the end? Use evidence.", a: "Upset or scared at first (\"began to wail\"); happy or playful at the end (\"trying to cheat at snap\").", l: 3, s: "inference" }, { q: "Why was Ellie surprised that it was the best evening all month?", a: "Because a power cut sounds bad, but it brought the family together doing things they enjoyed.", l: 2, s: "inference" }],
      gap: null },
    { n: 5, age: "about 10 to 11", level: "Second", title: "The bridge that sings", words: [["suspension bridge", "a bridge hung from cables"], ["vibrate", "shake very fast"], ["engineers", "people who design and build structures"]],
      text: "On windy days, people living near one suspension bridge in Scotland noticed something strange: the bridge was humming. On the worst days, the hum rose into a long, low note, like someone blowing across the top of a bottle.\n\nEngineers soon found the cause. The bridge had new safety barriers along its edges, made of thin metal strips. When strong wind blew across them at a certain angle, the strips began to vibrate, and the whole row \"sang\" together.\n\nSome local people liked the sound and said it made the bridge feel alive. Others found it kept them awake at night. In the end, the engineers fitted covers to the strips, which changed the way the air flowed. The bridge went quiet, although a few people say they miss its song.",
      qs: [{ q: "When did the bridge hum?", a: "On windy days", o: ["Every night", "When it rained"], s: "finding information" }, { q: "What caused the sound?", a: "Thin metal strips on the new safety barriers vibrating in the wind.", l: 2, s: "finding information" },
        { q: "Find and copy the simile the writer uses to describe the sound.", a: "\"like someone blowing across the top of a bottle\"", l: 1, s: "writer's choices" }, { q: "Why is \"sang\" in inverted commas?", a: "Because the bridge didn't really sing: it's a word used in a special or playful way.", l: 2, s: "writer's choices" },
        { q: "Give one reason people liked the sound and one reason they didn't.", a: "Liked: it made the bridge feel alive. Didn't: it kept them awake at night.", l: 2, s: "finding information" }, { q: "Do you think the engineers made the right decision? Give a reason.", a: "Any answer with a reason from the text, e.g. yes, because people need to sleep; or no, because some people loved it.", l: 2, s: "evaluation" }],
      gap: null },
    { n: 6, age: "about 11 to 12", level: "Second", title: "Granny Nell's notebook", words: [["faded", "lost its colour"], ["meticulous", "very careful about small details"], ["inheritance", "something passed on after someone dies"]],
      text: "When Granny Nell died, she left Kirsty a battered blue notebook. Its cover was faded, and the spine was held together with tape. Kirsty had expected jewellery, or maybe money. She was a little disappointed.\n\nThat evening she opened it. Every page was covered in Granny Nell's tiny, meticulous handwriting: the date, the weather, and what was flowering in the garden. \"14th March 1971. Frost. First daffodil by the gate.\" \"2nd June 1984. Hot. Roses out; Kirsty's mum learned to ride her bike.\" Fifty years of springs and summers were folded into its pages.\n\nKirsty read until midnight. The next morning she found a new notebook, wrote the date at the top, and went out into the cold to see what was flowering.",
      qs: [{ q: "What three things did Granny Nell write on each page?", a: "The date, the weather, and what was flowering in the garden.", l: 2, s: "finding information" }, { q: "Why was Kirsty disappointed at first?", a: "She expected something valuable, like jewellery or money.", l: 2, s: "inference" },
        { q: "What does \"meticulous\" tell you about Granny Nell?", a: "She was careful and patient; she paid attention to small details.", l: 2, s: "vocabulary" }, { q: "\"Fifty years of springs and summers were folded into its pages.\" Explain what this means.", a: "The notebook held a record of fifty years of seasons and memories, kept inside it like something folded and stored.", l: 2, s: "writer's choices" },
        { q: "How do Kirsty's feelings about the notebook change? Use evidence.", a: "From disappointed (\"a little disappointed\") to fascinated (\"read until midnight\") and inspired (starts her own notebook).", l: 3, s: "inference" }, { q: "Why do you think the writer ends with Kirsty starting her own notebook?", a: "To show the notebook was a real inheritance: Kirsty carries on Granny Nell's habit, so the memory lives on.", l: 2, s: "structure" }],
      gap: null },
    { n: 7, age: "about 12 to 13", level: "Third", title: "Should we bring back the beaver?", words: [["reintroduce", "bring back to a place where it once lived"], ["habitat", "the natural home of an animal or plant"], ["controversial", "causing strong disagreement"]],
      text: "Four hundred years ago, beavers were hunted to extinction in Britain for their fur. Today, they are back. Beavers have been reintroduced in parts of Scotland and England, and their return is one of the most controversial wildlife stories of our time.\n\nSupporters call beavers \"ecosystem engineers\". Their dams slow rivers down, creating ponds and wetlands where insects, frogs, birds and fish thrive. Some studies suggest beaver dams can even reduce flooding further downstream, by holding back water after heavy rain.\n\nNot everyone is convinced. Some farmers say that beaver dams flood valuable fields, and that beavers fell trees on their land. They argue that a farmer's livelihood should not be put at risk to suit wildlife campaigners.\n\nThe answer may lie in management: protecting beavers where they help, and moving them where they cause real damage. What seems certain is that, after four centuries away, the beaver will not leave quietly.",
      qs: [{ q: "Why did beavers disappear from Britain?", a: "They were hunted to extinction for their fur.", l: 1, s: "finding information" }, { q: "Give two benefits of beaver dams mentioned in the text.", a: "Two of: they create ponds and wetlands; they help insects, frogs, birds and fish; they may reduce flooding downstream.", l: 2, s: "finding information" },
        { q: "Why do supporters call beavers \"ecosystem engineers\"?", a: "Because they build things (dams) that change and shape the whole environment for other living things.", l: 2, s: "vocabulary" }, { q: "What is the farmers' main argument?", a: "Beavers damage their land (flooding fields, felling trees), and their livelihood shouldn't be put at risk for wildlife.", l: 2, s: "main ideas" },
        { q: "Is the writer for or against beavers, or balanced? Give evidence.", a: "Balanced: gives supporters' and farmers' views and suggests a compromise (\"The answer may lie in management\").", l: 3, s: "writer's purpose" }, { q: "Comment on the effect of the last sentence.", a: "It's memorable and slightly humorous; \"will not leave quietly\" personifies the beaver and suggests the debate will continue.", l: 2, s: "writer's choices" }],
      gap: null },
    { n: 8, age: "about 13 to 14", level: "Third", title: "The last ferry", words: [["slipway", "a ramp leading down into the water"], ["reluctant", "unwilling"], ["receded", "moved back or away"]],
      text: "The last ferry of the season left at four. By ten to, the slipway was empty apart from Callum, a holdall at his feet, and his father, who was pretending to study the timetable he had known by heart for thirty years.\n\nNeither of them had mentioned the university letter since it arrived. It sat now in Callum's inside pocket, folded so many times that the creases had begun to tear.\n\n\"You'll phone,\" his father said. It was not a question.\n\n\"Every Sunday.\"\n\nThe ferry's horn sounded across the bay, two long notes that Callum had heard every day of his life and had never, until now, listened to. His father picked up the holdall, carried it to the ramp, and set it down with great care, as if it held something that might break. Then, reluctant, he stepped back.\n\nFrom the deck, Callum watched the island shrink: the white houses, the shop, the single road climbing the hill. His father stayed on the slipway, one hand raised, until the island receded into the grey and the hand was impossible to see. Callum kept waving anyway.",
      qs: [{ q: "Why is Callum leaving the island?", a: "To go to university.", l: 1, s: "inference" }, { q: "Why is the father \"pretending to study the timetable\"?", a: "He knows it already; he's hiding his feelings or avoiding talking about Callum leaving.", l: 2, s: "inference" },
        { q: "What does the state of the letter (\"creases had begun to tear\") suggest?", a: "Callum has read or handled it many times: he is anxious or thinking about it constantly.", l: 2, s: "inference" }, { q: "\"It was not a question.\" What does this show about the father?", a: "He's telling, almost pleading: he needs Callum to stay in touch, and his feelings are strong but held in.", l: 2, s: "writer's choices" },
        { q: "Explain the effect of the simile \"as if it held something that might break\".", a: "It shows the father's tenderness: the care for the bag stands for his care for Callum, and suggests the moment itself is fragile.", l: 3, s: "writer's choices" }, { q: "Why do you think the writer ends with \"Callum kept waving anyway\"?", a: "It shows Callum's love and loyalty to his father and home, even when they can't see each other: an emotional, open ending.", l: 2, s: "structure" }],
      gap: null }
  ];
  const LQ_LESSON = { First: "lesson-first-comprehension-ladder", Second: "lesson-second-comprehension-ladder", Third: "lesson-third-comprehension-ladder" };
  const lqSkills = qs => [...new Set(qs.map(q => q.s))].join(", ");
  LADDER.forEach(r => {
    add(`paper-comp-ladder-${r.n}`, LQ_LESSON[r.level], `Comprehension ladder, rung ${r.n}: ${r.title}`,
      `A one-page comprehension for readers ${r.age}: the text, a word box, then ${r.qs.length} questions (${lqSkills(r.qs)})${r.gap ? ", and a fill-the-gap summary" : ""}. Answers on the back.`, (who, h) => ({
        pupil: `${h.sheetHead(r.title, who)}${lqStrip(`Comprehension, rung ${r.n} of 8`, `${r.level} level, ${r.age}`)}
          <div class="ex-text lq-text${r.level === "First" ? " lq-young" : ""}">${lqParas(r.text)}</div>
          ${box("Word box", `<p>${r.words.map(([w, d]) => `<b>${w}</b>: ${d}`).join(" · ")}</p>`)}
          ${r.qs.map((it, i) => lqQ(it, i + 1)).join("")}
          ${r.gap ? `<div class="pp-q"><p><b>${r.qs.length + 1}.</b> Fill the gaps. Use the words: <b>${shuffle(r.gap[1]).join(", ")}</b>.</p><p>${r.gap[0].replace(/___/g, blank(5))}</p></div>` : ""}`,
        answers: answersPage(h, r.title, r.qs.map(it => `${it.a} <span class="gx-how">(${it.s})</span>`).concat(r.gap ? [`Gaps: ${r.gap[1].join(", ")}`] : []),
          "Accept answers in the pupil's own words that show the same understanding. For \"why\" and \"how\" questions, look for a reason or evidence from the text.")
      }));
  });

  /* ---------- Reading tests: P4 to P7 (England Years 3 to 6) ---------- */
  const TESTS = [
    { id: "p4", year: "P4 (England Year 3)", level: "First", lesson: "lesson-first-reading-test", minutes: 30, texts: [
      { title: "The new class pet", kind: "story", text: "On Monday, Mr Patel came into class carrying a box with holes in the lid. Everyone stopped talking.\n\n\"This,\" he said, \"is Pepper.\" He lifted the lid. Inside was a small brown guinea pig with a white patch over one eye, like a pirate.\n\nPepper squeaked. Jodie giggled. Ravi wanted to hold her straight away, but Mr Patel shook his head. \"Pepper needs time to get used to us,\" he said. \"We must be quiet and gentle.\"\n\nThat week, the class made a rota. Two children each day would give Pepper fresh water, hay and a piece of carrot. By Friday, Pepper squeaked happily whenever anyone said her name." }],
      qs: [{ q: "What day did Pepper come to class?", a: "Monday", m: 1 }, { q: "What kind of animal is Pepper?", a: "A guinea pig", m: 1 }, { q: "Why did Mr Patel say Ravi could not hold Pepper straight away?", a: "Pepper needed time to get used to the class / it might scare her.", m: 1, l: 1 },
        { q: "The white patch made Pepper look like a ___.", a: "pirate", m: 1 }, { q: "What is a rota? Tick one.", a: "A list of whose turn it is", o: ["A kind of food", "A pet's cage"], m: 1 }, { q: "Name two things the children gave Pepper each day.", a: "Two of: fresh water, hay, a piece of carrot.", m: 1, l: 1 },
        { q: "How do you know Pepper was happy by Friday?", a: "She squeaked happily whenever anyone said her name.", m: 1, l: 1 }, { q: "Number these 1 to 3 in the order they happened: The class made a rota. / Pepper squeaked happily. / Mr Patel lifted the lid.", a: "Mr Patel lifted the lid (1), the class made a rota (2), Pepper squeaked happily (3).", m: 1, l: 1 },
        { q: "Everyone stopped talking when Mr Patel came in. Why do you think they did?", a: "They were curious or excited about what was in the box.", m: 1, l: 1 }, { q: "Would you like a class pet? Give one reason from the story.", a: "Any opinion with a reason linked to the story, e.g. yes, because looking after Pepper was fun.", m: 1, l: 1 }] },
    { id: "p5", year: "P5 (England Year 4)", level: "Second", lesson: "lesson-second-reading-tests", minutes: 35, texts: [
      { title: "Lighthouses", kind: "information", text: "For hundreds of years, lighthouses have kept sailors safe. They stand on rocks, cliffs and islands where ships could be wrecked, and shine a bright light out to sea at night.\n\nEach lighthouse has its own pattern of flashes, called its character. One might flash white every five seconds; another might flash red twice every fifteen. By counting the flashes, sailors can tell exactly which lighthouse they are looking at, and so where they are.\n\nIn the past, lighthouse keepers lived in the lighthouse. They climbed the stairs every evening to light the lamp, cleaned the huge glass lens, and kept a log of the weather. Today, almost every lighthouse in the UK is automatic: computers switch the lights on and off, and engineers visit only to check them.\n\nScotland has more than two hundred lighthouses. Many were built by one family, the Stevensons, over a hundred and fifty years." }],
      qs: [{ q: "What do lighthouses do?", a: "Keep sailors safe by shining a light so ships aren't wrecked.", m: 1, l: 1 }, { q: "What is a lighthouse's \"character\"?", a: "Its own pattern of flashes.", m: 1, l: 1 }, { q: "How can sailors tell which lighthouse they are looking at?", a: "By counting its flashes (its pattern).", m: 1, l: 2 },
        { q: "Give two jobs a lighthouse keeper did.", a: "Two of: lit the lamp, cleaned the lens, kept a weather log.", m: 2, l: 2 }, { q: "Find and copy one word that means \"works by itself\".", a: "automatic", m: 1, l: 1 }, { q: "Why don't lighthouses need keepers today?", a: "Computers switch the lights on and off (they are automatic).", m: 1, l: 2 },
        { q: "How many lighthouses does Scotland have?", a: "More than two hundred", o: ["About fifty", "Exactly one hundred"], m: 1 }, { q: "Which family built many of Scotland's lighthouses?", a: "The Stevensons", m: 1, l: 1 },
        { q: "This text is mostly… Tick one.", a: "to inform", o: ["to persuade", "to entertain with a story"], m: 1 }, { q: "Suggest a good subheading for the third paragraph.", a: "Something about keepers then and now, e.g. \"Lighthouse keepers\" or \"From keepers to computers\".", m: 1, l: 1 }] },
    { id: "p6", year: "P6 (England Year 5)", level: "Second", lesson: "lesson-second-reading-tests", minutes: 40, texts: [
      { title: "The tunnel", kind: "story", text: "Nobody used the old railway tunnel any more. Weeds grew between the sleepers, and a sign at the entrance said DANGER: KEEP OUT in letters that had faded to pink.\n\nSo of course Finn and Aisha went in.\n\nIt was colder inside than they expected, and their voices came back to them strange and hollow. Aisha's torch lit up a few metres of curved brick, glistening with damp, and then nothing: just a darkness so thick it seemed to swallow the beam.\n\n\"We should go back,\" Finn whispered, although he didn't move.\n\nThen they heard it: a slow drip, drip, and under it something else. A soft, steady scratching, coming closer.\n\nAisha swung the torch. Two green eyes blazed back at them. For a terrible second neither of them breathed. Then a scrawny grey cat stepped into the light, blinked, and walked calmly past them towards the daylight, as if they were the ones who had no business being there." }],
      qs: [{ q: "Why did nobody use the tunnel?", a: "It was old and disused / dangerous (weeds, a DANGER sign).", m: 1, l: 1 }, { q: "\"So of course Finn and Aisha went in.\" What does this sentence tell you about them?", a: "They were curious or adventurous, and ignored the warning; \"of course\" makes it sound typical of them.", m: 2, l: 2 },
        { q: "Find and copy two words that describe the sound of their voices in the tunnel.", a: "strange, hollow", m: 1, l: 1 }, { q: "\"a darkness so thick it seemed to swallow the beam\". What does this suggest?", a: "The darkness was very deep: the torchlight didn't reach far, as if the dark ate it.", m: 2, l: 2 },
        { q: "Finn says \"We should go back\" but doesn't move. Why?", a: "He's frightened but also curious, or too scared to move.", m: 1, l: 2 }, { q: "How does the writer build tension? Give two ways.", a: "Two of: short sentences/paragraphs; sounds (drip, scratching) coming closer; the dark; \"Then they heard it\"; \"For a terrible second\".", m: 2, l: 3 },
        { q: "What was making the scratching?", a: "A cat", o: ["A rat", "A train"], m: 1 }, { q: "Explain the joke in the last sentence.", a: "The children were scared of the cat, but the cat acts as if they are the intruders.", m: 1, l: 2 }] },
    { id: "p7", year: "P7 (England Year 6)", level: "Second", lesson: "lesson-second-reading-tests", minutes: 45, texts: [
      { title: "Why we should all learn to swim", kind: "argument", text: "Every summer, the same headlines appear: young people in difficulty in rivers, lochs and the sea. Many of these tragedies could be prevented. That is why swimming lessons should be guaranteed for every child, free of charge, before they leave primary school.\n\nSome will say this is too expensive. Pools cost money to run, and many councils are short of cash. But consider the alternative: rescue services, hospital care, and, worst of all, families who lose a child. Measured against that, a course of lessons is cheap.\n\nOthers argue that it is a parent's job, not a school's, to teach a child to swim. Yet not every parent can swim, or can afford lessons, or lives near a pool. Leaving it to families means the children who most need the skill are the least likely to get it.\n\nSwimming is not just about safety, either. It is exercise that children enjoy, a confidence-builder, and the start of a lifetime of fun in and around water.\n\nWe teach every child to read and to cross the road. Learning to swim belongs on the same list." }],
      qs: [{ q: "What does the writer want to happen?", a: "Free swimming lessons for every child before they leave primary school.", m: 1, l: 1 }, { q: "What is the first counter-argument the writer mentions?", a: "It's too expensive (pools cost money; councils are short of cash).", m: 1, l: 1 },
        { q: "How does the writer answer that counter-argument?", a: "Lessons are cheap compared with the cost of rescues, hospital care and losing a child.", m: 2, l: 2 }, { q: "\"the children who most need the skill are the least likely to get it\". Explain what this means.", a: "Children whose families can't swim, can't pay or don't live near a pool are the ones who'd miss out, though they need it most.", m: 2, l: 2 },
        { q: "Give two benefits of swimming other than safety.", a: "Two of: exercise children enjoy, builds confidence, a lifetime of fun.", m: 1, l: 1 }, { q: "Why does the writer compare swimming to reading and crossing the road?", a: "To show swimming is a basic life skill every child should be taught, just like those.", m: 2, l: 2 },
        { q: "Which word best describes the writer's tone?", a: "Persuasive and serious", o: ["Funny and silly", "Unsure and confused"], m: 1 }, { q: "Do you agree with the writer? Give a reason, using the text.", a: "Any view with a reason linked to the text.", m: 2, l: 2 }] }
  ];
  TESTS.forEach(t => {
    const total = t.qs.reduce((s, q) => s + q.m, 0);
    add(`paper-reading-test-${t.id}`, t.lesson, `Reading test: ${t.year}`,
      `An end-of-year style reading test (${t.minutes} minutes, ${total} marks): one ${t.texts[0].kind} text and questions from finding information to explaining the writer's choices, with a mark scheme. PopSpell's own text.`, (who, h) => ({
        pupil: `${h.sheetHead(`Reading test: ${t.texts[0].title}`, who)}<p class="qd-strip gx-strip"><b>Reading test</b><span>${t.year}</span><span>${t.minutes} minutes</span><span>Total ___ / ${total}</span></p>
          <div class="ex-text lq-text"><p class="ex-src"><b>${t.texts[0].title}</b></p>${lqParas(t.texts[0].text)}</div>
          ${t.qs.map((it, i) => lqQ(it, i + 1)).join("")}`,
        answers: answersPage(h, `Reading test: ${t.year}`, t.qs.map(it => `${it.a} <span class="gx-of">(${it.m} mark${it.m > 1 ? "s" : ""})</span>`),
          `Total ${total} marks. Accept answers in the pupil's own words with the same meaning. For 2-mark questions, give 1 mark for a simple point and 2 for a point explained or backed with evidence.`,
          `<p class="gx-note">As a rough guide, about two-thirds of the marks or more suggests the pupil is reading at the expected level for ${t.year}. Use the questions they missed to choose what to teach next (finding information, vocabulary, inference or the writer's choices). It's a guide, not a standardised score.</p>`)
      }));
  });

  /* ---------- Novel task maps: reading a whole book ---------- */
  const MAP_KINDS = ["Before reading", "Characters", "Setting", "Prediction", "Words", "Writing", "Talk", "Create", "Plot", "Writing", "Thinking", "Review"];
  const NOVELS = [
    { id: "any", title: "Any novel", by: "", tasks: [
      "Look at the cover and title. Predict three things that might happen.", "Draw the main character and write five words to describe them, with evidence.",
      "Sketch the main setting and label it with words from the book.", "After each few chapters, write one sentence summary and one prediction.",
      "Collect five new words. Write what each means and use it in a sentence.", "Write a diary entry as a character at a key moment.",
      "Hot-seat a character: an adult asks questions and you answer in role.", "Design a new cover or a poster for the book, with a quotation on it.",
      "Plot a story mountain: opening, build-up, problem, resolution, ending.", "Write a letter from one character to another.", "Which character changes most? Explain how and why.", "Write a review with a star rating and who should read it."] },
    { id: "secret-garden", title: "The Secret Garden", by: "Frances Hodgson Burnett, 1911", tasks: [
      "Read the first chapter. What is Mary like at the start? Find three words or phrases that show it.", "Make a character web for Mary, Colin and Dickon. How are they linked?",
      "Draw the hidden garden when Mary first finds it, then again when it blooms.", "Predict: what will Mary find behind the door? Check your prediction later.",
      "Find the Yorkshire dialect words Dickon and Martha use. What do they mean?", "Write Mary's diary on the day she first goes into the garden.",
      "Debate: was it right for Mary to keep the garden a secret?", "Plant some seeds and keep a growing diary while you read.",
      "Map how Mary changes from the start of the book to the end.", "Write a letter from Colin to his father.", "Why do you think the garden helps the children get better?", "Write a review for someone your age."] },
    { id: "treasure-island", title: "Treasure Island", by: "Robert Louis Stevenson, 1883", tasks: [
      "Before reading: what do you expect in a pirate story? List five things.", "Compare Jim and Long John Silver: what do they want, and can they be trusted?",
      "Draw the treasure map with the places from the story labelled.", "At the end of each part, predict who will get the treasure.",
      "Collect sea and pirate words (for example, schooner, mutiny). Make a glossary.", "Write the log of the Hispaniola for one day, as the captain.",
      "Is Long John Silver a villain or a hero? Hold a class (or family) vote with reasons.", "Make a wanted poster for one of the pirates.",
      "Plot the voyage on a story mountain.", "Write the letter Jim sends home after the voyage.", "Why do you think Jim goes home a different person from the boy at the inn?", "Write a review for someone your age."] },
    { id: "alice", title: "Alice's Adventures in Wonderland", by: "Lewis Carroll, 1865", tasks: [
      "Before reading: what makes a dream strange? Talk about a dream you remember.", "Make a gallery of Wonderland characters, with one line each that they say.",
      "Draw the hall of doors, or the tea party, with labels from the text.", "Predict what will happen at the trial before you read it.",
      "Find the made-up and nonsense words. Invent three of your own with meanings.", "Write a new chapter: Alice meets a creature of your own.",
      "Act out the Mad Hatter's tea party with family or friends.", "Make an invitation to the tea party.",
      "List how Alice's size changes and what causes each change.", "Write Alice's letter to her sister about her adventures.", "Which character is the most unfair? Explain.", "Write a review for someone your age."] },
    { id: "wind-in-the-willows", title: "The Wind in the Willows", by: "Kenneth Grahame, 1908", tasks: [
      "Before reading: what animals live by a river? Which might be good friends?", "Compare Mole, Ratty, Badger and Toad: draw a table of what each is like.",
      "Draw the river bank, the Wild Wood and Toad Hall on one map.", "When Toad gets a motor car, predict what will go wrong.",
      "Collect old-fashioned words (for example, \"motor-car\", \"poop-poop\"). What do they mean?", "Write a newspaper report on Toad's escape from prison.",
      "Debate: is Toad a good friend?", "Design a new vehicle for Toad, with a label for each part.",
      "Plot the battle for Toad Hall step by step.", "Write Ratty's invitation to Mole for a picnic.", "How do the friends help Toad change? Do you think he really does?", "Write a review for someone your age."] }
  ];
  NOVELS.forEach(nv => {
    add(`paper-novel-map-${nv.id}`, "lesson-second-novel-task-map", `Novel task map: ${nv.title}`,
      `${nv.by ? `For ${nv.title} (${nv.by}, public domain): ` : "For any class or home novel: "}twelve tasks across a whole book (characters, setting, plot, words, writing, talk and making), to tick off as you read. Choose at least one from each row.`, (who, h) => ({
        pupil: `${h.sheetHead(`Task map: ${nv.title}`, who)}${lqStrip("Novel task map", nv.by || "Any novel")}
          <p class="gx-intro">Pick a task, do it, then colour or tick its box. Aim for at least one task from each kind before you finish the book.</p>
          <table class="gx-track"><tbody>${nv.tasks.map((t, i) => `<tr><td class="gx-topic">${MAP_KINDS[i]}</td><td>${t}</td><td class="gx-cell">☐</td></tr>`).join("")}</tbody></table>
          ${box("My favourite task, and why", lines(2))}`,
        answers: lookForPage(h, `Task map: ${nv.title}`, [
          "Let the reader choose the order: choice keeps them reading. Check that by the end they have covered characters, setting, plot, words and writing.",
          "For talk tasks, join in: hot-seating and debates work well with an adult asking real questions.",
          nv.by ? `${nv.title} is out of copyright, so free editions are easy to find (libraries and second-hand bookshops have cheap or free copies).` : "Use it with any book: a class novel, a library book, or one the child chose.",
          "Look for answers backed with evidence from the book (\"I think… because on page…\")."])
      }));
  });
  /* ===================== Writing frames with success criteria, by text type =====================
     In the way tutoring frames work: one page per text type, with the parts of the text in order, sentence
     starters in each part, a word bank, and the success criteria as a tick list the writer checks before
     handing in (a "me" column and an "adult" column). Two versions of each: First level (P2 to P4, short
     starters, draw or write) and Second and Third level (P5 to S2, paragraphs and more formal features).
     The writing itself goes on lined paper or in a jotter: the frame is the plan and the checklist. */

  const WF = [
    { id: "recount", name: "Recount", purpose: "to tell what happened, in order",
      first: { parts: [["Who, where and when?", "On Saturday, I went to… with…"], ["First", "First, we…"], ["Next", "Next, …"], ["Then", "After that, …"], ["At the end", "Finally, … I felt… because…"]],
        words: "first, next, then, after that, later, finally, because, so",
        criteria: ["I said who, where and when.", "I told the events in order.", "I used time words (first, next, then).", "I said how I felt.", "I used capital letters and full stops."] },
      second: { parts: [["Opening: set the scene", "Last weekend, my family and I travelled to… where…"], ["Event 1", "Our day began when…"], ["Event 2", "Later that morning, …"], ["Event 3", "By the afternoon, …"], ["Closing: looking back", "Looking back, the best part was… because…"]],
        words: "meanwhile, shortly afterwards, by the time, eventually, as soon as, although, which meant that",
        criteria: ["My opening answers who, what, where and when.", "Events are in time order, one paragraph each.", "I varied my time connectives.", "I added detail: what I saw, heard and felt.", "I wrote in the past tense throughout.", "My ending reflects on the experience."] } },
    { id: "instructions", name: "Instructions", purpose: "to tell someone how to do or make something",
      first: { parts: [["What you will make or do", "How to…"], ["You will need", "• \n• \n• "], ["Step 1", "First, …"], ["Step 2", "Next, …"], ["Step 3", "Then, …"], ["Step 4", "Last, …"]],
        words: "first, next, then, after that, last, cut, fold, mix, put, stir",
        criteria: ["I wrote a 'How to' title.", "I listed what you need.", "My steps are numbered and in order.", "Each step starts with a bossy verb.", "Someone could follow my steps."] },
      second: { parts: [["Title and goal", "How to… (in about … minutes)"], ["Equipment", "You will need: …"], ["Method", "1. Begin by… \n2. Carefully… \n3. Once…, … \n4. …"], ["Tips and warnings", "Make sure that… / Be careful not to…"], ["Finish", "Your … is now ready to…"]],
        words: "carefully, gently, once, until, while, make sure, be careful, approximately",
        criteria: ["The title says exactly what will be made or done.", "The equipment list is complete.", "Steps are numbered, in order and start with imperative verbs.", "I used adverbs to say how (carefully, gently).", "I included a tip or a warning.", "A reader could follow it without asking me anything."] } },
    { id: "report", name: "Information report", purpose: "to give facts about a topic",
      first: { parts: [["Title", "All about…"], ["What is it?", "A … is a…"], ["What does it look like?", "It has…"], ["Where is it found?", "It lives / is found…"], ["An amazing fact", "Did you know that…?"]],
        words: "has, have, is, are, can, lives, eats, most, some, many",
        criteria: ["My title tells the topic.", "I wrote facts, not a story.", "Each part has a heading.", "I wrote in the present tense.", "I added an amazing fact."] },
      second: { parts: [["Introduction", "… are… They are found…"], ["Sub-heading 1: appearance", "Most … have… which helps them…"], ["Sub-heading 2: habitat or uses", "… can be found in… because…"], ["Sub-heading 3: behaviour or facts", "Interestingly, … In addition, …"], ["Conclusion", "Overall, … are important because…"]],
        words: "furthermore, in addition, for example, such as, however, most, some, unlike, similarly",
        criteria: ["My introduction says what the report is about.", "I organised facts under sub-headings.", "I used technical vocabulary and explained it.", "I wrote in the third person and present tense.", "I added a diagram, caption or fact box.", "My conclusion sums up."] } },
    { id: "persuasive", name: "Persuasive writing", purpose: "to make the reader agree or do something",
      first: { parts: [["What I think", "I think that… should…"], ["Reason 1", "One reason is…"], ["Reason 2", "Also, …"], ["Reason 3", "Best of all, …"], ["Ending", "So you can see that…"]],
        words: "I think, because, also, best of all, everyone, should, must, so",
        criteria: ["I said what I think.", "I gave three reasons.", "I used 'because' to explain.", "I used a strong ending.", "I used capital letters and full stops."] },
      second: { parts: [["Opening: state your view", "Have you ever wondered…? I strongly believe that…"], ["Point 1 with evidence", "Firstly, … For example, …"], ["Point 2 with evidence", "Furthermore, … This shows that…"], ["Counter-argument", "Some people say… However, …"], ["Conclusion: call to action", "In conclusion, … so we must…"]],
        words: "firstly, furthermore, moreover, clearly, surely, however, therefore, in conclusion, imagine",
        criteria: ["My opening grabs the reader and states my view.", "Each point is backed with evidence or an example.", "I answered a counter-argument.", "I used persuasive techniques (rhetorical question, rule of three, emotive words).", "I used formal connectives.", "My conclusion tells the reader what to do."] } },
    { id: "narrative", name: "Story", purpose: "to entertain",
      first: { parts: [["Opening: who and where?", "One day, …"], ["Something happens", "Suddenly, …"], ["The problem", "Oh no! …"], ["Sorting it out", "So, …"], ["Ending", "In the end, …"]],
        words: "one day, suddenly, then, so, in the end, happy, scared, dark, huge, tiny",
        criteria: ["My story has a character and a setting.", "Something goes wrong (a problem).", "The problem is sorted out.", "I used describing words.", "My story has an ending."] },
      second: { parts: [["Opening: hook and setting", "Start with action, speech or a question: …"], ["Build-up", "Show the character's feelings: …"], ["Problem", "Without warning, …"], ["Resolution", "Just when…, …"], ["Ending", "Show how the character has changed: …"]],
        words: "without warning, moments later, meanwhile, just as, trembling, gloomy, determined, whispered, muttered",
        criteria: ["My opening hooks the reader.", "I showed feelings through actions and speech (show, don't tell).", "I described the setting using the senses.", "I punctuated speech correctly.", "I varied sentence openers and lengths.", "My ending links back to the opening or shows a change."] } },
    { id: "letter", name: "Letter", purpose: "to write to someone for a reason",
      first: { parts: [["My address and the date", "(top right)"], ["Greeting", "Dear …,"], ["Why I am writing", "I am writing to…"], ["More to say", "I would like to… / Did you know…"], ["Sign off", "From, / Love from, …"]],
        words: "Dear, thank you, I hope, please, because, love from, from",
        criteria: ["I wrote the address and date.", "I started with 'Dear'.", "I said why I am writing.", "I signed off with my name.", "I used capital letters for names."] },
      second: { parts: [["Layout", "Your address (top right), the date, their address (left) if formal"], ["Greeting", "Dear Mr / Mrs / Ms … , or Dear Sir or Madam,"], ["Paragraph 1: purpose", "I am writing to… regarding…"], ["Paragraph 2: detail", "I would like to point out that… / I was disappointed to find…"], ["Paragraph 3: what you want", "I would be grateful if you could…"], ["Sign-off", "Yours sincerely (name known) / Yours faithfully (Dear Sir or Madam)"]],
        words: "regarding, I would be grateful, furthermore, unfortunately, I look forward to hearing from you, yours sincerely, yours faithfully",
        criteria: ["Layout: addresses and date in the right places.", "The greeting and sign-off match (sincerely or faithfully).", "Paragraph 1 states the purpose.", "Tone suits the reader (formal or friendly).", "Each paragraph has one main point.", "I said clearly what I want to happen next."] } },
    { id: "explanation", name: "Explanation", purpose: "to explain how or why something happens",
      first: { parts: [["Title: how or why?", "How does…? / Why do…?"], ["What it is", "A … is…"], ["First", "First, …"], ["This makes", "This makes… because…"], ["At the end", "So that is how…"]],
        words: "first, then, because, so, this makes, when, after",
        criteria: ["My title is a how or why question.", "I explained in order.", "I used 'because' and 'so'.", "I added a labelled picture.", "My ending sums up."] },
      second: { parts: [["Title and introduction", "How does…? … is a process that…"], ["Stage 1", "To begin with, …"], ["Stage 2: cause and effect", "As a result, … This causes…"], ["Stage 3", "Consequently, …"], ["Diagram", "(a labelled diagram or flow chart)"], ["Conclusion", "This process is important because…"]],
        words: "because, therefore, as a result, consequently, this causes, which leads to, when, if",
        criteria: ["My introduction says what process I'm explaining.", "Stages are in a logical order.", "I used cause-and-effect connectives.", "I used technical words and explained them.", "I wrote in the present tense.", "My diagram matches the writing."] } },
    { id: "discussion", name: "Discussion (balanced argument)", purpose: "to give both sides fairly, then a view",
      first: { parts: [["The question", "Should…?"], ["Some people think yes", "Some people think… because…"], ["Other people think no", "Other people think… because…"], ["What I think", "I think… because…"]],
        words: "some people, other people, but, because, I think, also",
        criteria: ["I wrote the question.", "I gave a reason for yes.", "I gave a reason for no.", "I said what I think and why."] },
      second: { parts: [["Introduction: the issue", "Many people disagree about whether… This piece will look at both sides."], ["Arguments for", "Supporters argue that… For example, …"], ["Arguments against", "On the other hand, … Critics point out that…"], ["Conclusion: weigh up and give your view", "Having considered both sides, I believe… because…"]],
        words: "on the other hand, however, whereas, supporters, critics, it could be argued, having considered, overall",
        criteria: ["My introduction sets out the issue neutrally.", "I gave at least two points for each side.", "Each point is backed with evidence or an example.", "I used contrast connectives (however, whereas).", "I stayed impersonal until the conclusion.", "My conclusion weighs both sides before giving my view."] } }
  ];
  const wfBox = (head, start, n) => box(head, `<p class="hint">${start.replace(/\n/g, "<br>")}</p>${lines(n)}`, "wf-box");
  const wfTicks = c => `<table class="gx-track"><thead><tr><th>Success criteria</th><th>Me</th><th>Adult</th></tr></thead><tbody>${c.map(x => `<tr><td>${x}</td><td class="gx-cell">☐</td><td class="gx-cell">☐</td></tr>`).join("")}</tbody></table>`;
  WF.forEach(t => {
    [["first", "First", "lesson-first-writing-frames", "P2 to P4"], ["second", "Second and Third", "lesson-second-writing-frames", "P5 to S2"]].forEach(([k, lvl, lesson, ages]) => {
      const f = t[k];
      add(`paper-frame-${t.id}-${k}`, lesson, `Writing frame (${lvl} level): ${t.name}`,
        `A one-page frame for ${t.name.toLowerCase()} writing (${t.purpose}), ${ages}: the parts in order with sentence starters, a word bank, and ${f.criteria.length} success criteria to tick before handing in.`, (who, h) => ({
          pupil: `${h.sheetHead(`Writing frame: ${t.name}`, who)}${lqStrip(`${t.name}: ${t.purpose}`, `${lvl} level`)}
            <p class="hint">Plan in the boxes, using the starters if they help. Then write it out in full on lined paper. Tick each success criterion when you've checked your writing.</p>
            ${f.parts.map(([hd, st]) => wfBox(hd, st, f.parts.length > 5 ? 1 : 2)).join("")}
            <p class="pp-bank"><b>Words to help:</b> ${f.words}</p>
            ${wfTicks(f.criteria)}`,
          answers: lookForPage(h, `Writing frame: ${t.name}`, f.criteria.map(c => c.replace(/^I |^My /, m => m === "I " ? "The writer " : "Their ")),
            `Ask the writer to tick the "Me" column first, then check together. Pick one criterion they didn't meet as the next target, rather than correcting everything. Sentence starters are a support: praise a writer who changes them into their own words.`)
        }));
    });
  });
  /* ===================== Spot the difference =====================
     Tutors use spot-the-difference sheets for looking closely, talking and taking turns. These are PopSpell's
     own: line drawings built from simple shapes (so they print clearly in black and white and can be coloured
     in), eight scenes at three sizes (5, 7 or 10 differences). A fresh pair of pictures is drawn each print, and
     the answers page circles every difference on the second picture and says what changed. */

  const SL = `fill="none" stroke="#222" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
  const SD = `fill="#222"`;
  const sdPts = (n, r1, r2, rot = -90) => Array.from({ length: n * 2 }, (_, i) => { const a = (rot + i * 180 / n) * Math.PI / 180, r = i % 2 ? r2 : r1; return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`; }).join(" ");
  const sdRing = (n, r, f) => Array.from({ length: n }, (_, i) => { const a = (i * 360 / n - 90) * Math.PI / 180; return f(r * Math.cos(a), r * Math.sin(a), a); }).join("");
  const sdFace = (y = 0) => `<circle cx="-4" cy="${y - 3}" r="1.6" ${SD}/><circle cx="4" cy="${y - 3}" r="1.6" ${SD}/><path d="M-4 ${y + 3} Q0 ${y + 7} 4 ${y + 3}" ${SL}/>`;
  // Each kind: a name, a drawing (p holds the changes, all off in the first picture), and changes it can show.
  const SPOT = {
    sun: { n: "sun", d: p => `<circle r="10" ${SL}/>${sdRing(p.few ? 6 : 8, 1, (x, y) => `<line x1="${x * 14}" y1="${y * 14}" x2="${x * 22}" y2="${y * 22}" ${SL}/>`)}${p.face ? sdFace(2) : ""}`, t: [["few", "has fewer rays"], ["face", "has a face"]] },
    cloud: { n: "cloud", d: p => `<path d="M-20 6 a8 8 0 0 1 2-15 a10 10 0 0 1 18-5 a9 9 0 0 1 16 6 a7 7 0 0 1 -2 14 z" ${SL}/>${p.rain ? `<path d="M-10 12 l-2 6 M0 12 l-2 6 M10 12 l-2 6" ${SL}/>` : ""}${p.bolt ? `<path d="M6 -24 l-4 6 h5 l-4 7" ${SL}/>` : ""}`, t: [["rain", "is raining"], ["bolt", "has a lightning bolt"]] },
    tree: { n: "tree", d: p => `<rect x="-4" y="6" width="8" height="20" ${SL}/><circle cy="-8" r="16" ${SL}/>${[[-7, -12], [6, -4], [2, -16]].slice(0, p.fewer ? 2 : 3).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" ${SL}/>`).join("")}${p.hole ? `<ellipse cy="15" rx="2" ry="3" ${SD}/>` : ""}`, t: [["fewer", "has one fewer apple"], ["hole", "has a hole in its trunk"]] },
    flower: { n: "flower", d: p => `<line y1="2" y2="26" ${SL}/>${p.noleaf ? "" : `<path d="M0 18 q8 -8 12 -4 q-6 6 -12 4" ${SL}/>`}<circle cy="-8" r="4" ${SL}/>${sdRing(p.five ? 5 : 6, 9, (x, y) => `<circle cx="${x.toFixed(1)}" cy="${(y - 8).toFixed(1)}" r="4.5" ${SL}/>`)}`, t: [["five", "has fewer petals"], ["noleaf", "has lost its leaf"]] },
    house: { n: "house", d: p => `<rect x="-18" y="-4" width="36" height="28" ${SL}/><path d="M-22 -4 L0 -24 L22 -4" ${SL}/>${p.nochim ? "" : `<path d="M10 -14 v-8 h6 v13" ${SL}/>`}<rect x="-4" y="10" width="8" height="14" ${SL}/>${p.knob ? `<circle cx="2" cy="17" r="1" ${SD}/>` : ""}<rect x="-14" y="2" width="7" height="6" ${SL}/>${p.onewin ? "" : `<rect x="7" y="2" width="7" height="6" ${SL}/>`}`, t: [["nochim", "has no chimney"], ["onewin", "has a window missing"], ["knob", "has a door knob"]] },
    fish: { n: "fish", d: p => `<ellipse rx="16" ry="9" ${SL}/><path d="M14 0 L24 -8 L24 8 Z" ${SL}/><circle cx="-9" cy="-2" r="1.6" ${SD}/>${p.nostripe ? "" : `<path d="M-2 -8 q2 8 0 16 M4 -8 q2 8 0 16" ${SL}/>`}${p.bubble ? `<circle cx="-20" cy="-12" r="2" ${SL}/><circle cx="-24" cy="-19" r="3" ${SL}/>` : ""}`, t: [["nostripe", "has lost its stripes"], ["bubble", "is blowing bubbles"]] },
    star: { n: "star", d: p => `<polygon points="${sdPts(p.six ? 6 : 5, 18, 8)}" ${SL}/>${p.face ? sdFace(2) : ""}`, t: [["six", "has six points"], ["face", "has a face"]] },
    bird: { n: "bird", d: p => `<ellipse rx="10" ry="7" ${SL}/><circle cx="9" cy="-8" r="5" ${SL}/><circle cx="10" cy="-9" r="1.2" ${SD}/>${p.nobeak ? "" : `<path d="M14 -10 L19 -8 L14 -6" ${SL}/>`}<path d="M-4 -2 q4 6 8 0" ${SL}/><path d="M-10 0 l-6 -4 M-10 2 l-6 2" ${SL}/><path d="M-2 7 v6 M3 7 v6" ${SL}/>${p.worm ? `<path d="M19 -8 q2 4 0 6 q-2 3 1 5" ${SL}/>` : ""}`, t: [["nobeak", "has no beak"], ["worm", "has a worm in its beak"]] },
    boat: { n: "boat", d: p => `<path d="M-22 6 H22 L15 18 H-15 Z" ${SL}/><line y1="6" y2="-24" ${SL}/><path d="M2 -22 V2 H18 Z" ${SL}/>${p.flag ? `<path d="M0 -24 l-9 3 l9 3" ${SL}/>` : ""}${p.port ? `<circle cx="-8" cy="11" r="2.5" ${SL}/>` : ""}`, t: [["flag", "has a flag on its mast"], ["port", "has a round window"]] },
    snowman: { n: "snowman", d: p => `<circle cy="12" r="13" ${SL}/><circle cy="-8" r="8" ${SL}/>${[5, 12, 19].slice(0, p.two ? 2 : 3).map(y => `<circle cy="${y}" r="1.6" ${SD}/>`).join("")}<circle cx="-3" cy="-10" r="1.2" ${SD}/><circle cx="3" cy="-10" r="1.2" ${SD}/><path d="M0 -7 l6 1 l-6 1" ${SL}/>${p.nohat ? "" : `<path d="M-9 -15 h18 M-6 -15 v-8 h12 v8" ${SL}/>`}${p.scarf ? `<path d="M-7 -1 h14 M4 -1 v8" ${SL}/>` : ""}`, t: [["two", "has one fewer button"], ["nohat", "has lost its hat"], ["scarf", "has a scarf"]] },
    rocket: { n: "rocket", d: p => `<path d="M-8 18 V-8 L0 -26 L8 -8 V18 Z" ${SL}/><path d="M-8 8 L-15 20 L-8 18 M8 8 L15 20 L8 18" ${SL}/><circle cy="-6" r="3.5" ${SL}/>${p.onewin ? "" : `<circle cy="5" r="3.5" ${SL}/>`}${p.flame ? `<path d="M-5 20 l2 7 l3 -4 l3 4 l2 -7" ${SL}/>` : ""}`, t: [["onewin", "has one window fewer"], ["flame", "has flames coming out"]] },
    planet: { n: "planet", d: p => `<circle r="12" ${SL}/>${p.noring ? "" : `<ellipse rx="24" ry="6" ${SL} transform="rotate(-15)"/>`}<circle cx="-4" cy="-4" r="2.5" ${SL}/>${p.moon ? `<circle cx="22" cy="-18" r="4" ${SL}/>` : ""}`, t: [["noring", "has lost its ring"], ["moon", "has a little moon"]] },
    moon: { n: "moon", d: p => `<path d="M4 -18 A18 18 0 1 0 4 18 A14 14 0 1 1 4 -18 Z" ${SL}/>${p.face ? `<circle cx="-9" cy="-4" r="1.5" ${SD}/><path d="M-12 5 q3 3 6 0" ${SL}/>` : ""}${p.star ? `<polygon points="${sdPts(5, 5, 2)}" ${SL} transform="translate(16 -10)"/>` : ""}`, t: [["face", "has a face"], ["star", "has a star next to it"]] },
    balloon: { n: "balloon", d: p => `<ellipse cy="-8" rx="12" ry="15" ${SL}/><path d="M-2 7 h4 l-2 3 z" ${SL}/><path d="M0 10 q-4 ${p.short ? "4 0 8" : "6 0 10 q4 4 0 8"}" ${SL}/>${p.stripe ? `<path d="M-11 -4 q11 6 22 0" ${SL}/>` : ""}`, t: [["stripe", "has a stripe"], ["short", "has a shorter string"]] },
    kite: { n: "kite", d: p => `<path d="M0 -24 L14 -6 L0 12 L-14 -6 Z" ${SL}/>${p.nocross ? "" : `<path d="M0 -24 V12 M-14 -6 H14" ${SL}/>`}<path d="M0 12 q6 6 0 10 q-6 4 2 8" ${SL}/>${[[3, 16], [-2, 22], [2, 28]].slice(0, p.fewer ? 2 : 3).map(([x, y]) => `<path d="M${x - 3} ${y - 2} l6 4 m0 -4 l-6 4" ${SL}/>`).join("")}`, t: [["nocross", "has no cross on it"], ["fewer", "has one fewer bow on its tail"]] },
    butterfly: { n: "butterfly", d: p => `<line y1="-10" y2="12" ${SL}/><ellipse cx="-10" cy="-5" rx="10" ry="8" ${SL}/><ellipse cx="10" cy="-5" rx="10" ry="8" ${SL}/><ellipse cx="-8" cy="8" rx="7" ry="6" ${SL}/><ellipse cx="8" cy="8" rx="7" ry="6" ${SL}/>${p.nospot ? "" : `<circle cx="-10" cy="-5" r="3" ${SD}/><circle cx="10" cy="-5" r="3" ${SD}/>`}${p.noant ? "" : `<path d="M0 -10 q-3 -8 -7 -10 M0 -10 q3 -8 7 -10" ${SL}/>`}`, t: [["nospot", "has lost its spots"], ["noant", "has no feelers"]] },
    mushroom: { n: "mushroom", d: p => `<path d="M-18 0 A18 16 0 0 1 18 0 Z" ${SL}/><rect x="-6" y="0" width="12" height="18" ${SL}/>${[[-8, -6], [6, -9], [0, -2]].slice(0, p.fewer ? 1 : 3).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" ${SL}/>`).join("")}${p.door ? `<path d="M-3 18 v-7 a3 3 0 0 1 6 0 v7" ${SL}/>` : ""}`, t: [["fewer", "has fewer spots"], ["door", "has a tiny door"]] },
    bucket: { n: "bucket", d: p => `<path d="M-14 -8 H14 L10 18 H-10 Z" ${SL}/>${p.nohandle ? "" : `<path d="M-14 -8 Q0 -26 14 -8" ${SL}/>`}${p.stripe ? `<line x1="-12" y1="4" x2="12" y2="4" ${SL}/>` : ""}`, t: [["nohandle", "has no handle"], ["stripe", "has a stripe"]] },
    shell: { n: "shell", d: p => `<path d="M-18 8 Q0 -30 18 8 Q0 16 -18 8 Z" ${SL}/>${(p.three ? [-8, 0, 8] : [-12, -6, 0, 6, 12]).map(x => `<line x1="0" y1="10" x2="${x}" y2="${-4 - (12 - Math.abs(x)) * 0.6}" ${SL}/>`).join("")}`, t: [["three", "has fewer lines"]] },
    crab: { n: "crab", d: p => `<ellipse cy="4" rx="14" ry="8" ${SL}/><path d="M-5 -4 v-8 M5 -4 v-8" ${SL}/><circle cx="-5" cy="-13" r="2" ${SD}/><circle cx="5" cy="-13" r="2" ${SD}/><path d="M-14 2 l-6 -6 M-20 -4 a4 4 0 1 1 2 -6" ${SL}/>${p.oneclaw ? "" : `<path d="M14 2 l6 -6 M20 -4 a4 4 0 1 0 -2 -6" ${SL}/>`}<path d="M-10 10 l-6 6 M-4 12 l-3 7 M10 10 l6 6 M4 12 l3 7" ${SL}/>${p.smile ? `<path d="M-4 5 q4 4 8 0" ${SL}/>` : ""}`, t: [["oneclaw", "has lost a claw"], ["smile", "is smiling"]] },
    castle: { n: "sandcastle", d: p => `<rect x="-18" y="0" width="36" height="22" ${SL}/><path d="M-18 0 v-10 h10 v10 M8 0 v-10 h10 v10 M-5 0 v-16 h10 v16" ${SL}/>${p.noflag ? "" : `<path d="M0 -16 v-10 l7 3 l-7 3" ${SL}/>`}<path d="M-4 22 v-7 a4 4 0 0 1 8 0 v7" ${SL}/>${p.win ? `<rect x="-15" y="4" width="5" height="5" ${SL}/>` : ""}`, t: [["noflag", "has no flag"], ["win", "has a window"]] },
    umbrella: { n: "umbrella", d: p => `<path d="M-22 -2 A22 20 0 0 1 22 -2 Q16 -6 11 -2 Q5 -6 0 -2 Q-5 -6 -11 -2 Q-16 -6 -22 -2 Z" ${SL}/><path d="M0 -2 V20 q0 4 -4 4 q-3 0 -3 -3" ${SL}/>${p.nostripe ? "" : `<path d="M-11 -2 Q-8 -14 0 -22 M11 -2 Q8 -14 0 -22" ${SL}/>`}${p.ball ? `<circle cy="-24" r="2" ${SD}/>` : ""}`, t: [["nostripe", "has lost its stripes"], ["ball", "has a knob on top"]] },
    seaweed: { n: "seaweed", d: p => `<path d="M0 26 q-6 -10 0 -20 q6 -10 0 -20 q-4 -6 0 -10" ${SL}/>${[[0, 14, -1], [0, 4, 1], [0, -8, -1], [0, -18, 1]].slice(0, p.fewer ? 2 : 4).map(([x, y, s]) => `<path d="M${x} ${y} q${s * 8} -2 ${s * 10} -8 q${s * -6} 0 ${s * -10} 8" ${SL}/>`).join("")}`, t: [["fewer", "has fewer leaves"]] },
    chicken: { n: "hen", d: p => `<ellipse cy="4" rx="12" ry="10" ${SL}/><circle cx="10" cy="-8" r="6" ${SL}/><circle cx="11" cy="-9" r="1.2" ${SD}/><path d="M15 -9 l5 2 l-5 2" ${SL}/>${p.nocomb ? "" : `<path d="M6 -13 q1 -5 3 -1 q1 -5 3 -1 q2 -4 3 0" ${SL}/>`}<path d="M-12 0 l-6 -6 l2 8" ${SL}/><path d="M-3 13 v7 M3 13 v7" ${SL}/>${p.egg ? `<ellipse cx="-16" cy="16" rx="3.5" ry="5" ${SL}/>` : ""}`, t: [["nocomb", "has no comb on its head"], ["egg", "has laid an egg"]] },
    pig: { n: "pig", d: p => `<circle r="14" ${SL}/><path d="M-12 -8 l-2 -10 l9 5" ${SL}/>${p.noear ? "" : `<path d="M12 -8 l2 -10 l-9 5" ${SL}/>`}<ellipse cy="4" rx="6" ry="4" ${SL}/><circle cx="-2" cy="4" r="1" ${SD}/><circle cx="2" cy="4" r="1" ${SD}/><circle cx="-5" cy="-4" r="1.5" ${SD}/><circle cx="5" cy="-4" r="1.5" ${SD}/>${p.smile ? `<path d="M-5 10 q5 4 10 0" ${SL}/>` : ""}`, t: [["noear", "has lost an ear"], ["smile", "is smiling"]] },
    sheep: { n: "sheep", d: p => `<path d="M-16 4 a6 6 0 0 1 2 -12 a7 7 0 0 1 12 -4 a7 7 0 0 1 12 2 a6 6 0 0 1 4 12 a6 6 0 0 1 -8 6 h-16 a6 6 0 0 1 -6 -4 z" ${SL}/><ellipse cx="18" cy="-4" rx="5" ry="7" ${SL}/><circle cx="19" cy="-6" r="1.2" ${SD}/><path d="M-10 8 v10 M-3 8 v10 M4 8 v10 M10 8 v10" ${SL}/>${p.bell ? `<circle cx="17" cy="6" r="2.5" ${SL}/>` : ""}${p.tail ? `<circle cx="-20" cy="-2" r="2.5" ${SL}/>` : ""}`, t: [["bell", "has a bell"], ["tail", "has a tail"]] },
    car: { n: "car", d: p => `<path d="M-24 10 V0 L-14 -2 L-8 -12 H10 L16 -2 L24 0 V10 Z" ${SL}/><circle cx="-13" cy="11" r="5" ${SL}/><circle cx="13" cy="11" r="5" ${SL}/>${p.nodiv ? "" : `<line x1="1" y1="-12" x2="1" y2="-2" ${SL}/>`}${p.light ? `<circle cx="21" cy="3" r="2" ${SL}/>` : ""}`, t: [["nodiv", "has one big window instead of two"], ["light", "has a headlight"]] },
    lamp: { n: "lamp post", d: p => `<line y1="26" y2="-14" ${SL}/><path d="M-7 -14 h14 l-3 -8 h-8 z" ${SL}/><path d="M-6 26 h12" ${SL}/>${p.lit ? `<path d="M-10 -10 l-4 3 M10 -10 l4 3 M0 -8 v4" ${SL}/>` : ""}${p.sign ? `<rect x="0" y="0" width="10" height="7" ${SL}/>` : ""}`, t: [["lit", "is lit up"], ["sign", "has a sign on it"]] },
    lights: { n: "traffic light", d: p => `<rect x="-7" y="-24" width="14" height="32" rx="3" ${SL}/><line y1="8" y2="26" ${SL}/><circle cy="-17" r="3.5" ${p.top ? SD : SL}/>${p.nomid ? "" : `<circle cy="-8" r="3.5" ${SL}/>`}<circle cy="1" r="3.5" ${SL}/>`, t: [["top", "has its top light on"], ["nomid", "has a light missing"]] },
    present: { n: "present", d: p => `<rect x="-14" y="-6" width="28" height="24" ${SL}/><path d="M0 -6 V18 M-14 4 H14" ${SL}/>${p.nobow ? "" : `<path d="M0 -6 q-10 -10 -8 -2 z M0 -6 q10 -10 8 -2 z" ${SL}/>`}${p.tag ? `<rect x="6" y="8" width="6" height="5" ${SL}/>` : ""}`, t: [["nobow", "has lost its bow"], ["tag", "has a label"]] },
    snowflake: { n: "snowflake", d: p => sdRing(6, 18, (x, y) => `<line x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" ${SL}/>${p.nobranch ? "" : `<line x1="${(x * 0.55).toFixed(1)}" y1="${(y * 0.55).toFixed(1)}" x2="${(x * 0.55 + y * 0.25).toFixed(1)}" y2="${(y * 0.55 - x * 0.25).toFixed(1)}" ${SL}/>`}`) + (p.dot ? `<circle r="3" ${SL}/>` : ""), t: [["nobranch", "has lost its little branches"], ["dot", "has a circle in the middle"]] },
    apple: { n: "apple", d: p => `<path d="M0 -8 C-8 -16 -20 -10 -18 2 C-16 14 -6 20 0 16 C6 20 16 14 18 2 C20 -10 8 -16 0 -8 Z" ${SL}/><path d="M0 -8 q1 -6 4 -10" ${SL}/>${p.noleaf ? "" : `<path d="M3 -14 q8 -6 10 0 q-6 4 -10 0" ${SL}/>`}${p.bite ? `<path d="M14 -6 a4 4 0 0 0 2 8 a4 4 0 0 0 1 6" ${SL}/>` : ""}`, t: [["noleaf", "has no leaf"], ["bite", "has a bite out of it"]] },
    alien: { n: "alien", d: p => `<circle r="13" ${SL}/><path d="M-6 -12 l-4 -10 M6 -12 l4 -10" ${SL}/><circle cx="-10" cy="-23" r="2" ${SL}/>${p.oneant ? "" : `<circle cx="10" cy="-23" r="2" ${SL}/>`}${(p.two ? [-5, 5] : [-6, 0, 6]).map(x => `<circle cx="${x}" cy="-3" r="2.2" ${SD}/>`).join("")}<path d="M-5 6 q5 4 10 0" ${SL}/>`, t: [["two", "has two eyes instead of three"], ["oneant", "has lost the ball on an antenna"]] },
    ball: { n: "ball", d: p => `<circle r="12" ${SL}/><path d="M-12 0 q12 ${p.flat ? "0" : "8"} 24 0" ${SL}/>${p.star ? `<polygon points="${sdPts(5, 5, 2)}" ${SL} transform="translate(0 -5)"/>` : ""}`, t: [["star", "has a star on it"], ["flat", "has a straight line instead of a curved one"]] }
  };
  const SPOT_SKY = new Set(["sun", "cloud", "bird", "kite", "balloon", "moon", "star", "planet", "snowflake"]);
  const SPOT_THEMES = [
    { id: "garden", title: "In the garden", ground: "land", kinds: ["sun", "cloud", "tree", "flower", "butterfly", "mushroom", "house", "bird", "apple", "flower"] },
    { id: "beach", title: "At the beach", ground: "sand", kinds: ["sun", "cloud", "boat", "bucket", "shell", "crab", "castle", "umbrella", "bird", "ball"] },
    { id: "space", title: "In space", ground: "space", kinds: ["planet", "moon", "star", "rocket", "alien", "star", "planet", "rocket"] },
    { id: "farm", title: "On the farm", ground: "land", kinds: ["house", "tree", "chicken", "pig", "sheep", "sun", "flower", "car", "cloud"] },
    { id: "town", title: "In town", ground: "land", kinds: ["house", "car", "lamp", "lights", "tree", "bird", "cloud", "balloon", "house"] },
    { id: "sea", title: "Under the sea", ground: "sea", kinds: ["fish", "shell", "crab", "seaweed", "star", "fish", "seaweed"] },
    { id: "winter", title: "A winter's night", ground: "land", kinds: ["snowman", "snowflake", "tree", "house", "present", "star", "moon", "bird", "snowman"] },
    { id: "park", title: "In the park", ground: "land", kinds: ["kite", "balloon", "ball", "tree", "flower", "bird", "sun", "cloud", "butterfly", "umbrella"] }
  ];
  const SPOT_SIZES = [
    { k: 5, cols: 4, rows: 2, missing: true, lesson: "lesson-early-spot-the-difference", label: "5 differences" },
    { k: 7, cols: 4, rows: 3, missing: true, lesson: "lesson-first-spot-the-difference", label: "7 differences" },
    { k: 10, cols: 5, rows: 3, missing: false, lesson: "lesson-first-spot-the-difference", label: "10 differences" }
  ];
  const SPOT_GROUND = {
    land: `<path d="M0 198 H400" ${SL}/><path d="M30 198 l3 -5 l3 5 M120 198 l3 -5 l3 5 M250 198 l3 -5 l3 5 M350 198 l3 -5 l3 5" ${SL}/>`,
    sand: `<path d="M0 196 q25 -6 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" ${SL}/>`,
    sea: `<path d="M0 200 q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" ${SL}/><path d="M0 6 q20 6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" ${SL}/>`,
    space: [[18, 30], [380, 22], [200, 8], [90, 200], [310, 196], [12, 150], [392, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5" ${SD}/>`).join("")
  };
  const spotScene = (theme, size) => {
    const n = size.cols * size.rows, cw = 400 / size.cols, top = theme.ground === "sea" ? 16 : 6, chh = (190 - top) / size.rows;
    const s = Math.min(cw, chh) / 60 * 1.1;
    // Things in the sky (sun, clouds, birds, kites) go in the top row; the rest stand lower down
    const kinds = Array.from({ length: n }, () => pick(theme.kinds)).sort((a, b) => SPOT_SKY.has(b) - SPOT_SKY.has(a));
    const objs = kinds.map((kind, i) => ({ kind, x: cw * (i % size.cols + 0.5) + rand(13) - 6, y: top + chh * (Math.floor(i / size.cols) + 0.5) + rand(7) - 3 }));
    // Choose which objects change, and how: a toggle of its own, or (on the smaller sizes) missing altogether
    const changed = shuffle(objs.map((_, i) => i)).slice(0, size.k).sort((a, b) => a - b);
    changed.forEach(i => { const o = objs[i], opts = SPOT[o.kind].t.map(t => t[0]).concat(size.missing ? ["missing"] : []); o.change = pick(opts); });
    const count = k => objs.filter(o => o.kind === k).length;
    const draw = (two, marks) => `<svg class="sd-pic" viewBox="0 0 400 210" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="1" width="398" height="208" rx="6" ${SL}/>${SPOT_GROUND[theme.ground]}${objs.map(o => {
      if (two && o.change === "missing") return "";
      const p = two && o.change ? { [o.change]: true } : {};
      return `<g transform="translate(${o.x.toFixed(1)} ${o.y.toFixed(1)}) scale(${s.toFixed(3)})">${SPOT[o.kind].d(p)}</g>`;
    }).join("")}${marks ? changed.map((i, j) => { const o = objs[i]; return `<circle cx="${o.x.toFixed(1)}" cy="${o.y.toFixed(1)}" r="${(30 * s).toFixed(1)}" fill="none" stroke="#d22" stroke-width="2.5" stroke-dasharray="5 3"/><text x="${(o.x + 22 * s).toFixed(1)}" y="${(o.y - 22 * s).toFixed(1)}" font-size="13" font-weight="700" fill="#d22">${j + 1}</text>`; }).join("") : ""}</svg>`;
    const say = changed.map(i => { const o = objs[i], nm = SPOT[o.kind].n, who = count(o.kind) > 1 ? `One ${nm}` : `The ${nm}`;
      return o.change === "missing" ? `${who} is missing.` : `${who} ${SPOT[o.kind].t.find(t => t[0] === o.change)[1]}.`; });
    return { one: draw(false), two: draw(true), marked: draw(true, true), say };
  };
  SPOT_THEMES.forEach(theme => SPOT_SIZES.forEach(size => {
    add(`paper-spot-${theme.id}-${size.k}`, size.lesson, `Spot the difference (${size.k}): ${theme.title}`,
      `Two line drawings of ${theme.title.toLowerCase().replace(/^(in|at|on|under) /, "")}: find the ${size.k} differences and circle them. New pictures each time you print; the answers page circles each one. They can be coloured in afterwards.`, (who, h) => {
        const sc = spotScene(theme, size);
        return {
          pupil: `${h.sheetHead(`Spot the difference: ${theme.title}`, who)}
            <p class="sd-say"><b>Find ${size.k} differences.</b> Look at the top picture, then the bottom one. Circle each difference on the bottom picture and colour a star.</p>
            ${sc.one}${sc.two}
            <p class="sd-found">Found: ${"☆ ".repeat(size.k)}</p>`,
          answers: answersPage(h, `Spot the difference: ${theme.title}`, sc.say, `Talk about each one: "What's different about the…?" Naming the change ("it has fewer petals") builds vocabulary as well as looking skills.`, sc.marked)
        };
      });
  }));
  /* ===================== Real past papers: tracker and topic map =====================
     PopSpell never prints, copies or rewords an exam board's papers or mark schemes: they belong to the
     boards. What it adds is the part around them. For each stage of each climb, one sheet: how to sit a real
     past paper well, a question-by-question tracker, and a map from the paper's topics to the climb's own
     numbered topics (each has a ready lesson and an Exam practice sheet), so every lost
     mark turns into a next step. The back tells the adult where the free papers come from and how to read
     that board's mark scheme. It's attached to each stage's mini papers lesson, so it's in the packs. */

  const PP_MATHS_BANK = { gcse: () => window.PopActivities && window.PopActivities.examBank, sqa: () => window.PopActivities && window.PopActivities.examBank.scotland,
    alevel: () => window.PopActivities && window.PopActivities.examBank.alevel, apps: () => window.PopActivities && window.PopActivities.examBank.apps };
  const PP_WHERE = {
    england: "From the school or college first: ask the subject teacher or the exams officer. They can print papers for you, including the most recent ones, which the boards often keep for teachers only for a year. The exam board itself publishes past papers, mark schemes and examiner reports free of charge, and a library can print them. Check which board and tier (or paper) the pupil is entered for: it's on their timetable or exam entry, or the school can tell you.",
    scotland: "From the school or college first: ask the subject teacher, who can also tell you which past papers the class has already used. SQA publishes past papers and their marking instructions free of charge, and a library can print them. SQA also publishes a course report each year saying where candidates lost marks: it's worth reading with the paper."
  };
  const PP_COURSES = [
    { id: "gcse", nation: "england", subject: "maths", exam: "GCSE Mathematics", boards: "AQA, Edexcel (Pearson) or OCR", rows: 30,
      stages: [["s1", "lesson-england-gcse-climb-mini-papers", "Foundation tier"], ["s2", "lesson-england-gcse-climb-g5-mini-papers", "Foundation (late questions) or Higher (early questions)"], ["s3", "lesson-england-gcse-climb-gh-mini-papers", "Higher tier"]],
      scheme: ["<b>M</b> marks are for a correct method, even if the answer is wrong. <b>A</b> marks are for an accurate answer, and usually need the M mark first. <b>B</b> marks stand alone.",
        "<b>ft</b> (follow through): a later mark can still be earned using an earlier wrong answer. <b>oe</b>: or equivalent. <b>cao</b>: correct answer only.",
        "A right answer with no working can lose marks when the question says \"show\" or \"you must show your working\"."] },
    { id: "sqa", nation: "scotland", subject: "maths", exam: "SQA Mathematics", boards: "SQA", rows: 30,
      stages: [["s1", "lesson-sqa-climb-n4-mini-papers", "National 5 papers (questions worth 1 or 2 marks), as National 4 has no final exam"], ["s2", "lesson-sqa-climb-n5-mini-papers", "National 5"], ["s3", "lesson-sqa-climb-nh-mini-papers", "Higher"], ["s4", "lesson-sqa-climb-ah-mini-papers", "Advanced Higher"]],
      scheme: ["Each mark is a numbered bullet (•1, •2, •3) for one step, given in order in the marking instructions' \"expected response\".",
        "The general marking principles at the start come first: they say when an error can be followed through, and what a bullet needs.",
        "A correct answer with no working may get no marks: the working is where the marks are."] },
    { id: "alevel", nation: "england", subject: "maths", exam: "A level Mathematics", boards: "AQA, Edexcel (Pearson), OCR A or OCR B (MEI)", rows: 20,
      stages: [["s1", "lesson-alevel-maths-y12-mini-papers", "AS papers, or the A level questions on Year 12 content"], ["s2", "lesson-alevel-maths-y13-mini-papers", "A level papers"]],
      scheme: ["<b>M</b> method, <b>A</b> accuracy (needs the M), <b>B</b> independent marks; <b>dM</b> is a method mark that needs an earlier M.",
        "In a \"show that\" question the answer is given: every step must be written, or the marks are lost.",
        "<b>ft</b>, <b>oe</b> and <b>cao</b> mean follow through, or equivalent and correct answer only."] },
    { id: "apps", nation: "scotland", subject: "maths", exam: "SQA Applications of Mathematics", boards: "SQA", rows: 20,
      stages: [["s1", "lesson-sqa-apps-ap5-mini-papers", "National 5 Applications of Mathematics"], ["s2", "lesson-sqa-apps-aph-mini-papers", "Higher Applications of Mathematics"]],
      scheme: ["Each mark is a numbered bullet (•1, •2) for one step. Questions that ask for a decision need a reason that comes from the working.",
        "The general marking principles at the start of the marking instructions say when an error can be followed through.",
        "Rounding: round only at the end, to what the question asks; money to the nearest penny."] },
    { id: "gcse", nation: "england", subject: "english", exam: "GCSE English Language", boards: "AQA, Edexcel (Pearson), OCR or Eduqas", rows: 10,
      stages: [["s1", "lesson-england-english-climb-e1-mini-papers"], ["s2", "lesson-england-english-climb-e2-mini-papers"], ["s3", "lesson-england-english-climb-e3-mini-papers"]],
      scheme: ["Short questions (finding information) get a mark a correct point.", "Longer questions are marked in <b>levels</b>: read each level's description, find the one that fits best overall, then decide whether it's at the top or bottom of that level.",
        "The examiner report shows real answers at each level: compare the pupil's answer with them."] },
    { id: "sqa", nation: "scotland", subject: "english", exam: "SQA English", boards: "SQA", rows: 12,
      stages: [["s1", "lesson-sqa-english-climb-en4-mini-papers", "National 5 Reading for Understanding, Analysis and Evaluation (as practice; National 4 has no final exam)"], ["s2", "lesson-sqa-english-climb-en5-mini-papers"], ["s3", "lesson-sqa-english-climb-enh-mini-papers"], ["s4", "lesson-sqa-english-climb-enah-mini-papers"]],
      scheme: ["Reading questions: marks go to each point that is explained, usually 1 mark for a reference with a basic comment and 2 for a more detailed one; quoting alone gets nothing.",
        "Essays and the Scottish text question are marked in bands: find the band that fits best overall, then the mark within it.",
        "The marking instructions list possible answers: other answers that make the same point also get the marks."] },
    { id: "alevel", nation: "england", subject: "english", exam: "A level English Literature or Language", boards: "AQA, Edexcel (Pearson), OCR or Eduqas", rows: 8,
      stages: [["s1", "lesson-alevel-english-al1-mini-papers", "A level English Literature"], ["s2", "lesson-alevel-english-al2-mini-papers", "A level English Language"]],
      scheme: ["Answers are marked in levels against the assessment objectives (AO1 to AO5): the mark scheme says which ones each question tests, and how much each counts.",
        "Find the level that fits best overall, then the mark within it. An answer that ignores one of the question's objectives is capped.",
        "Set texts differ by board: use only questions on the texts the pupil has studied, or the unseen sections."] }
  ];
  // The climb's topics for a stage, as "n. title" (and where they come up in the exam, for English)
  const ppTopics = (c, i) => {
    if (c.subject === "maths") { const b = PP_MATHS_BANK[c.id](); const st = b && b.STAGES[i]; return st ? st.topics.map(t => ({ n: t.n, title: t.title, where: "" })) : []; }
    const E = window.PopEnglishExam, course = E && E.course(c.id), st = course && E.stagesOf(course)[i];
    return st ? st.topics.map(t => ({ n: t.n, title: t.title, where: t.paper || "" })) : [];
  };
  const ppStage = (c, i) => {
    if (c.subject === "maths") { const b = PP_MATHS_BANK[c.id](); return b && b.STAGES[i] ? b.STAGES[i].title : `Stage ${i + 1}`; }
    const E = window.PopEnglishExam, course = E && E.course(c.id), st = course && E.stagesOf(course)[i];
    return st ? st.title : `Stage ${i + 1}`;
  };
  const ppRows = (n, from) => Array.from({ length: n }, (_, k) => `<tr><td>${from + k}</td><td></td><td></td><td></td></tr>`).join("");
  const PP_NAMES = { "gcse maths": "GCSE maths climb", "sqa maths": "SQA maths climb", "alevel maths": "A level maths climb", "apps maths": "SQA Applications of Maths climb",
    "gcse english": "GCSE English climb", "sqa english": "SQA English climb", "alevel english": "A level English climb" };
  PP_COURSES.forEach(c => c.stages.forEach(([sk, lesson, papers], i) => {
    const climb = PP_NAMES[`${c.id} ${c.subject}`];
    add(`paper-pp-${c.subject}-${c.id}-${sk}`, lesson, `Real past papers (${climb}, stage ${i + 1}): tracker and topic map`,
      `For a real ${c.exam} past paper from ${c.boards}: how to sit it, a question-by-question tracker, and a map from its topics to the climb's numbered topics, so every lost mark becomes a next step. The back says where the free papers come from and how to read the mark scheme. PopSpell doesn't reprint any board's papers.`, (who, h) => {
        const topics = ppTopics(c, i), half = Math.ceil(c.rows / 2), eng = c.subject === "english";
        return {
          pupil: `${h.sheetHead("Real past paper: tracker", who)}<p class="qd-strip gx-strip"><b>Real past paper</b><span>${exEsc(ppStage(c, i))}</span><span>Paper: ${blank(6)} Year: ${blank(3)}</span></p>
            <p class="pp-pp-how"><b>1.</b> Sit it like the real thing: a clear table, a timer, no help. <b>2.</b> When time's up, draw a line, then finish in a different colour, so you can see what extra time would have given. <b>3.</b> Mark it with the board's mark scheme, strictly. <b>4.</b> Fill in the tracker: for every question, write the topic number from the map. <b>5.</b> Circle the topics where you lost the most marks: they're your next steps.</p>
            <div class="${eng ? "" : "pp-pp-two"}">${(eng ? [[c.rows, 1]] : [[half, 1], [c.rows - half, half + 1]]).map(([n, from]) => `<table class="gx-track pp-pp-t"><thead><tr><th>Q</th><th>Marks</th><th>I got</th><th>Topic no.</th></tr></thead><tbody>${ppRows(n, from)}</tbody></table>`).join("")}</div>
            <p class="pp-pp-total"><b>Total:</b> ${blank(3)} out of ${blank(3)} = ${blank(3)} %${eng ? "" : `&nbsp;&nbsp; <b>Before the line:</b> ${blank(3)} &nbsp; <b>After:</b> ${blank(3)}`}</p>
            ${box("Topic map: the climb's topics for this stage", `<ol class="pp-pp-map${eng ? "" : " pp-pp-cols"}">${topics.map(t => `<li value="${t.n}">${exEsc(t.title)}${t.where ? ` <span class="gx-how">(${exEsc(t.where)})</span>` : ""}</li>`).join("")}</ol>`)}
            ${box("My next steps", `<p>The topics where I lost most marks: ${blank(3)} ${blank(3)} ${blank(3)}. For each: the climb's lesson for that topic, then its Exam practice sheet. Then try another paper.</p>`)}`,
          answers: lookForPage(h, `Real past papers: ${c.exam}`, [
            `<b>Which papers:</b> ${papers || c.exam}, from ${c.boards}. Use the papers for the board and level the pupil will sit.`,
            `<b>Where to get them, free:</b> ${PP_WHERE[c.nation]}`,
            `<b>Timing:</b> the stage's "what the exam expects" sheet in the climb gives the papers, times and marks. Sit the whole paper timed when you can; when you can't, do one section timed, at the same pace.`,
            `<b>Reading the mark scheme:</b> ${c.scheme.join(" ")}`,
            `<b>Filling in the map:</b> some questions use two topics: write both numbers. A question on something not in the map is from another stage: look it up in the climb's other stages.`,
            `<b>How often:</b> one paper every two or three weeks is plenty in the months before the exam. In between, work on the circled topics: that's where the marks come from.`],
            `PopSpell doesn't reprint or reword any board's papers or mark schemes: they belong to the boards, and the board's own versions are the ones to trust. This sheet is the tracker and map that go with them.`)
        };
      });
  }));
  return { sheets, get: id => sheets[id] || null, forLesson: lessonId => Object.values(sheets).filter(s => s.lesson === lessonId) };
})();

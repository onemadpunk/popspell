/* Spelling Practice — sounds first: hear the word, say its sounds, see how each sound
   is written, then spell it sound by sound.
   Word lists live in words.js. You shouldn't need to edit this file. */
(() => {
  "use strict";

  const SITE = Object.assign({ title: "PopSpell", subtitle: "Hear it. Map it. Spell it." }, window.SITE);
  const STAGES = window.SPELLING_LISTS || [];
  const SENTENCES = window.SENTENCES || {};
  // England's statutory spelling words (words.js), kept apart from the phonics stages
  // Lists kept out of the journey: England's statutory words and PopSpell's own first lists (the journey is the EA stages)
  const EXTRA_STAGES = (window.ENGLAND_LISTS || []).concat(window.MORE_LISTS || []);
  const FOREST = window.PopForest;
  const app = document.getElementById("app");
  const $ = (sel, el = document) => el.querySelector(sel);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- Phonics: splitting words into graphemes ---------- */

  // Scottish accents sound the r, so "car" is c·a·r and "hair" is h·ai·r. In most English accents
  // the r is silent and "ar" is one sound: c·ar. The class's teacher sets it for every device in the
  // class; a device that isn't in one uses Settings. Read here, before the lists are split.
  const accentOf = (cls, set) => (cls && cls.accent) || (set && set.accent) || "scottish";
  const ACCENT = (() => {
    const read = key => { try { return JSON.parse(localStorage.getItem(key)) || null; } catch { return null; } };
    return accentOf(read("popspell-class-v1"), read("spelling-settings-v2"));
  })();
  const R_SOUNDED = ACCENT !== "english";
  // Tricky words: the Tricky words list, and the common exception words each England list marks
  // (some only in an English accent, where their a says "ar"). Their tricky part doesn't make its
  // usual sound, so they're always shown whole with a heart, never with dots and lines that would
  // point to the wrong sounds.
  const TRICKY_WORDS = new Set(STAGES.concat(EXTRA_STAGES).flatMap(s => s.lists)
    .flatMap(l => (l.id === "tricky" ? l.words : (l.tricky || []).concat(ACCENT === "english" ? l.trickyEnglish || [] : [])))
    .map(w => w.replace(/-/g, "").toLowerCase()));
  const R_GRAPHEMES = ["air", "are", "ear", "eer", "ere", "ar", "or", "er", "ir", "ur"];
  const keepR = g => !(R_SOUNDED && R_GRAPHEMES.includes(g));
  // The part a pupil has to choose when the r is sounded: er, ir or ur is the vowel before the r
  const R_VOWEL = { ar: "a", or: "o", er: "e", ir: "i", ur: "u", air: "ai", are: "a_e", ear: "ea", eer: "ee", ere: "e_e" };

  const VOWELS = "aeiou";
  const TRIGRAPHS = ["tch", "igh", "air", "are", "ear", "eer", "ere"].filter(keepR);
  const DIGRAPHS = ["sh", "ch", "th", "wh", "ph", "ck", "ng", "qu", "kn", "wr",
    "ai", "ay", "ee", "ea", "oa", "ow", "oo", "ou", "oi", "oy", "aw", "au", "ew", "ue",
    "ar", "or", "er", "ir", "ur", "bb", "dd", "ff", "gg", "ll", "mm", "nn", "pp", "rr", "ss", "tt", "zz"].filter(keepR);

  // "cake" -> ["c", "a_e", "k"]; longest grapheme first, split digraphs at the end of a word
  function autoSplit(w) {
    const out = [];
    let i = 0;
    let claimedE = -1;
    while (i < w.length) {
      if (i === claimedE) { i++; continue; }
      const c = w[i];
      const free = len => claimedE < i || claimedE >= i + len; // don't swallow a split digraph's e
      const three = free(3) ? w.substr(i, 3) : "";
      const two = free(2) ? w.substr(i, 2) : "";
      if (TRIGRAPHS.includes(three)) { out.push(three); i += 3; continue; }
      // With the r sounded, "scared" and "cares" keep their split digraph too: sc·a_e·r·d
      const endE = i + 2 === w.length - 1 || (R_SOUNDED && w[i + 1] === "r" && i + 2 === w.length - 2 && "ds".includes(w[w.length - 1]));
      if (VOWELS.includes(c) && endE && w[i + 2] === "e" && !VOWELS.includes(w[i + 1]) && !"wy".includes(w[i + 1])) {
        out.push(c + "_e");
        claimedE = i + 2;
        i++;
        continue;
      }
      if (two === "le" && i > 0 && i + 2 === w.length) { out.push("le"); i += 2; continue; }
      if (DIGRAPHS.includes(two)) { out.push(two); i += 2; continue; }
      out.push(c);
      i++;
    }
    // A leftover final e after s, c, g, v or z belongs to it: house -> h-ou-se
    const last = out.length - 1;
    if (last >= 2 && out[last] === "e" && /^[scgvz]$/.test(out[last - 1])) out.splice(last - 1, 2, out[last - 1] + "e");
    return out;
  }

  // "cake" or "c-a_e-k" -> the spelling, its graphemes, and the written chunks in order
  function analyse(entry) {
    const raw = String(entry).trim();
    const hasDashes = raw.includes("-");
    const tricky = !hasDashes && TRICKY_WORDS.has(raw.toLowerCase());
    const tokens = hasDashes ? raw.toLowerCase().split("-").filter(Boolean) : tricky ? [raw.toLowerCase()] : autoSplit(raw.toLowerCase());
    const chunks = [];
    let pendingE = null;
    tokens.forEach((tok, g) => {
      const split = /^([aeiou])_e$/.exec(tok);
      chunks.push({ text: split ? split[1] : tok, g, split: split ? "start" : "" });
      if (pendingE !== null) { chunks.push({ text: "e", g: pendingE, split: "end" }); pendingE = null; }
      if (split) pendingE = g;
    });
    if (pendingE !== null) chunks.push({ text: "e", g: pendingE, split: "end" });
    // Keep capital letters the teacher typed (e.g. Monday)
    if (!hasDashes) {
      let k = 0;
      chunks.forEach(ch => { ch.text = raw.substr(k, ch.text.length); k += ch.text.length; });
    }
    const spelling = chunks.map(ch => ch.text).join("");
    const charG = [];
    chunks.forEach(ch => { for (let k = 0; k < ch.text.length; k++) charG.push(ch.g); });
    return {
      entry: raw, spelling, tokens, chunks, charG,
      whole: tokens.length === 1 && (hasDashes || tricky),
      sentence: SENTENCES[spelling.toLowerCase()] || ""
    };
  }

  const label = tok => tok.replace("_", "–");
  const letterNames = text => text.toUpperCase().split("").join(" ");

  // Sounds a list is practising: its "focus", or graphemes found in most of its words
  function listFocus(list) {
    if (Array.isArray(list.focus)) return new Set(list.focus.map(g => (keepR(g) ? g : R_VOWEL[g])));
    const counts = {};
    list.items.forEach(it => new Set(it.tokens).forEach(t => { counts[t] = (counts[t] || 0) + 1; }));
    return new Set(Object.keys(counts).filter(t => counts[t] >= list.items.length * 0.6));
  }

  // Line up a pupil's attempt with the real spelling, sound by sound
  function compare(attempt, item) {
    const a = normalise(attempt);
    const t = item.spelling.toLowerCase();
    const n = a.length;
    const m = t.length;
    const d = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === t[j - 1] ? 0 : 1));
      }
    }
    const ok = new Array(m).fill(false);
    const got = new Array(m).fill("");
    const extra = new Array(m).fill(false);
    let i = n;
    let j = m;
    let silentE = false; // an e added at the end, as in "rane" for "rain"
    // Walk back through the table, preferring matching letters, so "tale" for "tail" lines up as t · a(i) · l(e)
    while (i > 0 || j > 0) {
      const same = i > 0 && j > 0 && a[i - 1] === t[j - 1];
      if (same && d[i][j] === d[i - 1][j - 1]) {
        ok[j - 1] = true;
        got[j - 1] = a[i - 1] + got[j - 1];
        i--; j--;
      } else if (j > 0 && d[i][j] === d[i][j - 1] + 1) {
        j--; // letter missing from the attempt
      } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) {
        if (i === n && j === m && a[i - 1] === "e" && !silentE) { silentE = true; i--; continue; }
        const k = Math.max(0, j - 1); // extra letter: blame the sound it sits next to
        extra[k] = true;
        got[k] = a[i - 1] + got[k];
        i--;
      } else {
        got[j - 1] = a[i - 1] + got[j - 1]; // wrong letter
        i--; j--;
      }
    }
    const boxes = item.tokens.map((tok, g) => {
      const idx = item.charG.map((gg, k) => (gg === g ? k : -1)).filter(k => k >= 0);
      const parts = idx.map(k => got[k]);
      return {
        tok,
        ok: idx.every(k => ok[k] && !extra[k]),
        text: tok.includes("_") && parts.every(Boolean) ? parts.join("…") : parts.join("")
      };
    });
    // A stray silent e is really a mistake in the vowel sound, so show it there (a…e); otherwise on the last sound
    if (silentE && boxes.length) {
      const vowel = boxes.find(b => !b.ok && /[aeiou]/.test(b.tok)) || boxes[boxes.length - 1];
      vowel.ok = false;
      vowel.text += "…e";
    }
    return { right: a === t, boxes };
  }

  // Every list by id, so #/list/<id> can find it
  const LISTS = {};
  const prepare = (list, extras) => {
    const ready = Object.assign({}, extras, list, {
      tip: R_SOUNDED && list.tipScottish ? list.tipScottish : list.tip,
      items: list.words.map(analyse),
      // New words with the same pattern, never shown first: can the pupil use the rule?
      checks: (list.check || []).map(w => Object.assign(analyse(w), { challenge: true }))
    });
    ready.focusSet = listFocus(ready);
    return ready;
  };
  STAGES.concat(EXTRA_STAGES).forEach(stage => stage.lists.forEach(list => {
    LISTS[list.id] = prepare(list, { stage: stage.stage, accent: stage.colour });
  }));

  /* ---------- Settings (kept in this browser only) ---------- */

  const DEFAULTS = { rate: 0.85, voice: "", accent: "scottish", tries: 3, shuffle: false, spellOut: true, sounds: true,
    sentences: true, checks: true, timeLimit: "normal" };
  const STORE_KEY = "spelling-settings-v2";
  const settings = (() => {
    try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(STORE_KEY))); }
    catch { return Object.assign({}, DEFAULTS); }
  })();
  const saveSettings = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(settings)); } catch { /* private mode */ } };

  /* ---------- Speech ---------- */

  const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
  // Natural-sounding British voices first (Edge, Chrome, Apple), then any en-GB, then any English
  const PREFERRED = [/sonia/i, /libby/i, /maisie/i, /ryan/i, /thomas/i, /google uk english female/i,
    /google uk english male/i, /fiona/i, /kate/i, /serena/i, /stephanie/i, /daniel/i, /hazel/i, /george/i, /susan/i];
  let voices = [];

  function refreshVoices() {
    if (!synth) return;
    const rank = v => (/en[-_]GB/i.test(v.lang) ? 0 : 100) + ((i => i < 0 ? 50 : i)(PREFERRED.findIndex(r => r.test(v.name))));
    voices = synth.getVoices().filter(v => /^en/i.test(v.lang)).sort((a, b) => rank(a) - rank(b));
    fillVoiceSelect();
  }

  const currentVoice = () => voices[0] || null;

  // Resolves when speaking finishes (or after a safety timeout, as some browsers never fire onend)
  function speak(text, rate = settings.rate) {
    stopRecorded();
    return new Promise(resolve => {
      if (!synth) return resolve();
      let timer;
      let done = false;
      const finish = () => { if (!done) { done = true; clearTimeout(timer); resolve(); } };
      const u = new SpeechSynthesisUtterance(window.PopSpeech ? window.PopSpeech.voiced(text) : text);
      const v = currentVoice();
      if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = "en-GB"; }
      u.rate = rate;
      u.onend = finish;
      u.onerror = finish;
      timer = setTimeout(finish, 1500 + (text.length * 160) / rate);
      if (synth.speaking || synth.pending) {
        synth.cancel();
        setTimeout(() => synth.speak(u), 60); // Chrome drops an utterance queued straight after cancel()
      } else {
        synth.speak(u); // iPad needs the first speak() inside the tap itself
      }
    });
  }

  // Simultaneous Oral Spelling: the word, then the letters sound by sound, then the word
  const sos = item => `${item.spelling}. ${item.chunks.map(ch => letterNames(ch.text)).join(". ")}. ${item.spelling}.`;

  /* ---------- Recorded voice (Pocket TTS "eponine", made by tools/make_audio.py) ---------- */

  const RECORDED = Object.assign({ words: [], letters: false, phrases: [], sentences: [], lines: [], numbers: [], aliases: {} }, window.POPSPELL_AUDIO);
  const recWords = new Set(RECORDED.words);
  const recPhrases = new Set(RECORDED.phrases);
  const recLines = new Set(RECORDED.lines);
  const recNumbers = new Set(RECORDED.numbers);
  const recSentences = new Set(RECORDED.sentences);
  const RECORDED_ID = "alba"; // the saved setting's name from before; kept so devices keep their choice
  const useRecorded = () => recWords.size > 0;

  // One shared player: iPads only allow sound from an element that first played during a tap
  const player = new Audio();
  player.preload = "auto";
  let playToken = 0;
  function stopRecorded() {
    playToken++;
    player.pause();
  }

  // speed: 1 is the Settings speed; reading aloud can go slower (see readSpeed)
  function playClip(url, token, speed = 1) {
    return new Promise(resolve => {
      let done = false;
      const finish = ok => { if (!done) { done = true; clearTimeout(guard); resolve(ok); } };
      // A safety net in case "ended" never fires, stretched to the clip's length once it's known
      let guard = setTimeout(() => finish(true), 8000);
      player.onloadedmetadata = () => {
        if (!isFinite(player.duration)) return;
        clearTimeout(guard);
        guard = setTimeout(() => finish(true), (player.duration / player.playbackRate) * 1000 + 1500);
      };
      player.onended = () => finish(true);
      player.onerror = () => finish(false);
      player.src = url;
      player.defaultPlaybackRate = player.playbackRate = (settings.rate / DEFAULTS.rate) * speed;
      if (token !== playToken) return finish(null);
      player.play().catch(err => {
        // Browsers may block an automatic greeting until the first tap. Keep the recorded
        // voice for that tap instead of unexpectedly switching Pip to the device voice.
        finish(err && /^(NotAllowedError|AbortError)$/.test(err.name) ? null : false);
      });
    });
  }

  // Steps are clip addresses or pauses in ms. Resolves true when done, false if a clip
  // couldn't play (so the device voice can take over), null if something else interrupted it.
  async function playSteps(steps, speed = 1) {
    if (synth) synth.cancel();
    const token = ++playToken;
    for (const step of steps) {
      if (token !== playToken) return null;
      if (typeof step === "number") { await new Promise(r => setTimeout(r, step)); continue; }
      let ok = await playClip(step, token, speed);
      // A slow school network can drop one download: try the recording again before Pip
      // switches to the device voice, which pupils hear as a different person
      if (ok === false && token === playToken) {
        await new Promise(r => setTimeout(r, 400));
        if (token === playToken) ok = await playClip(step, token, speed);
      }
      if (ok !== true) return token === playToken ? ok : null;
    }
    return token === playToken ? true : null;
  }
  const orSpeak = (steps, text, rate, speed = 1) => playSteps(steps, speed).then(ok => (ok === false ? speak(text, rate) : ok));

  const wordClip = w => `audio/words/${encodeURIComponent(w.toLowerCase())}.mp3`;
  const hasWordClip = w => useRecorded() && recWords.has(w.toLowerCase());
  const hasLetterClips = text => useRecorded() && RECORDED.letters && /^[a-z]+$/i.test(text);
  const letterSteps = text => text.toLowerCase().split("").flatMap((c, n) => (n ? [150, `audio/letters/${c}.mp3`] : [`audio/letters/${c}.mp3`]));

  // Any line in Eponine's voice, joined from its recorded pieces (see speech-text.js): the
  // device voice only says it if a piece hasn't been recorded (a child's name, a teacher's own word)
  function lineSteps(text) {
    const parts = window.PopSpeech.pieces(text);
    if (!parts || !parts.length) return null;
    const steps = [];
    for (const part of parts) {
      if (steps.length) steps.push(120);
      if (part.text) {
        // Its own recording, or an older one that says the same words
        const clip = recLines.has(part.key) ? `lines/${part.key}` : RECORDED.aliases[part.key];
        if (!clip) return null;
        steps.push(`audio/${clip}.mp3`);
      } else if (part.letters) {
        // A Roman numeral, letter by letter (XLII: X · L · I · I)
        if (!RECORDED.letters) return null;
        steps.push(...letterSteps(part.letters));
      } else {
        for (const [i, n] of part.number.entries()) {
          if (!recNumbers.has(n)) return null;
          if (i) steps.push(30);
          steps.push(`audio/numbers/${n}.mp3`);
        }
      }
    }
    return steps;
  }
  const sayLine = text => { const steps = useRecorded() && lineSteps(text); return steps ? orSpeak(steps, text) : speak(text); };
  const sayWord = w => (hasWordClip(w) ? orSpeak([wordClip(w)], w) : sayLine(w));
  const sayLetters = text => (hasLetterClips(text) ? orSpeak(letterSteps(text), letterNames(text)) : speak(letterNames(text)));
  const sayPhrase = ([key, text]) => (useRecorded() && recPhrases.has(key) ? orSpeak([`audio/phrases/${key}.mp3`], text) : speak(text));
  function saySOS(item) {
    const w = item.spelling;
    if (!hasWordClip(w) || !hasLetterClips(w)) return speak(sos(item), settings.rate * 0.9);
    const steps = [wordClip(w), 500];
    item.chunks.forEach(ch => steps.push(...letterSteps(ch.text), 500));
    steps.push(wordClip(w));
    return orSpeak(steps, sos(item), settings.rate * 0.9);
  }

  const sentenceClip = w => `audio/sentences/${encodeURIComponent(w.toLowerCase())}.mp3`;
  const hasSentenceClip = item => hasWordClip(item.spelling) && recSentences.has(item.spelling.toLowerCase());
  const wantSentence = item => settings.sentences && !!item.sentence;

  // Like a spelling test: the word, the word in its sentence, then the word again
  function sayWordInSentence(item) {
    const w = item.spelling;
    if (!wantSentence(item)) return sayWord(w);
    const text = `${w}. ${item.sentence} ${w}.`;
    return hasSentenceClip(item) ? orSpeak([wordClip(w), 600, sentenceClip(w), 600, wordClip(w)], text) : speak(text);
  }
  const saySentence = item => (hasSentenceClip(item) ? orSpeak([sentenceClip(item.spelling)], item.sentence) : speak(item.sentence));

  // The sentence on screen, with the word picked out (look) or left blank (spell)
  function sentenceHTML(item, blank) {
    if (!wantSentence(item)) return "";
    const re = new RegExp(`\\b${item.spelling}\\b`, "gi");
    const html = esc(item.sentence).replace(re, m => (blank ? `<span class="blank" aria-label="blank">______</span>` : `<b>${m}</b>`));
    return `<p class="sentence">${html}</p>`;
  }

  // Keep in step with PHRASES in tools/make_audio.py
  const PHRASES = {
    allRight: ["all-right", "Fantastic! You spelled every word."],
    // Games and number work: not every question is a word to spell
    allDone: ["all-done", "Fantastic! You got every one right."],
    tryAgain: ["try-again", "Not quite. Have another go."],
    finished: ["finished", "Well done! Have a look at your stars."],
    test: ["test", "Can you spell the word, cake?"]
  };
  const PRAISE = [["well-done", "Well done!"], ["brilliant", "Brilliant!"], ["super", "Super spelling!"],
    ["fantastic", "Fantastic!"], ["great-job", "Great job!"], ["got-it", "You got it!"], ["amazing", "Amazing!"]];
  // The same, without "Super spelling!", for games and number questions
  const ACTIVITY_PRAISE = PRAISE.filter(([key]) => key !== "super");

  /* ---------- Classes: results go to the pupil's teacher (stored in Firebase, see cloud.js) ---------- */

  // A device joins a class once, with a link (#/join/CODE) or by typing the class code,
  // and from then on its pupils' results, live progress and help requests go to that class.
  const CLOUD_CONFIGURED = !!(SITE.firebase && SITE.firebase.apiKey);
  const CLASS_KEY = "popspell-class-v1";
  const PUPIL_KEY = "spelling-pupil-v1";
  const TABLET_KEY = "popspell-tablet-logins-v1";
  const SESSION_PUPIL_KEY = "popspell-active-pupil-v1";
  const SESSION_ACTIVITY_KEY = "popspell-pupil-last-activity-v1";
  const TRIAL_KEY = "popspell-current-trial-v1";
  const TRIAL_PENDING_KEY = "popspell-pending-trials-v1";
  const TRIAL_MODE = new URLSearchParams(location.search).get("trial") === "1";
  const trial = (() => { try { return TRIAL_MODE ? JSON.parse(sessionStorage.getItem(TRIAL_KEY)) : null; } catch { return null; } })();
  if (TRIAL_MODE) document.documentElement.classList.add("trial-mode"); // no menu: the child stays on the work
  let pupilIdentity = null;
  let previewPupilName = "";
  // The pupil is remembered per tab as well as per device, so two tabs on one laptop (one child each)
  // never swap names: the last tab opened used to decide who every tab was working as.
  const TAB_PUPIL_KEY = "popspell-tab-pupil-v1";
  const START_LESSON_KEY = "popspell-start-lesson-v1";
  const PUPIL_TAB_KEY = "popspell-pupil-tab-v1";
  const pupilTab = () => { try { return sessionStorage.getItem(PUPIL_TAB_KEY) === "1"; } catch { return false; } };
  const getPupil = () => {
    if (TRIAL_MODE) return trial?.name || "";
    if (CLASS && previewMode && teacherUnlocked()) return previewPupilName;
    if (CLASS && pupilIdentity?.classInfo.id === CLASS.id) return pupilIdentity.pupil;
    try { const own = sessionStorage.getItem(TAB_PUPIL_KEY); if (own) return own; } catch { /* private mode */ }
    try { return localStorage.getItem(PUPIL_KEY) || ""; } catch { return ""; }
  };
  const setPupil = name => {
    if (TRIAL_MODE) return;
    if (CLASS && previewMode && teacherUnlocked()) { previewPupilName = name; return; }
    try { if (name) sessionStorage.setItem(TAB_PUPIL_KEY, name); else sessionStorage.removeItem(TAB_PUPIL_KEY); } catch { /* private mode */ }
    try { if (name) localStorage.setItem(PUPIL_KEY, name); else localStorage.removeItem(PUPIL_KEY); } catch { /* private mode */ }
    updateReporting();
  };
  const cleanName = s => String(s).replace(/[^\p{L}\p{N}' .-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 30);

  let cloud = null;    // window.PopCloud once connected
  let TEACHER = null;  // the signed-in teacher on this device, if any
  let CLASS = (() => { if (TRIAL_MODE) return null; try { return JSON.parse(localStorage.getItem(CLASS_KEY)) || null; } catch { return null; } })();
  let REPORTING = false;
  let previewMode = false;
  const previewBanner = () => TRIAL_MODE ? `<p class="preview-banner">Trial for ${esc(trial?.name || "this child")} · ${esc(trial?.teacher || "Your teacher")}'s teacher account is signed out. When you've finished, hand the device back.</p>`
    : previewMode ? `<p class="preview-banner">👀 Teacher preview · Nothing here is saved to a pupil. Close this tab to return to planning.</p>` : "";
  const updateReporting = () => { REPORTING = !TRIAL_MODE && !!(cloud && CLASS && getPupil()); };
  function saveClass(c) {
    CLASS = c;
    try { if (c) localStorage.setItem(CLASS_KEY, JSON.stringify(c)); else localStorage.removeItem(CLASS_KEY); } catch { /* not remembered */ }
    updateReporting();
  }
  // Joining or leaving a class (or the teacher changing it) can change the accent; the lists are
  // split into sounds when the page loads, so it takes a fresh start. Never mid-practice.
  const accentChanged = () => accentOf(CLASS, settings) !== ACCENT;
  const reloadForAccent = () => { if (accentChanged() && !session) { location.reload(); return true; } return false; };

  // Resolves true once the teacher has it, false if it's still waiting (it's kept on the
  // device and sent when the connection is back), null if there's nothing to send
  function sendReport(s, finished) {
    if (!REPORTING || s.preview || s.sent || !s.results.length) return Promise.resolve(null);
    s.sent = true;
    const payload = {
      pupil: s.pupil,
      list: s.list.title,
      listId: s.list.id || "custom",
      finished,
      words: s.results.map(r => ({
        word: r.item.spelling,
        sounds: r.item.tokens.map(label).join("·"),
        correct: r.correct,
        challenge: !!r.item.challenge,
        triesUsed: r.correct ? (["map", "switch", "canopy", "build", "codeword", "hunt", "sort", "crossword", "grid", "target", "pairs", "numline"].includes(r.item.kind) ? (r.wrong.length ? 2 : 1) : r.wrong.length + 1) : null,
        wrong: r.wrong,
        missed: r.missed.map(label),
        ...(Number.isFinite(r.seconds) ? { seconds: r.seconds } : {}),
        ...(r.methods?.length ? { methods: r.methods } : {}),
        // Starting checks: the list or activity each word was testing
        ...(r.item.from ? { from: r.item.from } : {})
      }))
    };
    const saved = cloud.session(CLASS.id, payload).then(() => true, err => { console.warn("PopSpell: report not sent", err); return false; });
    return Promise.race([saved, new Promise(r => setTimeout(() => r(false), 8000))]);
  }

  // Live class: tells the teacher's dashboard where this pupil is up to (best effort, never queued)
  function liveStats(s) {
    const firstTry = x => x.correct && !x.wrong.length;
    const run = test => { let n = 0; for (let k = s.results.length - 1; k >= 0 && test(s.results[k]); k--) n++; return n; };
    return {
      done: s.results.length,
      right: s.results.filter(firstTry).length,
      missedRow: run(x => !x.correct),
      notFirstRow: run(x => !firstTry(x))
    };
  }
  function livePing(s, event, extra = {}) {
    if (!REPORTING || !s || s.preview || !s.pupil) return;
    const stats = event === "start" ? { done: 0, right: 0, missedRow: 0, notFirstRow: 0 } : liveStats(s);
    const fields = Object.assign({
      list: s.list.title,
      total: s.items.length,
      status: { start: "working", word: "working", end: "finished", stop: "stopped" }[event] || "working"
    }, stats);
    if (extra.word) fields.lastWord = `${extra.word} ${extra.ok ? "✓" : "✗"}`;
    if (event === "start") fields.lastWord = "";
    cloud.live(CLASS.id, s.pupil, fields).catch(() => { /* the next update will catch up */ });
  }
  function askForHelp(on) {
    if (!REPORTING || previewMode || !getPupil()) return;
    cloud.live(CLASS.id, getPupil(), { help: on, helpAt: on ? Date.now() : null }).catch(() => {});
  }
  // Leaving a list part-way: the report and the dashboard both hear about it
  function leaveSession(s) {
    if (!s) return;
    const wasRunning = !s.ended;
    if (wasRunning) livePing(s, "stop");
    s.ended = true;
    sendReport(s, false);
    if (wasRunning && !s.preview) syncProgress(); // the words done so far count on every device
  }

  // "Your lists today": looked up by a fingerprint (SHA-256) of the pupil's name, so a device
  // can only ever fetch the lists for the name typed on it
  async function fetchAssigned(name) {
    if (!REPORTING || !name) return [];
    try { return await cloud.assigned(CLASS.id, name); } catch { return []; }
  }

  // An assigned entry can be a list id, an activity id (activities.js), a list title, or a "Make a list" link
  function resolveAssigned(entry) {
    const text = String(entry).trim();
    if (LISTS[text]) return { href: `#/list/${encodeURIComponent(text)}`, title: LISTS[text].title, example: LISTS[text].items[0]?.spelling, accent: LISTS[text].accent };
    if (text === QUEST_ID) return { href: "#/assess", title: "Pip's Sound Quest", example: "🌟", accent: "#F59E0B" };
    const check = checkKind(text);
    if (check) return { href: `#/check/${check}`, title: CHECKS[check].title, example: CHECKS[check].icon, accent: CHECKS[check].accent };
    const act = window.PopActivities && window.PopActivities.get(text);
    if (act) return { href: `#/activity/${encodeURIComponent(act.id)}`, title: act.title, example: act.icon, accent: act.colour };
    const byTitle = Object.values(LISTS).find(l => l.title.toLowerCase() === text.toLowerCase());
    if (byTitle) return { href: `#/list/${encodeURIComponent(byTitle.id)}`, title: byTitle.title, example: byTitle.items[0]?.spelling, accent: byTitle.accent };
    const at = text.indexOf("#/custom?");
    if (at >= 0) {
      const hash = text.slice(at);
      const params = new URLSearchParams(hash.split("?")[1]);
      const words = parseWords(params.get("words") || "");
      if (words.length) return { href: hash, title: params.get("title") || "Your teacher's list", example: analyse(words[0]).spelling, accent: "#0f766e" };
    }
    return null;
  }

  /* ---------- Each pupil's progress: spaced review and "My sounds" (kept on this device) ---------- */

  const PROGRESS_KEY = "spelling-progress-v1";
  // Days until a word comes back, by box: missed words return tomorrow, secure ones after a month
  const INTERVALS = [0, 1, 3, 7, 14, 30];
  const REVIEW_SIZE = 10;

  const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const addDays = (key, n) => { const [y, m, d] = key.split("-").map(Number); return dayKey(new Date(y, m - 1, d + n)); };
  const pupilKey = () => CLASS && pupilIdentity ? `${CLASS.id}:${pupilIdentity.pupilKey}` : (getPupil() || "this device").toLowerCase();

  /* ---------- How the screens look ---------- */
  // "older" (set by the teacher, usually from S1 and Year 7): no mascot or stickers, calmer colours, the
  // 12–17 brand's logo and icons. Kept on the device per pupil, so it applies at once and offline.
  // The teacher area has its own look (body.area-teacher), whoever is signed in on the device.
  const LOOK_KEY = "popspell-look-v1";
  const savedLooks = () => { try { return JSON.parse(localStorage.getItem(LOOK_KEY)) || {}; } catch { return {}; } };
  const isOlder = () => savedLooks()[pupilKey()] === "older";
  const LOGO = { usual: "assets/brand/wordmark.png", older: "assets/brand/teen/logo-horizontal.webp" };
  function applyLook() {
    const teacher = /^#\/(teacher|make)/.test(location.hash);
    const older = isOlder() && !teacher;
    document.body.classList.toggle("look-older", older);
    document.body.classList.toggle("area-teacher", teacher);
    const logo = document.querySelector(".brand img");
    if (logo) {
      const src = older ? LOGO.older : LOGO.usual;
      if (logo.getAttribute("src") !== src) {
        logo.setAttribute("src", src);
        if (older) logo.setAttribute("srcset", "assets/brand/teen/logo-horizontal@2x.webp 2x"); else logo.removeAttribute("srcset");
      }
    }
  }
  // The teacher's latest setting for this pupil, saved for next time
  async function syncLook(name, api = cloud) {
    if (!REPORTING || !name || !api?.look) return false;
    try {
      const look = await api.look(CLASS.id, name);
      if (look === null || getPupil() !== name) return false;
      const all = savedLooks();
      const key = pupilKey();
      if ((all[key] || "") === look) return false;
      if (look) all[key] = look; else delete all[key];
      try { localStorage.setItem(LOOK_KEY, JSON.stringify(all)); } catch { /* private mode */ }
      applyLook();
      return true;
    } catch { return false; }
  }
  function refreshLook(name) {
    syncLook(name).then(changed => {
      if (!changed) return;
      // Redraw through the router, so work still loading for the old screen doesn't land on the new one
      if (location.hash === "" || location.hash === "#/") route();
    });
  }

  const readAllProgress = () => { try { return JSON.parse(localStorage.getItem(PROGRESS_KEY)) || {}; } catch { return {}; } };
  const loadProgress = () => TRIAL_MODE ? { words: {}, sounds: {} } : Object.assign({ words: {}, sounds: {} }, readAllProgress()[pupilKey()]);
  function saveProgress(prog) {
    if (TRIAL_MODE) return; // a trial leaves nothing of the child's on the teacher's device but the result
    const all = readAllProgress();
    all[pupilKey()] = prog;
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(all)); } catch { /* full or private mode */ }
  }

  /* ---------- Progress follows the pupil between devices in their class (school and home) ---------- */

  // Two copies of a pupil's progress made one, keeping the newest of everything: each word's most
  // recent practice, each sound's fuller history, and the higher of every best.
  function mergeProgress(a, b) {
    const union = (x, y) => [...new Set(Object.keys(x || {}).concat(Object.keys(y || {})))];
    const pick = (x, y, better) => (!x ? y : !y ? x : better(x, y) ? x : y);
    const words = {};
    union(a.words, b.words).forEach(k => {
      words[k] = pick((a.words || {})[k], (b.words || {})[k], (x, y) =>
        (x.last || "") > (y.last || "") || ((x.last || "") === (y.last || "") && x.right + x.missed >= y.right + y.missed));
    });
    const sounds = {};
    union(a.sounds, b.sounds).forEach(k => {
      const x = (a.sounds || {})[k], y = (b.sounds || {})[k];
      const best = pick(x, y, (p, q) => p.right + p.wrong >= q.right + q.wrong);
      sounds[k] = Object.assign({}, best, { days: [...new Set(((x || {}).days || []).concat((y || {}).days || []))].sort().slice(-10) });
    });
    const ab = Object.assign({ weeks: {}, lists: {} }, a.bests), bb = Object.assign({ weeks: {}, lists: {} }, b.bests);
    const weeks = {};
    union(ab.weeks, bb.weeks).forEach(k => { weeks[k] = Math.max(ab.weeks[k] || 0, bb.weeks[k] || 0); });
    const lists = {};
    union(ab.lists, bb.lists).forEach(k => { lists[k] = pick(ab.lists[k], bb.lists[k], (x, y) => x.best >= y.best); });
    const awards = {};
    union(ab.awards, bb.awards).forEach(k => { const x = (ab.awards || {})[k], y = (bb.awards || {})[k]; awards[k] = !x ? y : !y ? x : x < y ? x : y; });
    const days = [...new Set((ab.days || []).concat(bb.days || []))].sort().slice(-120);
    return { words, sounds, bests: { weeks, lists, forest: FOREST.merge(ab.forest, bb.forest),
      done: Math.max(ab.done || 0, bb.done || 0), days, awards,
      place: ((ab.place || {}).day || "") >= ((bb.place || {}).day || "") ? ab.place || bb.place || {} : bb.place } };
  }

  // Fetches the class's copy, merges it with this device's, and saves both. Resolves true if this
  // device learned something new (so the screen can redraw). Offline, it simply waits for next time.
  let syncedFor = null;
  let progressSyncQueue = Promise.resolve();
  function syncProgress() {
    const next = progressSyncQueue.then(syncProgressOnce, syncProgressOnce);
    progressSyncQueue = next.then(() => {}, () => {});
    return next;
  }
  async function syncProgressOnce() {
    const name = getPupil();
    if (!REPORTING || !name || previewMode) return false;
    syncedFor = name;
    try {
      const remote = await cloud.progress(CLASS.id, name);
      if (name !== getPupil()) return false;
      const local = loadProgress();
      const merged = remote ? mergeProgress(local, remote) : local;
      const learned = JSON.stringify(mergeProgress(local, local)) !== JSON.stringify(mergeProgress(merged, merged));
      saveProgress(merged);
      if (Object.keys(merged.words).length || FOREST.earned(merged.bests?.forest))
        await cloud.saveProgress(CLASS.id, name, merged);
      return learned;
    } catch (err) {
      console.warn("PopSpell: progress not synced", err);
      return false;
    }
  }

  const forestState = (prog = loadProgress()) => FOREST.normalise(prog.bests?.forest);
  function saveForestState(state) {
    const prog = loadProgress();
    prog.bests = Object.assign({ weeks: {}, lists: {} }, prog.bests, { forest: FOREST.normalise(state) });
    saveProgress(prog);
  }

  // A sound is secure once it's been spelled right first time at least 4 times, on 2+ different
  // days, and the last 3 times in a row — so one lucky day doesn't count
  function soundLevel(s) {
    if (!s) return "new";
    const recent = s.recent || [];
    if (s.right >= 4 && (s.days || []).length >= 2 && recent.length >= 3 && recent.slice(-3).every(Boolean)) return "secure";
    return recent.slice(-2).includes(false) ? "tricky" : "learning";
  }
  const secureSounds = prog => new Set(Object.keys(prog.sounds).filter(t => soundLevel(prog.sounds[t]) === "secure"));

  // Called once per word with how the pupil did on their first try
  function recordProgress(item, correct, wrongCount, firstMissed) {
    const prog = loadProgress();
    const today = dayKey();
    const key = item.spelling.toLowerCase();
    const firstTry = correct && wrongCount === 0;
    const w = prog.words[key] || { entry: item.entry, box: 0, right: 0, missed: 0 };
    w.box = firstTry ? (w.box === 0 ? 2 : Math.min(w.box + 1, INTERVALS.length - 1)) : 1;
    w.due = addDays(today, INTERVALS[w.box]);
    w.entry = item.entry;
    w.last = today;
    if (firstTry) w.right++; else w.missed++;
    prog.words[key] = w;

    if (!item.whole) {
      const missed = new Set(firstMissed);
      new Set(item.tokens).forEach(tok => {
        const s = prog.sounds[tok] || { right: 0, wrong: 0, days: [], recent: [], words: [] };
        const ok = !missed.has(tok);
        if (ok) s.right++; else s.wrong++;
        s.recent = s.recent.concat(ok).slice(-5);
        if (ok && !s.days.includes(today)) s.days = s.days.concat(today).slice(-10);
        s.words = [key].concat(s.words.filter(x => x !== key)).slice(0, 8);
        prog.sounds[tok] = s;
      });
    }
    tally(prog);
    saveProgress(prog);
  }

  // Words due for review today, most overdue first
  function dueItems(prog = loadProgress()) {
    const today = dayKey();
    return Object.values(prog.words)
      .filter(w => w.due <= today)
      .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.box - b.box))
      .slice(0, REVIEW_SIZE)
      .map(w => analyse(w.entry));
  }

  /* ---------- Personal bests: each pupil only ever races their own record ---------- */

  // Kept with the pupil's progress. "Goes" counts every word and question tried, right or wrong,
  // so effort counts as well as accuracy. Weeks start on Monday. Only the lists and activities
  // with a fixed id keep a best score (review and "Make a list" words change each time).
  const weekKey = (d = new Date()) => dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7));
  const loadBests = (prog = loadProgress()) => Object.assign({ weeks: {}, lists: {} }, prog.bests);
  const bestTitle = id => (LISTS[id] && LISTS[id].title) || (window.PopActivities && window.PopActivities.get(id) || {}).title || "";

  function tally(prog) {
    const b = loadBests(prog);
    const wk = weekKey();
    b.weeks[wk] = (b.weeks[wk] || 0) + 1;
    b.weeks = Object.fromEntries(Object.entries(b.weeks).sort().slice(-60));
    prog.bests = b;
  }
  function countGo() {
    const prog = loadProgress();
    tally(prog);
    saveProgress(prog);
  }

  // This week's goes, the best earlier week, and how many weeks in a row (this week counts once started)
  function weekStats(b) {
    const wk = weekKey();
    const thisWeek = b.weeks[wk] || 0;
    const bestWeek = Math.max(0, ...Object.entries(b.weeks).filter(([k]) => k !== wk).map(([, n]) => n));
    let run = 0;
    for (let k = thisWeek ? wk : addDays(wk, -7); b.weeks[k]; k = addDays(k, -7)) run++;
    return { thisWeek, bestWeek, run };
  }

  // Taken when a list starts, so the results screen can tell what this go has beaten
  function bestsSnapshot(list, full) {
    const b = loadBests();
    const scored = full && !!bestTitle(list.id);
    return Object.assign(weekStats(b), { scored, best: scored ? b.lists[list.id] || null : null });
  }

  // On the results screen: saves a new best score and returns what's worth celebrating
  function personalBests(s, firstGo, total) {
    if (s.preview) return [];
    const before = s.bestsBefore;
    if (!before) return [];
    const prog = loadProgress();
    const b = loadBests(prog);
    const now = weekStats(b);
    const notes = [];
    const old = before.best;
    if (before.scored) {
      if (!old) notes.push({ big: true, text: `First go: ${firstGo} right first time. That's your score to beat!` });
      else if (firstGo > old.best) notes.push({ big: true, text: `New personal best: ${firstGo} right first time! Your old best was ${old.best}.` });
      else if (firstGo === old.best) notes.push({ big: true, text: `You matched your best: ${firstGo} right first time!` });
      else notes.push({ text: `Your best here is ${old.best} right first time. Have another go to beat it!` });
      if (!old || firstGo > old.best) {
        b.lists[s.list.id] = { best: firstGo, of: total, day: dayKey() };
        prog.bests = b;
        saveProgress(prog);
      }
    }
    if (!before.bestWeek) notes.push({ text: `${plural(now.thisWeek, "go", "goes")} this week.` });
    else if (now.thisWeek > before.bestWeek && before.thisWeek <= before.bestWeek) notes.push({ big: true, text: `Your best week ever: ${plural(now.thisWeek, "go", "goes")}!` });
    else if (now.thisWeek > before.bestWeek) notes.push({ text: `Best week ever: ${plural(now.thisWeek, "go", "goes")} and counting!` });
    else notes.push({ text: `${plural(now.thisWeek, "go", "goes")} this week. ${before.bestWeek - now.thisWeek + 1} more to beat your best week!` });
    if (now.run >= 2 && now.run > before.run) notes.push({ big: true, text: `${now.run} weeks in a row! 🔥` });
    return notes;
  }
  const bestsHTML = notes => notes.length ? `
    <div class="bests${notes.some(n => n.big) ? " pop" : ""}">
      ${notes.map(n => `<p class="${n.big ? "pb-big" : ""}">${n.big ? "🏅 " : ""}${esc(n.text)}</p>`).join("")}
      <a class="linklike" href="#/bests">See my bests</a>
    </div>` : "";

  /* ---------- Rewards for all finished work: glow seeds, practice days and awards ---------- */

  // Kept with the pupil's bests: how many pieces of work they have finished, the days they practised
  // (the last 120) and each award with the day it was earned. Practice and placement checks earn nothing;
  // Counting Canopy and Sound Hopper pay their own seeds as the game goes.
  const AWARDS = [
    ...[1, 10, 25, 50, 100, 200].map(n => ({ id: `done-${n}`, icon: n === 1 ? "🌱" : "🏆", group: "done", n,
      title: () => (n === 1 ? "First piece of work" : `${n} pieces of work`),
      why: () => (n === 1 ? "for finishing a first piece of work on PopSpell" : `for finishing ${n} lists, activities and games`),
      test: (p, b) => (b.done || 0) >= n })),
    ...[5, 10, 20, 40].map(n => ({ id: `stars-${n}`, icon: "⭐", group: "stars", n,
      title: older => (older ? `${n} secure sounds` : `${n} sound stars`),
      why: () => `for spelling ${n} sounds right, again and again, on different days`,
      test: p => secureSounds(p).size >= n })),
    ...[2, 4, 8].map(n => ({ id: `weeks-${n}`, icon: "🔥", group: "weeks", n,
      title: () => `${n} weeks in a row`, why: () => `for practising every week for ${n} weeks`,
      test: (p, b) => bestRun(b) >= n })),
    ...[3, 5].map(n => ({ id: `days-${n}`, icon: "📅", group: "days", n,
      title: () => `${n === 3 ? "Three" : "Five"}-day week`, why: () => `for practising on ${n === 3 ? "three" : "five"} different days in one week`,
      test: (p, b) => maxDaysInWeek(b) >= n }))
  ];
  const awardById = id => AWARDS.find(a => a.id === id) || null;
  function bestRun(b) {
    let best = 0, run = 0, prev = null;
    Object.keys(b.weeks || {}).sort().forEach(k => {
      run = prev && addDays(prev, 7) === k ? run + 1 : 1;
      prev = k; best = Math.max(best, run);
    });
    return best;
  }
  function daysByWeek(b) {
    const weeks = {};
    (b.days || []).forEach(d => { const k = weekKey(new Date(`${d}T12:00:00`)); weeks[k] = (weeks[k] || 0) + 1; });
    return weeks;
  }
  const maxDaysInWeek = b => Math.max(0, ...Object.values(daysByWeek(b)));
  const daysThisWeek = b => daysByWeek(b)[weekKey()] || 0;
  // Records any award now earned, with today's date, and returns the new ones
  function newAwards(prog) {
    const b = loadBests(prog);
    b.awards = Object.assign({}, b.awards);
    const fresh = AWARDS.filter(a => !b.awards[a.id] && a.test(prog, b));
    fresh.forEach(a => { b.awards[a.id] = dayKey(); });
    prog.bests = b;
    return fresh;
  }
  // After a finished list, activity or game: one glow seed for finishing, one for 8 in 10 right first time,
  // one for a new personal best
  function rewardWork(s, firstGo, total, bestNotes) {
    if (s.preview || TRIAL_MODE || !s.results.length || isAssessment(s.list && s.list.id)) return null;
    // Counting Canopy and Sound Hopper pay their own seeds as the game goes
    const canopy = /^g-(canopy|hopper)-/.test(String((s.activity && s.activity.id) || ""));
    const newBest = bestNotes.some(n => /^New personal best/.test(n.text));
    const prog = loadProgress();
    const b = loadBests(prog);
    b.done = (b.done || 0) + 1;
    b.days = [...new Set((b.days || []).concat(dayKey()))].sort().slice(-120);
    const seeds = canopy ? 0 : 1 + (total && firstGo / total >= 0.8 ? 1 : 0) + (newBest ? 1 : 0);
    if (seeds) b.forest = FOREST.addSeeds(b.forest, `work-${dayKey().replace(/-/g, "")}`, seeds);
    prog.bests = b;
    const awards = newAwards(prog);
    saveProgress(prog);
    return { seeds, awards, days: daysThisWeek(prog.bests), goal: FOREST.nextGoal(prog.bests.forest) };
  }
  function rewardHTML(r) {
    if (!r) return "";
    const older = isOlder();
    const seedLine = !older && r.seeds ? `<p class="reward-seeds">✨ <b>+${r.seeds} glow ${r.seeds === 1 ? "seed" : "seeds"}</b> for Pip's Forest${
      r.goal ? (r.goal.need ? ` · ${r.goal.need} more to build the ${esc(r.goal.item.name.toLowerCase())}` : ` · you can build the ${esc(r.goal.item.name.toLowerCase())} now!`) : ""}
      <a class="linklike" href="#/forest">Visit my forest</a></p>` : "";
    const dayLine = r.days >= 2 ? `<p class="reward-days">📅 You've practised on ${r.days} days this week.</p>` : "";
    const awardLines = r.awards.map(a => `<p class="reward-award">${a.icon} <b>New award: ${esc(a.title(older))}!</b>
      <a class="linklike" href="#/award/${a.id}">See my certificate</a></p>`).join("");
    return seedLine || dayLine || awardLines ? `<div class="rewards${awardLines ? " pop" : ""}">${awardLines}${seedLine}${dayLine}</div>` : "";
  }
  // My bests: the awards earned, and the next one in each kind to aim for
  function awardsHTML(prog = loadProgress()) {
    const b = loadBests(prog), older = isOlder(), got = b.awards || {};
    const earned = AWARDS.filter(a => got[a.id]);
    const next = [...new Set(AWARDS.map(a => a.group))].map(g => AWARDS.find(a => a.group === g && !got[a.id])).filter(Boolean);
    const date = d => new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    return `<h2>My awards</h2>
      ${earned.length ? `<div class="award-grid">${earned.map(a => `<a class="award-card" href="#/award/${a.id}">
          <span class="award-icon" aria-hidden="true">${a.icon}</span><b>${esc(a.title(older))}</b><small>${esc(date(got[a.id]))} · certificate</small></a>`).join("")}</div>`
        : `<p>Finish a list, an activity or a game to earn your first award.</p>`}
      ${next.length ? `<h3 class="award-next-head">Up next</h3><div class="award-grid next">${next.map(a => `<div class="award-card locked">
          <span class="award-icon" aria-hidden="true">${a.icon}</span><b>${esc(a.title(older))}</b><small>${esc(a.why(older))}</small></div>`).join("")}</div>` : ""}`;
  }
  // A certificate to print: A4 landscape, with the pupil's name, the award and the day it was earned
  function showAward(id) {
    const a = awardById(id), b = loadBests(), day = (b.awards || {})[id], name = getPupil();
    if (!a || !day || !name) { history.replaceState(null, "", "#/bests"); return showBests(); }
    const older = isOlder();
    document.title = `${a.title(older)} · ${SITE.title}`;
    app.innerHTML = `<section class="panel award-page">
        <a class="back no-print" href="#/bests">← My bests</a>
        <div class="certificate${older ? " plain" : ""}">
          <img class="cert-logo" src="assets/brand/wordmark.png" alt="PopSpell" width="200" height="80">
          <p class="cert-small">This certificate is awarded to</p>
          <p class="cert-name">${esc(name)}</p>
          <p class="cert-icon" aria-hidden="true">${a.icon}</p>
          <p class="cert-title">${esc(a.title(older))}</p>
          <p class="cert-why">${esc(a.why(older))}</p>
          <p class="cert-date">${esc(new Date(`${day}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }))}</p>
          ${older ? "" : `<img class="cert-pip" src="assets/brand/pip-celebrate-small.webp" alt="" width="110" height="110">`}
        </div>
        <div class="row center no-print"><button class="btn primary" type="button" id="printCert">🖨️ Print my certificate</button>
          <a class="btn" href="#/bests">Back to my bests</a></div>
      </section>`;
    $("#printCert").onclick = () => window.print();
  }

  /* ---------- Play next: one button that picks the most useful next piece of work ----------
     In order: work the teacher set that the pupil hasn't finished today, review words that are due, then
     the next list on the sound journey from the pupil's starting place (their starting check, or the first
     list): the first one not yet done with 8 in 10 right first time, so a list comes back until it's secure.
     With a class that shows only set work, only set work and review words are offered. */
  const MASTERED = 0.8;
  const journeyIds = () => STAGES.flatMap(st => st.lists.map(l => l.id));
  const listSecure = (b, id) => { const s = b.lists[id]; return Boolean(s && s.of && s.best / s.of >= MASTERED); };
  function journeyNext(prog = loadProgress()) {
    const b = loadBests(prog), ids = journeyIds();
    const from = Math.max(0, ids.indexOf((b.place || {}).spelling));
    const id = ids.slice(from).find(x => LISTS[x] && !listSecure(b, x));
    return id ? LISTS[id] : null;
  }
  const stageOf = id => (STAGES.find(st => st.lists.some(l => l.id === id)) || {}).stage || "";
  function playNextHTML(prog, due, locked) {
    const card = (href, title, detail, extra = "") => `<a class="play-next${extra}" href="${href}" id="playNext">
      <span class="play-next-go" aria-hidden="true">▶</span><span class="play-next-text"><small>Play next</small><b>${esc(title)}</b><span>${esc(detail)}</span></span></a>`;
    if (due) return card("#/review", "Practise again", `${plural(due, "word", "words")} from before, so they stick`);
    if (locked || !STAGES.length) return "";
    const b = loadBests(prog);
    const started = Object.keys(b.lists).some(id => LISTS[id]) || (b.place && b.place.spelling);
    if (!started) return `<div class="play-next start" id="playNext"><span class="play-next-go" aria-hidden="true">▶</span>
        <span class="play-next-text"><small>New here?</small><b>Find my starting place</b><span>A few words to spell, so PopSpell knows where to start</span></span>
        <span class="play-next-acts"><a class="btn primary" href="#/check/spelling">Find my place</a>
          <a class="btn" href="#/list/${encodeURIComponent(journeyIds()[0])}">Start at the beginning</a></span></div>`;
    const next = journeyNext(prog);
    if (!next) return card("#/sounds", "You've done the whole journey!", "Keep your sounds sharp: practise any list again");
    const s = b.lists[next.id];
    return card(`#/list/${encodeURIComponent(next.id)}`, next.title,
      s ? `Have another go: beat your best of ${s.best} out of ${s.of}` : stageOf(next.id).replace(/\s*\(.*\)$/, ""));
  }
  // Once the work the teacher set has arrived: the first piece not finished today becomes Play next
  function playNextAssigned(lists) {
    const box = $("#playNext");
    if (!box || !lists.length) return;
    const b = loadBests(), today = dayKey();
    const idOf = l => decodeURIComponent(String(l.href).split("/").pop() || "");
    const next = lists.find(l => !(b.lists[idOf(l)] && b.lists[idOf(l)].day === today)) || null;
    if (!next || /review/.test(box.getAttribute("href") || "")) return;
    const card = document.createElement("a");
    card.className = "play-next set"; card.id = "playNext"; card.href = next.href;
    card.innerHTML = `<span class="play-next-go" aria-hidden="true">▶</span><span class="play-next-text"><small>Play next · set by your teacher</small><b>${esc(next.title)}</b><span>${plural(lists.length, "piece", "pieces")} of work set for you</span></span>`;
    box.replaceWith(card);
  }
  /* ---------- My maths: the numeracy activities as a journey, Early to Second level (Third for the older look) ----------
     In teaching order: level by level, and in each level in the order the Library lists them (number first,
     then money, time, measure, shape and data). It starts where the numbers starting check put the pupil, or
     at the beginning, and "Next in maths" is the first activity from there not yet done with 8 in 10 right
     first time, so an activity comes back until it's secure. */
  const MATHS_LEVEL_NAMES = ["Early", "First", "Second", "Third"];
  function mathsJourney() {
    const area = window.PopActivities && window.PopActivities.AREAS.find(a => a.id === "numeracy");
    const levels = MATHS_LEVEL_NAMES.slice(0, isOlder() ? 4 : 3);
    return area ? levels.flatMap(lv => area.activities.filter(a => a.level === lv)) : [];
  }
  function mathsNext(prog = loadProgress()) {
    const b = loadBests(prog), all = mathsJourney();
    const from = Math.max(0, all.findIndex(a => a.id === (b.place || {}).numbers));
    return all.slice(from).find(a => !listSecure(b, a.id)) || null;
  }
  const mathsStarted = b => mathsJourney().some(a => b.lists[a.id]) || Boolean((b.place || {}).numbers);
  // Curriculum for Excellence levels, with the school years they usually cover in Scotland and England
  const MATHS_YEARS = { Early: "P1 · Reception", First: "P2–P4 · Years 1–3", Second: "P5–P7 · Years 4–6", Third: "S1–S3 · Years 7–9" };
  const levelLabel = lv => `${lv} level`;
  let mathsLevel = null;
  function showMaths() {
    const name = getPupil(), all = mathsJourney();
    document.title = `${name ? `${name}'s maths` : "My maths"} · ${SITE.title}`;
    if (!all.length) { history.replaceState(null, "", "#/"); return showHome(); }
    const prog = loadProgress(), b = loadBests(prog), older = isOlder();
    const next = mathsNext(prog), started = mathsStarted(b);
    const levels = MATHS_LEVEL_NAMES.filter(lv => all.some(a => a.level === lv));
    if (!levels.includes(mathsLevel)) mathsLevel = (next || all[all.length - 1]).level;
    const card = !started ? `<div class="play-next start"><span class="play-next-go" aria-hidden="true">▶</span>
        <span class="play-next-text"><small>New to maths here?</small><b>Find my maths starting place</b><span>A few questions, so PopSpell knows where to start</span></span>
        <span class="play-next-acts"><a class="btn primary" href="#/check/numbers">Find my place</a>
          <a class="btn" href="#/activity/${encodeURIComponent(all[0].id)}">Start at the beginning</a></span></div>`
      : next ? `<a class="play-next" href="#/activity/${encodeURIComponent(next.id)}"><span class="play-next-go" aria-hidden="true">▶</span>
        <span class="play-next-text"><small>Next in maths</small><b>${esc(next.title)}</b><span>${b.lists[next.id]
          ? `Have another go: beat your best of ${b.lists[next.id].best} out of ${b.lists[next.id].of}` : `${esc(levelLabel(next.level))} (${esc(MATHS_YEARS[next.level])})`}</span></span></a>`
      : `<p class="place-found">⭐ You've made every maths activity here secure. Brilliant! Pick any one to keep it sharp.</p>`;
    app.innerHTML = `
      <section class="panel maths-page">
        <a class="back" href="#/">← Home</a>
        <div class="maths-top"><div class="page-head">${older ? "" : pipHTML("small", "hop", "", "think")}<h1>${name ? `${esc(name)}'s maths` : "My maths"}</h1></div>
        ${card}</div>
        <div class="block-tabs maths-tabs" role="group" aria-label="Level">${levels.map(lv => {
          const of = all.filter(a => a.level === lv), done = of.filter(a => listSecure(b, a.id)).length;
          return `<button type="button" class="block-tab${lv === mathsLevel ? " open" : ""}${done === of.length ? " done" : ""}" data-level="${lv}" aria-pressed="${lv === mathsLevel}">
            <b>${esc(levelLabel(lv))}</b> <small>${esc(MATHS_YEARS[lv])} · ${done} of ${of.length} ⭐</small></button>`;
        }).join("")}</div>
        <div class="maths-grid">${all.filter(a => a.level === mathsLevel).map(a => {
          const s = b.lists[a.id], secure = listSecure(b, a.id);
          return `<a class="maths-card${secure ? " secure" : s ? " tried" : ""}${next && next.id === a.id ? " next" : ""}" href="#/activity/${encodeURIComponent(a.id)}">
            <span class="mc-icon" aria-hidden="true">${secure ? "⭐" : esc(a.icon || "🔢")}</span><span class="mc-title">${esc(a.title)}</span>
            <small>${s ? `Best ${s.best} of ${s.of}` : next && next.id === a.id ? "Next" : ""}</small></a>`;
        }).join("")}</div>
        <p class="hint">An activity gets its ⭐ once you get 8 in 10 right first time.${older ? "" : ` Or play <a href="#/activity/g-canopy-run">Counting Canopy</a> with Pip.`}</p>
      </section>`;
    app.querySelectorAll("[data-level]").forEach(btn => { btn.onclick = () => { mathsLevel = btn.dataset.level; showMaths(); }; });
  }

  // Where a starting check put the pupil: the first list (or number activity) with a gap, in teaching order
  function savePlace(kind, results) {
    const gaps = checkGaps(results.map(r => ({ from: r.item.from, correct: r.correct })));
    const order = kind === "spelling" ? journeyIds() : numberOrder().map(a => a.id);
    const asked = results.map(r => r.item.from).filter(Boolean);
    // No gap: start after the last thing it asked about
    const place = gaps[0] || order[Math.min(order.length - 1, Math.max(...asked.map(id => order.indexOf(id)), 0) + 1)] || "";
    if (!place) return "";
    const prog = loadProgress(), b = loadBests(prog);
    b.place = Object.assign({}, b.place, { [kind]: place, day: dayKey() });
    prog.bests = b;
    saveProgress(prog);
    return place;
  }

  /* ---------- For parents and carers: what PopSpell is, and where to start for their child ----------
     On the first screen (no name saved, no class) and at #/parents. The child's school year picks the
     places to start: online practice, the home-school packs for that year, and the exam climbs from S4
     and Year 10. Everything listed is free and needs no sign-up. */
  const PARENT_YEARS = {
    scotland: ["P1", "P2", "P3", "P4", "P5", "P6", "P7", "S1", "S2", "S3", "S4", "S5", "S6"],
    england: ["Reception", "Year 1", "Year 2", "Year 3", "Year 4", "Year 5", "Year 6", "Year 7", "Year 8", "Year 9", "Year 10", "Year 11"]
  };
  const SC_HOME = { P1: "early", P2: "p2", P3: "p3", P4: "p4", P5: "p5", P6: "p6", P7: "p7", S1: "third", S2: "third", S3: "fourth", S4: "n5", S5: "higher", S6: "higher" };
  function parentPicks(nation, year) {
    const i = PARENT_YEARS[nation].indexOf(year);
    const sc = nation === "scotland";
    const packId = s => (sc ? `sc-${s}-${SC_HOME[year]}` : `en-${s}-${["reception", "y1", "y2", "y34", "y34", "y56", "y56", "ks3", "ks3", "ks3", "ks4", "ks4"][i]}`);
    const young = sc ? i <= 3 : i <= 3, middle = sc ? i >= 4 && i <= 9 : i >= 4 && i <= 9, exam = sc ? i >= 10 : i >= 10;
    const pick = (icon, title, text, href, action = "") => ({ icon, title, text, href, action });
    const out = [];
    if (young) out.push(pick("🗺️", "Pip's sound journey", "Spelling a sound at a time, in a Scottish or English accent, with Pip. Type your child's first name at the top of this page to start.", "", "name"),
      pick("🎮", "Pip's games", "Sound Hopper, Sound Switch and Counting Canopy: sounds and early number, with glow seeds to build Pip's Forest.", "#/activity/g-hopper-short"));
    if (middle) out.push(pick("✏️", "Spelling journey and word games", "The EA Literacy spelling stages block by block, then word games for older pupils. Type your child's first name at the top of this page to start.", "", "name"),
      pick("🎯", "Number games", "Make the Target, fraction pairs and the number line: calculating, fractions, decimals and percentages.", "#/activity/ng-target-second"));
    if (exam && sc) out.push(pick("📈", "SQA maths climb", "National 4 skills, National 5, Higher and Advanced Higher: a check, then always the next step, with marks like the exam.", "climb.html?course=sqa"),
      pick("📝", "SQA English climb", "National 5, Higher and Advanced Higher English: reading, the Scottish text and the critical essay, with marked answers.", "english-climb.html?course=sqa"));
    if (exam && !sc) out.push(pick("📈", "GCSE maths climb", "From grade 1 to grade 9: a quick check, then always the next step, with every answer set out like a mark scheme.", "climb.html"),
      pick("📝", "GCSE English climb", "English Language and Literature, grade 1 to 9: online questions, model answers and levels to mark against.", "english-climb.html"),
      pick("📚", "GCSE maths grade 1 to 3 course", "60 one-hour sessions for a tutor or a parent, with a pupil workbook and mock papers, to print.", "course.html"));
    out.push(pick("🏠", "Maths home-school pack", `A parent's guide, a plan and a tracker, then a session at a time for ${esc(year)}: what to do and say, your child's sheets and the answers.`, `#/home/${packId("maths")}`),
      pick("📖", "English home-school pack", `The same for ${sc ? "literacy and English" : "English"} in ${esc(year)}.`, `#/home/${packId("english")}`));
    if (exam) out.push(pick("🖨️", "Exam packs to print", "A whole stage of the climb as one printable pack: a plan to tick off, every sheet in order, answers at the back.", "pack.html"));
    return out;
  }
  function parentsHTML(standalone = false) {
    return `<section class="home-section for-parents" id="forParents">
      <p class="eyebrow">For parents and carers</p>
      <h2>Free English and maths practice, from first sounds to exam year</h2>
      <ul class="parent-points">
        <li><b>Sound by sound.</b> Children hear a word, split it into its sounds and spell it, and PopSpell shows exactly which sound to practise.</li>
        <li><b>Lessons, sheets, games and exam practice</b> for Scotland's Curriculum for Excellence and SQA courses, and England's national curriculum and GCSEs.</li>
        <li><b>Free, with no adverts and no sign-up.</b> Without a class, your child's progress stays on your device.</li>
      </ul>
      <h3>Where should my child start?</h3>
      <div class="lib-seg parent-nation" role="group" aria-label="Where you live">
        <button type="button" data-nation="scotland" aria-pressed="true"><span>Scotland</span></button>
        <button type="button" data-nation="england" aria-pressed="false"><span>England</span></button></div>
      <div class="parent-years" role="group" aria-label="Your child's school year"></div>
      <div class="parent-picks" aria-live="polite"><p class="hint">Choose your child's school year to see where to start.</p></div>
      <p class="hint">Working above or below their year group? Choose the year that matches their work. Their tutor or teacher uses PopSpell too? Type the class code they gave you at the top of this page.${standalone ? "" : ` <a href="#/parents">Open this on its own page</a>.`} <a href="about.html">How PopSpell teaches, and what it doesn't claim</a>.</p>
    </section>`;
  }
  function wireParents(root) {
    const box = root.querySelector("#forParents");
    if (!box) return;
    let nation = "scotland";
    try { nation = localStorage.getItem("popspell-parent-nation") || "scotland"; } catch { /* default */ }
    const draw = (year = "") => {
      box.querySelectorAll("[data-nation]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.nation === nation)));
      box.querySelector(".parent-years").innerHTML = PARENT_YEARS[nation].map(y => `<button type="button" class="btn small${y === year ? " primary" : ""}" data-year="${esc(y)}" aria-pressed="${y === year}">${esc(y)}</button>`).join("");
      box.querySelector(".parent-picks").innerHTML = year ? `<div class="parent-pick-grid">${parentPicks(nation, year).map(p => p.action === "name"
          ? `<button type="button" class="parent-pick" data-focus-name><span aria-hidden="true">${p.icon}</span><b>${esc(p.title)}</b><small>${p.text}</small></button>`
          : `<a class="parent-pick" href="${esc(p.href)}"><span aria-hidden="true">${p.icon}</span><b>${esc(p.title)}</b><small>${p.text}</small></a>`).join("")}</div>`
        : `<p class="hint">Choose your child's school year to see where to start.</p>`;
      box.querySelectorAll("[data-year]").forEach(b => { b.onclick = () => draw(b.dataset.year); });
      box.querySelectorAll("[data-focus-name]").forEach(b => { b.onclick = () => {
        const input = document.querySelector("#homePupil input");
        if (input) { input.scrollIntoView({ block: "center" }); input.focus(); } else location.hash = "#/";
      }; });
    };
    box.querySelectorAll("[data-nation]").forEach(b => { b.onclick = () => {
      nation = b.dataset.nation;
      try { localStorage.setItem("popspell-parent-nation", nation); } catch { /* not remembered */ }
      draw();
    }; });
    draw();
  }
  function showParents() {
    document.title = `For parents · ${SITE.title}`;
    app.innerHTML = `<section class="panel parents-page"><a class="back" href="#/">← PopSpell home</a>${parentsHTML(true)}</section>`;
    wireParents(app);
  }

  /* ---------- Little sounds ---------- */

  let audioCtx;
  function tones(freqs, dur) {
    if (!settings.sounds) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      let t = audioCtx.currentTime;
      for (const f of freqs) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.value = f;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + dur + 0.05);
        t += dur * 0.75;
      }
    } catch { /* no audio, no problem */ }
  }
  const chimeRight = () => tones([660, 880, 1320], 0.16);
  const chimeWrong = () => tones([330, 247], 0.18);

  /* ---------- Helpers ---------- */

  let timers = [];
  let stopKeys = null; // a word game's keyboard listener
  let phase = 0; // bumps on every screen change so old timers/speech callbacks do nothing
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  let stopDrive = null; // the phonics check's word watcher, while that screen is open
  // Pupils on a laptop often have no mouse and can't scroll, so an activity screen that would run
  // off the bottom of the window is shrunk to fit it. Phones scroll by touch, so they're left alone.
  // On a wide screen a story sits beside its question (see .with-story in style.css).
  const storySideBySide = () => matchMedia("(min-width: 900px) and (orientation: landscape)").matches;
  let fitFrame = 0;
  function fitToScreen() {
    cancelAnimationFrame(fitFrame);
    fitFrame = requestAnimationFrame(() => {
      const panel = app.querySelector(".panel.practice, .panel.start, .panel.summary, .panel.maths-page");
      if (!panel) return;
      panel.style.zoom = "";
      // Phones scroll by touch; a results table someone opened on purpose is left full size
      if (innerWidth < 700 || panel.querySelector(".summary-details[open]")) return;
      const room = innerHeight - (panel.getBoundingClientRect().top + scrollY) - 10;
      const height = panel.offsetHeight;
      if (height > room) panel.style.zoom = String(Math.max(0.6, Math.floor((room / height) * 100) / 100));
    });
  }
  new MutationObserver(fitToScreen).observe(app, { childList: true, subtree: true });
  app.addEventListener("toggle", fitToScreen, true); // a story opened or closed
  addEventListener("resize", fitToScreen);

  function newScreen() {
    timers.forEach(clearTimeout);
    timers = [];
    if (stopDrive) { stopDrive(); stopDrive = null; }
    if (stopKeys) { stopKeys(); stopKeys = null; }
    document.body.classList.remove("playing-game");
    if (synth) synth.cancel();
    stopRecorded();
    return ++phase;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Words from the "make a list" box or a shared link: split on new lines or commas
  function parseWords(text) {
    const seen = new Set();
    return String(text).split(/[\n,;]+/)
      .map(w => w.trim().replace(/\s+/g, ""))
      .filter(w => /^[A-Za-z][A-Za-z_-]*$/.test(w))
      .filter(w => { const key = analyse(w).spelling.toLowerCase(); return !seen.has(key) && seen.add(key); })
      .slice(0, 30);
  }

  const normalise = s => s.trim().toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, " ");
  const stars = n => "★".repeat(Math.max(0, n));
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  // The word with sound buttons: a dot under one-letter sounds, a line under
  // two- or three-letter sounds, and an arc joining a split digraph. A word kept whole is a
  // tricky word: it gets a heart instead, as buttons would point to the wrong sounds.
  function wordHTML(item, missed = new Set()) {
    // A long word kept whole (Years 3 to 6) has no heart: only tricky words do
    if (item.whole) return `<span class="g whole${TRICKY_WORDS.has(item.spelling.toLowerCase()) ? " heart" : ""}">${esc(item.spelling)}</span>`;
    const g = ch => `<span class="g ${ch.split ? "sv" : ch.text.length > 1 ? "multi" : "single"}${missed.has(ch.g) ? " missed" : ""}" data-g="${ch.g}">${esc(ch.text)}</span>`;
    let html = "";
    for (let k = 0; k < item.chunks.length; k++) {
      const ch = item.chunks[k];
      if (ch.split === "start" && item.chunks[k + 2]?.split === "end") {
        html += `<span class="split${missed.has(ch.g) ? " missed" : ""}">${g(ch)}${g(item.chunks[k + 1])}${g(item.chunks[k + 2])}</span>`;
        k += 2;
      } else {
        html += g(ch);
      }
    }
    return html;
  }

  /* ---------- Router ---------- */

  const PUPIL_IDLE_MS = 15 * 60 * 1000;
  let lastPupilActivity = Date.now();
  let pupilRestoreDone = !CLASS;
  let pupilLocking = false;
  let allowNameEntry = false;
  const tabletTiles = () => {
    try { return JSON.parse(localStorage.getItem(TABLET_KEY) || "{}")[CLASS?.id] || []; } catch { return []; }
  };
  const tabletGateActive = () => !!(CLASS && !pupilIdentity && !getPupil() && !allowNameEntry && tabletTiles().length);
  function lockPupil() {
    if (pupilLocking) return;
    const wasPin = !!pupilIdentity;
    pupilLocking = true;
    leaveSession(session);
    pupilIdentity = null;
    syncedFor = null;
    setPupil("");
    updateReporting();
    try { sessionStorage.removeItem(SESSION_PUPIL_KEY); sessionStorage.removeItem(SESSION_ACTIVITY_KEY); } catch { /* private mode */ }
    pupilLocking = false;
    applyLook();
    if (wasPin) {
      cloud?.signOut().catch(() => location.reload());
      return;
    }
    if (tabletTiles().length) {
      allowNameEntry = false;
      showPupilGate();
    } else {
      history.replaceState(null, "", "#/");
      showHome();
    }
  }
  for (const event of ["pointerdown", "keydown"]) window.addEventListener(event, e => {
    if (!pupilIdentity || /^#\/(teacher|make)/.test(location.hash)) return;
    if (Date.now() - lastPupilActivity > PUPIL_IDLE_MS) {
      e.preventDefault();
      e.stopImmediatePropagation();
      lockPupil();
    } else {
      lastPupilActivity = Date.now();
      try { sessionStorage.setItem(SESSION_ACTIVITY_KEY, String(lastPupilActivity)); } catch { /* private mode */ }
    }
  }, true);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && pupilIdentity && Date.now() - lastPupilActivity > PUPIL_IDLE_MS) lockPupil();
  });

  function showPupilGate() {
    document.title = `Pupil sign in · ${SITE.title}`;
    const tiles = tabletTiles();
    app.innerHTML = `<section class="panel start pupil-login"><h1>Who's practising?</h1>
      ${CLASS ? `<p class="class-name">${esc(CLASS.name)}${CLASS.teacherName ? ` · ${esc(CLASS.teacherName)}` : ""}</p>` : ""}
      ${!pupilRestoreDone ? `<p role="status">Getting your tablet ready…</p>` : tiles.length
        ? `<p>Tap your name, then enter your four-digit PIN.</p><div class="pupil-tiles">${tiles.map(t =>
          `<a class="btn pupil-tile" href="#/p/${encodeURIComponent(t.code)}">${esc(t.name)}</a>`).join("")}</div>`
        : `<p>Type your first name on the home screen to see your work.</p>`}
      <div class="row center" style="margin-top:1rem">
        <button type="button" class="btn small" id="gateTypeName">Type my name instead</button>
        ${CLASS ? `<button type="button" class="btn small" id="gateLeaveClass">Leave this class</button>` : ""}
      </div></section>`;
    if ($("#gateTypeName")) $("#gateTypeName").onclick = () => { allowNameEntry = true; showHome(); };
    if ($("#gateLeaveClass")) $("#gateLeaveClass").onclick = () => {
      allowNameEntry = false;
      pupilIdentity = null;
      saveClass(null);
      if (!reloadForAccent()) showHome();
    };
  }

  async function showPupilLogin(code, then) {
    code = String(code || "").toUpperCase();
    if (!/^[A-Z2-9]{10}$/.test(code)) { showHome(); return; }
    if (pupilIdentity?.code === code) {
      history.replaceState(null, "", then);
      route();
      return;
    }
    document.title = `Enter your PIN · ${SITE.title}`;
    app.innerHTML = `<section class="panel start pupil-login"><h1>Enter your four-digit PIN</h1>
      <p>Tap the PIN you chose with your teacher.</p>
      <form id="pupilPinForm"><label class="field">Four-digit PIN
        <input name="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required autofocus></label>
        <button class="btn primary" type="submit">Open my work</button><p class="hint" id="pupilPinHint" role="status"></p></form>
      <a class="btn small" href="#/">Choose another name</a></section>`;
    const form = $("#pupilPinForm");
    form.onsubmit = async e => {
      e.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      $("#pupilPinHint").textContent = "Checking…";
      try {
        const api = await window.PopCloudReady;
        if (!api) throw new Error("PopSpell needs the internet to sign in. Try again when connected.");
        const identity = await api.pupilLogin(code, form.elements.pin.value);
        cloud = api;
        pupilIdentity = identity;
        lastPupilActivity = Date.now();
        try { sessionStorage.setItem(SESSION_PUPIL_KEY, code); sessionStorage.setItem(SESSION_ACTIVITY_KEY, String(lastPupilActivity)); } catch { /* private mode */ }
        saveClass(identity.classInfo);
        await syncLook(identity.pupil, api);
        history.replaceState(null, "", then);
        if (!reloadForAccent()) route();
      } catch (err) {
        if (!form.isConnected) return;
        form.elements.pin.value = "";
        $("#pupilPinHint").textContent = err.message?.includes("internet") ? err.message : "That PIN didn't work. Try again or ask your teacher to reset it.";
        button.disabled = false;
        form.elements.pin.focus();
      }
    };
    form.elements.pin.focus();
  }

  async function installPupilTablet(encoded) {
    app.innerHTML = `<section class="panel start"><h1>Setting up this tablet…</h1></section>`;
    try {
      const setup = JSON.parse(decodeURIComponent(encoded));
      if (!/^[A-Z0-9]{4,12}$/.test(setup.classId) || !Array.isArray(setup.tiles) || setup.tiles.length > 100
        || !setup.tiles.length || !setup.tiles.every(t => typeof t.name === "string" && t.name.length <= 40 && /^[A-Z2-9]{10}$/.test(t.code)))
        throw new Error("That setup link is incomplete. Ask your teacher for a fresh one.");
      const api = await window.PopCloudReady;
      const info = await api?.classInfo(setup.classId);
      if (!info) throw new Error("This tablet needs the internet for its first setup. Try again when connected.");
      const saved = JSON.parse(localStorage.getItem(TABLET_KEY) || "{}");
      saved[info.id] = setup.tiles.map(t => ({ name: t.name, code: t.code }));
      localStorage.setItem(TABLET_KEY, JSON.stringify(saved));
      pupilIdentity = null;
      setPupil("");
      allowNameEntry = false;
      saveClass(info);
      pupilRestoreDone = true;
      history.replaceState(null, "", "#/");
      if (!reloadForAccent()) showPupilGate();
    } catch (err) {
      app.innerHTML = `<section class="panel start"><h1>Tablet setup didn't work</h1><p>${esc(err.message || "Try a new link from your teacher.")}</p><a class="btn" href="#/">Home</a></section>`;
    }
  }

  function route() {
    // A newer PopSpell is out and nothing is part-way through: load it instead of the next page.
    // (If a list was left part-way, its results are saved first and the update waits for the next move.)
    if (updateReady && !busy()) { location.reload(); return; }
    newScreen();
    leaveSession(session); // left part-way through a list
    session = null;
    const hash = location.hash.replace(/^#/, "") || "/";
    const [path, query = ""] = hash.split("?");
    const parts = path.split("/").filter(Boolean);
    const params = new URLSearchParams(query);
    previewMode = TRIAL_MODE || params.get("preview") === "1";
    applyLook();

    // A quick trial stays on the one piece of work the teacher chose, and ends when it's finished
    if (TRIAL_MODE) {
      if (!trial || !trial.name || !trial.ownerUid || !/^#\//.test(trial.href || "")) {
        app.innerHTML = `<section class="panel start"><h1>This trial has finished</h1><p>Please hand the device back to your teacher.</p>
          <a class="btn primary" href="${esc(location.pathname)}#/teacher/trials">Teacher: sign in to see the result</a></section>`;
        return;
      }
      const plain = h => { try { return decodeURIComponent(h); } catch { return h; } };
      if (plain(`#${hash}`) !== plain(trial.href)) {
        history.replaceState(null, "", trial.href);
        if (plain(location.hash) !== plain(`#${hash}`)) { route(); return; }
      }
    }

    const then = { assess: "#/assess", phonics: "#/phonics" }[params.get("then")] || "#/";
    if (parts[0] === "p") { showPupilLogin(decodeURIComponent(parts[1] || ""), then); return; }
    if (parts[0] === "tablet") { installPupilTablet(parts[1] || ""); return; }
    if (tabletGateActive() && !(previewMode && teacherUnlocked()) && !["join", "teacher", "make"].includes(parts[0])) {
      showPupilGate(); return;
    }

    const activity = parts[0] === "activity" && window.PopActivities ? window.PopActivities.get(decodeURIComponent(parts[1] || "")) : null;
    if (parts[0] === "list" && LISTS[parts[1]]) showStart(LISTS[parts[1]]);
    else if (activity) showActivityStart(activity);
    else if (parts[0] === "custom" && parseWords(params.get("words") || "").length) {
      showStart(prepare({
        title: params.get("title") || "My spelling list",
        words: parseWords(params.get("words"))
      }, { stage: "Your teacher's list", accent: "#0f766e" }));
    }
    // A class link (#/join/CODE or #/join/CODE?pupil=Ava) puts this device in the class; personal links use #/p/CODE.
    else if (parts[0] === "join") {
      // The Class page's Start lesson button adds start=1: go straight to the first work set, once, in this tab
      if (params.get("start") === "1") { try { sessionStorage.setItem(START_LESSON_KEY, "1"); } catch { /* private mode */ } }
      // The Class page's Fill time button adds play=ID: go straight into that game for this pupil
      const play = window.PopActivities && params.get("play") ? window.PopActivities.get(params.get("play")) : null;
      joinClass(decodeURIComponent(parts[1] || ""), null, cleanName(params.get("pupil") || ""), play ? `#/activity/${encodeURIComponent(play.id)}` : then);
    }
    else if (parts[0] === "assess") showQuest();
    else if (parts[0] === "phonics") showPhonicsLive();
    else if (parts[0] === "teacher") showTeacherArea(decodeURIComponent(parts[1] || ""));
    else if (parts[0] === "home") showHomePacks(decodeURIComponent(parts[1] || ""));
    else if (parts[0] === "make" && teacherUnlocked()) showMake();
    else if (parts[0] === "make") { history.replaceState(null, "", "#/"); showHome(); } // locked: back to the lists
    else if (parts[0] === "sounds") showSounds();
    else if (parts[0] === "bests") showBests();
    else if (parts[0] === "parents") showParents();
    else if (parts[0] === "grownup") showGrownUp();
    else if (parts[0] === "maths") showMaths();
    else if (parts[0] === "award") showAward(decodeURIComponent(parts[1] || ""));
    else if (parts[0] === "forest") showForest();
    else if (parts[0] === "stories") showStories();
    else if (parts[0] === "check" && CHECKS[parts[1]] && (parts[1] === "spelling" || window.PopActivities)) showCheckStart(parts[1]);
    else if (parts[0] === "review" && dueItems().length) showStart(reviewList());
    else if (parts[0] === "sound" && soundList(decodeURIComponent(parts[1] || ""))) showStart(soundList(decodeURIComponent(parts[1])));
    else showHome();
    window.scrollTo(0, 0);
  }

  // A class link (#/join/K7P2QX) or a typed code puts this device in that teacher's class
  async function joinClass(code, onDone, pupil = "", then = "#/") {
    const my = phase;
    if (!onDone) app.innerHTML = `<section class="panel start"><h1>Joining the class…</h1></section>`;
    const api = await window.PopCloudReady;
    const info = api ? await api.classInfo(code).catch(() => null) : null;
    if (my !== phase && !onDone) return;
    if (!info) {
      if (onDone) return onDone(false);
      app.innerHTML = `<section class="panel start"><h1>Hmm, that class code didn't work</h1>
        <p>Please check the code with your teacher.</p><a class="btn primary" href="#/">Go to the lists</a></section>`;
      return;
    }
    cloud = api;
    pupilIdentity = null;
    saveClass(info);
    if (pupil) { setPupil(pupil); try { sessionStorage.setItem(PUPIL_TAB_KEY, "1"); } catch { /* private mode */ } applyTeacherMode(); }
    updateReporting();
    if (getPupil()) await syncLook(getPupil(), api);
    justJoined = true;
    if (!onDone) history.replaceState(null, "", then);
    if (reloadForAccent()) return; // the class uses the other accent
    if (onDone) return onDone(true);
    if (then === "#/assess") showQuest(); else if (then === "#/phonics") showPhonicsLive();
    else if (then.startsWith("#/activity/")) route(); // a game from the Class page's Fill time
    else showHome();
  }

  /* ---------- Phonics check practice, marked live: the word the teacher has put on screen ---------- */

  // The child reads each word aloud to their teacher (on a video call or beside them), who marks it
  // on the teacher's screen and moves on. Made-up words come with an alien, as in England's check.
  async function showPhonicsLive() {
    const my = newScreen();
    document.title = `Reading with my teacher · ${SITE.title}`;
    const pupil = getPupil();
    const frame = inner => { app.innerHTML = `<section class="panel practice phonics-live">${inner}</section>`; };
    if (!CLASS || !pupil) return frame(`<h1>Reading with my teacher</h1><p>Ask your teacher for your phonics check link.</p><a class="btn primary" href="#/">Home</a>`);
    frame(`<p class="hint">Getting ready…</p>`);
    const api = await window.PopCloudReady;
    if (my !== phase) return;
    if (!api || !api.watchDrive) return frame(`<h1>Reading with my teacher</h1><p>This needs the internet. Check you're online, then try again.</p>`);
    const show = state => {
      if (my !== phase) return;
      if (!state) return frame(`<div class="quest-pip">${pipHTML("small", "bob", "", "listen")}</div><h1>Reading with my teacher</h1>
        <p class="phase">Waiting for your teacher…</p><p class="hint">Read each word aloud. Some are made-up alien names!</p>`);
      frame(`<div class="progress"><span>Word ${state.n} of ${state.total}</span><span>Section ${state.section}</span></div>
        ${state.alien ? `<div class="phonics-alien" aria-hidden="true">👽</div><p class="hint">An alien's name: sound it out.</p>` : `<p class="hint">Read the word aloud.</p>`}
        <div class="phonics-word" lang="en-GB">${esc(state.word)}</div>`);
    };
    const stop = await api.watchDrive(CLASS.id, pupil, (state, err) => {
      if (err) return frame(`<h1>Reading with my teacher</h1><p>We lost the connection. Refresh the page to carry on.</p>`);
      show(state);
    });
    if (my !== phase) return stop();
    stopDrive = stop;
  }
  let justJoined = false;

  // Today's review: words from any list that are due to come back
  const reviewList = () => ({
    id: "review", title: "Review", stage: "Words to practise again", accent: "#0f766e",
    tip: "These words are from earlier lessons. Let's see if you remember them!",
    items: dueItems(), checks: [], focusSet: new Set()
  });

  // Practise one sound: the pupil's own words with it first, then others from the lists
  function soundList(tok) {
    if (!tok || !SOUND_ORDER.includes(tok)) return null;
    const mine = new Set((loadProgress().sounds[tok] || {}).words || []);
    const seen = new Set();
    const all = [];
    STAGES.forEach(st => st.lists.forEach(l => LISTS[l.id].items.forEach(it => {
      const key = it.spelling.toLowerCase();
      if (!it.whole && it.tokens.includes(tok) && !seen.has(key)) { seen.add(key); all.push(it); }
    })));
    const pick = all.filter(it => mine.has(it.spelling.toLowerCase())).concat(shuffle(all.filter(it => !mine.has(it.spelling.toLowerCase()))));
    const home = Object.values(LISTS).find(l => l.focusSet.has(tok));
    return {
      id: `sound-${tok}`, title: `Practise ${label(tok)}`, stage: "My sounds", accent: home?.accent || "#0f766e",
      tip: home?.tip || "", items: pick.slice(0, REVIEW_SIZE), checks: [], focusSet: new Set([tok])
    };
  }

  // Every grapheme used in the lists, in teaching order
  const SOUND_ORDER = (() => {
    const seen = [];
    STAGES.forEach(st => st.lists.forEach(l => LISTS[l.id].items.forEach(it => {
      if (!it.whole) it.tokens.forEach(t => { if (!seen.includes(t)) seen.push(t); });
    })));
    return seen;
  })();

  // "What's your name?" or "Spelling as Ava · Switch pupil" — the name is remembered on this device
  function mountPupil(box, { onChange, onEnter, lead = "Spelling as" } = {}) {
    const name = getPupil();
    // lead "" (the home page, which already greets them by name) leaves just "Switch pupil" or "Not Ava?"
    // Said plainly to the child, where they type their name: who will see it (the Children's Code asks for this)
    const who = REPORTING || CLASS ? "Your teacher sees your name and how you get on." : "Your name stays on this device.";
    box.innerHTML = name
      ? `<p>${lead ? `${esc(lead)} <b>${esc(name)}</b> · ` : ""}<button type="button" class="linklike not-me">${CLASS ? "Switch pupil" : `Not ${esc(name)}?`}</button></p>
         ${REPORTING || CLASS ? `<p class="hint watched"><span aria-hidden="true">👀</span> ${who}</p>` : ""}`
      : `<label class="field pupil-field">What's your name?
           <input class="pupil-name" maxlength="30" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="First name">
         </label>
         <p class="hint watched">${who} Just your first name is fine.</p>
         <p class="hint pupil-hint"></p>`;
    if (name) {
      box.querySelector(".not-me").onclick = () => {
        if (pupilIdentity) { lockPupil(); return; }
        syncedFor = null;
        setPupil("");
        applyLook();
        if (onChange) onChange();
        else { mountPupil(box, { onChange, onEnter, lead }); box.querySelector(".pupil-name")?.focus(); }
      };
    } else {
      box.querySelector(".pupil-name").onkeydown = e => { if (e.key === "Enter" && onEnter) onEnter(); };
    }
  }

  // Saves the typed name; false (with a nudge) if there isn't one yet
  function takePupilName(box) {
    if (getPupil()) return true;
    const input = box.querySelector(".pupil-name");
    if (!input) { if (tabletGateActive()) showPupilGate(); return false; }
    const name = cleanName(input.value);
    if (!name) {
      box.querySelector(".pupil-hint").textContent = REPORTING || CLASS
        ? "Type your name first, so your teacher can see how you did."
        : "Type your name first, so your stars and sounds are saved.";
      input.focus();
      return false;
    }
    setPupil(name);
    return true;
  }
  // The teacher area's scripts (the <template id="teacherScripts"> in index.html) load the first time
  // it's opened, one after another, so pupils' devices never download them
  let teacherLoading = null;
  function loadTeacher() {
    if (window.PopTeacher) return Promise.resolve();
    const tpl = document.getElementById("teacherScripts");
    const srcs = tpl ? [...tpl.content.querySelectorAll("script[src]")].map(s => s.getAttribute("src")) : [];
    teacherLoading = teacherLoading || srcs.reduce((done, src) => done.then(() => new Promise((ok, bad) => {
      const el = document.createElement("script");
      el.src = src;
      el.onload = ok;
      el.onerror = () => bad(new Error(src));
      document.body.append(el);
    })), Promise.resolve()).catch(e => { teacherLoading = null; throw e; });
    return teacherLoading;
  }
  // Home-school packs (home-packs.js): print-only courses for parents, made from the teacher area's lessons and sheets
  function showHomePacks(id) {
    const go = () => { if (location.hash.startsWith("#/home")) window.PopHome.show(app, id); };
    if (window.PopHome) return go();
    app.innerHTML = `<section class="panel"><p class="hint" role="status">Opening the home-school packs…</p></section>`;
    loadTeacher().then(go).catch(() => { app.innerHTML = `<section class="panel"><p>The packs couldn't load. Check the connection and <button class="btn small" type="button" id="homeRetry">try again</button>.</p></section>`;
      $("#homeRetry").onclick = () => showHomePacks(id); });
  }
  function showTeacherArea(tab) {
    if (window.PopTeacher) return window.PopTeacher.show(app, tab);
    app.innerHTML = `<section class="panel"><p class="hint" role="status">Opening the teacher area…</p></section>`;
    loadTeacher().then(() => { if (location.hash.startsWith("#/teacher")) window.PopTeacher.show(app, tab); })
      .catch(() => { app.innerHTML = `<section class="panel"><p>The teacher area couldn't load. Check the connection and <button class="btn small" type="button" id="teacherRetry">try again</button>.</p></section>`;
        $("#teacherRetry").onclick = () => showTeacherArea(tab); });
  }

  // Offline: the service worker (sw.js) keeps the app's files, so practice works with no connection
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    navigator.serviceWorker.register("sw.js").catch(() => { /* not available: the app still works online */ });
  }

  window.addEventListener("hashchange", route);
  window.addEventListener("pagehide", () => leaveSession(session));

  /* ---------- Updates: tablets left open pick up a new version by themselves ---------- */

  // The build this page loaded (written into index.html by tools/build.mjs from every file's
  // fingerprint, so any change to any file counts); the test pages have none, so they never check
  const LOADED_VERSION = (document.querySelector('meta[name="popspell-build"]') || {}).content || "";
  let updateReady = false;
  const inTeacherArea = () => /^#\/(teacher|make)/.test(location.hash);
  const busy = () => !!(session && !session.ended);
  // Pupils' pages update at their next move between pages (see route) or when the tablet wakes,
  // never in the middle of a list, game or story. Teachers get a Refresh button instead.
  function offerUpdate() {
    if (inTeacherArea()) {
      if ($("#updateBar")) return;
      const bar = document.createElement("div");
      bar.id = "updateBar";
      bar.className = "update-bar";
      bar.setAttribute("role", "status");
      bar.innerHTML = `✨ PopSpell has been updated. <button type="button" class="btn small primary">Refresh</button>`;
      bar.querySelector("button").onclick = () => location.reload();
      document.body.append(bar);
    } else if (document.hidden && !busy()) location.reload();
  }
  async function checkForUpdate() {
    if (!LOADED_VERSION || updateReady || !navigator.onLine) return;
    try {
      const html = await (await fetch(`./?version=${Date.now()}`, { cache: "no-store" })).text();
      const live = (html.match(/<meta name="popspell-build" content="([\w.-]+)"/) || [])[1];
      if (live && live !== LOADED_VERSION) { updateReady = true; offerUpdate(); }
    } catch { /* offline: try again next time */ }
  }
  if (LOADED_VERSION) {
    setTimeout(checkForUpdate, 30e3);
    setInterval(checkForUpdate, 5 * 60e3);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) return;
      if (updateReady && !busy() && !inTeacherArea()) location.reload();
      else checkForUpdate();
    });
  }

  /* ---------- Home ---------- */

  /* ---------- Home: Pip's welcome, today's work, the sound journey and more to explore ---------- */

  // Pip, the PopSpell mascot (art in assets/brand). pose is the picture: mascot (welcome), hop
  // (on the journey), listen (before starting), think (checks, sounds, stories) or celebrate
  // (results, bests). mood is the animation: bob, hop or cheer.
  const pipHTML = (size, mood = "bob", says = "", pose = "mascot") => `
    <div class="pip-wrap pip-${size}">
      <img class="pip ${mood}" src="assets/brand/pip-${pose}${size === "small" ? "-small" : ""}.webp" alt="Pip" width="${size === "small" ? 80 : 180}" height="${size === "small" ? 80 : 180}">
      ${says ? `<p class="speech" aria-live="polite">${says}</p>` : ""}
    </div>`;

  // Pip says what's in his speech bubble whenever it appears or changes, and tapping Pip (or the
  // bubble) says it again, so children who can't read yet know what he's saying. Fixed lines are
  // Eponine recordings: keep in step with PIP_LINES in tools/make_audio.py. A child's name is left
  // out of the recording ("Hi Ava! …" plays "Hi! …"); anything else uses the device voice.
  const START_LINE = "Ready? Press the big button to start!";
  // The older look's home line (no mascot, so no journey with Pip)
  const PRACTISE_LINE = "Pick a stage to practise, or carry on with your teacher's work.";
  const dueLine = n => `You've got ${plural(n, "word", "words")} to practise again. Let's go!`;
  const setLine = n => `Your teacher has set you ${plural(n, "thing", "things")} for today. ${n === 1 ? "It's" : "They're"} just below!`;
  let pipKeys = null; // built on first use, once QUEST exists
  function pipKeyFor(text) {
    if (!pipKeys) {
      pipKeys = new Map([["Hi! I'm Pip. What's your name?", "pip-name"], ["Pick a stop on our journey. I'll hop along with you!", "pip-journey"],
        [PRACTISE_LINE, "pip-practise"],
        ["Hi! Will you help me visit my five islands?", "pip-quest"], ["We did it! Thank you for helping me!", "pip-quest-done"], [START_LINE, "pip-start"]]);
      for (let n = 1; n <= 12; n++) { pipKeys.set(dueLine(n), `pip-due-${n}`); pipKeys.set(setLine(n), `pip-set-${n}`); }
      QUEST.forEach(isl => pipKeys.set(isl.intro, `pip-island-${isl.key}`));
    }
    return pipKeys.get(text) || pipKeys.get(text.replace(/^Hi [^!]{1,40}! /, "Hi! "));
  }
  const { forSpeech, speakable } = window.PopSpeech; // shared with tools/activity_lines.mjs
  function sayPip(text) {
    const key = pipKeyFor(text);
    return key ? sayPhrase([key, forSpeech(text)]) : sayLine(forSpeech(text));
  }
  const bubbleText = el => el.textContent.replace(/\s+/g, " ").trim();
  let pipSaid = "";
  new MutationObserver(() => {
    const bubble = app.querySelector(".speech");
    const text = bubble ? bubbleText(bubble) : "";
    if (!text) { pipSaid = ""; return; }
    if (text !== pipSaid) { pipSaid = text; later(() => sayPip(text), 300); }
  }).observe(app, { childList: true, subtree: true, characterData: true });
  app.addEventListener("click", e => {
    const wrap = e.target.closest(".pip-wrap");
    const bubble = wrap && wrap.querySelector(".speech");
    if (bubble) sayPip(bubbleText(bubble));
  });

  let homeStage = null; // the journey stop being looked at (this visit)
  let homeBlock = null; // the EA block being looked at in that stop (0: more practice)
  let homeArea = "games"; // the "More to explore" tab
  const stageDone = (stage, b) => stage.lists.filter(l => b.lists[l.id]).length;
  // The child's current stop: the first stage they haven't finished every list of
  const currentStage = b => Math.max(0, STAGES.findIndex(st => stageDone(st, b) < st.lists.length));

  function exploreAreas() {
    const A = window.PopActivities;
    // Short tab names, so the tabs fit on a phone
    const SHORT = { games: "Games", "word-games": "Word games", "number-games": "Number games", writing: "Writing", reading: "Reading", listening: "Listening", numeracy: "Numbers" };
    // The older look has no mascot, so its games are the word games; the younger look keeps Pip's games
    // (a teacher can still set a word game for a P5 to P7 pupil)
    const areas = A ? A.AREAS.filter(a => a.id !== "stories" && !a.assignedOnly && (a.id === "games" ? !isOlder() : a.older ? isOlder() || a.allLooks : true)).map(a => ({ id: a.id, icon: a.icon, title: SHORT[a.id] || a.title.replace(/:.*$/, ""), colour: a.colour, items: a.activities })) : [];
    areas.push({ id: "checks", icon: "🧭", title: "Checks", colour: "#0f766e",
      items: Object.entries(CHECKS).filter(([k]) => k === "spelling" || A).map(([k, c]) => ({ id: `check:${k}`, href: `#/check/${k}`, title: c.title.replace("Starting check: ", ""), icon: c.icon, level: "About 10 minutes", colour: c.accent })) });
    return areas;
  }
  const activityCard = (a, colour) => `
    <a class="list-card tile-card" href="${a.href || `#/activity/${encodeURIComponent(a.id)}`}" style="--accent:${esc(a.colour || colour)}">
      <span class="lc-icon" aria-hidden="true">${a.icon}</span>
      <span class="lc-title">${esc(a.title)}</span>
      <span class="lc-count">${esc(a.level === "Senior" ? "Senior phase" : a.level)}${a.level && !/level|minutes|Senior/i.test(a.level) ? " level" : ""}</span>
    </a>`;
  // Big areas (numbers has dozens) are shown in groups by curriculum organiser
  function exploreGrid(area) {
    if (area.items.length <= 12) return `<div class="grid">${area.items.map(a => activityCard(a, area.colour)).join("")}</div>`;
    const groups = {};
    area.items.forEach(a => { const g = (a.organiser || "More").replace(/^(Numeracy|Mathematics|Literacy) · /, ""); (groups[g] = groups[g] || []).push(a); });
    return Object.entries(groups).map(([g, items]) => `<h3 class="explore-group">${esc(g)}</h3>
      <div class="grid">${items.map(a => activityCard(a, area.colour)).join("")}</div>`).join("");
  }

  function drawJourney(b) {
    const box = $("#journey");
    if (!box) return;
    const here = currentStage(b);
    if (homeStage === null) homeStage = here;
    // An EA stage is shown a block at a time, as on Sara's sheets: the first block with a list still to do
    const open = STAGES[homeStage];
    const blocks = [...new Set(open.lists.map(l => l.block || 0))];
    const blockDone = k => open.lists.filter(l => (l.block || 0) === k).every(l => b.lists[l.id]);
    if (homeBlock === null || !blocks.includes(homeBlock)) homeBlock = blocks.find(k => !blockDone(k)) ?? blocks[0];
    const shown = blocks.length > 1 ? open.lists.filter(l => (l.block || 0) === homeBlock) : open.lists;
    box.innerHTML = `
      <ol class="journey-map">${STAGES.map((st, i) => {
        const done = stageDone(st, b);
        return `<li class="stop${i === homeStage ? " open" : ""}${done === st.lists.length ? " finished" : ""}" style="--accent:${esc(st.colour)}">
          ${i === here ? `<img class="stop-pip hop" src="assets/brand/pip-hop-small.webp" alt="" width="44" height="44">` : ""}
          <button type="button" class="stop-btn" data-stage="${i}" aria-expanded="${i === homeStage}">
            <span class="stop-num">${done === st.lists.length ? "★" : i + 1}</span>
            <span class="stop-name">${esc(st.stage.replace(/^(EA )?Stages? [\d-]+ · /, "").replace(/\s*\(.*\)$/, ""))}</span>
            <span class="stop-count">${done} of ${st.lists.length} done</span>
          </button></li>`;
      }).join("")}</ol>
      <div class="stop-lists" style="--accent:${esc(STAGES[homeStage].colour)}">
        <h3>${esc(STAGES[homeStage].stage)}</h3>
        ${blocks.length > 1 ? `<div class="block-tabs${blocks.length > 12 ? " many" : ""}">${blocks.length > 12 ? `<span class="block-label">Block</span>` : ""}${blocks.map(k => `<button type="button" class="block-tab${k === homeBlock ? " open" : ""}${blockDone(k) ? " done" : ""}"
          data-block="${k}" aria-pressed="${k === homeBlock}"${k && blocks.length > 12 ? ` aria-label="Block ${k}${blockDone(k) ? ", done" : ""}"` : ""}>${k ? (blocks.length > 12 ? k : `Block ${k}`) : "More practice"}${blockDone(k) && !(k && blocks.length > 12) ? " ✓" : ""}</button>`).join("")}</div>` : ""}
        <div class="grid">${shown.map(l => `
          <a class="list-card${b.lists[l.id] ? " done" : ""}" href="#/list/${encodeURIComponent(l.id)}">
            <span class="lc-example">${esc(LISTS[l.id].items[0]?.spelling || "")}</span>
            <span class="lc-title">${esc(l.title)}</span>
            <span class="lc-count">${b.lists[l.id] ? `✓ Best: ${b.lists[l.id].best} of ${b.lists[l.id].of}` : `${l.words.length} words`}</span>
          </a>`).join("")}</div>
      </div>`;
    box.querySelectorAll("[data-stage]").forEach(btn => { btn.onclick = () => { homeStage = Number(btn.dataset.stage); homeBlock = null; drawJourney(b); }; });
    box.querySelectorAll("[data-block]").forEach(btn => { btn.onclick = () => { homeBlock = Number(btn.dataset.block); drawJourney(b); }; });
  }

  function drawExplore() {
    const box = $("#explore");
    if (!box) return;
    const areas = exploreAreas();
    const area = areas.find(a => a.id === homeArea) || areas[0];
    box.innerHTML = `
      <div class="area-tabs" role="tablist">${areas.map(a => `<button type="button" role="tab" class="area-tab" data-area="${a.id}" aria-selected="${a.id === area.id}" style="--accent:${esc(a.colour)}">${a.icon} ${esc(a.title)}</button>`).join("")}</div>
      <div class="area-body" style="--accent:${esc(area.colour)}">
        ${area.id === "checks" ? `<p class="hint">For a new pupil's first lesson. The results go to the teacher's Next steps.</p>` : ""}
        ${exploreGrid(area)}
      </div>`;
    box.querySelectorAll("[data-area]").forEach(btn => { btn.onclick = () => { homeArea = btn.dataset.area; drawExplore(); }; });
  }

  function showHome() {
    document.title = SITE.title;
    if (tabletGateActive()) { showPupilGate(); return; }
    // A class can be set so its pupils see only the work set for them (teachers still see everything)
    const locked = !!(CLASS && CLASS.assignedOnly) && !teacherUnlocked();
    const name = getPupil();
    app.innerHTML = `
      <section class="welcome${name ? "" : " welcome-first"}">
        ${name ? pipHTML("big", "bob", "")
          : `<div class="welcome-first-icon"><img src="assets/brand/teen/icon-play.svg" alt="" width="112" height="112"></div>`}
        <div class="welcome-main">
          <p class="hero-kicker">${name ? "Sounds become spellings" : "Welcome to PopSpell"}</p>
          <h1>${name ? `Hi, ${esc(name)}!` : "Hear it. Map it. Spell it."}</h1>
          ${CLASS ? `<p class="class-name">${esc(CLASS.name)}${CLASS.teacherName ? ` · ${esc(CLASS.teacherName)}` : ""}${justJoined ? " — this device has joined ✓" : ""} · <button type="button" class="linklike" id="leaveClassHome">Leave class</button></p>` : ""}
          <div class="pupil" id="homePupil"></div>
          <div class="me-cards" id="meCards"></div>
          ${CLOUD_CONFIGURED && !CLASS ? `
            <form class="join-box" id="joinForm">
              <label>${name ? "Got a class code?" : "In a class? Your class code:"} <input id="joinCode" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="e.g. K7P2QX"></label>
              <button class="btn" type="submit">${name ? "Join" : "Join my class"}</button>
              <span class="hint" id="joinHint">${name ? "" : "Type your first name in the box above, then your class code, then press Join my class."}</span>
            </form>` : ""}
          ${!name && !CLASS ? `<p class="grown-up-link"><button type="button" class="linklike" id="toParents">Grown-up? See what PopSpell has for your child ↓</button></p>` : ""}
        </div>
      </section>
      ${!name && !CLASS ? parentsHTML() : ""}
      ${!name ? "" : locked ? `<p class="hint locked-note" id="lockedNote">Your teacher chooses your work. Looking for today's work…</p>` : `
        <section class="home-section journey-section">
          <h2>${isOlder() ? "Spelling stages" : "🗺️ Pip's sound journey"}</h2>
          <p class="hint">${isOlder() ? "The EA Literacy stages, block by block: Stages 1 to 3, then Stages 4 to 7 (phonics into spelling). Choose a stage, then a block, to see its lists." : "Six stops, block by block. Tap a stop, then a block, to see its lists."}</p>
          <div id="journey"></div>
        </section>
        <section class="home-section">
          <h2>✨ More to explore</h2>
          <div id="explore"></div>
        </section>`}`;
    if (name && !locked) { drawJourney(loadBests()); drawExplore(); }
    if (!name && !CLASS) {
      wireParents(app);
      $("#toParents").onclick = () => $("#forParents").scrollIntoView({ behavior: "smooth", block: "start" });
    }
    if ($("#leaveClassHome")) {
      $("#leaveClassHome").onclick = () => {
        allowNameEntry = false;
        pupilIdentity = null;
        justJoined = false;
        saveClass(null);
        if (!reloadForAccent()) showHome();
      };
    }

    const joinForm = $("#joinForm");
    if (joinForm) {
      joinForm.onsubmit = e => {
        e.preventDefault();
        const code = $("#joinCode").value.trim();
        if (!code) return $("#joinCode").focus();
        const typedName = cleanName(app.querySelector(".pupil-name")?.value || "");
        if (typedName) setPupil(typedName);
        $("#joinHint").textContent = "Checking…";
        joinClass(code, ok => {
          if (ok) showHome();
          else if ($("#joinHint")) $("#joinHint").textContent = "That code didn't work — check it with your teacher.";
        }, typedName);
      };
    }

    // The pupil's own corner: review words due today and their sound collection
    const box = $("#homePupil");
    const save = async () => {
      if (!takePupilName(box)) return;
      const button = $("#saveName");
      if (button) { button.disabled = true; button.textContent = "Finding your work…"; }
      await syncLook(getPupil());
      showHome();
    };
    mountPupil(box, { lead: "", onChange: showHome, onEnter: save });
    if (!getPupil()) {
      $("#meCards").innerHTML = `<button class="btn primary big" id="saveName">Save my name</button>`;
      $("#saveName").onclick = save;
      return;
    }
    // Once per pupil per visit, pick up any progress made on another device (e.g. at school)
    if (REPORTING && syncedFor !== getPupil()) {
      const shown = phase;
      syncProgress().then(learned => { if (learned && shown === phase && $("#homePupil")) showHome(); });
    }
    const prog = loadProgress();
    const due = dueItems(prog).length;
    const secure = secureSounds(prog).size;
    const week = weekStats(loadBests(prog));
    const older = isOlder();
    const ICONS = { "🔁": "replay", "✅": "check", "⭐": "progress", "🏅": "streak", "📚": "spell" };
    const icon = e => (older && ICONS[e] ? `<img src="assets/brand/teen/icon-${ICONS[e]}.svg" alt="" width="40" height="40">` : e);
    const tile = (href, emoji, title, detail, extra = "") => `<a class="me-card${extra}" href="${href}">
      <span class="me-icon" aria-hidden="true">${icon(emoji)}</span><span class="me-text"><b>${title}</b><span>${detail}</span></span></a>`;
    $("#meCards").innerHTML = `${playNextHTML(prog, due, locked)}
      ${due ? tile("#/review", "🔁", "Practise again", `${plural(due, "word", "words")} waiting`, " review")
        : `<div class="me-card quiet"><span class="me-icon" aria-hidden="true">${icon("✅")}</span><span class="me-text"><b>All caught up</b><span>No review words today</span></span></div>`}
      ${tile("#/sounds", "⭐", "My sounds", older ? `${secure} secure` : plural(secure, "star", "stars"))}
      ${tile("#/bests", "🏅", older ? "My progress" : "My bests", Object.keys(loadBests(prog).awards || {}).length ? `${plural(Object.keys(loadBests(prog).awards).length, "award", "awards")} · ${plural(week.thisWeek, "go", "goes")} this week` : `${plural(week.thisWeek, "go", "goes")} this week`)}
      ${locked || !mathsJourney().length ? "" : tile("#/maths", "🔢", older ? "Maths" : "My maths", mathsStarted(loadBests(prog)) ? (mathsNext(prog) ? `Next: ${esc(mathsNext(prog).title)}` : "All secure ⭐") : "Find my starting place")}
      ${tile("#/grownup", "👪", "Show a grown-up", "What I've done this week")}
      ${older ? "" : tile("#/forest", "🌲", "Pip's Forest", `${FOREST.balance(forestState(prog))} glow seeds to use`)}
      ${storyActivities().length && !locked ? tile("#/stories", "📚", "My stories", `${readyStories(prog).length} ready to read`) : ""}
      ${locked || older ? "" : tile("#/activity/g-hopper-short", "🎮", "Sound Hopper", "Build Pip's bridge")}
      ${locked || older ? "" : tile("#/activity/g-switch-first", "🔑", "Sound Switch", "Open Pip's doors")}
      ${locked || older ? "" : tile("#/activity/g-canopy-run", "✨", "Counting Canopy", "Explore numbers with Pip")}
      ${locked || !older ? "" : tile("#/activity/w-build-prefixes", "🧩", "Word Builder", "Build words from their parts")}
      ${locked || !older ? "" : tile("#/activity/ng-target-second", "🎯", "Make the Target", "Reach the number with + − × ÷")}`;
    // Pip says what's most useful right now (and changes if the teacher has set work)
    const say = text => { const bubble = app.querySelector(".welcome .speech") || (() => {
      const p = document.createElement("p"); p.className = "speech"; p.setAttribute("aria-live", "polite");
      app.querySelector(".welcome .pip-wrap").append(p); return p; })(); bubble.textContent = text; };
    say(due ? dueLine(due) : older ? PRACTISE_LINE : locked ? "Pick a stop on our journey. I'll hop along with you!" : "Press Play next, or pick a stop on our journey. I'll hop along with you!");
    refreshLook(getPupil());

    // Lists the teacher has set for this pupil, if the sheet is connected
    const my = phase;
    fetchAssigned(getPupil()).then(entries => {
      const lists = entries.map(resolveAssigned).filter(Boolean);
      if (my !== phase || !$("#homePupil")) return;
      // Their own work couldn't be fetched: say so, rather than look as if nothing was set
      if (entries.failed) {
        const note = document.createElement("section");
        note.className = "assigned home-section";
        note.setAttribute("role", "status");
        note.innerHTML = entries.failed === "permission-denied"
          ? `<h2>📌 Your work</h2><p>PopSpell couldn't find <b>${esc(getPupil())}</b> in ${esc(CLASS.name)}. Check the name is spelled the way your teacher wrote it, or ask your teacher to add you to the class.</p>
             <p><button type="button" class="btn" id="fixName">Change my name</button></p>`
          : `<h2>📌 Your work</h2><p>PopSpell couldn't fetch your work just now.</p><p><button type="button" class="btn" id="retryWork">Try again</button></p>`;
        app.querySelector(".welcome").after(note);
        if ($("#retryWork")) $("#retryWork").onclick = () => showHome();
        if ($("#fixName")) $("#fixName").onclick = () => { syncedFor = null; setPupil(""); applyLook(); showHome(); };
        if (!lists.length) return;
      }
      if ($("#lockedNote")) {
        $("#lockedNote").textContent = lists.length
          ? "Your teacher chooses your work — it's all above."
          : "There's no new work set for you today. Practise your review words, or ask your teacher.";
      }
      if (!lists.length) return;
      playNextAssigned(lists);
      // Opened with Start lesson: step straight into the first work set (only once in this tab)
      try {
        if (sessionStorage.getItem(START_LESSON_KEY) === "1") {
          sessionStorage.removeItem(START_LESSON_KEY);
          const first = String(lists[0].href || "");
          if (first.includes("#")) { location.hash = first.slice(first.indexOf("#")); return; }
        }
      } catch { /* private mode */ }
      say(setLine(lists.length));
      const section = document.createElement("section");
      section.className = "assigned home-section";
      section.innerHTML = `
        <h2>📌 Your work today</h2>
        <div class="grid">${lists.map(l => `
          <a class="list-card" href="${esc(l.href)}" style="--accent:${esc(l.accent)}">
            <span class="lc-example">${esc(l.example || "")}</span>
            <span class="lc-title">${esc(l.title)}</span>
          </a>`).join("")}</div>`;
      app.querySelector(".welcome").after(section);
    });
  }

  /* ---------- My sounds ---------- */

  function soundCard(tok, s) {
    const level = soundLevel(s);
    const dots = Math.min(4, s ? s.right : 0);
    const badge = level === "secure" ? "⭐"
      : level === "new" ? ""
      : `<span class="dots" aria-hidden="true">${"●".repeat(dots)}<span class="dim">${"●".repeat(4 - dots)}</span></span>`;
    const words = { secure: "secure", learning: "learning", tricky: "needs practice", new: "not tried yet" }[level];
    return `<button type="button" class="sound-card ${level}" data-tok="${esc(tok)}" aria-label="${esc(label(tok))}: ${words}">
      <span class="sc-label">${esc(label(tok))}</span><span class="sc-badge">${badge}</span></button>`;
  }

  function showSounds() {
    document.title = `My sounds · ${SITE.title}`;
    const name = getPupil();
    const prog = loadProgress();
    const levels = SOUND_ORDER.map(t => soundLevel(prog.sounds[t]));
    const count = lv => levels.filter(x => x === lv).length;
    const groups = [
      ["Single letters", t => /^[a-z]$/.test(t)],
      ["Two or three letters, one sound", t => t.length > 1 && !t.includes("_")],
      ["Split digraphs", t => t.includes("_")]
    ];
    app.innerHTML = `
      <section class="panel sounds-page">
        ${TRIAL_MODE ? "" : `<a class="back" href="#/">← All lists</a>`}
        <div class="page-head">${pipHTML("small", "hop", "", "think")}<h1>${name ? `${esc(name)}'s sounds` : "My sounds"}</h1></div>
        <p class="meta">⭐ ${count("secure")} secure · 🌱 ${count("learning")} learning · 🔶 ${count("tricky")} to practise</p>
        <p class="hint">Spell a sound right first time on two different days to win its star. Tap a sound to hear it and practise it.</p>
        <div class="sound-detail" id="soundDetail" hidden></div>
        ${groups.map(([title, test]) => `
          <h2>${title}</h2>
          <div class="sound-grid">${SOUND_ORDER.filter(test).map(t => soundCard(t, prog.sounds[t])).join("")}</div>`).join("")}
      </section>`;

    app.querySelectorAll(".sound-card").forEach(card => {
      card.onclick = () => {
        const tok = card.dataset.tok;
        const s = prog.sounds[tok];
        sayLetters(tok.replace("_", ""));
        const detail = $("#soundDetail");
        detail.hidden = false;
        detail.innerHTML = `
          <span class="chip big">${esc(label(tok))}</span>
          <span>${s && s.words.length ? `Your words: <b>${esc(s.words.join(", "))}</b>` : "You haven't spelled this sound yet."}</span>
          <a class="btn primary" href="#/sound/${encodeURIComponent(tok)}">Practise ${esc(label(tok))} →</a>`;
        detail.scrollIntoView({ block: "nearest", behavior: "smooth" });
      };
    });
  }

  /* ---------- My stories: decodable stories matched to the sounds each pupil knows ---------- */

  // Early tricky words every pupil learns alongside the first sounds; others are listed per story
  const STARTER_TRICKY = new Set("the a i to no go so into he she we me be was my you they said of".split(" "));
  const storyWords = text => text.toLowerCase().replace(/['’]s\b/g, "").match(/[a-z']+/g) || [];
  const storyActivities = () => window.PopActivities ? window.PopActivities.all().filter(a => a.decodable) : [];

  const storyNeeds = {};
  function needsFor(story) {
    if (storyNeeds[story.id]) return storyNeeds[story.id];
    const sounds = new Set();
    const tricky = new Set();
    storyWords(story.text).forEach(w => {
      if (STARTER_TRICKY.has(w)) return;
      const it = analyse(w);
      if ((story.tricky || []).includes(w) || it.whole) tricky.add(w);
      else it.tokens.forEach(t => sounds.add(t));
    });
    return (storyNeeds[story.id] = { sounds, tricky });
  }

  // Ready once every sound has been spelled right at least once (a double letter like "pp" counts
  // as its single letter), and every extra tricky word practised. ⭐ when every sound is secure.
  function storyMatch(story, prog) {
    const { sounds, tricky } = needsFor(story);
    const single = t => (t.length === 2 && t[0] === t[1] && !SOUND_ORDER.includes(t) ? t[0] : t);
    const has = t => !SOUND_ORDER.includes(single(t)) || (prog.sounds[single(t)] && prog.sounds[single(t)].right > 0);
    const missing = [...sounds].filter(t => !has(t)).map(label)
      .concat([...tricky].filter(w => !(prog.words[w] && prog.words[w].right > 0)).map(w => `"${w}"`));
    const stars = [...sounds].every(t => !SOUND_ORDER.includes(single(t)) || soundLevel(prog.sounds[single(t)]) === "secure");
    return { missing: [...new Set(missing)], ready: !missing.length, stars: !missing.length && stars };
  }
  const readyStories = prog => storyActivities().filter(a => storyMatch(a.passage, prog).ready);

  function showStories() {
    document.title = `My stories · ${SITE.title}`;
    const name = getPupil();
    const prog = loadProgress();
    const b = loadBests(prog);
    const rows = storyActivities().map(a => Object.assign({ act: a }, storyMatch(a.passage, prog)));
    const card = x => `
      <a class="list-card story-card" href="#/activity/${encodeURIComponent(x.act.id)}" style="--accent:${esc(x.act.colour)}">
        <span class="lc-example" aria-hidden="true">${x.stars ? "⭐" : "📖"}</span>
        <span class="lc-title">${esc(x.act.title)}</span>
        <span class="lc-count">${x.ready ? (b.lists[x.act.id] ? `Best: ${b.lists[x.act.id].best} of ${b.lists[x.act.id].of}` : `Stage ${x.act.stage}`) : `Needs: ${esc(x.missing.slice(0, 4).join(", "))}${x.missing.length > 4 ? "…" : ""}`}</span>
      </a>`;
    const ready = rows.filter(x => x.ready);
    const nearly = rows.filter(x => !x.ready && x.missing.length <= 2);
    const later = rows.filter(x => !x.ready && x.missing.length > 2);
    app.innerHTML = `
      <section class="panel sounds-page stories-page">
        <a class="back" href="#/">← All lists</a>
        <div class="page-head">${pipHTML("small", "hop", "", "think")}<h1>${name ? `${esc(name)}'s stories` : "My stories"}</h1></div>
        <p class="hint">Stories that only use sounds you've practised, so you can read them all by yourself. ⭐ means every sound in it is one of your star sounds.</p>
        <h2>Ready to read</h2>
        ${ready.length ? `<div class="grid">${ready.map(card).join("")}</div>`
          : `<p>Practise some spelling lists and your first stories will appear here. You can still try any story below.</p>`}
        ${nearly.length ? `<h2>Nearly ready</h2><p class="hint">Just one or two new sounds to learn first.</p><div class="grid">${nearly.map(card).join("")}</div>` : ""}
        ${later.length ? `<details class="later"><summary>Coming later (${later.length})</summary><div class="grid">${later.map(card).join("")}</div></details>` : ""}
      </section>`;
  }

  // The story with sound buttons under every word. Tricky words have a heart and no buttons.
  function storyHTML(story) {
    return story.text.split(/(\s+)/).map(chunk => {
      const m = /^([^A-Za-z']*)([A-Za-z]+)(['’]s)?([^A-Za-z]*)$/.exec(chunk);
      if (!m) return esc(chunk);
      const [, before, word, poss, after] = m;
      const lower = word.toLowerCase();
      // "a" and "I" are tricky-word list members but sound out fine, so they keep their dot
      const tricky = (STARTER_TRICKY.has(lower) && lower !== "a" && lower !== "i") || (story.tricky || []).includes(lower) || TRICKY_WORDS.has(lower);
      let inner;
      const it = tricky ? null : analyse(lower);
      if (!it || it.whole) inner = `<span class="g whole">${esc(word)}</span>`;
      else {
        const cap = word[0] !== lower[0];
        inner = wordHTML(cap ? Object.assign({}, it, { chunks: it.chunks.map((c, k) => (k ? c : Object.assign({}, c, { text: c.text[0].toUpperCase() + c.text.slice(1) }))) }) : it);
      }
      // Kept together so punctuation never wraps onto the next line on its own
      return `<span class="sw-wrap">${esc(before)}<button type="button" class="sw${tricky ? " tricky" : ""}" data-word="${esc(lower)}">${inner}${poss ? esc(poss) : ""}</button>${esc(after)}</span>`;
    }).join("");
  }

  function showStoryRead() {
    newScreen();
    const act = session.activity;
    app.innerHTML = `
      <section class="panel practice story-read" style="--accent:${esc(act.colour)}">
        <div class="progress">
          <a class="stop" href="#/" id="stopLink">✕ Stop</a>
          <span>Read, then ${plural(session.items.length, "question", "questions")}</span>
          ${helpHTML()}
        </div>
        <p class="phase">📖 Read the story by yourself</p>
        <p class="hint">Say the sounds and blend them into words. ♥ words are tricky words. Stuck? Tap the word to hear it.</p>
        <h2 class="story-title">${esc(act.passage.title)}</h2>
        <div class="story-text" id="storyText">${storyHTML(act.passage)}</div>
        <label class="toggle"><input type="checkbox" id="soundButtons" checked> Show sound buttons</label>
        <div class="row center"><button class="btn big primary" id="readDone">I've read it →</button></div>
      </section>`;
    wireStop();
    app.querySelectorAll(".sw").forEach(b => { b.onclick = () => sayWord(b.dataset.word); });
    $("#soundButtons").onchange = e => $("#storyText").classList.toggle("plain", !e.target.checked);
    $("#readDone").onclick = () => showQuestion();
  }

  /* ---------- My bests ---------- */

  function showBests() {
    document.title = `My bests · ${SITE.title}`;
    const name = getPupil();
    const b = loadBests();
    const w = weekStats(b);
    const scores = Object.entries(b.lists)
      .filter(([id]) => bestTitle(id))
      .sort((x, y) => (x[1].day < y[1].day ? 1 : x[1].day > y[1].day ? -1 : 0));
    const href = id => LISTS[id] ? `#/list/${encodeURIComponent(id)}` : `#/activity/${encodeURIComponent(id)}`;
    app.innerHTML = `
      <section class="panel sounds-page bests-page">
        <a class="back" href="#/">← All lists</a>
        <div class="page-head">${pipHTML("small", "hop", "", "celebrate")}<h1>${name ? `${esc(name)}'s bests` : "My bests"}</h1></div>
        <p class="hint">Every word and question you try is a go, right or wrong. Beat your own best. Nobody else's counts!</p>
        <div class="bests-stats">
          <div><b>${w.thisWeek}</b><span>${w.thisWeek === 1 ? "go" : "goes"} this week</span></div>
          <div><b>${Math.max(w.bestWeek, w.thisWeek)}</b><span>goes in my best week</span></div>
          <div><b>${w.run}</b><span>${w.run === 1 ? "week" : "weeks"} in a row</span></div>
          <div><b>${daysThisWeek(b)}</b><span>${daysThisWeek(b) === 1 ? "day" : "days"} practised this week</span></div>
        </div>
        <p class="row"><a class="btn" href="#/grownup">👪 Show a grown-up what I've done</a></p>
        ${awardsHTML()}
        <h2>My best scores</h2>
        ${scores.length ? `
          <table class="results">
            <thead><tr><th>List or activity</th><th>Best</th><th></th></tr></thead>
            <tbody>${scores.map(([id, s]) => `
              <tr><td class="rw">${esc(bestTitle(id))}</td>
                <td>${s.best} of ${s.of} right first time</td>
                <td><a class="btn small" href="${href(id)}">Beat it</a></td></tr>`).join("")}</tbody>
          </table>` : `<p>Finish a list or an activity to set your first best score.</p>`}
      </section>`;
  }

  /* ---------- Show a grown-up: what the pupil has done, for their family, with no teacher needed ----------
     Worked out from the progress kept on this device (and brought across from other devices by the class
     code), so it shows the same figures as My sounds and My bests. Prints on one A4 page. */
  const MATHS_AREAS = new Set(["numeracy", "number-games", "england-maths"]);
  function isMathsWork(id) {
    if (LISTS[id]) return false;
    const a = window.PopActivities && window.PopActivities.get(id);
    return Boolean(a && (MATHS_AREAS.has(a.area) || /^g-canopy-/.test(id) || /numer|math/i.test(a.organiser || "")));
  }
  function showGrownUp() {
    const name = getPupil();
    document.title = `${name ? `${name}'s progress` : "My progress"} · ${SITE.title}`;
    const prog = loadProgress(), b = loadBests(prog), older = isOlder();
    const fmt = (d, opts) => new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", opts);
    // The last four weeks, Monday to Sunday: days practised and words or questions tried
    const byWeek = daysByWeek(b);
    const weeks = [0, 1, 2, 3].map(n => addDays(weekKey(), -7 * n)).reverse()
      .map(k => ({ k, days: byWeek[k] || 0, goes: b.weeks[k] || 0 }));
    const maxGoes = Math.max(1, ...weeks.map(w => w.goes));
    // Work finished in the last fortnight, newest first, spelling and maths apart
    const since = addDays(dayKey(), -13);
    const recent = Object.entries(b.lists).filter(([id, s]) => s.day >= since && bestTitle(id) && !isAssessment(id))
      .sort((x, y) => (x[1].day < y[1].day ? 1 : -1));
    const maths = recent.filter(([id]) => isMathsWork(id)), words = recent.filter(([id]) => !isMathsWork(id));
    const row = ([id, s]) => `<li><b>${esc(bestTitle(id))}</b> · best ${s.best} of ${s.of} right first time
      <span class="hint">(${esc(fmt(s.day, { weekday: "short", day: "numeric", month: "short" }))})</span></li>`;
    // Sounds, in teaching order, by how well they're known
    const at = lv => SOUND_ORDER.filter(t => soundLevel(prog.sounds[t]) === lv);
    const chips = (toks, kind) => toks.map(t => `<span class="chip ${kind}">${esc(label(t))}</span>`).join(" ");
    const secure = at("secure"), learning = at("learning"), tricky = at("tricky");
    // Where they are on the spelling journey, and what comes next
    const next = STAGES.length ? journeyNext(prog) : null;
    const stage = next && STAGES.find(st => st.lists.some(l => l.id === next.id));
    const stageDone = stage ? stage.lists.filter(l => listSecure(b, l.id)).length : 0;
    const got = b.awards || {};
    const earned = AWARDS.filter(a => got[a.id]);
    const due = dueItems(prog).length;
    const nothing = !b.done && !Object.keys(b.lists).length && !Object.keys(prog.sounds).length;
    app.innerHTML = `
      <section class="panel grown-up-page">
        <a class="back no-print" href="#/">← Home</a>
        <div class="page-head">${older ? "" : pipHTML("small", "hop", "", "celebrate")}<h1>${name ? `${esc(name)}'s progress` : "My progress"}</h1></div>
        <p class="meta">For a grown-up at home · ${esc(fmt(dayKey(), { weekday: "long", day: "numeric", month: "long", year: "numeric" }))}</p>
        ${nothing ? `<p>Nothing finished yet on this device. Once ${name ? esc(name) : "your child"} finishes a list, an activity or a game, it shows here.</p>` : `
        <div class="bests-stats">
          <div><b>${daysThisWeek(b)}</b><span>${daysThisWeek(b) === 1 ? "day" : "days"} practised this week</span></div>
          <div><b>${b.weeks[weekKey()] || 0}</b><span>words and questions tried this week</span></div>
          <div><b>${b.done || 0}</b><span>${b.done === 1 ? "piece of work" : "pieces of work"} finished altogether</span></div>
          <div><b>${secure.length}</b><span>${secure.length === 1 ? "sound" : "sounds"} known well ⭐</span></div>
        </div>
        <h2>The last four weeks</h2>
        <div class="gu-weeks">${weeks.map(w => `<div class="gu-week"><span class="gu-bar"><i style="height:${Math.round((w.goes / maxGoes) * 100)}%"></i></span>
          <b>${plural(w.days, "day", "days")}</b><small>${w.goes} tried</small><small>w/c ${esc(fmt(w.k, { day: "numeric", month: "short" }))}</small></div>`).join("")}</div>
        <div class="gu-cols">
          <div>
            <h2>Spelling and reading</h2>
            ${next ? `<p>Working on <b>${esc(next.title)}</b>${stage ? ` in ${esc(stage.stage.replace(/\s*\(.*\)$/, ""))} (${stageDone} of ${stage.lists.length} lists secure)` : ""}.</p>`
              : STAGES.length ? `<p>Has finished the whole sound journey. 🎉</p>` : ""}
            ${due ? `<p>🔁 ${plural(due, "word", "words")} from before ${due === 1 ? "is" : "are"} due for practice again today.</p>` : ""}
            ${words.length ? `<ul class="parent-list">${words.slice(0, 6).map(row).join("")}</ul>` : `<p class="hint">No spelling or reading finished in the last two weeks.</p>`}
          </div>
          <div>
            <h2>Maths</h2>
            ${(() => { const m = mathsJourney().length && mathsStarted(b) ? mathsNext(prog) : null;
              return m ? `<p>Next in maths: <b>${esc(m.title)}</b> (${esc(levelLabel(m.level))}).</p>` : ""; })()}
            ${maths.length ? `<ul class="parent-list">${maths.slice(0, 6).map(row).join("")}</ul>` : `<p class="hint">No maths finished in the last two weeks.</p>`}
          </div>
        </div>
        ${tricky.length ? `<h2>🔶 Sounds to practise together</h2><p>${chips(tricky.slice(0, 24), "practise")}</p>` : ""}
        ${learning.length ? `<h3>🌱 Getting there</h3><p>${chips(learning.slice(0, 30), "learn")}</p>` : ""}
        ${secure.length ? `<h3>⭐ Known well</h3><p>${chips(secure.slice(0, 40), "good")}</p>` : ""}
        ${earned.length ? `<h2>🏅 Awards</h2><p>${earned.map(a => `${a.icon} ${esc(a.title(older))}`).join(" · ")}</p>` : ""}`}
        <h2>How to help at home</h2>
        <ul class="parent-list gu-help">
          <li><b>Little and often:</b> ten minutes on most days helps more than an hour once a week. Press <b>Play next</b> on the home page and PopSpell picks the most useful thing.</li>
          <li><b>Say the sounds, not the letter names:</b> "c-a-t", not "see-ay-tee". To spell a word, say it, count its sounds on your fingers, then write each sound.</li>
          <li><b>For maths:</b> count, share and measure real things together (stairs, coins, pizza slices) and ask "how did you work that out?"</li>
          <li><b>Praise the effort.</b> A mistake shows which sound or step to practise next.</li>
        </ul>
        <p class="hint">This comes from PopSpell work on this device${CLASS ? " and any saved with the class code" : ""}. It isn't a school report or a curriculum level: a sound counts as known well once it's been spelled right first time at least four times, on two different days, and the last three times in a row.</p>
        <div class="row center no-print"><button class="btn primary" type="button" id="printGrownUp">🖨️ Print this page</button>
          <a class="btn" href="#/bests">${older ? "My progress" : "My bests"}</a></div>
      </section>`;
    $("#printGrownUp").onclick = () => window.print();
  }

  /* ---------- Counting Canopy: collect glow seeds and build Pip's Forest ---------- */

  function awardForestClearing(s) {
    if (s.preview) return;
    s.forestRunId ||= `canopy-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    // One entry per game, counting its clearings, so saved progress stays small. Seeds from
    // older one-per-clearing entries still count.
    saveForestState(FOREST.award(forestState(), s.forestRunId, s.i + 1));
  }

  function renderForestCollection(root, preview = false, notice = "") {
    const state = forestState(), balance = FOREST.balance(state);
    const owned = new Set(state.unlocked);
    root.innerHTML = `
      <div class="forest-wallet"><b>✨ ${balance}</b> glow seeds ready to use
        <span>· ${FOREST.earned(state)} collected altogether</span></div>
      ${notice ? `<p class="forest-notice" role="status">${esc(notice)}</p>` : ""}
      <div class="forest-home-scene" role="img" aria-label="Pip's forest with ${state.unlocked.length} unlocked decorations">
        <span class="forest-home-sun" aria-hidden="true"></span><span class="forest-home-tree" aria-hidden="true"></span>
        <span class="forest-home-stream" aria-hidden="true"></span>
        <img src="assets/brand/pip-hop-small.webp" alt="" class="forest-home-pip" width="120" height="120">
        ${FOREST.ITEMS.filter(item => owned.has(item.id)).map(item =>
          `<span class="forest-decor ${item.id}" aria-hidden="true">${item.icon}</span>`).join("")}
        <span class="forest-home-owl" aria-hidden="true">🦉</span>
      </div>
      <h2>Choose what to add to your forest</h2>
      <div class="forest-shop">${FOREST.ITEMS.map(item => {
        const has = owned.has(item.id), need = Math.max(0, item.cost - balance);
        return `<div class="forest-item${has ? " owned" : ""}"><span class="forest-item-icon" aria-hidden="true">${item.icon}</span>
          <b>${esc(item.name)}</b><small>${esc(item.description)}</small>
          <button type="button" class="btn small" data-forest-buy="${item.id}" ${has || preview || need ? "disabled" : ""}>
            ${has ? "Built!" : preview ? `${item.cost} glow seeds` : need ? `Need ${need} more` : `Build for ${item.cost}`}</button></div>`;
      }).join("")}</div>`;
    root.querySelectorAll("[data-forest-buy]:not(:disabled)").forEach(button => {
      button.onclick = () => {
        const item = FOREST.ITEMS.find(x => x.id === button.dataset.forestBuy);
        const current = forestState(), next = FOREST.unlock(current, item.id);
        if (next.unlocked.length === current.unlocked.length) return;
        saveForestState(next);
        renderForestCollection(root, false, `${item.name} is now part of your forest!`);
        syncProgress();
      };
    });
  }

  function showForest() {
    document.title = `Pip's Forest · ${SITE.title}`;
    if (!getPupil()) {
      app.innerHTML = `<section class="panel start"><h1>Pip's Forest</h1><p>Save your name on the home page to keep your forest.</p><a class="btn primary" href="#/">Go home</a></section>`;
      return;
    }
    app.innerHTML = `<section class="panel forest-page"><a class="back" href="#/">← Home</a>
      <h1>🌲 ${esc(getPupil())}'s Forest</h1><p>Finish any list, activity or game to collect glow seeds: one for finishing, one for 8 in 10 right first time, one for a new best. Counting Canopy gives one for every clearing. Choose what Pip builds here.</p>
      <div id="forestCollection"></div><div class="row center"><a class="btn primary" href="#/">Find something to do →</a>
      <a class="btn" href="#/activity/g-canopy-run">Play Counting Canopy</a></div></section>`;
    renderForestCollection($("#forestCollection"), previewMode);
    if (REPORTING && syncedFor !== getPupil())
      syncProgress().then(learned => { if (learned && $("#forestCollection")) renderForestCollection($("#forestCollection"), previewMode); });
  }

  /* ---------- Start screen ---------- */

  function showStart(list) {
    document.title = `${list.title} · ${SITE.title}`;
    app.innerHTML = `
      <section class="panel start" style="--accent:${esc(list.accent)}">
        <a class="back" href="#/">← All lists</a>
        ${previewBanner()}
        <div class="start-pip">${pipHTML("small", "bob", previewMode ? "" : START_LINE, "listen")}</div>
        ${forTeacher() ? `<p class="eyebrow">${esc(list.stage || "")}</p>` : ""}
        <h1>${esc(list.title)}</h1>
        ${forTeacher() ? `${list.tip ? `<p class="tip">💡 ${esc(list.tip)}</p>` : ""}
          <p class="meta">${plural(list.items.length, "word", "words")}${checksFor(list).length ? ` + ${plural(checksFor(list).length, "new-word challenge", "new-word challenges")}` : ""} · ${plural(settings.tries, "try", "tries")} for each word</p>` : ""}
        ${previewMode ? "" : `<div class="pupil" id="pupilBox"></div>`}
        <button class="btn big primary" id="go">${TRIAL_MODE ? "▶ Start trial" : previewMode ? "▶ Test this work" : "▶ Start"}</button>
        ${!TRIAL_MODE && LISTS[list.id] && list.items.some(it => it.sentence) && window.PopActivities
          ? `<p><a class="btn" href="#/activity/${encodeURIComponent(`dictate:${list.id}`)}${previewMode ? "?preview=1" : ""}">✍️ Sentence dictation with these words</a></p>` : ""}
        ${synth ? "" : `<p class="warn">This browser can't read words aloud. Please try Chrome, Edge or Safari.</p>`}
        <details class="teacher">
          <summary>Words in this list</summary>
          <ul class="wordlist">${list.items.map(it => `<li class="mini-word">${wordHTML(it)}</li>`).join("")}</ul>
        </details>
      </section>`;
    const go = $("#go");
    if (previewMode) { go.onclick = () => startPractice(list, list.items, checksFor(list)); go.focus(); return; }

    // Pupils say who they are first, so their progress (and any report) is theirs
    const box = $("#pupilBox");
    mountPupil(box, { onEnter: () => go.click() });
    (getPupil() ? go : box.querySelector(".pupil-name")).focus();

    go.onclick = () => {
      if (!takePupilName(box)) return;
      startPractice(list, list.items, checksFor(list));
    };
  }

  // Curriculum labels, tips and word counts are for teachers; pupils get Pip and one big button
  const forTeacher = () => !TRIAL_MODE && (previewMode || teacherUnlocked());
  // Number sets run from easy to hard, so a starting check takes questions from the middle:
  // typical of the level, not just its easiest
  const typical = (qs, n) => { const from = Math.max(0, Math.floor((qs.length - n) / 2)); return qs.slice(from, from + n); };
  const checksFor = list => (settings.checks ? list.checks || [] : []);

  /* ---------- Practice ---------- */

  let session = null;

  // New-word challenges always come last, after the practised words
  function startPractice(list, items, checks = []) {
    session = {
      list, i: 0, results: [], pupil: TRIAL_MODE ? getPupil() : previewMode ? "" : getPupil(), sent: false, preview: previewMode,
      items: (settings.shuffle && !list.ordered ? shuffle(items) : items.slice()).concat(checks),
      secureBefore: secureSounds(loadProgress()),
      // Practising just the tricky words doesn't count towards the list's best score
      bestsBefore: bestsSnapshot(list, items.length === (list.items || []).length)
    };
    livePing(session, "start");
    showLook();
  }

  let helpOn = false; // the pupil has asked for help; the teacher clears it on the dashboard

  const helpHTML = () => REPORTING
    && !previewMode ? `<button type="button" class="help-btn${helpOn ? " on" : ""}" id="helpBtn" aria-pressed="${helpOn}">${helpOn ? "🙋 Help is coming" : "🙋 Help"}</button>`
    : "";

  // How the progress line names each word game's step
  const WORD_GAME_STEP = { build: (i, n) => `Word ${i + 1} of ${n}`, codeword: (i, n) => `Code word ${i + 1} of ${n}`, hunt: (i, n) => `Word ${i + 1} of ${n}`,
    sort: (i, n) => `Set ${i + 1} of ${n}`, crossword: (i, n) => `Crossword: ${n} words`, grid: () => "Letter grid",
    target: (i, n) => `Target ${i + 1} of ${n}`, pairs: (i, n) => `Set ${i + 1} of ${n}`, numline: (i, n) => `Number ${i + 1} of ${n}` };
  function progressHTML() {
    const n = session.items.length;
    const earned = session.results.reduce((t, r) => t + r.stars, 0);
    // Right first time in a row, counted back from the last answer
    let streak = 0;
    for (let k = session.results.length - 1; k >= 0 && session.results[k].correct && !session.results[k].wrong.length; k--) streak++;
    return `
      ${previewBanner()}
      <div class="progress">
        <a class="stop" href="#/" id="stopLink">✕ Stop</a>
        <span>${WORD_GAME_STEP[session.items[session.i]?.kind] ? WORD_GAME_STEP[session.items[session.i].kind](session.i, n) : session.activity && session.items[session.i]?.kind === "map" ? "Crossing" : session.activity && session.items[session.i]?.kind === "switch" ? "Door" : session.activity && session.items[session.i]?.kind === "canopy" ? "Clearing" : session.activity ? "Question" : "Word"}${WORD_GAME_STEP[session.items[session.i]?.kind] ? "" : ` ${session.i + 1} of ${n}`}</span>
        ${helpHTML()}
        ${streak >= 3 ? `<span class="streak" aria-label="${streak} right first time in a row">🔥 ${streak} in a row</span>` : ""}
        <span class="earned" aria-label="${earned} stars">★ ${earned}</span>
      </div>
      <div class="bar trail" aria-hidden="true"><span style="width:${(session.i / n) * 100}%"></span>
        ${isOlder() || session.preview ? "" : `<img class="trail-pip" src="assets/brand/pip-hop-small.webp" alt="" width="30" height="30" style="left:${(session.i / n) * 100}%">`}
        <span class="trail-goal">${isOlder() ? "🏁" : "✨"}</span></div>`;
  }

  // The address doesn't change during practice, so "Stop" has to redraw the start screen itself.
  // Every practice screen calls this, so it also wires up the help button.
  function wireStop() {
    const helpBtn = $("#helpBtn");
    if (helpBtn) {
      helpBtn.onclick = () => {
        helpOn = !helpOn;
        askForHelp(helpOn);
        helpBtn.classList.toggle("on", helpOn);
        helpBtn.setAttribute("aria-pressed", helpOn);
        helpBtn.textContent = helpOn ? "🙋 Help is coming" : "🙋 Help";
      };
    }
    $("#stopLink").onclick = e => {
      e.preventDefault();
      const list = session.list;
      const activity = session.activity;
      const check = session.check;
      const quest = session.quest;
      leaveSession(session); // the words done so far still count
      newScreen();
      session = null;
      if (quest) showQuest(); // back to Pip's map; the island can be done again later
      else if (check) showCheckStart(check); else if (activity) showActivityStart(activity); else showStart(list);
    };
  }

  // Tapping a sound button reads out its letters and lights it up
  function wireSoundButtons(root, item, onTap) {
    root.querySelectorAll(".g[data-g]").forEach(el => {
      el.onclick = () => {
        const g = Number(el.dataset.g);
        root.querySelectorAll(`.g[data-g="${g}"]`).forEach(x => {
          x.classList.remove("lit");
          void x.offsetWidth;
          x.classList.add("lit");
        });
        sayLetters(item.chunks.filter(ch => ch.g === g).map(ch => ch.text).join(""));
        if (onTap) onTap();
      };
    });
  }

  // One page per word, built for children who can't read yet: the word is shown (with its sound
  // markings) while it's spoken, then hides by itself, or as soon as they start typing. 👀 shows it
  // again. Typing, checking and the result all happen on this page, with icons rather than text.
  function showLook() {
    newScreen();
    const item = session.items[session.i];
    const showBoxes = !item.whole;
    const seeable = !item.challenge; // a new-word challenge is never shown first
    const wrong = [];
    const firstMissed = [];
    const my = phase;
    app.innerHTML = `
      <section class="panel practice one-page" style="--accent:${esc(session.list.accent)}">
        <h1 class="sr-only">${esc(session.list.title)}</h1>
        ${progressHTML()}
        ${item.challenge ? `<p class="phase challenge"><span aria-hidden="true">🔍</span> New word!</p>` : ""}
        <div class="word-stage" id="stage">
          ${seeable ? `<div class="look-word" id="lookWord">${wordHTML(item)}</div>
            <button type="button" class="peek-btn" id="peek" hidden><span aria-hidden="true">👀</span> See it again</button>`
            : `<button type="button" class="peek-btn" id="hearBig"><span aria-hidden="true">🔊</span> Listen</button>`}
        </div>
        ${sentenceHTML(item, true)}
        ${showBoxes ? `<div class="boxes" id="boxes" aria-label="${plural(item.tokens.length, "sound", "sounds")}">${boxesHTML(item)}</div>` : ""}
        <form class="spell-form" id="spellForm" autocomplete="off">
          <label for="answer" class="sr-only">Type the word</label>
          <input id="answer" class="answer" type="text" autocomplete="off" autocorrect="off"
                 autocapitalize="none" spellcheck="false" enterkeyhint="done" maxlength="40">
          <button class="btn primary check-btn" type="submit" aria-label="Check"><span aria-hidden="true">✓</span></button>
        </form>
        <div class="tries" id="tries"></div>
        <p class="feedback" id="feedback" aria-live="polite"></p>
        <div class="row center tools" id="tools">
          <button class="btn icon-btn" id="hear" type="button"><span aria-hidden="true">🔊</span>Hear</button>
          ${wantSentence(item) ? `<button class="btn icon-btn" id="hearSentence" type="button"><span aria-hidden="true">💬</span>Sentence</button>` : ""}
        </div>
      </section>`;
    wireStop();

    const input = $("#answer");
    const feedback = $("#feedback");
    const word = $("#lookWord");
    const peek = $("#peek");
    let showing = 0; // each showing gets a number, so an old timer can't hide a newer one
    const hide = () => {
      if (!word || word.hidden) return;
      word.hidden = true;
      peek.hidden = false;
    };
    // Show the word while it's said, then hide it after 3 seconds (or at the first key press).
    // The timer doesn't wait for the speech: not every device says when it has finished.
    const SHOW_MS = 3000;
    const show = say => {
      if (!word) return;
      const n = ++showing;
      word.hidden = false;
      peek.hidden = true;
      say();
      later(() => { if (n === showing && my === phase) hide(); }, SHOW_MS);
    };
    if (word) {
      wireSoundButtons(word, item);
      peek.onclick = () => { show(() => sayWord(item.spelling)); input.focus({ preventScroll: true }); };
    }
    input.addEventListener("keydown", hide);
    input.addEventListener("input", hide); // on-screen keyboards don't always send key presses
    if ($("#hearBig")) $("#hearBig").onclick = () => { sayWordInSentence(item); input.focus({ preventScroll: true }); };

    const wireBoxes = () => document.querySelectorAll("#boxes button.box").forEach(b => {
      b.onclick = () => { b.classList.toggle("lit"); input.focus({ preventScroll: true }); };
    });
    const drawTries = () => {
      const left = settings.tries - wrong.length;
      $("#tries").innerHTML = Array.from({ length: settings.tries }, (_, k) =>
        `<span class="try ${k < left ? "" : "used"}"></span>`).join("") +
        `<span class="sr-only">${plural(Math.max(0, left), "try", "tries")} left</span>`;
    };
    wireBoxes();
    drawTries();
    input.focus();

    $("#hear").onclick = () => { sayWord(item.spelling); input.focus({ preventScroll: true }); };
    if ($("#hearSentence")) $("#hearSentence").onclick = () => { saySentence(item); input.focus({ preventScroll: true }); };
    if (seeable) show(() => sayWordInSentence(item)); else sayWordInSentence(item);

    $("#spellForm").onsubmit = e => {
      e.preventDefault();
      const answer = input.value;
      if (!answer.trim()) { input.focus(); return; }
      const result = compare(answer, item);
      if (!wrong.length) result.boxes.forEach(b => { if (!b.ok) firstMissed.push(b.tok); });
      if (result.right) { showResult(true, wrong, firstMissed, result); return; }
      wrong.push(answer.trim());
      if (wrong.length >= settings.tries) { showResult(false, wrong, firstMissed, result); return; }

      chimeWrong();
      hide();
      const bad = result.boxes.filter(b => !b.ok);
      const focusTip = session.list.tip && bad.some(b => session.list.focusSet.has(b.tok));
      feedback.className = "feedback oops";
      feedback.innerHTML = `<span aria-hidden="true">🔁</span> Not quite. Have another go.` + (focusTip ? `<span class="tip-inline">💡 ${esc(session.list.tip)}</span>` : "");
      if (showBoxes) $("#boxes").innerHTML = boxesHTML(item, result); // green sounds are right, orange need fixing
      drawTries();
      input.value = "";
      input.classList.remove("shake");
      void input.offsetWidth;
      input.classList.add("shake");
      input.focus();
      later(() => Promise.resolve(sayPhrase(PHRASES.tryAgain)).then(() => { if (my === phase) sayWord(item.spelling); }), 300);
    };
  }

  // Sound boxes: one per sound. Empty to start with; after a try they show what was written
  function boxesHTML(item, result) {
    return item.tokens.map((tok, g) => {
      if (!result) return `<button type="button" class="box" aria-label="Sound ${g + 1}"></button>`;
      const b = result.boxes[g];
      return `<span class="box ${b.ok ? "ok" : "bad"}">${esc(b.text || "?")}</span>`;
    }).join("");
  }

  // Right (with stars), or the word shown sound by sound and spelled out: on the same page
  function showResult(correct, wrong, firstMissed, last) {
    newScreen(); // stops anything still being said; the page itself stays
    const item = session.items[session.i];
    const earned = correct ? settings.tries - wrong.length : 0;
    session.results.push({ item, correct, wrong: wrong.slice(), stars: earned, missed: [...new Set(firstMissed)] });
    if (!session.preview) recordProgress(item, correct, wrong.length, firstMissed);
    livePing(session, "word", { word: item.spelling, ok: correct && !wrong.length });
    const isLast = session.i === session.items.length - 1;
    const praise = pick(PRAISE);
    const missed = correct ? new Set() : new Set(last.boxes.map((b, g) => (b.ok ? -1 : g)).filter(g => g >= 0));

    ["#boxes", "#spellForm", "#tries", "#feedback", "#tools", ".sentence"].forEach(sel => { const el = app.querySelector(sel); if (el) el.remove(); });
    $("#stage").innerHTML = `
      <div class="word-box ${correct ? "right pop" : "reveal"}"><span class="word sounds" lang="en-GB">${wordHTML(item, missed)}</span></div>
      ${correct ? `<p class="stars-big" aria-label="${earned} stars">${stars(earned)}<span class="dim">${stars(settings.tries - earned)}</span></p>` : ""}
      <div class="row center">
        ${correct ? "" : `<button class="btn icon-btn" id="hear" type="button"><span aria-hidden="true">🔊</span>Hear it</button>`}
        <button class="btn big primary next-btn" id="next" type="button">${isLast ? `<span aria-hidden="true">🏆</span> My stars` : `Next <span aria-hidden="true">➜</span>`}</button>
      </div>`;
    wireSoundButtons($(".word"), item);
    // Stop and Help stay as they were; the top bar shows the new score
    app.querySelector(".progress .earned").textContent = `★ ${session.results.reduce((t, r) => t + r.stars, 0)}`;

    const sayIt = () => (settings.spellOut ? saySOS(item) : sayWord(item.spelling));
    if (correct) { chimeRight(); later(() => sayPhrase(praise), 350); }
    else { chimeWrong(); later(sayIt, 400); $("#hear").onclick = sayIt; }

    const next = $("#next");
    next.focus();
    next.onclick = () => {
      if (isLast) return showSummary();
      session.i++;
      showLook();
    };
  }

  /* ---------- Summary ---------- */

  function saveTrialResult(s) {
    if (!TRIAL_MODE || !trial || s.trialRecorded) return "";
    const results = s.results || [];
    const record = {
      id: crypto.randomUUID(), ownerUid: trial.ownerUid, name: trial.name,
      workId: trial.workId || s.list.id || "", workTitle: s.list.title || trial.title || "",
      right: results.filter(r => r.correct).length, total: results.length,
      firstTry: results.filter(r => r.correct && !r.wrong.length).length,
      missed: results.filter(r => !r.correct || r.wrong.length).map(r => r.item.spelling || r.item.label || "Question").slice(0, 60),
      completedAt: Date.now()
    };
    try {
      const pending = JSON.parse(localStorage.getItem(TRIAL_PENDING_KEY) || "[]");
      pending.push(record);
      localStorage.setItem(TRIAL_PENDING_KEY, JSON.stringify(pending));
      s.trialRecorded = true;
      return `Result saved. ${trial.teacher || "Your teacher"} will see it after signing in again.`;
    } catch { return "This browser could not save the trial. Please show or print these results before leaving."; }
  }
  function finishTrial() {
    try { sessionStorage.removeItem(TRIAL_KEY); } catch { /* private mode */ }
    location.replace(`${location.origin}${location.pathname}#/teacher/trials`);
  }

  function showSummary() {
    newScreen();
    const all = session.results;
    const r = all.filter(x => !x.item.challenge);
    const challenges = all.filter(x => x.item.challenge);
    const right = r.filter(x => x.correct).length;
    const firstGo = r.filter(x => x.correct && !x.wrong.length).length;
    const earned = all.reduce((t, x) => t + x.stars, 0);
    const tricky = all.filter(x => !x.correct || x.wrong.length).map(x => x.item);
    const headline = right === r.length
      ? (firstGo === r.length ? "Perfect! Every word right first time!" : "You spelled every word!")
      : `You spelled ${right} out of ${plural(r.length, "word", "words")}!`;
    const challengeRight = challenges.filter(x => x.correct).length;
    const newStars = [...secureSounds(loadProgress())].filter(t => !session.secureBefore.has(t));
    const comingBack = session.preview ? 0 : all.filter(x => !(x.correct && !x.wrong.length)).length;
    const bestNotes = personalBests(session, firstGo, r.length);
    const reward = rewardWork(session, firstGo, r.length, bestNotes);

    // Which sounds went wrong on the first try, and in which words — the useful bit for the teacher
    const bySound = {};
    all.forEach(x => x.missed.forEach(tok => { (bySound[tok] = bySound[tok] || []).push(x.item.spelling); }));
    const soundRows = Object.entries(bySound).sort((a, b) => b[1].length - a[1].length);
    const trialNote = saveTrialResult(session);
    const bestWord = r.find(x => x.correct && !x.wrong.length);
    const wellLine = bestWord ? `⭐ You spelled “${esc(bestWord.item.spelling)}” right first time!`
      : right ? "⭐ You kept going until you got it. That's what counts!" : "⭐ You gave it a go, and every try helps your brain learn.";

    app.innerHTML = `
      <section class="panel summary" style="--accent:${esc(session.list.accent)}">
        ${previewBanner()}
        ${pipHTML("big", "cheer", "", "celebrate")}
        <h1>${esc(headline)}</h1>
        <p class="meta">${session.pupil ? `${esc(session.pupil)} · ` : ""}${esc(session.list.title)} · ★ ${earned} stars · ${firstGo} right first time</p>
        <p class="well-done" id="wellDone">${wellLine}</p>
        ${TRIAL_MODE ? `<p class="hint" role="status">${esc(trialNote)}</p>` : ""}
        ${REPORTING && !session.preview ? `<p class="sent no-print" id="sent" aria-live="polite">📤 Sending to your teacher…</p>` : ""}
        ${newStars.length ? `
          <div class="new-stars pop">
            <p>🎉 New sound ${newStars.length === 1 ? "star" : "stars"} for your collection!</p>
            ${newStars.map(t => `<span class="star-badge">⭐ ${esc(label(t))}</span>`).join("")}
            <a class="linklike" href="#/sounds">See all my sounds</a>
          </div>` : ""}
        ${rewardHTML(reward)}
        ${bestsHTML(bestNotes)}
        ${challenges.length ? `
          <p class="challenge-result">🔍 New words: <b>${challengeRight} of ${challenges.length}</b> right${challengeRight === challenges.length ? " — you can use the rule!" : ""}</p>` : ""}
        ${comingBack ? `<p class="hint">🔁 ${plural(comingBack, "word", "words")} will come back tomorrow for more practice.</p>` : ""}
        <details class="summary-details" id="summaryDetails"><summary>See all my words${soundRows.length ? " and sounds" : ""}</summary>
        ${soundRows.length ? `
          <div class="sound-report">
            <h2>Sounds to practise</h2>
            <ul>${soundRows.map(([tok, words]) => `
              <li><span class="chip">${esc(label(tok))}</span> ${esc(words.join(", "))}</li>`).join("")}
            </ul>
          </div>` : ""}
        <table class="results">
          <thead><tr><th>Word</th><th>Result</th><th>Tries</th></tr></thead>
          <tbody>
            ${all.map(x => `
              <tr class="${x.correct ? "" : "missed"}">
                <td class="rw">${esc(x.item.spelling)}${x.item.challenge ? ` <span class="new-tag">new</span>` : ""}</td>
                <td>${x.correct ? `<span class="star-cell">${stars(x.stars)}</span>` : `<span class="miss">Keep practising</span>`}</td>
                <td class="tries-cell">${x.wrong.length ? x.wrong.map(w => `<s>${esc(w)}</s>`).join(" ") : "—"}</td>
              </tr>`).join("")}
          </tbody>
        </table>
        </details>
        <div class="row center no-print" id="summaryActions">
          ${TRIAL_MODE ? `<button class="btn primary" id="trialFinish" type="button">Finished: hand back to ${esc(trial?.teacher || "your teacher")}</button>` : `
          ${tricky.length ? `<button class="btn primary" id="again-tricky">Practise the ${plural(tricky.length, "tricky word", "tricky words")}</button>` : ""}
          <button class="btn" id="again-all">Do this list again</button>
          <a class="btn" href="#/">Choose another list</a>`}
          <button class="btn" id="print">🖨️ Print</button>
        </div>
      </section>`;

    sayPhrase(right === r.length ? PHRASES.allRight : PHRASES.finished);
    if (TRIAL_MODE) $("#trialFinish").onclick = finishTrial;
    livePing(session, "end");
    session.ended = true;
    const my = phase;
    if (!session.preview) syncProgress(); // so the review words and stars are there on any device
    sendReport(session, true).then(sent => {
      const note = $("#sent");
      if (!note || my !== phase || sent === null) return;
      note.textContent = sent ? "✓ Sent to your teacher" : "Saved — it will reach your teacher when the internet is back.";
    });
    const list = session.list;
    if (!TRIAL_MODE && tricky.length) $("#again-tricky").onclick = () => startPractice(Object.assign({}, list, { title: `${list.title} — tricky words` }), tricky);
    if (!TRIAL_MODE) $("#again-all").onclick = () => startPractice(list, list.items, checksFor(list));
    $("#print").onclick = () => { const d = $("#summaryDetails"); if (d) d.open = true; window.print(); };
    // The next piece of work the teacher set, as the main button
    if (!TRIAL_MODE && CLASS && getPupil() && !session.preview) {
      fetchAssigned(getPupil()).then(entries => {
        if (phase !== my) return;
        const next = entries.map(resolveAssigned).filter(Boolean).find(l => l.href && !String(l.href).endsWith(`/${list.id}`));
        const row = $("#summaryActions");
        if (!next || !row) return;
        const a = document.createElement("a");
        a.className = "btn primary big"; a.href = next.href; a.textContent = `Next: ${next.title} ➜`;
        row.prepend(a);
      }).catch(() => {});
    }
  }

  /* ---------- Activities: writing, reading, listening and numeracy (content in activities.js) ---------- */

  const ACTIVITY_TRIES = 2;
  const norm = s => String(s).trim().toLowerCase().replace(/[‘’]/g, "'").replace(/[−–]/g, "-").replace(/\s+/g, " ").replace(/^0+(?=\d)/, "");

  const WORD_GAME_HOWTO = {
    code: ["Guess the hidden word. After each guess, green letters are in the right place, amber letters are in the word but somewhere else, and grey letters are not in it.", "The first letter is given. You have six tries, and a word we don't know doesn't use one up."],
    hunt: ["Guess the hidden word one letter at a time.", "Each miss unlocks a clue: what it means, a sentence, the word read aloud, then a spelling tip. Eight misses and the word is shown."],
    sort: ["Tap a word, then tap the group it belongs in. You can drag words too.", "After two tries, the right group glows."],
    cross: ["Read each clue and type the word into the crossword.", "Press Check to see which letters to fix. Show a letter if you're stuck."],
    grid: ["Join letters that touch to make words. Longer words score more points.", "There's no clock: finish when you're ready and try to beat your best."],
    target: ["Tap a number, a sign (+ − × ÷), then another number. The answer becomes a new tile. Keep going until you make the target.", "There's always a way. Undo or start again as often as you like, or ask for a step."],
    pairs: ["Twelve cards, six pairs. Tap two cards that are worth the same, like 1/2 and 0.5.", "Miss a card twice and its partner glows."],
    line: ["Tap where the number goes on the line, then press Check. Arrow keys move the marker too.", "Very close earns two stars, close earns one."]
  };
  // Word games for older pupils: a plain look with no mascot, whichever look the pupil has
  const plainGame = act => !!act && (act.area === "word-games" || act.area === "number-games");
  function showActivityStart(act) {
    document.title = `${act.title} · ${SITE.title}`;
    // Seconds per question when the activity is timed (the times tables check), so it can be lengthened or switched off
    if (act.timed === undefined) try { act.timed = (act.make().find(q => q.time) || {}).time || 0; } catch { act.timed = 0; }
    const timed = act.timed;
    app.innerHTML = `
      <section class="panel start" style="--accent:${esc(act.colour)}">
        ${TRIAL_MODE ? "" : `<a class="back" href="#/">← All activities</a>`}
        ${previewBanner()}
        ${plainGame(act) ? "" : `<div class="start-pip">${pipHTML("small", "bob", previewMode ? "" : START_LINE, "listen")}</div>`}
        ${forTeacher() ? `<p class="eyebrow">${act.icon} ${esc(act.level === "Senior" ? "Senior phase" : `${act.level} level`)} · ${esc(act.organiser)}</p>` : ""}
        <h1>${act.icon ? `<span aria-hidden="true">${act.icon}</span> ` : ""}${esc(act.title)}</h1>
        ${forTeacher() ? `<p class="tip">${esc(act.blurb)}</p>` : ""}
        ${/^g-canopy-run/.test(act.id) ? `<div class="canopy-mission"><strong>🌲 Pip's mission: reach the owl!</strong>
          <span>Catch lights ✦ · Cross rivers 🌉 · Find hidden friends 🍃 · Choose the path ↗</span>
          <small>Every answer opens the forest. Take your time; replay or use a clue whenever you need one.</small></div>`
          : /^g-canopy-/.test(act.id) ? `<div class="canopy-mission"><strong>🌟 Focused number practice with Pip</strong>
          <small>Six quick challenges for one skill. Replay or use a clue whenever you need one.</small></div>`
          : WORD_GAME_HOWTO[(act.id.match(/^(?:w|ng)-([a-z]+)/) || [])[1]] ? `<div class="wb-howto"><strong>How to play</strong>
          <span>${WORD_GAME_HOWTO[act.id.match(/^(?:w|ng)-([a-z]+)/)[1]][0]}</span><small>${WORD_GAME_HOWTO[act.id.match(/^(?:w|ng)-([a-z]+)/)[1]][1]}</small></div>`
          : /^w-build-/.test(act.id) ? `<div class="wb-howto"><strong>How to play</strong>
          <span>Read the meaning. Tap the parts in order to build the word, then press Check.</span>
          <small>Prefixes go at the start, suffixes at the end. Some words change their spelling where the parts join.</small></div>` : ""}
        ${/^g-(hopper|switch)-/.test(act.id) && teacherUnlocked() ? `<label class="field hopper-accent">How do you say r sounds?
          <select id="hopperAccent"${CLASS && CLASS.accent ? " disabled" : ""}>
            <option value="scottish">Scottish: hear the vowel and r separately (c · a · r)</option>
            <option value="english">English: ar, er, ir, or, ur count as one sound (c · ar)</option>
          </select></label>
          ${CLASS && CLASS.accent ? `<p class="hint">Set for ${esc(CLASS.name)} in Teacher → Classes.</p>` : ""}` : ""}
        ${timed ? `<fieldset class="time-choice"><legend>Time for each question</legend>
          ${[["normal", `${timed} seconds, like the real check`], ["double", `${timed * 2} seconds`], ["off", "No time limit"]].map(([v, t]) =>
            `<label class="check"><input type="radio" name="timeLimit" value="${v}"${settings.timeLimit === v ? " checked" : ""}> ${t}</label>`).join("")}
          </fieldset>` : ""}
        ${previewMode ? "" : `<div class="pupil" id="pupilBox"></div>`}
        <button class="btn big primary" id="go">${TRIAL_MODE ? "▶ Start trial" : previewMode ? "▶ Test this work" : "▶ Start"}</button>
      </section>`;
    app.querySelectorAll("[name=timeLimit]").forEach(r => { r.onchange = () => { settings.timeLimit = r.value; saveSettings(); }; });
    const go = $("#go");
    const box = $("#pupilBox");
    const accent = $("#hopperAccent");
    if (accent) {
      accent.value = R_SOUNDED ? "scottish" : "english";
      accent.onchange = () => { settings.accent = accent.value; saveSettings(); location.reload(); };
    }
    if (previewMode) { go.onclick = () => startActivity(act); go.focus(); return; }
    mountPupil(box, { onEnter: () => go.click() });
    (getPupil() ? go : box.querySelector(".pupil-name")).focus();
    go.onclick = () => { if (takePupilName(box)) startActivity(act); };
  }

  function startActivity(act) {
    const questions = act.make();
    if (!questions.length) { app.innerHTML = `<section class="panel start"><h1>Nothing to practise here yet</h1><a class="btn primary" href="#/">Back</a></section>`; return; }
    session = {
      list: { id: act.id, title: act.title, accent: act.colour }, activity: act, i: 0, results: [],
      pupil: TRIAL_MODE ? getPupil() : previewMode ? "" : getPupil(), sent: false, preview: previewMode, secureBefore: new Set(),
      bestsBefore: bestsSnapshot({ id: act.id }, true),
      items: questions.map(q => Object.assign({ spelling: q.label, tokens: [] }, q))
    };
    livePing(session, "start");
    if (act.decodable) showStoryRead(); else showQuestion();
  }

  // Plays a question's sound: a recorded word, a recording (with the device voice as back-up), or text
  // Every question is read out, so a child who can't read yet can still answer it
  const questionSay = q => q.say || (q.prompt ? { text: speakable(q.prompt) } : null);
  // A timed question's seconds, as chosen on the start screen: as set, doubled, or no limit (0)
  const questionTime = q => (!q.time || settings.timeLimit === "off" ? 0 : q.time * (settings.timeLimit === "double" ? 2 : 1));
  // An answer choice read out: a recorded word where there is one
  const sayOption = o => (/\s/.test(o) || !hasWordClip(o) ? sayLine(speakable(o)) : sayWord(o));

  function sayQuestion(q) {
    if (!q.say) return Promise.resolve();
    if (q.say.word) {
      // e.g. "Which word rhymes with this word?" (recorded), then the word itself
      const intro = q.say.intro && recPhrases.has(q.say.intro) ? [`audio/phrases/${q.say.intro}.mp3`, 350] : [];
      return hasWordClip(q.say.word) ? orSpeak(intro.concat(wordClip(q.say.word)), q.say.word) : sayWord(q.say.word);
    }
    if (q.say.clip) return orSpeak([q.say.clip], q.say.text || "");
    return sayLine(q.say.text);
  }
  /* ---------- Reading aloud: one sentence at a time, at the pupil's own speed ---------- */

  // Pupils choose the speed themselves, so they can read along rather than be read to.
  // It's remembered on the device.
  // Stretching the recording makes it muddy. Slow keeps Eponine at her natural pace
  // and gives the pupil a longer pause between sentences instead. A device voice is made on the
  // spot, so it can slow down cleanly: that's the last number.
  const READ_SPEEDS = [["slow", 1, "🐢 Slow", 0.65], ["steady", 0.94, "🙂 Steady", 0.8], ["normal", 1, "🐇 Normal", 1]];
  const READ_KEY = "popspell-read-speed";
  const readSpeed = () => {
    let key = "";
    try { key = localStorage.getItem(READ_KEY) || ""; } catch { /* private mode */ }
    return READ_SPEEDS.find(s => s[0] === key) || READ_SPEEDS[1];
  };
  // Sentences end at . ! or ? (and a closing quote) before a capital letter, so speech stays
  // with its speaker: "Get the cat!" said Mum. Keep in step with split_sentences in tools/make_audio.py
  const sentencesOf = text => (text.match(/[\s\S]+?[.!?]+["”]?(?=\s+["“]?[A-Z]|\s*$)/g) || [text]).map(s => s.trim()).filter(Boolean);
  const sentenceClipOf = (p, n) => `audio/passages/${encodeURIComponent(p.id)}-s${n + 1}.mp3`;
  // An exam text beside its question: the title and source, then the text (poems and plays keep their lines)
  const examTextHTML = p => {
    const mark = html => (p.mark ? html.replace(esc(p.mark), m => `<mark>${m}</mark>`) : html);
    // a long poem (Burns) goes in two columns, and a text over 200 words a little smaller, so it fits beside the question
    const long = p.kind === "poem" && p.text.split("\n").length > 20 ? " long" : p.text.split(/\s+/).length > 200 ? " wordy" : "";
    return `<div class="passage exam-text${long}" id="examText"><p class="ex-head"><b>${esc(p.title)}</b> · ${esc(p.by)}</p>
    ${mark(p.text.split(/\n\n+/).map(par => `<p>${esc(par).replace(/\n/g, "<br>")}</p>`).join(""))}</div>`;
  };
  const readAlongHTML = p => sentencesOf(p.text).map((s, n) => `<span class="ra-s" data-s="${n}">${esc(s)}</span>`).join(" ");

  let readRun = 0; // each reading gets a number, so a newer one (or Stop) ends the old one
  async function readAlong(p, box, from = 0) {
    const run = ++readRun;
    const my = phase; // moving to another screen ends the reading too
    const [mode, speed, , deviceSpeed] = readSpeed();
    const parts = sentencesOf(p.text);
    const mark = n => box && box.querySelectorAll(".ra-s").forEach(el => el.classList.toggle("reading", Number(el.dataset.s) === n));
    for (let n = from; n < parts.length; n++) {
      if (run !== readRun || my !== phase) return;
      mark(n);
      const ok = !useRecorded()
        ? await speak(parts[n], settings.rate * deviceSpeed)
        : await orSpeak([sentenceClipOf(p, n)], parts[n], settings.rate * deviceSpeed, speed);
      if (run !== readRun || my !== phase || ok === null) return;
      await new Promise(r => setTimeout(r, mode === "slow" ? 1100 : mode === "steady" ? 450 : 300));
    }
    if (run === readRun) mark(-1);
  }
  const stopReading = () => { readRun++; stopRecorded(); if (synth) synth.cancel(); };

  const readControlsHTML = label => `
    <div class="read-controls">
      <button type="button" class="btn small" data-read="go">${label}</button>
      <button type="button" class="btn small" data-read="stop" hidden>⏹ Stop</button>
      <span class="read-speed" role="group" aria-label="Reading speed">${READ_SPEEDS.map(([key, , text]) =>
        `<button type="button" class="speed-btn" data-speed="${key}" aria-pressed="${readSpeed()[0] === key}">${text}</button>`).join("")}</span>
      <small class="read-speed-note" aria-live="polite">${readSpeed()[0] === "slow" ? "Slow keeps Eponine clear and adds a longer pause after each sentence." : ""}</small>
    </div>`;
  // Read it / Stop, the speed buttons, and tapping a sentence to hear it from there
  function wireReadAlong(box, p) {
    const go = box.querySelector('[data-read="go"]');
    const stop = box.querySelector('[data-read="stop"]');
    const reading = on => { go.hidden = on; stop.hidden = !on; };
    const start = from => {
      reading(true);
      const done = readAlong(p, box, from);
      const mine = readRun;
      return done.then(() => { if (mine === readRun) reading(false); });
    };
    go.onclick = () => start(0);
    stop.onclick = () => { stopReading(); reading(false); box.querySelectorAll(".ra-s").forEach(el => el.classList.remove("reading")); };
    box.querySelectorAll(".ra-s").forEach(el => { el.onclick = () => start(Number(el.dataset.s)); });
    box.querySelectorAll("[data-speed]").forEach(b => {
      b.onclick = () => {
        try { localStorage.setItem(READ_KEY, b.dataset.speed); } catch { /* private mode */ }
        box.querySelectorAll("[data-speed]").forEach(x => x.setAttribute("aria-pressed", x === b));
        box.querySelector(".read-speed-note").textContent = b.dataset.speed === "slow"
          ? "Slow keeps Eponine clear and adds a longer pause after each sentence." : "";
        // Already reading? Carry on from the same sentence at the new speed
        const now = box.querySelector(".ra-s.reading");
        if (!stop.hidden) start(now ? Number(now.dataset.s) : 0);
      };
    });
    return { start };
  }

  // Dictation: every word spelled right (in any order), a capital letter at the start, an end mark
  function markDictation(attempt, answer) {
    const clean = w => w.toLowerCase().replace(/[^a-z']/g, "");
    const pool = attempt.split(/\s+/).map(clean).filter(Boolean);
    const wrongWords = [];
    answer.split(/\s+/).forEach(w => {
      const c = clean(w);
      if (!c) return;
      const at = pool.indexOf(c);
      if (at >= 0) pool.splice(at, 1); else wrongWords.push(w.replace(/[^A-Za-z']/g, ""));
    });
    const capital = /^[A-Z]/.test(attempt.trim());
    const endMark = /[.!?]["”]?$/.test(attempt.trim());
    const problems = wrongWords.map(w => `spelling: ${w.toLowerCase()}`)
      .concat(capital ? [] : ["capital letters"]).concat(endMark ? [] : ["full stops"]);
    return { right: !problems.length, wrongWords, capital, endMark, problems };
  }

  function showQuestion() {
    const my = newScreen();
    const act = session.activity;
    const q = session.items[session.i];
    const time = questionTime(q);
    if (q.kind === "map") return showSoundHopper(q);
    if (q.kind === "switch") return showSoundSwitch(q);
    if (q.kind === "canopy") return showCountingCanopy(q);
    if (q.kind === "build") return showWordBuilder(q);
    if (q.kind === "codeword") return showCodeWord(q);
    if (q.kind === "hunt") return showLetterHunt(q);
    if (q.kind === "sort") return showWordSort(q);
    if (q.kind === "crossword") return showCrossword(q);
    if (q.kind === "grid") return showLetterGrid(q);
    if (q.kind === "target") return showMakeTarget(q);
    if (q.kind === "pairs") return showEqualPairs(q);
    if (q.kind === "numline") return showNumberLine(q);
    if (!q.say) q.say = questionSay(q);
    // Answers made of words can be heard too (not bare numbers or punctuation)
    const hearOptions = q.kind === "choice" && q.sayOptions !== false && (q.sayOptions || q.options.some(o => /[a-z]{2}/i.test(o)));
    const wrong = [];
    let missed = [];
    // An exam question (the English exam climb) brings its own text: shown beside it, always open,
    // to be read by the pupil as in the exam (it isn't read aloud)
    const passage = act.passage || q.passage;
    // A story the child reads by themselves can be read again with its sound buttons, but not
    // read to them: otherwise "I've read it" and "Read it to me" would answer it by listening
    const passageBox = passage && passage.exam ? examTextHTML(passage) : passage ? (act.listen
      ? `<div class="passage listen" id="passageBox">${readControlsHTML("🔊 Play the story again")}</div>`
      : act.decodable
      ? `<details class="passage" id="storyBox"><summary>📖 ${esc(passage.title)} — read it again</summary>
          <div class="story-text">${storyHTML(passage)}</div></details>`
      : `<details class="passage" id="passageBox"${session.i === 0 || storySideBySide() ? " open" : ""}><summary>📖 ${esc(passage.title)} — read the story</summary>
          <p class="read-along">${readAlongHTML(passage)}</p>${readControlsHTML("🔊 Read it to me")}</details>`) : "";
    const optionHTML = (opt, i) => `
      <div class="q-option-wrap">
        <button type="button" class="q-option" data-opt="${i}">${esc(opt)}</button>
        ${hearOptions ? `<button type="button" class="q-hear" data-hear="${i}" aria-label="Hear ${esc(opt)}">🔊</button>` : ""}
      </div>`;
    app.innerHTML = `
      <section class="panel practice activity${passage && !act.listen ? " with-story" : ""}${q.exam ? ` exam-q${passage ? " exam-has-text" : ""}` : ""}" style="--accent:${esc(act.colour)}">
        <h1 class="sr-only">${esc(session.list.title)}</h1>
        ${progressHTML()}
        ${time ? `<div class="mtc-bar" aria-hidden="true"><span style="animation-duration:${time}s"></span></div>` : ""}
        <div class="q-layout">
        ${passageBox}
        <div class="q-side">
        <p class="phase q-prompt${q.time ? " mtc-q" : ""}">${esc(q.prompt)}</p>
        ${q.html || ""}
        ${q.say && !time ? `<div class="row center"><button class="btn icon-btn" id="hearQ"><span aria-hidden="true">🔊</span>Hear it</button></div>` : ""}
        ${q.kind === "choice"
          ? `<div class="q-options">${q.options.map(optionHTML).join("")}</div>`
          : `<form class="spell-form" id="qForm" autocomplete="off">
              <label for="qAnswer" class="sr-only">Your answer</label>
              ${q.kind === "dictation"
                ? `<textarea id="qAnswer" class="answer dictation" rows="2" autocapitalize="sentences" spellcheck="false"></textarea>`
                : `<input id="qAnswer" class="answer" type="text" inputmode="${q.input === "numeric" || q.input === "decimal" ? q.input : "text"}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" maxlength="40">`}
              <button class="btn primary" type="submit">Check ✓</button></form>`}
        <p class="feedback" id="feedback" aria-live="polite"></p>
        </div></div>
      </section>`;
    wireStop();
    if ($("#hearQ")) $("#hearQ").onclick = () => sayQuestion(q);
    const reader = $("#passageBox") ? wireReadAlong($("#passageBox"), passage) : null;
    app.querySelectorAll("#storyBox .sw").forEach(b => { b.onclick = () => sayWord(b.dataset.word); });
    // Timed questions (the multiplication tables check) aren't read out: the time starts at once
    if (time) { /* silent */ }
    // Listening activities start with the story (first question) or the question's own sound
    else if (act.listen && session.i === 0) reader.start(0).then(() => my === phase && sayQuestion(q));
    else sayQuestion(q);

    let finished = false;
    const finish = correct => {
      finished = true;
      const earned = correct ? ACTIVITY_TRIES - wrong.length : 0;
      session.results.push({ item: q, correct, wrong: wrong.slice(), stars: earned,
        missed: correct && !wrong.length ? [] : (missed.length ? missed : [q.skill]) });
      if (!session.preview) countGo();
      livePing(session, "word", { word: q.label, ok: correct && !wrong.length });
      const isLast = session.i === session.items.length - 1;
      const fb = $("#feedback");
      fb.className = `feedback ${correct ? "good" : "oops"}`;
      fb.innerHTML = correct
        ? `${esc(pick(q.kind === "dictation" ? PRAISE : ACTIVITY_PRAISE)[1])} <span class="stars-inline">${stars(earned)}</span>`
        : q.kind === "dictation"
          ? `The sentence was: <b>${esc(q.answer)}</b>`
          : `The answer is <b>${esc(q.answer)}</b>${/[.!?]$/.test(q.answer) ? "" : "."} ${esc(q.explain || "")}`;
      if (correct) chimeRight(); else chimeWrong();
      // Said as well as shown: praise, or the answer and why. Timed questions move on by themselves
      // after 3 seconds, as in the real check, so they aren't talked over.
      if (!time) later(() => (correct ? sayPhrase(pick(q.kind === "dictation" ? PRAISE : ACTIVITY_PRAISE))
        : sayLine(window.PopSpeech.answerLine(q))), 350);
      app.querySelectorAll(".q-option, #qForm button, #qAnswer").forEach(el => { el.disabled = true; });
      const next = document.createElement("div");
      next.className = "row center";
      next.innerHTML = `<button class="btn big primary" id="nextQ">${isLast ? "See my stars 🏆" : "Next →"}</button>`;
      fb.after(next);
      $("#nextQ").focus();
      $("#nextQ").onclick = () => {
        if (isLast) return showActivitySummary();
        session.i++;
        showQuestion();
      };
      if (time && !isLast) later(() => { if (my === phase) $("#nextQ").click(); }, 3000);
    };
    const tryAgain = text => {
      chimeWrong();
      $("#feedback").className = "feedback oops";
      $("#feedback").textContent = text;
      later(() => sayPhrase(PHRASES.tryAgain), 300);
    };

    if (q.kind === "choice") {
      app.querySelectorAll("[data-hear]").forEach(b => { b.onclick = () => sayOption(q.options[Number(b.dataset.hear)]); });
      app.querySelectorAll(".q-option").forEach(b => {
        b.onclick = () => {
          const value = q.options[Number(b.dataset.opt)];
          if (norm(value) === norm(q.answer)) { b.classList.add("right"); return finish(true); }
          wrong.push(value);
          b.classList.add("wrong");
          b.disabled = true;
          if (wrong.length >= ACTIVITY_TRIES) return finish(false);
          tryAgain("🔁 Not quite. Have another go.");
        };
      });
      return;
    }

    const input = $("#qAnswer");
    input.focus();
    // When the time runs out, whatever has been typed is the answer (one go only)
    if (time) later(() => {
      if (finished || my !== phase) return;
      const value = input.value.trim();
      const right = Boolean(value) && norm(value) === norm(q.answer);
      if (!right) wrong.push(value || "no answer");
      $("#feedback").before(Object.assign(document.createElement("p"), { className: "mtc-up", textContent: "⏰ Time's up" }));
      finish(right);
    }, time * 1000);
    $("#qForm").onsubmit = e => {
      e.preventDefault();
      const value = input.value.trim();
      if (!value) return input.focus();
      let right;
      if (q.kind === "dictation") {
        const m = markDictation(value, q.answer);
        right = m.right;
        missed = m.problems;
        if (!right && wrong.length + 1 < ACTIVITY_TRIES) {
          wrong.push(value);
          const tips = [];
          if (m.wrongWords.length) tips.push(`check the spelling of ${m.wrongWords.length === 1 ? "one word" : `${m.wrongWords.length} words`}`);
          if (!m.capital) tips.push("start with a capital letter");
          if (!m.endMark) tips.push("end with a full stop");
          tryAgain(`Nearly — ${tips.join(", ")}. Listen again and try once more.`);
          later(() => sayQuestion(q), 400);
          return;
        }
      } else {
        right = [q.answer].concat(q.accept || []).some(a => norm(a) === norm(value));
        if (!right && !q.time && wrong.length + 1 < ACTIVITY_TRIES) {
          wrong.push(value);
          input.value = "";
          input.focus();
          return tryAgain("🔁 Not quite. Have another go.");
        }
      }
      if (!right) wrong.push(value);
      finish(right);
    };
  }

  /* ---------- Game feel: music, sparkles and Pip's moves, shared by Pip's games ---------- */
  // All of it is decoration: silent when Settings turns sounds off, still when the device asks
  // for reduced motion, and nothing in it is needed to play or to understand the feedback.
  let gameAudio = null;
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319]; // a happy pentatonic scale
  function gameCtx() {
    if (!settings.sounds) return null; // Settings: "Play sounds for right and wrong answers"
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return null;
      gameAudio = gameAudio || new Audio();
      if (gameAudio.state === "suspended") gameAudio.resume();
      return gameAudio;
    } catch { return null; }
  }
  // A soft wooden pluck, like a marimba bar
  function pluck(freq, delay = 0, volume = 0.16, length = 0.4) {
    const ctx = gameCtx();
    if (!ctx) return;
    try {
      const t = ctx.currentTime + delay;
      const out = ctx.createGain();
      out.gain.setValueAtTime(0.0001, t);
      out.gain.exponentialRampToValueAtTime(volume, t + 0.008);
      out.gain.exponentialRampToValueAtTime(0.0001, t + length);
      out.connect(ctx.destination);
      for (const [mult, type, level] of [[1, "triangle", 1], [4, "sine", 0.18]]) {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq * mult;
        gain.gain.value = level;
        osc.connect(gain).connect(out);
        osc.start(t);
        osc.stop(t + length + 0.05);
      }
    } catch { /* sound is optional */ }
  }
  const fx = {
    note: step => pluck(SCALE[Math.max(0, Math.min(SCALE.length - 1, step))]),
    tune: (steps, gap = 0.1) => steps.forEach((s, i) => pluck(SCALE[s], i * gap, 0.15, 0.5)),
    // Gentle and low, never a buzzer
    oops: () => { pluck(220, 0, 0.1, 0.25); pluck(185, 0.11, 0.09, 0.35); },
    win: () => fx.tune([5, 7, 9, 12, 9, 12], 0.09),
    splash() {
      const ctx = gameCtx();
      if (!ctx) return;
      try {
        const length = Math.floor(ctx.sampleRate * 0.28);
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
        const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
        source.buffer = buffer;
        filter.type = "bandpass";
        filter.frequency.value = 1100;
        gain.gain.value = 0.22;
        source.connect(filter).connect(gain).connect(ctx.destination);
        source.start();
      } catch { /* sound is optional */ }
    },
    buzz: () => { try { navigator.vibrate?.(12); } catch { /* haptics are optional */ } },
    // Restart a one-off CSS animation on an element
    pop(el, name = "fx-pop") {
      if (!el) return;
      el.classList.remove(name);
      void el.offsetWidth;
      el.classList.add(name);
    },
    // A shower of sparkles from a point inside host (which must be position: relative)
    burst(host, x, y, count = 16, chars = ["✦", "★", "♪", "✧", "♫"]) {
      if (!host || calm()) return;
      const colours = ["#ffd23f", "#ff4f9a", "#3fc5f0", "#7ed957", "#b28dff"];
      for (let i = 0; i < count; i++) {
        const spark = document.createElement("span");
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
        const reach = 55 + Math.random() * 75;
        spark.className = "fx-spark";
        spark.setAttribute("aria-hidden", "true");
        spark.textContent = chars[i % chars.length];
        spark.style.cssText = `left:${x}px;top:${y}px;color:${colours[i % colours.length]};`
          + `--dx:${Math.round(Math.cos(angle) * reach)}px;--dy:${Math.round(Math.sin(angle) * reach - 35)}px;--spin:${Math.round(Math.random() * 360 - 180)}deg`;
        host.appendChild(spark);
        setTimeout(() => spark.remove(), 1000);
      }
    },
    // A star (or seed) that flies from one element into another, for the counter in the corner
    fly(from, to, text, done) {
      if (!from || !to || calm()) return done && done();
      const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
      const star = document.createElement("span");
      star.className = "fx-fly";
      star.setAttribute("aria-hidden", "true");
      star.textContent = text;
      star.style.cssText = `left:${a.left + a.width / 2}px;top:${a.top + a.height / 3}px;`
        + `--dx:${Math.round(b.left + b.width / 2 - a.left - a.width / 2)}px;--dy:${Math.round(b.top + b.height / 2 - a.top - a.height / 3)}px`;
      document.body.appendChild(star);
      setTimeout(() => { star.remove(); if (done) done(); }, 750);
    }
  };
  // Sound Switch and Counting Canopy's taps, now in the same wooden voice
  function hopperTone(pitch) {
    pluck(pitch * 1.4, 0, pitch < 260 ? 0.1 : 0.15, 0.3);
    fx.buzz();
  }

  // Glow seeds for Pip's Forest, from any of Pip's games. One entry per game played, so saved
  // progress stays small; placement games, teacher previews and quick trials earn none.
  function awardGameSeeds(s, count, kind = "canopy") {
    if (s.preview || TRIAL_MODE || isAssessment(s.activity?.id)) return false;
    s.forestRunId ||= `${kind}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    saveForestState(FOREST.award(forestState(), s.forestRunId, Math.min(20, count)));
    return true;
  }

  // Sound Hopper: count the sounds, build the bridge plank by plank, and Pip hops across.
  // Every river looks a little different, Pip walks the bridge as it grows, perfect bridges
  // in a row make a streak, and each crossing grows a glow seed for Pip's Forest.
  // The activity result still uses the usual teacher report, help button and personal best.
  const HOPPER_MOODS = [
    { sky: "morning", critter: "🐟", line: "Help Pip cross!" },
    { sky: "day", critter: "🦆", line: "Another river to cross!" },
    { sky: "breezy", critter: "🐸", line: "Hop, hop, hooray! Next river!" },
    { sky: "sunset", critter: "🐢", line: "The sun is going down. Keep going!" },
    { sky: "night", critter: "🦉", line: "Night river! Listen carefully." },
    { sky: "rainbow", critter: "🐬", line: "The last river! Treasure ahead!" }
  ];
  function showSoundHopper(q) {
    const act = session.activity;
    const wrong = [];
    const missed = new Set();
    const rejected = q.tokens.map(() => new Set());
    const locked = new Set();
    let beats = 0;
    let active = 0;
    let finished = false;
    const isLast = session.i === session.items.length - 1;
    const mood = isLast ? HOPPER_MOODS[5] : HOPPER_MOODS[session.i % 5];
    const seedsSoFar = session.results.length + (session.bonusSeeds || 0);
    const streak = session.hopStreak || 0;
    const counts = !session.preview && !TRIAL_MODE && !isAssessment(act.id);
    app.innerHTML = `
      <section class="panel practice activity hopper" style="--accent:${esc(act.colour)}">
        ${progressHTML()}
        <div class="game-trail" aria-label="River crossings">${session.items.map((_, i) =>
          `<span class="trail-stone ${i < session.i ? "done" : i === session.i ? "current" : ""}" aria-label="Crossing ${i + 1}${i < session.i ? " complete" : i === session.i ? " current" : ""}">${i < session.i ? "✓" : i === session.items.length - 1 ? "🎁" : i + 1}</span>`).join("")}</div>
        <div class="hopper-scene sky-${mood.sky}" id="hopperScene" aria-label="Help Pip cross the musical river">
          <span class="hopper-sun" aria-hidden="true"></span>
          ${mood.sky === "night" ? `<span class="hopper-night-stars" aria-hidden="true">✦ · ✧ · ✦ · ✧</span>` : ""}
          <div class="hopper-wave" id="hopperWave" aria-hidden="true"><span></span><span></span><span></span></div>
          <div class="hopper-river" aria-hidden="true">♪ &nbsp; ♫ &nbsp; ♪ &nbsp; ♫</div>
          <span class="hopper-critter" id="hopperCritter" aria-hidden="true">${mood.critter}</span>
          <div class="hopper-stones" id="hopperStones" aria-hidden="true"></div>
          <div class="hopper-bank left" aria-hidden="true"></div><div class="hopper-bank right" aria-hidden="true"></div>
          <span class="hopper-goal" id="hopperGoal" aria-hidden="true">${isLast ? "🎁" : "🌼"}</span>
          <div class="hopper-bridge" id="hopperBridge" aria-hidden="true">${q.tokens.map((_, i) => `<span class="bridge-plank" data-plank="${i}"></span>`).join("")}</div>
          <img class="hopper-creature" id="hopperCreature" src="assets/brand/pip-hop-small.webp"
            alt="Pip, the sound hopper" width="88" height="88">
          ${counts ? `<span class="hopper-seeds" id="hopperSeeds" aria-label="${seedsSoFar} glow seeds this game">✨ <b>${seedsSoFar}</b></span>` : ""}
          ${streak >= 2 ? `<span class="hopper-streak" id="hopperStreak">🎵 ${streak} perfect in a row</span>` : `<span class="hopper-streak" id="hopperStreak" hidden></span>`}
          <div class="hopper-reward" id="hopperReward" aria-live="polite"></div>
        </div>
        <h1 class="hopper-title">${mood.line}</h1>
        <div class="hopper-head">
          <p class="hopper-instruction" id="hopperInstruction">Listen to the word. Tap the drum once for every sound you hear.</p>
          <button type="button" class="btn small" id="hearQ">🔊 Hear it again</button>
        </div>
        <div class="hopper-beats" id="beatPhase">
          <button type="button" class="beat-pad" id="beatPad" aria-label="Tap once for a sound">🥁<span>Tap a sound</span></button>
          <div class="beat-side">
            <div class="beat-dots" id="beatDots" aria-live="polite">No sounds yet</div>
            <div class="row center"><button type="button" class="btn" id="beatUndo" disabled>Undo one</button>
              <button type="button" class="btn primary" id="beatCheck" disabled>Check my sounds</button></div>
          </div>
        </div>
        <div class="map-game" id="mapPhase" hidden>
          <p class="hint">Tap a tile, or drag it into the highlighted sound box.</p>
          <div class="map-slots" role="group" aria-label="Sound boxes">${q.tokens.map((_, i) =>
            `<button type="button" class="map-slot" data-slot="${i}" aria-label="Sound ${i + 1}, empty"><span class="map-number">Sound ${i + 1}</span><span class="map-value">?</span></button>`).join("")}</div>
          <div class="map-choices" id="mapChoices" role="group" aria-label="Letter tiles"></div>
        </div>
        <p class="feedback" id="feedback" aria-live="polite"></p>
      </section>`;
    // The game fills the screen: the site's top bar and footer step aside until the next screen
    document.body.classList.add("playing-game");
    window.scrollTo(0, 0);
    wireStop();
    const scene = $("#hopperScene");
    const pip = $("#hopperCreature");
    const stones = $("#hopperStones");
    const feedback = $("#feedback");
    const slots = [...app.querySelectorAll(".map-slot")];
    const planks = [...app.querySelectorAll(".bridge-plank")];
    const sayAgain = () => {
      const wave = $("#hopperWave");
      wave.classList.remove("pulse");
      void wave.offsetWidth;
      wave.classList.add("pulse");
      sayQuestion(q);
    };
    $("#hearQ").onclick = sayAgain;
    sayAgain();
    // Pip hops to a spot in the scene: a plank's middle, or the far bank
    const hopTo = (left, up) => {
      pip.style.left = `${Math.round(left)}px`;
      pip.style.bottom = up == null ? "" : `${Math.round(up)}px`;
      fx.pop(pip, "fx-hop");
    };
    const critterJump = () => fx.pop($("#hopperCritter"), "jump");

    // Beats: each tap drops a stepping stone in the river, a note higher each time
    const renderBeats = () => {
      $("#beatDots").textContent = beats ? "● ".repeat(beats).trim() : "No sounds yet";
      $("#beatUndo").disabled = beats === 0;
      $("#beatCheck").disabled = beats === 0;
      const have = stones.children.length;
      for (let i = have; i < beats; i++) {
        const stone = document.createElement("i");
        stone.style.left = `${27 + i * 7}%`;
        stones.appendChild(stone);
      }
      for (let i = have; i > beats; i--) stones.lastElementChild?.remove();
    };
    $("#beatPad").onclick = () => {
      if (beats >= 8) return;
      beats++;
      fx.note(beats + 1);
      fx.buzz();
      fx.pop($("#beatPad"), "hit");
      renderBeats();
      fx.pop(stones.lastElementChild, "plop");
    };
    $("#beatUndo").onclick = () => { beats = Math.max(0, beats - 1); renderBeats(); };
    $("#beatCheck").onclick = () => {
      if (beats !== q.tokens.length) {
        if (wrong.length < 6) wrong.push(`counted ${beats} sounds`);
        missed.add("segmenting sounds");
        feedback.className = "feedback oops";
        feedback.textContent = `You tapped ${beats}. Listen once more and tap once for each sound.`;
        [...stones.children].forEach(stone => stone.classList.add("sink"));
        later(() => { beats = 0; renderBeats(); }, calm() ? 0 : 500);
        $("#beatUndo").disabled = $("#beatCheck").disabled = true;
        fx.oops();
        critterJump();
        sayAgain();
        return;
      }
      fx.tune([4, 6, 8]);
      [...stones.children].forEach(stone => stone.classList.add("glow"));
      later(() => {
        stones.innerHTML = "";
        $("#beatPhase").hidden = true;
        $("#mapPhase").hidden = false;
        scene.classList.add("mapping");
        $("#hopperInstruction").textContent = `${beats} sounds! Now choose the letters for each one.`;
        renderChoices();
        slots[0].focus();
      }, calm() ? 0 : 450);
      feedback.className = "feedback good";
      feedback.textContent = "Great listening. Build Pip's bridge!";
    };

    const renderChoices = () => {
      slots.forEach((slot, i) => {
        slot.classList.toggle("active", i === active && !locked.has(i));
        slot.classList.toggle("ok", locked.has(i));
        slot.disabled = locked.has(i);
        slot.setAttribute("aria-label", `Sound ${i + 1}${locked.has(i) ? `, ${label(q.tokens[i])}, correct` : ", empty"}`);
      });
      planks.forEach((plank, i) => plank.classList.toggle("next", i === active && !locked.has(i)));
      const choices = q.optionsBySlot[active] || [];
      $("#mapChoices").innerHTML = choices.map((token, i) =>
        `<button type="button" class="map-choice" data-choice="${i}" draggable="true" ${rejected[active].has(token) ? "disabled" : ""}>${esc(label(token))}</button>`).join("");
      app.querySelectorAll(".map-choice").forEach(button => {
        const token = choices[Number(button.dataset.choice)];
        button.onclick = () => chooseTile(token, button);
        button.ondragstart = event => event.dataTransfer.setData("text/plain", token);
      });
    };
    // Pip walks out along the bridge as far as it is built from the near bank
    const walkBridge = () => {
      let reach = -1;
      while (locked.has(reach + 1)) reach++;
      if (reach < 0) return;
      const plank = planks[reach], bridge = $("#hopperBridge");
      hopTo(bridge.offsetLeft + plank.offsetLeft + plank.offsetWidth / 2 - pip.offsetWidth / 2,
        scene.offsetHeight - bridge.offsetTop - bridge.offsetHeight + plank.offsetHeight - 4);
    };
    const chooseTile = (token, button) => {
      if (finished || locked.has(active) || rejected[active].has(token) || !q.optionsBySlot[active].includes(token)) return;
      if (token !== q.tokens[active]) {
        if (wrong.length < 6) wrong.push(`sound ${active + 1}: ${label(token)}`);
        missed.add(q.tokens[active]);
        rejected[active].add(token);
        feedback.className = "feedback oops";
        feedback.textContent = `That tile doesn't write sound ${active + 1} in this word. Listen and try another.`;
        fx.oops();
        fx.pop(button, "shake");
        fx.pop(planks[active], "shake");
        critterJump();
        later(renderChoices, calm() ? 0 : 380);
        return;
      }
      locked.add(active);
      const slot = slots[active];
      slot.querySelector(".map-value").textContent = label(token);
      fx.pop(slot, "fx-pop");
      const plank = planks[active];
      plank.textContent = label(token);
      plank.classList.add("built", token.includes("_") || /[aeiou]/.test(token) ? "vowel" : token.length > 1 ? "digraph" : "consonant");
      fx.pop(plank, "drop");
      fx.note(3 + locked.size * 2);
      fx.splash();
      fx.burst(scene, $("#hopperBridge").offsetLeft + plank.offsetLeft + plank.offsetWidth / 2, $("#hopperBridge").offsetTop, 6, ["✦", "✧"]);
      walkBridge();
      feedback.className = "feedback good";
      feedback.textContent = token.length > 1 ? `${label(token)} writes one sound. The bridge is growing!` : "That sound is mapped. Keep building!";
      if (locked.size === q.tokens.length) return finishHopper();
      active = q.tokens.findIndex((_, i) => !locked.has(i));
      renderChoices();
      slots[active].focus();
    };
    slots.forEach((slot, i) => {
      slot.onclick = () => { if (!locked.has(i)) { active = i; renderChoices(); } };
      slot.ondragover = event => { if (!locked.has(i)) event.preventDefault(); };
      slot.ondrop = event => {
        event.preventDefault();
        if (!locked.has(i)) { active = i; chooseTile(event.dataTransfer.getData("text/plain")); }
      };
    });

    function finishHopper() {
      if (finished) return;
      finished = true;
      const perfect = !wrong.length;
      const earned = perfect ? 2 : 1;
      session.results.push({ item: q, correct: true, wrong: wrong.slice(), stars: earned, missed: [...missed] });
      if (!session.preview) countGo();
      livePing(session, "word", { word: q.label, ok: perfect });
      // A streak of perfect bridges; every third one in a row grows a bonus seed
      session.hopStreak = perfect ? (session.hopStreak || 0) + 1 : 0;
      const bonus = perfect && session.hopStreak % 3 === 0;
      if (bonus) session.bonusSeeds = (session.bonusSeeds || 0) + 1;
      const seeds = session.results.length + (session.bonusSeeds || 0);
      const saved = awardGameSeeds(session, seeds, "hopper");
      scene.classList.add("crossed");
      app.querySelectorAll(".map-slot, .map-choice").forEach(el => { el.disabled = true; });
      later(() => {
        pip.src = "assets/brand/pip-celebrate-small.webp";
        hopTo(scene.offsetWidth - pip.offsetWidth - scene.offsetWidth * 0.04, null);
        fx.win();
        later(() => {
          fx.burst(scene, scene.offsetWidth * 0.85, scene.offsetHeight * 0.45, perfect ? 22 : 14);
          fx.pop($("#hopperGoal"), "open");
          if (isLast) fx.burst(scene, scene.offsetWidth * 0.88, scene.offsetHeight * 0.6, 18, ["💎", "⭐", "✨", "🌟"]);
        }, calm() ? 0 : 380);
      }, calm() ? 0 : 260);
      $("#hopperReward").textContent = bonus ? "🎵 Three perfect! Bonus seed!" : perfect ? "✨ 💎 Perfect bridge!" : "♪ Bridge built!";
      fx.pop($("#hopperReward"), "fx-pop");
      const streakBadge = $("#hopperStreak");
      if (session.hopStreak >= 2) {
        streakBadge.hidden = false;
        streakBadge.textContent = `🎵 ${session.hopStreak} perfect in a row`;
        fx.pop(streakBadge, "fx-pop");
      } else streakBadge.hidden = true;
      // Stars fly to the counter in the corner; the glow seed lands in the scene's seed jar
      const counter = app.querySelector(".progress .earned");
      later(() => fx.fly(pip, counter, "★", () => {
        if (!counter) return;
        const total = session.results.reduce((t, r) => t + r.stars, 0);
        counter.textContent = `★ ${total}`;
        counter.setAttribute("aria-label", `${total} stars`);
        fx.pop(counter, "fx-pop");
      }), calm() ? 0 : 900);
      const jar = $("#hopperSeeds");
      if (saved && jar) later(() => fx.fly(pip, jar, "✨", () => {
        jar.querySelector("b").textContent = seeds;
        jar.setAttribute("aria-label", `${seeds} glow seeds this game`);
        fx.pop(jar, "fx-pop");
      }), calm() ? 0 : 1100);
      const stone = app.querySelector(".trail-stone.current");
      if (stone) { stone.classList.add("done"); stone.textContent = "✓"; fx.pop(stone, "fx-pop"); }
      feedback.className = "feedback good";
      feedback.innerHTML = `You built <b>${esc(q.answer)}</b> — ${q.tokens.map(t => `<span class="chip">${esc(label(t))}</span>`).join("")} <span class="stars-inline">${stars(earned)}</span>`;
      const next = document.createElement("div");
      next.className = "row center";
      next.innerHTML = `<button class="btn big primary${isLast || calm() ? "" : " auto-next"}" id="nextQ">${isLast ? "Open the treasure 🎁" : "Next river →"}</button>`;
      feedback.after(next);
      const nextButton = $("#nextQ");
      nextButton.focus();
      nextButton.onclick = () => {
        if (isLast) return showActivitySummary();
        session.i++;
        showQuestion();
      };
      // Keep the game moving: the next river comes along by itself after a short celebration
      if (!isLast && !calm()) later(() => { if (app.contains(nextButton)) nextButton.click(); }, 4200);
    }
  }

  // Pip keeps the same face as Sound Hopper, but each puzzle changes a spoken word
  // rather than counting beats. The target spelling is only shown after a solution or hint.
  function showSoundSwitch(q) {
    document.body.classList.add("playing-game");
    const act = session.activity;
    const wrong = [];
    const missed = new Set();
    const rejected = new Set();
    const startedAt = Date.now();
    let selected = -1;
    let finished = false;
    const step = q.action === "swap" ? "Change one sound" : q.action === "add" ? "Add one sound" : "Take away one sound";
    const blocks = q.action === "add"
      ? Array.from({ length: q.before.length + 1 }, (_, i) =>
          `<button type="button" class="switch-gap" data-place="${i}" aria-label="Add a sound ${i === 0 ? "at the start" : i === q.before.length ? "at the end" : `after sound ${i}`}">＋</button>`
          + (i < q.before.length ? `<span class="switch-block">${esc(label(q.before[i]))}</span>` : "")).join("")
      : q.before.map((sound, i) => `<button type="button" class="switch-block" data-place="${i}" aria-label="Sound ${i + 1}: ${esc(label(sound))}">${esc(label(sound))}</button>`).join("");
    app.innerHTML = `
      <section class="panel practice activity sound-switch" style="--accent:${esc(act.colour)}">
        ${progressHTML()}
        <div class="game-trail" aria-label="Workshop doors">${session.items.map((_, i) =>
          `<span class="trail-stone ${i < session.i ? "done" : i === session.i ? "current" : ""}" aria-label="Door ${i + 1}${i < session.i ? " complete" : i === session.i ? " current" : ""}">${i < session.i ? "✓" : i + 1}</span>`).join("")}</div>
        <div class="switch-scene" id="switchScene" role="img" aria-label="Pip beside a locked workshop door">
          <div class="switch-cloud one"></div><div class="switch-cloud two"></div>
          <div class="switch-floor"></div>
          <img class="hopper-creature" src="assets/brand/pip-think-small.webp"
            alt="" width="88" height="88">
          <div class="switch-door-frame"><div class="switch-door"><span class="switch-lock">🔒</span></div></div>
          <span class="switch-spark" aria-hidden="true">✦ ✧ ✦</span>
        </div>
        <h1>Help Pip open the door!</h1>
        <p class="switch-instruction">${step} in <b>${esc(q.source)}</b> to make the word you hear.</p>
        <div class="row center"><button type="button" class="btn" id="hearSwitch">🔊 Hear the new word</button>
          <button type="button" class="btn" id="hintSwitch">👀 Show the word</button></div>
        <div class="switch-work" aria-label="Change the sound blocks">
          <p class="hint">${q.action === "add" ? "Tap a + where the new sound belongs, then choose its tile." : q.action === "remove" ? "Tap the sound block to take away." : "Tap the sound block that changes, then choose its new tile."}</p>
          <div class="switch-blocks" role="group" aria-label="${esc(q.source)} sound blocks">${blocks}</div>
          <div class="switch-choices" id="switchChoices" role="group" aria-label="New sound tiles" hidden></div>
        </div>
        <p class="feedback" id="feedback" aria-live="polite"></p>
      </section>`;
    wireStop();
    const scene = $("#switchScene");
    const feedback = $("#feedback");
    const positions = [...app.querySelectorAll("[data-place]")];
    const hear = async () => {
      const here = phase;
      await sayPhrase([`switch-${q.action}`, `${step}. Listen to the first word.`]);
      if (here !== phase || finished) return;
      await sayWord(q.source);
      if (here !== phase || finished) return;
      await sayPhrase(["switch-make", "Make this word."]);
      if (here === phase && !finished) sayWord(q.answer);
    };
    $("#hearSwitch").onclick = hear;
    hear();

    const markMistake = (text, skill, message) => {
      if (wrong.length < 8) wrong.push(text);
      missed.add(skill);
      hopperTone(190);
      feedback.className = "feedback oops";
      feedback.textContent = message || (wrong.length >= 2 ? "Listen again. The glowing place is the sound to change." : "Listen again and try another sound.");
      if (wrong.length >= 2) positions[q.index].classList.add("hinted");
    };
    const chooseSound = sound => {
      if (finished || selected !== q.index || rejected.has(sound) || !q.choices.includes(sound)) return;
      if (sound !== q.answerSound) {
        rejected.add(sound);
        markMistake(`tried ${label(sound)} for ${label(q.answerSound)}`, q.answerSound,
          "That tile does not make the word you heard. Listen and try another tile.");
        renderChoices();
        return;
      }
      finish();
    };
    const renderChoices = () => {
      const box = $("#switchChoices");
      if (selected < 0 || finished || q.action === "remove") { box.hidden = true; return; }
      box.hidden = false;
      box.innerHTML = q.choices.map((sound, i) => `<button type="button" class="switch-choice" data-choice="${i}" draggable="true" ${rejected.has(sound) ? "disabled" : ""}>${esc(label(sound))}</button>`).join("");
      box.querySelectorAll("[data-choice]").forEach(button => {
        const sound = q.choices[Number(button.dataset.choice)];
        button.onclick = () => chooseSound(sound);
        button.ondragstart = event => event.dataTransfer.setData("text/plain", sound);
      });
    };
    positions.forEach(button => {
      button.onclick = () => {
        if (finished) return;
        const index = Number(button.dataset.place);
        if (index !== q.index) {
          markMistake(`picked place ${index + 1}`, q.skill);
          return;
        }
        if (q.action === "remove") return finish();
        selected = index;
        positions.forEach(p => p.classList.toggle("selected", p === button));
        feedback.className = "feedback good";
        feedback.textContent = "You found the sound! Choose its new tile.";
        renderChoices();
        $("#switchChoices button:not(:disabled)")?.focus();
      };
      button.ondragover = event => { if (!finished && q.action !== "remove") event.preventDefault(); };
      button.ondrop = event => {
        event.preventDefault();
        if (finished || q.action === "remove") return;
        if (Number(button.dataset.place) !== q.index) { button.click(); return; }
        button.click();
        chooseSound(event.dataTransfer.getData("text/plain"));
      };
    });
    $("#hintSwitch").onclick = () => {
      if (finished) return;
      if (!wrong.includes("used written word hint")) wrong.push("used written word hint");
      missed.add("needed a written word hint");
      feedback.className = "feedback good";
      feedback.innerHTML = `The new word is <b>${esc(q.answer)}</b>. Say it, then find the sound that changes.`;
      positions[q.index].classList.add("hinted");
    };

    function finish() {
      if (finished) return;
      finished = true;
      const earned = wrong.length ? 1 : 2;
      session.results.push({ item: q, correct: true, wrong: wrong.slice(), stars: earned, missed: [...missed],
        seconds: Math.min(3600, Math.max(1, Math.round((Date.now() - startedAt) / 1000))) });
      if (!session.preview) countGo();
      livePing(session, "word", { word: q.label, ok: !wrong.length });
      positions.forEach(p => { p.disabled = true; });
      $("#switchChoices").hidden = true;
      $("#hintSwitch").disabled = true;
      scene.classList.add("open");
      scene.querySelector(".hopper-creature").src = "assets/brand/pip-celebrate-small.webp";
      scene.setAttribute("aria-label", "The door opens and Pip walks through");
      hopperTone(660);
      chimeRight();
      // The same game feel as Sound Hopper: a little tune and sparkles from the open door
      fx.win();
      fx.pop(scene.querySelector(".hopper-creature"), "fx-hop");
      fx.burst(scene, scene.offsetWidth * 0.82, scene.offsetHeight * 0.45, wrong.length ? 12 : 20);
      feedback.className = "feedback good";
      feedback.innerHTML = `Door open! <b>${esc(q.source)} → ${esc(q.answer)}</b><br>Read the new word: ${q.after.map(sound => `<span class="chip">${esc(label(sound))}</span>`).join("")} <span class="stars-inline">${stars(earned)}</span>`;
      sayWord(q.answer);
      const next = document.createElement("div");
      next.className = "row center";
      const last = session.i === session.items.length - 1;
      next.innerHTML = `<button class="btn" id="hearResult">🔊 Hear ${esc(q.answer)}</button><button class="btn big primary" id="nextQ">${last ? "See my stars 🏆" : "Next door →"}</button>`;
      feedback.after(next);
      $("#hearResult").onclick = () => sayWord(q.answer);
      $("#nextQ").focus();
      $("#nextQ").onclick = () => { if (last) showActivitySummary(); else { session.i++; showQuestion(); } };
    }
  }

  /* ---------- Word Builder: build a word from its parts, then fix the join (older pupils) ---------- */

  // A plain screen with no mascot. Tiles go into the slots in order; Check compares the whole word.
  // Two misses make the next right tile glow. Words whose spelling changes at the join have a second
  // step: choose the correct spelling, with the rule shown after a wrong choice.
  function showWordBuilder(q) {
    document.body.classList.add("playing-game");
    const wrong = [];
    const missed = new Set();
    const startedAt = Date.now();
    const placed = []; // indexes into q.tray
    let misses = 0;
    let stage = "build";
    let finished = false;
    const kindName = { prefix: "prefix", root: "root", suffix: "suffix" };
    const typeOf = p => (p.endsWith("-") ? "prefix" : p.startsWith("-") ? "suffix" : "root");
    const tileText = p => p.replace(/^-|-$/g, "");
    const tileHTML = p => `<span class="wb-tile-text">${esc(tileText(p))}</span><small>${kindName[typeOf(p)]}</small>`;
    const useHTML = q.use ? `<p class="wb-use">${esc(q.use).replace("___", `<span class="wb-gap" aria-label="missing word">&nbsp;</span>`)}</p>` : "";
    app.innerHTML = `
      <section class="panel practice activity word-builder" style="--accent:${esc(session.activity.colour)}">
        ${progressHTML()}
        <p class="wb-kicker">Build the word that means</p>
        <h1 class="wb-clue">${esc(q.clue)}</h1>
        ${useHTML}
        <div class="wb-slots" id="wbSlots" role="group" aria-label="Your word, ${q.parts.length} parts"></div>
        <div class="wb-tray" id="wbTray" role="group" aria-label="Word parts"></div>
        <div class="row center wb-actions">
          <button type="button" class="btn" id="wbClear">Clear</button>
          <button type="button" class="btn primary" id="wbCheck" disabled>Check</button>
        </div>
        <div class="wb-fix" id="wbFix" hidden></div>
        <p class="feedback" id="feedback" aria-live="polite"></p>
        <div id="wbDone"></div>
      </section>`;
    wireStop();
    const feedback = $("#feedback");
    const say = (cls, html) => { feedback.className = `feedback ${cls}`; feedback.innerHTML = html; };
    const draw = () => {
      const slots = $("#wbSlots");
      slots.innerHTML = q.parts.map((_, i) => {
        const at = placed[i];
        return at === undefined
          ? `<span class="wb-slot empty" aria-label="Empty part ${i + 1}"></span>`
          : `<button type="button" class="wb-slot wb-${typeOf(q.tray[at])}" data-slot="${i}" aria-label="Remove ${esc(tileText(q.tray[at]))}"${finished || stage !== "build" ? " disabled" : ""}>${tileHTML(q.tray[at])}</button>`;
      }).join(`<span class="wb-plus" aria-hidden="true">+</span>`);
      const hint = misses >= 2 && stage === "build" ? q.tray.findIndex((p, i) => p === q.parts[placed.length] && !placed.includes(i)) : -1;
      $("#wbTray").innerHTML = q.tray.map((p, i) => `<button type="button" class="wb-tile wb-${typeOf(p)}${i === hint ? " hinted" : ""}" data-tile="${i}"
        ${placed.includes(i) || finished || stage !== "build" ? "disabled" : ""} aria-label="${esc(tileText(p))}, ${kindName[typeOf(p)]}">${tileHTML(p)}</button>`).join("");
      $("#wbCheck").disabled = placed.length !== q.parts.length || stage !== "build";
      $("#wbClear").disabled = !placed.length || stage !== "build";
      slots.querySelectorAll("[data-slot]").forEach(b => { b.onclick = () => { placed.splice(Number(b.dataset.slot), 1); draw(); }; });
      $("#wbTray").querySelectorAll("[data-tile]").forEach(b => {
        b.onclick = () => {
          if (placed.length >= q.parts.length) return;
          placed.push(Number(b.dataset.tile));
          draw();
          if (placed.length === q.parts.length) $("#wbCheck").focus();
          else $("#wbTray button:not(:disabled)")?.focus();
        };
      });
    };
    draw();

    $("#wbClear").onclick = () => { placed.length = 0; draw(); };
    $("#wbCheck").onclick = () => {
      const built = placed.map(i => q.tray[i]);
      if (built.join("|") === q.parts.join("|")) return q.rule ? fixJoin() : finish();
      misses++;
      if (wrong.length < 8) wrong.push(built.map(tileText).join(" + "));
      const at = built.findIndex((p, i) => p !== q.parts[i]);
      const want = q.parts[at], got = built[at];
      // A wrong prefix or suffix is that part to practise; a wrong root means the meaning was misread
      missed.add(typeOf(want) === "root" ? "matching the meaning" : `${typeOf(want)} ${want}`);
      tones([220, 196], 0.12);
      const means = q.means[at][2];
      const sameIdea = /^not/.test(means) && typeOf(got) === "prefix" && /^not/.test(q.trayMeans[placed[at]] || "");
      say("oops", sameIdea
        ? `Good thinking: <b>${esc(tileText(got))}</b> also means “not”. This word uses a different one, so try another.`
        : typeOf(got) !== typeOf(want)
          ? `Check the order: part ${at + 1} should be a <b>${kindName[typeOf(want)]}</b>.`
          : misses >= 2 && means
            ? `Look for the ${kindName[typeOf(want)]} that means “${esc(means)}”. It's glowing.`
            : `Not quite. Read the meaning again and change the ${kindName[typeOf(want)]}.`);
      placed.splice(at); // keep the parts that were right
      draw();
    };

    // Step 2 for words whose parts change as they join (happy + ness → happiness)
    function fixJoin() {
      stage = "fix";
      draw();
      $("#wbTray").hidden = true;
      app.querySelector(".wb-actions").hidden = true;
      const box = $("#wbFix");
      box.hidden = false;
      box.innerHTML = `<p class="wb-kicker">Right parts! Now join them</p>
        <p class="wb-sum">${q.parts.map(p => `<span class="chip">${esc(tileText(p))}</span>`).join(" + ")} =</p>
        <div class="wb-options" role="group" aria-label="Choose the correct spelling">${q.options.map((o, i) => `<button type="button" class="btn wb-option" data-option="${i}">${esc(o)}</button>`).join("")}</div>`;
      say("good", "Watch the join: the spelling can change where the parts meet. Which is correct?");
      box.querySelector(".wb-option").focus();
      box.querySelectorAll("[data-option]").forEach(b => {
        b.onclick = () => {
          const o = q.options[Number(b.dataset.option)];
          if (o === q.answer) return finish();
          b.disabled = true;
          if (wrong.length < 8) wrong.push(o);
          missed.add(q.skill);
          tones([220, 196], 0.12);
          say("oops", `Not that one. <b>Rule:</b> ${esc(q.rule)}`);
        };
      });
    }

    function finish() {
      if (finished) return;
      finished = true;
      stage = "done";
      const earned = wrong.length ? 1 : 2;
      session.results.push({ item: q, correct: true, wrong: wrong.slice(), stars: earned, missed: [...missed],
        seconds: Math.min(3600, Math.max(1, Math.round((Date.now() - startedAt) / 1000))) });
      if (!session.preview) countGo();
      livePing(session, "word", { word: q.label, ok: !wrong.length });
      draw();
      $("#wbFix").hidden = true;
      app.querySelector(".wb-actions").hidden = true;
      $("#wbTray").hidden = true;
      const gap = app.querySelector(".wb-gap");
      if (gap) { gap.textContent = q.answer; gap.classList.add("filled"); }
      chimeRight();
      say("good", `<b class="wb-word">${esc(q.answer)}</b> <span class="stars-inline">${stars(earned)}</span>`);
      const last = session.i === session.items.length - 1;
      $("#wbDone").innerHTML = `
        <div class="wb-breakdown" aria-label="What the parts mean">${q.means.map(([text, type, means]) =>
          `<div class="wb-part wb-${type}"><b>${esc(text)}</b><small>${esc(type)}</small><span>${esc(means || "the base word")}</span></div>`).join("")}</div>
        ${q.rule ? `<p class="wb-rule"><b>Spelling rule:</b> ${esc(q.rule)}</p>` : ""}
        <div class="row center"><button class="btn" id="hearResult">🔊 Hear it</button>
          <button class="btn big primary" id="nextQ">${last ? "See my results" : "Next word →"}</button></div>`;
      $("#hearResult").onclick = () => sayWord(q.answer);
      $("#nextQ").focus();
      $("#nextQ").onclick = () => { if (last) showActivitySummary(); else { session.i++; showQuestion(); } };
    }
  }

  /* ---------- More word games for older pupils (plain look, no mascot) ---------- */

  // The words the games accept (assets/words/dictionary.txt, made by tools/make_dictionary.mjs). It loads
  // only when a game needs it. Without a connection the games still work: any guess is accepted.
  let dictionaryLoad = null;
  const loadDictionary = () => (dictionaryLoad = dictionaryLoad || fetch("assets/words/dictionary.txt")
    .then(res => (res.ok ? res.text() : Promise.reject(new Error(res.status))))
    .then(text => new Set(text.split("\n").filter(Boolean)))
    .catch(() => { dictionaryLoad = null; return null; }));
  // Keys typed on a real keyboard, for the game on screen: cleared by the next screen
  const listenKeys = handler => {
    const on = event => { if (!event.ctrlKey && !event.metaKey && !event.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) handler(event); };
    document.addEventListener("keydown", on);
    stopKeys = () => document.removeEventListener("keydown", on);
  };
  const KEY_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
  // An on-screen keyboard; state(letter) gives a class (hit, near, miss) for letters already tried
  const keyboardHTML = (state, enter) => `<div class="wg-keys" role="group" aria-label="Letters">${KEY_ROWS.map((row, i) => `<div class="wg-key-row">
    ${i === 2 && enter ? `<button type="button" class="wg-key wide" data-key="enter">Enter</button>` : ""}
    ${[...row].map(k => { const s = state(k); return `<button type="button" class="wg-key ${s}" data-key="${k}"${s === "used" ? " disabled" : ""} aria-label="${k}${s ? `, ${s === "hit" ? "right place" : s === "near" ? "in the word" : s === "miss" ? "not in the word" : "tried"}` : ""}">${k}</button>`; }).join("")}
    ${i === 2 && enter ? `<button type="button" class="wg-key wide" data-key="back" aria-label="Delete">⌫</button>` : ""}</div>`).join("")}</div>`;
  // Records a word game's round, like the other games: two stars first time, one with help, none if missed
  function wordGameResult(q, { correct, wrong = [], stars: earned, missed = [], startedAt }) {
    session.results.push({ item: q, correct, wrong: wrong.slice(0, 8), stars: earned, missed: [...new Set(missed)],
      seconds: Math.min(3600, Math.max(1, Math.round((Date.now() - startedAt) / 1000))) });
    if (!session.preview) countGo();
    livePing(session, "word", { word: q.label, ok: correct && !wrong.length });
  }
  const nextRoundHTML = () => {
    const last = session.i >= session.items.length - 1;
    return `<button class="btn big primary" id="nextQ">${last ? "See my results" : "Next →"}</button>`;
  };
  const wireNextRound = () => {
    const btn = $("#nextQ");
    if (!btn) return;
    btn.focus();
    btn.onclick = () => { if (session.i >= session.items.length - 1) showActivitySummary(); else { session.i++; showQuestion(); } };
  };
  const gameShell = (cls, body) => `<section class="panel practice activity word-game ${cls}" style="--accent:${esc(session.activity.colour)}">
    ${progressHTML()}${body}<p class="feedback" id="feedback" aria-live="polite"></p><div id="wgDone"></div></section>`;
  const feedbackSay = (cls, html) => { const f = $("#feedback"); if (f) { f.className = `feedback ${cls}`; f.innerHTML = html; } };
  const oopsTone = () => tones([220, 196], 0.12);

  /* Code Word: crack the hidden word in six tries, with the first letter given */
  function showCodeWord(q) {
    document.body.classList.add("playing-game");
    const startedAt = Date.now();
    const guesses = [];
    let typing = q.answer[0];
    let done = false;
    const marks = guess => {
      const out = Array(guess.length).fill("miss");
      const left = {};
      [...q.answer].forEach((ch, i) => { if (guess[i] === ch) out[i] = "hit"; else left[ch] = (left[ch] || 0) + 1; });
      [...guess].forEach((ch, i) => { if (out[i] !== "hit" && left[ch]) { out[i] = "near"; left[ch]--; } });
      return out;
    };
    const keyState = k => {
      let s = "";
      guesses.forEach(g => marks(g).forEach((m, i) => { if (g[i] === k && (m === "hit" || (m === "near" && s !== "hit") || (m === "miss" && !s))) s = m; }));
      return s;
    };
    app.innerHTML = gameShell("code-word", `
      <p class="wb-kicker">Crack the code word</p>
      <p class="wg-lead">A ${q.length}-letter word from the spelling lists, starting with <b>${esc(q.answer[0].toUpperCase())}</b>. You have ${q.tries} tries.</p>
      <div class="cw-board" id="cwBoard" role="grid" aria-label="Your guesses" style="--n:${q.length}"></div>
      <ul class="cw-key-help" aria-label="What the colours mean"><li><span class="cw-cell hit">a</span> right place</li><li><span class="cw-cell near">a</span> in the word, wrong place</li><li><span class="cw-cell miss">a</span> not in the word</li></ul>
      <div id="cwKeys"></div>`);
    wireStop();
    const draw = () => {
      $("#cwBoard").innerHTML = Array.from({ length: q.tries }, (_, row) => {
        const g = guesses[row];
        const m = g ? marks(g) : null;
        const text = g || (row === guesses.length && !done ? typing : "");
        return `<div class="cw-row${row === guesses.length && !done ? " current" : ""}" role="row">${Array.from({ length: q.length }, (_, i) =>
          `<span class="cw-cell ${m ? m[i] : text[i] ? "typed" : ""}" role="gridcell" aria-label="${text[i] ? `${text[i]}${m ? `, ${m[i] === "hit" ? "right place" : m[i] === "near" ? "in the word" : "not in the word"}` : ""}` : "empty"}">${esc(text[i] || "")}</span>`).join("")}</div>`;
      }).join("");
      $("#cwKeys").innerHTML = done ? "" : keyboardHTML(keyState, true);
      app.querySelectorAll("#cwKeys [data-key]").forEach(b => { b.onclick = () => press(b.dataset.key); });
    };
    const finish = solved => {
      done = true;
      stopKeys && stopKeys();
      const tries = guesses.length;
      const earned = solved ? (tries <= 3 ? 2 : 1) : 0;
      wordGameResult(q, { correct: solved, wrong: solved ? guesses.slice(0, -1) : guesses, stars: earned, missed: solved ? [] : [q.skill], startedAt });
      draw();
      if (solved) chimeRight(); else oopsTone();
      feedbackSay(solved ? "good" : "oops", solved ? `Cracked it in ${tries} ${tries === 1 ? "try" : "tries"}! <span class="stars-inline">${stars(earned)}</span>` : `The code word was <b>${esc(q.answer)}</b>.`);
      $("#wgDone").innerHTML = `<p class="wb-word">${esc(q.answer)}</p>
        ${q.tip ? `<p class="wb-rule"><b>${esc(q.listTitle)}:</b> ${esc(q.tip)}</p>` : ""}
        <div class="row center"><button class="btn" id="hearResult">🔊 Hear it</button>${nextRoundHTML()}</div>`;
      $("#hearResult").onclick = () => sayWord(q.answer);
      sayWord(q.answer);
      wireNextRound();
    };
    const submit = async () => {
      if (typing.length < q.length) { feedbackSay("oops", `The word has ${q.length} letters.`); return; }
      const dict = await loadDictionary();
      if (done) return;
      if (dict && !dict.has(typing) && typing !== q.answer) {
        oopsTone();
        feedbackSay("oops", `<b>${esc(typing)}</b> isn't in our word list. Check the spelling: it doesn't use up a try.`);
        return;
      }
      guesses.push(typing);
      typing = q.answer[0];
      feedbackSay("", "");
      if (guesses[guesses.length - 1] === q.answer) return finish(true);
      if (guesses.length >= q.tries) return finish(false);
      draw();
    };
    const press = key => {
      if (done) return;
      if (key === "enter") return submit();
      if (key === "back") { if (typing.length > 1) typing = typing.slice(0, -1); }
      else if (/^[a-z]$/.test(key) && typing.length < q.length) typing += key;
      draw();
    };
    listenKeys(e => {
      const k = e.key === "Enter" ? "enter" : e.key === "Backspace" ? "back" : e.key.toLowerCase();
      if (k === "enter" || k === "back" || /^[a-z]$/.test(k)) { e.preventDefault(); press(k); }
    });
    loadDictionary();
    draw();
  }

  /* Letter Hunt: a gentle letter-guessing game. Each miss unlocks a clue; nothing is drawn or hanged. */
  function showLetterHunt(q) {
    document.body.classList.add("playing-game");
    const startedAt = Date.now();
    const tried = new Set();
    const wrong = [];
    let done = false;
    const CLUES = [
      [1, "What it means", () => esc(q.meaning)],
      [2, "In a sentence", () => esc(q.use).replace("___", `<span class="wb-gap">&nbsp;</span>`)],
      [3, "Hear it", () => `<button type="button" class="btn small" id="huntHear">🔊 Hear the word</button>`],
      [5, "Spelling tip", () => esc(q.tip || "Say it slowly in syllables and think about how each sound is spelled.")]
    ];
    app.innerHTML = gameShell("letter-hunt", `
      <p class="wb-kicker">Letter Hunt</p>
      <p class="wg-lead">Find the hidden word, one letter at a time. Each miss unlocks a clue.</p>
      <div class="hunt-word" id="huntWord" aria-live="polite"></div>
      <div class="hunt-meter" id="huntMeter"></div>
      <div class="hunt-clues" id="huntClues"></div>
      <div id="huntKeys"></div>`);
    wireStop();
    const found = () => [...q.answer].every(ch => tried.has(ch));
    const draw = () => {
      $("#huntWord").innerHTML = [...q.answer].map(ch => `<span class="hunt-letter${tried.has(ch) || done ? " shown" : ""}">${tried.has(ch) || done ? esc(ch) : ""}</span>`).join("");
      $("#huntWord").setAttribute("aria-label", [...q.answer].map(ch => (tried.has(ch) || done ? ch : "blank")).join(", "));
      $("#huntMeter").innerHTML = `<span class="hunt-dots" aria-hidden="true">${Array.from({ length: q.misses }, (_, i) => `<i class="${i < wrong.length ? "used" : ""}"></i>`).join("")}</span>
        <span>${wrong.length ? `Misses: ${wrong.map(esc).join(" ")}` : "No misses yet"}</span>`;
      $("#huntClues").innerHTML = CLUES.map(([after, title, body]) => wrong.length >= after || done
        ? `<div class="hunt-clue open"><b>${title}</b><div>${body()}</div></div>`
        : `<div class="hunt-clue"><b>${title}</b><div class="hint">Unlocks after ${after} ${after === 1 ? "miss" : "misses"}</div></div>`).join("");
      const hear = $("#huntHear");
      if (hear) hear.onclick = () => sayWord(q.answer);
      $("#huntKeys").innerHTML = done ? "" : keyboardHTML(k => (tried.has(k) ? "used" : ""), false);
      app.querySelectorAll("#huntKeys [data-key]").forEach(b => { b.onclick = () => guess(b.dataset.key); });
    };
    const finish = solved => {
      done = true;
      stopKeys && stopKeys();
      const earned = solved ? (wrong.length <= 2 ? 2 : 1) : 0;
      wordGameResult(q, { correct: solved, wrong, stars: earned, missed: solved && wrong.length <= 2 ? [] : [q.skill], startedAt });
      draw();
      if (solved) chimeRight(); else oopsTone();
      feedbackSay(solved ? "good" : "oops", solved ? `You found <b>${esc(q.answer)}</b>! <span class="stars-inline">${stars(earned)}</span>` : `The word was <b>${esc(q.answer)}</b>. Have a look at its clues.`);
      $("#wgDone").innerHTML = `<div class="row center"><button class="btn" id="hearResult">🔊 Hear it</button>${nextRoundHTML()}</div>`;
      $("#hearResult").onclick = () => sayWord(q.answer);
      sayWord(q.answer);
      wireNextRound();
    };
    const guess = k => {
      if (done || tried.has(k) || !/^[a-z]$/.test(k)) return;
      tried.add(k);
      if (q.answer.includes(k)) {
        const n = [...q.answer].filter(ch => ch === k).length;
        feedbackSay("good", `Yes: ${n === 1 ? "one" : n} <b>${esc(k)}</b>.`);
        if (found()) return finish(true);
      } else {
        wrong.push(k);
        oopsTone();
        const clue = CLUES.find(([after]) => after === wrong.length);
        feedbackSay("oops", `No <b>${esc(k)}</b>.${clue ? ` New clue: ${clue[1].toLowerCase()}.` : ""}`);
        if (wrong.length >= q.misses) return finish(false);
      }
      draw();
    };
    listenKeys(e => { const k = e.key.toLowerCase(); if (/^[a-z]$/.test(k)) { e.preventDefault(); guess(k); } });
    draw();
  }

  /* Word Sort: tap (or drag) a word, then the group it belongs in */
  function showWordSort(q) {
    document.body.classList.add("playing-game");
    const startedAt = Date.now();
    const wrong = [];
    const missed = [];
    const placed = new Map(); // word → bin
    const tries = {};
    let selected = null;
    let done = false;
    app.innerHTML = gameShell("word-sort", `
      <p class="wb-kicker">Word Sort</p>
      <h1 class="wb-clue">${esc(q.label)}</h1>
      <p class="wg-lead">Tap a word, then tap its group. You can drag words too.</p>
      <div class="sort-pool" id="sortPool" role="group" aria-label="Words to sort"></div>
      <div class="sort-bins" id="sortBins" style="--bins:${q.bins.length}"></div>`);
    wireStop();
    const draw = () => {
      $("#sortPool").innerHTML = q.words.filter(w => !placed.has(w.word)).map(w =>
        `<button type="button" class="sort-chip${selected === w.word ? " selected" : ""}" data-word="${esc(w.word)}" draggable="true" aria-pressed="${selected === w.word}">${esc(w.word)}</button>`).join("")
        || `<span class="hint">All sorted!</span>`;
      const hintBin = selected && (tries[selected] || 0) >= 2 ? q.words.find(w => w.word === selected).bin : -1;
      $("#sortBins").innerHTML = q.bins.map((bin, i) => `<div class="sort-bin${i === hintBin ? " hinted" : ""}" data-bin="${i}" role="button" tabindex="0" aria-label="Put it in: ${esc(bin)}">
        <h2>${esc(bin)}</h2><div class="sort-placed">${q.words.filter(w => placed.get(w.word) === i).map(w => `<span class="sort-chip in">${esc(w.word)}</span>`).join("")}</div></div>`).join("");
      app.querySelectorAll("#sortPool [data-word]").forEach(b => {
        b.onclick = () => { selected = selected === b.dataset.word ? null : b.dataset.word; draw(); };
        b.ondragstart = e => { selected = b.dataset.word; e.dataTransfer.setData("text/plain", b.dataset.word); };
      });
      app.querySelectorAll("#sortBins [data-bin]").forEach(bin => {
        const put = () => drop(Number(bin.dataset.bin));
        bin.onclick = put;
        bin.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); put(); } };
        bin.ondragover = e => e.preventDefault();
        bin.ondrop = e => { e.preventDefault(); selected = e.dataTransfer.getData("text/plain") || selected; put(); };
      });
    };
    const drop = bin => {
      if (done) return;
      if (!selected) { feedbackSay("oops", "Tap a word first, then its group."); return; }
      const w = q.words.find(x => x.word === selected);
      if (w.bin === bin) {
        placed.set(w.word, bin);
        feedbackSay("good", `<b>${esc(w.word)}</b>: ${esc(q.bins[bin])}.`);
        selected = null;
        if (placed.size === q.words.length) return finish();
      } else {
        tries[w.word] = (tries[w.word] || 0) + 1;
        if (wrong.length < 8) wrong.push(`${w.word} → ${q.bins[bin]}`);
        missed.push(w.word);
        oopsTone();
        feedbackSay("oops", tries[w.word] >= 2 ? `Not ${esc(q.bins[bin])}. The right group is glowing.` : `<b>${esc(w.word)}</b> isn't ${esc(q.bins[bin])}. Think again.`);
      }
      draw();
    };
    const finish = () => {
      done = true;
      const earned = wrong.length ? 1 : 2;
      wordGameResult(q, { correct: true, wrong, stars: earned, missed, startedAt });
      chimeRight();
      draw();
      feedbackSay("good", `All sorted${wrong.length ? "" : " first time"}! <span class="stars-inline">${stars(earned)}</span>`);
      $("#wgDone").innerHTML = `<div class="row center">${nextRoundHTML()}</div>`;
      wireNextRound();
    };
    draw();
  }

  /* Clue Crossword: the whole crossword on one screen; each word is a result when it is finished */
  function showCrossword(q) {
    document.body.classList.add("playing-game");
    const startedAt = Date.now();
    const { puzzle } = q;
    const words = puzzle.words;
    const items = session.items;
    const state = words.map(() => ({ wrong: [], hinted: false, right: false }));
    const cellWords = new Map(); // "r,c" → indexes of words through it
    words.forEach((w, k) => { for (let i = 0; i < w.word.length; i++) { const key = `${w.down ? w.r + i : w.r},${w.down ? w.c : w.c + i}`; (cellWords.get(key) || cellWords.set(key, []).get(key)).push(k); } });
    const letterAt = key => { const k = cellWords.get(key)[0], w = words[k]; const [r, c] = key.split(",").map(Number); return w.word[w.down ? r - w.r : c - w.c]; };
    let active = 0;
    let done = false;
    const clueList = down => words.map((w, k) => [w, k]).filter(([w]) => w.down === down).sort((a, b) => a[0].number - b[0].number)
      .map(([w, k]) => `<li><button type="button" class="cross-clue" data-word="${k}"><b>${w.number}</b> ${esc(w.meaning)} <span class="hint">(${w.word.length})</span></button></li>`).join("");
    app.innerHTML = gameShell("clue-crossword", `
      <p class="wb-kicker">Clue Crossword</p>
      <p class="wg-lead">Read a clue, then type the word into the grid. Press Check when you're ready.</p>
      <div class="cross-wrap">
        <div class="cross-grid" id="crossGrid" style="--rows:${puzzle.size.rows};--cols:${puzzle.size.cols}">${Array.from({ length: puzzle.size.rows }, (_, r) =>
          Array.from({ length: puzzle.size.cols }, (_, c) => {
            const key = `${r},${c}`;
            if (!cellWords.has(key)) return `<span class="cross-block" aria-hidden="true"></span>`;
            const start = words.find(w => w.r === r && w.c === c);
            return `<label class="cross-cell" data-cell="${key}">${start ? `<small>${start.number}</small>` : ""}<input maxlength="1" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Row ${r + 1}, column ${c + 1}"></label>`;
          }).join("")).join("")}</div>
        <div class="cross-clues"><h2>Across</h2><ol>${clueList(false)}</ol><h2>Down</h2><ol>${clueList(true)}</ol></div>
      </div>
      <div class="row center wb-actions"><button type="button" class="btn" id="crossHint">Show a letter</button><button type="button" class="btn primary" id="crossCheck">Check</button></div>`);
    wireStop();
    const input = key => app.querySelector(`[data-cell="${key}"] input`);
    const cellsOf = k => { const w = words[k]; return Array.from({ length: w.word.length }, (_, i) => `${w.down ? w.r + i : w.r},${w.down ? w.c : w.c + i}`); };
    const typed = k => cellsOf(k).map(key => input(key).value.toLowerCase()).join("");
    const highlight = () => {
      app.querySelectorAll(".cross-cell").forEach(cell => cell.classList.toggle("active", cellWords.get(cell.dataset.cell).includes(active)));
      app.querySelectorAll(".cross-clue").forEach(b => b.classList.toggle("active", Number(b.dataset.word) === active));
    };
    const focusWord = k => { active = k; highlight(); const empty = cellsOf(k).find(key => !input(key).value); input(empty || cellsOf(k)[0]).focus(); };
    app.querySelectorAll(".cross-clue").forEach(b => { b.onclick = () => focusWord(Number(b.dataset.word)); });
    app.querySelectorAll(".cross-cell").forEach(cell => {
      const key = cell.dataset.cell;
      const box = cell.querySelector("input");
      box.onfocus = () => { if (!cellWords.get(key).includes(active)) { active = cellWords.get(key)[0]; } highlight(); };
      box.onclick = () => { const through = cellWords.get(key); if (through.length > 1 && document.activeElement === box) { active = through.find(k => k !== active) ?? active; highlight(); } };
      box.oninput = () => {
        box.value = box.value.replace(/[^a-z]/gi, "").slice(-1).toLowerCase();
        cell.classList.remove("wrong");
        if (!box.value) return;
        const list = cellsOf(active), at = list.indexOf(key);
        if (at >= 0 && at < list.length - 1) input(list[at + 1]).focus();
      };
      box.onkeydown = e => {
        const list = cellsOf(active), at = list.indexOf(key);
        if (e.key === "Backspace" && !box.value && at > 0) { e.preventDefault(); const prev = input(list[at - 1]); prev.value = ""; prev.focus(); }
        else if (e.key === "Enter") { e.preventDefault(); $("#crossCheck").click(); }
        else if (/^Arrow/.test(e.key)) {
          const [r, c] = key.split(",").map(Number);
          const [dr, dc] = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
          const next = `${r + dr},${c + dc}`;
          if (cellWords.has(next)) { e.preventDefault(); if (cellWords.get(next).length === 1 || !cellWords.get(next).includes(active)) active = cellWords.get(next)[0]; input(next).focus(); }
        }
      };
    });
    $("#crossHint").onclick = () => {
      if (done) return;
      const k = state[active].right ? state.findIndex(s => !s.right) : active;
      if (k < 0) return;
      const key = cellsOf(k).find(cell => input(cell).value.toLowerCase() !== letterAt(cell));
      if (!key) return;
      state[k].hinted = true;
      cellWords.get(key).forEach(j => { state[j].hinted = true; });
      input(key).value = letterAt(key);
      input(key).closest(".cross-cell").classList.add("given");
      active = k;
      highlight();
      feedbackSay("good", `Here's a letter for ${words[k].number} ${words[k].down ? "down" : "across"}.`);
    };
    $("#crossCheck").onclick = () => {
      if (done) return;
      let newlyRight = 0, wrongWords = 0;
      words.forEach((w, k) => {
        if (state[k].right) return;
        const t = typed(k);
        if (t.length < w.word.length) return;
        if (t === w.word) { state[k].right = true; newlyRight++; cellsOf(k).forEach(key => { input(key).readOnly = true; input(key).closest(".cross-cell").classList.add("right"); }); }
        else {
          wrongWords++;
          if (!state[k].wrong.includes(t)) state[k].wrong.push(t);
          cellsOf(k).forEach(key => { if (input(key).value.toLowerCase() !== letterAt(key)) input(key).closest(".cross-cell").classList.add("wrong"); });
        }
      });
      app.querySelectorAll(".cross-clue").forEach(b => b.classList.toggle("solved", state[Number(b.dataset.word)].right));
      if (state.every(s => s.right)) return finish();
      if (wrongWords) { oopsTone(); feedbackSay("oops", `${wrongWords === 1 ? "One word has" : `${wrongWords} words have`} a letter to fix (shown in red).`); }
      else if (newlyRight) { chimeRight(); feedbackSay("good", `${newlyRight} more right. Keep going!`); }
      else feedbackSay("", "Fill in a whole word, then press Check.");
    };
    const finish = () => {
      done = true;
      chimeRight();
      // One result per word, in the order the activity listed them
      items.forEach(item => {
        const s = state[item.index];
        wordGameResult(item, { correct: true, wrong: s.wrong, stars: s.wrong.length || s.hinted ? 1 : 2, missed: s.wrong.length || s.hinted ? [item.skill] : [], startedAt });
      });
      session.i = items.length - 1;
      $("#crossHint").disabled = true;
      $("#crossCheck").disabled = true;
      feedbackSay("good", "Crossword complete!");
      $("#wgDone").innerHTML = `<div class="row center">${nextRoundHTML()}</div>`;
      wireNextRound();
    };
    focusWord(0);
  }

  /* Letter Grid: join letters that touch (across, down or diagonally) to make words */
  const GRID_LETTERS = "eeeeeeeaaaaaiiiiiooooouuussssrrrrttttnnnnnllllddddcccmmmpppgghhbbffyywwkvjxz";
  const GRID_POINTS = len => (len <= 3 ? 1 : len === 4 ? 2 : len === 5 ? 3 : len === 6 ? 5 : 8);
  function gridSolve(tiles, size, dict, prefixes, min) {
    const found = new Set();
    const walk = (at, used, word) => {
      if (!prefixes.has(word) && !dict.has(word)) return;
      if (word.length >= min && dict.has(word)) found.add(word);
      const r = Math.floor(at / size), c = at % size;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr, cc = c + dc, next = rr * size + cc;
        if ((dr || dc) && rr >= 0 && cc >= 0 && rr < size && cc < size && !used.has(next)) { used.add(next); walk(next, used, word + tiles[next]); used.delete(next); }
      }
    };
    tiles.forEach((t, i) => walk(i, new Set([i]), t));
    return found;
  }
  // The tiles a word could use, in order, or null if it can't be made in the grid
  function gridPath(tiles, size, word) {
    const path = [];
    const go = (at, rest) => {
      if (!rest.startsWith(tiles[at]) || path.includes(at)) return false;
      path.push(at);
      const left = rest.slice(tiles[at].length);
      if (!left) return true;
      const r = Math.floor(at / size), c = at % size;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr, cc = c + dc;
        if ((dr || dc) && rr >= 0 && cc >= 0 && rr < size && cc < size && go(rr * size + cc, left)) return true;
      }
      path.pop();
      return false;
    };
    for (let i = 0; i < tiles.length; i++) if (go(i, word)) return path;
    return null;
  }
  let gridPrefixes = null;
  let gridCommon = null;
  const gridEveryday = () => (gridCommon = gridCommon || new Set(JSON.stringify([window.SENTENCES, window.PASSAGES, window.STORIES, window.WORD_CLUES,
    Object.values(LISTS).map(l => l.items.map(it => it.spelling))]).match(/\b[a-z]{3,}\b/g))); // lower case only, so no names
  async function showLetterGrid(q) {
    document.body.classList.add("playing-game");
    const my = phase;
    app.innerHTML = gameShell("letter-grid", `<p class="wb-kicker">Letter Grid</p><p class="wg-lead">Getting the letters ready…</p>`);
    wireStop();
    const dict = await loadDictionary();
    if (my !== phase) return;
    if (!dict) { feedbackSay("oops", "Letter Grid needs the internet the first time, to fetch its word list. Try again when you're connected."); return; }
    if (!gridPrefixes) { gridPrefixes = new Set(); dict.forEach(w => { for (let i = 1; i < w.length; i++) gridPrefixes.add(w.slice(0, i)); }); }
    const size = q.size, min = q.min;
    const want = size === 4 ? 30 : 40;
    let tiles = [], all = new Set();
    for (let t = 0; t < 60 && all.size < want; t++) {
      tiles = Array.from({ length: size * size }, () => GRID_LETTERS[Math.floor(Math.random() * GRID_LETTERS.length)]);
      if (tiles.filter(x => "aeiou".includes(x)).length < size + 1) continue;
      tiles = tiles.map(x => (x === "q" ? "qu" : x));
      all = gridSolve(tiles, size, dict, gridPrefixes, min);
    }
    const startedAt = Date.now();
    const found = [];
    const notWords = [];
    let path = [];
    let done = false;
    // The goal is half the everyday words in this grid (rare words count when found, but not towards the goal)
    const goal = Math.min(12, Math.max(5, Math.round([...all].filter(w => gridEveryday().has(w)).length * 0.5)));
    app.innerHTML = gameShell("letter-grid", `
      <p class="wb-kicker">Letter Grid</p>
      <p class="wg-lead">Join letters that touch, across, down or diagonally, to make words of ${min} letters or more. Use each tile once in a word. Aim for <b>${goal}</b> words.</p>
      <div class="grid-play">
        <div>
          <div class="grid-board" id="gridBoard" style="--size:${size}" role="group" aria-label="Letter grid">${tiles.map((t, i) => `<button type="button" class="grid-tile" data-tile="${i}">${esc(t)}</button>`).join("")}</div>
          <div class="grid-current" id="gridWord" aria-live="polite">&nbsp;</div>
          <div class="row center wb-actions"><button type="button" class="btn" id="gridClear">Clear</button><button type="button" class="btn primary" id="gridAdd">Add word</button></div>
          <p class="hint">On a keyboard, just type a word and press Enter.</p>
        </div>
        <div class="grid-found"><p class="grid-score" id="gridScore"></p><ul id="gridList"></ul>
          <button type="button" class="btn" id="gridFinish">I've finished</button></div>
      </div>`);
    wireStop();
    const word = () => path.map(i => tiles[i]).join("");
    const points = () => found.reduce((t, w) => t + GRID_POINTS(w.length), 0);
    const draw = () => {
      app.querySelectorAll("[data-tile]").forEach(b => {
        const i = Number(b.dataset.tile);
        b.classList.toggle("on", path.includes(i));
        b.classList.toggle("last", path[path.length - 1] === i);
      });
      $("#gridWord").textContent = word() || " ";
      $("#gridScore").innerHTML = `<b>${found.length}</b> ${found.length === 1 ? "word" : "words"} · <b>${points()}</b> points${found.length >= goal ? " · goal reached!" : ""}`;
      $("#gridList").innerHTML = found.slice().reverse().map(w => `<li><span>${esc(w)}</span><small>+${GRID_POINTS(w.length)}</small></li>`).join("");
    };
    const adjacent = (a, b) => Math.abs(Math.floor(a / size) - Math.floor(b / size)) <= 1 && Math.abs((a % size) - (b % size)) <= 1;
    app.querySelectorAll("[data-tile]").forEach(b => {
      b.onclick = () => {
        if (done) return;
        const i = Number(b.dataset.tile);
        if (path[path.length - 1] === i) path.pop();
        else if (!path.includes(i) && (!path.length || adjacent(path[path.length - 1], i))) path.push(i);
        else path = [i];
        draw();
      };
    });
    const add = () => {
      const w = word();
      if (!w) return;
      if (w.length < min) feedbackSay("oops", `Words need ${min} letters or more.`);
      else if (found.includes(w)) feedbackSay("oops", `You already have <b>${esc(w)}</b>.`);
      else if (!dict.has(w)) { if (notWords.length < 8 && !notWords.includes(w)) notWords.push(w); oopsTone(); feedbackSay("oops", `<b>${esc(w)}</b> isn't in our word list. Check the spelling.`); }
      else { found.push(w); chimeRight(); feedbackSay("good", `<b>${esc(w)}</b> +${GRID_POINTS(w.length)}`); }
      path = [];
      draw();
    };
    $("#gridAdd").onclick = add;
    $("#gridClear").onclick = () => { path = []; draw(); };
    let typedWord = "";
    listenKeys(e => {
      if (done) return;
      if (e.key === "Enter") { e.preventDefault(); typedWord = ""; add(); return; }
      if (e.key === "Backspace") { e.preventDefault(); typedWord = typedWord.slice(0, -1); }
      else if (/^[a-z]$/i.test(e.key)) typedWord += e.key.toLowerCase();
      else return;
      const p = gridPath(tiles, size, typedWord);
      if (p) path = p;
      else if (typedWord) { feedbackSay("oops", `<b>${esc(typedWord)}</b> can't be made in this grid.`); typedWord = word(); }
      else path = [];
      draw();
    });
    $("#gridFinish").onclick = () => {
      if (done) return;
      done = true;
      stopKeys && stopKeys();
      const earned = found.length >= goal ? 2 : found.length >= 3 ? 1 : 0;
      q.label = `${size} × ${size} grid: ${found.length} ${found.length === 1 ? "word" : "words"}, ${points()} points`;
      q.answer = `${goal} words`;
      wordGameResult(q, { correct: found.length >= 3, wrong: notWords, stars: earned, missed: found.length >= goal ? [] : [q.skill], startedAt });
      // Ideas for next time: everyday words from PopSpell's own lists, sentences and stories, not rare Scrabble words
      const everyday = gridEveryday();
      const longest = [...all].filter(w => !found.includes(w) && everyday.has(w)).sort((a, b) => b.length - a.length || a.localeCompare(b)).slice(0, 12);
      app.querySelectorAll("[data-tile], #gridAdd, #gridClear, #gridFinish").forEach(b => { b.disabled = true; });
      feedbackSay(found.length >= goal ? "good" : "", `You found ${found.length} ${found.length === 1 ? "word" : "words"} and scored ${points()} points. <span class="stars-inline">${stars(earned)}</span>`);
      $("#wgDone").innerHTML = `${longest.length ? `<div class="wb-rule"><b>Some words you could find next time:</b> ${longest.map(esc).join(", ")}</div>` : ""}
        <div class="row center">${nextRoundHTML()}</div>`;
      wireNextRound();
    };
    draw();
  }

  /* ---------- Number games for older pupils: Make the Target, Equal Pairs, Number Line ---------- */

  // Shows maths the way it's written: 3/4 as a stacked fraction, 2^5 as a power, minus signs as −
  const mathHTML = text => esc(String(text))
    .replace(/(\d+)\/(\d+)/g, '<span class="ng-frac"><span>$1</span><span>$2</span></span>')
    .replace(/\^(\d+)/g, "<sup>$1</sup>")
    .replace(/-(?=\d)/g, "−");
  const mathSay = text => String(text).replace(/(\d+)\/(\d+)/g, "$1 over $2").replace(/\^(\d+)/g, " to the power $1").replace(/√/g, "square root of ");

  /* Make the Target: join two tiles with an operation; the answer becomes a new tile. Make the target to win. */
  function showMakeTarget(q) {
    document.body.classList.add("playing-game");
    const startedAt = Date.now();
    let nextId = 0;
    const start = () => q.tiles.map(v => ({ v, id: nextId++ }));
    let tiles = start();
    const history = []; // earlier tile sets, for Undo
    const work = [];    // the steps made so far, as text
    const wrong = [];
    let first = null, op = null, hints = 0, done = false;
    app.innerHTML = gameShell("make-target", `
      <p class="wb-kicker">Make the Target</p>
      <div class="ng-target"><span>Target</span><b>${q.target}</b></div>
      <p class="wg-lead">Tap a number, then + − × or ÷, then another number. Your answer becomes a new tile. You don't have to use them all.</p>
      <div class="ng-tiles" id="ngTiles" role="group" aria-label="Number tiles"></div>
      <div class="ng-ops" id="ngOps" role="group" aria-label="Operations">${q.ops.map(o => `<button type="button" class="ng-op" data-op="${o}" aria-label="${{ "+": "add", "−": "subtract", "×": "multiply", "÷": "divide" }[o]}">${o}</button>`).join("")}</div>
      <ol class="ng-work" id="ngWork" aria-live="polite"></ol>
      <div class="row center wb-actions"><button type="button" class="btn" id="ngUndo">↶ Undo</button><button type="button" class="btn" id="ngReset">Start again</button><button type="button" class="btn" id="ngHint">💡 Show a step</button></div>`);
    wireStop();
    const draw = () => {
      $("#ngTiles").innerHTML = tiles.map(t => `<button type="button" class="ng-tile${first === t.id ? " selected" : ""}${t.v === q.target ? " hit" : ""}" data-tile="${t.id}" aria-pressed="${first === t.id}"${done ? " disabled" : ""}>${t.v}</button>`).join("");
      app.querySelectorAll("#ngOps [data-op]").forEach(b => { b.classList.toggle("selected", op === b.dataset.op); b.disabled = done; });
      $("#ngWork").innerHTML = work.map(w => `<li>${esc(w)}</li>`).join("");
      $("#ngUndo").disabled = done || !history.length;
      $("#ngReset").disabled = done || !history.length;
      $("#ngHint").disabled = done;
      $("#ngHint").textContent = hints ? "Show the whole way" : "💡 Show a step";
      app.querySelectorAll("#ngTiles [data-tile]").forEach(b => { b.onclick = () => tap(Number(b.dataset.tile)); });
    };
    const finish = solved => {
      done = true;
      const earned = !solved ? 0 : hints ? 1 : 2;
      wordGameResult(q, { correct: solved, wrong, stars: earned, missed: solved && !hints ? [] : [q.skill], startedAt });
      draw();
      if (solved) chimeRight(); else oopsTone();
      feedbackSay(solved ? "good" : "", solved ? `You made ${q.target}! <span class="stars-inline">${stars(earned)}</span>` : `Here's one way to make ${q.target}.`);
      $("#wgDone").innerHTML = `<div class="wb-rule"><b>${solved ? "Another way" : "One way"}:</b> ${q.steps.map(([a, o, b, r]) => `${a} ${o} ${b} = ${r}`).join(", then ")}</div>
        <div class="row center">${nextRoundHTML()}</div>`;
      wireNextRound();
    };
    const tap = id => {
      if (done) return;
      if (first === null || op === null) { first = first === id ? null : id; feedbackSay("", ""); draw(); return; }
      if (first === id) { first = null; op = null; draw(); return; }
      const a = tiles.find(t => t.id === first), b = tiles.find(t => t.id === id);
      const r = op === "+" ? a.v + b.v : op === "−" ? a.v - b.v : op === "×" ? a.v * b.v : a.v / b.v;
      if (op === "−" && r < 0) { feedbackSay("oops", `${a.v} − ${b.v} goes below zero. Try the bigger number first.`); oopsTone(); return; }
      if (op === "÷" && !Number.isInteger(r)) { feedbackSay("oops", `${a.v} ÷ ${b.v} doesn't give a whole number. Try another pair.`); oopsTone(); if (wrong.length < 8) wrong.push(`${a.v} ÷ ${b.v}`); return; }
      history.push({ tiles: tiles.slice(), work: work.slice() });
      work.push(`${a.v} ${op} ${b.v} = ${r}`);
      tiles = tiles.filter(t => t.id !== a.id && t.id !== b.id).concat({ v: r, id: nextId++ });
      first = null; op = null;
      if (r === q.target) { draw(); return finish(true); }
      if (tiles.length === 1) feedbackSay("oops", `That makes ${r}, not ${q.target}. Undo, or start again.`);
      else feedbackSay("", `${r}${Math.abs(q.target - r) <= 10 ? `: only ${Math.abs(q.target - r)} away!` : ""}`);
      draw();
    };
    app.querySelectorAll("#ngOps [data-op]").forEach(b => {
      b.onclick = () => {
        if (done) return;
        if (first === null) { feedbackSay("oops", "Tap a number first, then the sign."); return; }
        op = op === b.dataset.op ? null : b.dataset.op;
        draw();
      };
    });
    $("#ngUndo").onclick = () => { const h = history.pop(); if (!h) return; tiles = h.tiles; work.length = 0; work.push(...h.work); first = null; op = null; feedbackSay("", ""); draw(); };
    $("#ngReset").onclick = () => { if (work.length && wrong.length < 8) wrong.push(work[work.length - 1]); tiles = start(); history.length = 0; work.length = 0; first = null; op = null; feedbackSay("", ""); draw(); };
    $("#ngHint").onclick = () => {
      if (done) return;
      if (hints) return finish(false);
      hints++;
      const [a, o, b, r] = q.steps[0];
      feedbackSay("", `Try starting with <b>${a} ${o} ${b} = ${r}</b>. Start again first if you've used those tiles.`);
      draw();
    };
    draw();
  }

  /* Equal Pairs: twelve cards face up; tap two that are worth the same */
  function showEqualPairs(q) {
    document.body.classList.add("playing-game");
    const startedAt = Date.now();
    const cards = shuffle(q.pairs.flatMap(([a, b], i) => [{ text: a, pair: i }, { text: b, pair: i }])).map((c, id) => Object.assign(c, { id }));
    const matched = new Set();
    const misses = {};
    const wrong = [], missed = [];
    let selected = null;
    let done = false;
    app.innerHTML = gameShell("equal-pairs", `
      <p class="wb-kicker">Equal Pairs</p>
      <h1 class="wb-clue">${esc(q.title)}</h1>
      <p class="wg-lead">Tap two cards that are worth the same. Match all six pairs.</p>
      <div class="ng-cards" id="ngCards" role="group" aria-label="Cards"></div>`);
    wireStop();
    const draw = () => {
      const glow = selected !== null && (misses[selected] || 0) >= 2 ? cards.find(c => c.pair === cards[selected].pair && c.id !== selected).id : -1;
      $("#ngCards").innerHTML = cards.map(c => `<button type="button" class="ng-card${matched.has(c.pair) ? " matched" : ""}${selected === c.id ? " selected" : ""}${glow === c.id ? " hinted" : ""}"
        data-card="${c.id}" aria-pressed="${selected === c.id}" aria-label="${esc(mathSay(c.text))}"${matched.has(c.pair) || done ? " disabled" : ""}>${mathHTML(c.text)}</button>`).join("");
      app.querySelectorAll("#ngCards [data-card]").forEach(b => { b.onclick = () => tap(Number(b.dataset.card)); });
    };
    const tap = id => {
      if (done || matched.has(cards[id].pair)) return;
      if (selected === null || selected === id) { selected = selected === id ? null : id; draw(); return; }
      const a = cards[selected], b = cards[id];
      if (a.pair === b.pair) {
        matched.add(a.pair);
        selected = null;
        feedbackSay("good", `${mathHTML(a.text)} = ${mathHTML(b.text)}`);
        if (matched.size === q.pairs.length) return finish();
      } else {
        misses[a.id] = (misses[a.id] || 0) + 1;
        misses[b.id] = (misses[b.id] || 0) + 1;
        if (wrong.length < 8) wrong.push(`${a.text} ≠ ${b.text}`);
        missed.push(q.skill);
        oopsTone();
        feedbackSay("oops", `${mathHTML(a.text)} and ${mathHTML(b.text)} aren't worth the same.${misses[b.id] >= 2 ? " Tap a card again and its partner will glow." : ""}`);
        selected = id;
      }
      draw();
    };
    const finish = () => {
      done = true;
      const earned = wrong.length ? 1 : 2;
      wordGameResult(q, { correct: true, wrong, stars: earned, missed, startedAt });
      chimeRight();
      draw();
      feedbackSay("good", `All six pairs${wrong.length ? "" : " first time"}! <span class="stars-inline">${stars(earned)}</span>`);
      $("#wgDone").innerHTML = `<div class="row center">${nextRoundHTML()}</div>`;
      wireNextRound();
    };
    draw();
  }

  /* Number Line: tap where the number goes, then check. Arrow keys move the marker too. */
  function showNumberLine(q) {
    document.body.classList.add("playing-game");
    const startedAt = Date.now();
    const span = q.max - q.min;
    const at = v => ((v - q.min) / span) * 100;
    const tidy = v => mathHTML(String(Math.round(v * 1000) / 1000));
    const ticks = [];
    for (let v = q.min, i = 0; v <= q.max + span / 1e6 && i < 60; v = q.min + (++i) * q.step) ticks.push(v);
    const labelled = v => Math.abs(v - q.min) < 1e-9 || Math.abs(v - q.max) < 1e-9 || (Math.abs(v) < 1e-9 && q.min < 0);
    let mark = null, done = false;
    app.innerHTML = gameShell("number-line", `
      <p class="wb-kicker">Number Line</p>
      <p class="wg-lead">Where does this number go? Tap the line, then press Check.</p>
      <div class="ng-show" aria-label="${esc(mathSay(q.show))}">${mathHTML(q.show)}</div>
      <div class="ng-line" id="ngLine" role="slider" tabindex="0" aria-label="Number line from ${esc(String(q.min))} to ${esc(String(q.max))}" aria-valuemin="${q.min}" aria-valuemax="${q.max}">
        <div class="ng-axis"></div>
        ${ticks.map(v => `<span class="ng-tick${labelled(v) ? " major" : ""}" style="left:${at(v)}%">${labelled(v) ? `<small>${tidy(v)}</small>` : ""}</span>`).join("")}
        <span class="ng-mark" id="ngMark" hidden></span><span class="ng-true" id="ngTrue" hidden></span>
      </div>
      <div class="row center wb-actions"><button type="button" class="btn primary" id="ngCheck" disabled>Check</button></div>`);
    wireStop();
    const line = $("#ngLine");
    const place = pct => {
      if (done) return;
      mark = Math.max(0, Math.min(100, pct));
      const m = $("#ngMark");
      m.hidden = false;
      m.style.left = `${mark}%`;
      line.setAttribute("aria-valuenow", String(Math.round((q.min + (mark / 100) * span) * 1000) / 1000));
      $("#ngCheck").disabled = false;
    };
    line.onclick = e => { const r = line.getBoundingClientRect(); place(((e.clientX - r.left) / r.width) * 100); };
    listenKeys(e => {
      if (done) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); place((mark === null ? 50 : mark) + (e.key === "ArrowRight" ? 1 : -1) * (e.shiftKey ? 0.2 : 1)); }
      else if (e.key === "Enter" && mark !== null) { e.preventDefault(); check(); }
    });
    const check = () => {
      if (done || mark === null) return;
      done = true;
      stopKeys && stopKeys();
      const err = Math.abs(mark - at(q.value)) / 100;
      const earned = err <= 0.02 ? 2 : err <= 0.05 ? 1 : 0;
      const t = $("#ngTrue");
      t.hidden = false;
      t.style.left = `${at(q.value)}%`;
      t.innerHTML = `<small>${mathHTML(q.show)}</small>`;
      $("#ngCheck").disabled = true;
      const guess = q.min + (mark / 100) * span;
      wordGameResult(q, { correct: earned > 0, wrong: earned === 2 ? [] : [`about ${Math.round(guess * 100) / 100}`], stars: earned, missed: earned ? [] : [q.skill], startedAt });
      if (earned) chimeRight(); else oopsTone();
      const exact = /[/√%]/.test(q.show) ? ` (about ${Math.round(q.value * 100) / 100})` : "";
      feedbackSay(earned ? "good" : "", `${earned === 2 ? "Spot on!" : earned ? "Close!" : "Not quite."} ${mathHTML(q.show)}${exact} goes at the green mark. <span class="stars-inline">${stars(earned)}</span>`);
      $("#wgDone").innerHTML = `<div class="row center">${nextRoundHTML()}</div>`;
      wireNextRound();
    };
    $("#ngCheck").onclick = check;
    line.focus();
  }

  /* ---------- Counting Canopy: four ways to think about number ---------- */

  const CANOPY_FLASH = { 1: [0], 2: [0, 1], 3: [0, 1, 2],
    4: [0, 1, 5, 6], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 5, 6, 7] };
  function canopyFrame(count, size = 10, flash = false) {
    const spots = new Set(flash ? CANOPY_FLASH[count] : Array.from({ length: count }, (_, i) => i));
    return `<div class="canopy-frame${size === 20 ? " twenty" : ""}" role="img" aria-label="${count} ${count === 1 ? "firefly" : "fireflies"} in a ${size}-frame">
      ${Array.from({ length: size }, (_, i) => `<span class="canopy-cell${spots.has(i) ? " lit" : ""}">${spots.has(i) ? "✦" : ""}</span>`).join("")}</div>`;
  }

  function showCountingCanopy(q) {
    document.body.classList.add("playing-game");
    const act = session.activity;
    const wrong = [];
    const missed = new Set();
    const rejected = new Set();
    const startedAt = Date.now();
    let finished = false;
    let hinted = false;
    let keepFlash = false;
    let flashTimer = null;
    let revealFlash = () => {};
    let left = 0;
    const instructions = {
      flash: "The fireflies light Pip's path. How many flashed? Look again whenever you like.",
      make: `Pip needs one bridge of ${q.total} fireflies. Pick a group for each side so they make ${q.total} altogether.`,
      hide: `Some fireflies are behind the leaves. There are ${q.total} altogether and ${q.visible} are showing. How many are hidden?`,
      compare: "Pip has reached a fork. Which tree has more fireflies, or are they the same?"
    };
    const headings = { flash: "Light the path", make: "Cross the river", hide: "Find the hidden fireflies", compare: "Choose Pip's path" };
    const sceneNames = { flash: "Firefly meadow", make: "River crossing", hide: "Leafy hideout", compare: "Forest fork" };
    const sceneIcons = { flash: "✦", make: "", hide: "🍃", compare: "↗" };
    app.innerHTML = `
      <section class="panel practice activity counting-canopy" style="--accent:${esc(act.colour)}">
        ${progressHTML()}
        <div class="game-trail" aria-label="Forest clearings">${session.items.map((round, i) =>
          `<span class="trail-stone ${i < session.i ? "done" : i === session.i ? "current" : ""}" aria-label="Clearing ${i + 1}: ${sceneNames[round.mode]}${i < session.i ? " complete" : i === session.i ? " current" : ""}">${i < session.i ? "✓" : ({ flash: "✦", make: "🌉", hide: "🍃", compare: "↗" })[round.mode]}</span>`).join("")}</div>
        <p class="canopy-glow">✨ <b id="canopySeeds">${session.results.length}</b> glow seeds collected this run</p>
        <div class="canopy-scene ${q.mode}" id="canopyScene" role="img" aria-label="Pip at the ${sceneNames[q.mode].toLowerCase()}">
          <span class="canopy-sun" aria-hidden="true"></span><span class="canopy-tree one" aria-hidden="true"></span>
          <span class="canopy-tree two" aria-hidden="true"></span><span class="canopy-stream" aria-hidden="true"></span>
          <span class="canopy-bridge" aria-hidden="true">${Array.from({ length: 8 }, () => "<i></i>").join("")}</span>
          <img class="canopy-pip" id="canopyPip" src="assets/brand/pip-listen-small.webp" alt="" width="100" height="100">
          <span class="canopy-obstacle" aria-hidden="true">${sceneIcons[q.mode]}</span>
          <span class="canopy-goal" aria-hidden="true">${session.i === session.items.length - 1 ? "🦉" : "⭐"}</span>
          <span class="canopy-scene-name">${sceneNames[q.mode]}</span>
        </div>
        <div class="canopy-head"><h1>${headings[q.mode]}</h1>
          <button type="button" class="btn small" id="canopyHear">🔊 Hear Pip</button></div>
        <p class="canopy-instruction">${esc(instructions[q.mode])}</p>
        <div class="canopy-work" id="canopyWork"></div>
        <div class="row center"><button type="button" class="btn small" id="canopyHint">💡 Show a clue</button></div>
        <p class="feedback" id="feedback" aria-live="polite"></p>
      </section>`;
    wireStop();
    const work = $("#canopyWork");
    const feedback = $("#feedback");
    const scene = $("#canopyScene");
    const cue = q.mode === "make" ? `canopy-make-${q.total}`
      : q.mode === "hide" ? `canopy-hide-${q.total}-${q.visible}` : `canopy-${q.mode}`;
    const listen = () => sayPhrase([cue, instructions[q.mode]]);
    $("#canopyHear").onclick = listen;
    listen();

    function mistake(value, message) {
      if (wrong.length < 8) wrong.push(value);
      missed.add(q.skill);
      feedback.className = "feedback oops";
      feedback.textContent = message;
      hopperTone(210);
    }
    function finish(methods = []) {
      if (finished) return;
      finished = true;
      if (flashTimer) clearTimeout(flashTimer);
      const earned = wrong.length ? 1 : 2;
      session.results.push({ item: q, correct: true, wrong: wrong.slice(), stars: earned,
        missed: [...missed], methods, seconds: Math.max(1, Math.round((Date.now() - startedAt) / 1000)) });
      awardForestClearing(session);
      $("#canopySeeds").textContent = String(session.results.length);
      if (!session.preview) countGo();
      livePing(session, "word", { word: q.label, ok: !wrong.length });
      scene.classList.add("solved");
      $("#canopyPip").src = "assets/brand/pip-celebrate-small.webp";
      fx.tune(wrong.length ? [4, 6, 8] : [5, 7, 9, 12]);
      fx.pop($("#canopyPip"), "fx-hop");
      fx.burst(scene, scene.offsetWidth / 2, scene.offsetHeight * 0.4, wrong.length ? 10 : 18, ["✦", "✨", "✧", "★"]);
      fx.fly($("#canopyPip"), $("#canopySeeds"), "✨", () => fx.pop($("#canopySeeds"), "fx-pop"));
      const result = q.mode === "make" ? `${methods[0]} makes ${q.total}. The whole bridge is ready!`
        : q.mode === "hide" ? `${q.visible} and ${q.answer} make ${q.total}`
        : q.mode === "compare" ? `${q.left} and ${q.right}: ${q.answer === "same" ? "the same amount" : `${q.answer} has more`}`
        : `${q.total} ${q.total === 1 ? "firefly" : "fireflies"}`;
      const payoff = { flash: "The path lights up!", make: "Pip crosses the river!", hide: "The fireflies come out!", compare: "Pip found the way!" }[q.mode];
      feedback.className = "feedback good";
      feedback.innerHTML = `${payoff} <b>${esc(result)}</b> <span class="stars-inline">${stars(earned)}</span>`;
      // Saying how they knew, or finding another way, shows understanding as well as the answer
      const reflect = { flash: "How did you know how many, without counting one by one?", make: `Can you find another way to make ${q.total}?`,
        hide: "How did you work out how many were hiding?", compare: "How did you know which had more?" }[q.mode];
      if (reflect) feedback.insertAdjacentHTML("afterend", `<p class="canopy-reflect"><span aria-hidden="true">💬</span> ${esc(reflect)} Tell your grown-up.</p>`);
      chimeRight();
      app.querySelectorAll("#canopyWork button, #canopyHint").forEach(button => { button.disabled = true; });
      const next = document.createElement("div");
      next.className = "row center";
      const last = session.i === session.items.length - 1;
      next.innerHTML = `<button class="btn big primary" id="nextQ" disabled>${last ? "See the forest celebration 🏆" : "Keep exploring →"}</button>`;
      feedback.after(next);
      const nextButton = $("#nextQ");
      nextButton.onclick = () => { if (last) showActivitySummary(); else { session.i++; showQuestion(); } };
      setTimeout(() => { if (app.contains(nextButton)) { nextButton.disabled = false; nextButton.focus(); } },
        matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1900);
    }
    function choices(options, labelFor, wrongMessage, visual = false) {
      const box = $("#canopyChoices");
      box.innerHTML = options.map((value, i) => `<button type="button" class="canopy-choice${visual ? " visual" : ""}" data-choice="${i}" ${rejected.has(String(value)) ? "disabled" : ""}>
        ${visual ? `<span class="canopy-choice-stars" aria-hidden="true">${"✦".repeat(Number(value))}</span><b>${esc(labelFor(value))}</b>` : esc(labelFor(value))}</button>`).join("");
      box.querySelectorAll("[data-choice]").forEach(button => {
        const value = String(options[Number(button.dataset.choice)]);
        button.onclick = () => {
          if (finished || rejected.has(value)) return;
          if (value === q.answer) return finish();
          rejected.add(value);
          mistake(labelFor(value), wrongMessage);
          button.disabled = true;
          if (rejected.size >= 2) box.querySelectorAll("button").forEach(b => {
            if (String(options[Number(b.dataset.choice)]) === q.answer) b.classList.add("hinted");
          });
        };
      });
    }
    function renderMake() {
      const group = (n, side) => `<button type="button" class="canopy-group-card" data-side="${side}" data-count="${n}"
        aria-label="Choose ${n} ${n === 1 ? "firefly" : "fireflies"} for ${side === "left" ? "the first" : "the second"} side">
        <span class="canopy-group-stars" aria-hidden="true">${"✦".repeat(n)}</span><strong>${n}</strong></button>`;
      const firstOptions = [1, 2, 3, 4].filter(n => n < q.total);
      const needed = q.total - left;
      const secondOptions = left ? shuffle([needed, ...[needed - 2, needed - 1, needed + 1, needed + 2]
        .filter(n => n > 0 && n < q.total).slice(0, 2)]) : [];
      work.innerHTML = `<p class="canopy-target">Light the bridge with <b>${q.total}</b> fireflies</p>
        <div class="canopy-bridge-builder"><div class="canopy-selected"><span>First side</span>
          <b>${left ? `${"✦".repeat(left)} <small>${left}</small>` : "?"}</b></div>
          <span class="canopy-plus">+</span><div class="canopy-selected"><span>Second side</span><b>?</b></div></div>
        <p class="canopy-pick">${left ? `Choose a second group to make ${q.total} altogether.` : "Choose a first group of fireflies."}</p>
        <div class="canopy-group-options" role="group" aria-label="${left ? "Choose the second firefly group" : "Choose the first firefly group"}">
          ${(left ? secondOptions : firstOptions).map(n => group(n, left ? "right" : "left")).join("")}</div>
        ${left ? `<button type="button" class="btn small canopy-change" id="canopyChange">↩ Change first group</button>` : ""}`;
      work.querySelectorAll("[data-count]").forEach(button => {
        button.onclick = () => {
          const n = Number(button.dataset.count);
          if (button.dataset.side === "left") {
            left = n;
            feedback.textContent = "";
            hopperTone(390);
            renderMake();
            work.querySelector("[data-side=right]")?.focus();
          } else if (left + n === q.total) {
            work.querySelectorAll(".canopy-selected b")[1].innerHTML = `${"✦".repeat(n)} <small>${n}</small>`;
            finish([`${left} + ${n}`]);
          }
          else {
            mistake(`${left} + ${n}`, `${left} and ${n} make ${left + n}. Pip needs ${q.total}. Try another group.`);
            button.disabled = true;
          }
        };
      });
      if (left) $("#canopyChange").onclick = () => { left = 0; renderMake(); };
    }
    if (q.mode === "make") renderMake();
    else if (q.mode === "flash") {
      work.innerHTML = `<div class="canopy-flash" id="canopyFlash">${canopyFrame(q.total, 10, true)}
        <span class="canopy-cover" aria-hidden="true">🍃</span></div>
        <button type="button" class="btn small" id="canopyAgain">👀 Look again</button>
        <div class="canopy-choices" id="canopyChoices" role="group" aria-label="How many fireflies?"></div>`;
      const flash = $("#canopyFlash");
      revealFlash = () => {
        flash.classList.remove("covered");
        if (flashTimer) clearTimeout(flashTimer);
        if (!keepFlash) flashTimer = setTimeout(() => { if (!finished && app.contains(flash)) flash.classList.add("covered"); }, 1800);
      };
      $("#canopyAgain").onclick = revealFlash;
      choices(q.options, n => String(n), "Look again at the fireflies. You can replay them as often as you like.", true);
      revealFlash();
    } else if (q.mode === "hide") {
      work.innerHTML = `<p class="canopy-target"><b>${q.total}</b> fireflies in all</p>
        <div class="canopy-groups"><div><h2>I can see ${q.visible}</h2>${canopyFrame(q.visible, q.total > 10 ? 20 : 10)}</div>
          <div class="canopy-hidden"><span aria-hidden="true">🍃</span><b>How many are hiding?</b></div></div>
        <div class="canopy-choices" id="canopyChoices" role="group" aria-label="How many are hiding?"></div>`;
      choices(q.options, n => String(n), `Count on from ${q.visible} to ${q.total}. How many more?`, true);
    } else {
      const frame = Math.max(q.left, q.right) > 10 ? 20 : 10; // teen numbers get a twenty-frame
      work.innerHTML = `<div class="canopy-groups compare"><div><h2>Owl's tree</h2>${canopyFrame(q.left, frame)}</div>
        <div><h2>Fox's tree</h2>${canopyFrame(q.right, frame)}</div></div>
        <div class="canopy-choices" id="canopyChoices" role="group" aria-label="Compare the two groups"></div>`;
      choices(q.options, v => ({ left: "Owl has more", same: "The same", right: "Fox has more" })[v],
        "Look again. Line up the fireflies in both groups and see which has extras.");
    }
    $("#canopyHint").onclick = () => {
      if (finished) return;
      if (!hinted) { hinted = true; if (wrong.length < 8) wrong.push("used a clue"); missed.add(q.skill); }
      feedback.className = "feedback good";
      if (q.mode === "flash") {
        keepFlash = true; revealFlash();
        feedback.textContent = "The fireflies will stay visible. Look for groups you know.";
      } else if (q.mode === "make") {
        feedback.textContent = left ? `Start with ${left}. Count on until ${q.total}. How many more fireflies do you need?`
          : `Choose a first group. Then count how many more you need to make ${q.total}.`;
      } else if (q.mode === "hide") {
        feedback.textContent = `Count on: ${Array.from({ length: q.total - q.visible + 1 }, (_, i) => q.visible + i).join(", ")}. How many hops?`;
      } else {
        feedback.textContent = `Owl has ${q.left}; Fox has ${q.right}. Which has more, or are they equal?`;
      }
    };
  }

  function showActivitySummary() {
    newScreen();
    const r = session.results;
    const right = r.filter(x => x.correct).length;
    const firstGo = r.filter(x => x.correct && !x.wrong.length).length;
    const earned = r.reduce((t, x) => t + x.stars, 0);
    const skills = {};
    r.forEach(x => x.missed.forEach(s => { skills[s] = (skills[s] || 0) + 1; }));
    const act = session.activity;
    const trialNote = saveTrialResult(session);
    const canopy = String(act.id || "").startsWith("g-canopy-");
    const glowEarned = canopy ? r.length : 0;
    const hopper = String(act.id || "").startsWith("g-hopper-") && !isAssessment(act.id);
    const hopperSeeds = r.length + (session.bonusSeeds || 0);
    const bestNotes = personalBests(session, firstGo, r.length);
    const reward = rewardWork(session, firstGo, r.length, bestNotes);
    app.innerHTML = `
      <section class="panel summary" style="--accent:${esc(act.colour)}">
        ${previewBanner()}
        ${plainGame(act) ? "" : pipHTML("big", "cheer", "", "celebrate")}
        <h1>${right === r.length ? (firstGo === r.length ? "Perfect — all right first time!" : "You got them all!") : `You got ${right} out of ${r.length}!`}</h1>
        <p class="meta">${session.pupil ? `${esc(session.pupil)} · ` : ""}${esc(act.title)} · ★ ${earned} stars · ${firstGo} right first time</p>
        ${TRIAL_MODE ? `<p class="hint" role="status">${esc(trialNote)}</p>` : ""}
        ${canopy ? `<div class="canopy-victory" role="status">
          <span aria-hidden="true">✨ 🦉 ✨</span><h2>Forest Explorer!</h2>
          <p>Pip reached the owl and opened ${r.length} forest clearings. The whole path is glowing!</p>
          <p>${session.preview ? "Teacher preview: no glow seeds are saved." : `You collected ${glowEarned} glow seeds to build Pip's Forest!`}</p></div>
          <div id="forestCollection"></div>
          ${session.preview ? "" : `<p><a class="btn small" href="#/forest">Visit my forest →</a></p>`}` : ""}
        ${hopper ? `<div class="canopy-victory hopper-victory" role="status">
          <span aria-hidden="true">🎁 💎 🎁</span><h2>River Champion!</h2>
          <p>Pip crossed ${r.length} musical rivers on bridges you built, and found the treasure!</p>
          <p>${session.preview || TRIAL_MODE ? "Practice run: no glow seeds are saved." : `You grew ${hopperSeeds} glow seeds for Pip's Forest!`}</p></div>
          ${session.preview || TRIAL_MODE ? "" : `<div id="forestCollection"></div><p><a class="btn small" href="#/forest">Visit my forest →</a></p>`}` : ""}
        ${REPORTING && !session.preview ? `<p class="sent no-print" id="sent" aria-live="polite">📤 Sending to your teacher…</p>` : ""}
        ${rewardHTML(reward)}
        ${bestsHTML(bestNotes)}
        <details class="summary-details"><summary>See all my answers</summary>
        ${Object.keys(skills).length ? `<div class="sound-report"><h2>To practise</h2><ul>${Object.entries(skills).sort((a, b) => b[1] - a[1])
          .map(([s, n]) => `<li><span class="chip">${esc(s)}</span> ×${n}</li>`).join("")}</ul></div>` : ""}
        <table class="results">
          <thead><tr><th>Question</th><th>Result</th><th>Your answers</th></tr></thead>
          <tbody>${r.map(x => `<tr class="${x.correct ? "" : "missed"}"><td class="rw">${esc(x.item.label)}</td>
            <td>${x.correct ? `<span class="star-cell">${stars(x.stars)}</span>` : `<span class="miss">Answer: ${esc(x.item.answer)}</span>`}</td>
            <td class="tries-cell">${x.wrong.length ? x.wrong.map(w => `<s>${esc(w)}</s>`).join(" ") : "—"}</td></tr>`).join("")}</tbody>
        </table>
        </details>
        <div class="row center no-print">
          ${TRIAL_MODE ? `<button class="btn primary" id="trialFinish" type="button">Finished: hand back to ${esc(trial?.teacher || "your teacher")}</button>`
            : `<button class="btn primary" id="againAct">Have another go</button><a class="btn" href="#/">Choose something else</a>`}
        </div>
      </section>`;
    if (canopy || (hopper && $("#forestCollection"))) renderForestCollection($("#forestCollection"), session.preview);
    if (hopper && !calm()) { fx.win(); setTimeout(() => fx.burst(app.querySelector(".hopper-victory"), 160, 30, 24, ["💎", "⭐", "✨", "🎵"]), 300); }
    sayPhrase(right === r.length ? PHRASES.allDone : PHRASES.finished);
    livePing(session, "end");
    session.ended = true;
    const my = phase;
    if (!session.preview) syncProgress(); // so the stars and bests are there on any device
    sendReport(session, true).then(sent => {
      const note = $("#sent");
      if (!note || my !== phase || sent === null) return;
      note.textContent = sent ? "✓ Sent to your teacher" : "Saved — it will reach your teacher when the internet is back.";
    });
    if (TRIAL_MODE) $("#trialFinish").onclick = finishTrial;
    else $("#againAct").onclick = () => startActivity(act);
  }

  /* ---------- Starting checks: where each pupil starts in the teaching order ---------- */

  // One try per question, no help and no marks shown, so the teacher's Next steps can start each
  // pupil in the right place. Spelling uses new words (each list's challenge words): it tries a few
  // lists spread through each stage, and only goes through a stage list by list once one is missed.
  // Numbers tries two questions from each numeracy activity, easiest level first. Both stop after
  // 3 gaps, as the work beyond them is too hard for now.
  const CHECK_GAPS = 3;
  const CHECK_SCREEN = 4;
  const CHECKS = {
    spelling: { id: "check-spelling", title: "Starting check: spelling", icon: "🔤", accent: "#0f766e",
      blurb: "Listen to each word and spell it. Some words get tricky. That's fine, just have a go!" },
    numbers: { id: "check-numbers", title: "Starting check: numbers", icon: "🔢", accent: "#FF4081",
      blurb: "Answer each question. Some get tricky. That's fine, just have a go!" }
  };
  const checkKind = id => Object.keys(CHECKS).find(k => CHECKS[k].id === id) || null;
  // Placement work (starting checks and Pip's Sound Quest) deliberately goes past what a pupil
  // can do yet, so it's kept out of progress figures, stars and the CfE overview
  const isAssessment = id => !!checkKind(id) || /^assess-/.test(String(id || ""));

  const LEVELS = ["Early", "First", "Second"];
  const numberOrder = () => {
    const area = window.PopActivities && window.PopActivities.AREAS.find(a => a.id === "numeracy");
    return area ? area.activities.filter(a => a.check !== false).sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level)) : [];
  };
  // Up to n lists spread evenly through a stage, always including its first and last
  const spread = (ids, n) => ids.length <= n ? ids : Array.from({ length: n }, (_, k) => ids[Math.round((k * (ids.length - 1)) / (n - 1))]);

  function checkWord(id) {
    const l = LISTS[id];
    const pool = l.checks.length ? l.checks : l.items;
    return Object.assign({}, pool[Math.floor(Math.random() * pool.length)], { challenge: false, from: id });
  }

  // Each yields the next question; the answer to it is in results by the time it resumes.
  // ask makes the question for a list: a word to spell, or (Pip's Sound Quest) a word to read.
  function* spellingQuestions(results, ask = checkWord) {
    const lastRight = () => results[results.length - 1].correct;
    let gaps = 0;
    for (const stage of STAGES) {
      const ids = stage.lists.map(l => l.id);
      const tried = {};
      let missed = false;
      for (const id of spread(ids, CHECK_SCREEN)) {
        yield ask(id);
        tried[id] = lastRight();
        if (!tried[id]) { missed = true; break; }
      }
      if (!missed) continue;
      for (const id of ids) {
        if (!(id in tried)) { yield ask(id); tried[id] = lastRight(); }
        if (!tried[id] && ++gaps >= CHECK_GAPS) return;
      }
    }
  }
  function* numberQuestions(results) {
    let gaps = 0;
    for (const act of numberOrder()) {
      let missed = false;
      for (const q of typical(act.make(), 2)) {
        yield Object.assign({ spelling: q.label, tokens: [] }, q, { from: act.id });
        if (!results[results.length - 1].correct) missed = true;
      }
      if (missed && ++gaps >= CHECK_GAPS) return;
    }
  }

  // The lists or activities with a gap (any word or question missed), in teaching order
  function checkGaps(words) {
    const order = STAGES.flatMap(st => st.lists.map(l => l.id)).concat(numberOrder().map(a => a.id));
    return [...new Set(words.filter(w => w.from && !w.correct).map(w => w.from))]
      .sort((a, b) => order.indexOf(a) - order.indexOf(b));
  }

  function showCheckStart(kind) {
    const c = CHECKS[kind];
    document.title = `${c.title} · ${SITE.title}`;
    app.innerHTML = `
      <section class="panel start" style="--accent:${esc(c.accent)}">
        <a class="back" href="#/">← All lists</a>
        ${previewBanner()}
        <div class="start-pip">${pipHTML("small", "bob", "", "think")}</div>
        <p class="eyebrow">${c.icon} Starting check</p>
        <h1>${esc(c.title.replace("Starting check: ", "Let's see what you know: "))}</h1>
        <p class="tip">${esc(c.blurb)}</p>
        <p class="hint">You get one go at each question, and it stops by itself when the questions get too hard. It takes about 10 minutes.</p>
        ${previewMode ? "" : `<div class="pupil" id="pupilBox"></div>`}
        <button class="btn big primary" id="go">${previewMode ? "▶ Test this check" : "▶ Start"}</button>
      </section>`;
    const go = $("#go");
    if (previewMode) { go.onclick = () => startCheck(kind); go.focus(); return; }
    const box = $("#pupilBox");
    mountPupil(box, { onEnter: () => go.click() });
    (getPupil() ? go : box.querySelector(".pupil-name")).focus();
    go.onclick = () => { if (takePupilName(box)) startCheck(kind); };
  }

  function startCheck(kind) {
    const c = CHECKS[kind];
    const results = [];
    session = {
      list: { id: c.id, title: c.title, accent: c.accent }, check: kind, i: -1, results, items: [],
      pupil: previewMode ? "" : getPupil(), sent: false, preview: previewMode, secureBefore: new Set(),
      questions: kind === "spelling" ? spellingQuestions(results) : numberQuestions(results)
    };
    livePing(session, "start");
    nextCheckQuestion();
  }

  function nextCheckQuestion() {
    const step = session.questions.next();
    if (step.done) return session.quest ? showIslandEnd() : showCheckEnd();
    session.items.push(step.value);
    session.i = session.items.length - 1;
    showCheckQuestion();
  }

  function showCheckQuestion() {
    newScreen();
    const q = session.items[session.i];
    const spelling = session.check === "spelling";
    const quest = session.quest;
    if (!spelling && !q.say) q.say = questionSay(q); // read out, as in every activity
    const hearOptions = q.kind === "choice" && q.sayOptions !== false && (q.sayOptions || q.options.some(o => /[a-z]{2}/i.test(o)));
    app.innerHTML = `
      <section class="panel practice activity${quest ? " quest-q" : ""}" style="--accent:${esc(session.list.accent)}">
        ${previewBanner()}
        <div class="progress">
          <a class="stop" href="#/" id="stopLink">✕ ${quest ? "Map" : "Stop"}</a>
          <span>${quest ? `${quest.icon} ${esc(quest.title)}` : `${spelling ? "Word" : "Question"} ${session.i + 1}`}</span>
          ${helpHTML()}
        </div>
        ${quest ? `<div class="quest-stones" aria-hidden="true">${session.items.map((_, k) => `<span class="${k < session.i ? "done" : "now"}"></span>`).join("")}</div>
          <div class="quest-pip">${pipHTML("small", "bob", "", quest.pose)}</div>` : ""}
        <p class="phase q-prompt">${spelling ? "Listen, then spell the word" : esc(q.prompt)}</p>
        ${spelling ? sentenceHTML(q, true) : q.html || ""}
        ${q.kind === "choice"
          ? `<div class="q-options${q.readWords ? " read-words" : ""}">${q.options.map((opt, i) => `<div class="q-option-wrap"><button type="button" class="q-option" data-opt="${i}">${esc(opt)}</button>
              ${hearOptions ? `<button type="button" class="q-hear" data-hear="${i}" aria-label="Hear ${esc(opt)}">🔊</button>` : ""}</div>`).join("")}</div>`
          : `<form class="spell-form" id="checkForm" autocomplete="off">
              <label for="checkAnswer" class="sr-only">Your answer</label>
              <input id="checkAnswer" class="answer" type="text" inputmode="${q.input === "numeric" || q.input === "decimal" ? q.input : "text"}" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" maxlength="40">
              <button class="btn primary" type="submit">Next →</button></form>`}
        ${spelling ? `<div class="row center">
          <button class="btn" id="hear" type="button">🔊 Hear the word</button>
          ${wantSentence(q) ? `<button class="btn" id="hearSentence" type="button">💬 Hear the sentence</button>` : ""}
        </div>` : q.say ? `<div class="row center"><button class="btn" id="hearQ" type="button">🔊 Hear it again</button></div>` : ""}
      </section>`;
    wireStop();

    // No marks during the check: the answer is kept and the next question comes straight away
    const answer = value => {
      let correct;
      let missed = [];
      if (spelling) {
        const res = compare(value, q);
        correct = res.right;
        if (!correct) missed = res.boxes.filter(b => !b.ok).map(b => b.tok);
      } else {
        correct = [q.answer].concat(q.accept || []).some(a => norm(a) === norm(value));
        if (!correct) missed = [q.skill];
      }
      session.results.push({ item: q, correct, wrong: correct ? [] : [value], stars: 0, missed });
      livePing(session, "word", { word: q.label || q.spelling, ok: correct });
      if (!quest) return nextCheckQuestion();
      // The quest never says right or wrong: every answer gets the same friendly sparkle
      tones([587, 784], 0.12);
      app.querySelectorAll(".q-option, .q-hear, #checkForm button, #checkAnswer").forEach(el => { el.disabled = true; });
      const sparkle = document.createElement("p");
      sparkle.className = "quest-sparkle pop";
      sparkle.textContent = `✨ ${pick(CHEERS)}`;
      app.querySelector(".practice").append(sparkle);
      later(() => nextCheckQuestion(), 750);
    };

    if (spelling) {
      $("#hear").onclick = () => { sayWord(q.spelling); $("#checkAnswer").focus(); };
      if ($("#hearSentence")) $("#hearSentence").onclick = () => { saySentence(q); $("#checkAnswer").focus(); };
      sayWordInSentence(q);
    } else {
      if ($("#hearQ")) $("#hearQ").onclick = () => sayQuestion(q);
      sayQuestion(q);
    }
    if (q.kind === "choice") {
      app.querySelectorAll("[data-hear]").forEach(b => { b.onclick = () => sayOption(q.options[Number(b.dataset.hear)]); });
      app.querySelectorAll(".q-option").forEach(b => { b.onclick = () => answer(q.options[Number(b.dataset.opt)]); });
      return;
    }
    const input = $("#checkAnswer");
    input.focus();
    $("#checkForm").onsubmit = e => {
      e.preventDefault();
      const value = input.value.trim();
      if (!value) return input.focus();
      answer(value);
    };
  }

  function showCheckEnd() {
    newScreen();
    const n = session.results.length;
    // Kept on the device as the pupil's starting place, so Play next can start there
    const place = session.preview || TRIAL_MODE ? "" : savePlace(session.check, session.results);
    const placeTitle = !place ? "" : session.check === "spelling" ? (LISTS[place] || {}).title || ""
      : ((window.PopActivities && window.PopActivities.get(place)) || {}).title || "";
    app.innerHTML = `
      <section class="panel summary" style="--accent:${esc(session.list.accent)}">
        ${previewBanner()}
        ${pipHTML("big", "cheer", "", "celebrate")}
        <h1>All done, thank you!</h1>
        <p class="meta">${session.pupil ? `${esc(session.pupil)} · ` : ""}${esc(session.list.title)} · ${plural(n, session.check === "spelling" ? "word" : "question", session.check === "spelling" ? "words" : "questions")}</p>
        ${place && !CLASS ? `<p class="tip">You worked really hard! Here's where to start:</p>
          <p class="place-found"><b>${esc(placeTitle)}</b></p>` : `<p class="tip">You worked really hard. Your teacher will use this to choose the right work for you.</p>`}
        ${REPORTING && !session.preview ? `<p class="sent" id="sent" aria-live="polite">📤 Sending to your teacher…</p>` : ""}
        <div class="row center">${place && !CLASS ? `<a class="btn primary big" href="${session.check === "spelling" ? `#/list/${encodeURIComponent(place)}` : `#/activity/${encodeURIComponent(place)}`}">▶ Start here</a>
          <a class="btn" href="#/">Home</a>` : `<a class="btn primary" href="#/">Back to the start</a>`}</div>
      </section>`;
    sayPhrase(PHRASES.finished);
    livePing(session, "end");
    session.ended = true;
    const my = phase;
    sendReport(session, true).then(sent => {
      const note = $("#sent");
      if (!note || my !== phase || sent === null) return;
      note.textContent = sent ? "✓ Sent to your teacher" : "Saved — it will reach your teacher when the internet is back.";
    });
  }

  /* ---------- Pip's Sound Quest: a full starting assessment, played as five islands ---------- */

  // A professional placement check that feels like a game. No marks are ever shown: every answer
  // gets a sparkle. Each island stops by itself once it gets too hard, so a child is never left
  // struggling, and each is sent to the teacher on its own, so the quest can be split across
  // lessons. Spelling and numbers use the starting checks' ids, so Next steps uses them as well.
  const QUEST_ID = "assess";
  const QUEST = [
    { key: "listen", id: "assess-listen", title: "Listening Lagoon", icon: "👂", colour: "#12C6B7", pose: "listen",
      intro: "Pip's friends love sounds! Listen to each word, then tap your answer. Tap 🔊 to hear a word again." },
    { key: "read", id: "assess-read", title: "Reading Reef", icon: "📖", colour: "#0EB5F2", pose: "think",
      intro: "Pip will say a word. Find it and tap it! Say the sounds in each word to help you." },
    { key: "spell", id: "check-spelling", title: "Spelling Sands", icon: "✏️", colour: "#0f766e", pose: "listen",
      intro: "Pip will say a word, then use it in a sentence. Write it in the sand! Some words get tricky, so just have a go." },
    { key: "story", id: "assess-story", title: "Story Cove", icon: "📚", colour: "#F59E0B", pose: "think",
      intro: "Read Pip's story all by yourself, then answer the questions about it." },
    { key: "numbers", id: "check-numbers", title: "Number Peak", icon: "🔢", colour: "#FF4081", pose: "hop",
      intro: "Climb Number Peak! Answer each question. Some get tricky, so just have a go." }
  ];
  const QUEST_KEY = "popspell-quest-v1";
  const readQuestAll = () => { try { return JSON.parse(localStorage.getItem(QUEST_KEY)) || {}; } catch { return {}; } };
  const loadQuest = () => readQuestAll()[pupilKey()] || {};
  function saveQuest(state) {
    const all = readQuestAll();
    all[pupilKey()] = state;
    try { localStorage.setItem(QUEST_KEY, JSON.stringify(all)); } catch { /* private mode */ }
  }
  const CHEERS = ["Nice one!", "Thank you!", "Great trying!", "Keep going!", "Super!", "Brilliant effort!"];

  // Listening Lagoon: three each of rhyme, first sounds and counting sounds (all spoken)
  function* listenQuestions() {
    const A = window.PopActivities;
    for (const id of ["l-rhyme", "l-first-sound", "l-count-sounds"]) {
      const act = A && A.get(id);
      if (act) for (const q of typical(act.make(), 3)) yield Object.assign({ spelling: q.label, tokens: [] }, q, { from: id });
    }
  }

  // Sounds back into a spelling, putting a split digraph's e after the next sound: c a_e k → cake
  const spellOf = toks => {
    let out = "";
    let pendingE = false;
    toks.forEach(t => {
      const split = /^([aeiou])_e$/.exec(t);
      if (split) { out += split[1]; pendingE = true; return; }
      out += t;
      if (pendingE) { out += "e"; pendingE = false; }
    });
    return out + (pendingE ? "e" : "");
  };
  // Reading Reef: Pip says a word and the child finds it among near-misses that change one sound,
  // vowel sounds first, as a misreading would (ship → shop, chip)
  function readItem(id) {
    const item = checkWord(id);
    const target = item.spelling.toLowerCase();
    const options = new Set([target]);
    if (!item.whole && window.PopActivities) {
      const vowelFirst = item.tokens.map((_, i) => i).sort((a, b) => /[aeiou]/.test(item.tokens[b]) - /[aeiou]/.test(item.tokens[a]));
      for (const i of vowelFirst) {
        for (const alt of window.PopActivities.alternatives(item.tokens[i])) {
          if (options.size < 3) options.add(spellOf(item.tokens.map((t, k) => (k === i ? alt : t))));
        }
      }
    }
    // Too few near-misses (a tricky word): other words from the same list
    shuffle(LISTS[id].items.map(it => it.spelling.toLowerCase())).forEach(w => { if (options.size < 3) options.add(w); });
    // The words can't be heard: matching sounds to sounds would let a child answer without reading
    return { kind: "choice", prompt: "Which word did Pip say?", answer: target, options: shuffle([...options]), readWords: true, sayOptions: false,
      say: { word: target }, spelling: target, tokens: item.tokens, label: target, skill: `reading: ${LISTS[id].title}`, from: id };
  }

  // Story Cove: a story at the child's reading level, the stage below their first Reading Reef gap
  // (no gaps: a longer Second-level story). Read alone, with no read-aloud, as it checks reading.
  function questStory() {
    const read = loadQuest().read;
    if (read && read.gapStage === -1) {
      const harder = (window.PASSAGES || []).filter(p => p.level === "Second");
      if (harder.length) return pick(harder);
    }
    const stage = read ? Math.max(1, read.gapStage) : 3;
    const stories = window.STORIES || [];
    const atLevel = stories.filter(s => s.stage === stage);
    return atLevel.length ? pick(atLevel) : stories.filter(s => s.stage <= stage).pop() || stories[0];
  }
  function* storyQuestions() {
    const p = questStory();
    if (!p) return;
    const html = `<div class="passage quest-story"><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></div>`;
    for (const [i, q] of p.questions.entries()) {
      yield { kind: "choice", prompt: q.q, answer: q.a, options: shuffle([q.a].concat(q.others)), html,
        spelling: `${p.title} Q${i + 1}`, tokens: [], label: `${p.title} Q${i + 1}`, skill: q.skill || "comprehension", from: `story:${p.id}` };
    }
  }
  const QUEST_QUESTIONS = {
    listen: listenQuestions, read: results => spellingQuestions(results, readItem),
    spell: results => spellingQuestions(results), story: storyQuestions, numbers: results => numberQuestions(results)
  };

  function showQuest() {
    document.title = `Pip's Sound Quest · ${SITE.title}`;
    const state = previewMode ? {} : loadQuest();
    const next = QUEST.find(isl => !state[isl.key]);
    const name = getPupil();
    app.innerHTML = `
      <section class="panel quest-panel">
        <a class="back" href="#/">← Home</a>
        ${previewBanner()}
        <div class="quest-head">
          ${pipHTML("big", next ? "bob" : "cheer", next ? (name && !previewMode ? `Hi ${esc(name)}! Will you help me visit my five islands?` : "Hi! Will you help me visit my five islands?") : "We did it! Thank you for helping me!", next ? "hop" : "celebrate")}
          <div class="quest-intro">
            <p class="eyebrow">🌟 Pip's Sound Quest</p>
            <h1>${next ? "Visit Pip's five islands" : "Quest complete!"}</h1>
            <p class="tip">${next ? "Each island is a short game. There are no wrong answers here: just do your best, and Pip will give you a sticker for every island." : "You've collected all five stickers! Your teacher will use your quest to choose the best work for you."}</p>
            ${previewMode ? "" : `<div class="pupil" id="pupilBox"></div>`}
          </div>
        </div>
        <ol class="quest-islands">${QUEST.map((isl, i) => `
          <li class="island${state[isl.key] ? " done" : ""}${isl === next ? " next" : ""}" style="--accent:${isl.colour}">
            <button type="button" class="island-btn" data-island="${isl.key}">
              <span class="island-icon" aria-hidden="true">${state[isl.key] ? "⭐" : isl.icon}</span>
              <span class="island-name">${i + 1}. ${esc(isl.title)}</span>
              <span class="island-state">${state[isl.key] ? "Sticker earned!" : isl === next ? "Next stop" : "Still to visit"}</span>
            </button></li>`).join("")}</ol>
        <div class="row center">${next ? `<button class="btn big primary" id="questGo">▶ Go to ${esc(next.title)}</button>` : `<a class="btn big primary" href="#/">Back home</a>`}</div>
      </section>`;
    const box = $("#pupilBox");
    if (box) mountPupil(box, { lead: "Exploring as", onChange: showQuest });
    const go = isl => { if (box && !takePupilName(box)) return; showIslandIntro(isl); };
    app.querySelectorAll("[data-island]").forEach(b => { b.onclick = () => go(QUEST.find(x => x.key === b.dataset.island)); });
    if ($("#questGo")) $("#questGo").onclick = () => go(next);
  }

  function showIslandIntro(island) {
    newScreen();
    document.title = `${island.title} · ${SITE.title}`;
    app.innerHTML = `
      <section class="panel start island-intro" style="--accent:${esc(island.colour)}">
        <a class="back" href="#/assess">← Pip's map</a>
        ${previewBanner()}
        ${pipHTML("big", "bob", esc(island.intro), island.pose)}
        <p class="eyebrow">${island.icon} Pip's Sound Quest</p>
        <h1>${esc(island.title)}</h1>
        <p class="hint">It stops by itself when it gets tricky. Take your time!</p>
        <button class="btn big primary" id="go">▶ Let's go!</button>
      </section>`;
    $("#go").onclick = () => startQuestIsland(island);
    $("#go").focus();
  }

  function startQuestIsland(island) {
    const results = [];
    session = {
      list: { id: island.id, title: `Pip's Sound Quest: ${island.title}`, accent: island.colour },
      check: island.key === "spell" ? "spelling" : "quest", quest: island, i: -1, results, items: [],
      pupil: previewMode ? "" : getPupil(), sent: false, preview: previewMode, secureBefore: new Set(),
      questions: QUEST_QUESTIONS[island.key](results)
    };
    livePing(session, "start");
    nextCheckQuestion();
  }

  function showIslandEnd() {
    newScreen();
    const island = session.quest;
    const state = loadQuest();
    const entry = { done: dayKey() };
    if (island.key === "read") {
      // Where reading gets tricky: the stage of the first list with a miss (-1: no gaps at all)
      const gaps = checkGaps(session.results.map(r => ({ from: r.item.from, correct: r.correct })));
      entry.gapStage = gaps.length ? STAGES.findIndex(st => st.lists.some(l => l.id === gaps[0])) : -1;
    }
    if (!session.preview) { state[island.key] = entry; saveQuest(state); }
    const next = QUEST.find(isl => isl !== island && !state[isl.key]);
    app.innerHTML = `
      <section class="panel summary island-end" style="--accent:${esc(island.colour)}">
        ${previewBanner()}
        ${pipHTML("big", "cheer", "", "celebrate")}
        <div class="sticker pop" aria-hidden="true">${island.icon}</div>
        <h1>${esc(island.title)}: sticker earned!</h1>
        <p class="tip">${esc(pick(["You were brilliant!", "Pip loved exploring with you!", "What a great explorer you are!"]))}</p>
        ${REPORTING && !session.preview ? `<p class="sent" id="sent" aria-live="polite">📤 Sending to your teacher…</p>` : ""}
        <div class="row center">
          ${next ? `<button class="btn big primary" id="nextIsland">▶ On to ${esc(next.title)}</button>` : ""}
          <a class="btn${next ? "" : " big primary"}" href="#/assess">🗺️ Pip's map</a>
        </div>
      </section>`;
    chimeRight();
    livePing(session, "end");
    session.ended = true;
    const my = phase;
    sendReport(session, true).then(sent => {
      const note = $("#sent");
      if (!note || my !== phase || sent === null) return;
      note.textContent = sent ? "✓ Sent to your teacher" : "Saved — it will reach your teacher when the internet is back.";
    });
    if (next) $("#nextIsland").onclick = () => showIslandIntro(next);
  }

  /* ---------- Make a list (for the teacher) ---------- */

  function showMake() {
    document.title = `Make a list · ${SITE.title}`;
    app.innerHTML = `
      <section class="panel make">
        <a class="back" href="#/">← All lists</a>
        <h1>Make your own list</h1>
        <p>Type the words for a lesson, then press <b>Make link</b>. Send the link to pupils or open it on the lesson computer — nothing is saved on the website, the words are all in the link.</p>
        <form id="makeForm" class="make-form">
          <label class="field">List name
            <input id="mkTitle" maxlength="60" placeholder="e.g. Tuesday group — ou words">
          </label>
          <label class="field">Words (one per line, or separated by commas)
            <textarea id="mkWords" rows="9" placeholder="cloud&#10;shout&#10;mouth"></textarea>
          </label>
          <p class="hint" id="mkInfo">Up to 15 words works best (30 at most).</p>
          <div class="mk-preview" id="mkPreview"></div>
          <p class="hint">Check the sound buttons above. If a word is split wrongly, type its sounds with dashes, e.g. <b>h-a-ve</b> or <b>c-oul-d</b>.</p>
          <div class="row"><button class="btn primary" type="submit">Make link</button></div>
        </form>
        <div id="mkResult" class="mk-result" hidden>
          <label class="field">Link for pupils
            <input id="mkLink" readonly>
          </label>
          <div class="row">
            <button class="btn" id="mkCopy" type="button">📋 Copy link</button>
            <a class="btn primary" id="mkStart">▶ Start now</a>
          </div>
        </div>
      </section>`;

    const words = $("#mkWords");
    const info = $("#mkInfo");
    words.oninput = () => {
      const list = parseWords(words.value);
      const n = list.length;
      info.textContent = n ? `${plural(n, "word", "words")}${n >= 30 ? " (that's the most allowed)" : n > 15 ? " — that's quite a lot for one go" : ""}` : "Up to 15 words works best (30 at most).";
      $("#mkPreview").innerHTML = list.map(w => `<span class="mini-word">${wordHTML(analyse(w))}</span>`).join("");
    };

    $("#makeForm").onsubmit = e => {
      e.preventDefault();
      const list = parseWords(words.value);
      if (!list.length) { info.textContent = "Please type at least one word (letters only)."; words.focus(); return; }
      const title = $("#mkTitle").value.trim() || "My spelling list";
      const hash = `#/custom?title=${encodeURIComponent(title)}&words=${list.map(encodeURIComponent).join(",")}`;
      const link = location.href.split("#")[0] + hash;
      $("#mkLink").value = link;
      $("#mkStart").href = hash;
      $("#mkResult").hidden = false;
      $("#mkLink").select();
    };

    $("#mkCopy").onclick = async () => {
      const linkBox = $("#mkLink");
      try { await navigator.clipboard.writeText(linkBox.value); }
      catch { linkBox.select(); document.execCommand("copy"); }
      $("#mkCopy").textContent = "✓ Copied";
      later(() => { const b = $("#mkCopy"); if (b) b.textContent = "📋 Copy link"; }, 2000);
    };
  }

  /* ---------- Teacher mode: Settings and Make a list only show while a teacher is signed in ---------- */

  // Without Firebase set up there are no accounts, so everything is shown
  // A tab the teacher opened for a pupil (the Class page's Open for button) is a pupil tab: it hides the teacher's menu and
  // follows "only the work set for them", even though the teacher is signed in on this computer.
  const teacherUnlocked = () => !pupilTab() && (!CLOUD_CONFIGURED || !!(TEACHER && TEACHER.role));

  function applyTeacherMode() {
    const open = teacherUnlocked();
    document.querySelectorAll(".teacher-only").forEach(el => { el.hidden = !open; });
    const link = $("#teacherLink");
    link.hidden = TRIAL_MODE || !CLOUD_CONFIGURED || pupilTab();
    // "Sara Green" → "Sara", but "Mr Smith" stays "Mr Smith" (as teacher.js shows it)
    const short = n => { const w = String(n || "").trim().split(/\s+/); return /^(mr|mrs|ms|miss|mx|dr)\.?$/i.test(w[0]) ? w.slice(0, 2).join(" ") : w[0]; };
    link.textContent = TEACHER && TEACHER.role ? `👩‍🏫 ${short(TEACHER.name)}` : "👩‍🏫 Teacher";
  }

  /* ---------- Settings dialog ---------- */

  const dlg = $("#settings");

  function fillVoiceSelect() {
    const sel = $("#setVoice");
    if (!sel) return;
    sel.innerHTML = `<option value="${RECORDED_ID}">Eponine (recorded)</option>`;
    sel.value = RECORDED_ID;
    sel.disabled = true;
  }

  function openSettings() {
    if (!teacherUnlocked()) return;
    fillVoiceSelect();
    $("#setRate").value = settings.rate;
    $("#setTries").value = String(settings.tries);
    $("#setShuffle").checked = settings.shuffle;
    $("#setSentences").checked = settings.sentences;
    $("#setChecks").checked = settings.checks;
    $("#setSpell").checked = settings.spellOut;
    $("#setSounds").checked = settings.sounds;
    $("#setAccent").value = R_SOUNDED ? "scottish" : "english";
    $("#setAccent").disabled = !!(CLASS && CLASS.accent);
    $("#accentHint").textContent = CLASS && CLASS.accent
      ? `Set for ${CLASS.name} by its teacher, in Teacher → Classes.`
      : "Changes the sound buttons, sound boxes, worksheets and My sounds on this device.";
    const line = $("#classLine");
    line.hidden = !CLOUD_CONFIGURED;
    line.innerHTML = CLASS
      ? `This device is in <b>${esc(CLASS.name)}</b> (code ${esc(CLASS.id)}). <button type="button" class="linklike" id="leaveClass">Leave this class</button>`
      : "This device isn't in a class yet. Open a class link, or type the code on the home page.";
    if ($("#leaveClass")) $("#leaveClass").onclick = () => { saveClass(null); dlg.close(); reloadForAccent(); };
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }

  $("#settingsBtn").onclick = openSettings;
  $("#setRate").onchange = e => { settings.rate = Number(e.target.value); saveSettings(); };
  $("#setTries").onchange = e => { settings.tries = Number(e.target.value); saveSettings(); };
  $("#setShuffle").onchange = e => { settings.shuffle = e.target.checked; saveSettings(); };
  $("#setSentences").onchange = e => { settings.sentences = e.target.checked; saveSettings(); };
  $("#setChecks").onchange = e => { settings.checks = e.target.checked; saveSettings(); };
  $("#setSpell").onchange = e => { settings.spellOut = e.target.checked; saveSettings(); };
  $("#setSounds").onchange = e => { settings.sounds = e.target.checked; saveSettings(); };
  // Every list is split into sounds when the page loads, so a new accent needs a fresh start
  $("#setAccent").onchange = e => { settings.accent = e.target.value; saveSettings(); location.reload(); };
  $("#testVoice").onclick = () => sayPhrase(PHRASES.test);
  // Re-draw menus so they show the new settings; never interrupt a pupil mid-practice
  dlg.addEventListener("close", () => { if (!session) route(); });

  /* ---------- Go ---------- */

  if (SITE.fontFile) {
    const face = document.createElement("style");
    face.textContent = `@font-face { font-family: "Sassoon Web"; src: url("${encodeURI(SITE.fontFile)}"); font-display: swap; }`;
    document.head.appendChild(face);
  }
  $("#siteTitle").textContent = SITE.title;
  $("#credits").hidden = !recWords.size;
  applyTeacherMode();
  if (synth) {
    refreshVoices();
    synth.addEventListener?.("voiceschanged", refreshVoices);
  }

  // What the teacher pages (teacher.js) need from here
  window.PopSpell = {
    LISTS, STAGES, EXTRA_STAGES, esc, label, plural, analyse, wordHTML, parseWords, resolveAssigned, CHECKS, checkKind, checkGaps, isAssessment, isMathsWork, QUEST,
    get teacher() { return TEACHER; }
  };

  // Firebase connects in the background; the lists work straight away without it
  (window.PopCloudReady || Promise.resolve(null)).then(async api => {
    cloud = api;
    updateReporting();
    if (!api) { pupilRestoreDone = true; if (CLASS && (location.hash === "" || location.hash === "#/")) route(); return; }
    let savedCode = "";
    try {
      savedCode = sessionStorage.getItem(SESSION_PUPIL_KEY) || "";
      lastPupilActivity = Number(sessionStorage.getItem(SESSION_ACTIVITY_KEY)) || 0;
    } catch { /* private mode */ }
    if (savedCode && Date.now() - lastPupilActivity > PUPIL_IDLE_MS) {
      try { sessionStorage.removeItem(SESSION_PUPIL_KEY); sessionStorage.removeItem(SESSION_ACTIVITY_KEY); } catch { /* private mode */ }
      await api.signOut();
      return;
    }
    if (savedCode) {
      pupilIdentity = await api.restorePupil(savedCode);
      if (pupilIdentity) {
        saveClass(pupilIdentity.classInfo);
        await syncLook(pupilIdentity.pupil, api);
      } else {
        try { sessionStorage.removeItem(SESSION_PUPIL_KEY); } catch { /* private mode */ }
      }
    }
    pupilRestoreDone = true;
    updateReporting();
    // The class's settings may have changed since this device joined (e.g. "assigned work only")
    if (CLASS) api.classInfo(CLASS.id).then(info => {
      if (!info) return;
      const changed = info.assignedOnly !== !!CLASS.assignedOnly || info.name !== CLASS.name;
      saveClass(info);
      if (reloadForAccent()) return;
      if (changed && !session && (location.hash === "" || location.hash === "#/")) route();
    }).catch(() => { /* offline: keep what we have */ });
    api.onTeacher(profile => {
      TEACHER = profile;
      applyTeacherMode();
      const h = location.hash;
      // show the right tools (a game's start page has a teacher-only accent choice)
      if (!session && (h === "" || h === "#/" || h === "#/make" || h.startsWith("#/teacher") || h.startsWith("#/activity/g-"))) route();
    });
    if (!session && !/^#\/(teacher|make)/.test(location.hash)) route();
  });
  route();
})();


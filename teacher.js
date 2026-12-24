/* PopSpell teacher area (#/teacher): classes, scheduled assignments, printable
   worksheets, marking and results. Data comes from cloud.js (window.PopCloud). */
(() => {
  "use strict";

  const STUCK_MISSES = 2;      // words missed in a row
  const STUCK_NOT_FIRST = 3;   // words not right first time in a row
  const IDLE_MS = 3 * 60 * 1000;
  const TEACHER_IDLE_MS = 60 * 60 * 1000;
  const TEACHER_ACTIVITY_KEY = "popspell-teacher-last-activity";
  const LIVE_HOURS = 6;
  const CLASS_KEY = "popspell-teacher-class";
  const SCOPE_KEY = "popspell-teacher-class-scope";
  const TABLET_KEY = "popspell-tablet-logins-v1";

  let root = null;
  let cloud = null;
  let me = null;
  let classes = [];
  let current = null;   // selected class
  let classScope = "mine";
  let tab = "class";
  let stopLive = null;  // unsubscribes the live board
  let liveTimer = null;
  let liveData = [];
  let marking = null;
  let teacherIdleTimer = null;
  let teacherActivityListener = null;

  const P = () => window.PopSpell;
  const esc = s => P().esc(s == null ? "" : s);
  // A4 page sizes, fitPages, the sheet header and age look: sheet-print.js (shared with pack.html)
  const { PAGE_W, PAGE_H, FOOT, fitPages, brandHead, nameDate, sheetHead, ageLook } = window.PopSheetPrint;
  const plural = (n, one, many) => P().plural(n, one, many);
  const $ = sel => root.querySelector(sel);
  const ago = ms => { const m = Math.round(ms / 60000); return m < 1 ? "just now" : m === 1 ? "1 min ago" : m < 60 ? `${m} mins ago` : `${Math.round(m / 60)} h ago`; };
  const day = ms => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  // "Sara Green" → "Sara", but "Mr Smith" stays "Mr Smith"
  const shortName = n => { const w = String(n || "").trim().split(/\s+/); return /^(mr|mrs|ms|miss|mx|dr)\.?$/i.test(w[0]) ? w.slice(0, 2).join(" ") : w[0]; };
  window.PopTeacherShortName = shortName;
  const joinLink = code => `${location.origin}${location.pathname}#/join/${code}`;
  // A pupil's short, random link; it opens the PIN screen rather than signing in by name.
  const homeLink = name => {
    const code = cloud?.pupilLoginCode(current?.id, name);
    return code ? `${location.origin}${location.pathname}#/p/${code}` : "";
  };
  const canAdmin = () => me && ["owner", "admin"].includes(me.role);
  const roleLabel = role => role === "owner" ? "Owner" : role === "admin" ? "Site admin" : "Teacher";

  function stopWatching() {
    if (stopLive) { stopLive(); stopLive = null; }
    clearInterval(liveTimer);
    liveTimer = null;
  }
  function stopTeacherIdle(clear = false) {
    if (teacherIdleTimer) clearInterval(teacherIdleTimer);
    teacherIdleTimer = null;
    if (teacherActivityListener) {
      window.removeEventListener("pointerdown", teacherActivityListener, true);
      window.removeEventListener("keydown", teacherActivityListener, true);
      window.removeEventListener("focus", teacherActivityListener, true);
      document.removeEventListener("visibilitychange", teacherActivityListener);
    }
    teacherActivityListener = null;
    if (clear && me?.uid) {
      try { localStorage.removeItem(`${TEACHER_ACTIVITY_KEY}-${me.uid}`); } catch { /* storage unavailable */ }
    }
  }
  function startTeacherIdle() {
    stopTeacherIdle();
    const key = `${TEACHER_ACTIVITY_KEY}-${me.uid}`;
    let last = Date.now();
    try { last = Number(localStorage.getItem(key)) || last; } catch { /* storage unavailable */ }
    const expired = () => Date.now() - last >= TEACHER_IDLE_MS;
    const lock = () => {
      stopTeacherIdle(true);
      message("<h1>Teacher session locked</h1><p>Sign in again to open pupil records.</p>");
      cloud.signOut().catch(showError);
    };
    if (expired()) { lock(); return false; }
    try { localStorage.setItem(key, String(last)); } catch { /* storage unavailable */ }
    teacherActivityListener = event => {
      if (!location.hash.startsWith("#/teacher")) return;
      if (expired()) {
        if (event.cancelable) event.preventDefault();
        event.stopImmediatePropagation?.();
        lock();
        return;
      }
      if (event.type === "pointerdown" || event.type === "keydown") {
        last = Date.now();
        try { localStorage.setItem(key, String(last)); } catch { /* storage unavailable */ }
      }
    };
    window.addEventListener("pointerdown", teacherActivityListener, true);
    window.addEventListener("keydown", teacherActivityListener, true);
    window.addEventListener("focus", teacherActivityListener, true);
    document.addEventListener("visibilitychange", teacherActivityListener);
    teacherIdleTimer = setInterval(() => {
      if (location.hash.startsWith("#/teacher") && expired()) lock();
    }, 30 * 1000);
    return true;
  }
  window.addEventListener("hashchange", () => { if (!location.hash.startsWith("#/teacher")) stopWatching(); });

  function message(html) {
    root.innerHTML = `<section class="panel start t-message">${html}</section>`;
  }

  async function show(container, wanted = "") {
    root = container;
    if (wanted && HELP_SECTIONS[wanted]) tab = wanted;
    stopWatching();
    stopTeacherIdle();
    document.title = "Teacher · PopSpell";
    message(`<h1>Teacher</h1><p class="meta">Connecting…</p>`);
    cloud = await window.PopCloudReady;
    if (root !== container) return;
    if (!cloud) {
      message(`<h1>Teacher accounts aren't switched on yet</h1>
        <p>This site hasn't been connected to its Firebase project. The steps are in <b>firebase/SETUP.md</b>.</p>
        <a class="btn primary" href="#/">Back to the lists</a>`);
      return;
    }
    me = await cloud.me();
    if (!me) return showSignIn();
    if (!me.role) return showNotInvited();
    if (!startTeacherIdle()) return;
    classes = await cloud.classes();
    const savedScope = (() => { try { return localStorage.getItem(`${SCOPE_KEY}-${me.uid}`); } catch { return null; } })();
    classScope = canAdmin() && savedScope === "all" ? "all" : "mine";
    const saved = (() => { try { return localStorage.getItem(CLASS_KEY); } catch { return null; } })();
    const visible = visibleClasses();
    current = visible.find(c => c.id === saved) || visible.find(c => c.teacher === me.uid) || visible[0] || null;
    // A teacher with no class yet starts on Classes, where the first class is made, not on Quick trial
    if (!classes.length && !["teachers", "trials", "games", "library", "classes"].includes(tab)) tab = "classes";
    await uploadTrials();
    draw();
  }

  /* ---------- Signing in ---------- */

  function showSignIn() {
    message(`
      <h1>👩‍🏫 Teacher sign in</h1>
      <p>Sign in with the Google account your invitation was sent to.</p>
      <button class="btn big primary" id="signIn"><span aria-hidden="true">G</span>&nbsp; Sign in with Google</button>
      <p class="hint" id="signHint"></p>
      <p class="hint">Pupils don't sign in here: they type the class code and their first name on the PopSpell home page.</p>`);
    $("#signIn").onclick = async () => {
      $("#signHint").textContent = "Opening Google…";
      try { await cloud.signIn(); show(root); }
      catch (err) { $("#signHint").textContent = /popup-closed|cancelled/.test(err.code || "") ? "" : `Couldn't sign in: ${err.message}`; }
    };
  }

  function showNotInvited() {
    message(`
      <h1>You haven't been invited yet</h1>
      <p>You're signed in as <b>${esc(me.email)}</b>, but this account hasn't been invited as a PopSpell teacher.</p>
      <p>Ask the owner to invite this email address, then sign in again.</p>
      <div class="row center"><button class="btn" id="signOut">Sign out</button><a class="btn" href="#/">Back to the lists</a></div>`);
    $("#signOut").onclick = async () => { stopTeacherIdle(true); await cloud.signOut(); show(root); };
  }

  /* ---------- The dashboard frame ---------- */

  // The help.html section for each tab
  const HELP_SECTIONS = { class: "class", usenext: "usenext", trials: "trials", games: "games", today: "today", library: "assign", live: "live", next: "next", programme: "programme", assign: "assign", plans: "plans",
    diary: "diary", pupils: "pupils", classes: "classes", teachers: "start" };

  // Line icons for the teacher area's menu (24×24, drawn with the text colour)
  const ICON = {
    class: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M5.5 16.5a3.5 3.5 0 0 1 7 0M14 9h4M14 13h4"/>',
    trials: '<path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V3"/><path d="M7 15h10"/>',
    games: '<rect x="2.5" y="7" width="19" height="11" rx="5"/><path d="M7.5 10.5v4M5.5 12.5h4M15 11.5v.01M17.5 13.5v.01"/>',
    today: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 15l2.5 2.5L16 12"/>',
    live: '<circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4M3.5 3.5a12 12 0 0 0 0 17M20.5 3.5a12 12 0 0 1 0 17"/>',
    next: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    usenext: '<path d="M4 6h9M4 12h6M4 18h9"/><path d="M15 9l4 3-4 3z"/>',
    programme: '<path d="M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3zM21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z"/>',
    plans: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    library: '<path d="M4 4h4v16H4zM10 4h4v16h-4zM15.5 5.2l3.8-1 3.9 15.4-3.8 1z"/>',
    assign: '<path d="M12 16v6M8 3h8l-1.2 6.5L18 13H6l3.2-3.5z"/>',
    pupils: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M21.5 20a6.5 6.5 0 0 0-4-6"/>',
    diary: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    classes: '<path d="M3 21h18M5 21V9l7-5 7 5v12M10 21v-5h4v5"/>',
    teachers: '<circle cx="10" cy="8" r="4"/><path d="M3 21a7 7 0 0 1 14 0M16 11l2 2 4-4"/>',
    make: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/>',
    english: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    back: '<path d="M10 19l-7-7 7-7M3 12h18"/>',
    out: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>'
  };
  const icon = k => `<svg class="t-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[k]}</svg>`;
  const visibleClasses = () => classScope === "all" && canAdmin() ? classes : classes.filter(c => c.teacher === me.uid);

  function draw() {
    stopWatching();
    const shownClasses = visibleClasses();
    if (current && !shownClasses.some(c => c.id === current.id)) current = shownClasses[0] || null;
    // The menu: the class page and quick trials first; the planning and record pages fold under More
    const MORE = "More tools";
    const groups = [["Teach", [["class", "Class"], ["usenext", "Use next"], ["trials", "Quick trial"], ["games", "Games"], ["library", "Library"]]],
      [MORE, [["today", "Today"], ["live", "Live"], ["next", "Next steps"], ["programme", "Programme"], ["plans", "Plans & sheets"],
        ["assign", "Assign"], ["pupils", "Pupils"], ["diary", "Diary"]]],
      ["Manage", [["classes", "Classes"]].concat(canAdmin() ? [["teachers", "Teachers"]] : [])]];
    const tabs = groups.flatMap(([, items]) => items);
    const [, tabName] = tabs.find(([k]) => k === tab) || tabs[0];
    const tabButtons = items => items.map(([k, t]) => `<button class="t-tab" type="button" data-tab="${k}"${k === tab ? ' aria-current="page"' : ""}>${icon(k)}<span>${t}</span></button>`).join("");
    // Folded away until the teacher opens it, so the menu starts with the three pages a lesson needs
    let moreOpen = false;
    try { moreOpen = localStorage.getItem("popspell-teacher-more") === "1"; } catch { /* folded */ }
    if (groups[1][1].some(([k]) => k === tab)) moreOpen = true;
    const initial = (shortName(me.name) || "?").slice(0, 1).toUpperCase();
    root.innerHTML = `
      <section class="t-wrap t-app">
        <aside class="t-side">
          <a class="t-brand" href="#/teacher"><img src="assets/brand/app-icon-192.png" alt="" width="34" height="34"><span>PopSpell <b>Teacher</b></span></a>
          ${canAdmin() ? `<label class="t-scope"><span>Show classes</span><select id="classScope">
            <option value="mine"${classScope === "mine" ? " selected" : ""}>My classes</option>
            <option value="all"${classScope === "all" ? " selected" : ""}>All classes</option>
          </select></label>` : ""}
          ${shownClasses.length ? `
            <label class="t-class"><span>Class</span>
              <select id="classPick">${shownClasses.map(c => `<option value="${esc(c.id)}"${current && c.id === current.id ? " selected" : ""}>${esc(c.name)}${c.teacher !== me.uid ? ` — ${esc(c.teacherName)}` : ""}</option>`).join("")}</select>
            </label>` : ""}
          <nav class="t-tabs" aria-label="Teacher area">${groups.map(([name, items]) => name === MORE
            ? `<details class="t-more" id="tMore"${moreOpen ? " open" : ""}><summary class="t-navhead">${name}</summary>${tabButtons(items)}</details>`
            : `<p class="t-navhead">${name}</p>${tabButtons(items)}`).join("")}</nav>
          <div class="t-side-foot">
            <a class="t-sidelink" href="#/make">${icon("make")}<span>Make a list</span></a>
            <button class="t-sidelink" type="button" id="tSettings">${icon("settings")}<span>Settings</span></button>
            <a class="t-sidelink" href="english.html" target="_blank" rel="noopener">${icon("english")}<span>Adult English</span></a>
            <a class="t-sidelink" href="quick-guide.html" target="_blank" rel="noopener">${icon("help")}<span>Quick guide</span></a>
            <a class="t-sidelink" href="help.html" target="_blank" rel="noopener">${icon("help")}<span>Help</span></a>
            <div class="t-me"><span class="t-avatar" aria-hidden="true">${esc(initial)}</span>
              <span class="t-me-text"><b>${esc(me.name || shortName(me.name))}</b><small>${canAdmin() ? `${roleLabel(me.role)} · ` : ""}${esc(me.email)}</small></span>
              <button class="t-out" type="button" id="signOut" title="Sign out" aria-label="Sign out">${icon("out")}</button></div>
          </div>
        </aside>
        <div class="t-main">
          <header class="t-pagehead">
            <div><p class="t-crumb">${current ? esc(current.name) : "No class yet"}</p><h1>${esc(tabName)}</h1></div>
            <div class="t-headacts">
              <a class="btn small" href="help.html#${HELP_SECTIONS[tab] || "start"}" target="_blank" rel="noopener">${icon("help")} Help with ${esc(tabName)}</a>
              <a class="btn small" href="#/" title="PopSpell's home page, as pupils see it">${icon("back")} Pupil home page</a>
            </div>
          </header>
          <div class="t-error" id="tError" hidden></div>
          <div id="tBody" class="t-body"></div>
        </div>
      </section>`;
    $("#signOut").onclick = async () => { stopWatching(); stopTeacherIdle(true); await cloud.signOut(); location.hash = "#/"; };
    $("#tSettings").onclick = () => { const b = document.getElementById("settingsBtn"); if (b) b.click(); };
    root.querySelectorAll(".t-tab").forEach(b => { b.onclick = () => { tab = b.dataset.tab; draw(); }; });
    $("#tMore").addEventListener("toggle", e => { try { localStorage.setItem("popspell-teacher-more", e.target.open ? "1" : "0"); } catch { /* not remembered */ } });
    // On a phone the menu is a row that scrolls sideways: keep the chosen page in view
    const chosen = root.querySelector('.t-tab[aria-current="page"]');
    if (chosen && chosen.parentElement.scrollWidth > chosen.parentElement.clientWidth) chosen.parentElement.scrollLeft = chosen.offsetLeft - 24;
    const scopePick = $("#classScope");
    if (scopePick) scopePick.onchange = () => {
      classScope = scopePick.value;
      try { localStorage.setItem(`${SCOPE_KEY}-${me.uid}`, classScope); } catch { /* not remembered */ }
      draw();
    };
    const pick = $("#classPick");
    if (pick) pick.onchange = () => {
      current = classes.find(c => c.id === pick.value);
      try { localStorage.setItem(CLASS_KEY, current.id); } catch { /* not remembered */ }
      draw();
    };
    const body = $("#tBody");
    const needsClass = ["class", "today", "live", "next", "programme", "assign", "plans", "diary", "pupils"].includes(tab);
    if (needsClass && !current) {
      body.innerHTML = `<div class="empty"><p>This page is for a class. Make one in <b>Classes</b> first.</p>
        <p>Just want a child to try something on this device? Use <b>Quick trial</b>: no class or PIN needed.</p>
        <div class="row center"><button class="btn primary" type="button" data-go-tab="trials">Quick trial</button><button class="btn" type="button" data-go-tab="classes">Make a class</button></div></div>`;
      body.querySelectorAll("[data-go-tab]").forEach(b => { b.onclick = () => { tab = b.dataset.goTab; draw(); }; });
      return;
    }
    ({ class: drawClass, usenext: drawUseNext, trials: drawTrials, games: drawGames, today: drawToday, library: drawLibrary, live: drawLive, next: drawNext, programme: drawProgramme, assign: drawAssign, plans: drawPlans, diary: drawDiary, pupils: drawPupils,
      classes: drawClasses, teachers: drawTeachers })[tab](body);
  }

  // What went wrong, in words a teacher can act on (Firebase's own messages are for developers)
  function friendlyError(err) {
    const code = String(err && err.code || "");
    const text = String(err && err.message ? err.message : err || "");
    if (/permission-denied|insufficient permissions/i.test(code + text))
      return "PopSpell couldn't save that because this account isn't allowed to change this class. Check you're signed in with the Google account your invitation went to, then try again.";
    if (/unavailable|network|offline|failed to fetch/i.test(code + text))
      return "PopSpell couldn't reach the internet. Check the connection and try again.";
    if (/operation-not-allowed/.test(code))
      return "Pupil logins aren't switched on for this site yet. Please tell the PopSpell owner (Firebase: turn on Email/Password sign-in).";
    if (/too-many-requests/.test(code)) return "Too many tries in a short time. Wait a few minutes, then try again.";
    if (/email-already-in-use/.test(code)) return "That login already exists. Try again to make a new one.";
    return text.replace(/^Firebase:\s*/, "").replace(/\s*\((auth|firestore)\/[^)]*\)\.?$/, "") || "Please try again.";
  }

  // A plain message in the same place as errors, for things the teacher should know about.
  // kind "ok" shows it as good news rather than a problem.
  function notice(text, kind = "") {
    const box = $("#tError");
    if (!box) return;
    box.hidden = false;
    box.classList.toggle("t-ok", kind === "ok");
    box.textContent = text;
    box.setAttribute("role", kind === "ok" ? "status" : "alert");
    if (box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function showError(err) {
    notice(`Something went wrong: ${friendlyError(err)}`);
  }

  // Inside a dialog, a message on the page behind it can't be seen, so it goes in the dialog
  function dialogError(dialog, err) {
    let box = dialog.querySelector(".t-dialog-error");
    if (!box) {
      box = document.createElement("p");
      box.className = "t-error t-dialog-error";
      box.setAttribute("role", "alert");
      const head = dialog.querySelector(".worksheet-preview-actions");
      if (head) head.after(box); else dialog.prepend(box);
    }
    box.textContent = friendlyError(err);
    box.scrollIntoView({ block: "nearest" });
  }

  /* ---------- Quick trials: a child tries some work on the teacher's own device ---------- */

  // The child's result waits on this device (app.js) until the teacher signs in again
  const TRIAL_KEY = "popspell-current-trial-v1";
  const TRIAL_PENDING_KEY = "popspell-pending-trials-v1";
  const readPending = () => { try { return JSON.parse(localStorage.getItem(TRIAL_PENDING_KEY) || "[]"); } catch { return []; } };
  const writePending = list => {
    try { if (list.length) localStorage.setItem(TRIAL_PENDING_KEY, JSON.stringify(list)); else localStorage.removeItem(TRIAL_PENDING_KEY); }
    catch { /* storage unavailable */ }
  };
  let trialUploadFailed = false;
  let trialWork = "";   // work chosen with Quick trial on a Library card
  async function uploadTrials() {
    const pending = readPending();
    const mine = pending.filter(t => t.ownerUid === me.uid);
    if (!mine.length) return;
    const left = pending.filter(t => t.ownerUid !== me.uid);
    trialUploadFailed = false;
    for (const t of mine) {
      try { await cloud.saveTrial(t); }
      catch (err) { trialUploadFailed = true; left.push(t); console.warn("PopSpell: couldn't save a trial result yet", err); }
    }
    writePending(left);
  }
  // Offer only work this one-piece trial route can actually open and record.
  const trialItems = () => catalogueItems().filter(it => it.id !== "assess"
    && !it.group.includes("Starting checks") && Boolean(P().resolveAssigned(it.id)));
  const when = ms => new Date(ms).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

  async function drawTrials(body) {
    body.innerHTML = `<div class="empty">Loading…</div>`;
    let records = [];
    let loadError = null;
    try { records = await cloud.trialRecords(); } catch (err) { loadError = err; }
    if (tab !== "trials" || !body.isConnected) return; // the page has moved on while this loaded
    const waiting = readPending().filter(t => t.ownerUid === me.uid).map(t => Object.assign({ waiting: true }, t));
    const all = waiting.concat(records).sort((a, b) => b.completedAt - a.completedAt);
    const items = trialItems();
    body.innerHTML = `
      <section class="pcard trial-panel" aria-labelledby="trialHead">
        <h2 class="t-h2" id="trialHead">Let a child try some work on this device</h2>
        <p class="hint">No class, pupil login or PIN is needed. When you press Start, you're signed out so the child can't open any pupil records. Afterwards, sign in again and the result appears below with the date.</p>
        <div class="assign-step">
          <p class="assign-num"><b>1</b> Choose the work</p>
          <input type="search" id="trialSearch" aria-label="Search for work" placeholder="Search, e.g. ee, y at the end, short vowels, fractions">
          <select id="trialWork" aria-label="Work for the trial">${catalogueOptions(items)}</select>
          <p class="hint" id="trialCount" aria-live="polite"></p>
        </div>
        <div class="assign-step">
          <p class="assign-num"><b>2</b> Type the child's name</p>
          <input type="text" id="trialName" maxlength="30" autocomplete="off" aria-label="Child's name" placeholder="First name, or first name and initial">
        </div>
        <div class="row">
          <button class="btn primary" type="button" id="trialStart" disabled>▶ Start trial</button>
          <a class="btn" id="trialTry" target="_blank" rel="noopener" hidden>Try it yourself first</a>
        </div>
        <p class="hint" id="trialHint">Choose the work and type the child's name.</p>
      </section>
      <h2 class="t-h2">Trial results</h2>
      ${loadError ? `<p class="t-error">Saved trial results couldn't be loaded: ${esc(friendlyError(loadError))}</p>` : ""}
      ${trialUploadFailed && waiting.length ? `<p class="t-error">${plural(waiting.length, "result is", "results are")} kept on this device until PopSpell can save ${waiting.length === 1 ? "it" : "them"} to your account. If this keeps happening, ask the PopSpell owner to publish the latest Firestore rules.</p>` : ""}
      ${all.length ? `<div class="t-scroll"><table class="t-table trial-table">
        <thead><tr><th>Date</th><th>Child</th><th>Work</th><th>Result</th><th>To practise</th><th><span class="sr-only">Delete</span></th></tr></thead>
        <tbody>${all.map((t, i) => `<tr>
          <td>${esc(when(t.completedAt))}${t.waiting ? `<br><span class="meta">On this device only</span>` : ""}</td>
          <td class="who">${esc(t.name)}</td>
          <td>${esc(t.workTitle || listTitle(t.workId))}</td>
          <td>${Number(t.right) || 0}/${Number(t.total) || 0} right<br><span class="meta">${Number(t.firstTry) || 0} first time</span></td>
          <td class="trial-missed">${(t.missed || []).length ? esc(t.missed.join(", ")) : "—"}</td>
          <td><button class="btn small danger" type="button" data-trial-delete="${i}">Delete</button></td></tr>`).join("")}</tbody>
      </table></div>
      <p class="hint">Records stay until you delete them, separate from class records and progress.</p>`
      : `<div class="empty">No trials yet. Results appear here after a child finishes a trial on this device and you sign in again.</div>`}`;
    const search = $("#trialSearch"), pick = $("#trialWork"), name = $("#trialName"), start = $("#trialStart"), tryIt = $("#trialTry");
    const childName = () => name.value.replace(/[^\p{L}\p{N}' .-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 30);
    const update = () => {
      const href = pick.value ? previewHref(pick.value) : "";
      tryIt.hidden = !href;
      if (href) tryIt.href = href;
      start.disabled = !pick.value || !childName();
      $("#trialHint").textContent = !pick.value ? "Choose the work first." : !childName() ? "Now type the child's name."
        : `Ready: ${childName()} will do ${listTitle(pick.value)}.`;
    };
    search.oninput = () => {
      const found = workMatches(search.value, items);
      const keep = pick.value;
      pick.innerHTML = catalogueOptions(found, found.length ? `Choose from ${plural(found.length, "match", "matches")}…` : "Nothing matches that search");
      if (found.some(it => it.id === keep)) pick.value = keep;
      else if (found.length === 1) pick.value = found[0].id;
      $("#trialCount").textContent = search.value.trim() ? plural(found.length, "match", "matches") : "";
      update();
    };
    pick.onchange = update;
    name.oninput = update;
    if (trialWork && items.some(it => it.id === trialWork)) { pick.value = trialWork; name.focus(); }
    trialWork = "";
    name.onkeydown = e => { if (e.key === "Enter" && !start.disabled) start.click(); };
    update();
    start.onclick = async () => {
      const work = P().resolveAssigned(pick.value);
      if (!work || !childName()) return;
      start.disabled = true;
      const trial = { name: childName(), workId: pick.value, title: work.title, href: work.href, ownerUid: me.uid,
        teacher: shortName(me.name) || "Your teacher", startedAt: Date.now() };
      try { sessionStorage.setItem(TRIAL_KEY, JSON.stringify(trial)); }
      catch {
        start.disabled = false;
        return notice("This browser won't let PopSpell start a trial (private browsing can block it). Try a normal window.");
      }
      stopWatching();
      stopTeacherIdle(true);
      await cloud.signOut(`${location.origin}${location.pathname}?trial=1${work.href}`);
    };
    body.querySelectorAll("[data-trial-delete]").forEach(b => {
      b.onclick = async () => {
        const t = all[Number(b.dataset.trialDelete)];
        if (!confirm(`Delete ${t.name}'s trial of ${t.workTitle || "this work"} from ${when(t.completedAt)}? This can't be undone.`)) return;
        b.disabled = true;
        try {
          if (t.waiting) writePending(readPending().filter(x => x.id !== t.id));
          else await cloud.deleteTrial(t.id);
          drawTrials(body);
        } catch (err) { b.disabled = false; showError(err); }
      };
    });
  }

  /* ---------- Live class ---------- */

  function liveState(p, now) {
    if (p.help) return "help";
    if (p.status === "working" && now - p.seen > IDLE_MS) return "idle";
    if (p.status === "working" && ((p.missedRow || 0) >= STUCK_MISSES || (p.notFirstRow || 0) >= STUCK_NOT_FIRST)) return "stuck";
    return p.status || "working";
  }

  function drawLive(body) {
    body.innerHTML = `<div class="summary-bar" id="liveSummary"></div><div class="live-grid" id="liveGrid"><div class="empty">Loading…</div></div>`;
    const render = () => {
      if (!$("#liveGrid")) return;
      const now = Date.now();
      const kids = liveData.filter(p => now - p.seen < LIVE_HOURS * 3600000).map(p => Object.assign({ state: liveState(p, now) }, p));
      const order = { help: 0, stuck: 1, working: 2, idle: 3, stopped: 4, finished: 5 };
      kids.sort((a, b) => (order[a.state] - order[b.state]) || (a.helpAt || 0) - (b.helpAt || 0) || a.pupil.localeCompare(b.pupil));
      const count = s => kids.filter(k => k.state === s).length;
      $("#liveSummary").innerHTML = kids.length ? `
        <span class="pill">👩‍🎓 ${kids.length} today</span>
        ${count("help") ? `<span class="pill help">🙋 ${count("help")} need help</span>` : ""}
        ${count("stuck") ? `<span class="pill stuck">🔶 ${count("stuck")} finding it hard</span>` : ""}
        <span class="pill">✏️ ${count("working")} working</span>
        <span class="pill">✅ ${count("finished")} finished</span>` : "";
      if (!kids.length) {
        $("#liveGrid").innerHTML = `<div class="empty">No pupils yet today. When a pupil in <b>${esc(current.name)}</b> starts a list, they appear here straight away.
          <br>Pupils' devices join with the class link — see the <b>Classes</b> tab.</div>`;
        return;
      }
      const label = { help: "Needs help", stuck: "Finding it hard", working: "Working", idle: "Quiet for a while", stopped: "Stopped", finished: "Finished" };
      $("#liveGrid").innerHTML = kids.map(p => {
        const pct = p.total ? Math.round(((p.done || 0) / p.total) * 100) : 0;
        return `
          <article class="kid ${p.state}">
            <div class="kid-top"><span class="kid-name">${esc(p.pupil)}</span>
              <span class="badge ${p.state === "help" ? "stuck" : p.state}">${label[p.state]}</span></div>
            ${p.help ? `<div class="help-row">🙋 Asked for help ${ago(now - (p.helpAt || p.seen))}
              <button class="btn small" data-done="${esc(p.key)}">Done</button></div>` : ""}
            <div class="kid-list">${esc(p.list || "Choosing a list")}</div>
            <div class="kid-bar"><span style="width:${pct}%"></span></div>
            <div class="kid-stats"><span>${p.done || 0} of ${p.total || 0} words · ${p.right || 0} right first time</span></div>
            <div class="kid-stats"><span>${p.lastWord ? `Last: ${esc(p.lastWord)}` : ""}</span><span>${ago(now - p.seen)}</span></div>
          </article>`;
      }).join("");
      root.querySelectorAll("[data-done]").forEach(b => {
        b.onclick = () => { b.disabled = true; cloud.clearHelp(current.id, b.dataset.done).catch(showError); };
      });
    };
    stopLive = cloud.watchLive(current.id, (rows, err) => {
      if (err) return showError(err);
      liveData = rows;
      render();
    });
    liveTimer = setInterval(render, 20000); // keeps "2 mins ago" and "quiet for a while" up to date
  }

  /* ---------- Assignments ---------- */

  // Everything a teacher can set: spelling lists by stage, then writing, reading, listening and
  // numeracy activities (activities.js), then sentence dictation for any spelling list
  // The phonics stages, then England's statutory spelling words (words.js keeps them apart)
  const ALL_STAGES = () => P().STAGES.concat(P().EXTRA_STAGES || []);
  // The same work as plain data ({ group, id, title }), so the Assign tab can search it
  function catalogueItems() {
    const checks = Object.values(P().CHECKS).filter(c => c.id === "check-spelling" || window.PopActivities);
    const items = [];
    const add = (group, id, title) => items.push({ group, id, title });
    const A = window.PopActivities;
    const gameAreas = A ? A.AREAS.filter(area => area.game) : [];
    add("🧭 Starting checks", "assess", "🌟 Pip's Sound Quest (full assessment)");
    checks.forEach(c => add("🧭 Starting checks", c.id, c.title));
    ALL_STAGES().forEach(st => st.lists.forEach(l => add(st.stage, l.id, l.title)));
    if (A) {
      A.AREAS.filter(area => !area.game).forEach(area => area.activities.forEach(a => add(`${area.icon} ${area.title}`, a.id, `${a.title} (${a.level})`)));
      P().STAGES.flatMap(st => st.lists).forEach(l => add("✍️ Sentence dictation", `dictate:${l.id}`, `Dictation: ${l.title}`));
    }
    // Spelling lists lead (they are most of what is set); the games come last
    gameAreas.forEach(gameArea => gameArea.activities.forEach(a => add(`${gameArea.icon} ${gameArea.title}`, a.id, `${a.title} (${a.level})`)));
    return items;
  }
  // <option>s in their groups; placeholder "" leaves out the "Choose work…" line
  function catalogueOptions(items = catalogueItems(), placeholder = "Choose work…") {
    const groups = [];
    items.forEach(it => {
      let g = groups[groups.length - 1];
      if (!g || g.name !== it.group) groups.push(g = { name: it.group, items: [] });
      g.items.push(it);
    });
    return `${placeholder ? `<option value="">${esc(placeholder)}</option>` : ""}${groups.map(g => `<optgroup label="${esc(g.name)}">${g.items
      .map(it => `<option value="${esc(it.id)}">${esc(it.title)}</option>`).join("")}</optgroup>`).join("")}`;
  }
  const listTitle = entry => { const r = P().resolveAssigned(entry); return r ? r.title : entry; };
  const previewHref = entry => {
    const work = P().resolveAssigned(entry);
    if (!work) return "";
    return work.href + (work.href.includes("?") ? "&" : "?") + "preview=1";
  };

  /* ---------- Library: every resource, found by level, subject, strand and type ---------- */

  const LIB_LEVELS = [["Early", "Nursery–P1"], ["First", "P2–P4"], ["Second", "P5–P7"], ["Third", "S1–S3"], ["Fourth", "S3"], ["Senior", "S4–S6"]];
  // The senior phase (S4 to S6) has SQA courses, not a CfE level: its work is the SQA maths climb
  const levelName = l => (l === "Senior" ? "Senior phase" : `${l} level`);
  const LIB_SUBJECTS = ["Literacy", "Maths"];
  const SUBJECT_ALSO = { Literacy: "Reading, writing, spelling", Maths: "Numeracy and number" };
  const LIB_TYPES = { lesson: "Ready lesson", check: "Starting check", spelling: "Spelling list", activity: "Activity", story: "Story",
    game: "Game", dictation: "Dictation", paper: "Paper sheet" };
  const FIND_LEVEL = "Find their level";
  const LIB_OPEN_MAX = 12;
  // The strand a teacher looks for, from the CfE organiser
  function strandOf(organiser) {
    const o = String(organiser || "");
    if (/spelling/.test(o)) return "Spelling";
    if (/Tools for writing/.test(o)) return "Writing: sentences and punctuation";
    if (/Tools for reading/.test(o)) return "Reading: phonics and tricky words";
    if (/Reading/.test(o)) return "Reading: understanding stories";
    if (/Listening/.test(o)) return "Listening and sounds";
    if (/Fractions/.test(o)) return "Fractions, decimals and percentages";
    if (/Money|Time|Measurement/.test(o)) return o.replace(/^Numeracy · /, "");
    if (/Data|chance/.test(o)) return "Data and chance";
    if (/2D|Angle/.test(o)) return "Shape and angles";
    if (/Patterns|Expressions/.test(o)) return "Patterns and missing numbers";
    return "Number";
  }
  const STRANDS = [FIND_LEVEL, "Spelling", "Reading: phonics and tricky words", "Reading: understanding stories",
    "Writing: sentences and punctuation", "Writing: dictation", "Writing: creating texts", "Handwriting", "Listening and sounds", "Listening and talking",
    "Number", "Fractions, decimals and percentages", "Money", "Time", "Measurement", "Data and chance", "Shape and angles",
    "Patterns and missing numbers"];

  // Everything in PopSpell, tagged so it can be found: starting checks, spelling lists, activities,
  // stories, games, sentence dictation and paper sheets
  function libraryEntries() {
    const A = window.PopActivities;
    const tag = id => (A && A.tag(id)) || {};
    const checks = [{ id: "assess", title: "Pip's Sound Quest", subject: "Literacy",
      detail: "The full phonics assessment. It finds the sounds each pupil knows, and the spelling stage to start on." },
    { id: "check-spelling", title: P().CHECKS.spelling.title, subject: "Literacy",
      detail: "Words get harder until the pupil finds them tricky. It shows which spelling stage to start on." }]
      .concat(A ? [{ id: "check-numbers", title: P().CHECKS.numbers.title, subject: "Maths",
        detail: "Questions from first counting to upper primary (CfE Early to Second level, or Reception to Year 6 in England). It shows where to start in maths." }] : [])
      .map(c => Object.assign(c, { type: "check", strand: FIND_LEVEL, level: "" }));
    const spelling = ALL_STAGES().flatMap(stage => stage.lists.map(item => {
      const list = catalogueList(item.id);
      // EA Literacy lists are found by the teacher's own names too: "EA Stage 3 Block 2", "EA Stage 1 Block 4"
      const eaStage = stage.stage.split(" · ")[0];
      const eaBlock = item.block ? `${eaStage} · Block ${item.block}` : item.more ? `${eaStage} · More practice` : "";
      const eaName = item.block ? `${eaStage} Block ${item.block}` : "";
      return { id: item.id, title: list.title, type: "spelling", level: tag(item.id).level, subject: "Literacy", strand: "Spelling",
        stage: stage.england ? "England statutory words" : eaBlock || stage.stage.split(" · ")[0], also: eaName, england: !!stage.england && !cfeUsed(item.id), detail: list.tip || `${list.items.length} words to hear, segment and spell`, list, print: true };
    }));
    const activities = (A ? A.AREAS : []).flatMap(area => area.activities.map(act => ({
      id: act.id, title: act.title, level: act.level, subject: /^Literacy/.test(act.organiser) ? "Literacy" : "Maths",
      strand: strandOf(act.organiser), organiser: act.organiser, type: area.game ? "game" : act.passage ? "story" : "activity",
      england: !!area.england && !cfeUsed(act.id),
      detail: act.blurb || "", print: !area.game
    })));
    // Dictation needs sentences, which the phonics lists have
    const dictation = A ? spelling.filter(item => item.list.items.some(it => it.sentence)).map(item => ({ id: `dictate:${item.id}`, title: `Dictation: ${item.title}`, type: "dictation",
      level: item.level, subject: "Literacy", strand: "Writing: dictation",
      detail: "Listen to each sentence, then write it all: capital letter, spellings and full stop.", print: true })) : [];
    const paper = Object.entries(PAPER).map(([id, sheet]) => ({ id, title: sheet.title, type: "paper", level: sheet.level, subject: sheet.subject,
      strand: sheet.strand, detail: sheet.detail, print: true, england: sheet.england && !cfeUsed(id) }));
    // Ready lessons (lessons.js): one for every area of the benchmarks
    const lessons = (window.PopLessons ? window.PopLessons.all() : []).map(l => { const v = asCfe(l);
      return { id: l.id, title: v.title, enTitle: l.title, type: "lesson", level: v.level, subject: l.subject, strand: l.strand, detail: l.intention, lesson: l,
        codes: v.codes, ids: lessonOnline(l), print: true, england: !!v.england }; });
    const all = checks.concat(lessons, spelling, activities, dictation, paper);
    all.forEach((e, i) => {
      e.order = i;
      e.codes = e.codes || (e.type === "check" || e.type === "paper" ? [] : codesOf(e.id, e.level));
      e.kdu = e.type === "check" || e.england ? "" : kduOf({ subject: e.subject, strand: e.strand, level: e.level, sqa: e.lesson && e.lesson.sqa });
      // England: the national curriculum year, band and strand for the same work
      const w = e.type === "check" ? null : enWork(e.id);
      e.en = w;
      e.band = w ? E_().bandOf(w) || EN_NONE : "";
      e.enStrand = e.type === "check" ? FIND_LEVEL : w && w.strand ? w.strand : EN_NONE;
      e.search = fold(`${e.title} ${e.also || ""} ${e.enTitle || ""} ${SUBJECT_WORDS[e.subject] || ""} ${e.strand} ${e.stage || ""} ${e.organiser || ""} ${e.codes.join(" ")} ${e.kdu} ${e.level} ${LIB_TYPES[e.type]} ${e.detail} ${e.list ? e.list.items.map(it => it.spelling).join(" ") : ""}
        ${w ? `${w.label} ${w.domain} ${w.strand} ${w.statements.map(s => s.wording).join(" ")}` : ""} ${e.print ? "printable worksheet sheet" : "online"}`);
      SEARCH_ALSO.forEach(([found, also]) => { if (found.test(e.search)) e.search += ` ${also}`; });
      // Teachers' other names for tricky words, found from the title so the whole phonics strand doesn't match
      if (/tricky|red word|common word|exception word/i.test(e.title)) e.search += " tricky words red words high frequency words hfw sight words common exception words heart words";
    });
    return all;
  }
  // Searching: every word has to match, in any order. Dashes are all the same, and a school year
  // ("P5", "S2", "Year 4") finds work at its CfE level or England year.
  const fold = t => String(t).toLowerCase().replace(/[‐-―−]/g, "-");

  // Where a ready lesson sits in Scotland's draft Know, Do, Understand frameworks (Education Scotland, November 2026).
  // The drafts have no statement codes and may change, so this names the strand and heading only. It is a provisional guide.
  // Numeracy and mathematics are one draft framework ("Draft Technical Framework: Numeracy and Mathematics", November 2026),
  // with no separate numeracy strand, so the old MNU (numeracy) outcomes map through the same strands as MTH ones.
  // The same tags go on every activity, sheet and word list in the Library, from its strand and level (libraryEntries).
  const KDU_LIT_YOUNG = {
    "Handwriting": "Language Foundation · Concepts of print and letter knowledge",
    "Listening and sounds": "Oral Language and Interaction; Language Foundation · Phonological awareness, phonemic awareness and phonics",
    "Listening and talking": "Oral Language and Interaction",
    "Reading: phonics and tricky words": "Language Foundation · Phonological awareness, phonemic awareness and phonics",
    "Reading: understanding stories": "Enjoying, Engaging with and Creating Texts",
    "Writing: creating texts": "Early Writing",
    "Writing: sentences and punctuation": "Language Foundation · Sentence knowledge and conventions",
    "Spelling": "Language Foundation · Word knowledge and spelling",
    "Writing: dictation": "Language Foundation · Word knowledge and spelling"
  };
  const KDU_LIT_OLDER = {
    "Handwriting": "Tools for Writing",
    "Listening and sounds": "Communicating and Interacting",
    "Listening and talking": "Communicating and Interacting",
    "Reading: phonics and tricky words": "Tools for Reading Comprehension",
    "Reading: understanding stories": "Story and Identity; How Texts Work; Tools for Reading Comprehension",
    "Writing: creating texts": "Tools for Writing",
    "Writing: sentences and punctuation": "Tools for Writing",
    "Spelling": "Tools for Writing",
    "Writing: dictation": "Tools for Writing"
  };
  const KDU_MATHS = {
    "Number": "Quantity, Numbers and the Algebraic Properties of Number · Number systems and structures; Number relationships and operations",
    "Money": "Quantity, Numbers and the Algebraic Properties of Number · Finance",
    "Fractions, decimals and percentages": "Quantity, Numbers and the Algebraic Properties of Number · Proportional reasoning",
    "Patterns and missing numbers": "Quantity, Numbers and the Algebraic Properties of Number · Patterns and sequences; Expressions, equations and relationships",
    "Measurement": "Shape, Space and Measurement · Measures",
    "Time": "Shape, Space and Measurement · Measures",
    "Shape and angles": "Shape, Space and Measurement · Properties of shapes and solids; Position and movement",
    "Data and chance": "Information, Data and Uncertainty · Data management; Data analysis and interpretation; Probability"
  };
  const kduOf = l => {
    if (!l || l.england || !l.strand || l.sqa) return "";
    if (l.subject === "Maths") return KDU_MATHS[l.strand] || "";
    if (l.subject !== "Literacy") return "";
    return ((l.level === "Early" || l.level === "First") ? KDU_LIT_YOUNG : KDU_LIT_OLDER)[l.strand] || "";
  };
  // A subject's other names, so "maths", "numeracy", "number" or "English" all find it
  const SUBJECT_WORDS = { Maths: "maths math mathematics numeracy number", Literacy: "literacy english" };
  // Everyday names for things the Library calls something else
  const SEARCH_ALSO = [[/times tables check/, "multiplication tables check mtc"], [/silent e/, "split digraph magic e"],
    [/ea stage/, "ea literacy phoneme word lists magnetic letters reciprocal teaching"]];
  const CFE_YEARS = { nursery: "Early", p1: "Early", p2: "First", p3: "First", p4: "First", p5: "Second", p6: "Second", p7: "Second", s1: "Third", s2: "Third", s3: "Third" };
  const EN_YEARS = { reception: "Reception", 1: "Year 1", 2: "Year 2", 3: "Years 3–4", 4: "Years 3–4", 5: "Years 5–6", 6: "Years 5–6", 7: "Key stage 3", 8: "Key stage 3", 9: "Key stage 3" };
  function librarySearch(query, entries) {
    const years = [];
    const rest = fold(query).replace(/\b(?:years?|y) ?([1-9])(?:-[1-9])?\b|\b(nursery|reception|p[1-7]|s[1-3])\b/g,
      (m, n, word) => { years.push(n ? EN_YEARS[n] : CFE_YEARS[word] || EN_YEARS[word]); return " "; });
    const words = rest.split(/[\s,]+/).filter(Boolean);
    // Each word from the start of a word ("cat" finds "cats", not "location")
    const startsWith = w => { const re = new RegExp(`(?:^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`); return e => re.test(e.search); };
    // Starting checks have no level, so they fit any year
    const inYear = e => years.every(y => e.type === "check" || e.level === y || e.band === y);
    // The words together as typed, if anything has them like that ("short a"); otherwise each word anywhere
    const phrase = startsWith(words.join(" "));
    if (words.length > 1 && entries.some(e => inYear(e) && phrase(e))) return e => inYear(e) && phrase(e);
    const each = words.map(startsWith);
    return e => inYear(e) && each.every(has => has(e));
  }
  const EN_NONE = "Not in England's curriculum";
  // England's lessons with a Scottish version (lessons.js, l.cfe) are ordinary CfE lessons in the Scotland view:
  // a CfE title, level, outcomes and benchmark success criteria. Everything else about the lesson is shared.
  const asCfe = l => (l && l.cfe ? Object.assign(Object.create(l), { title: l.cfe.title, level: l.cfe.level, codes: l.cfe.codes, criteria: l.cfe.criteria, england: false }) : l);
  const viewOf = (l, cur) => (cur === "england" ? l : asCfe(l));
  // Work a Scottish version uses is CfE work too, so it isn't labelled or reported as England-only
  let cfeUsedSet = null;
  // (a numbered word list, such as wl-y34-3, goes with the rest of its set)
  const listSet = id => String(id).replace(/^((?:cew|wl)-y\d+)-\d+$/, "$1");
  const cfeUsed = id => (cfeUsedSet = cfeUsedSet || new Set((window.PopLessons ? window.PopLessons.all() : []).filter(l => l.cfe)
    .flatMap(l => l.use.concat(lessonPapers(l))).flatMap(u => [u, listSet(u)]))).has(id) || cfeUsedSet.has(listSet(id));
  // Work that comes from England's curriculum alone: grammar by year, the times tables check,
  // the statutory word lists, England's own lessons and their sheets
  let enOnlySet = null;
  const englandOnly = id => (enOnlySet = enOnlySet || new Set(libraryEntries().filter(e => e.england).map(e => e.id))).has(String(id).replace(/^dictate:/, ""));
  const EN_TAG = `&nbsp; <span class="ws-en">England's national curriculum</span>`;
  const EN_PRACTICE = "England's curriculum (practice only)";

  const LIB_KEY = "popspell-library";
  const LIB_BLANK = { cur: "", level: "", range: "exact", pupil: "", pupilClass: "", subject: "", strand: "", type: "" };
  function libraryPrefs() {
    try { return Object.assign({}, LIB_BLANK, JSON.parse(localStorage.getItem(LIB_KEY))); }
    catch { return Object.assign({}, LIB_BLANK); }
  }
  const saveLibraryPrefs = p => { try { localStorage.setItem(LIB_KEY, JSON.stringify(p)); } catch { /* fine */ } };

  const BAND_AGES = { Reception: "Age 4–5", "Year 1": "Age 5–6", "Year 2": "Age 6–7", "Years 3–4": "Age 7–9", "Years 5–6": "Age 9–11", "Key stage 3": "Age 11–14", "Key stage 4": "Age 14–16", "Sixth form (A level)": "Age 16–18" };
  const pupilLibraryLevel = pupil => {
    if (E_() && E_().isEngland(pupil.yearGroup)) {
      const year = E_().pupilYear(pupil.yearGroup);
      return { cur: "england", level: (E_().BANDS.find(([, lo, hi]) => year >= lo && year <= hi) || [""])[0] };
    }
    return { cur: "", level: CFE_YEARS[String(pupil.yearGroup || "").toLowerCase()] || (/^S[4-6]$/.test(pupil.yearGroup || "") ? "Third" : "") };
  };
  let libFiltersOpen = false; // "More filters" stays open or closed as the teacher left it
  async function drawLibrary(body) {
    const prefs = libraryPrefs();
    const classId = current && current.id;
    let pupils = [];
    if (classId) {
      body.innerHTML = `<div class="empty">Loading library…</div>`;
      try { pupils = await cloud.pupils(classId); } catch (err) { showError(err); }
      if (tab !== "library" || body !== $("#tBody") || !current || current.id !== classId) return;
    }
    if (prefs.pupil && (!classId || prefs.pupilClass !== classId || !pupils.some(p => sameName(p.name, prefs.pupil)))) {
      prefs.pupil = ""; prefs.pupilClass = ""; prefs.level = ""; prefs.range = "exact";
    }
    // Scotland (CfE levels and organisers) or England (national curriculum years and domains).
    // England's own work (grammar by year, statutory words, the national checks, its lessons) shows in
    // both, placed by CfE level and strand in Scotland's view and tagged as from England's curriculum.
    const en = prefs.cur === "england" && Boolean(E_());
    // England's key stage 4 work has no CfE level of Scotland's library, so it shows in England's view only
    const entries = libraryEntries().filter(e => en || !(e.england && e.level && !LIB_LEVELS.some(([l]) => l === e.level)));
    const order = en ? [FIND_LEVEL, ...E_().STRAND_ORDER, EN_NONE] : STRANDS;
    const strandOfEntry = e => (en ? e.enStrand : e.strand);
    const levelOfEntry = e => (en ? e.band : e.level);
    const levels = en ? E_().BANDS.map(([b]) => [b, b, BAND_AGES[b]]) : LIB_LEVELS.map(([l, years]) => [l, levelName(l), years]);
    const segment = (name, label, options, cls = "") => `<div class="lib-seg${cls}" role="group" aria-label="${label}">${options.map(([value, text, small]) =>
      `<button type="button" data-${name}="${esc(value)}" aria-pressed="${prefs[name] === value}"><span>${esc(text).replace(/^All (.+)/, "All<span class=\"lib-wide\"> $1</span>")}</span>${small ? `<small>${esc(small)}</small>` : ""}</button>`).join("")}</div>`;
    body.innerHTML = `<div class="work-flow lib-find">
      <h2>Find work</h2>
      <p class="lib-usenext">Not sure what to use? <button type="button" class="linklike" data-go-usenext>Use next</button> shows each pupil's lessons in teaching order, with the sheets for each step.</p>
      <p class="hint">Choose a pupil to start at their year group, then show that level and below. Change the level if they are working ahead or need earlier work. ${prefs.pupil && !pupils.find(p => sameName(p.name, prefs.pupil))?.yearGroup ? `Add ${esc(prefs.pupil)}'s year group in Pupils, or choose a level here. ` : ""}The lesson programme and starting checks can guide your choice.</p>
      ${pupils.length ? `<div class="add-row lib-more"><label>Find lessons for
        <select id="libPupil"><option value="">Choose a pupil (optional)</option>${pupils.map(p => `<option value="${esc(p.name)}"${sameName(p.name, prefs.pupil) ? " selected" : ""}>${esc(p.name)}${p.yearGroup ? ` · ${esc(p.yearGroup)}` : ""}</option>`).join("")}</select></label></div>` : ""}
      ${segment("level", prefs.range === "upto" ? (en ? "Up to year" : "Up to level") : (en ? "Year" : "Level"), [["", en ? "All years" : "All levels"]].concat(levels), " lib-years")}
      ${segment("subject", "Subject", [["", "All subjects"]].concat(LIB_SUBJECTS.map(s => [s, s, SUBJECT_ALSO[s]])))}
      <div class="add-row lib-more">
        <label>Search <input id="librarySearch" type="search" placeholder="Words, skills or a year (maths P5, Year 4)"></label>
        <button class="btn small" type="button" id="libFolder" aria-pressed="false">⭐ My folder (<span id="favCount">0</span>)</button>
      </div>
      <details class="lib-filters" id="libFilters"${libFiltersOpen ? " open" : ""}>
        <summary>More filters<span class="lib-filters-on" id="libFiltersOn"></span></summary>
        <div class="lib-filters-body">
        ${E_() ? `<div class="lib-seg lib-cur" role="group" aria-label="Curriculum">
          <button type="button" data-cur="" aria-pressed="${!en}"><span>Scotland</span><small>CfE levels</small></button>
          <button type="button" data-cur="england" aria-pressed="${en}"><span>England</span><small>National curriculum</small></button></div>` : ""}
        <div class="add-row lib-more">
          <label>Show levels <select id="libRange"><option value="exact"${prefs.range !== "upto" ? " selected" : ""}>Selected level only</option><option value="upto"${prefs.range === "upto" ? " selected" : ""}>Selected level and below</option></select></label>
          <label>Strand <select id="libStrand"></select></label>
          <label>Type <select id="libType"><option value="">All types</option>${Object.entries(LIB_TYPES).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select></label>
        </div></div>
      </details>
      <p class="hint" id="libraryCount"></p></div>
      <div id="libResults"></div>`;
    const tagOf = e => (en
      ? `<span class="lib-level lv-${(e.band || "any").toLowerCase().replace(/[^a-z0-9]+/g, "-")}">${esc(e.type === "check" ? "Any year" : e.en ? e.en.label : "Any year")}</span>`
      : `<span class="lib-level${e.level ? ` lv-${e.level.toLowerCase()}` : ""}">${e.level ? esc(levelName(e.level)) : "Any level"}</span>`);
    const codesLine = e => (en ? (e.en && e.en.statements.length ? `<p class="prog-codes">${esc(ncSource(e.en))}: ${esc(e.en.label)} · ${esc(e.en.domain)}</p>` : "")
      : e.codes.length || e.kdu ? `<p class="prog-codes">${e.codes.length ? `CfE ${esc(e.codes.join(", "))}` : ""}${e.codes.length && e.kdu ? " · " : ""}${e.kdu ? `<span title="Scotland's draft Know, Do, Understand framework (November 2026): may still change">New curriculum (draft): ${esc(e.kdu)}</span>` : ""}</p>` : "");
    // My folder: the resources a teacher uses most, kept on this device
    const favKey = `popspell-folder-${me ? me.uid : "teacher"}`;
    const favs = new Set((() => { try { return JSON.parse(localStorage.getItem(favKey) || "[]"); } catch { return []; } })());
    const saveFavs = () => { try { localStorage.setItem(favKey, JSON.stringify([...favs])); } catch { /* private mode */ } };
    let folderOnly = false;
    const card = e => `<article class="pcard library-card">
        <p class="lib-tags">${tagOf(e)}
          <span class="lib-type">${LIB_TYPES[e.type]}</span>${e.stage && !(!en && (e.england || e.stage === "England statutory words")) ? `<span class="lib-type">${esc(e.stage)}</span>` : ""}
          ${e.england && !en ? `<span class="lib-type lib-from-en">England</span>` : ""}</p>
        <h3>${esc(en && e.enTitle ? e.enTitle : e.title)}</h3>
        <p>${esc(e.detail)}</p>
        ${codesLine(e)}
        ${e.list ? `<details><summary>See ${e.list.items.length} words and their sound maps</summary>
          <ul class="wordlist">${e.list.items.map(item => `<li class="mini-word">${P().wordHTML(item)}</li>`).join("")}</ul></details>` : ""}
        <div class="row">${e.type === "lesson" ? `<button class="btn small primary" type="button" data-lesson="${esc(e.id)}">📖 Open lesson</button>
          ${e.ids.length ? `<button class="btn small" type="button" data-assign="${esc(e.id)}">📌 Assign</button>` : ""}`
          : e.type === "paper" ? "" : `<a class="btn small" href="${esc(previewHref(e.id))}" target="_blank" rel="noopener">▶ Test</a>
          <button class="btn small" type="button" data-assign="${esc(e.id)}">📌 Assign</button>
          ${trialIds.has(e.id) ? `<button class="btn small" type="button" data-trial="${esc(e.id)}">🧒 Quick trial</button>` : ""}`}
          ${e.print ? `<button class="btn small" type="button" data-print="${esc(e.id)}">🖨️ Print</button>` : `<span class="lib-online">Online only</span>`}
          <button class="btn small fav-btn" type="button" data-fav="${esc(e.id)}" aria-pressed="${favs.has(e.id)}">${favs.has(e.id) ? "⭐ In my folder" : "☆ Save"}</button></div>
      </article>`;
    const trialIds = new Set(trialItems().map(it => it.id));
    const levelRank = e => (levelOfEntry(e) ? levels.findIndex(([l]) => l === levelOfEntry(e)) : -1);
    const render = () => {
      const strands = order.filter(s => entries.some(e => strandOfEntry(e) === s && (!prefs.subject || e.subject === prefs.subject)));
      if (prefs.strand && !strands.includes(prefs.strand)) prefs.strand = "";
      $("#libStrand").innerHTML = `<option value="">All strands</option>${strands.map(s => `<option${s === prefs.strand ? " selected" : ""}>${esc(s)}</option>`).join("")}`;
      $("#libType").value = prefs.type;
      // The rarer filters fold away; their summary says which are on, so nothing is hidden by surprise
      const on = [en ? "England" : "", prefs.range === "upto" ? "this level and below" : "", prefs.strand, prefs.type ? LIB_TYPES[prefs.type] : ""].filter(Boolean);
      $("#libFiltersOn").textContent = on.length ? `· ${on.join(", ")}` : "";
      body.querySelector(".lib-years").setAttribute("aria-label", `${prefs.range === "upto" ? "Up to " : ""}${en ? "year" : "level"}`);
      body.querySelectorAll("[data-level]").forEach(b => b.setAttribute("aria-pressed", b.dataset.level === prefs.level));
      body.querySelectorAll("[data-subject]").forEach(b => b.setAttribute("aria-pressed", b.dataset.subject === prefs.subject));
      const query = $("#librarySearch").value.trim();
      const found = librarySearch(query, entries);
      // Starting checks show at every level: they're how a teacher finds the level
      // Starting checks have no level, so they show at every one; in England, work beyond the
      // primary curriculum shows only under "All years"
      const levelFits = e => {
        if (!prefs.level || e.type === "check") return true;
        if (prefs.range === "upto") {
          const rank = levels.findIndex(([l]) => l === levelOfEntry(e));
          return rank >= 0 && rank <= levels.findIndex(([l]) => l === prefs.level);
        }
        return en ? e.band === prefs.level : !e.level || e.level === prefs.level;
      };
      $("#favCount").textContent = String(favs.size);
      $("#libFolder").setAttribute("aria-pressed", String(folderOnly));
      $("#libFolder").classList.toggle("primary", folderOnly);
      const shown = entries.filter(e => (folderOnly ? favs.has(e.id) && found(e) : levelFits(e) && (!prefs.subject || e.subject === prefs.subject)
        && (!prefs.strand || strandOfEntry(e) === prefs.strand) && (!prefs.type || e.type === prefs.type) && found(e)))
        .sort((a, b) => order.indexOf(strandOfEntry(a)) - order.indexOf(strandOfEntry(b)) || levelRank(a) - levelRank(b)
          || (en && a.en && b.en ? (a.en.lo ?? 99) - (b.en.lo ?? 99) : 0)
          || (b.type === "lesson") - (a.type === "lesson") || (a.type === "game") - (b.type === "game") || a.order - b.order); // ready lessons first, games last
      const narrowed = folderOnly || !!(prefs.level || prefs.subject || prefs.strand || prefs.type || query);
      const groups = order.map(s => ({ name: s, items: shown.filter(e => strandOfEntry(e) === s) })).filter(g => g.items.length);
      // A few results show straight away; more stay closed under their strands, which then read as a contents list
      const openAll = folderOnly || (narrowed && (shown.length <= LIB_OPEN_MAX || groups.length === 1));
      $("#libResults").innerHTML = groups.length ? groups.map(g => `<details class="lib-group"${openAll || g.name === FIND_LEVEL ? " open" : ""}>
          <summary><span>${esc(g.name)}</span><span class="lib-count">${g.items.length}</span></summary>
          <div class="library-grid">${g.items.map(card).join("")}</div></details>`).join("")
        : `<div class="empty">${folderOnly ? "Your folder is empty. Press ☆ Save on any resource to keep it here." : `Nothing matches. Try <button class="linklike" type="button" data-clear>showing everything</button>.`}</div>`;
      $("#libraryCount").textContent = narrowed ? `${shown.length} of ${entries.length} resources shown${openAll ? "" : `, in ${groups.length} strands. Open a strand to see its work`}.`
        : `${entries.length} resources in ${groups.length} strands. Choose a level and subject, or open a strand.`;
      saveLibraryPrefs(prefs);
    };
    // Switching curriculum changes the year or level buttons and the strands, so it redraws
    body.querySelectorAll("[data-cur]").forEach(b => { b.onclick = () => {
      if (b.dataset.cur === prefs.cur) return;
      saveLibraryPrefs(Object.assign(prefs, { cur: b.dataset.cur, level: "", strand: "", pupil: "", pupilClass: "" }));
      drawLibrary(body);
    }; });
    const pupilPick = $("#libPupil");
    if (pupilPick) pupilPick.onchange = () => {
      const pupil = pupils.find(p => sameName(p.name, pupilPick.value));
      if (!pupil) { Object.assign(prefs, { pupil: "", pupilClass: "", level: "", range: "exact" }); render(); return; }
      const target = pupilLibraryLevel(pupil);
      Object.assign(prefs, { pupil: pupil.name, pupilClass: classId, cur: target.cur, level: target.level,
        range: "upto", subject: "", strand: "", type: "lesson" });
      saveLibraryPrefs(prefs);
      drawLibrary(body);
    };
    $("#libRange").onchange = e => { prefs.range = e.target.value; render(); };
    body.querySelectorAll("[data-level]").forEach(b => { b.onclick = () => { prefs.level = b.dataset.level; render(); }; });
    body.querySelectorAll("[data-subject]").forEach(b => { b.onclick = () => { prefs.subject = b.dataset.subject; render(); }; });
    $("#libStrand").onchange = e => { prefs.strand = e.target.value; render(); };
    $("#libType").onchange = e => { prefs.type = e.target.value; render(); };
    $("#librarySearch").oninput = render;
    body.querySelector("[data-go-usenext]").onclick = () => { tab = "usenext"; draw(); };
    $("#libFolder").onclick = () => { folderOnly = !folderOnly; render(); };
    $("#libFilters").addEventListener("toggle", e => { libFiltersOpen = e.target.open; });
    $("#libResults").onclick = e => {
      const button = e.target.closest("button");
      if (!button) return;
      if (button.dataset.fav) {
        const id = button.dataset.fav;
        if (favs.has(id)) favs.delete(id); else favs.add(id);
        saveFavs(); render(); return;
      }
      const entry = entries.find(x => x.id === (button.dataset.assign || button.dataset.print || button.dataset.lesson));
      if (button.dataset.lesson) {
        const shown = [...$("#libResults").querySelectorAll("[data-lesson]")].map(b => entries.find(x => x.id === b.dataset.lesson)?.lesson).filter(Boolean);
        lessonDialog(entry.lesson, prefs.cur, shown);
      }
      else if (button.dataset.clear !== undefined) { Object.assign(prefs, { level: "", range: "exact", pupil: "", pupilClass: "", subject: "", strand: "", type: "" }); $("#librarySearch").value = ""; drawLibrary(body); }
      else if (button.dataset.assign) assignDialog(entry);
      else if (button.dataset.trial) { trialWork = button.dataset.trial; tab = "trials"; draw(); }
      else if (button.dataset.print) printEntry(entry, en ? "england" : "");
    };
    render();
  }

  // Print from the library: spelling lists and letter formation have their own sheets; activities,
  // stories and dictation get a paper version of their questions
  function printEntry(entry, cur = "") {
    if (entry.type === "lesson") return lessonPrintDialog(entry.lesson, "", cur);
    if (entry.type === "spelling" || entry.type === "paper") return previewWorksheet("", { list: entry.id, from: todayKey() }, "practice");
    previewActivitySheet(entry.id, cur === "england" ? (entry.en ? entry.en.label : "") : entry.level);
  }

  /* ---------- Ready lessons (lessons.js): open, print and assign ---------- */

  const workTitle = id => (isPaper(id) ? PAPER[id].title : listTitle(id));
  // A lesson's work a pupil can do on their device (not paper sheets)
  const lessonOnline = l => l.use.filter(id => !isPaper(id) && previewHref(id));
  const LESSON_STEPS = [["start", "Start"], ["teach", "Teach"], ["practise", "Practise"], ["check", "Check"]];
  // A lesson in Scotland's terms (CfE benchmarks and outcomes) or England's (the national curriculum's
  // statutory statements for the years it covers)
  const lessonLevel = (l, cur) => (cur === "england" ? (enWork(l.id) || {}).label || "" : levelName(asCfe(l).level));
  const lessonBand = (l, cur) => (cur === "england" ? (E_().bandOf(enWork(l.id)) || "none").toLowerCase().replace(/[^a-z0-9]+/g, "-") : asCfe(l).level.toLowerCase());
  // The statements within the lesson's own years (the work it uses can reach further back)
  const lessonStatements = en => {
    const inside = en.statements.filter(s => { if (s.year === "1-6") return en.hi >= 1; const [lo, hi] = E_().span(s.year); return hi >= en.lo && lo <= en.hi; });
    return inside.length ? inside : en.statements;
  };
  function lessonBodyHTML(l, forPrint, cur = "") {
    l = viewOf(l, cur);
    const M = window.PopLessons.MINUTES;
    const work = id => (forPrint || !previewHref(id) ? esc(workTitle(id)) : `<a href="${esc(previewHref(id))}" target="_blank" rel="noopener">${esc(workTitle(id))}</a>`);
    const en = cur === "england" ? enWork(l.id) : null;
    const curriculum = l.alevel ? `<p><b>Success criteria:</b></p><ul class="lesson-criteria">${l.criteria.map(c => `<li>${esc(c)}</li>`).join("")}</ul>
        <p><b>Course:</b> ${esc(l.alevel)} (England, sixth form, after GCSE). Written from the Department for Education's A level subject content, which every exam board follows; the questions are PopSpell's own, not past papers.</p>`
      : l.sqa ? `<p><b>Success criteria:</b></p><ul class="lesson-criteria">${l.criteria.map(c => `<li>${esc(c)}</li>`).join("")}</ul>
        <p><b>SQA course:</b> ${esc(l.sqa)} (senior phase, after CfE Fourth level). Written from SQA's course specification; the questions are PopSpell's own, not past papers.</p>`
      : !en ? (l.england
      ? `<p class="hint">From England's curriculum: in CfE this comes after Second level, so there's no CfE version.</p>
        <p><b>Success criteria:</b></p><ul class="lesson-criteria">${l.criteria.map(c => `<li>${esc(c)}</li>`).join("")}</ul>
        ${l.codes.length ? `<p><b>CfE experiences and outcomes it supports:</b> ${esc(l.codes.join(", "))}</p>` : ""}`
      : `<p><b>Success criteria</b> (from the CfE benchmarks):</p><ul class="lesson-criteria">${l.criteria.map(c => `<li>${esc(c)}</li>`).join("")}</ul>
      ${kduOf(l) ? `<p><b>Know, Do, Understand (draft, Nov 2026):</b> ${esc(kduOf(l))}</p>` : ""}
      <p><b>CfE experiences and outcomes (current):</b> ${esc(l.codes.join(", "))}</p>`)
      : en.statements.length ? `${l.england ? `<p><b>Success criteria:</b></p><ul class="lesson-criteria">${l.criteria.map(c => `<li>${esc(c)}</li>`).join("")}</ul>` : ""}<p><b>${en.hi === 0 ? "EYFS Early Learning Goals" : en.lo === 0 ? "EYFS Early Learning Goals and national curriculum (England)" : "National curriculum (England)"}, ${esc(en.label)}.</b>
        ${en.hi === 0 ? "Children at the expected level of development will:" : en.lo === 0 ? "What children are expected to do (Reception) and be taught (Year 1 on):" : "Pupils should be taught to:"}</p>
        <ul class="lesson-criteria">${lessonStatements(en).slice(0, 6).map(s => `<li>${esc(s.wording)} <span class="hint">(${esc(E_().yearLabel(s.year))} · ${esc(E_().domainLabel(s.domain))})</span></li>`).join("")}</ul>`
      : `<p><b>National curriculum (England):</b> ${esc(en.label)}. This lesson goes beyond what England's primary curriculum sets out, so use it as enrichment.</p>`;
    // Scotland's view sets the lesson out as know, do, understand; England's keeps its statements and adds the check
    const kdu = l.understand && cur !== "england";
    return `<p><b>Learning intention:</b> ${esc(l.intention)}</p>
      ${curriculum}
      ${l.vocab && !kdu ? `<p><b>Words to use:</b> ${esc(l.vocab)}</p>` : ""}
      <table class="t-table lesson-steps"><thead><tr><th>Part</th><th>Time</th><th>What to do</th></tr></thead><tbody>
        ${LESSON_STEPS.map(([k, name]) => `<tr><td><b>${name}</b></td><td>${M[k]} min</td><td>${esc(l.steps[k])}${k === "practise" && l.use.length
          ? `<br><span class="hint">PopSpell: ${l.use.map(work).join(", ")}</span>` : ""}</td></tr>`).join("")}</tbody></table>
      ${kdu ? `<div class="lesson-kdu"><p><b>Know, do, understand</b></p><ul>
          <li><b>Know:</b> ${esc(l.vocab || "the words used in this lesson")}</li>
          <li><b>Do:</b> the success criteria above</li>
          <li><b>Understand:</b> ask “${esc(l.understand)}” <span class="hint">Look for: ${esc(l.lookFor)}</span></li></ul></div>`
        : l.understand ? `<div class="lesson-kdu"><p><b>Check understanding:</b> ask “${esc(l.understand)}”</p><p class="hint">Look for: ${esc(l.lookFor)}</p></div>` : ""}
      ${l.home ? `<p><b>At home:</b> ${esc(l.home)}</p>` : ""}`;
  }
  // A small picture of a sheet, drawn from its real page
  const thumbHTML = (pg, i) => `<button type="button" class="sheet-thumb" data-thumb="${i}" title="See ${esc(pg.label)} full size">
      <span class="sheet-thumb-frame" aria-hidden="true"><section class="sheet-preview-page ${sheetClass("ws-activity")}"><div class="ws-page">${pg.html()}</div></section></span>
      <span class="sheet-thumb-label">${esc(pg.label)}</span></button>`;
  // One sheet full size, with arrows to the others
  function sheetViewer(pages, start, heading) {
    let at = start;
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2 data-title></h2>
        ${pages.length > 1 ? `<button class="btn small" type="button" data-prev>← Previous sheet</button><button class="btn small" type="button" data-next>Next sheet →</button>` : ""}
        <button class="btn small primary" type="button" data-close>Back to ${esc(heading)}</button></div>
      <section class="sheet-preview-page ws-activity"></section>`;
    document.body.append(dialog);
    const show = () => {
      dialog.querySelector("[data-title]").textContent = `${at + 1} of ${pages.length}: ${pages[at].label}`;
      const page = dialog.querySelector(".sheet-preview-page");
      page.className = `sheet-preview-page ${sheetClass("ws-activity")}`;
      page.innerHTML = `<div class="ws-page">${pages[at].html()}</div>`;
      fitPages(page, sheetClass("ws-activity"));
      dialog.scrollTop = 0;
    };
    if (pages.length > 1) {
      dialog.querySelector("[data-prev]").onclick = () => { at = (at + pages.length - 1) % pages.length; show(); };
      dialog.querySelector("[data-next]").onclick = () => { at = (at + 1) % pages.length; show(); };
    }
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    show();
    dialog.showModal();
  }
  // others: the lessons around this one (the Library's results, in order), for Previous and Next
  function lessonDialog(l, cur = "", others = []) {
    l = viewOf(l, cur);
    const made = lessonPages(l, "", cur);
    const sheets = made.pupil;
    const at = others.findIndex(o => o.id === l.id);
    const prev = at > 0 ? others[at - 1] : null, next = at >= 0 && at < others.length - 1 ? others[at + 1] : null;
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview cal-dialog lesson-dialog";
    const strand = cur === "england" ? (enWork(l.id) || {}).strand || l.strand : l.strand;
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>📖 ${esc(l.title)}</h2>
        <button class="btn small" type="button" data-close>← Back to the Library</button></div>
      ${prev || next ? `<div class="lesson-nav">${prev ? `<button class="btn small" type="button" data-go="prev">← ${esc(viewOf(prev, cur).title)}</button>` : "<span></span>"}
        ${next ? `<button class="btn small" type="button" data-go="next">${esc(viewOf(next, cur).title)} →</button>` : ""}</div>` : ""}
      <section class="lesson-sheets">
        <h3>${sheets.length ? `The pupil's ${sheets.length === 1 ? "sheet" : `${sheets.length} sheets`}` : "No pupil sheet"}</h3>
        ${sheets.length ? `<p class="hint">Press a sheet to see it full size.</p><div class="sheet-thumbs">${sheets.map(thumbHTML).join("")}</div>`
          : `<p class="hint">This lesson's practice is online or with you. You can still print the lesson plan.</p>`}
        <div class="row"><button class="btn primary" type="button" data-print-top>🖨️ Print…</button>
          ${lessonOnline(l).length ? `<button class="btn" type="button" data-assign-top>📌 Assign the online work</button>` : ""}
          <button class="btn" type="button" data-paper-top>✍️ Record paper result</button></div>
      </section>
      <p class="lib-tags"><span class="lib-level lv-${lessonBand(l, cur)}">${esc(lessonLevel(l, cur))}</span><span class="lib-type">${esc(l.subject)}</span><span class="lib-type">${esc(strand)}</span><span class="lib-type">About 30 minutes</span>${l.england && cur !== "england" ? `<span class="lib-type lib-from-en">England</span>` : ""}</p>
      ${lessonBodyHTML(l, false, cur)}
      <div class="row end"><button class="btn small" type="button" data-print>🖨️ Print…</button>
        <button class="btn small" type="button" data-paper>Record paper result</button>
        ${lessonOnline(l).length ? `<button class="btn small primary" type="button" data-assign>📌 Assign the online work</button>` : ""}</div>`;
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.querySelector("[data-print]").onclick = dialog.querySelector("[data-print-top]").onclick = () => { dialog.close(); lessonPrintDialog(l, "", cur, made); };
    dialog.querySelectorAll("[data-thumb]").forEach(b => { b.onclick = () => sheetViewer(sheets, Number(b.dataset.thumb), "the lesson"); });
    dialog.querySelectorAll("[data-go]").forEach(b => { b.onclick = () => { dialog.close(); lessonDialog(b.dataset.go === "prev" ? prev : next, cur, others); }; });
    dialog.querySelector("[data-paper-top]").onclick = () => { dialog.close(); paperEvidenceDialog(l); };
    const assignTop = dialog.querySelector("[data-assign-top]");
    if (assignTop) assignTop.onclick = () => { dialog.close(); assignDialog({ title: l.title, ids: lessonOnline(l) }); };
    dialog.querySelector("[data-paper]").onclick = () => { dialog.close(); paperEvidenceDialog(l); };
    const assign = dialog.querySelector("[data-assign]");
    if (assign) assign.onclick = () => { dialog.close(); assignDialog({ title: l.title, ids: lessonOnline(l) }); };
    dialog.showModal();
  }
  async function paperEvidenceDialog(lesson, suggestedName = "") {
    if (!current) return showError(new Error("Choose a class first."));
    const classId = current.id;
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview cal-dialog lesson-dialog";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>Record paper work</h2><button class="btn small" type="button" data-close>Close</button></div>
      <p>Loading pupils…</p>`;
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.showModal();
    let roster;
    try { roster = await cloud.pupils(classId); }
    catch (err) { dialog.close(); return showError(err); }
    if (!dialog.open || !current || current.id !== classId) return;
    const printable = id => {
      if (isPaper(id)) return false;
      if (catalogueList(id)) return true;
      const act = window.PopActivities?.get(id);
      return !!act && !act.game;
    };
    const paperIds = [...new Set([...lessonPapers(lesson), ...lesson.use.filter(printable)])];
    const sheets = paperIds.map(id => ({ id, title: isPaper(id) ? PAPER[id].title : workTitle(id) }));
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>Record paper work</h2><button class="btn small" type="button" data-close>Close</button></div>
      <p><b>${esc(lesson.title)}</b></p><p class="hint">Record your judgement from the pupil's sheet and discussion. This appears alongside their progress, separately from online right-first-time scores.</p>
      <form id="paperEvidenceForm" class="paper-evidence-form">
        <label>Pupil <select name="pupil" required><option value="">Choose…</option>${roster.map(r => `<option value="${esc(r.name)}"${sameName(r.name, suggestedName) ? " selected" : ""}>${esc(r.name)}</option>`).join("")}</select></label>
        ${sheets.length ? `<label>Work marked <select name="sheet"><option value="">Lesson overall</option>${sheets.map(s => `<option value="${esc(s.id)}">${esc(s.title)}</option>`).join("")}</select></label>` : ""}
        <label>Overall judgement <select name="status" required><option value="">Choose…</option>
          <option value="secure">Secure in this lesson</option><option value="developing">Developing, with support</option>
          <option value="support">Needs more teaching or practice</option></select></label>
        <fieldset><legend>Success criteria seen in the work (optional)</legend>${lesson.criteria.slice(0, 12).map((criterion, i) => `<label class="check"><input type="checkbox" name="criterion" value="${i}"> ${esc(criterion)}</label>`).join("")}</fieldset>
        <label>What you saw and the next step (optional) <textarea name="note" rows="3" maxlength="1000"></textarea></label>
        <div class="row end"><button class="btn primary" type="submit">Save paper result</button></div></form>`;
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.querySelector("#paperEvidenceForm").onsubmit = async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const pupil = form.elements.pupil.value;
      const status = form.elements.status.value;
      const sheet = sheets.find(s => s.id === form.elements.sheet?.value) || null;
      if (!pupil || !status) return;
      const criteria = [...form.querySelectorAll('[name="criterion"]:checked')].map(el => lesson.criteria[Number(el.value)]).filter(Boolean);
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      try {
        await cloud.recordPaperEvidence(classId, pupil, lesson, sheet, status, criteria, form.elements.note.value);
        dialog.close();
        notice(`Saved ${pupil}'s paper result for ${lesson.title}.`);
        if (tab === "today" || tab === "pupils") draw();
      } catch (err) { button.disabled = false; dialogError(dialog, err); }
    };
  }
  // "I am learning to…" and the first "I can…", under a sheet's header, for the pupil to tick
  const pupilVoice = t => t.replace(/^We are learning/, "I am learning").replace(/\bour\b/g, "my").replace(/\bwe\b/g, "I").replace(/\bus\b/g, "me");
  const goalHTML = l => `<p class="ws-goal"><b>${esc(pupilVoice(l.intention))}</b><br><span>☐ ${esc(l.criteria[0])}</span></p>`;
  const withGoal = (html, goal) => (goal ? html.replace("</header>", `</header>${goal}`) : html);
  // A short code printed on a pupil's sheet and on its answers, so the two can be matched up later
  const sheetCode = () => `${todayKey().slice(2).replace(/-/g, "")}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  const withCode = (html, code) => (html ? html.replace("</header>", `</header><p class="ws-code">Sheet ${code}</p>`) : html);
  // The lesson plan, then a sheet for each piece of work it uses (games are online only)
  function lessonPrintDialog(l, who = "", cur = "", made = null) {
    l = viewOf(l, cur);
    const { pupil, adult } = made || lessonPages(l, who, cur);
    packDialog(l.title, pupil, adult, pupil.length ? "" : "This lesson's practice is online or with you, so there's no pupil worksheet to print. You can print the lesson plan.", who);
  }
  // Every page a lesson can print: the pupil's sheets, and the adult's (answers, words to say, the plan).
  // Each page is made once, so a sheet seen in the lesson's preview is the one that prints.
  function lessonPages(l, who = "", cur = "") {
    const A = window.PopActivities;
    const goal = goalHTML(l);
    const strand = cur === "england" ? (enWork(l.id) || {}).strand || l.strand : l.strand;
    const pupil = [], adult = [];
    lessonPapers(l).forEach(id => {
      let made = null;
      const pages = () => (made = made || PAPER[id].build(who));
      pupil.push({ label: PAPER[id].title, html: () => withGoal(pages().pupil, goal), checked: true });
      if (PAPER[id].build === undefined) return;
      adult.push({ label: `${PAPER[id].needsAdult ? "For you" : "Answers"}: ${PAPER[id].title}`, html: () => pages().answers || "", checked: PAPER[id].needsAdult, adult: true, has: () => Boolean(pages().answers) });
    });
    l.use.forEach(id => {
      if (isPaper(id)) return;
      if (catalogueList(id)) {
        adult.push({ label: `Words to say: ${workTitle(id)}`, html: () => worksheetSpec(who, { list: id, from: todayKey() }, "key").html, checked: false, adult: true });
        return pupil.push({ label: `Practice sheet: ${workTitle(id)}`, html: () => withGoal(worksheetSpec(who, { list: id, from: todayKey(), band: bandForLevel(l.level) }, "practice").html, goal), checked: true });
      }
      const act = A && A.get(id);
      if (!act || act.game) return;
      const qs = act.make();
      const level = cur === "england" ? (enWork(id) || {}).label || "" : l.level;
      let made = null;
      const pages = () => (made = made || activityPages(act, qs, level, who, Object.assign(sheetExtras(act), { goal })));
      pupil.push({ label: workTitle(id), html: () => pages().pupil, checked: true });
      adult.push({ label: `${heardOnly(act) ? "To read aloud" : "Answers"}: ${workTitle(id)}`, html: () => pages().answers, checked: heardOnly(act), adult: true });
    });
    adult.push({ label: "Lesson plan", adult: true, checked: !pupil.length,
      html: () => `${brandHead(l.title, `<b>${esc(lessonLevel(l, cur))}</b> · ${esc(l.subject)} · ${esc(strand)} · about 30 minutes${who ? ` · ${esc(who)}` : ""}`)}
      ${lessonBodyHTML(l, true, cur)}<p><b>Notes</b> (what went well, what to revisit):</p><div class="ws-comment"></div>` });
    // A page's html() is kept after its first call, so previews and the print match
    [...pupil, ...adult].forEach(pg => { const make = pg.html; let kept = null; pg.html = () => (kept = kept ?? make()); });
    return { pupil, adult };
  }
  // Preview sheets, choose which to print, and print them together: the pupil's sheets, then any
  // pages for the tutor (answers, lesson plan), each on its own page
  function packDialog(heading, pupilPages, adultPages = [], note = "", who = "") {
    // A page for the tutor only shows when there is one (a sheet with no right answers has no answers page)
    adultPages = adultPages.filter(pg => !pg.has || pg.has());
    const pages = pupilPages.concat(adultPages);
    const box = (pg, i) => `<label class="check"><input type="checkbox" data-page="${i}"${pg.checked ? " checked" : ""}> ${esc(pg.label)}</label>`;
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>🖨️ ${esc(heading)}</h2>
      ${hideLevelBox()}
      <button class="btn small" type="button" data-close>Close</button>
      <button class="btn small primary" type="button" data-print>Print / Save PDF</button></div>
      <div class="pack-choices">
        ${pupilPages.length ? `<div><b>For the pupil</b>${pupilPages.map((pg, i) => box(pg, i)).join("")}</div>` : ""}
        ${adultPages.length ? `<div><b>For you</b>${adultPages.map((pg, i) => box(pg, i + pupilPages.length)).join("")}</div>` : ""}
        ${note ? `<p class="hint">${esc(note)}</p>` : ""}
      </div>
      <p class="hint pack-how">Only the ticked sheets print, each on its own page, so there's no need to choose pages in the printer settings.</p>
      <nav class="pack-jump" aria-label="Go to a sheet in the preview"></nav>
      <section class="sheet-preview-page ws-activity"></section>`;
    document.body.append(dialog);
    const html = (all = false) => pages.filter((pg, i) => all || dialog.querySelector(`[data-page="${i}"]`).checked)
      .map(pg => `<div class="ws-page${pg.adult ? " ws-adult" : ""}">${pg.html()}</div>`).join("");
    const render = () => {
      const page = dialog.querySelector(".sheet-preview-page");
      const ticked = pages.map((pg, i) => ({ pg, i })).filter(({ i }) => dialog.querySelector(`[data-page="${i}"]`).checked);
      // In the preview each sheet has its name above it, and the buttons above jump straight to it
      page.innerHTML = ticked.length ? ticked.map(({ pg }, n) => `<p class="pack-cap" id="packSheet${n}">${n + 1}. ${esc(pg.label)}</p><div class="ws-page${pg.adult ? " ws-adult" : ""}">${pg.html()}</div>`).join("")
        : `<p class="hint">Tick something to print.</p>`;
      page.className = `sheet-preview-page ${sheetClass("ws-activity")}`;
      if (ticked.length) fitPages(page, sheetClass("ws-activity"));
      const jump = dialog.querySelector(".pack-jump");
      jump.innerHTML = ticked.length > 1 ? `<span>Go to:</span>${ticked.map(({ pg }, n) => `<button class="btn small" type="button" data-jump="${n}">${n + 1}. ${esc(pg.label)}</button>`).join("")}` : "";
      jump.querySelectorAll("[data-jump]").forEach(b => { b.onclick = () => dialog.querySelector(`#packSheet${b.dataset.jump}`).scrollIntoView({ behavior: "smooth", block: "start" }); });
      const go = dialog.querySelector("[data-print]");
      go.textContent = ticked.length ? `🖨️ Print ${ticked.length === 1 ? "1 page" : `${ticked.length} pages`}` : "Print";
      go.disabled = !ticked.length;
    };
    dialog.querySelectorAll("[data-page]").forEach(el => { el.onchange = render; });
    wireHideLevel(dialog, render);
    render();
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.querySelector("[data-print]").onclick = () => { const sheet = html(); dialog.close(); if (sheet) printSheet(sheetClass("ws-activity"), sheet, { title: heading, who, pages: html(true) }); };
    dialog.showModal();
  }

  // Assign one piece of work from the library to pupils in the chosen class, or to Everyone
  async function assignDialog(entry) {
    if (!current) return notice("Make a class first, in the Classes tab. Then you can assign work from the library.");
    let rows, roster;
    try { [rows, roster] = await Promise.all([cloud.assignments(current.id), cloud.pupils(current.id)]); } catch (err) { return showError(err); }
    const rowOf = who => rows.find(a => sameName(a.who, who));
    const names = [];
    roster.map(r => r.name).concat(rows.map(a => a.who)).forEach(n => {
      if (n && !sameName(n, "Everyone") && !names.some(m => sameName(m, n))) names.push(n);
    });
    names.sort((a, b) => a.localeCompare(b));
    const ids = entry.ids || [entry.id];
    const has = who => !!(rowOf(who) && ids.every(id => rowOf(who).lists.includes(id)));
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview cal-dialog assign-dialog";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>📌 Assign ${esc(entry.title)}</h2>
        <button class="btn small" type="button" data-close>Close</button></div>
      <p class="hint">Class: <b>${esc(current.name)}</b>${classes.length > 1 ? " (change it at the top of the page)" : ""}. Pupils see it the next time they open PopSpell.</p>
      ${entry.ids ? `<p class="hint">This puts the lesson's online work on their device: ${esc(entry.ids.map(workTitle).join(", "))}.</p>` : ""}
      <div class="assign-names">${["Everyone"].concat(names).map(n => `<label class="check"><input type="checkbox" value="${esc(n)}"${has(n) ? " checked disabled" : ""}>
        ${n === "Everyone" ? "<b>Everyone</b> in the class" : esc(n)}${has(n) ? ` <span class="hint">already set</span>` : ""}</label>`).join("")}</div>
      <label class="assign-new">Someone else <input type="text" maxlength="30" placeholder="Pupil's first name" data-new></label>
      <div class="row end"><button class="btn primary" type="button" data-go>Assign</button></div>`;
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.querySelector("[data-go]").onclick = async () => {
      const typed = dialog.querySelector("[data-new]").value.trim();
      const chosen = [...dialog.querySelectorAll("input[type=checkbox]:checked:not(:disabled)")].map(el => el.value);
      if (typed && !chosen.some(n => sameName(n, typed)) && !has(typed)) chosen.push(typed);
      if (!chosen.length) return dialog.querySelector("input[type=checkbox]:not(:disabled), [data-new]").focus();
      const go = dialog.querySelector("[data-go]");
      go.disabled = true;
      try {
        await Promise.all(chosen.map(who => {
          const row = rowOf(who);
          const lists = row ? row.lists : [];
          return cloud.saveAssignment(current.id, row ? row.who : who, lists.concat(ids.filter(id => !lists.includes(id))));
        }));
        dialog.close();
        const who = chosen.map(n => (sameName(n, "Everyone") ? "everyone in the class" : n));
        notice(`Assigned ${entry.title} to ${who.length > 1 ? `${who.slice(0, -1).join(", ")} and ${who[who.length - 1]}` : who[0]}.`);
      } catch (err) { go.disabled = false; dialogError(dialog, err); }
    };
    dialog.showModal();
  }

  // A paper version of an activity: fresh questions, then a page for the adult. Anything a pupil
  // would hear (listening, dictation, a story to listen to) goes on the adult's page to read aloud.
  const heardOnly = act => act.area === "listening" || String(act.id).startsWith("dictate:");
  // A CfE level ("First") or an England year ("Year 3", "Reception"), for a sheet's header
  const levelTag = level => (level ? `<span class="ws-level">&nbsp; <b>${esc(level)}${/^(Year|Reception|Not |Key )/.test(level) ? "" : " level"}</b></span>` : "");
  // Older pupils working at an earlier level can have it left off their own sheet. It's remembered on this device.
  const HIDE_LEVEL = "popspell-hide-level";
  const hideLevel = () => { try { return localStorage.getItem(HIDE_LEVEL) === "1"; } catch { return false; } };
  const hideLevelBox = () => `<label class="check"><input type="checkbox" data-hide-level${hideLevel() ? " checked" : ""}> Leave the level off the pupil's sheet</label>`;
  const sheetClass = base => `${base}${hideLevel() ? " ws-hide-level" : ""}`;
  const wireHideLevel = (dialog, render) => {
    const box = dialog.querySelector("[data-hide-level]");
    if (box) box.onchange = () => { try { localStorage.setItem(HIDE_LEVEL, box.checked ? "1" : "0"); } catch { /* fine */ } render(); };
  };

  // After the questions: a way to show thinking, a question in a new context, and (on the adult's page)
  // what to look for. Made once per sheet, so the pupil's page and the adult's page match.
  const lines = n => `<div class="ws-lines">${"<span></span>".repeat(n)}</div>`;
  const pickOne = a => a[Math.floor(Math.random() * a.length)];
  const between = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const numberLine = max => `<svg class="ws-numline" viewBox="0 0 1000 64" role="img" aria-label="A number line from 0 to ${max}">
    <line x1="20" x2="980" y1="30" y2="30" class="ws-nl"/>${Array.from({ length: max + 1 }, (_, n) => {
      const x = 20 + n * 960 / max;
      return `<line x1="${x}" x2="${x}" y1="22" y2="38" class="ws-nl"/><text x="${x}" y="60" text-anchor="middle" font-size="20">${n}</text>`;
    }).join("")}</svg>`;
  const tenFrame = () => `<svg class="ws-tenframe" viewBox="0 0 254 104" role="img" aria-label="A ten frame">${Array.from({ length: 10 },
    (_, i) => `<rect x="${2 + (i % 5) * 50}" y="${2 + Math.floor(i / 5) * 50}" width="50" height="50" class="ws-nl"/>`).join("")}</svg>`;
  // Two word problems: one that matches the sheet and one that doesn't, so the pupil has to choose
  const STORY_SUMS = { "n-add-10": ["add", 10], "n-sub-10": ["sub", 10], "n-bonds-10": ["bonds", 10], "n-add-20": ["add", 20], "n-sub-20": ["sub", 20], "n-bonds-20": ["bonds", 20] };
  function storyProblems(kind, max) {
    const name = pickOne(["Mia", "Sam", "Ali", "Zoe", "Finn", "Isla", "Ravi", "Leo"]);
    const add = () => { const a = between(2, max - 3), b = between(1, max - a); return [`${name} has ${a} shells and finds ${b} more. How many shells does ${name} have now?`, a + b]; };
    const sub = () => { const a = between(4, max), b = between(1, a - 1); return [`There are ${a} apples in a bowl. ${b} are eaten. How many are left?`, a - b]; };
    const bus = () => { const b = between(1, max - 1); return [`A minibus has ${max} seats. ${b} people are sitting down. How many seats are empty?`, max - b]; };
    const page = () => { const b = between(1, max - 1); return [`${name} needs ${max} stickers to fill a page and has ${b}. How many more stickers are needed?`, max - b]; };
    return kind === "bonds" ? [bus(), page()] : kind === "sub" ? [sub(), add()] : [add(), sub()];
  }
  // Another way to show it, for number work beyond adding and taking away
  const REPRESENT = [[/^n-tables|^n-multiples|^n-doubles/, "Choose one fact. Draw it as equal groups or as an array (rows and columns)."],
    [/^n-division/, "Choose one question. Draw it as sharing into equal groups."],
    [/^n-(place-value|hundreds|compare|round|big-add|x10|negative)/, "Choose one question. Show it on a number line, or draw it with hundreds, tens and ones."],
    [/^n-(fractions|equivalent|decimals|percent)/, "Choose one question. Show it with a drawing: a shape, a bar or a number line."],
    [/^n-(money)/, "Choose one question. Draw the coins you would use. Is there another way to make the same amount?"],
    [/^n-(time|durations)/, "Choose one question. Draw the clock, or show the time passing on a number line."],
    [/^n-(measure|units|area|estimate)/, "Choose one question. Explain how you worked it out, or how you could check it with real objects."],
    [/^n-(tally|bar|table|chance)/, "Choose one question. Write how you found the answer from the chart or table."],
    [/^m-/, "Choose one answer. Explain how you know, using the words faces, edges, corners, sides or angles."]];
  const OWN_SENTENCE = { "w-capitals": "with a person's name and a place in it, using capital letters", "w-end-marks": "that asks a question, with a question mark",
    "w-joining": "with two ideas joined by and, but or because", "w-past-ed": "about something you did yesterday, using a word ending in -ed" };
  function sheetExtras(act) {
    const id = String(act.id);
    const box = (title, body) => `<div class="ws-extra"><h2 class="ws-sub">${title}</h2>${body}</div>`;
    if (STORY_SUMS[id]) {
      const [kind, max] = STORY_SUMS[id];
      const probs = storyProblems(kind, max);
      return {
        pupil: box("Show your thinking", `<p>Choose one question. Show how you worked it out on the number line${max === 10 ? " or in the ten frame" : ""}.</p>${numberLine(max)}${max === 10 ? tenFrame() : ""}`)
          + box("Story problems", probs.map(([q], i) => `<p><b>${"AB"[i]}.</b> ${esc(q)} <span class="ws-blank"></span></p>`).join("")),
        answers: `<p><b>Story problems:</b> ${probs.map(([, a], i) => `${"AB"[i]}. ${a}`).join(" &nbsp; ")}. Ask: did you add or take away? How did you know?</p>`
      };
    }
    const rep = REPRESENT.find(([re]) => re.test(id));
    if (rep && id !== "n-mtc") return { pupil: box("Show your thinking", `<p>${rep[1]}</p><div class="ws-think"></div>`), answers: "" };
    if (OWN_SENTENCE[id] || /^eg-y/.test(id)) {
      return { pupil: box("Your turn", `<p>Write a sentence of your own ${OWN_SENTENCE[id] || "that uses what you practised on this sheet"}.</p>${handwritingRow("", ["blank"])}`),
        answers: `<p><b>Your turn:</b> look for the skill used correctly in the pupil's own sentence. That shows more than the questions above.</p>` };
    }
    if (act.passage && !String(act.id).startsWith("dictate:")) {
      const tell = act.listen ? "Tell your adult the story in your own words: the beginning, the middle and the end." : "Retell the story in three sentences: the beginning, the middle and the end.";
      return {
        pupil: box("Thinking about the story", `<p><b>A.</b> ${tell}</p>${act.listen ? "" : lines(3)}
          ${act.listen ? "" : `<p><b>B.</b> Choose one of your answers. Which words in the story helped you? Copy them.</p>${lines(1)}`}
          <p><b>${act.listen ? "B" : "C"}.</b> What do you think happens next? Why do you think that?</p>${act.listen ? "" : lines(2)}`),
        answers: `<p><b>Thinking about the story:</b> any answer that fits the story. A retelling should keep events in order; a prediction should give a reason from the story${act.listen ? " (these are spoken: jot down what the pupil says)" : ""}.</p>`
      };
    }
    return { pupil: "", answers: "" };
  }
  // On the adult's page: the mistake to look for, a question to ask, and where to go next
  const MISTAKES = [
    [/^n-add/, "Counting the first number again when counting on (4 + 3 = 6).", "Which number do you start from? Do you count it?"],
    [/^n-sub/, "Counting the starting number when counting back, or taking the smaller number from the larger whatever the order.", "Show me on the number line where you started and where you stopped."],
    [/^n-bonds/, "Off by one from counting on, or adding the two numbers instead of finding the missing part.", "How many more to make the total? How could you check?"],
    [/^n-doubles/, "Adding 2 instead of doubling (double 6 = 8).", "What does double mean? Show me with counters."],
    [/^n-tables|^n-multiples/, "Counting up from the start every time, or mixing up neighbouring facts (7 × 8 and 7 × 9).", "Which fact you know could help you with this one?"],
    [/^n-division/, "Treating division as taking away once, or dividing the smaller number by the larger.", "How many groups? How many in each group?"],
    [/^n-(place-value|hundreds)/, "Reading the digit, not its value (the 3 in 35 is worth 30), or missing a zero (305 written as 35).", "What is this digit worth?"],
    [/^n-compare/, "Comparing only the first digit, or mixing up the < and > signs.", "Which is bigger? How do you know?"],
    [/^n-money/, "Counting every coin as one, whatever its value, or mixing pounds and pence.", "How much is this coin worth?"],
    [/^n-durations/, "Treating time like ordinary numbers (1:50 and 20 minutes = 1:70).", "How many minutes in an hour? Count on to the next o'clock first."],
    [/^n-time/, "Mixing up the hour and minute hands, past and to, or times after 12:00 on a 24-hour clock.", "Which hand shows the hour? Where is it pointing?"],
    [/^n-(fractions|equivalent)/, "Thinking a bigger bottom number means a bigger fraction, or counting parts that aren't equal.", "Are the parts the same size? Which is bigger, a half or a quarter of the same cake?"],
    [/^n-round/, "Rounding a 5 down, or rounding the wrong digit.", "Which two tens (or hundreds) is it between? Which is it nearer?"],
    [/^n-estimate/, "Working it out exactly instead of estimating, or guesses that aren't sensible.", "Is your answer sensible? Round first."],
    [/^n-negative/, "Thinking −8 is more than −3.", "Which is colder, −8 °C or −3 °C?"],
    [/^n-x10/, "The \"add a zero\" rule, which breaks with decimals.", "What happens to each digit's value?"],
    [/^n-big-add/, "Not lining up the columns, or forgetting the carried digit.", "Which column is this digit in?"],
    [/^s-add-sub/, "Not lining up the decimal points (writing 8.6 under the 4 in 5.44), or forgetting to exchange.", "Where does the decimal point go? Can you check with an addition?"],
    [/^s-rounding/, "Looking at the wrong digit, or changing the digits after the rounded place into something other than zeros.", "Which digit decides it? What happens to the digits after it?"],
    [/^s-durations/, "Treating time like ordinary numbers (85 minutes as 0.85 hours, or 1 hour 85 minutes).", "How many minutes in an hour? Count on to the next o'clock first."],
    [/^s-special-numbers/, "Reading 6² as 6 × 2, or thinking 1 or every odd number is prime.", "What does the little 2 mean? How many factors does it have?"],
    [/^s-equations/, "Doing the operation instead of undoing it (adding when the equation adds).", "What has been done to the letter? How do you undo it?"],
    [/^s-shapes/, "Counting the faces you can see in a picture rather than all of them, or mixing up radius and diameter.", "How many faces are hidden at the back? Which line goes right across?"],
    [/^s-data/, "Reading a pie chart slice as a number of people without using the total, or dividing by the wrong count for the mean.", "What does the whole circle stand for? How many numbers are there?"],
    [/^n-decimals/, "Thinking a longer decimal is bigger (0.25 more than 0.3).", "How many tenths in each?"],
    [/^n-percent/, "Thinking per cent means out of 10, or always half.", "What is 100%? What is 10% of 100?"],
    [/^n-(measure|units)/, "Starting the ruler at 1, not 0, or mixing up units (cm and mm).", "Where does the ruler start? Which unit is it in?"],
    [/^n-area/, "Counting the edge (perimeter) instead of the squares inside.", "What are you counting: the edge, or the space inside?"],
    [/^n-(tally|bar|table)/, "Misreading the scale, or counting a tally gate of 5 as 4.", "What does each mark or square stand for?"],
    [/^n-chance/, "Thinking unlikely means impossible, or that what happened last time changes what happens next.", "Could it happen? How likely is it?"],
    [/^m-shapes/, "Thinking a turned square isn't a square, or mixing up faces, edges and corners.", "What stays the same when it's turned over?"],
    [/^m-angles/, "Judging an angle by how long its lines are.", "How far does it turn?"],
    [/^n-mtc/, "Facts the pupil has to count up to are slow, even when right.", "Note which facts took too long, not just which were wrong."],
    [/^l-/, "Saying letter names instead of sounds, or guessing from the picture.", "Say it slowly. What sound do you hear?"],
    [/^dictate:/, "Missing a sound, or the right sound with the wrong letters.", "Say the word slowly. Which sound is missing?"],
    [/^(w-|eg-)/, "Following the pattern on the sheet without being able to use it in their own writing.", "Why did you choose that? Look at their own sentence at the end."],
    [/^r-|^d-|^story/, "Answering from memory or a picture, not from the text.", "Where in the story does it say that? Show me."]];
  const nextLesson = lesson => {
    const L = window.PopLessons;
    // (England's key stage 4 lessons follow on from each other, not from its primary ones)
    const ks4 = x => x.england && x.level === "Fourth";
    const same = lesson && L ? L.all().filter(x => x.subject === lesson.subject && x.strand === lesson.strand && !!x.england === !!lesson.england && ks4(x) === ks4(lesson)) : [];
    return lesson ? same[same.indexOf(lesson) + 1] || null : null;
  };
  // The same "after marking" section for a bespoke sheet, from its lesson's understanding check
  const afterMarkingHTML = l => (!l || !l.understand ? "" : `<div class="ws-diag"><h2 class="ws-sub">After marking</h2>
    <p><b>Ask:</b> “${esc(l.understand)}”</p><p><b>Look for:</b> ${esc(l.lookFor)}</p>
    <p><b>Talk:</b> ask the pupil to explain one answer or choice to you, as if they were teaching it.</p>
    <p><b>Ready lesson:</b> ${esc(l.title)}${nextLesson(l) ? ` &nbsp; <b>If secure, next:</b> ${esc(nextLesson(l).title)}` : ""}</p></div>`);
  function diagnosisHTML(act) {
    const id = String(act.id);
    const m = MISTAKES.find(([re]) => re.test(id)) || (act.passage ? MISTAKES[MISTAKES.length - 1] : null);
    const L = window.PopLessons;
    const lesson = L && L.forWork(id)[0];
    const next = nextLesson(lesson);
    if (!m && !lesson && !act.passage) return "";
    return `<div class="ws-diag"><h2 class="ws-sub">After marking</h2>
      ${m ? `<p><b>Look for:</b> ${esc(m[1])}</p><p><b>Ask:</b> “${esc(m[2])}”</p>` : ""}
      <p><b>Talk:</b> ask the pupil to explain one answer to you, as if they were teaching it.</p>
      ${lesson ? `<p><b>Ready lesson:</b> ${esc(lesson.title)}${next ? ` &nbsp; <b>If secure, next:</b> ${esc(next.title)}` : ""}</p>` : ""}</div>`;
  }

  // The pupil's sheet: the questions and room to answer them, nothing for the adult
  function activitySheetHTML(act, qs, level = act.level, who = "", extra = "") {
    const heard = heardOnly(act);
    const question = (q, i) => {
      const answer = q.kind === "dictation" ? handwritingRow("", ["blank"]) + handwritingRow("", ["blank"])
        : q.kind === "choice" ? `<div class="ws-options">${q.options.map(o => `<span><i></i>${esc(o)}</span>`).join("")}</div>`
          : `<div class="ws-answer"><span class="ws-blank"></span></div>`;
      const prompt = heard ? q.prompt.replace(/this word/, "the word you hear") : q.prompt;
      return `<div class="ws-q"><p><b>${i + 1}.</b> ${esc(prompt)}</p>${q.html || ""}${answer}</div>`;
    };
    const story = act.passage && !act.listen ? `<div class="ws-passage"><h2>${esc(act.passage.title)}</h2><p>${esc(act.passage.text)}</p></div>` : "";
    // Short questions (most maths) sit in two columns, so a sheet fits one page
    const short = !act.passage && qs.every(q => q.kind !== "dictation" && String(q.prompt || "").length <= 60
      && (!q.options || q.options.every(o => String(o).length <= 24)));
    return `${dotPattern}${sheetHead(act.title, who, levelTag(level) + (englandOnly(act.id) ? EN_TAG : ""))}
      <p>${qs.some(q => q.kind === "dictation") ? "Your adult reads each sentence to you. Listen, then write it." :
        heard ? "Your adult reads each one to you. Listen, then answer." : act.passage ? "Read the story. Then answer the questions." : "Answer each question."}</p>
      ${story}
      <div class="ws-qs${short ? " ws-cols" : ""}"${act.passage || qs.some(q => q.kind === "dictation") ? ` data-cols="no"` : ""}>${qs.map(question).join("")}</div>${extra}`;
  }
  // The adult's sheet: the answers, and for listening work and dictation what to read aloud
  function answersSheetHTML(act, qs, level = act.level, who = "", extra = "") {
    const heard = heardOnly(act);
    const spoken = q => (q.say && (q.say.word || q.say.text)) || "";
    const keyLine = q => [heard && spoken(q) ? `<b>Say:</b> “${esc(spoken(q))}”` : "",
      q.kind === "dictation" ? "" : `<b>${esc(q.answer)}</b>${q.explain ? ` · ${esc(q.explain)}` : ""}`].filter(Boolean).join("<br>");
    const story = act.listen && act.passage ? `<p>Read this story aloud, then read each question.</p><div class="ws-passage"><h2>${esc(act.passage.title)}</h2><p>${esc(act.passage.text)}</p></div>` : "";
    return `${brandHead(`${heard ? "For the adult" : "Answers"}: ${act.title}`, `${heard ? "Read aloud from this sheet. The answers are below." : "For the adult, not the pupil."}${who ? ` &nbsp; ${esc(who)}` : ""}${levelTag(level)}${englandOnly(act.id) ? EN_TAG : ""}`)}
      ${story}<ol class="ws-answers">${qs.map(q => `<li>${keyLine(q)}</li>`).join("")}</ol>${extra}${diagnosisHTML(act)}`;
  }
  // Both, as print pages. The answers match the questions the pupil's sheet keeps once it's fitted to the page.
  function activityPages(act, qs, level, who = "", extras = sheetExtras(act)) {
    const code = extras.code = extras.code || sheetCode();
    const pupil = ageLook(withCode(withGoal(activitySheetHTML(act, qs, level, who, extras.pupil), extras.goal), code), bandForLevel(level || act.level));
    const kept = keptQuestions(pupil);
    return { pupil, answers: withCode(answersSheetHTML(act, qs.slice(0, kept || qs.length), level, who, extras.answers), code) };
  }

  function previewActivitySheet(id, level) {
    const act = window.PopActivities && window.PopActivities.get(id);
    if (!act) return showError(new Error("That work has no paper version."));
    let qs = act.make(), extras = sheetExtras(act);
    const heard = heardOnly(act);
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>Worksheet preview</h2>
      <label class="check"><input type="checkbox" data-answers${heard ? " checked disabled" : ""}> ${heard ? "A page for you to read aloud from (needed)" : "Also print the answers, on a separate page for you"}</label>
      ${hideLevelBox()}
      ${act.passage ? "" : `<button class="btn small" type="button" data-new>🔀 New questions</button>`}
      <button class="btn small" type="button" data-close>Close</button>
      <button class="btn small primary" type="button" data-print>Print / Save PDF</button></div>
      <section class="sheet-preview-page ws-activity"></section>`;
    document.body.append(dialog);
    const html = (all = false) => {
      const p = activityPages(act, qs, level || act.level, "", extras);
      return `<div class="ws-page">${p.pupil}</div>${all || dialog.querySelector("[data-answers]").checked ? `<div class="ws-page ws-adult">${p.answers}</div>` : ""}`;
    };
    const render = () => { const page = dialog.querySelector(".sheet-preview-page"); page.className = `sheet-preview-page ${sheetClass("ws-activity")}`;
      page.innerHTML = html(); fitPages(page, sheetClass("ws-activity")); };
    dialog.querySelector("[data-answers]").onchange = render;
    wireHideLevel(dialog, render);
    const fresh = dialog.querySelector("[data-new]");
    if (fresh) fresh.onclick = () => { qs = act.make(); extras = sheetExtras(act); render(); };
    render();
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.querySelector("[data-print]").onclick = () => { const sheet = html(); dialog.close(); printSheet(sheetClass("ws-activity"), sheet, { title: act.title, pages: html(true) }); };
    dialog.showModal();
  }

  // Searching the work to set: every word typed has to start a word in the title or its group, in
  // any order, so "ee" finds the ee list but not "week"
  const workMatches = (query, items) => {
    const dash = t => t.toLowerCase().replace(/[‐-―]/g, "-");
    const words = dash(String(query || "")).split(/\s+/).filter(Boolean);
    return words.length ? items.filter(it => {
      const have = dash(`${it.title} ${it.group}`).split(/[\s(),:;·.!?'"“”‘’/]+/).filter(Boolean);
      return words.every(w => have.some(h => h.startsWith(w)));
    }) : items;
  };
  let assignFor = "";   // a pupil to tick when the Assign tab opens (from their card on the Pupils tab)

  // Two steps: choose the work, tick who it's for. Below, what each pupil has now.
  async function drawAssign(body) {
    body.innerHTML = `<div class="empty">Loading…</div>`;
    let rows, roster;
    try { [rows, roster] = await Promise.all([cloud.assignments(current.id), cloud.pupils(current.id)]); } catch (err) { return showError(err); }
    if (tab !== "assign" || !body.isConnected) return;
    roster.forEach(r => {
      if (!rows.some(a => sameName(a.who, r.name))) rows.push({ key: r.key, who: r.name, lists: [], plans: [] });
    });
    if (!rows.some(a => a.key === "everyone" || sameName(a.who, "Everyone"))) rows.push({ key: "everyone", who: "Everyone", lists: [], plans: [] });
    rows.sort((a, b) => (a.key === "everyone" ? -1 : b.key === "everyone" ? 1 : a.who.localeCompare(b.who)));
    const pupilsOnly = rows.filter(a => a.key !== "everyone");
    const items = catalogueItems();
    const preselect = assignFor;
    assignFor = "";
    body.innerHTML = `
      <section class="pcard assign-panel" aria-labelledby="setWorkHead">
        <h2 class="t-h2" id="setWorkHead">Set work for ${esc(current.name)}</h2>
        <div class="assign-step">
          <p class="assign-num"><b>1</b> Choose the work</p>
          <input type="search" id="workSearch" aria-label="Search for work" placeholder="Search, e.g. ai, a-e, fractions, dictation">
          <select id="workPick" aria-label="Work to set">${catalogueOptions(items)}</select>
          <p class="hint" id="workCount" aria-live="polite"></p>
          <details class="assign-own"><summary>Or use your own words from Make a list</summary>
            <input type="text" id="workLink" aria-label="Paste a Make a list link" placeholder="Paste the link from Make a list"></details>
        </div>
        <div class="assign-step">
          <p class="assign-num"><b>2</b> Who is it for?</p>
          <div class="assign-names">${rows.map(a => `<label class="check"><input type="checkbox" value="${esc(a.who)}"${preselect && sameName(preselect, a.who) ? " checked" : ""}>
            ${a.key === "everyone" ? "<b>Everyone</b> in the class" : esc(a.who)}</label>`).join("")}</div>
          ${pupilsOnly.length ? "" : `<p class="hint">No pupils yet. Set work for Everyone, or add pupils on the <button type="button" class="linklike" data-go-tab="pupils">Pupils</button> page.</p>`}
        </div>
        <div class="row">
          <button class="btn primary" type="button" id="assignGo" disabled>Assign</button>
          <a class="btn" id="assignTest" target="_blank" rel="noopener" hidden>▶ Try it first (nothing is saved)</a>
        </div>
        <p class="hint" id="assignHint">Pupils see it the next time they open PopSpell.</p>
      </section>
      <h2 class="t-h2">Work set now</h2>
      <div class="t-scroll"><table class="t-table assign-table">
        <thead><tr><th>Pupil</th><th>Work</th></tr></thead>
        <tbody>${rows.map((a, i) => `
          <tr>
            <td class="who">${a.key === "everyone" ? "<b>Everyone</b>" : esc(a.who)}</td>
            <td><div class="chips">${a.lists.map((l, j) => `<span class="t-chip">${esc(listTitle(l))}<button type="button" title="Remove" aria-label="Remove ${esc(listTitle(l))} from ${esc(a.who)}" data-row="${i}" data-remove="${j}">×</button></span>`).join("") || `<span class="hint">Nothing set</span>`}</div></td>
          </tr>`).join("")}</tbody>
      </table></div>`;
    const search = $("#workSearch"), pick = $("#workPick"), link = $("#workLink"), go = $("#assignGo"), test = $("#assignTest");
    const chosenWork = () => { const pasted = link.value.trim(); return pasted ? (pasted.includes("#/") ? pasted.slice(pasted.indexOf("#/")) : pasted) : pick.value; };
    const chosenWho = () => [...body.querySelectorAll(".assign-names input:checked")].map(el => el.value);
    const update = () => {
      const work = chosenWork();
      const href = work ? previewHref(work) : "";
      test.hidden = !href;
      if (href) test.href = href;
      go.disabled = !work || !chosenWho().length;
      $("#assignHint").textContent = !work ? "Choose the work first." : !chosenWho().length ? "Now tick who it's for." : "Pupils see it the next time they open PopSpell.";
    };
    search.oninput = () => {
      const found = workMatches(search.value, items);
      const keep = pick.value;
      pick.innerHTML = catalogueOptions(found, found.length ? `Choose from ${plural(found.length, "match", "matches")}…` : "Nothing matches that search");
      if (found.some(it => it.id === keep)) pick.value = keep;
      else if (found.length === 1) pick.value = found[0].id;
      $("#workCount").textContent = search.value.trim() ? `${plural(found.length, "match", "matches")}` : "";
      update();
    };
    pick.onchange = () => { if (pick.value) link.value = ""; update(); };
    link.oninput = update;
    body.querySelectorAll(".assign-names input").forEach(box => { box.onchange = update; });
    body.querySelectorAll("[data-go-tab]").forEach(b => { b.onclick = () => { tab = b.dataset.goTab; draw(); }; });
    update();
    go.onclick = async () => {
      const work = chosenWork(), who = chosenWho();
      if (!work || !who.length) return;
      go.disabled = true;
      try {
        await Promise.all(who.map(name => {
          const row = rows.find(a => sameName(a.who, name)) || { who: name, lists: [] };
          return row.lists.includes(work) ? null : cloud.saveAssignment(current.id, row.key === "everyone" ? "Everyone" : row.who, row.lists.concat(work));
        }));
        const names = who.map(n => (sameName(n, "Everyone") ? "everyone in the class" : n));
        await drawAssign(body);
        notice(`✓ Assigned ${listTitle(work)} to ${names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0]}.`, "ok");
      } catch (err) { go.disabled = false; showError(err); }
    };
    body.querySelectorAll("[data-remove]").forEach(b => {
      b.onclick = async () => {
        const a = rows[b.dataset.row];
        b.disabled = true;
        try { await cloud.saveAssignment(current.id, a.key === "everyone" ? "Everyone" : a.who, a.lists.filter((_, j) => j !== Number(b.dataset.remove))); drawAssign(body); }
        catch (err) { b.disabled = false; showError(err); }
      };
    });
  }

  /* ---------- Class: one page with each pupil, their work and what they did ---------- */

  // Each pupil's card: the work set, a button to open it for them in a new tab on this device,
  // and their recent results, each opening to show every word.
  const STEPS_KEY = "popspell-class-steps-hidden";
  // Coming back from a pupil's tab shows their new results without pressing anything
  let classShownAt = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || tab !== "class" || !current || document.querySelector("dialog[open]")) return;
    const body = document.getElementById("tBody");
    if (body && Date.now() - classShownAt > 5000) drawClass(body);
  });
  async function drawClass(body) {
    body.innerHTML = `<div class="empty">Loading…</div>`;
    const classId = current.id;
    let rows, roster, sessions;
    // A year of work, for each pupil's next steps; the cards show the last 90 days
    let paper = [], older = [];
    try { [rows, roster, older, paper] = await Promise.all([cloud.assignments(classId), cloud.pupils(classId), cloud.sessions(classId, 365),
      cloud.paperEvidence(classId, 365).catch(() => [])]); }
    catch (err) { return showError(err); }
    sessions = older.filter(s => s.at >= Date.now() - 90 * 86400000);
    if (tab !== "class" || !current || current.id !== classId || !body.isConnected) return;
    classShownAt = Date.now();
    const today = todayKey();
    const workOf = name => {
      const row = rows.find(a => a.key !== "everyone" && sameName(a.who, name));
      const dated = (row?.plans || []).filter(p => p.from <= today && today <= p.until).map(p => p.list);
      return { row, lists: row ? row.lists : [], dated: dated.filter(l => !(row?.lists || []).includes(l)) };
    };
    const everyone = rows.find(a => a.key === "everyone");
    // Pupils on the roster, plus anyone who has sent work or been set work under another spelling
    const names = roster.map(r => r.name);
    rows.filter(a => a.key !== "everyone").forEach(a => { if (!names.some(n => sameName(n, a.who))) names.push(a.who); });
    sessions.forEach(s => { if (s.pupil && !names.some(n => sameName(n, s.pupil))) names.push(String(s.pupil).trim()); });
    names.sort((a, b) => a.localeCompare(b));
    const resultsOf = name => sessions.filter(s => sameName(s.pupil, name)).sort((a, b) => b.at - a.at);
    const hasWork = name => { const w = workOf(name); return w.lists.length + w.dated.length > 0 || !!(everyone && (everyone.lists || []).length); };
    const openHref = name => `${location.pathname}#/join/${encodeURIComponent(classId)}?pupil=${encodeURIComponent(name)}${hasWork(name) ? "&start=1" : ""}`;
    const when = ms => new Date(ms).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
    const score = s => {
      const ws = s.words || [];
      const right = ws.filter(w => w.correct).length, first = ws.filter(w => w.correct && w.triesUsed === 1).length;
      return `${right}/${ws.length} right · ${first} first time${s.finished === false ? " · stopped early" : ""}`;
    };
    const wordLine = w => {
      const how = !w.correct ? `<span class="res-miss">✗ not got</span>` : w.triesUsed === 1 ? `<span class="res-ok">✓ first go</span>` : `<span class="res-help">✓ after ${w.triesUsed || 2} tries</span>`;
      const tried = (w.wrong || []).filter(Boolean);
      return `<tr><td><b>${esc(w.word || "")}</b>${w.sounds ? `<br><span class="meta">${esc(w.sounds)}</span>` : ""}</td><td>${how}</td>
        <td>${tried.length ? esc(tried.join(", ")) : "—"}</td><td>${(w.missed || []).length ? esc(w.missed.join(", ")) : "—"}</td></tr>`;
    };
    // The four steps of a lesson, ticked off as they happen, until the teacher hides them
    let stepsHidden = false;
    try { stepsHidden = localStorage.getItem(STEPS_KEY) === "1"; } catch { /* shown */ }
    const stepDone = [names.length > 0, names.some(hasWork), sessions.length > 0, false];
    const stepsCard = `<section class="pcard class-steps" aria-labelledby="classStepsHead">
        <div class="class-steps-head"><h2 class="t-h2" id="classStepsHead">A lesson in four steps</h2>
          <button class="btn small" type="button" id="hideSteps">Hide these steps</button></div>
        <ol>${[
          ["Add your pupils", "Type a first name below and press <b>Add pupil</b>."],
          ["Choose the work", "Press a lesson under <b>Next up</b> on a pupil's card: it sets the online work and prints the sheets for their next maths or English lesson. For spelling, <b>🧭 Plan next lesson</b> sets a list and prints a practice sheet on the same sounds."],
          ["Start the lesson", "Press <b>▶ Start lesson</b>. A new tab opens with only that child's work. The other child does the sheet, then they swap. <b>⏱ Lesson timer</b> tells you when. Finished early? <b>🎮 Fill time</b> opens a game that suits them."],
          ["Write it up", "Afterwards, press <b>📝 Lesson summary</b>. Check the notes and practice, then <b>📨 Send to family</b>: they go on the child's parent page and into an email ready for you to send."]
        ].map(([head, text], i) => `<li class="${stepDone[i] ? "done" : ""}"><b>${stepDone[i] ? "✓ " : ""}${head}.</b> ${text}</li>`).join("")}</ol>
        <p class="hint">At home, pupils go to popspell.com, type the class code <b class="t-code-inline">${esc(classId)}</b> and their first name. <a href="quick-guide.html" target="_blank" rel="noopener">Printable quick guide</a></p>
      </section>`;
    const chip = (name, l, removable) => `<span class="t-chip">${esc(listTitle(l))}${removable ? `<button type="button" title="Remove" aria-label="Remove ${esc(listTitle(l))} from ${esc(name)}" data-unset="${esc(name)}" data-list="${esc(l)}">×</button>` : ""}</span>`;
    body.innerHTML = `${stepsHidden ? "" : stepsCard}
      <section class="pcard class-intro">
        ${stepsHidden ? "" : `<p><b>Class link</b> for another device, or to send home:</p>`}<p${stepsHidden ? "" : " hidden"}><b>How pupils get their work:</b> on this computer, press <b>▶ Start lesson</b> on a pupil's card and a new tab opens straight on their first piece of work. On another device, they go to popspell.com, type the class code <b class="t-code-inline">${esc(classId)}</b> and their first name.</p>
        <div class="add-row"><input type="text" readonly value="${esc(joinLink(classId))}" class="t-link" aria-label="Class link">
          <button class="btn small" type="button" id="copyClassLink">📋 Copy class link</button>
          <button class="btn small" type="button" id="lessonTimer">⏱ Lesson timer</button>
          ${stepsHidden ? `<button class="btn small" type="button" id="showSteps">Show the lesson steps</button>` : ""}</div>
      </section>
      ${everyone && (everyone.lists || []).length ? `<p class="hint">Set for <b>everyone</b> in the class: ${everyone.lists.map(l => chip("Everyone", l, true)).join(" ")}</p>` : ""}
      <form class="add-row" id="classAddPupil"><input type="text" id="classNewName" maxlength="40" aria-label="New pupil's first name" placeholder="Add a pupil: first name (and initial)" required>
        <button class="btn" type="submit">Add pupil</button></form>
      ${names.length ? `<div class="class-cards">${names.map(name => {
        const w = workOf(name), done = resultsOf(name), onRoster = roster.some(r => sameName(r.name, name));
        return `<article class="pcard class-card">
          <div class="class-card-head"><h2>${esc(name)}</h2>
            <a class="btn small primary" href="${esc(openHref(name))}" target="_blank" rel="noopener" aria-label="${hasWork(name) ? "Start lesson for" : "Open the pupil screen for"} ${esc(name)}" title="Opens a new tab with ${esc(name)}'s work, without your teacher menu">▶ ${hasWork(name) ? "Start lesson" : "Open pupil screen"}</a>
            <button class="btn small" type="button" data-fill-time="${esc(name)}" title="Finished early? Choose a game that suits ${esc(name)}">🎮 Fill time</button></div>
          <h3 class="class-sub">Work set</h3>
          <div class="chips">${w.lists.map(l => chip(name, l, true)).join("")}${w.dated.map(l => chip(name, l, false)).join("")}
            ${!w.lists.length && !w.dated.length ? `<span class="hint">Nothing set yet${everyone && everyone.lists.length ? " (they still see the class's work)" : ""}.</span>` : ""}</div>
          <div class="row"><button class="btn small primary" type="button" data-plan-lesson="${esc(name)}" title="Set the online work and print a practice sheet on the same sounds">🧭 Plan next lesson</button>
            <button class="btn small" type="button" data-add-work="${esc(name)}" title="Add any piece of online work from the Library">＋ Add work</button>
            <button class="btn small" type="button" data-lesson-summary="${esc(name)}" title="After the lesson: notes and practice for the family, kept in your Diary too">📝 Lesson summary</button>
            ${(() => { const l = w.lists.concat(w.dated).find(id => catalogueList(id)); return l ? `<button class="btn small" type="button" data-mark-sheet="${esc(name)}" data-list="${esc(l)}" title="Enter how ${esc(name)} did on the paper sheet for ${esc(listTitle(l))}">✍️ Mark the sheet</button>` : ""; })()}</div>
          ${nextUpHTML(name, roster.find(r => sameName(r.name, name)), older, paper)}
          <h3 class="class-sub">What they did</h3>
          ${done.length ? `<div class="class-results">${done.slice(0, 6).map(s => `<details class="class-result">
              <summary><span>${esc(when(s.at))}</span> <b>${esc(s.list || listTitle(s.listId))}</b> <span class="meta">${esc(score(s))}</span></summary>
              <div class="t-scroll"><table class="t-table res-table"><thead><tr><th>Word</th><th>How it went</th><th>What they tried</th><th>Sounds missed</th></tr></thead>
                <tbody>${(s.words || []).map(wordLine).join("")}</tbody></table></div>
            </details>`).join("")}</div>
            ${done.length > 6 ? `<p class="hint">${done.length - 6} older result${done.length === 7 ? "" : "s"} from the last 90 days are on the <button type="button" class="linklike" data-go-tab="pupils">Pupils</button> page.</p>` : ""}`
          : `<p class="hint">No work saved yet in the last 90 days.</p>`}
          ${onRoster ? `<p class="class-links">Reports: <button type="button" class="linklike" data-term-report="${esc(name)}">📅 End-of-term report</button> ·
            <button type="button" class="linklike" data-pupil-page="${esc(name)}">📄 Progress, PIN and parent page</button></p>` : ""}
          ${onRoster ? "" : `<p class="hint">Not on the class list yet. <button type="button" class="linklike" data-roster-add="${esc(name)}">Add ${esc(name)}</button></p>`}
        </article>`;
      }).join("")}</div>` : `<div class="empty">No pupils yet. Add the first one above.</div>`}`;

    $("#lessonTimer").onclick = () => lessonTimerDialog(names);
    const setSteps = hidden => { try { localStorage.setItem(STEPS_KEY, hidden ? "1" : "0"); } catch { /* not remembered */ } drawClass(body); };
    if ($("#hideSteps")) $("#hideSteps").onclick = () => setSteps(true);
    if ($("#showSteps")) $("#showSteps").onclick = () => setSteps(false);
    $("#copyClassLink").onclick = async e => {
      try { await navigator.clipboard.writeText(joinLink(classId)); e.target.textContent = "✓ Copied"; } catch { body.querySelector(".t-link").select(); }
    };
    const addPupil = async name => {
      name = String(name || "").replace(/[^\p{L}\p{N}' .-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 40);
      if (!name) return;
      if (roster.some(r => sameName(r.name, name))) return notice(`${name} is already in ${current.name}.`);
      await cloud.savePupil(classId, { name, parentEmail: "" });
    };
    $("#classAddPupil").onsubmit = async e => {
      e.preventDefault();
      const button = e.currentTarget.querySelector("button");
      button.disabled = true;
      try { await addPupil($("#classNewName").value); drawClass(body); } catch (err) { button.disabled = false; showError(err); }
    };
    body.querySelectorAll("[data-roster-add]").forEach(b => { b.onclick = async () => {
      b.disabled = true;
      try { await addPupil(b.dataset.rosterAdd); drawClass(body); } catch (err) { b.disabled = false; showError(err); }
    }; });
    body.querySelectorAll("[data-go-tab]").forEach(b => { b.onclick = () => { tab = b.dataset.goTab; draw(); }; });
    body.querySelectorAll("[data-unset]").forEach(b => { b.onclick = async () => {
      const name = b.dataset.unset;
      const row = sameName(name, "Everyone") ? everyone : workOf(name).row;
      if (!row) return;
      b.disabled = true;
      try { await cloud.saveAssignment(classId, sameName(name, "Everyone") ? "Everyone" : row.who, row.lists.filter(l => l !== b.dataset.list)); drawClass(body); }
      catch (err) { b.disabled = false; showError(err); }
    }; });
    body.querySelectorAll("[data-add-work]").forEach(b => { b.onclick = () => addWorkDialog(b.dataset.addWork, workOf(b.dataset.addWork).row, () => drawClass(body)); });
    body.querySelectorAll("[data-mark-sheet]").forEach(b => { b.onclick = () => { marking = { who: b.dataset.markSheet, list: b.dataset.list, back: "class" }; tab = "plans"; draw(); }; });
    body.querySelectorAll("[data-term-report]").forEach(b => { b.onclick = () => parentsNight([roster.find(r => sameName(r.name, b.dataset.termReport))]); });
    body.querySelectorAll("[data-pupil-page]").forEach(b => { b.onclick = () => {
      const r = roster.find(x => sameName(x.name, b.dataset.pupilPage));
      if (r) openRoster.add(r.key);
      pupilsView = "roster"; tab = "pupils"; draw();
      setTimeout(() => { const card = r && document.querySelector(`[data-roster="${CSS.escape(r.key)}"]`); if (card) card.scrollIntoView({ block: "start" }); }, 600);
    }; });
    body.querySelectorAll("[data-lesson-summary]").forEach(b => { b.onclick = () => {
      const name = b.dataset.lessonSummary;
      lessonSummaryDialog(name, resultsOf(name), null, roster.find(r => sameName(r.name, name)));
    }; });
    body.querySelectorAll("[data-fill-time]").forEach(b => { b.onclick = () => {
      const name = b.dataset.fillTime, w = workOf(name);
      fillTimeDialog(name, classId, w.row, resultsOf(name), w.lists.concat(w.dated), roster.find(r => sameName(r.name, name)));
    }; });
    body.querySelectorAll("[data-next-step]").forEach(b => { b.onclick = () => {
      const name = b.dataset.nextStep, subject = b.dataset.subject, pupil = roster.find(r => sameName(r.name, name));
      const n = nextUp(name, pupil, subject, older, paper);
      if (n && n.lesson) nextStepDialog(name, pupil, subject, n, workOf(name).row, () => drawClass(body));
    }; });
    body.querySelectorAll("[data-plan-lesson]").forEach(b => { b.onclick = () => {
      const name = b.dataset.planLesson;
      planLessonDialog(name, workOf(name).row, resultsOf(name), () => drawClass(body), roster.find(r => sameName(r.name, name)));
    }; });
  }

  // A short note about today's lesson for one child: drafted from what they did online, edited by the teacher,
  // saved to the Diary (which the end-of-term report can include) and, with "Send to family", put on the
  // child's parent page with the practice for home and handed to the teacher's own email app to send.
  function lessonSummaryDialog(name, results, done, r) {
    const since = Date.now() - 20 * 3600000;
    let recent = results.filter(s => s.at >= since && !s.source);
    const fromToday = recent.length > 0;
    if (!recent.length) recent = results.filter(s => s.at >= Date.now() - 14 * 86400000 && !s.source).slice(0, 1);
    const first = String(name).split(/\s+/)[0];
    const lines = recent.slice().reverse().map(s => {
      const pct = firstPct(s);
      return `${first} practised ${s.list || listTitle(s.listId)} online${pct == null ? "" : `: ${(s.words || []).filter(w => w.correct && w.triesUsed === 1).length} of ${(s.words || []).length} right first time`}${s.finished === false ? " (stopped early)" : ""}.`;
    });
    const missed = missedFrom(recent, 1);
    const sounds = [...new Set(missed.flatMap(m => m.sounds))].slice(0, 4);
    const latest = recent.find(s => catalogueList(s.listId));
    const suggestion = latest ? suggestFor(latest, null).text.replace(/\s—\s.*$/, "") : "";
    const draftLast = [...lines, ...(missed.length ? [`Words to go over: ${missed.slice(0, 5).map(m => m.word).join(", ")}${sounds.length ? ` (sounds: ${sounds.join(", ")})` : ""}.`] : []),
      ...(!lines.length ? [`No online work was recorded for ${first} ${fromToday ? "today" : "recently"}. Add what you did together.`] : [])].join(" ");
    const draftPractice = [r && r.homeworkList ? `Homework: ${titleOf(r.homeworkList)} on PopSpell.` : "",
      missed.length ? `Practise saying and spelling: ${missed.slice(0, 5).map(m => m.word).join(", ")}.` : ""].filter(Boolean).join(" ");
    const teacher = shortName(current.teacherName || (me && me.name) || "");
    const canSend = !!r;
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview lesson-summary";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>📝 Lesson summary for ${esc(name)}</h2><button class="btn small" type="button" data-close>Close</button></div>
      <div class="plan-body">
        <p class="hint">A draft from ${esc(first)}'s online results. Change it so it says what you saw, and add a word of encouragement.</p>
        <label>Lesson date <input type="date" data-date value="${todayKey()}"></label>
        <label>Lesson notes <span class="meta">(the family sees these)</span><textarea data-last rows="5" maxlength="2000">${esc(draftLast)}</textarea></label>
        <label>Practice at home <span class="meta">(the family sees this)</span><textarea data-practice rows="2" maxlength="1000">${esc(draftPractice)}</textarea></label>
        <label>Your plan for next time <span class="meta">(only for you, in the Diary)</span><textarea data-next rows="2" maxlength="2000">${esc(suggestion)}</textarea></label>
        <div class="row">${canSend ? `<button class="btn primary" type="button" data-send>📨 Send to family</button>` : ""}
          <button class="btn${canSend ? "" : " primary"}" type="button" data-save>💾 Save to diary only</button></div>
        ${canSend ? "" : `<p class="hint">${esc(name)} isn't on the class list yet, so there's no parent page to send to. Add them on the Class page first.</p>`}
        <div class="send-home" data-sent hidden>
          <p><b>✓ On ${esc(first)}'s parent page.</b> Now let the family know:</p>
          <div class="row"><a class="btn primary" data-email href="#">✉️ Email the family</a>
            <button class="btn" type="button" data-share hidden>📱 Share</button>
            <button class="btn" type="button" data-copy>📋 Copy the message</button></div>
          <p class="hint" data-email-hint></p>
        </div>
        <p class="hint" data-status role="status"></p>
      </div>`;
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    const q = s => dialog.querySelector(s);
    const status = text => { q("[data-status]").textContent = text; };
    const entry = () => ({ pupil: name, lessonDate: q("[data-date]").value || todayKey(), lastWork: q("[data-last]").value.trim(),
      nextLesson: q("[data-next]").value.trim(), nextList: "", nextDate: "" });
    let link = "";
    const message = () => {
      const notes = q("[data-last]").value.trim(), practice = q("[data-practice]").value.trim();
      return [`Here are ${first}'s lesson notes and practice${teacher ? ` from ${teacher}` : ""}.`,
        notes ? `Lesson notes\n${notes}` : "", practice ? `Practice at home\n${practice}` : "",
        link ? `See ${first}'s progress: ${parentURL(link)}` : "", teacher].filter(Boolean).join("\n\n");
    };
    const subject = () => `${first}'s lesson notes and practice`;
    q("[data-save]").onclick = async e => {
      const button = e.currentTarget; button.disabled = true;
      try {
        await cloud.saveDiary(current.id, entry());
        status("✓ Saved to the Diary. It will be there when you write the end-of-term report.");
        if (done) done();
      } catch (err) { button.disabled = false; showError(err); }
    };
    if (canSend) q("[data-send]").onclick = async e => {
      const button = e.currentTarget; button.disabled = true;
      status("Sending to the parent page…");
      try {
        const lessonDate = q("[data-date]").value || todayKey();
        const parentLesson = { date: lessonDate, notes: q("[data-last]").value.trim(), practice: q("[data-practice]").value.trim(), at: Date.now() };
        await cloud.saveDiary(current.id, entry());
        const updated = Object.assign({}, r, { parentLesson });
        await cloud.savePupil(current.id, updated);
        const [s, a] = await parentData();
        link = await publishParent(updated, s, a);
        Object.assign(r, { parentLesson, parentLink: link });
        status("");
        q("[data-sent]").hidden = false;
        q("[data-sent]").scrollIntoView({ block: "nearest", behavior: "smooth" });
        const email = String(r.parentEmail || "").trim();
        q("[data-email]").href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject())}&body=${encodeURIComponent(message())}`;
        q("[data-email-hint]").textContent = email ? `Opens your own email, addressed to ${email}, with the notes and the link written in. Check it, then press Send.`
          : `No parent email is saved for ${first}, so you'll need to type it in. You can save it on the Pupils page.`;
        if (navigator.share) {
          q("[data-share]").hidden = false;
          q("[data-share]").onclick = () => navigator.share({ title: subject(), text: message() }).catch(() => {});
        }
        button.textContent = "✓ Sent to the parent page";
        if (done) done();
      } catch (err) { button.disabled = false; status(""); showError(err); }
    };
    q("[data-copy]").onclick = async () => {
      try { await navigator.clipboard.writeText(message()); status("✓ Copied. Paste it into a text or email to the family."); }
      catch { status("Couldn't copy automatically. Use Email the family instead."); }
    };
    dialog.showModal();
  }

  // A lesson timer for the teacher only: it shows the time left and tells you when to swap the pair.
  // It opens in the teacher's own tab or phone, so the child on the laptop never sees a countdown.
  function lessonTimerDialog(names) {
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview lesson-timer";
    const options = names.map(n => `<option>${esc(n)}</option>`).join("");
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>⏱ Lesson timer</h2><button class="btn small" type="button" data-close>Close</button></div>
      <div class="plan-body">
        <p class="hint">This is just for you: nothing here appears on a pupil's screen. Open it on your phone, or in a tab the child can't see.</p>
        <div class="timer-setup">
          <label>Lesson length <select data-mins><option value="20">20 minutes</option><option value="30" selected>30 minutes</option><option value="45">45 minutes</option><option value="60">60 minutes</option></select></label>
          ${names.length > 1 ? `<label>Online first <select data-a>${options}</select></label><label>On paper first <select data-b>${options}</select></label>` : ""}
          <label class="check"><input type="checkbox" data-sound checked> Soft chime when it's time to swap</label>
        </div>
        <div class="timer-face" data-face><p class="timer-phase" data-phase>Ready to start</p><p class="timer-time" data-time>30:00</p><p class="timer-sub" data-sub></p></div>
        <div class="row"><button class="btn primary" type="button" data-start>▶ Start</button><button class="btn" type="button" data-pause disabled>⏸ Pause</button><button class="btn" type="button" data-reset>↺ Reset</button></div>
      </div>`;
    document.body.append(dialog);
    const q = s => dialog.querySelector(s);
    if (names.length > 1) q("[data-b]").selectedIndex = 1;
    let total = 1800, left = 1800, last = 0, tick = null, swapped = false, shownSwapUntil = 0, wake = null;
    const fmt = s => `${String(Math.floor(Math.max(0, s) / 60)).padStart(2, "0")}:${String(Math.max(0, Math.ceil(s) % 60)).padStart(2, "0")}`;
    const pair = () => {
      const a = names.length > 1 ? q("[data-a]").value : "", b = names.length > 1 ? q("[data-b]").value : "";
      return swapped ? { online: b || "The second child", paper: a || "The first child" } : { online: a || "The first child", paper: b || "The second child" };
    };
    const chime = () => {
      if (!q("[data-sound]").checked) return;
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        [660, 880].forEach((hz, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = "sine"; o.frequency.value = hz; g.gain.value = 0.08;
          o.connect(g); g.connect(ctx.destination);
          o.start(ctx.currentTime + i * 0.35); o.stop(ctx.currentTime + i * 0.35 + 0.3);
        });
      } catch { /* a chime is a nicety */ }
    };
    const draw = () => {
      const p = pair(), face = q("[data-face]");
      q("[data-time]").textContent = fmt(left);
      const swapping = Date.now() < shownSwapUntil;
      face.classList.toggle("timer-swap", swapping);
      if (left <= 0) { q("[data-phase]").textContent = "Lesson finished"; q("[data-sub]").textContent = "Time for a quick word about how it went."; face.classList.remove("timer-swap"); return; }
      q("[data-phase]").textContent = swapping ? "Time to swap" : swapped ? "Second half" : "First half";
      q("[data-sub]").textContent = swapping ? `${p.online} moves to the laptop, ${p.paper} to the sheet.` : `${p.online} online · ${p.paper} on paper`;
    };
    const stop = () => {
      clearInterval(tick); tick = null;
      if (wake) { try { wake.release(); } catch { /* already released */ } wake = null; }
      q("[data-pause]").disabled = true; q("[data-start]").disabled = false;
    };
    const step = () => {
      const now = Date.now(); left -= (now - last) / 1000; last = now;
      if (!swapped && left <= total / 2) { swapped = true; shownSwapUntil = now + 25000; chime(); }
      if (left <= 0) { left = 0; stop(); chime(); }
      draw();
    };
    q("[data-start]").onclick = async () => {
      if (left <= 0) return;
      if (!tick && left === total) { total = left = Number(q("[data-mins]").value) * 60; swapped = false; }
      last = Date.now(); tick = setInterval(step, 500);
      q("[data-pause]").disabled = false; q("[data-start]").disabled = true; q("[data-mins]").disabled = true;
      try { if (navigator.wakeLock) wake = await navigator.wakeLock.request("screen"); } catch { /* the screen may dim; that's fine */ }
      draw();
    };
    q("[data-pause]").onclick = () => { stop(); q("[data-start]").textContent = "▶ Carry on"; };
    q("[data-reset]").onclick = () => {
      stop(); swapped = false; shownSwapUntil = 0; total = left = Number(q("[data-mins]").value) * 60;
      q("[data-start]").textContent = "▶ Start"; q("[data-mins]").disabled = false;
      q("[data-phase]").textContent = "Ready to start"; q("[data-sub]").textContent = ""; q("[data-time]").textContent = fmt(left); q("[data-face]").classList.remove("timer-swap");
    };
    q("[data-mins]").onchange = () => { if (!tick && left === total) { total = left = Number(q("[data-mins]").value) * 60; q("[data-time]").textContent = fmt(left); } };
    q("[data-close]").onclick = () => dialog.close();
    dialog.addEventListener("close", () => { stop(); dialog.remove(); }, { once: true });
    dialog.showModal();
  }

  // What a child got wrong or needed several tries for, from their recent results (newest first)
  function missedFrom(results, days = 14) {
    const since = Date.now() - days * 86400000;
    const out = [];
    results.filter(s => s.at >= since && !s.source).forEach(s => (s.words || []).forEach(w => {
      if (!w.word || (w.correct && w.triesUsed === 1) || out.some(m => sameName(m.word, w.word))) return;
      out.push({ word: w.word, tried: (w.wrong || []).filter(Boolean).slice(0, 3), sounds: w.missed || [], list: s.listId });
    }));
    return out;
  }

  // The next lesson for one child: what last time showed, the online work and a practice sheet on
  // the same focus, so one child can work online while the other does the sheet, then swap
  /* ---------- Games: Fill time for one pupil, and every game for the teacher to try ---------- */

  // The age each CfE level usually suits, so a teacher can tell at a glance
  const GAME_AGE = { Early: "P1", First: "P2 to P4", Second: "P5 to P7", Third: "S1 to S3" };
  const gameAge = act => `${act.level} level${GAME_AGE[act.level] ? ` · ${GAME_AGE[act.level]}` : ""}`;
  const gameAreas = () => (A_()?.AREAS || []).filter(area => area.game);
  const pipGames = () => gameAreas().filter(area => !area.older).flatMap(area => area.activities);
  const wordGamesList = () => gameAreas().filter(area => area.id === "word-games").flatMap(area => area.activities);
  const numberGamesList = () => gameAreas().filter(area => area.id === "number-games").flatMap(area => area.activities);
  const isNumberGame = g => /^(g-canopy|ng)-/.test(g.id);
  // The kind of game (Sound Hopper, Code Word...), so three suggestions are three different games
  const gameFamily = id => String(id).split("-").slice(0, 2).join("-");

  // Three games that suit a pupil: Pip's games for the younger look (on the sounds they are working on,
  // plus a number game: Counting Canopy for P1 to P4, the plain number games for P5 to P7), word games and
  // a number game for the older look (at their level). Games played lately go last.
  function fillTimeGames(band, pupil, results, setLists) {
    const A = A_();
    if (!A) return [];
    const recent = new Set(results.slice(0, 6).map(s => s.listId));
    let pool;
    if (band === "older") {
      const third = /^S\d|^Y(8|9|1[01])$|Year (8|9|1[01])/i.test(String(pupil?.yearGroup || ""));
      const level = third ? "Third" : "Second";
      const games = wordGamesList().concat(numberGamesList());
      pool = games.filter(g => g.level === level).concat(games.filter(g => g.level !== level));
    } else {
      const spelling = results.map(s => s.listId).concat(setLists).find(id => catalogueList(id));
      const stage = spelling ? phonicsStageOf(spelling) : 0;
      const ids = (STAGE_GAMES[stage] || []).concat(STAGE_GAMES.flat(), band === "middle" ? numberGamesList().filter(g => g.level === "Second").map(g => g.id) : CANOPY_GAMES.Early);
      pool = ids.map(id => A.get(id)).filter(Boolean).concat(pipGames());
    }
    pool = pool.filter((g, i) => pool.findIndex(x => x.id === g.id) === i);
    pool = pool.filter(g => !recent.has(g.id)).concat(pool.filter(g => recent.has(g.id)));
    const picked = [];
    pool.forEach(g => { if (picked.length < 3 && !picked.some(p => gameFamily(p.id) === gameFamily(g.id))) picked.push(g); });
    pool.forEach(g => { if (picked.length < 3 && !picked.includes(g)) picked.push(g); });
    // Always one number game among the three
    const numberGame = pool.find(isNumberGame);
    if (numberGame && !picked.some(isNumberGame)) picked[Math.min(2, picked.length)] = numberGame;
    return picked;
  }

  const gameCard = (act, href, label, extra = "") => `<article class="game-pick" style="--accent:${esc(act.colour || "#0f766e")}">
      <h3><span aria-hidden="true">${act.icon || "🎮"}</span> ${esc(act.title)}</h3>
      <p class="game-age">${esc(gameAge(act))}</p>
      <p class="hint">${esc(act.blurb || "")}</p>
      <a class="btn small primary" href="${esc(href)}" target="_blank" rel="noopener" ${extra}>${label}</a>
    </article>`;

  function fillTimeDialog(name, classId, row, results, setLists, pupil = null) {
    const band = row?.look === "older" ? "older" : bandFor(pupil?.yearGroup);
    const older = band === "older";
    const playHref = id => `${location.pathname}#/join/${encodeURIComponent(classId)}?pupil=${encodeURIComponent(name)}&play=${encodeURIComponent(id)}`;
    const picks = fillTimeGames(band, pupil, results, setLists);
    const all = older ? wordGamesList().concat(numberGamesList()) : band === "middle" ? pipGames().concat(numberGamesList()) : pipGames();
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview fill-time";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>🎮 Fill time for ${esc(name)}</h2><button class="btn small" type="button" data-close>Close</button></div>
      <div class="plan-body">
        <p class="hint">${older ? "Word and number games, because" : band === "middle" ? "Pip's games and a number game for P5 to P7, because" : "Pip's games, because"} ${esc(name)} ${older ? "has the older look" : "has the younger look"}. Press <b>Play</b>: ${esc(name)}'s tab opens straight in the game, and how they do is saved with their work.</p>
        <div class="game-picks">${picks.map(g => gameCard(g, playHref(g.id), `▶ Play`, "data-play")).join("")}</div>
        <details class="game-more"><summary>All ${older ? "word and number games" : band === "middle" ? "of Pip's games and the number games" : "of Pip's games"} (${all.length})</summary>
          <ul>${all.map(g => `<li><a href="${esc(playHref(g.id))}" target="_blank" rel="noopener" data-play>▶ ${esc(g.title)}</a> <span class="meta">${esc(gameAge(g))}</span></li>`).join("")}</ul>
        </details>
        <p class="hint">${older ? "Pip's games" : "Word games"} are on the <button type="button" class="linklike" data-go-games>Games</button> page.</p>
      </div>`;
    document.body.append(dialog);
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    // The game opens in the pupil's tab; this dialog has done its job
    dialog.querySelectorAll("[data-play]").forEach(a => a.addEventListener("click", () => setTimeout(() => dialog.close(), 0)));
    dialog.querySelector("[data-go-games]").onclick = () => { dialog.close(); tab = "games"; draw(); };
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.showModal();
  }

  // Every game, for the teacher to try before a lesson. Test tabs save nothing to a pupil.
  function drawGames(body) {
    const section = (title, hint, games) => `<section class="games-section"><h2 class="t-h2">${title}</h2><p class="hint">${hint}</p>
      <div class="game-picks">${games.map(g => gameCard(g, previewHref(g.id), "▶ Try it")).join("")}</div></section>`;
    body.innerHTML = `<p class="hint games-intro">Try any game here. It opens in a new tab as a test, so nothing is saved to a pupil.
        To give a pupil a game now, press <b>🎮 Fill time</b> on their card on the ${current ? `<button type="button" class="linklike" data-go-tab="class">Class</button>` : "Class"} page.</p>
      ${section("🎮 Pip's games", "For pupils with the younger look, usually P1 to P4: sounds, reading and numbers, with Pip.", pipGames())}
      ${section("🧩 Word games", "For pupils with the older look, usually P5 and up: plain screens, no mascot.", wordGamesList())}
      ${section("🎯 Number games", "For P5 to S3, whatever their look: calculating, fractions, decimals and percentages, and placing numbers on a line. Plain screens, no mascot.", numberGamesList())}`;
    body.querySelectorAll("[data-go-tab]").forEach(b => { b.onclick = () => { tab = b.dataset.goTab; draw(); }; });
  }

  /* ---------- Use next: a pupil's ready lessons in teaching order, one step at a time ----------
     The sets are the home-school packs' own sequences (home-packs.js lessonsFor), so they follow the
     same teaching order: Scotland by CfE level and school year, then the SQA courses; England by the
     national curriculum's year bands, then the GCSE climbs. The pupil's year group picks the first set;
     the teacher changes it when the pupil works above or below their year group (kept on this computer).
     A step counts as done when the pupil has finished all of its online work, the teacher has recorded
     a paper result for it, or the teacher marks it done here. */
  const NEXT_KEY = "popspell-use-next";
  const NEXT_SUBJECTS = [["Maths", "maths", "📐"], ["Literacy", "English", "📖"]];
  const SC_PACK = { nursery: "early", p1: "early", p2: "p2", p3: "p3", p4: "p4", p5: "p5", p6: "p6", p7: "p7", s1: "third", s2: "third", s3: "fourth", s4: "n5", s5: "higher", s6: "higher" };
  const nextStore = () => { try { return JSON.parse(localStorage.getItem(NEXT_KEY)) || {}; } catch { return {}; } };
  const nextKey = name => `${current ? current.id : "-"}|${String(name || "").trim().toLowerCase()}`;
  const nextOf = name => Object.assign({ packs: {}, done: [] }, nextStore()[nextKey(name)] || {});
  const nextPut = (name, change) => {
    const all = nextStore();
    all[nextKey(name)] = Object.assign(nextOf(name), change);
    try { localStorage.setItem(NEXT_KEY, JSON.stringify(all)); } catch { /* not remembered */ }
  };
  const HD = () => window.PopHomeData;
  const packById = id => (HD() && id ? HD().get(id) : null);
  // The set a year group starts on. S4 starts on National 5 and S5 and S6 on Higher: change it for National 4 or Advanced Higher.
  function defaultPack(pupil, subject) {
    const s = subject === "Maths" ? "maths" : "english", y = String((pupil && pupil.yearGroup) || "");
    if (E_() && E_().isEngland(y)) {
      const n = E_().pupilYear(y);
      return `en-${s}-${n === 0 ? "reception" : n === 1 ? "y1" : n === 2 ? "y2" : n <= 4 ? "y34" : n <= 6 ? "y56" : n <= 9 ? "ks3" : "ks4"}`;
    }
    const sc = SC_PACK[y.toLowerCase()];
    return sc ? `sc-${s}-${sc}` : "";
  }
  const packFor = (name, pupil, subject) => {
    const chosen = nextOf(name).packs[subject];
    return packById(chosen) ? chosen : (packById(defaultPack(pupil, subject)) ? defaultPack(pupil, subject) : "");
  };
  const packCur = pack => (pack && pack.nation === "england" ? "england" : "");
  const pathCache = {};
  function pathOf(packId) {
    const pack = packById(packId);
    if (!pack || !window.PopHome) return [];
    if (!pathCache[packId]) { try { pathCache[packId] = window.PopHome.lessonsFor(pack); } catch (err) { console.warn("PopSpell: Use next", err); pathCache[packId] = []; } }
    return pathCache[packId];
  }
  const packOptions = (subject, chosen) => ["scotland", "england"].map(nation => `<optgroup label="${nation === "scotland" ? "Scotland" : "England"}">${
    (HD() ? HD().PACKS : []).filter(p => p.subject === subject && p.nation === nation)
      .map(p => `<option value="${esc(p.id)}"${p.id === chosen ? " selected" : ""}>${esc(p.title)} · ${esc(p.ages)}</option>`).join("")}</optgroup>`).join("");
  // How each step stands for one pupil: "online", "paper", "marked" or "" (not yet)
  function stepStates(name, path, sessions, paper) {
    const own = new Set(nextOf(name).done);
    const sent = new Set(sessions.filter(s => sameName(s.pupil, name) && s.finished !== false && (s.words || []).length).map(s => s.listId));
    const onPaper = new Set(paper.filter(e => sameName(e.pupil, name)).map(e => e.lessonId));
    return path.map(l => {
      if (own.has(l.id)) return "marked";
      if (onPaper.has(l.id)) return "paper";
      const online = lessonOnline(l);
      return online.length && online.every(id => sent.has(id)) ? "online" : "";
    });
  }
  const STATE_WORDS = { online: "done online", paper: "paper result recorded", marked: "marked done" };
  function nextUp(name, pupil, subject, sessions, paper) {
    const packId = packFor(name, pupil, subject), pack = packById(packId), path = pathOf(packId);
    if (!pack || !path.length) return null;
    const states = stepStates(name, path, sessions, paper);
    const at = states.findIndex(s => !s);
    return { pack, path, states, at, lesson: at >= 0 ? path[at] : null, cur: packCur(pack), done: states.filter(Boolean).length };
  }
  async function setLessonWork(name, row, l) {
    const ids = lessonOnline(l);
    if (!ids.length) return false;
    const lists = row ? row.lists || [] : [];
    // An assignment holds up to 20 pieces of work: the oldest make room for the new ones
    const merged = lists.filter(id => !ids.includes(id)).concat(ids).slice(-20);
    await cloud.saveAssignment(current.id, row ? row.who : name, merged);
    return true;
  }
  const onlineTitles = l => lessonOnline(l).map(workTitle);
  // One step, ready to use: set its online work, print its sheets, open the lesson, or mark it done
  function nextStepDialog(name, pupil, subject, info, row, done) {
    const { pack, path, at, cur } = info, l = path[at];
    const word = (NEXT_SUBJECTS.find(([s]) => s === subject) || [, "work"])[1];
    const made = lessonPages(l, name, cur);
    const sheets = made.pupil, online = onlineTitles(l);
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview cal-dialog lesson-dialog next-step";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>Next in ${esc(word)} for ${esc(name)}</h2><button class="btn small" type="button" data-close>Close</button></div>
      <div class="plan-body">
      <p class="meta">${esc(pack.title)} · step ${at + 1} of ${path.length}</p>
      <h3 class="next-title">${esc(l.title)}</h3>
      <p>${esc(l.intention)}</p>
      <ul class="next-has">
        <li>${online.length ? `💻 <b>Online:</b> ${online.map(esc).join(", ")}` : "💻 No online work in this lesson: the practice is on paper or with you."}</li>
        <li>${sheets.length ? `🖨️ <b>To print:</b> ${sheets.map(s => esc(s.label)).join(", ")}` : "🖨️ No pupil sheet: you can print the lesson plan."}</li>
      </ul>
      <div class="row">
        ${online.length ? `<button class="btn primary" type="button" data-both>${sheets.length ? "Set online work and print" : "Set the online work"}</button>` : ""}
        ${online.length && sheets.length ? `<button class="btn" type="button" data-set>Set online work only</button>` : ""}
        <button class="btn${online.length ? "" : " primary"}" type="button" data-print>🖨️ Print…</button>
        <button class="btn" type="button" data-lesson>📖 The lesson plan</button>
      </div>
      <div class="row next-foot">
        <button class="btn small" type="button" data-mark>✓ Done: show the next step</button>
        <button class="btn small" type="button" data-all>See the whole set</button>
      </div>
      <p class="hint">Steps tick themselves when ${esc(name)} finishes the online work or you record a paper result. Already covered this another way? Mark it done.</p>
      </div>`;
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    const q = sel => dialog.querySelector(sel);
    q("[data-close]").onclick = () => dialog.close();
    const setWork = async b => {
      b.disabled = true;
      try { await setLessonWork(name, row, l); notice(`✓ ${name} will see ${online.join(", ")} online.`, "ok"); return true; }
      catch (err) { b.disabled = false; dialogError(dialog, err); return false; }
    };
    if (q("[data-both]")) q("[data-both]").onclick = async e => {
      if (!(await setWork(e.currentTarget))) return;
      dialog.close(); done();
      if (sheets.length) lessonPrintDialog(l, name, cur, made);
    };
    if (q("[data-set]")) q("[data-set]").onclick = async e => { if (await setWork(e.currentTarget)) { dialog.close(); done(); } };
    q("[data-print]").onclick = () => { dialog.close(); lessonPrintDialog(l, name, cur, made); };
    q("[data-lesson]").onclick = () => { dialog.close(); lessonDialog(l, cur, path); };
    q("[data-mark]").onclick = () => { nextPut(name, { done: [...new Set(nextOf(name).done.concat(l.id))] }); dialog.close(); done(); };
    q("[data-all]").onclick = () => {
      dialog.close();
      nextViewPut({ pupil: name, subject });
      tab = "usenext"; draw();
    };
    dialog.showModal();
  }
  // The "Next up" line on a pupil's card on the Class page
  function nextUpHTML(name, pupil, sessions, paper) {
    if (!pupil) return "";
    if (!pupil.yearGroup && !NEXT_SUBJECTS.some(([s]) => nextOf(name).packs[s]))
      return `<p class="hint next-up-none">Add ${esc(name)}'s year group (on their <b>Progress, PIN and parent page</b>) to see their next lesson in maths and English here.</p>`;
    const parts = NEXT_SUBJECTS.map(([subject, word, emoji]) => {
      const n = nextUp(name, pupil, subject, sessions, paper);
      if (!n) return "";
      if (!n.lesson) return `<span class="next-chip done">${emoji} ${esc(word[0].toUpperCase() + word.slice(1))}: all ${n.path.length} steps done</span>`;
      return `<button type="button" class="next-chip" data-next-step="${esc(name)}" data-subject="${subject}" title="Step ${n.at + 1} of ${n.path.length} in ${esc(n.pack.title)}">
        ${emoji} <span><small>Next in ${esc(word)}</small><b>${esc(n.lesson.title)}</b></span></button>`;
    }).filter(Boolean);
    return parts.length ? `<h3 class="class-sub">Next up</h3><div class="next-up">${parts.join("")}</div>` : "";
  }
  const NEXT_VIEW = `${NEXT_KEY}-view`;
  const nextView = () => { try { return Object.assign({ pupil: "", subject: "Maths", pack: "" }, JSON.parse(localStorage.getItem(NEXT_VIEW))); } catch { return { pupil: "", subject: "Maths", pack: "" }; } };
  const nextViewPut = change => { try { localStorage.setItem(NEXT_VIEW, JSON.stringify(Object.assign(nextView(), change))); } catch { /* not remembered */ } };

  async function drawUseNext(body) {
    const classId = current && current.id;
    let roster = [], sessions = [], paper = [], rows = [];
    if (classId) {
      body.innerHTML = `<div class="empty">Loading…</div>`;
      try {
        [roster, sessions, paper, rows] = await Promise.all([cloud.pupils(classId), cloud.sessions(classId, 365),
          cloud.paperEvidence(classId, 365).catch(() => []), cloud.assignments(classId)]);
      } catch (err) { return showError(err); }
      if (tab !== "usenext" || body !== $("#tBody") || !current || current.id !== classId) return;
    }
    const view = nextView();
    const pupil = roster.find(r => sameName(r.name, view.pupil)) || null;
    const name = pupil ? pupil.name : "";
    const subject = NEXT_SUBJECTS.some(([s]) => s === view.subject) ? view.subject : "Maths";
    const packId = pupil ? packFor(name, pupil, subject) : (packById(view.pack) && packById(view.pack).subject === subject ? view.pack : (subject === "Maths" ? "sc-maths-p2" : "sc-english-p2"));
    const pack = packById(packId), path = pathOf(packId), cur = packCur(pack);
    const states = pupil ? stepStates(name, path, sessions, paper) : path.map(() => "");
    const at = pupil ? states.findIndex(s => !s) : -1;
    const row = pupil ? rows.find(a => a.key !== "everyone" && sameName(a.who, name)) : null;
    const fromYear = pupil && !nextOf(name).packs[subject];
    body.innerHTML = `<section class="work-flow use-next">
      <p class="hint">Every ready lesson in teaching order, one step at a time, with its sheets and online work. Choose a pupil and PopSpell shows where they are up to. For anything else, the <button type="button" class="linklike" data-go-tab="library">Library</button> still has everything.</p>
      <div class="add-row lib-more">
        ${roster.length ? `<label>Pupil <select id="unPupil"><option value="">Just browse the sets</option>${roster.map(r => `<option value="${esc(r.name)}"${sameName(r.name, name) ? " selected" : ""}>${esc(r.name)}${r.yearGroup ? ` · ${esc(r.yearGroup)}` : ""}</option>`).join("")}</select></label>` : ""}
        <div class="lib-seg" role="group" aria-label="Subject">${NEXT_SUBJECTS.map(([s, word, emoji]) => `<button type="button" data-subject="${s}" aria-pressed="${s === subject}"><span>${emoji} ${esc(word[0].toUpperCase() + word.slice(1))}</span></button>`).join("")}</div>
        <label>Set <select id="unPack">${pupil && !packId ? `<option value="">Choose a set</option>` : ""}${packOptions(subject, packId)}</select></label>
      </div>
      ${pupil ? `<p class="hint">${fromYear ? (packId ? `Started from ${esc(name)}'s year group (${esc(pupil.yearGroup)}). Working above or below it? Choose another set: PopSpell remembers it for ${esc(name)} on this computer.` : `Add ${esc(name)}'s year group on the Pupils page, or choose a set.`)
        : `You chose this set for ${esc(name)}. <button type="button" class="linklike" data-reset-pack>Go back to their year group's set</button>`}</p>` : ""}
      ${pack && path.length ? `
        ${pupil ? (at >= 0 ? `<article class="pcard next-card">
            <p class="eyebrow">Next for ${esc(name)} · step ${at + 1} of ${path.length}</p>
            <h2>${esc(path[at].title)}</h2>
            <p>${esc(path[at].intention)}</p>
            <div class="row"><button class="btn primary" type="button" data-use="${at}">Use this step</button>
              <button class="btn" type="button" data-open="${at}">📖 The lesson plan</button></div>
            <p class="meta">${states.filter(Boolean).length} of ${path.length} done</p>
          </article>` : `<article class="pcard next-card"><h2>🎉 ${esc(name)} has done every step in ${esc(pack.title)}</h2><p>Choose the next set above when they are ready.</p></article>`) : ""}
        <ol class="next-path">${path.map((l, i) => `<li class="${states[i] ? "done" : ""}${i === at ? " now" : ""}">
            <span class="next-tick" aria-hidden="true">${states[i] ? "✓" : i === at ? "▶" : ""}</span>
            <span class="next-name"><b>${esc(l.title)}</b><small>${esc(cur === "england" ? (enWork(l.id) || {}).strand || l.strand : l.strand)}${states[i] ? ` · ${STATE_WORDS[states[i]]}` : ""}</small></span>
            <span class="next-acts">
              <button class="btn small" type="button" data-open="${i}">Open</button>
              <button class="btn small" type="button" data-print="${i}">Print</button>
              ${pupil ? (states[i] === "marked" ? `<button class="btn small" type="button" data-unmark="${i}">Not done</button>`
                : states[i] ? "" : `<button class="btn small" type="button" data-mark="${i}">Mark done</button>`) : ""}
            </span></li>`).join("")}</ol>`
        : `<div class="empty">Choose a set to see its steps.</div>`}
    </section>`;
    const again = () => drawUseNext(body);
    body.querySelectorAll("[data-go-tab]").forEach(b => { b.onclick = () => { tab = b.dataset.goTab; draw(); }; });
    const pick = $("#unPupil");
    if (pick) pick.onchange = () => { nextViewPut({ pupil: pick.value }); again(); };
    body.querySelectorAll("[data-subject]").forEach(b => { b.onclick = () => { nextViewPut({ subject: b.dataset.subject }); again(); }; });
    $("#unPack").onchange = e => {
      if (pupil) { const packs = Object.assign({}, nextOf(name).packs); packs[subject] = e.target.value; nextPut(name, { packs }); }
      else nextViewPut({ pack: e.target.value });
      again();
    };
    const reset = body.querySelector("[data-reset-pack]");
    if (reset) reset.onclick = () => { const packs = Object.assign({}, nextOf(name).packs); delete packs[subject]; nextPut(name, { packs }); again(); };
    body.querySelectorAll("[data-open]").forEach(b => { b.onclick = () => lessonDialog(path[Number(b.dataset.open)], cur, path); });
    body.querySelectorAll("[data-print]").forEach(b => { b.onclick = () => lessonPrintDialog(path[Number(b.dataset.print)], name, cur); });
    body.querySelectorAll("[data-mark]").forEach(b => { b.onclick = () => { nextPut(name, { done: [...new Set(nextOf(name).done.concat(path[Number(b.dataset.mark)].id))] }); again(); }; });
    body.querySelectorAll("[data-unmark]").forEach(b => { b.onclick = () => { const id = path[Number(b.dataset.unmark)].id; nextPut(name, { done: nextOf(name).done.filter(x => x !== id) }); again(); }; });
    body.querySelectorAll("[data-use]").forEach(b => { b.onclick = () => nextStepDialog(name, pupil, subject, { pack, path, at: Number(b.dataset.use), cur }, row, again); });
  }

  function planLessonDialog(name, row, results, done, pupil = null) {
    const spelling = results.filter(s => catalogueList(s.listId) && !s.source);
    const latest = spelling[0] || null;
    const suggestion = suggestFor(latest, null);
    const missed = missedFrom(results);
    const band = row?.look === "older" ? "older" : bandFor(pupil?.yearGroup);
    const items = catalogueItems().filter(it => catalogueList(it.id));
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview plan-lesson";
    const lastLine = latest ? `${esc(latest.list || listTitle(latest.listId))} on ${esc(day(latest.at))}: ${firstPct(latest)}% right first time` : "Nothing recorded yet";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>🧭 Next lesson for ${esc(name)}</h2><button class="btn small" type="button" data-close>Close</button></div>
      <div class="plan-body">
        <p><b>Last time:</b> ${lastLine}</p>
        ${missed.length ? `<p><b>To review:</b> ${missed.slice(0, 8).map(m => `<span class="t-chip">${esc(m.word)}</span>`).join(" ")}
          ${missed.flatMap(m => m.sounds).length ? `<br><span class="meta">Sounds missed most: ${esc([...new Set(missed.flatMap(m => m.sounds))].slice(0, 5).join(", "))}</span>` : ""}</p>` : ""}
        <p class="plan-suggest">💡 ${esc(suggestion.text)}</p>
        <label>Spelling focus for this lesson <select data-list>${catalogueOptions(items, "")}</select></label>
        <p class="hint">The online work and the practice sheet both use this focus. The sheet is the same one in the Library, so you can also print copies for a folder. Swap halfway: one child online, the other on the sheet.</p>
        <div class="row"><button class="btn primary" type="button" data-both>Set online work and print the sheet</button>
          <button class="btn" type="button" data-set>Set online work only</button>
          <button class="btn" type="button" data-print>Print the sheet only</button></div>
        <h3 class="t-h2">The practice sheet</h3>
        <section class="sheet-preview-page ws-literacy" data-preview></section>
      </div>`;
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    const pick = dialog.querySelector("[data-list]");
    pick.value = catalogueList(suggestion.list) ? suggestion.list : (items[0] && items[0].id);
    const pages = () => {
      const list = catalogueList(pick.value);
      // Only last time's words from this list or any list, as review at the top
      return `<div class="ws-page">${practiceSheetHTML(name, list, { band })}</div>`;
    };
    const render = () => {
      const page = dialog.querySelector("[data-preview]");
      page.innerHTML = pages();
      fitPages(page, "ws-literacy");
    };
    pick.onchange = render;
    const setWork = async () => {
      const lists = row ? row.lists : [];
      if (!lists.includes(pick.value)) await cloud.saveAssignment(current.id, row ? row.who : name, lists.concat(pick.value));
    };
    const print = () => printSheet("ws-literacy", pages(), { who: name, title: `Practice sheet: ${listTitle(pick.value)}`, pages: pages() });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.querySelector("[data-set]").onclick = async e => {
      e.target.disabled = true;
      try { await setWork(); dialog.close(); done(); notice(`✓ ${name} will see ${listTitle(pick.value)} online.`, "ok"); }
      catch (err) { e.target.disabled = false; dialogError(dialog, err); }
    };
    dialog.querySelector("[data-print]").onclick = () => { dialog.close(); print(); };
    dialog.querySelector("[data-both]").onclick = async e => {
      e.target.disabled = true;
      try { await setWork(); dialog.close(); done(); print(); }
      catch (err) { e.target.disabled = false; dialogError(dialog, err); }
    };
    render();
    dialog.showModal();
  }

  // Search the work, choose it, set it: for one pupil, from their card on the Class page
  function addWorkDialog(name, row, done) {
    const items = catalogueItems();
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview cal-dialog";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>Add work for ${esc(name)}</h2><button class="btn small" type="button" data-close>Close</button></div>
      <div class="add-work-body"><input type="search" data-search class="add-work-search" aria-label="Search for work" placeholder="Search, e.g. ay, y at the end, short vowels, fractions">
      <select data-pick aria-label="Work to set" size="10" class="add-work-list">${catalogueOptions(items, "")}</select>
      <p class="hint" data-count aria-live="polite"></p>
      <div class="row"><button class="btn primary" type="button" data-set disabled>Set this work</button>
        <a class="btn" data-try target="_blank" rel="noopener" hidden>▶ Try it first (nothing is saved)</a></div></div>`;
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    const search = dialog.querySelector("[data-search]"), pick = dialog.querySelector("[data-pick]"), set = dialog.querySelector("[data-set]"), tryIt = dialog.querySelector("[data-try]");
    const update = () => {
      set.disabled = !pick.value;
      const href = pick.value ? previewHref(pick.value) : "";
      tryIt.hidden = !href;
      if (href) tryIt.href = href;
      set.textContent = pick.value ? `Set ${listTitle(pick.value)}` : "Set this work";
    };
    search.oninput = () => {
      const found = workMatches(search.value, items);
      pick.innerHTML = catalogueOptions(found, "");
      if (found.length && search.value.trim()) pick.value = found[0].id;
      dialog.querySelector("[data-count]").textContent = search.value.trim() ? (found.length ? plural(found.length, "match", "matches") : "Nothing matches that search") : "";
      update();
    };
    pick.onchange = update;
    pick.ondblclick = () => { if (pick.value) set.click(); };
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    set.onclick = async () => {
      const work = pick.value;
      const lists = row ? row.lists : [];
      if (!work) return;
      set.disabled = true;
      try {
        if (!lists.includes(work)) await cloud.saveAssignment(current.id, row ? row.who : name, lists.concat(work));
        dialog.close();
        done();
        notice(`✓ ${name} will see ${listTitle(work)} next time they open PopSpell.`, "ok");
      } catch (err) { set.disabled = false; dialogError(dialog, err); }
    };
    update();
    dialog.showModal();
    search.focus();
  }

  /* ---------- Dated plans, printable worksheets and teacher marking ---------- */

  const todayKey = () => new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(new Date());
  const tomorrowKey = () => {
    const date = new Date(`${todayKey()}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + 1);
    return date.toISOString().slice(0, 10);
  };
  const catalogueList = id => P().LISTS[id] || null;

  /* ---------- Calendar: lessons into Google, Outlook or Apple calendars, with no sign-in ---------- */

  const LESSON_LENGTHS = [30, 45, 60, 90];
  function calendarPrefs() {
    try { return Object.assign({ length: 45, repeat: "once" }, JSON.parse(localStorage.getItem("popspell-calendar") || "{}")); }
    catch { return { length: 45, repeat: "once" }; }
  }
  const saveCalendarPrefs = p => { try { localStorage.setItem("popspell-calendar", JSON.stringify(p)); } catch { /* fine */ } };
  const pad2 = n => String(n).padStart(2, "0");
  // Weekly lessons run until the summer holidays: 30 June of this school year
  const summerEnd = date => { const d = new Date(`${date}T12:00:00Z`); return `${d.getUTCMonth() >= 7 ? d.getUTCFullYear() + 1 : d.getUTCFullYear()}0630`; };

  // A lesson in UK time (so it stays right through the clock changes). Without a time it's an all-day event.
  function lessonEvent(r, { length, repeat }, forParent = false) {
    const date = r.nextLessonDate;
    const timed = /^\d\d:\d\d$/.test(r.lessonTime || "");
    const ymd = date.replace(/-/g, "");
    let start = ymd, end;
    if (timed) {
      const [h, m] = r.lessonTime.split(":").map(Number);
      const finish = new Date(Date.UTC(2000, 0, 1, h, m + Number(length)));
      start = `${ymd}T${pad2(h)}${pad2(m)}00`;
      end = `${ymd}T${pad2(finish.getUTCHours())}${pad2(finish.getUTCMinutes())}00`;
    } else {
      const next = new Date(`${date}T12:00:00Z`);
      next.setUTCDate(next.getUTCDate() + 1);
      end = next.toISOString().slice(0, 10).replace(/-/g, "");
    }
    const list = catalogueList(r.homeworkList);
    const details = forParent
      ? [`${r.name}'s PopSpell lesson${current.teacherName ? ` with ${shortName(current.teacherName)}` : ""}.`, `Practise at home: ${homeLink(r.name)}`]
      : [list ? `Homework: ${list.title}` : "", `Class: ${current.name}`, `Teacher area: ${SITE_ROOT}#/teacher`].filter(Boolean);
    return { uid: `popspell-${current.id}-${(r.key || "").slice(0, 16) || r.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, timed, start, end,
      title: forParent ? `PopSpell lesson for ${r.name}` : `PopSpell: ${r.name}`, details: details.join("\n"),
      // A timed lesson's end date is in UTC, an all-day one's is just the date
      rrule: repeat === "weekly" ? `FREQ=WEEKLY;UNTIL=${summerEnd(date)}${timed ? "T235959Z" : ""}` : "" };
  }

  // Google's "add event" page: opens filled in, ready to save
  function googleCalendarLink(e) {
    const q = new URLSearchParams({ action: "TEMPLATE", text: e.title, dates: `${e.start}/${e.end}`, details: e.details });
    if (e.timed) q.set("ctz", "Europe/London");
    if (e.rrule) q.set("recur", `RRULE:${e.rrule}`);
    return `https://calendar.google.com/calendar/render?${q}`;
  }

  // An .ics file for Outlook, Apple Calendar or Google's Import. Each pupil keeps the same event id,
  // so importing again after the date changes moves the lesson instead of adding a second one.
  function icsFile(events) {
    const text = s => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
    const fold = line => {
      const out = [];
      let cur = "";
      for (const ch of line) {
        if (new TextEncoder().encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = ""; }
        cur += ch;
      }
      return [...out, cur].join("\r\n ");
    };
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    const seq = Math.floor(Date.now() / 1000);
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//PopSpell//Lessons//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "BEGIN:VTIMEZONE", "TZID:Europe/London",
      "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0000", "TZOFFSETTO:+0100", "TZNAME:BST", "DTSTART:19700329T010000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
      "BEGIN:STANDARD", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0000", "TZNAME:GMT", "DTSTART:19701025T020000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD",
      "END:VTIMEZONE",
      ...events.flatMap(e => ["BEGIN:VEVENT", `UID:${e.uid}@popspell.com`, `DTSTAMP:${stamp}`, `SEQUENCE:${seq}`,
        e.timed ? `DTSTART;TZID=Europe/London:${e.start}` : `DTSTART;VALUE=DATE:${e.start}`,
        e.timed ? `DTEND;TZID=Europe/London:${e.end}` : `DTEND;VALUE=DATE:${e.end}`,
        ...(e.rrule ? [`RRULE:${e.rrule}`] : []),
        `SUMMARY:${text(e.title)}`, `DESCRIPTION:${text(e.details)}`, "END:VEVENT"]),
      "END:VCALENDAR"];
    return lines.map(fold).join("\r\n") + "\r\n";
  }

  function downloadICS(events, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([icsFile(events)], { type: "text/calendar;charset=utf-8" }));
    a.download = `${name.replace(/[^\w]+/g, "-").toLowerCase()}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  /* Google Calendar sync: straight into the signed-in teacher's own calendar, with their permission */

  const GCAL = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
  const hexOf = t => [...new TextEncoder().encode(t)].map(b => b.toString(16).padStart(2, "0")).join("");
  // Google event ids use only 0-9 and a-v, and the same pupil always gets the same event
  const gcalId = r => `popspell${hexOf(current.id.toLowerCase())}${String(r.key || hexOf(r.name.toLowerCase())).slice(0, 32)}`;
  function gcalBody(r, opts) {
    const e = lessonEvent(r, opts);
    const iso = v => `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}${v.length > 8 ? `T${v.slice(9, 11)}:${v.slice(11, 13)}:00` : ""}`;
    const when = v => (e.timed ? { dateTime: iso(v), timeZone: "Europe/London" } : { date: iso(v) });
    return { id: gcalId(r), summary: e.title, description: e.details, start: when(e.start), end: when(e.end),
      recurrence: e.rrule ? [`RRULE:${e.rrule}`] : [], status: "confirmed", extendedProperties: { private: { popspell: current.id } } };
  }
  async function gcalCall(token, method, url, body) {
    const res = await fetch(url, { method, headers: Object.assign({ Authorization: `Bearer ${token}` }, body ? { "Content-Type": "application/json" } : {}),
      body: body ? JSON.stringify(body) : undefined });
    if (res.ok) return res.status === 204 ? null : res.json();
    const info = (await res.json().catch(() => ({}))).error || {};
    const err = new Error(info.message || `Google Calendar said ${res.status}.`);
    err.status = res.status;
    err.reason = ((info.errors || [])[0] || {}).reason || info.status || "";
    throw err;
  }
  // Update the pupil's event, or add it if it isn't there yet (an update also brings back a deleted one)
  async function gcalPut(token, r, opts) {
    const body = gcalBody(r, opts);
    try { await gcalCall(token, "PUT", `${GCAL}/${body.id}`, body); }
    catch (err) { if (err.status !== 404) throw err; await gcalCall(token, "POST", GCAL, body); }
  }
  async function gcalRemove(token, r) {
    try { await gcalCall(token, "DELETE", `${GCAL}/${gcalId(r)}`); }
    catch (err) { if (![404, 410].includes(err.status)) throw err; }
  }
  function calendarError(err) {
    if (err.status === 401) { cloud.forgetCalendarToken(); return new Error("Google's permission has run out. Press Sync again."); }
    if (/accessNotConfigured|SERVICE_DISABLED/i.test(err.reason || "") || /has not been used|is disabled/i.test(err.message || ""))
      return new Error("The Google Calendar API isn't turned on for PopSpell yet. The site owner turns it on once in Google Cloud (see firebase/SETUP.md).");
    if (/insufficient|SCOPE/i.test(err.reason || "")) { cloud.forgetCalendarToken(); return new Error("Google didn't give PopSpell calendar permission. Press Sync again and tick the calendar box."); }
    if (/popup-blocked/.test(err.code || "")) return new Error("Your browser blocked Google's window. Allow pop-ups for PopSpell, then press Sync again.");
    if (/popup-closed|cancelled-popup/.test(err.code || "")) return new Error("Google's window was closed before you allowed calendar access.");
    return err;
  }
  // Lessons from today on go in or move; a pupil with no lesson date has their event taken out.
  // Past lessons are left alone.
  async function gcalSync(token, pupils, opts) {
    let n = 0;
    for (const r of pupils) {
      if (!r.nextLessonDate) await gcalRemove(token, r);
      else if (r.nextLessonDate >= todayKey()) { await gcalPut(token, r, opts); n++; }
    }
    saveCalendarPrefs(Object.assign(calendarPrefs(), { google: true, syncedAt: Date.now() }));
    return n;
  }
  // After a lesson date is saved: keeps Google Calendar up to date once the teacher has synced,
  // while Google's permission lasts. When it has run out, says so rather than opening a window.
  async function calendarAfterSave(r) {
    if (!calendarPrefs().google) return;
    const token = await cloud.calendarToken();
    if (!token) return notice("🗓️ Saved. Your Google Calendar wasn't updated: press Lessons to my calendar, then Sync.");
    try { await gcalSync(token, [r], calendarPrefs()); }
    catch (err) { showError(calendarError(err)); }
  }

  // Length and repeat, then sync to Google Calendar, or a file for any calendar. Remembers the choices.
  // From the class button, everyone on the roster is passed so lessons that were taken off come out too.
  function calendarDialog(pupils, roster = pupils) {
    const single = pupils.length === 1;
    const prefs = calendarPrefs();
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview cal-dialog";
    const when = r => `${new Date(`${r.nextLessonDate}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}${r.lessonTime ? ` at ${r.lessonTime}` : " (all day: no time set)"}`;
    const synced = at => `Last synced ${new Date(at).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}.`;
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>🗓️ ${single ? `${esc(pupils[0].name)}'s lesson` : `${pupils.length} lessons`} to my calendar</h2>
        <button class="btn small" type="button" data-close>Close</button></div>
      <ul class="cal-list">${pupils.map(r => `<li><b>${esc(r.name)}</b> · ${esc(when(r))}</li>`).join("")}</ul>
      <div class="cal-options">
        <label>Lesson length <select data-length>${LESSON_LENGTHS.map(n => `<option value="${n}"${n === Number(prefs.length) ? " selected" : ""}>${n} minutes</option>`).join("")}</select></label>
        <label>Repeat <select data-repeat><option value="once">Just this lesson</option>
          <option value="weekly"${prefs.repeat === "weekly" ? " selected" : ""}>Every week until the summer holidays</option></select></label>
      </div>
      <div class="cal-sync">
        <button class="btn primary" type="button" data-sync>🔄 Sync to my Google Calendar</button>
        <p class="hint" data-sync-status>${prefs.syncedAt ? `${esc(synced(prefs.syncedAt))} ` : ""}Goes into the Google Calendar of ${esc(me.email || "the account you signed in with")}.
          The first time, Google asks you to allow it. After that, saving a lesson date on a pupil's card updates your calendar too.</p>
      </div>
      <p class="cal-or"><b>Or, for Outlook or Apple Calendar:</b></p>
      <div class="row cal-actions">
        <button class="btn" type="button" data-ics>⬇ ${single ? "Download the lesson (.ics)" : "Download all lessons (.ics)"}</button>
      </div>
      <p class="hint">Open the file to add ${single ? "the lesson" : "every lesson"}. If a lesson date changes, add it again: the calendar moves the lesson instead of adding a second one.</p>`;
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    const opts = () => ({ length: Number(dialog.querySelector("[data-length]").value), repeat: dialog.querySelector("[data-repeat]").value });
    dialog.querySelectorAll("select").forEach(el => { el.onchange = () => saveCalendarPrefs(Object.assign(calendarPrefs(), opts())); });
    dialog.querySelector("[data-ics]").onclick = () =>
      downloadICS(pupils.map(r => lessonEvent(r, opts())), single ? `popspell-lesson-${pupils[0].name}` : `popspell-lessons-${current.name}`);
    const status = dialog.querySelector("[data-sync-status]");
    dialog.querySelector("[data-sync]").onclick = e => {
      const b = e.currentTarget;
      b.disabled = true;
      status.textContent = "Asking Google…";
      // Straight from the click, so Google's window isn't blocked
      cloud.calendarToken(true)
        .then(token => { status.textContent = "Adding lessons…"; return gcalSync(token, single ? pupils : roster, opts()); })
        .then(n => { status.textContent = `✓ ${n} lesson${n === 1 ? "" : "s"} in your Google Calendar. ${synced(Date.now())} Saving a lesson date now updates it too.`; })
        .catch(err => { status.textContent = calendarError(err).message; })
        .finally(() => { b.disabled = false; });
    };
    dialog.showModal();
  }

  // The sheet fonts are fetched as soon as the teacher area opens. A font is only fetched once some
  // text uses it, so without this a sheet built before then is measured in a stand-in font: its
  // activities are chosen to fit one page, then it prints taller in the real font and gets shrunk
  const sheetFonts = document.fonts ? Promise.all(["16px Nunito", "700 16px Nunito", "16px Andika", "700 16px Andika"]
    .map(f => document.fonts.load(f).catch(() => null))) : Promise.resolve();
  // How many questions a pupil's sheet keeps once it's fitted to one page, so its answers match
  function keptQuestions(html) {
    const box = document.createElement("div");
    box.innerHTML = `<div class="ws-page">${html}</div>`;
    Object.assign(box.style, { position: "absolute", left: "-10000px", top: "0" });
    document.body.append(box);
    fitPages(box, "ws-activity");
    const n = box.querySelectorAll(".ws-qs > .ws-q").length;
    box.remove();
    return n;
  }
  // Puts a sheet on the page just for printing (or saving as PDF), then removes it.
  // keep ({ title, who, pages }) adds it to Recently printed, with every page made for it
  async function printSheet(className, html, keep = null) {
    if (keep) rememberPrint(Object.assign({ className }, keep));
    const sheet = document.createElement("section");
    sheet.className = `worksheet-print ${className}`;
    sheet.innerHTML = html;
    // Every sheet is printed as pages (.ws-page), each its own A4 page
    if (!sheet.querySelector(":scope > .ws-page, :scope > .pn-page")) sheet.innerHTML = `<div class="ws-page">${html}</div>`;
    document.body.append(sheet);
    document.body.classList.add("printing-worksheet");
    // The logo and Pip have to be loaded before the page is printed
    await Promise.all([...sheet.querySelectorAll("img")].map(img => (img.complete ? null : new Promise(r => { img.onload = img.onerror = r; }))));
    // and the sheet fonts, or the page is measured in a stand-in font of another size and runs over
    await sheetFonts;
    if (document.fonts) await document.fonts.ready;
    fitPages(sheet, className);
    const clean = () => { sheet.remove(); document.body.classList.remove("printing-worksheet"); };
    window.addEventListener("afterprint", clean, { once: true });
    window.print();
  }

  // Printing from the browser itself (Ctrl+P or its menu) while a sheet's preview is open prints the
  // sheet as its Print button would, page by page, not the screen behind it
  window.addEventListener("beforeprint", () => {
    if (document.body.classList.contains("printing-worksheet")) return;
    const previews = [...document.querySelectorAll("dialog.worksheet-preview[open] .sheet-preview-page")];
    if (!previews.length) return;
    const pages = previews.flatMap(p => (p.querySelector(":scope > .ws-page") ? [...p.querySelectorAll(":scope > .ws-page")] : p.children.length ? [p] : []));
    if (!pages.length) return;
    const className = [...previews[0].classList].filter(c => c !== "sheet-preview-page").join(" ");
    const sheet = document.createElement("section");
    sheet.className = `worksheet-print ${className}`;
    sheet.innerHTML = pages.map(p => (p.classList.contains("ws-page") ? p.outerHTML : `<div class="ws-page">${p.innerHTML}</div>`)).join("");
    document.body.append(sheet);
    document.body.classList.add("printing-worksheet");
    fitPages(sheet, className);
    window.addEventListener("afterprint", () => { sheet.remove(); document.body.classList.remove("printing-worksheet"); }, { once: true });
  });

  /* ---------- Recently printed: sheets printed on this device, to print again exactly ---------- */

  // Each print makes new questions, so a lost answer page or a second copy needs the sheet itself.
  // Kept in this browser only, never sent anywhere: the newest 30, with every page made for them
  // (answers too, printed or not).
  const PRINTED_KEY = "popspell-printed";
  const PRINTED_MAX = 30;
  const readPrinted = () => { try { return JSON.parse(localStorage.getItem(PRINTED_KEY)) || []; } catch { return []; } };
  function writePrinted(list) {
    // Drops the oldest until it fits in the browser's storage
    for (let keep = list.length; keep > 0; keep--) {
      try { localStorage.setItem(PRINTED_KEY, JSON.stringify(list.slice(0, keep))); return true; } catch { /* too big: drop one */ }
    }
    try { localStorage.removeItem(PRINTED_KEY); } catch { /* fine */ }
    return false;
  }
  function rememberPrint({ title, who = "", className, pages }) {
    const codes = [...new Set([...pages.matchAll(/Sheet (\d{6}-[A-Z0-9]{1,3})/g)].map(m => m[1]))];
    const entry = { at: Date.now(), title, who: /^everyone$/i.test(who) ? "" : who, cls: current ? current.name : "", className, pages, codes };
    if (writePrinted([entry].concat(readPrinted()).slice(0, PRINTED_MAX)))
      notice(`“${title}” is in Recently printed (Plans & sheets), so you can print the same sheet and its answers again.`);
  }
  // A deleted pupil's sheets go from this device too
  const forgetPrinted = name => writePrinted(readPrinted().filter(e => !sameName(e.who, name)));
  const printedWhen = ms => new Date(ms).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

  function printedHTML() {
    const list = readPrinted();
    return `<div class="work-flow" id="printed">
        <h2>🕘 Recently printed</h2>
        <p class="hint">The last ${PRINTED_MAX} sheets printed on this device, with their answers, so you can print exactly the same sheet again. Kept in this browser only.</p>
        ${list.length ? `<label class="printed-find">Find <input type="search" id="printedSearch" placeholder="Title, pupil, date or code"></label>
        <ul class="printed-list">${list.map((e, i) => `<li data-printed-text="${esc(`${e.title} ${e.who} ${e.cls} ${printedWhen(e.at)} ${e.codes.join(" ")}`.toLowerCase())}">
          <span><b>${esc(e.title)}</b>${e.who ? ` · ${esc(e.who)}` : ""}<br><span class="meta">${esc(printedWhen(e.at))}${e.cls ? ` · ${esc(e.cls)}` : ""}${e.codes.length ? ` · Sheet ${esc(e.codes.join(", "))}` : ""}</span></span>
          <button class="btn small" type="button" data-reprint="${i}">🖨️ Print again</button></li>`).join("")}</ul>
        <p class="hint" id="printedNone" hidden>Nothing printed matches.</p>
        <button class="linklike" type="button" id="printedClear">Clear this list</button>`
        : `<div class="empty">Nothing printed on this device yet. Sheets you print from the Library, Programme or here will be listed.</div>`}
      </div>`;
  }
  function wirePrinted(body) {
    const list = readPrinted();
    const search = body.querySelector("#printedSearch");
    if (search) search.oninput = () => {
      const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      body.querySelectorAll("[data-printed-text]").forEach(li => { li.hidden = !words.every(w => li.dataset.printedText.includes(w)); shown += !li.hidden; });
      body.querySelector("#printedNone").hidden = shown > 0;
    };
    body.querySelectorAll("[data-reprint]").forEach(b => { b.onclick = () => reprintDialog(list[Number(b.dataset.reprint)]); });
    const clear = body.querySelector("#printedClear");
    if (clear) clear.onclick = () => {
      if (!confirm("Clear the list of recently printed sheets on this device?")) return;
      try { localStorage.removeItem(PRINTED_KEY); } catch { /* fine */ }
      body.querySelector("#printed").outerHTML = printedHTML();
      wirePrinted(body);
    };
  }
  // The same pages as before: the pupil's, the tutor's (answers, words to say, lesson plan), or both
  function reprintDialog(entry) {
    const box = document.createElement("div");
    box.innerHTML = entry.pages;
    const pages = [...box.querySelectorAll(":scope > .ws-page")];
    const adult = pages.filter(p => p.classList.contains("ws-adult"));
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>🖨️ ${esc(entry.title)}</h2>
        <label class="check"><input type="checkbox" data-pupil checked${adult.length === pages.length ? " disabled" : ""}> The pupil's pages</label>
        ${adult.length ? `<label class="check"><input type="checkbox" data-adult checked> Pages for you (answers, words to say, plan)</label>` : ""}
        <button class="btn small" type="button" data-close>Close</button>
        <button class="btn small primary" type="button" data-print>Print / Save PDF</button></div>
      <p class="hint">First printed ${esc(printedWhen(entry.at))}${entry.who ? ` for ${esc(entry.who)}` : ""}${entry.codes.length ? ` · Sheet ${esc(entry.codes.join(", "))}` : ""}.</p>
      <section class="sheet-preview-page"></section>`;
    document.body.append(dialog);
    const html = () => {
      const pupil = dialog.querySelector("[data-pupil]").checked, forYou = dialog.querySelector("[data-adult]")?.checked;
      return pages.filter(p => (p.classList.contains("ws-adult") ? forYou : pupil)).map(p => p.outerHTML).join("");
    };
    const render = () => {
      const page = dialog.querySelector(".sheet-preview-page");
      const h = html();
      page.className = `sheet-preview-page ${entry.className}`;
      page.innerHTML = h || `<p class="hint">Tick something to print.</p>`;
      if (h) fitPages(page, entry.className);
    };
    dialog.querySelectorAll("input[type=checkbox]").forEach(el => { el.onchange = render; });
    render();
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.querySelector("[data-print]").onclick = () => { const sheet = html(); dialog.close(); if (sheet) printSheet(entry.className, sheet); };
    dialog.showModal();
  }

  // One handwriting row on four-line ruling: model, grey to trace, dotted to trace, then space to write.
  // Lines follow the letter shapes: top of tall letters, middle (x-height), baseline, and tails.
  // sizeText: size the letters for this text instead (the longest on a sheet, so every row matches)
  function handwritingRow(text, cells = ["model", "grey", "dots", "blank"], wordGap = 0, sizeText = text) {
    const width = 1000 / cells.length;
    const words = sizeText.split(" ").length - 1;
    const size = Math.min(62, (width - 26) / (Math.max(sizeText.length, 2) * 0.56 + words * wordGap));
    const base = 70, mid = base - size * 0.5, top = base - size * 0.74, tail = base + size * 0.26;
    const line = (y, style) => `<line x1="0" x2="1000" y1="${y}" y2="${y}" class="${style}"/>`;
    const word = (x, kind) => kind === "blank" ? "" :
      `<text x="${x + 12}" y="${base}" font-size="${size}" class="ws-${kind}"${wordGap ? ` word-spacing="${(wordGap * size).toFixed(1)}"` : ""}>${esc(text)}</text>`;
    return `<svg class="ws-row" viewBox="0 0 1000 92" role="img" aria-label="${esc(text)}">
      ${line(top, "ws-top")}${line(mid, "ws-mid")}${line(base, "ws-base")}${line(tail, "ws-tail")}
      ${cells.map((kind, i) => (i ? `<line x1="${i * width}" x2="${i * width}" y1="${top - 6}" y2="${tail + 4}" class="ws-sep"/>` : "") + word(i * width, kind)).join("")}
    </svg>`;
  }
  const dotPattern = `<svg width="0" height="0" style="position:absolute"><defs>
    <pattern id="wsDots" width="3.2" height="3.2" patternUnits="userSpaceOnUse"><circle cx="1.6" cy="1.6" r="0.95" fill="#555"/></pattern></defs></svg>`;

  function handwritingHTML(who, list) {
    return `${dotPattern}${sheetHead(`${list.title} · handwriting`, who, englandOnly(list.id) ? EN_TAG : "")}
      <p>Look at the word and say its sounds. Trace the grey word, then the dotted word, then write it on your own.</p>
      ${list.items.map(item => handwritingRow(item.spelling)).join("")}`;
  }

  function sentencesHTML(who, list) {
    const sentences = window.SENTENCES || {};
    const rows = list.items.filter(item => sentences[item.spelling.toLowerCase()]).map((item, i) => {
      const sentence = sentences[item.spelling.toLowerCase()];
      const blanked = esc(sentence).replace(new RegExp(`\\b${item.spelling}\\b`, "i"), `<span class="ws-blank"></span>`);
      return `<div class="ws-sentence ws-drop"><p><b>${i + 1}.</b> ${blanked}</p>${handwritingRow("", ["blank"])}</div>`;
    });
    return `${sheetHead(`${list.title} · sentences`, who, englandOnly(list.id) ? EN_TAG : "")}
      <p>Words to use: <b>${list.items.map(i => esc(i.spelling)).join(", ")}</b></p>
      <p>Fill in the missing word. Then write the whole sentence on the lines, with a capital letter and a full stop.</p>
      ${rows.join("")}
      <div class="ws-sentence"><p><b>Your turn:</b> write a sentence of your own using one of the words.</p>${handwritingRow("", ["blank"])}</div>`;
  }

  /* ---------- Practice sheet: one child's paper half of a lesson ---------- */

  // A word in the phoneme colours teachers use with magnetic letters: single vowel letters red,
  // consonants blue, and sounds written with two or more letters (including a_e) green
  function colourWord(spelling) {
    const a = typeof spelling === "string" ? P().analyse(spelling) : spelling; // or an item, split as its list writes it
    const tokens = [...new Set(a.chunks.map(ch => ch.g))].map(g => a.chunks.filter(ch => ch.g === g));
    const kind = parts => {
      const text = parts.map(p => p.text).join("");
      if (parts.length > 1 || text.length > 1) return "ps-multi";
      const ch = text.toLowerCase(), first = parts[0] === a.chunks[0];
      return "aeiou".includes(ch) || (ch === "y" && !first) ? "ps-vowel" : "ps-cons";
    };
    const cls = new Map(tokens.map(parts => [parts[0].g, kind(parts)]));
    return a.chunks.map(ch => `<span class="${cls.get(ch.g)}">${esc(ch.text)}</span>`).join("");
  }
  // The same order every time for the same child and list, so the preview is what prints
  function seededShuffle(items, seedText) {
    let seed = [...seedText].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
    const rand = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    return Object.assign(out, { rand });
  }
  // The sound the list is about: the grapheme found in the most of its words (a longer one wins a tie)
  function listFocus(list) {
    const count = new Map();
    list.items.forEach(it => new Set(it.tokens).forEach(t => count.set(t, (count.get(t) || 0) + 1)));
    // A list that names its sounds (an EA block names several spellings of one sound): the one most of its words use
    const own = Array.isArray(list.focus) && list.focus.length ? list.focus : null;
    return [...count.entries()].filter(([t]) => !own || own.includes(t)).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0]?.[0] || "";
  }
  // Other ways to write the same sound, for "circle the right spelling"
  const SOUND_ALTS = [["ee", "ea", "y", "ey", "e_e", "ie", "e"], ["ai", "ay", "a_e", "a", "ei", "eigh"], ["igh", "ie", "y", "i_e", "i"],
    ["oa", "ow", "o_e", "oe", "o"], ["oo", "ew", "ue", "u_e", "ou"], ["ou", "ow"], ["oi", "oy"], ["ar", "a"], ["or", "aw", "au", "ore", "al"],
    ["er", "ir", "ur", "or", "ear"], ["air", "are", "ear"], ["ck", "k", "c"], ["ch", "tch"], ["ge", "dge", "j"], ["s", "ss", "c", "ce", "se"],
    ["f", "ff", "ph"], ["l", "ll", "le", "el"], ["sh", "ch", "ti", "ci"], ["n", "kn", "gn"], ["r", "wr"]];
  function wrongSpellings(item, focus) {
    const a = P().analyse(item.spelling);
    const out = new Set();
    item.tokens.forEach((t, g) => {
      if (focus && t !== focus) return;
      const set = SOUND_ALTS.find(s => s.includes(t));
      (set || []).filter(alt => alt !== t).forEach(alt => {
        const parts = a.chunks.map(ch => (ch.g !== g ? ch.text : ch.split === "end" ? (alt.includes("_") ? "e" : "") : alt.replace(/_e$/, "")));
        const w = parts.join("");
        if (w && w !== item.spelling) out.add(w);
      });
    });
    return [...out];
  }
  // A small word search: words across and down only, so it stays readable for young children
  function wordSearch(words, rand, size = 9) {
    const grid = Array.from({ length: size }, () => Array(size).fill(""));
    const placed = [];
    for (const w of words.map(x => x.toLowerCase()).filter(x => x.length <= size)) {
      for (let tries = 0; tries < 60; tries++) {
        const down = rand() < 0.5, r = Math.floor(rand() * (down ? size - w.length + 1 : size)), c = Math.floor(rand() * (down ? size : size - w.length + 1));
        const cells = [...w].map((ch, k) => [down ? r + k : r, down ? c : c + k, ch]);
        if (cells.every(([y, x, ch]) => !grid[y][x] || grid[y][x] === ch)) { cells.forEach(([y, x, ch]) => { grid[y][x] = ch; }); placed.push(w); break; }
      }
      if (placed.length >= 6) break;
    }
    const fill = "abcdefghijklmnoprstuwy";
    grid.forEach(row => row.forEach((v, x) => { if (!v) row[x] = fill[Math.floor(rand() * fill.length)]; }));
    return { placed, html: `<table class="ps-search">${grid.map(row => `<tr>${row.map(ch => `<td>${ch}</td>`).join("")}</tr>`).join("")}</table>` };
  }

  // Three looks, so a sheet suits the child holding it: younger (P1–P4, Reception–Year 4), middle
  // (P5–P7, Years 5–6) and older (S1 up, Year 7 up). Each list has its own theme and its own mix
  // of activities, so no two lessons' sheets feel the same.
  const SHEET_BANDS = [["young", "Younger (P1–P4)"], ["middle", "Middle (P5–P7)"], ["older", "Older (S1 and up)"]];
  const SHEET_THEMES = {
    young: [["space", "🚀", "Space mission", "#5b4bdb"], ["ocean", "🐠", "Under the sea", "#0b8fc4"], ["jungle", "🐒", "Jungle trek", "#2f8f3a"],
      ["dino", "🦕", "Dinosaur dig", "#c26a12"], ["castle", "🏰", "Castle quest", "#b02a6b"], ["farm", "🐄", "Farm day", "#7a5a12"]],
    middle: [["detective", "🔍", "Case file", "#24456e"], ["explorer", "🧭", "Expedition log", "#1d6b52"], ["sport", "⚽", "Training session", "#b8322a"],
      ["arcade", "🎮", "Level up", "#6a2fb8"], ["lab", "🧪", "Word lab", "#0f7a8a"]],
    older: [["plain", "", "Spelling workout", "#0b2e6b"]]
  };
  // The CfE level a ready lesson is written for, as a sheet's age look
  const bandForLevel = level => {
    const l = String(level || "");
    if (/Third|Fourth|Senior|Year (7|8|9|1[01])|Key stage [34]/i.test(l)) return "older";
    if (/Second|Year [56]/i.test(l)) return "middle";
    return "young";
  };
  const bandFor = yearGroup => {
    const y = String(yearGroup || "");
    if (/^S\d|^Y(7|8|9|1[01])$|Year (7|8|9|1[01])/i.test(y)) return "older";
    if (/^P[5-7]$|^Y[56]$|Year [56]/i.test(y)) return "middle";
    return "young";
  };

  // Each activity: the bands it suits, and a builder that returns its HTML (or "" when the list
  // can't support it). ctx holds the list, its focus sound and a seeded shuffle.
  const SHEET_ACTIVITIES = {
    build: { bands: ["young", "middle", "older"], build: c => `${c.step(c.band === "older" ? "Look, say, cover, write, check" : "Read it, build it, write it")}
      <p class="ps-how">${c.band === "older" ? "Notice the coloured parts. Cover the word, write it from memory, then check." : "Read each word. Build it with your letters, then cover it, write it and check it."}</p>
      <table class="ps-lscwc"><thead><tr><th>Word</th>${c.band === "young" ? "<th>Built it</th>" : ""}<th>Write it</th><th>Write it again</th><th>✓</th></tr></thead>
        <tbody>${c.shuffle(c.words, "lscwc").slice(0, c.band === "young" ? 4 : 5).map(w => `<tr><td class="ps-word">${colourWord(w)}</td>${c.band === "young" ? '<td class="ps-box">☐</td>' : ""}<td></td><td></td><td class="ps-box">☐</td></tr>`).join("")}</tbody></table>` },
    gaps: { bands: ["young", "middle"], build: c => {
      const items = c.shuffle(c.items, "gaps").filter(it => it.tokens.includes(c.focus)).slice(0, 6);
      if (items.length < 3) return "";
      const blank = it => { const a = P().analyse(it.spelling), g = it.tokens.indexOf(c.focus);
        return a.chunks.map(ch => (ch.g === g ? `<span class="ps-gap">${"_".repeat(ch.text.length)}</span>` : esc(ch.text))).join(""); };
      return `${c.step("Fill in the missing sound")}<p class="ps-how">Each word is missing <b class="ps-multi">${esc(c.focus.replace("_", "…"))}</b>. Say the word, then write the missing letters.</p>
        <div class="ps-gaps">${items.map((it, i) => `<p><b>${i + 1}.</b> ${blank(it)}</p>`).join("")}</div>`; } },
    circle: { bands: ["young", "middle", "older"], build: c => {
      const many = c.band === "older" ? 2 : 1;
      const rows = c.shuffle(c.items, "circle").map(it => { const wrong = wrongSpellings(it, c.focus).slice(0, many);
        return wrong.length ? c.shuffle([it.spelling, ...wrong], `circle${it.spelling}`) : null; }).filter(Boolean).slice(0, 6);
      if (rows.length < 3) return "";
      return `${c.step(c.band === "young" ? "Circle the right spelling" : "Which spelling is right?")}<div class="ps-choices">${rows.map((o, i) => `<p><b>${i + 1}.</b> ${o.map(w => `<span>${esc(w)}</span>`).join("")}</p>`).join("")}</div>`; } },
    sentence: { bands: ["young", "middle", "older"], build: c => {
      const items = c.shuffle(c.items, "sent").filter(it => c.sentenceFor(it)).slice(0, c.band === "young" ? 3 : 4);
      if (items.length < 3) return "";
      return `${c.step("Finish the sentence")}<p class="ps-bank">${c.shuffle(items.map(it => it.spelling), "bank").map(w => `<span>${esc(w)}</span>`).join("")}</p>
        ${items.map((it, i) => `<p class="ps-sentence"><b>${i + 1}.</b> ${esc(c.sentenceFor(it)).replace(new RegExp(`\\b${it.spelling}\\b`, "i"), '<span class="ws-blank"></span>')}</p>`).join("")}`; } },
    hunt: { bands: ["young", "middle"], build: c => {
      const s = wordSearch(c.shuffle(c.words, "hunt").slice(0, 8), c.shuffle([], "huntgrid").rand, c.band === "young" ? 8 : 10);
      if (s.placed.length < 4) return "";
      return `${c.step(c.band === "young" ? "Word hunt" : "Word search")}<div class="ps-hunt">${s.html}<div><p class="ps-how">Find these words. They go across → or down ↓.</p>
        <ul class="ps-find">${s.placed.map(w => `<li>☐ ${esc(w)}</li>`).join("")}</ul></div></div>`; } },
    scramble: { bands: ["young", "middle", "older"], build: c => {
      const items = c.shuffle(c.items, "scr").filter(it => it.spelling.length >= 3 && it.spelling.length <= 9).slice(0, 5);
      if (items.length < 3) return "";
      // Younger children unscramble whole sounds (tiles); older ones unscramble letters
      const mix = it => { const parts = c.band === "young" ? P().analyse(it.spelling).chunks.map(ch => ch.text) : [...it.spelling];
        let out = c.shuffle(parts, `scr${it.spelling}`); if (out.join("") === it.spelling) out = out.slice(1).concat(out[0]); return out; };
      return `${c.step(c.band === "young" ? "Mixed-up sounds" : "Unscramble")}<p class="ps-how">${c.band === "young" ? "Put the sound tiles in order to make a word from the list." : "Rearrange the letters to spell a word from the list."}</p>
        <div class="ps-scramble">${items.map((it, i) => `<p><b>${i + 1}.</b> ${mix(it).map(x => `<span class="ps-tile">${esc(x)}</span>`).join("")} <span class="ps-line"></span></p>`).join("")}</div>`; } },
    code: { bands: ["young", "middle"], build: c => {
      const items = c.shuffle(c.items, "code").filter(it => it.spelling.length <= 7).slice(0, 3);
      if (items.length < 3) return "";
      const letters = [...new Set(items.flatMap(it => [...it.spelling.toLowerCase()]))].sort();
      const SYMBOLS = ["★", "●", "▲", "■", "◆", "♥", "☀", "☂", "♣", "♠", "✿", "☾", "✚", "◐", "✦", "⬟"];
      const key = new Map(letters.map((l, i) => [l, SYMBOLS[i % SYMBOLS.length]]));
      return `${c.step("Code breaker")}<p class="ps-how">Use the key to crack each secret word.</p>
        <div class="ps-key">${letters.map(l => `<span><b>${key.get(l)}</b> = ${esc(l)}</span>`).join("")}</div>
        <div class="ps-code">${items.map((it, i) => `<p><b>${i + 1}.</b> ${[...it.spelling.toLowerCase()].map(l => `<span class="ps-sym">${key.get(l)}</span>`).join("")} <span class="ps-line"></span></p>`).join("")}</div>`; } },
    count: { bands: ["young"], build: c => {
      const items = c.shuffle(c.items, "count").slice(0, 6);
      return `${c.step("Count the sounds")}<p class="ps-how">Say each word slowly. Draw a dot for each sound, then write how many.</p>
        <div class="ps-count">${items.map(it => `<p><span class="ps-cw">${esc(it.spelling)}</span> <span class="ps-dots"></span> <span class="ps-num">□</span></p>`).join("")}</div>`; } },
    clues: { bands: ["middle", "older"], build: c => {
      const items = c.shuffle(c.items, "clue").filter(it => c.sentenceFor(it) && it.spelling.length <= 10).slice(0, 4);
      if (items.length < 3) return "";
      return `${c.step(c.band === "older" ? "Fill the grid" : "Word boxes")}<p class="ps-how">Read the clue. Write the missing word, one letter in each box. The first letter is there to help.</p>
        ${items.map((it, i) => `<div class="ps-clue"><p><b>${i + 1}.</b> ${esc(c.sentenceFor(it)).replace(new RegExp(`\\b${it.spelling}\\b`, "i"), "_____")}</p>
          <div class="ps-boxes">${[...it.spelling].map((ch, k) => `<span>${k === 0 ? esc(ch) : ""}</span>`).join("")}</div></div>`).join("")}`; } },
    sort: { bands: ["middle", "older"], build: c => {
      if (!c.contrast) return "";
      const mine = c.shuffle(c.items, "sortA").slice(0, 5).map(it => it.spelling);
      const other = c.shuffle(c.contrast.items, "sortB").slice(0, 5).map(it => it.spelling);
      const all = c.shuffle(mine.concat(other), "sortAll");
      const head = list => esc(listFocus(list).replace("_", "…"));
      return `${c.step("Sort the words")}<p class="ps-how">The same sound can be spelled in different ways. Write each word in the right column.</p>
        <p class="ps-bank">${all.map(w => `<span>${esc(w)}</span>`).join("")}</p>
        <table class="ps-sort"><thead><tr><th>${head(c.list)}</th><th>${head(c.contrast)}</th></tr></thead><tbody>${"<tr><td></td><td></td></tr>".repeat(5)}</tbody></table>`; } },
    proofread: { bands: ["middle", "older"], build: c => {
      const items = c.shuffle(c.items, "proof").filter(it => c.sentenceFor(it) && wrongSpellings(it, c.focus).length).slice(0, 4);
      if (items.length < 3) return "";
      return `${c.step("Spot the mistake")}<p class="ps-how">One word in each sentence is spelled wrongly. Circle it, then write it correctly.</p>
        ${items.map((it, i) => `<p class="ps-sentence"><b>${i + 1}.</b> ${esc(c.sentenceFor(it)).replace(new RegExp(`\\b${it.spelling}\\b`, "i"), esc(wrongSpellings(it, c.focus)[0]))} <span class="ps-line"></span></p>`).join("")}`; } },
    speed: { bands: ["middle", "older"], build: c => {
      const words = c.shuffle(c.words, "speed").slice(0, 12);
      if (words.length < 8) return "";
      return `${c.step("Speed read")}<p class="ps-how">Read the grid aloud as fast as you can without mistakes. Ask someone to time you. Try again and beat your time.</p>
        <table class="ps-speed"><tbody>${[0, 1, 2].map(r => `<tr>${words.slice(r * 4, r * 4 + 4).map(w => `<td>${esc(w)}</td>`).join("")}</tr>`).join("")}</tbody></table>
        <p class="ps-how">Time 1: ______ &nbsp; Time 2: ______ &nbsp; Time 3: ______</p>`; } }
  };
  // EA Literacy Stages 4 to 7 (Phonics into spelling): the spelling log pupils keep for each list (read and say the word,
  // the sounds I hear in Elkonin boxes, write it, check it, the tricky part and the strategy that helped), and a phoneme
  // chart: one column for each spelling of the block's sound, to sort the list's words into and add more of their own.
  const isEA47 = id => /^ea(45|56|67)-/.test(String(id || ""));
  const EA47_SHEET = {
    log: c => {
      const items = c.shuffle(c.items, "log").slice(0, c.band === "young" ? 5 : 6);
      return `${c.step("My spelling log")}<p class="ps-how">Read each word and say it. Draw a dot in a box for each sound you hear, then cover the word, write it and check it, letter by letter. Which part is tricky? Which strategy helped you?</p>
      <table class="ps-lscwc ps-log"><thead><tr><th>Read and say</th><th>Sounds I hear</th><th>Write it</th><th>✓</th><th>Tricky part · strategy</th></tr></thead>
        <tbody>${items.map(it => `<tr><td class="ps-word">${colourWord(it)}</td><td><span class="ps-elk">${it.tokens.map(() => "<i></i>").join("")}</span></td><td></td><td class="ps-box">☐</td><td></td></tr>`).join("")}</tbody></table>`;
    },
    chart: c => {
      const focus = (Array.isArray(c.list.focus) ? c.list.focus : []).filter(g => c.items.some(it => it.tokens.includes(g)));
      if (focus.length < 2) return "";
      const cols = focus.slice(0, 5);
      const example = g => c.items.find(it => it.tokens.includes(g));
      const shown = new Set(cols.map(g => example(g).spelling));
      const bank = c.shuffle(c.items.filter(it => !shown.has(it.spelling) && it.tokens.some(t => cols.includes(t))), "chart").slice(0, 8).map(it => it.spelling);
      return `${c.step("Phoneme chart")}<p class="ps-how">The same sound, spelled in different ways. Write each word in the right column, then add words of your own.</p>
        ${bank.length ? `<p class="ps-bank">${bank.map(w => `<span>${esc(w)}</span>`).join("")}</p>` : ""}
        <table class="ps-sort ps-chart"><thead><tr>${cols.map(g => `<th>${esc(g.replace("_", "–"))}<br><small>${esc(example(g).spelling)}</small></th>`).join("")}</tr></thead>
        <tbody>${`<tr>${cols.map(() => "<td></td>").join("")}</tr>`.repeat(3)}</tbody></table>`;
    }
  };
  // The last activity is always the child's own writing
  const SHEET_FINISH = {
    young: c => `${c.step("Draw and write")}<p class="ps-how">Pick a word from the sheet. Draw it in the box, then write a sentence about it.</p>
      <div class="ps-draw"></div><div class="ps-lines"><span></span><span></span></div>`,
    middle: c => `${c.step("Your sentences")}<p class="ps-how">Write two sentences, each using a word from this sheet. Use a capital letter and a full stop.</p><div class="ps-lines"><span></span><span></span></div>`,
    older: c => `${c.step("Use the words")}<p class="ps-how">Write a short paragraph (three or four sentences) using at least three words from this sheet. Underline the spelling pattern in each.</p><div class="ps-lines"><span></span><span></span><span></span></div>`
  };

  // A lesson's practice sheet for a spelling list: the same for every child of that age, so a teacher
  // can keep copies in a folder. band: "young", "middle" or "older".
  function practiceSheetHTML(who, list, { band = "young" } = {}) {
    if (!SHEET_THEMES[band]) band = "young";
    const sentences = window.SENTENCES || {};
    const focus = listFocus(list);
    const seedOf = key => `${list.id}|${band}|${key}`;
    const themes = SHEET_THEMES[band];
    const theme = themes[seededShuffle(themes.map((_, i) => i), seedOf("theme"))[0]];
    // Another list whose sound is spelled differently, for sorting (ee and ea, ai and ay…)
    const alts = SOUND_ALTS.find(set => set.includes(focus)) || [];
    const contrast = Object.values(P().LISTS).find(l => l.id !== list.id && l.items && l.items.length >= 5 && alts.includes(listFocus(l)) && listFocus(l) !== focus && listFocus(l).length > 1) || null;
    const ctx = { list, band, focus, contrast, items: list.items, words: list.items.map(it => it.spelling),
      shuffle: (arr, key) => seededShuffle(arr, seedOf(key)),
      sentenceFor: it => { const s = sentences[it.spelling.toLowerCase()]; return s && new RegExp(`\\b${it.spelling}\\b`, "i").test(s) ? s : ""; },
      // numbered once the sheet's activities are chosen
      step: title => `<h2 class="ps-step"><span>§</span>${title}</h2>` };
    // build first (it teaches the words), then the others in an order of the list's own
    const pool = Object.keys(SHEET_ACTIVITIES).filter(k => k !== "build" && SHEET_ACTIVITIES[k].bands.includes(band));
    const order = seededShuffle(pool, seedOf("mix"));
    // Always blank, so every printed copy matches the ones kept in the teacher's folder
    const line = `${nameDate()}${englandOnly(list.id) ? EN_TAG : ""}`;
    const head = brandHead(band === "older" ? list.title : `${theme[1]} ${theme[2]}: ${list.title}`, line);
    const sheet = parts => {
      let n = 0;
      return `${head}<div class="ps-sheet ps-${band} ps-theme-${theme[0]}" style="--ps-accent:${theme[3]}">
      ${list.tip ? `<p class="ps-tip"><b>${band === "older" ? "Spelling pattern" : band === "middle" ? "The pattern" : "Today's sound"}:</b> ${esc(list.tip)}</p>` : ""}
      ${parts.join("")}${SHEET_FINISH[band](ctx)}
      <p class="ps-self">${band === "older" ? "Words I still find tricky: ______________________________" : band === "middle" ? "Rate your work: ☆ ☆ ☆ ☆ ☆" : "How did I do? &nbsp; 😀 &nbsp; 🙂 &nbsp; 😐 &nbsp; (circle one)"}</p>
      </div>`.replace(/<span>§<\/span>/g, () => `<span>${++n}</span>`);
    };
    // One A4 page: activities are added while the sheet still fits, measured as it will print.
    // An EA Stages 4 to 7 list starts with the EA spelling log, then the phoneme chart for its sound.
    const ea47 = isEA47(list.id);
    const parts = [ea47 ? EA47_SHEET.log(ctx) : SHEET_ACTIVITIES.build.build(ctx)];
    if (ea47) { const chart = EA47_SHEET.chart(ctx); if (chart && sheetHeight(sheet(parts.concat(chart))) <= PAGE_H * 0.97) parts.push(chart); }
    for (const key of order) {
      if (parts.length >= 4) break;
      const html = SHEET_ACTIVITIES[key].build(ctx);
      if (html && sheetHeight(sheet(parts.concat(html))) <= PAGE_H * 0.97) parts.push(html);
    }
    return sheet(parts);
  }
  // How tall a sheet prints, laid out at the printed page's width
  let sheetMeasure = null;
  function sheetHeight(html) {
    if (!sheetMeasure) {
      sheetMeasure = document.createElement("section");
      sheetMeasure.className = "sheet-preview-page ws-measure ws-literacy";
      Object.assign(sheetMeasure.style, { position: "absolute", left: "-10000px", top: "0", width: `${PAGE_W}px`, padding: "0", margin: "0", minHeight: "0", boxShadow: "none", visibility: "hidden" });
    }
    if (!sheetMeasure.isConnected) document.body.append(sheetMeasure);
    sheetMeasure.innerHTML = html + FOOT;
    return sheetMeasure.scrollHeight;
  }
  // Letters that start with the same movement are practised together, so each movement is learned once
  const LETTER_FAMILIES = [
    ["curly", "Curly letters", "Most start like c, at the top, curling back round anticlockwise (e starts with a line across).", "cadgoqesf"],
    ["ladder", "Long ladder letters", "Start at the top and go straight down.", "litujy"],
    ["bouncy", "Down and bounce letters", "Go down, then back up the same line and over.", "rnmhbkp"],
    ["zigzag", "Zigzag letters", "Start at the top and go in straight lines, changing direction at each point.", "zvwx"]];
  const CHECK_LETTERS = `<p class="ws-check"><b>Check your letters:</b> ☐ I started each one in the right place &nbsp; ☐ they sit on the line &nbsp; ☐ tall letters and tails are the right size</p>`;
  function letterFormationHTML(who, family = "") {
    const fams = LETTER_FAMILIES.filter(f => !family || f[0] === family);
    const rows = letters => [...letters].map(c => handwritingRow(`${c} ${c} ${c}`, ["model", "grey", "dots", "blank"])).join("");
    return `${dotPattern}${sheetHead(family ? `Letter formation: ${fams[0][1].toLowerCase()}` : "Letter formation", who)}
      <p>Form each letter the way you've been shown, starting in the right place. Trace the grey letters, then the dotted ones, then write your own.${family ? "" : " Letters that start with the same movement come together: curly, long ladder, down and bounce, then zigzag letters."}</p>
      ${family ? `<h2 class="ws-sub">${fams[0][1]} (${[...fams[0][3]].join(" ")}): ${fams[0][2]}</h2>${rows(fams[0][3])}` : `<div class="ws-compact">${fams.map(f => rows(f[3])).join("")}</div>`}
      ${family ? CHECK_LETTERS : ""}`;
  }

  // Size and spacing (First level): copy short sentences, with a finger space modelled between words
  const SPACING_SENTENCES = ["The dog ran up the hill.", "I can see a big red bus.", "My cat likes to sleep in the sun.",
    "We went to the park on Monday.", "The frog sat on a log.", "Sam has a new blue kite."];
  function spacingHTML(who) {
    const longest = SPACING_SENTENCES.reduce((a, b) => (b.length > a.length ? b : a));
    return `${dotPattern}${sheetHead("Size and spacing: copying sentences", who)}
      <p>Copy each sentence on the lines under it. Tall letters reach the top line, small letters sit between the middle line and the bottom line, tails hang below, and leave a finger space between words.</p>
      ${SPACING_SENTENCES.map((t, i) => `<div class="ws-copy"><p><b>${i + 1}.</b></p>${handwritingRow(t, ["model"], 0.5, longest)}${handwritingRow("", ["blank"])}</div>`).join("")}
      <div class="ws-copy"><p><b>Your turn:</b> write a sentence of your own, with finger spaces.</p>${handwritingRow("", ["blank"])}</div>
      <p class="ws-check"><b>Check your writing:</b> ☐ tall letters reach the top line &nbsp; ☐ tails go below the line &nbsp; ☐ small letters are all the same size &nbsp; ☐ a finger space between words</p>`;
  }

  // Joining letters (Years 3 and 4 / P4–P5): each pair with a guide showing where the join goes, to trace
  // and then write. The guide doesn't impose one joined style: schools use different handwriting schemes.
  // Letter widths measured in the reading font, so each join guide meets its letters
  let glyphCtx = null;
  const glyphWidth = (ch, size) => {
    glyphCtx = glyphCtx || document.createElement("canvas").getContext("2d");
    glyphCtx.font = `${size}px ${getComputedStyle(document.documentElement).getPropertyValue("--reading-font") || "sans-serif"}`;
    return glyphCtx.measureText(ch).width;
  };
  const JOINS = [["diagonal", "a", "n"], ["diagonal", "i", "n"], ["diagonal", "u", "n"], ["diagonal", "a", "i"],
    ["horizontal", "o", "n"], ["horizontal", "w", "i"], ["horizontal", "r", "i"], ["horizontal", "o", "i"]];
  function joinRow([kind, a, b]) {
    const size = 56, base = 70, mid = base - size * 0.5, top = base - size * 0.74, tail = base + size * 0.26, cell = 250;
    const line = (y, style) => `<line x1="0" x2="1000" y1="${y}" y2="${y}" class="${style}"/>`;
    const pair = (x, ink) => {
      const ax = x + 40, aEnd = ax + glyphWidth(a, size) - size * 0.06;
      const bx = aEnd + size * 0.42;
      // A diagonal join runs from the bottom of the first letter up to the middle line; a horizontal one along the middle line
      const join = kind === "diagonal" ? `M${aEnd},${base - 1} Q${aEnd + size * 0.22},${base - 1} ${bx + size * 0.08},${mid + 3}`
        : `M${aEnd},${mid + 3} L${bx + size * 0.08},${mid + 3}`;
      return `<text x="${ax}" y="${base}" font-size="${size}" class="ws-${ink}">${a}</text>
        <path d="${join}" class="ws-join ws-join-${ink}"/>
        <text x="${bx}" y="${base}" font-size="${size}" class="ws-${ink}">${b}</text>`;
    };
    return `<svg class="ws-row" viewBox="0 0 1000 92" role="img" aria-label="${kind} join: ${a}${b}">
      ${line(top, "ws-top")}${line(mid, "ws-mid")}${line(base, "ws-base")}${line(tail, "ws-tail")}
      ${pair(0, "model")}<line x1="${cell}" x2="${cell}" y1="${top - 6}" y2="${tail + 4}" class="ws-sep"/>${pair(cell, "grey")}
      ${[2, 3].map(i => `<line x1="${i * cell}" x2="${i * cell}" y1="${top - 6}" y2="${tail + 4}" class="ws-sep"/>`).join("")}
    </svg>`;
  }
  const JOIN_WORDS = ["and", "rain", "win", "oil"];
  function joinsHTML(who) {
    return `${dotPattern}${sheetHead("Joining letters", who)}
      <p>Look at the join between the two letters, trace it, then write the pair joined in the empty boxes. Use the joins your school teaches: the dotted line shows where the join goes.</p>
      <h2 class="ws-sub">Diagonal joins: from the bottom of the first letter up to the next</h2>
      ${JOINS.filter(j => j[0] === "diagonal").map(joinRow).join("")}
      <h2 class="ws-sub">Horizontal joins: along the middle line, from o, r, v and w</h2>
      ${JOINS.filter(j => j[0] === "horizontal").map(joinRow).join("")}
      <h2 class="ws-sub">Now write these words joined</h2>
      ${JOIN_WORDS.map(w => handwritingRow(w, ["model", "blank", "blank"])).join("")}`;
  }

  // Paper-only sheets, found in the Library, used by ready lessons and printed from Plans & sheets
  const PAPER = {
    "letter-formation": { title: "Letter formation (a–z)", level: "Early", html: who => letterFormationHTML(who),
      detail: "Trace and write every lower-case letter on four-line ruling, in families of letters that start the same way." },
    ...Object.fromEntries(LETTER_FAMILIES.map(([key, name, how, letters]) => [`letter-family-${key}`, { title: `Letter formation: ${name.toLowerCase()}`, level: "Early",
      html: who => letterFormationHTML(who, key), detail: `${[...letters].join(", ")}. ${how}` }])),
    "handwriting-spacing": { title: "Size and spacing: copying sentences", level: "First", html: who => spacingHTML(who),
      detail: "Copy short sentences: tall letters to the top line, tails below, a finger space between words." },
    "handwriting-joins": { title: "Joining letters", level: "First", html: who => joinsHTML(who),
      detail: "Trace the join between letter pairs (diagonal and horizontal), then write them and some words joined." }
  };
  Object.values(PAPER).forEach(sheet => { sheet.build = who => ({ pupil: sheet.html(who) }); sheet.subject = "Literacy"; sheet.strand = "Handwriting"; });
  // The worksheets for lessons taught with objects, talk or writing (paper-sheets.js), placed by their lesson
  const PAPER_KIT = { sheetHead: (...a) => sheetHead(...a), brandHead: (...a) => brandHead(...a), handwritingRow: (...a) => handwritingRow(...a), esc,
    phonicsWords: () => phonicsCheckWords() };
  Object.values((window.PopPaper && window.PopPaper.sheets) || {}).forEach(sh => {
    const l = window.PopLessons && window.PopLessons.get(sh.lesson);
    // Sheets for England's own lessons say so in their header
    const kit = l && l.england && !l.cfe ? Object.assign({}, PAPER_KIT, { sheetHead: (t, w, extra = "") => sheetHead(t, w, extra + EN_TAG) }) : PAPER_KIT;
    PAPER[sh.id] = { title: sh.title, detail: sh.detail, lesson: sh.lesson, needsAdult: !!sh.needsAdult,
      level: l ? l.level : "", subject: l ? l.subject : "Literacy", strand: l ? l.strand : "Writing: creating texts", england: !!(l && l.england && !l.cfe),
      build: who => { const b = sh.build(who, kit), code = sheetCode();
        return Object.assign({}, b, { pupil: ageLook(withCode(b.pupil, code), bandForLevel(l && l.level)), answers: b.answers ? withCode(b.answers + afterMarkingHTML(l), code) : b.answers }); },
      html: who => ageLook(sh.build(who, kit).pupil, bandForLevel(l && l.level)) };
  });
  const isPaper = id => Boolean(PAPER[id]);
  // The paper sheets a lesson hands out: any in its own work, and any made for it
  const lessonPapers = l => [...new Set(l.use.filter(isPaper).concat(Object.values(PAPER).filter(p => p.lesson === l.id).map(p => Object.keys(PAPER).find(k => PAPER[k] === p))))];

  function printLetters() {
    printSheet("ws-literacy", letterFormationHTML(""));
  }

  function worksheetSpec(who, plan, mode) {
    if (isPaper(plan.list)) return { className: "ws-literacy", html: PAPER[plan.list].html(who) };
    const list = catalogueList(plan.list);
    if (!list) return null;
    if (mode === "practice") return { className: "ws-literacy", html: practiceSheetHTML(who, list, { band: plan.band }) };
    if (mode === "handwriting") return { className: "ws-literacy", html: handwritingHTML(who, list) };
    if (mode === "sentences") return { className: "ws-literacy", html: sentencesHTML(who, list) };
    const fresh = mode === "key" || mode === "dictation" || mode === "mapping" ? (list.checks || []) : [];
    const row = (item, i) => mode === "key"
      ? `<tr><td>${i + 1}</td><td>${esc(item.spelling)}</td><td>${esc(item.tokens.join(" · "))}</td><td class="ws-err">S G W P H</td></tr>`
      : mode === "dictation"
        ? `<tr data-grow><td>${i + 1}</td><td class="write-line"></td><td class="check-box">□</td></tr>`
        : `<tr><td>${i + 1}</td><td><div class="sound-boxes">${item.tokens.map(() => "<span></span>").join("")}</div></td>
          <td class="check-box">□</td></tr>`;
    const lines = list.items.map(row).join("") + (fresh.length
      ? `<tr class="ws-new"><td colspan="${mode === "key" ? 4 : 3}"><b>New words</b>: ${mode === "key" ? "not practised, to see if the pupil can use the same sounds" : "use the sounds you know"}</td></tr>${fresh.map((item, i) => row(item, list.items.length + i)).join("")}` : "");
    const html = `${mode === "key" ? brandHead(`Words to say: ${list.title}`, `For the adult, not the pupil.${who && who !== "Everyone" ? ` &nbsp; ${esc(who)}` : ""} &nbsp; <b>Date:</b> ${esc(plan.from)}${englandOnly(plan.list) ? EN_TAG : ""}`)
      : brandHead(list.title, `<b>Pupil:</b> ${esc(!who || who === "Everyone" ? "____________________" : who)}
        ${current ? `&nbsp; <b>Class:</b> ${esc(current.name)}` : ""} &nbsp; <b>Date:</b> ${esc(plan.from)}${englandOnly(plan.list) ? EN_TAG : ""}`)}
      <p>${mode === "key" ? "Read each word aloud for the pupil to write. The sound map shows each sound and the letters for it, for checking their work." :
        mode === "dictation" ? "Listen, say the sounds, then write the word your teacher or adult says." :
        "Listen to the word. Say it, stretch it, tap one box for each sound, then write the letters for each sound in its box."}</p>
      ${list.tip ? `<p><b>Sound focus:</b> ${esc(list.tip)}</p>` : ""}
      <table><thead><tr><th>#</th><th>${mode === "key" ? "Word" : mode === "dictation" ? "Write the word" : "Map each sound to letters"}</th>
        <th>${mode === "key" ? "Sound map" : "Check"}</th>${mode === "key" ? "<th>Error</th>" : ""}</tr></thead><tbody>${lines}</tbody></table>
      ${mode === "key" ? `<p class="hint"><b>Error:</b> circle one for each word spelled wrongly. <b>S</b> a sound not heard or missed out, <b>G</b> the wrong letters for a sound,
        <b>W</b> a tricky, word-specific part, <b>P</b> punctuation or capitals, <b>H</b> handwriting (the letters can't be read). Mostly S: practise hearing sounds. Mostly G: teach the spelling choices.</p>` : ""}`;
    return { className: "", html };
  }
  // The pupil can't do these without someone reading the words out, so the words come too, on their own page
  const needsWords = (plan, mode) => !isPaper(plan.list) && (mode === "mapping" || mode === "dictation");
  // cache keeps a paper sheet the same while its preview is open, so what prints is what was seen
  const withWords = (who, plan, mode, words = needsWords(plan, mode), cache = null) => {
    if (isPaper(plan.list)) {
      const b = (cache && cache.paper) || PAPER[plan.list].build(who);
      if (cache) cache.paper = b;
      const adult = b.answers && (words || PAPER[plan.list].needsAdult);
      return { className: "ws-literacy", html: `<div class="ws-page">${b.pupil}</div>${adult ? `<div class="ws-page ws-adult">${b.answers}</div>` : ""}` };
    }
    const sheet = worksheetSpec(who, plan, mode);
    return { className: sheet.className, html: `<div class="ws-page${mode === "key" ? " ws-adult" : ""}">${sheet.html}</div>${words ? `<div class="ws-page ws-adult">${worksheetSpec(who, plan, "key").html}</div>` : ""}` };
  };

  // What Recently printed calls a spelling or paper sheet, and every page that goes with it
  const SHEET_MODES = { practice: "Practice sheet", mapping: "Sound map", dictation: "Dictation", handwriting: "Handwriting", sentences: "Sentences", key: "Words to say" };
  const keepWorksheet = (who, plan, mode, cache) => ({ who, title: isPaper(plan.list) ? PAPER[plan.list].title : `${SHEET_MODES[mode]}: ${listTitle(plan.list)}`,
    pages: withWords(who, plan, mode, isPaper(plan.list) || needsWords(plan, mode), cache).html });

  function printWorksheet(who, plan, mode) {
    if (!worksheetSpec(who, plan, mode)) return showError(new Error("Worksheets are available for built-in spelling lists."));
    const cache = {};
    const sheet = withWords(who, plan, mode, needsWords(plan, mode), cache);
    printSheet(sheet.className, sheet.html, keepWorksheet(who, plan, mode, cache));
  }

  function previewWorksheet(who, plan, mode) {
    if (!worksheetSpec(who, plan, mode)) return showError(new Error("Worksheets are available for built-in spelling lists. Test this activity online instead."));
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>Worksheet preview</h2>
      ${isPaper(plan.list) ? "" : `<label>Sheet type <select data-mode><option value="practice">Practice sheet</option><option value="mapping">Sound mapping</option><option value="dictation">Dictation</option>
        <option value="handwriting">Handwriting</option><option value="sentences">Sentences</option><option value="key">Words to say (for you)</option></select></label>
        <label data-band-box>Age <select data-band>${SHEET_BANDS.map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></label>`}
      <label class="check" data-words-box><input type="checkbox" data-words${isPaper(plan.list) && !PAPER[plan.list].needsAdult ? "" : " checked"}${isPaper(plan.list) && PAPER[plan.list].needsAdult ? " disabled" : ""}> ${isPaper(plan.list)
        ? (PAPER[plan.list].needsAdult ? "A page for you to mark from (needed)" : "Also print the answers, on a separate page for you") : "The words to say, on a separate page for you"}</label>
      <button class="btn small" type="button" data-close>Close</button>
      <button class="btn small primary" type="button" data-print>Print / Save PDF</button></div>
      <section class="sheet-preview-page"></section>`;
    document.body.append(dialog);
    const picker = dialog.querySelector("[data-mode]");
    if (picker) picker.value = mode;
    const chosenMode = () => (picker ? picker.value : mode);
    // Paper sheets with answers show the tick for an answers page; spelling sheets the read-out ones show the words tick
    const cache = {};
    const offers = () => (isPaper(plan.list) ? Boolean((cache.paper = cache.paper || PAPER[plan.list].build(who)).answers) : needsWords(plan, chosenMode()));
    const words = () => offers() && dialog.querySelector("[data-words]").checked;
    // The practice sheet's age look: the pupil's, when the sheet is for one, else the last one chosen
    const bandPick = dialog.querySelector("[data-band]");
    if (bandPick) {
      let last = "";
      try { last = localStorage.getItem("popspell-sheet-band") || ""; } catch { /* none */ }
      bandPick.value = plan.band || (SHEET_THEMES[last] ? last : "young");
      plan.band = bandPick.value;
      bandPick.onchange = () => { plan.band = bandPick.value; try { localStorage.setItem("popspell-sheet-band", plan.band); } catch { /* not kept */ } render(); };
    }
    const render = () => {
      dialog.querySelector("[data-words-box]").style.display = offers() ? "" : "none";
      if (dialog.querySelector("[data-band-box]")) dialog.querySelector("[data-band-box]").style.display = chosenMode() === "practice" ? "" : "none";
      const sheet = withWords(who, plan, chosenMode(), words(), cache);
      const page = dialog.querySelector(".sheet-preview-page");
      page.className = `sheet-preview-page ${sheet.className}`;
      page.innerHTML = sheet.html;
      fitPages(page, sheet.className);
    };
    dialog.querySelector("[data-words]").onchange = render;
    if (picker) picker.onchange = render;
    render();
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.querySelector("[data-print]").onclick = () => {
      const sheet = withWords(who, plan, chosenMode(), words(), cache);
      dialog.close(); printSheet(sheet.className, sheet.html, keepWorksheet(who, plan, chosenMode(), cache));
    };
    dialog.showModal();
  }

  function drawMark(body) {
    const list = catalogueList(marking.list);
    if (!list) { marking = null; return drawPlans(body); }
    body.innerHTML = `<div class="row t-row"><h2 class="t-h2">Mark ${esc(list.title)} · ${esc(marking.who)}</h2>
      <button class="btn" id="cancelMark">${marking.back ? "Back to the Class page" : "Back to plans"}</button></div>
      <p class="hint">Mark every word. “Right with help” counts as correct, but not first time. Tick any sound-to-spelling choices that need practice; they will appear in the pupil's progress summary.</p>
      <form id="markForm"><table class="t-table"><thead><tr><th>Word</th><th>Result</th><th>Sounds to revisit</th></tr></thead>
        <tbody>${list.items.map((item, i) => `<tr><td class="who">${esc(item.spelling)}</td>
          <td><select data-mark="${i}" required><option value="">Choose…</option><option value="first">Right first time</option>
            <option value="help">Right with help</option><option value="miss">Missed</option></select></td>
          <td><div class="sound-choices">${[...new Set(item.tokens)].map(tok => `<label><input type="checkbox" data-sound="${i}" value="${esc(tok)}"> ${esc(tok)}</label>`).join("")}</div></td></tr>`).join("")}</tbody></table>
        <div class="row end"><button class="btn primary" type="submit">Save worksheet results</button></div></form>`;
    // Marking started from the Class page goes back there
    const done = () => { const back = marking.back; marking = null; if (back) { tab = back; draw(); } else drawPlans(body); };
    $("#cancelMark").onclick = done;
    $("#markForm").onsubmit = async e => {
      e.preventDefault();
      const words = list.items.map((item, i) => {
        const status = body.querySelector(`[data-mark="${i}"]`).value;
        const missed = [...body.querySelectorAll(`[data-sound="${i}"]:checked`)].map(el => el.value);
        return { word: item.spelling, sounds: item.tokens.join(" · "), correct: status !== "miss",
          triesUsed: status === "first" ? 1 : status === "help" ? 2 : 3, wrong: [], missed };
      });
      try { await cloud.recordWorksheet(current.id, marking.who, marking.list, list.title, words);
        done(); } catch (err) { showError(err); }
    };
  }

  async function drawPlans(body) {
    if (marking) return drawMark(body);
    body.innerHTML = `<div class="empty">Loading…</div>`;
    let rows;
    try { rows = await cloud.assignments(current.id); } catch (err) { return showError(err); }
    if (tab !== "plans" || !body.isConnected) return;
    const plans = rows.flatMap((row, rowIndex) => row.plans.map((plan, planIndex) =>
      ({ row, rowIndex, plan, planIndex })));
    const spellingOptions = ALL_STAGES().map(st => `<optgroup label="${esc(st.stage)}">${st.lists.map(l => `<option value="${esc(l.id)}">${esc(l.title)}</option>`).join("")}</optgroup>`).join("");
    const games = (window.PopActivities?.AREAS || []).filter(area => area.game).flatMap(area => area.activities);
    body.innerHTML = `<div class="work-flow">
      <h2>💻 Online work</h2>
      <p class="hint">Choose a list or activity, test it as a pupil, then schedule when it appears on the child's device.</p>
      <form class="add-row" id="planForm">
        <input type="text" id="planWho" aria-label="Pupil's name, or Everyone" placeholder="Pupil's name (or Everyone)" maxlength="40" required>
        <select id="planList" aria-label="Work to schedule" required>${catalogueOptions()}</select>
        <label>From <input type="date" id="planFrom" value="${todayKey()}" required></label>
        <label>Through <input type="date" id="planUntil" value="${todayKey()}" required></label>
        <a class="btn small" id="planOnlinePreview" target="_blank" rel="noopener" hidden>▶ Test online</a>
        <button class="btn primary" type="submit">Schedule online</button>
      </form></div>
      <div class="work-flow">
        <h2>🖨️ Paper worksheets</h2>
        <p class="hint">Preview the sheet before printing. After the child completes it, enter the marks here; this adds the findings to their progress without assigning online work.</p>
        <div class="add-row" id="paperTools">
          <input type="text" id="paperWho" aria-label="Pupil's name" placeholder="Pupil's name" maxlength="40">
          <select id="paperList" aria-label="Spelling list"><option value="">Choose a spelling list…</option>${spellingOptions}</select>
          <label>Sheet type <select id="paperMode"><option value="practice">Practice sheet</option><option value="mapping">Sound mapping</option><option value="dictation">Dictation</option>
            <option value="handwriting">Handwriting</option><option value="sentences">Sentences</option><option value="key">Words to say (for you)</option></select></label>
          <button class="btn small" id="paperPreview" type="button" disabled>👀 Preview sheet</button>
          <button class="btn small" id="paperPrint" type="button" disabled>🖨️ Print / Save PDF</button>
          <button class="btn small primary" id="paperMark" type="button" disabled>✍️ Enter marks</button>
        </div>
        <div class="row"><button class="btn small" id="printLetters" type="button">Print letter formation (a–z)</button></div>
      </div>
      ${printedHTML()}
      <div class="work-flow">
        <h2>🎮 Quick game</h2>
        <p class="hint">Test a game first, then give it to one pupil for today. It disappears from their assigned work after today.</p>
        <form class="add-row" id="quickGameForm">
          <input type="text" id="quickWho" aria-label="Pupil's name" placeholder="Pupil's name" maxlength="40" required>
          <select id="quickGame" aria-label="Game">${games.map(g => `<option value="${esc(g.id)}">${esc(g.title)}</option>`).join("")}</select>
          <a class="btn small" id="quickPreview" target="_blank" rel="noopener" href="${esc(games.length ? previewHref(games[0].id) : "#")}">▶ Test game</a>
          <button class="btn primary" type="submit">Assign for today</button>
        </form>
      </div>
      <h2 class="t-h2">Scheduled work</h2>
      ${plans.length ? `<div class="pupil-grid">${plans.map(({ row, rowIndex, plan, planIndex }) => `
        <article class="pcard t-plancard">
          <h3>${esc(row.who)} · ${esc(listTitle(plan.list))}</h3>
          <div class="add-row"><label>From <input type="date" data-from="${rowIndex}-${planIndex}" value="${esc(plan.from)}"></label>
            <label>Through <input type="date" data-until="${rowIndex}-${planIndex}" value="${esc(plan.until)}"></label>
            <button class="btn small" data-save-plan="${rowIndex}-${planIndex}">Save dates</button></div>
          <div class="row"><a class="btn small" href="${esc(previewHref(plan.list))}" target="_blank" rel="noopener">▶ Test online</a>
            ${catalogueList(plan.list) ? `<button class="btn small" data-preview-plan="${rowIndex}-${planIndex}">👀 Preview worksheet</button>
            <button class="btn small" data-print-practice="${rowIndex}-${planIndex}">Print practice sheet / Save PDF</button>
            <button class="btn small" data-print-dictation="${rowIndex}-${planIndex}">Print dictation / Save PDF</button>
            <button class="btn small" data-print-key="${rowIndex}-${planIndex}">Print words to say</button>
            <button class="btn small" data-print-handwriting="${rowIndex}-${planIndex}">Print handwriting</button>
            <button class="btn small" data-print-sentences="${rowIndex}-${planIndex}">Print sentences</button>
            ${row.who.toLowerCase() === "everyone" ? "" : `<button class="btn small" data-mark-plan="${rowIndex}-${planIndex}">Mark worksheet</button>`}` : `<span class="hint">Online activity · no paper sheet</span>`}
            <button class="btn small" data-remove-plan="${rowIndex}-${planIndex}">Remove</button></div>
        </article>`).join("")}</div>` : `<div class="empty">No plans yet — schedule one above.</div>`}`;
    const ref = key => { const [r, p] = key.split("-").map(Number); return { row: rows[r], index: p, plan: rows[r].plans[p] }; };
    $("#planList").onchange = () => {
      const href = previewHref($("#planList").value);
      $("#planOnlinePreview").hidden = !href;
      if (href) $("#planOnlinePreview").href = href;
    };
    const paperSelection = () => {
      const ready = !!$("#paperList").value;
      $("#paperPreview").disabled = !ready;
      $("#paperPrint").disabled = !ready;
      $("#paperMark").disabled = !ready;
    };
    $("#paperList").onchange = paperSelection;
    const paperPlan = () => ({ list: $("#paperList").value, from: todayKey() });
    $("#paperPreview").onclick = () => previewWorksheet($("#paperWho").value.trim(), paperPlan(), $("#paperMode").value);
    $("#paperPrint").onclick = () => printWorksheet($("#paperWho").value.trim(), paperPlan(), $("#paperMode").value);
    $("#paperMark").onclick = () => {
      const who = $("#paperWho").value.trim();
      if (!who || who.toLowerCase() === "everyone") return showError(new Error("Enter the pupil's name before recording marks."));
      marking = { who, list: $("#paperList").value };
      drawMark(body);
    };
    $("#quickGame").onchange = () => { $("#quickPreview").href = previewHref($("#quickGame").value); };
    $("#quickGameForm").onsubmit = async e => {
      e.preventDefault();
      const who = $("#quickWho").value.trim();
      const game = $("#quickGame").value;
      if (!who || !game) return;
      const existing = rows.find(r => r.who.toLowerCase() === who.toLowerCase());
      const today = todayKey();
      const gameIds = new Set(games.map(g => g.id));
      const prior = (existing ? existing.plans : []).filter(p =>
        p.until >= today || !gameIds.has(p.list) || p.from !== p.until);
      if ((existing?.lists || []).includes(game) || prior.some(p => p.list === game && p.from <= today && today <= p.until))
        return showError(new Error("This game is already assigned to that pupil for today."));
      if (prior.length >= 30) return showError(new Error("This pupil has the maximum of 30 plans."));
      try { await cloud.savePlans(current.id, existing ? existing.who : who, prior.concat({ list: game, from: today, until: today }));
        drawPlans(body); } catch (err) { showError(err); }
    };
    $("#planForm").onsubmit = async e => {
      e.preventDefault();
      const who = $("#planWho").value.trim();
      const list = $("#planList").value;
      const from = $("#planFrom").value;
      const until = $("#planUntil").value;
      if (from > until) return showError(new Error("The end date must be on or after the start date."));
      const existing = rows.find(r => r.who.toLowerCase() === who.toLowerCase());
      const prior = existing ? existing.plans : [];
      if (prior.length >= 30) return showError(new Error("This pupil has the maximum of 30 plans."));
      try { await cloud.savePlans(current.id, existing ? existing.who : who, prior.concat({ list, from, until }));
        drawPlans(body); } catch (err) { showError(err); }
    };
    body.querySelectorAll("[data-save-plan]").forEach(b => { b.onclick = async () => {
      const { row, index } = ref(b.dataset.savePlan);
      const from = body.querySelector(`[data-from="${b.dataset.savePlan}"]`).value;
      const until = body.querySelector(`[data-until="${b.dataset.savePlan}"]`).value;
      if (!from || !until || from > until) return showError(new Error("Choose a valid date range."));
      try { await cloud.savePlans(current.id, row.who, row.plans.map((p, i) => i === index ? { ...p, from, until } : p));
        drawPlans(body); } catch (err) { showError(err); }
    }; });
    body.querySelectorAll("[data-remove-plan]").forEach(b => { b.onclick = async () => {
      const { row, index } = ref(b.dataset.removePlan);
      try { await cloud.savePlans(current.id, row.who, row.plans.filter((_, i) => i !== index));
        drawPlans(body); } catch (err) { showError(err); }
    }; });
    $("#printLetters").onclick = printLetters;
    wirePrinted(body);
    body.querySelectorAll("[data-preview-plan]").forEach(b => { b.onclick = () => {
      const { row, plan } = ref(b.dataset.previewPlan);
      previewWorksheet(row.who, plan, "practice");
    }; });
    ["practice", "mapping", "dictation", "key", "handwriting", "sentences"].forEach(mode => body.querySelectorAll(`[data-print-${mode}]`).forEach(b => {
      b.onclick = () => { const { row, plan } = ref(b.dataset[`print${mode[0].toUpperCase() + mode.slice(1)}`]);
        printWorksheet(row.who, plan, mode); };
    }));
    body.querySelectorAll("[data-mark-plan]").forEach(b => { b.onclick = () => {
      const { row, plan } = ref(b.dataset.markPlan);
      marking = { who: row.who, list: plan.list };
      drawMark(body);
    }; });
  }

  /* ---------- Today: the next seven days in the selected class ---------- */

  async function drawToday(body) {
    body.innerHTML = `<div class="empty">Loading this week's lessons…</div>`;
    const classId = current.id;
    let roster, sessions, assignments, diary, paperEvidence;
    try { [roster, sessions, assignments, diary, paperEvidence] = await Promise.all([
      cloud.pupils(classId), cloud.sessions(classId, 120), cloud.assignments(classId), cloud.diary(classId), cloud.paperEvidence(classId, 120)
    ]); } catch (err) { return showError(err); }
    if (tab !== "today" || !current || current.id !== classId || !body.isConnected) return;
    const today = todayKey();
    const end = new Date(`${today}T12:00:00Z`);
    end.setUTCDate(end.getUTCDate() + 6);
    const through = end.toISOString().slice(0, 10);
    const when = date => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
    const length = LESSON_LENGTHS.includes(Number(calendarPrefs().length)) ? Number(calendarPrefs().length) : 60;
    const rows = roster.filter(r => r.nextLessonDate >= today && r.nextLessonDate <= through)
      .sort((a, b) => (a.nextLessonDate + (a.lessonTime || "")).localeCompare(b.nextLessonDate + (b.lessonTime || "")) || a.name.localeCompare(b.name))
      .map(r => {
        const a = assignments.find(x => sameName(x.who, r.name));
        const dated = (a?.plans || []).filter(p => p.from <= r.nextLessonDate && r.nextLessonDate <= p.until);
        const lastLog = (r.programme?.log || []).reduce((ms, l) => Math.max(ms, Number(l.at) || 0), 0);
        const lastDiary = diary.filter(d => sameName(d.pupil, r.name) && d.lessonDate < today)
          .reduce((ms, d) => Math.max(ms, Date.parse(`${d.lessonDate}T23:59:59Z`) || 0), 0);
        const since = Math.max(lastLog, lastDiary);
        const recent = sessions.filter(s => sameName(s.pupil, r.name) && s.at > (since || Date.parse(`${today}T12:00:00Z`) - 14 * 86400000));
        const paper = paperEvidence.filter(e => sameName(e.pupil, r.name) && e.at > (since || Date.parse(`${today}T12:00:00Z`) - 14 * 86400000));
        const homework = r.homeworkList && recent.some(s => s.listId === r.homeworkList);
        const hasPlan = !!r.programme || !!dated.length || !!(a?.lists || []).length;
        const flags = [];
        if (!hasPlan) flags.push("No work planned for this lesson");
        if (r.homeworkList && !homework) flags.push("No recent online result for homework");
        const latest = recent[0];
        if (latest && firstPct(latest) !== null && firstPct(latest) < 50) flags.push("Review the last recorded result");
        if (paper[0] && paper[0].status === "support") flags.push("Paper work needs more teaching or practice");
        return { r, dated, recent, paper, since, flags };
      });
    const countToday = rows.filter(x => x.r.nextLessonDate === today).length;
    const needAttention = rows.filter(x => x.flags.length).length;
    const needDate = roster.filter(r => !r.nextLessonDate || r.nextLessonDate < today).sort((a, b) => a.name.localeCompare(b.name));
    body.innerHTML = `<div class="today-intro">
        <p class="hint">Lessons from ${esc(when(today))} through ${esc(when(through))} in ${esc(current.name)}. Results shown here are recorded PopSpell work; paper homework may still need checking with the pupil.</p>
        <div class="summary-bar"><span class="pill">${plural(countToday, "lesson", "lessons")} today</span>
          <span class="pill">${rows.length} in the next seven days</span>
          ${needAttention ? `<span class="pill stuck">${needAttention} to check</span>` : ""}
          ${needDate.length ? `<span class="pill">${needDate.length} without an upcoming date</span>` : ""}</div>
      </div>
      ${rows.length ? `<div class="today-cards">${rows.map((x, i) => {
        const { r, dated, recent, paper, since, flags } = x;
        const prog = r.programme;
        const parts = prog ? lessonParts(prog, prog.lesson, length) : [];
        const planned = prog ? `Lesson ${prog.lesson}: ${lessonTopics(prog)}` : dated.length
          ? dated.map(p => titleOf(p.list)).join(" · ") : r.homeworkList ? titleOf(r.homeworkList) : "No lesson plan yet";
        return `<article class="pcard today-card${flags.length ? " attention" : ""}">
          <div class="today-card-head"><div><p class="t-crumb">${esc(when(r.nextLessonDate))}${r.lessonTime ? ` · ${esc(r.lessonTime)}` : ""}</p>
            <h2>${esc(r.name)}${r.yearGroup ? ` <span class="meta">${esc(r.yearGroup)}</span>` : ""}</h2></div>
            ${r.nextLessonDate === today ? `<span class="pill">Today</span>` : ""}</div>
          <p><b>Plan:</b> ${esc(planned)}</p>
          ${parts.length ? `<p><b>In the lesson:</b> ${esc(parts.filter(p => p.key !== "wrap").slice(0, 3).map(p => p.title).join(" · "))}</p>` : ""}
          <p><b>${since ? "Since the last recorded lesson" : "Recent recorded work"}:</b> ${recent.length
            ? recent.slice(0, 2).map(s => `${esc(s.list)} (${firstPct(s) === null ? "completed" : `${firstPct(s)}% first time`}, ${esc(day(s.at))})`).join(" · ")
            : "No results recorded"}</p>
          ${paper.length ? `<p><b>Paper work:</b> ${paper.slice(0, 2).map(e => `${esc(paperWorkTitle(e))} (${esc(PAPER_STATUS[e.status] || e.status)}, ${esc(day(e.at))})`).join(" · ")}</p>` : ""}
          ${r.homeworkList ? `<p><b>Homework:</b> ${esc(titleOf(r.homeworkList))}${recent.some(s => s.listId === r.homeworkList) ? " · online result recorded" : ""}</p>` : ""}
          ${flags.length ? `<ul class="today-flags">${flags.map(f => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
          <div class="today-actions">
            <button class="btn small primary" type="button" data-today-plan="${i}">${prog ? "Open plan" : "Plan next steps"}</button>
            ${prog ? `<button class="btn small" type="button" data-today-pack="${i}">Print lesson pack</button>` : ""}
            <button class="btn small" type="button" data-today-mark="${i}">${catalogueList(r.homeworkList) ? "Mark spelling sheet" : "Paper tools"}</button>
          </div>
        </article>`;
      }).join("")}</div>` : `<div class="empty">No lessons are dated for the next seven days. Add dates on the <b>Pupils</b> page.</div>`}
      ${needDate.length ? `<details class="lib-group today-unscheduled"><summary>${needDate.length} pupil${needDate.length === 1 ? "" : "s"} without an upcoming lesson date</summary>
        <div class="today-date-list">${needDate.map(r => `<div class="today-date-row"><span><b>${esc(r.name)}</b>${r.nextLessonDate ? ` <small>Last date: ${esc(r.nextLessonDate)}</small>` : ""}</span>
          <label>Next lesson <input type="date" min="${today}" data-today-date="${esc(r.key)}"></label>
          <button class="btn small" type="button" data-today-save-date="${esc(r.key)}">Save date</button></div>`).join("")}</div></details>` : ""}
      <div class="row"><button class="btn small" type="button" id="todayPupils">Open pupils</button>
        <button class="btn small" type="button" id="todaySheets">Recently printed sheets</button></div>`;
    body.querySelectorAll("[data-today-save-date]").forEach(b => { b.onclick = async () => {
      const r = needDate.find(p => p.key === b.dataset.todaySaveDate);
      const date = body.querySelector(`[data-today-date="${b.dataset.todaySaveDate}"]`).value;
      if (!r || !date) return showError(new Error("Choose a lesson date first."));
      b.disabled = true;
      try {
        const updated = Object.assign({}, r, { nextLessonDate: date });
        await cloud.savePupil(current.id, updated);
        await calendarAfterSave(updated);
        drawToday(body);
      } catch (err) { b.disabled = false; showError(err); }
    }; });
    body.querySelectorAll("[data-today-plan]").forEach(b => { b.onclick = () => {
      const r = rows[Number(b.dataset.todayPlan)].r;
      if (r.programme) { openProgramme = r.name; tab = "programme"; } else tab = "next";
      draw();
    }; });
    body.querySelectorAll("[data-today-pack]").forEach(b => { b.onclick = () => {
      const r = rows[Number(b.dataset.todayPack)].r;
      const x = { r, prog: r.programme };
      lessonPackDialog(x, lessonParts(x.prog, x.prog.lesson, length), r.nextLessonDate, length);
    }; });
    body.querySelectorAll("[data-today-mark]").forEach(b => { b.onclick = () => {
      const r = rows[Number(b.dataset.todayMark)].r;
      marking = catalogueList(r.homeworkList) ? { who: r.name, list: r.homeworkList } : null;
      tab = "plans";
      draw();
    }; });
    $("#todayPupils").onclick = () => { tab = "pupils"; draw(); };
    $("#todaySheets").onclick = () => { marking = null; tab = "plans"; draw(); };
  }

  /* ---------- Next steps: each pupil's next lesson, what's planned, and a suggestion ---------- */

  // The teaching order: spelling lists stage by stage, then any other activities in their order
  const teachingOrder = () => P().STAGES.flatMap(st => st.lists.map(l => l.id))
    .concat((window.PopActivities ? window.PopActivities.order() : []));
  const titleOf = id => listTitle(id);

  // What to do next, from the pupil's latest result on the planned sequence
  function suggestFor(latest, summary) {
    const order = teachingOrder();
    if (!latest || !order.includes(latest.listId)) {
      return { kind: "start", list: order[0], text: `Nothing recorded yet — start with ${titleOf(order[0])}` };
    }
    const words = latest.words || [];
    const first = words.filter(w => w.correct && w.triesUsed === 1).length;
    const pct = words.length ? Math.round((first / words.length) * 100) : 0;
    const top = summary && summary.topSounds && summary.topSounds[0] ? summary.topSounds[0][0] : "";
    const next = order[order.indexOf(latest.listId) + 1];
    if (pct >= 80) {
      return next
        ? { kind: "next", list: next, text: `Move on to ${titleOf(next)} — ${pct}% right first time on ${latest.list}` }
        : { kind: "done", list: latest.listId, text: `${pct}% on the last list in the sequence — revise tricky words` };
    }
    if (pct >= 50) return { kind: "again", list: latest.listId, text: `Practise ${latest.list} again — ${pct}% right first time` };
    return { kind: "reteach", list: latest.listId,
      text: `Re-teach ${latest.list} — only ${pct}% right first time${top ? `; ${top} missed most` : ""}` };
  }

  // A starting check (app.js) places the pupil at the first list or activity with a gap
  function checkResult(check) {
    const area = P().checkKind(check.listId) === "spelling" ? "Spelling" : "Numbers";
    const gaps = P().checkGaps(check.words || []);
    const unfinished = check.finished === false ? " (stopped early)" : "";
    if (!gaps.length) {
      return { kind: "check", list: "", short: `${area}: no gaps found${unfinished}`,
        text: `Starting check on ${day(check.at)}: no gaps found in ${area.toLowerCase()}${unfinished}. Choose the next work yourself` };
    }
    const also = gaps.length > 1 ? `; also gaps in ${gaps.slice(1).map(titleOf).join(", ")}` : "";
    return { kind: "check", list: gaps[0], short: `${area}: start with ${titleOf(gaps[0])}${unfinished}`,
      text: `Starting check on ${day(check.at)}: start ${area.toLowerCase()} with ${titleOf(gaps[0])}${also}` };
  }

  async function drawNext(body) {
    body.innerHTML = `<div class="empty">Loading…</div>`;
    let sessions, roster, assignments;
    try { [sessions, roster, assignments] = await Promise.all([
      cloud.sessions(current.id, 120), cloud.pupils(current.id), cloud.assignments(current.id)]); }
    catch (err) { return showError(err); }
    if (tab !== "next" || !body.isConnected) return;
    const today = todayKey();
    const key = n => String(n || "").trim().toLowerCase();
    const names = new Map();
    roster.forEach(r => names.set(key(r.name), r.name));
    assignments.forEach(a => { if (key(a.who) !== "everyone") names.set(key(a.who), names.get(key(a.who)) || a.who); });
    sessions.forEach(s => { if (s.pupil && !names.has(key(s.pupil))) names.set(key(s.pupil), s.pupil); });
    const summaries = summarise(sessions);
    const rows = [...names.entries()].map(([k, name]) => {
      const r = roster.find(x => key(x.name) === k) || null;
      const a = assignments.find(x => key(x.who) === k) || null;
      const upcoming = (a ? a.plans : []).filter(p => p.until >= today).sort((x, y) => x.from.localeCompare(y.from))[0] || null;
      const latest = sessions.find(s => key(s.pupil) === k) || null; // newest first
      // Suggestions follow the teaching order, so they ignore extras like dictation or teachers' own lists
      const order = teachingOrder();
      const latestInOrder = sessions.find(s => key(s.pupil) === k && order.includes(s.listId)) || null;
      const summary = summaries.find(x => key(x.pupil) === k) || null;
      const lessonDate = r && r.nextLessonDate >= today ? r.nextLessonDate : "";
      // The newest starting check of each kind; it leads the suggestion until newer work comes in
      const checks = Object.values(P().CHECKS).map(c => sessions.find(s => key(s.pupil) === k && s.listId === c.id)).filter(Boolean);
      const newestCheck = checks.slice().sort((x, y) => y.at - x.at)[0];
      const suggestion = newestCheck && (!latestInOrder || newestCheck.at > latestInOrder.at)
        ? checkResult(newestCheck) : suggestFor(latestInOrder, summary);
      return { k, name, r, a, upcoming, latest, summary, lessonDate, checks, suggestion };
    }).sort((x, y) => (x.lessonDate || "9999").localeCompare(y.lessonDate || "9999") || x.name.localeCompare(y.name));
    refreshParents(roster, sessions, assignments);
    const when = d => d ? new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : "";
    const unplanned = rows.filter(x => !x.upcoming).length;
    body.innerHTML = `
      <p class="hint">Each pupil's next lesson, what's planned for it, how they did last time, and a suggestion that follows the teaching order.
        <b>Plan it</b> puts the suggestion on the pupil's schedule for that date (and as their homework list), or choose something else.</p>
      ${rows.length ? `<p class="pill${unplanned ? " stuck" : ""}">${unplanned ? `⚠ ${plural(unplanned, "pupil has", "pupils have")} nothing planned` : "✓ Every pupil has work planned"}</p>
      <h2 class="sr-only">Next steps for each pupil</h2>
      <div class="next-list">${rows.map((x, i) => `
        <article class="pcard next-card${x.upcoming ? "" : " unplanned"}">
          <div class="next-head"><h3>${esc(x.name)}</h3>
            <span class="meta">${x.lessonDate ? `Next lesson ${esc(when(x.lessonDate))}${x.r && x.r.lessonTime ? ` at ${esc(x.r.lessonTime)}` : ""}` : "No lesson date set"}</span></div>
          <p><b>Planned:</b> ${x.upcoming ? `${esc(titleOf(x.upcoming.list))} · ${esc(when(x.upcoming.from))}${x.upcoming.until !== x.upcoming.from ? `–${esc(when(x.upcoming.until))}` : ""}` : `<span class="miss">Nothing planned</span>`}</p>
          <p><b>Last time:</b> ${x.latest ? `${esc(x.latest.list)} · ${(x.latest.words || []).filter(w => w.correct && w.triesUsed === 1).length}/${(x.latest.words || []).length} first time · ${esc(day(x.latest.at))}${x.latest.source === "worksheet" ? " (worksheet)" : ""}` : "—"}</p>
          ${x.checks.length ? `<p><b>🧭 Starting check:</b> ${x.checks.map(c => esc(checkResult(c).short)).join(" · ")}</p>` : ""}
          ${x.summary && x.summary.topSounds.length ? `<p><b>To work on:</b> ${x.summary.topSounds.slice(0, 3).map(([s, n]) => `<span class="sound-chip">${esc(s)} ×${n}</span>`).join("")}</p>` : ""}
          <div class="next-suggest"><span>💡 ${esc(x.suggestion.text)}</span></div>
          <form class="add-row" data-plan-row="${i}">
            <select data-plan-list aria-label="Work for ${esc(x.name)}">${catalogueOptions()}</select>
            <input type="date" data-plan-date aria-label="Date for ${esc(x.name)}" value="${esc(x.lessonDate || today)}" min="${today}" required>
            <button class="btn primary small" type="submit">Plan it</button>
          </form>
        </article>`).join("")}</div>`
      : `<div class="empty">No pupils yet. Add them in the <b>Pupils</b> tab, or they appear here after their first list.</div>`}`;
    body.querySelectorAll("[data-plan-row]").forEach(form => {
      const x = rows[Number(form.dataset.planRow)];
      form.querySelector("[data-plan-list]").value = x.suggestion.list || "";
      form.onsubmit = async e => {
        e.preventDefault();
        const list = form.querySelector("[data-plan-list]").value;
        const date = form.querySelector("[data-plan-date]").value;
        if (!list) return form.querySelector("[data-plan-list]").focus();
        const plans = x.a ? x.a.plans : [];
        if (plans.length >= 30) return showError(new Error("This pupil has the maximum of 30 plans — remove old ones in Plans & worksheets."));
        try {
          await cloud.savePlans(current.id, x.a ? x.a.who : x.name, plans.concat({ list, from: date, until: date }));
          if (x.r) await cloud.savePupil(current.id, Object.assign({}, x.r, { homeworkList: list, nextLessonDate: date }));
          // The parent page shows what's coming next, so it changes with the plan
          if (x.r && x.r.parentLink) {
            const [s, a] = await parentData();
            await publishParent(Object.assign({}, x.r, { homeworkList: list, nextLessonDate: date }), s, a);
          }
          if (x.r && date !== x.r.nextLessonDate) await calendarAfterSave(Object.assign({}, x.r, { homeworkList: list, nextLessonDate: date }));
          drawNext(body);
        } catch (err) { showError(err); }
      };
    });
  }

  /* ---------- Lesson programme: a lesson-by-lesson plan for each pupil ---------- */

  // Each lesson rotates between work with the teacher, on the device and on paper. Its spelling
  // list and maths activity move on when the pupil is ready (the teacher decides at the end of the
  // lesson); the warm-up, story and number facts are chosen to match. The shape follows Making
  // Maths Count (short, frequent revisiting of number facts, talking about thinking) and Reading
  // Schools (reading for pleasure every lesson), and each part names its CfE outcomes.
  const LEVEL_ORDER = ["Early", "First", "Second", "Third", "Fourth"];
  const spellingOrder = () => P().STAGES.flatMap(st => st.lists.map(l => l.id));
  const englandOrder = () => (P().EXTRA_STAGES || []).filter(st => !st.more).flatMap(st => st.lists.map(l => l.id));
  const eaOrder = () => (P().EXTRA_STAGES || []).filter(st => st.more).flatMap(st => st.lists.map(l => l.id)); // PopSpell's own first lists
  // A pupil moves on within the sequence their list is in, never from one into another
  const orderFor = id => (englandOrder().includes(id) ? englandOrder() : eaOrder().includes(id) ? eaOrder() : spellingOrder());
  // Stories and games for an England list: the phonics stage its words are closest to
  // (PopSpell's own first lists go with the EA stage that teaches the same sounds)
  const moreStage = id => { const g = (window.MORE_LISTS || []).findIndex(st => st.lists.some(l => l.id === id)); return g < 0 ? -1 : Math.min(g, 2); };
  const phonicsStageOf = id => (stageOf(id) >= 0 ? stageOf(id) : moreStage(id) >= 0 ? moreStage(id) : /^cew-y1/.test(id) ? 0 : /^cew-y2/.test(id) ? 1 : 2); // the word lists: EA Stage 3
  const mathsOrder = () => {
    const area = window.PopActivities && window.PopActivities.AREAS.find(a => a.id === "numeracy");
    return area ? area.activities.slice().sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level)).map(a => a.id) : [];
  };
  const firstPct = s => { const ws = (s && s.words) || []; return ws.length ? Math.round((ws.filter(w => w.correct && w.triesUsed === 1).length / ws.length) * 100) : null; };
  // What CfE expects for each year group: most children achieve Early level by the end of P1,
  // First by the end of P4, Second by the end of P7 and Third in S1 to S3. Some get there sooner
  // and some need longer; teachers judge it using the benchmarks.
  const EXPECTED = {
    Nursery: ["Early", "most children achieve it by the end of P1"], P1: ["Early", "to be achieved by the end of P1"],
    P2: ["First", "working through it, to achieve it by the end of P4"], P3: ["First", "working through it, to achieve it by the end of P4"],
    P4: ["First", "to be achieved by the end of P4"], P5: ["Second", "working through it, to achieve it by the end of P7"],
    P6: ["Second", "working through it, to achieve it by the end of P7"], P7: ["Second", "to be achieved by the end of P7"],
    S1: ["Third", "working through it, to achieve it by the end of S3"], S2: ["Third", "working through it, to achieve it by the end of S3"],
    S3: ["Third", "to be achieved by the end of S3"],
    // S4 to S6 are the senior phase, after the broad general education, so they're compared with Third level
    S4: ["Third", "the senior phase: compared with Third level, the end of the broad general education"],
    S5: ["Third", "the senior phase: compared with Third level, the end of the broad general education"],
    S6: ["Third", "the senior phase: compared with Third level, the end of the broad general education"]
  };
  const ALL_LEVELS = ["Early", "First", "Second", "Third", "Fourth"];
  const yearLevel = year => { const e = EXPECTED[year]; return e ? (e[0] === "Third" ? "Second" : e[0]) : ""; };
  const LEVEL_STATUS = { below: "Below expected", at: "As expected", beyond: "Beyond expected" };
  const YEAR_STATUS = { below: "Below their year", at: "In line with their year", beyond: "Beyond their year" };
  // Years 7 to 11 are compared with the end of key stage 2, as PopSpell's work is mostly primary
  const SECONDARY_STATUS = { below: "Below the end of key stage 2", at: "At the end of key stage 2", beyond: "Key stage 3 work" };
  const yearStatus = (yearGroup, status) => ((E_() && E_().pupilYear(yearGroup) >= 7 ? SECONDARY_STATUS : YEAR_STATUS)[status] || "");
  // England (england.js): the year and statements a piece of work covers
  const E_ = () => window.PopEngland;
  const inEngland = r => Boolean(r && E_() && E_().isEngland(r.yearGroup));
  const enWork = id => (E_() ? E_().forWork(id) : null);
  // "National curriculum: Year 3 · Number – multiplication and division"
  const ncLine = id => { const w = enWork(id); return !w ? "" : w.statements.length ? `${w.label} · ${w.domain}` : w.label; };
  // Reception follows the EYFS framework rather than the national curriculum
  const ncSource = w => (w && w.statements.length && w.statements[0].year === "R" ? "EYFS" : "National curriculum");
  const ncRef = id => (ncLine(id) ? `${ncSource(enWork(id))}: ${ncLine(id)}` : "");
  // Where the pupil is working, against what's expected for their year group
  function levelCheck(r, prog) {
    if (inEngland(r)) {
      const exp = E_().expected(r.yearGroup);
      const areas = [prog.focus !== "maths" && ["Literacy", prog.spelling], prog.focus !== "literacy" && ["Maths", prog.maths]].filter(Boolean)
        .map(([area, id]) => ({ area, id, work: enWork(id) })).filter(a => a.work && a.work.lo !== null);
      return { england: true, year: r.yearGroup, expected: exp,
        areas: areas.map(a => ({ area: a.area, level: a.work.label, domain: a.work.domain, status: E_().status(r.yearGroup, a.work) })) };
    }
    const exp = EXPECTED[r.yearGroup];
    const A = A_();
    const areas = [prog.focus !== "maths" && ["Literacy", levelOfStage(stageOf(prog.spelling))],
      prog.focus !== "literacy" && ["Maths", ((A && A.get(prog.maths)) || {}).level]].filter(a => a && a[1]);
    return { year: r.yearGroup, expected: exp, areas: areas.map(([area, level]) => {
      const gap = exp ? ALL_LEVELS.indexOf(level) - ALL_LEVELS.indexOf(exp[0]) : 0;
      return { area, level, status: !exp ? "" : gap < 0 ? "below" : gap > 0 ? "beyond" : "at" };
    }) };
  }
  function levelsHTML(r, prog) {
    const c = levelCheck(r, prog);
    if (!c.expected) return `<p class="hint prog-levels">Add ${esc(r.name)}'s year group (in Pupils) to see what's expected for their age next to where they're working: a CfE level for P1–S6, or a national curriculum year for Reception–Year 11, or Year 12–13 for A level.</p>`;
    if (c.england) return `<div class="prog-levels"><p><b>🎯 Expected for ${esc(c.year)}</b> (${esc(c.expected.stage)}): ${esc(c.expected.text)}.</p>
      ${c.areas.map(a => `<p><span class="lv-badge lv-${a.status}">${yearStatus(c.year, a.status)}</span> <b>${a.area}:</b> working on ${esc(a.level)} work (${esc(a.domain)})</p>`).join("")}${LEVEL_EVIDENCE}</div>`;
    return `<div class="prog-levels"><p><b>🎯 Expected for ${esc(c.year)}:</b> ${c.expected[0]} level (${esc(c.expected[1])}).</p>
      ${c.areas.map(a => `<p><span class="lv-badge lv-${a.status}">${LEVEL_STATUS[a.status]}</span> <b>${a.area}:</b> working at ${a.level} level</p>`).join("")}${LEVEL_EVIDENCE}</div>`;
  }
  const LEVEL_EVIDENCE = `<p class="hint">This comes from PopSpell work only. Before you decide a level, add your own evidence in the Diary:
    what you see in lessons, how the pupil explains their thinking, and whether they can use it in a new context.</p>`;
  // Sound games that practise each spelling stage (stage 1 is short vowels)
  const STAGE_GAMES = [["g-hopper-short", "g-switch-first", "g-hopper-digraphs", "g-switch-digraphs"],
    ["g-hopper-long-a", "g-switch-build", "g-hopper-r"], ["g-hopper-ea3", "g-switch-build"], // EA Stages 1, 2 and 3
    ["g-hopper-ea47", "g-hopper-ea3"], ["g-hopper-ea47", "g-hopper-ea3"], ["g-hopper-ea47", "g-hopper-ea3"]]; // EA Stages 4 to 7
  // The starting checks test EA Stages 1 to 3: with no gap, a pupil starts at the first list after them
  const afterChecks = order => { const st3 = P().STAGES[2]; const last = st3 && st3.lists[st3.lists.length - 1].id; const i = order.indexOf(last);
    return i >= 0 && order[i + 1] ? order[i + 1] : order[order.length - 1]; };
  const CANOPY_GAMES = { Early: ["g-canopy-flash", "g-canopy-make", "g-canopy-hidden", "g-canopy-compare", "g-canopy-run"], First: ["g-canopy-twenty", "g-canopy-run-20"] };

  // Where a pupil's programme starts: the newest of Pip's Sound Quest, a starting check or their
  // practice, and for maths with nothing yet, the start of their year group's CfE level
  function programmeStart(r, sessions) {
    const mine = sessions.filter(s => sameName(s.pupil, r.name)); // newest first
    const quest = questSessions(r.name, sessions);
    const gap = s => P().checkGaps(s.words || [])[0];
    const pickNewest = options => options.filter(o => o.s).sort((a, b) => b.s.at - a.s.at)[0];
    const sOrder = spellingOrder(), mOrder = mathsOrder();
    const nextAfter = (order, s) => { const i = order.indexOf(s.listId); return firstPct(s) >= 80 && order[i + 1] ? order[i + 1] : s.listId; };
    const spellingCheck = mine.find(s => s.listId === P().CHECKS.spelling.id);
    const spellingPractice = mine.find(s => sOrder.includes(s.listId));
    const spelling = pickNewest([
      { s: quest.spell, list: quest.spell && (gap(quest.spell) || afterChecks(sOrder)), why: "Pip's Sound Quest" },
      { s: spellingCheck, list: spellingCheck && (gap(spellingCheck) || afterChecks(sOrder)), why: "the spelling starting check" },
      { s: spellingPractice, list: spellingPractice && nextAfter(sOrder, spellingPractice), why: "their last spelling result" }]);
    const mathsCheck = mine.find(s => s.listId === P().CHECKS.numbers.id);
    const mathsPractice = mine.find(s => mOrder.includes(s.listId));
    const maths = pickNewest([
      { s: quest.numbers, list: quest.numbers && (gap(quest.numbers) || mOrder[mOrder.length - 1]), why: "Pip's Sound Quest" },
      { s: mathsCheck, list: mathsCheck && (gap(mathsCheck) || mOrder[mOrder.length - 1]), why: "the numbers starting check" },
      { s: mathsPractice, list: mathsPractice && nextAfter(mOrder, mathsPractice), why: "their last maths result" }]);
    const level = yearLevel(r.yearGroup);
    // England: the first activity from their year's programme (or the nearest year before it)
    const enYear = inEngland(r) ? E_().expected(r.yearGroup).compare : null;
    const enStart = enYear === null ? null : mOrder.map(id => [id, enWork(id)]).filter(([, w]) => w && w.lo !== null && w.lo <= enYear)
      .sort((a, b) => b[1].lo - a[1].lo || mOrder.indexOf(a[0]) - mOrder.indexOf(b[0]))[0];
    const mathsByYear = enStart ? enStart[0] : level && mOrder.find(id => window.PopActivities.get(id).level === level);
    const yearWhy = enStart ? `${enStart[1].label} work, for ${r.yearGroup}` : `the start of ${level} level, for ${r.yearGroup}`;
    return {
      spelling: spelling ? spelling.list : sOrder[0], spellingWhy: spelling ? spelling.why : "the first spelling list",
      maths: maths ? maths.list : mathsByYear || mOrder[0],
      mathsWhy: maths ? maths.why : mathsByYear ? yearWhy : "the first maths activity"
    };
  }

  // "Add two small numbers." → "I can add two small numbers."
  const canDo = (blurb, title) => (/[.!]$/.test(blurb || "") ? `I can ${blurb[0].toLowerCase()}${blurb.slice(1)}` : `I can answer questions about ${title.toLowerCase()}.`);
  const A_ = () => window.PopActivities;
  const codesOf = (id, level) => {
    const A = A_();
    const act = A && A.get(id);
    if (catalogueList(id)) return (A.tag(id) || {}).eo || [];
    return act ? A.eo(act.organiser, level || act.level, id) : [];
  };

  // The parts of one lesson, with minutes shared out to fit the lesson length
  function lessonParts(prog, n, length) {
    const A = A_();
    const list = prog.focus !== "maths" ? catalogueList(prog.spelling) : null;
    const act = prog.focus !== "literacy" && A ? A.get(prog.maths) : null;
    const stage = list ? phonicsStageOf(prog.spelling) : -1;
    const level = list ? levelOfStage(stage) : "";
    const rotate = arr => arr.filter(Boolean)[(n - 1) % Math.max(1, arr.filter(Boolean).length)] || null;
    const parts = [];
    const game = list ? rotate((STAGE_GAMES[stage] || []).map(id => A.get(id))) : act ? rotate((CANOPY_GAMES[act.level] || []).map(id => A.get(id))) : null;
    if (game) parts.push({ key: "warm", icon: "🎮", where: "device", weight: 1, title: `Warm-up: ${game.title}`, id: game.id,
      how: "A quick game to get going. Praise effort and sharp listening." });
    if (list) {
      const words = list.items.slice(0, 4).map(it => it.spelling).join(", ");
      parts.push({ key: "sounds", icon: "👩‍🏫", where: "you", weight: 2, title: `Teach: ${list.title}`, id: list.id, sheet: { kind: "mapping", id: list.id },
        how: `${list.tip || "Introduce the sound."} Say ${words}… Tap out each sound together, then practise on the practice sheet.`,
        intention: `We are learning to read and spell words with ${list.title.replace(/ \(.*\)$/, "")}.`,
        criteria: ["I can hear each sound in a word.", "I can write the letters for each sound."], codes: codesOf(list.id) });
      parts.push({ key: "spell", icon: "💻", where: "device", weight: 1, title: `Spell: ${list.title}`, id: list.id,
        how: "The pupil hears each word, maps its sounds and spells it. Watch which sounds they miss." });
      const stories = A ? A.AREAS.find(a => a.id === "stories").activities : [];
      const passages = A ? A.AREAS.find(a => a.id === "reading").activities.filter(a => a.passage) : [];
      const blockStory = list.block && stage >= 3 ? stories.filter(s => s.passage && s.passage.block === list.block) : [];
      const fits = blockStory.length ? blockStory : stories.filter(s => s.stage === stage + 1);
      const story = rotate(fits.length ? fits.concat(stage >= 1 ? passages.filter(p => p.level === level) : [])
        : stories.filter(s => s.stage <= stage + 1).concat(passages.filter(p => p.level === level)));
      if (story) parts.push({ key: "read", icon: "📖", where: "device", weight: 2, title: `Read: ${story.title}`, id: story.id, sheet: { kind: "activity", id: story.id },
        how: "Read it together or alone, on screen or on paper, then answer the questions. Ask: what did you like? What might happen next?",
        codes: codesOf(story.id) });
    }
    if (act) {
      const secured = (prog.log || []).filter(l => l.mathsNext && l.maths && l.maths !== act.id).map(l => l.maths);
      const facts = A.get(secured[secured.length - 1]) || null;
      if (facts) parts.push({ key: "facts", icon: "⚡", where: "device", weight: 1, title: `Number facts: ${facts.title}`, id: facts.id,
        how: "A few minutes of quick-fire facts they've already secured, to keep them fluent." });
      parts.push({ key: "maths", icon: "👩‍🏫", where: "you", weight: 3, title: `Teach: ${act.title}`, id: act.id, sheet: { kind: "activity", id: act.id },
        how: `Model one or two with objects, pictures or a number line, then the pupil does the sheet. Talk about it: “How did you work that out? Is there another way?” Mistakes are how we learn.`,
        intention: `We are learning about ${act.title.charAt(0).toLowerCase()}${act.title.slice(1)}.`, criteria: [canDo(act.blurb, act.title)], codes: codesOf(act.id) });
      parts.push({ key: "practise", icon: "💻", where: "device", weight: 1, title: `Practise: ${act.title}`, id: act.id,
        how: "Questions get harder as they go. Every question is read aloud." });
    }
    if (list && list.items.some(it => it.sentence)) parts.push({ key: "dictation", icon: "📝", where: "paper", weight: 1, title: `Dictation: ${list.title}`,
      id: `dictate:${list.id}`, sheet: { kind: "activity", id: `dictate:${list.id}` },
      how: "Read each sentence aloud twice. The pupil writes it: capital letter, spellings and full stop.", codes: codesOf(`dictate:${list.id}`, level) });
    parts.push({ key: "wrap", icon: "⭐", where: "you", weight: 1, title: "Story time, praise and home",
      how: `Share a book the pupil chooses, for the joy of it. Say what they did well. At home: ${list ? `${list.title} on PopSpell, and 10 minutes reading together` : `${act ? act.title : "maths"} on PopSpell, and spotting numbers out and about (prices, clocks, house numbers)`}.` });
    // Short lessons drop the extras first, so the main parts get time to breathe
    const dropFirst = ["facts", "warm", "dictation", "practise", "spell", "read"];
    let use = parts;
    while (use.length > Math.floor((length / 5) * 0.8)) {
      const key = dropFirst.find(k => use.some(p => p.key === k));
      if (!key) break;
      use = use.filter(p => p.key !== key);
    }
    const units = Math.round(length / 5);
    const total = use.reduce((sum, p) => sum + p.weight, 0);
    const exact = use.map(p => (p.weight / total) * units);
    const share = exact.map(x => Math.max(1, Math.floor(x)));
    while (share.reduce((a, b) => a + b, 0) < units) {
      const i = exact.map((x, j) => x - share[j]).reduce((best, x, j, all) => (x > all[best] ? j : best), 0);
      share[i]++;
    }
    while (share.reduce((a, b) => a + b, 0) > units) share[share.indexOf(Math.max(...share))]--;
    return use.map((p, i) => Object.assign(p, { minutes: share[i] * 5 }));
  }

  // The programme moved on one lesson: the next list and maths activity, if the pupil moves on
  function advanced(prog, spellingNext, mathsNext) {
    const mOrder = mathsOrder();
    const next = (order, id, go) => (go && order.includes(id) && order[order.indexOf(id) + 1]) || id;
    return Object.assign({}, prog, { lesson: prog.lesson + 1,
      spelling: prog.focus === "maths" ? prog.spelling : next(orderFor(prog.spelling), prog.spelling, spellingNext),
      maths: prog.focus === "literacy" ? prog.maths : next(mOrder, prog.maths, mathsNext) });
  }
  const WHERE = { you: "👩‍🏫 With you", device: "💻 On the device", paper: "📝 On paper" };
  const lessonTopics = prog => [prog.focus !== "maths" ? titleOf(prog.spelling) : "", prog.focus !== "literacy" ? titleOf(prog.maths) : ""].filter(Boolean).join(" · ");

  let openProgramme = "";
  async function drawProgramme(body) {
    body.innerHTML = `<div class="empty">Loading…</div>`;
    let sessions, roster, assignments;
    try { [sessions, roster, assignments] = await Promise.all([cloud.sessions(current.id, 365), cloud.pupils(current.id), cloud.assignments(current.id)]); }
    catch (err) { return showError(err); }
    if (tab !== "programme" || !body.isConnected) return;
    const prefs = calendarPrefs();
    const length = LESSON_LENGTHS.includes(Number(prefs.length)) ? Number(prefs.length) : 60;
    const today = todayKey();
    const when = d => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
    const rows = roster.map(r => ({ r, a: assignments.find(x => sameName(x.who, r.name)) || null, prog: r.programme || null, start: programmeStart(r, sessions) }))
      .sort((x, y) => (!!y.prog - !!x.prog) || ((x.r.nextLessonDate >= today ? x.r.nextLessonDate : "9999").localeCompare(y.r.nextLessonDate >= today ? y.r.nextLessonDate : "9999")) || x.r.name.localeCompare(y.r.name));
    const listOptions = chosen => ALL_STAGES().map(st => `<optgroup label="${esc(st.stage)}">${st.lists.map(l => `<option value="${esc(l.id)}"${l.id === chosen ? " selected" : ""}>${esc(l.title)}</option>`).join("")}</optgroup>`).join("");
    const mathsOptions = chosen => LEVEL_ORDER.map(lv => `<optgroup label="${lv} level">${mathsOrder().map(id => A_().get(id)).filter(a => a.level === lv)
      .map(a => `<option value="${esc(a.id)}"${a.id === chosen ? " selected" : ""}>${esc(a.title)}</option>`).join("")}</optgroup>`).join("");
    const focusOptions = chosen => [["both", "Literacy and maths"], ["literacy", "Literacy only"], ["maths", "Maths only"]]
      .map(([v, t]) => `<option value="${v}"${v === chosen ? " selected" : ""}>${t}</option>`).join("");
    const startForm = (x, i) => `<div class="add-row prog-start" data-start-form="${i}">
        <label>Spelling and reading <select data-start-spelling>${listOptions(x.prog ? x.prog.spelling : x.start.spelling)}</select></label>
        <label>Maths <select data-start-maths>${mathsOptions(x.prog ? x.prog.maths : x.start.maths)}</select></label>
        <label>Covers <select data-start-focus>${focusOptions(x.prog ? x.prog.focus : "both")}</select></label>
        <button class="btn primary" type="button" data-start="${i}">${x.prog ? "Save changes" : "Start the programme"}</button>
        ${x.prog ? `<button class="btn" type="button" data-stop="${i}">Stop the programme</button>` : ""}</div>`;
    const partCodes = (p, x) => (!p.codes ? "" : inEngland(x.r) ? (ncRef(p.id) ? `<br><span class="prog-codes">${esc(ncRef(p.id))}</span>` : "")
      : p.codes.length ? `<br><span class="prog-codes">CfE ${esc(p.codes.join(", "))}</span>` : "");
    const planTable = (parts, x) => `<table class="t-table prog-plan"><thead><tr><th>Part</th><th>Time</th><th>What to do</th><th></th></tr></thead><tbody>
      ${parts.map(p => `<tr><td><b>${p.icon} ${esc(p.title)}</b><br><span class="hint">${WHERE[p.where]}</span></td><td>${p.minutes} min</td>
        <td>${esc(p.how)}${partCodes(p, x)}</td>
        <td>${p.id && previewHref(p.id) ? `<a class="btn small" href="${esc(previewHref(p.id))}" target="_blank" rel="noopener">▶ Test</a>` : ""}</td></tr>`).join("")}</tbody></table>`;
    // Ready lessons for the gaps a pupil's checks found and the work they're on now; if none
    // match, lessons at the level they're working at
    const readyFor = x => {
      const L = window.PopLessons;
      if (!L) return [];
      const prog = x.prog || { spelling: x.start.spelling, maths: x.start.maths, focus: "both" };
      const mine = sessions.filter(s => sameName(s.pupil, x.r.name));
      const quest = questSessions(x.r.name, sessions);
      const ids = [quest.spell, quest.numbers, mine.find(s => s.listId === P().CHECKS.spelling.id), mine.find(s => s.listId === P().CHECKS.numbers.id)]
        .filter(Boolean).flatMap(s => P().checkGaps(s.words || []).slice(0, 3));
      if (prog.focus !== "maths") ids.push(prog.spelling);
      if (prog.focus !== "literacy") ids.push(prog.maths);
      const out = [];
      const addLesson = l => { if (!out.some(o => o.id === l.id)) out.push(l); };
      // A spelling list with no lesson of its own matches the lessons for its stage's other lists
      const sameStage = id => (stageOf(id) < 0 ? [] : P().STAGES[stageOf(id)].lists.map(l => l.id));
      ids.forEach(id => { const direct = L.forWork(id); (direct.length ? direct : sameStage(id).flatMap(L.forWork)).forEach(addLesson); });
      if (!out.length) {
        const c = levelCheck(x.r, prog);
        // England: lessons covering the year of the work they're on
        if (c.england) [[prog.focus !== "maths" && "Literacy", prog.spelling], [prog.focus !== "literacy" && "Maths", prog.maths]].forEach(([area, id]) => {
          const w = area && enWork(id);
          if (w && w.lo !== null) L.all().filter(l => l.subject === area && enWork(l.id) && enWork(l.id).lo !== null
            && enWork(l.id).lo <= w.lo && enWork(l.id).hi >= w.lo).slice(0, 2).forEach(addLesson);
        });
        else c.areas.forEach(a => L.forArea(a.area, a.level).slice(0, 2).forEach(addLesson));
      }
      return out.slice(0, 4);
    };
    const readyHTML = x => {
      const list = readyFor(x);
      const prog = x.prog || { spelling: x.start.spelling, maths: x.start.maths, focus: "both" };
      const c = levelCheck(x.r, prog);
      const where = l => (c.england ? (enWork(l.id) || {}).label || "" : `${l.level}`);
      // England: browse the library at the band of the work they're on (Reception, Year 1, Year 2, Years 3–4, Years 5–6)
      const browse = c.england
        ? [[prog.focus !== "maths" && "Literacy", prog.spelling], [prog.focus !== "literacy" && "Maths", prog.maths]].filter(([a]) => a)
          .map(([area, id]) => [area, E_().bandOf(enWork(id))]).filter(([, band]) => band)
          .map(([area, band]) => `<button class="linklike" type="button" data-browse="${esc(area)}|${esc(band)}|england">${esc(area)} lessons up to ${esc(band)}</button>`)
        : c.areas.map(a => `<button class="linklike" type="button" data-browse="${esc(a.area)}|${esc(a.level)}">${esc(a.area)} lessons up to ${esc(a.level)} level</button>`);
      return `<details class="prog-more prog-ready" open><summary>📚 Ready lessons for ${esc(x.r.name)}</summary>
        ${list.length ? `<ul>${list.map(l => `<li><b>${esc(c.england ? l.title : asCfe(l).title)}</b> <span class="hint">${esc(c.england ? where(l) : asCfe(l).level)} · ${esc(l.subject)}</span>
          <button class="linklike" type="button" data-open-lesson="${esc(l.id)}">Open</button> ·
          <button class="linklike" type="button" data-print-lesson="${esc(l.id)}">Print</button> ·
          <button class="linklike" type="button" data-paper-lesson="${esc(l.id)}">Record paper result</button></li>`).join("")}</ul>` : ""}
        <p>${browse.join(" · ")}</p></details>`;
    };
    const card = (x, i) => {
      const name = x.r.name;
      const date = x.r.nextLessonDate >= today ? x.r.nextLessonDate : "";
      if (!x.prog) return `<details class="lib-group prog-card" data-name="${esc(name)}"${openProgramme === name ? " open" : ""}>
        <summary><span>${esc(name)}</span><span class="hint">No programme yet</span></summary>
        <div class="prog-body">${levelsHTML(x.r, { spelling: x.start.spelling, maths: x.start.maths, focus: "both" })}${readyHTML(x)}<p>Suggested start: <b>${esc(titleOf(x.start.spelling))}</b> (from ${esc(x.start.spellingWhy)}) and <b>${esc(titleOf(x.start.maths))}</b> (from ${esc(x.start.mathsWhy)}). Change either if you know better.</p>
          ${startForm(x, i)}</div></details>`;
      const parts = lessonParts(x.prog, x.prog.lesson, length);
      const intentions = parts.filter(p => p.intention);
      let ahead = x.prog;
      const coming = [1, 2, 3].map(() => { ahead = advanced(ahead, true, true); return `<li>Lesson ${ahead.lesson}: ${esc(lessonTopics(ahead))}</li>`; }).join("");
      const log = (x.prog.log || []).slice(-6).reverse();
      return `<details class="lib-group prog-card" data-name="${esc(name)}"${openProgramme === name ? " open" : ""}>
        <summary><span>${esc(name)} · Lesson ${x.prog.lesson}</span><span class="hint">${esc(lessonTopics(x.prog))}${date ? ` · ${esc(when(date))}` : ""}</span></summary>
        <div class="prog-body">
          ${levelsHTML(x.r, x.prog)}
          ${readyHTML(x)}
          <h3>Lesson ${x.prog.lesson} · ${length} minutes${date ? ` · ${esc(when(date))}${x.r.lessonTime ? ` at ${esc(x.r.lessonTime)}` : ""}` : ""}</h3>
          ${intentions.map(p => `<p class="prog-li"><b>${esc(p.intention)}</b> ${p.criteria.map(c => `<span class="t-chip">${esc(c)}</span>`).join(" ")}</p>`).join("")}
          ${planTable(parts, x)}
          <div class="row prog-actions">
            <label>Lesson date <input type="date" data-date="${i}" value="${esc(date || today)}" min="${today}"></label>
            <button class="btn primary small" type="button" data-schedule="${i}">📌 Put on ${esc(name)}'s device</button>
            <button class="btn small" type="button" data-pack="${i}">🖨️ Print lesson pack</button>
            <button class="btn small" type="button" data-done="${i}">✅ Lesson done</button>
          </div>
          <details class="prog-more"><summary>Coming up, and lessons so far</summary>
            <p><b>Coming up</b> (if ${esc(name)} is ready to move on):</p><ul>${coming}</ul>
            ${log.length ? `<p><b>Lessons so far</b></p><ul>${log.map(l => `<li>Lesson ${l.n} · ${esc(day(l.at))}: ${[
              l.spelling ? `${esc(titleOf(l.spelling))} (${l.spellingNext ? "moved on" : "practise again"})` : "",
              l.maths ? `${esc(titleOf(l.maths))} (${l.mathsNext ? "moved on" : "practise again"})` : ""].filter(Boolean).join(" · ")}</li>`).join("")}</ul>` : ""}
            <p><b>Change the programme</b></p>${startForm(x, i)}
          </details>
        </div></details>`;
    };
    body.innerHTML = `<div class="work-flow">
        <h2>📘 Lesson programme</h2>
        <p class="hint">A lesson-by-lesson programme for each pupil, starting from their Sound Quest, starting checks or practice. Each lesson mixes work with you, on the device and on paper, and names its CfE outcomes, or for a pupil with an England year group, its national curriculum year and statements. At the end of a lesson, press <b>Lesson done</b> and choose whether they move on.</p>
        <label>Lesson length <select id="progLength">${LESSON_LENGTHS.map(n => `<option value="${n}"${n === length ? " selected" : ""}>${n} minutes</option>`).join("")}</select></label>
      </div>
      ${rows.length ? rows.map(card).join("") : `<div class="empty">Add pupils in the <b>Pupils</b> tab first, then give each one a programme here.</div>`}`;
    // A lesson opened for a pupil follows their curriculum
    const curOf = el => { const x = rows.find(y => y.r.name === el.closest(".prog-card").dataset.name); return x && inEngland(x.r) ? "england" : ""; };
    body.querySelectorAll("[data-open-lesson]").forEach(b => { b.onclick = () => lessonDialog(window.PopLessons.get(b.dataset.openLesson), curOf(b)); });
    body.querySelectorAll("[data-print-lesson]").forEach(b => { b.onclick = () => {
      lessonPrintDialog(window.PopLessons.get(b.dataset.printLesson), b.closest(".prog-card").dataset.name, curOf(b));
    }; });
    body.querySelectorAll("[data-paper-lesson]").forEach(b => { b.onclick = () => {
      paperEvidenceDialog(viewOf(window.PopLessons.get(b.dataset.paperLesson), curOf(b)), b.closest(".prog-card").dataset.name);
    }; });
    // Opens the library for this pupil at their working level and everything below it.
    body.querySelectorAll("[data-browse]").forEach(b => { b.onclick = () => {
      const [subject, level, cur = ""] = b.dataset.browse.split("|");
      saveLibraryPrefs({ cur, level, range: "upto", pupil: b.closest(".prog-card").dataset.name, pupilClass: current.id,
        subject, strand: "", type: "lesson" });
      tab = "library";
      draw();
    }; });
    $("#progLength").onchange = e => { saveCalendarPrefs(Object.assign(calendarPrefs(), { length: Number(e.target.value) })); drawProgramme(body); };
    body.querySelectorAll(".prog-card").forEach(d => d.addEventListener("toggle", () => { if (d.open) openProgramme = d.dataset.name; }));
    const save = async (x, programme) => {
      openProgramme = x.r.name;
      try { await cloud.savePupil(current.id, Object.assign({}, x.r, { programme })); drawProgramme(body); } catch (err) { showError(err); }
    };
    body.querySelectorAll("[data-start]").forEach(b => { b.onclick = () => {
      const x = rows[Number(b.dataset.start)];
      const form = b.closest("[data-start-form]");
      const pick = sel => form.querySelector(sel).value;
      save(x, Object.assign({ lesson: 1, started: Date.now(), log: [] }, x.prog || {},
        { spelling: pick("[data-start-spelling]"), maths: pick("[data-start-maths]"), focus: pick("[data-start-focus]") }));
    }; });
    body.querySelectorAll("[data-stop]").forEach(b => { b.onclick = () => {
      const x = rows[Number(b.dataset.stop)];
      if (confirm(`Stop ${x.r.name}'s programme? Their results stay; only the lesson plan is removed.`)) save(x, null);
    }; });
    body.querySelectorAll("[data-schedule]").forEach(b => { b.onclick = async () => {
      const x = rows[Number(b.dataset.schedule)];
      const date = body.querySelector(`[data-date="${b.dataset.schedule}"]`).value;
      if (!date || date < today) return showError(new Error("Choose today or a later date."));
      const parts = lessonParts(x.prog, x.prog.lesson, length);
      const online = [...new Set(parts.filter(p => p.where === "device" && p.id).map(p => p.id))];
      b.disabled = true;
      try {
        await scheduleLesson(x, online, date, x.prog.focus === "maths" ? x.prog.maths : x.prog.spelling);
        openProgramme = x.r.name;
        notice(`Lesson ${x.prog.lesson} is on ${x.r.name}'s device for ${when(date)}: ${online.map(titleOf).join(", ")}.`);
        drawProgramme(body);
      } catch (err) { b.disabled = false; showError(err); }
    }; });
    body.querySelectorAll("[data-pack]").forEach(b => { b.onclick = () => {
      const x = rows[Number(b.dataset.pack)];
      const date = body.querySelector(`[data-date="${b.dataset.pack}"]`).value || today;
      lessonPackDialog(x, lessonParts(x.prog, x.prog.lesson, length), date, length);
    }; });
    body.querySelectorAll("[data-done]").forEach(b => { b.onclick = () => {
      const x = rows[Number(b.dataset.done)];
      lessonDoneDialog(x, sessions, programme => save(x, programme));
    }; });
  }

  // Puts the lesson's online work on the pupil's device for its date, sets homework, and keeps
  // the parent page and calendar up to date (as Next steps does)
  async function scheduleLesson(x, lists, date, homework) {
    const today = todayKey();
    let plans = (x.a ? x.a.plans : []).filter(p => !(lists.includes(p.list) && p.from === date && p.until === date));
    // Old plans make room when a pupil reaches the limit of 30
    while (plans.length + lists.length > 30 && plans.some(p => p.until < today)) plans.splice(plans.findIndex(p => p.until < today), 1);
    if (plans.length + lists.length > 30) throw new Error("This pupil has the maximum of 30 plans. Remove some in Plans & sheets.");
    await cloud.savePlans(current.id, x.a ? x.a.who : x.r.name, plans.concat(lists.map(list => ({ list, from: date, until: date }))));
    const updated = Object.assign({}, x.r, { homeworkList: homework, nextLessonDate: date });
    await cloud.savePupil(current.id, updated);
    if (x.r.parentLink) { const [s, a] = await parentData(); await publishParent(updated, s, a); }
    if (date !== x.r.nextLessonDate) await calendarAfterSave(updated);
  }

  // End of lesson: how the pupil did on PopSpell since the last lesson, and whether each part moves on
  function lessonDoneDialog(x, sessions, done) {
    const prog = x.prog;
    const since = (prog.log || []).length ? prog.log[prog.log.length - 1].at : prog.started;
    const tracks = [prog.focus !== "maths" && { key: "spelling", id: prog.spelling, order: orderFor(prog.spelling) },
      prog.focus !== "literacy" && { key: "maths", id: prog.maths, order: mathsOrder() }].filter(Boolean).map(t => {
      const s = sessions.find(ss => sameName(ss.pupil, x.r.name) && ss.listId === t.id && ss.at >= since);
      const pct = firstPct(s);
      const next = t.order[t.order.indexOf(t.id) + 1];
      return Object.assign(t, { pct, next, moveOn: !!next && (pct === null || pct >= 80),
        result: s ? `${pct}% right first time on PopSpell${s.source === "worksheet" ? " (marked worksheet)" : ""}` : "No PopSpell result since the last lesson" });
    });
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview cal-dialog";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>✅ ${esc(x.r.name)} · Lesson ${prog.lesson} done</h2>
        <button class="btn small" type="button" data-close>Close</button></div>
      ${tracks.map(t => `<fieldset class="prog-track"><legend><b>${esc(titleOf(t.id))}</b></legend>
        <p class="hint">${esc(t.result)}${t.pct !== null && t.pct < 80 ? ". Under 80%, so practising again is suggested." : t.pct !== null ? ". Ready to move on." : ". Choose practise again if it wasn't secure."}</p>
        <label class="check"><input type="radio" name="${t.key}" value="next"${t.moveOn ? " checked" : ""}${t.next ? "" : " disabled"}> ${t.next ? `Move on to ${esc(titleOf(t.next))}` : "This is the last one in the programme"}</label>
        <label class="check"><input type="radio" name="${t.key}" value="again"${t.moveOn ? "" : " checked"}> Practise ${esc(titleOf(t.id))} again</label></fieldset>`).join("")}
      <div class="row end"><button class="btn primary" type="button" data-save>Save and plan lesson ${prog.lesson + 1}</button></div>`;
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.querySelector("[data-save]").onclick = () => {
      const go = key => { const el = dialog.querySelector(`input[name="${key}"]:checked`); return !!el && el.value === "next"; };
      const spellingNext = go("spelling"), mathsNext = go("maths");
      const log = (prog.log || []).concat({ n: prog.lesson, at: Date.now(), spelling: prog.focus !== "maths" ? prog.spelling : "",
        maths: prog.focus !== "literacy" ? prog.maths : "", spellingNext, mathsNext }).slice(-30);
      dialog.close();
      done(Object.assign(advanced(prog, spellingNext, mathsNext), { log }));
    };
    dialog.showModal();
  }

  // The lesson plan for the teacher, then every sheet the lesson uses, ready to print together
  function lessonPlanHTML(x, parts, date, length) {
    const prog = x.prog;
    const when = new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
    const intentions = parts.filter(p => p.intention);
    const codes = [...new Set(parts.flatMap(p => p.codes || []))];
    const levels = levelCheck(x.r, prog);
    // England: each part's year, domain and the official statement it practises
    const ncParts = levels.england ? parts.filter(p => p.codes && enWork(p.id) && enWork(p.id).statements.length)
      .map(p => { const w = enWork(p.id); return `${w.label} · ${w.domain}: ${w.statements[0].wording}`; }) : [];
    return `${brandHead(`${x.r.name} · Lesson ${prog.lesson}`, `<b>${esc(when)}</b>${x.r.lessonTime ? ` at ${esc(x.r.lessonTime)}` : ""} · ${length} minutes${current ? ` · ${esc(current.name)}` : ""}`)}
      ${!levels.expected ? "" : levels.england
        ? `<p><b>Expected for ${esc(levels.year)}:</b> ${esc(levels.expected.text)}. ${levels.areas.map(a => `<b>${a.area}:</b> ${esc(a.level)} work (${yearStatus(levels.year, a.status).toLowerCase()}).`).join(" ")}</p>`
        : `<p><b>Expected for ${esc(levels.year)}:</b> ${levels.expected[0]} level. ${levels.areas.map(a => `<b>${a.area}:</b> working at ${a.level} level (${LEVEL_STATUS[a.status].toLowerCase()}).`).join(" ")}</p>`}
      ${intentions.map(p => `<p><b>Learning intention:</b> ${esc(p.intention)}<br><b>Success criteria:</b> ${p.criteria.map(esc).join(" ")}</p>`).join("")}
      ${levels.england ? (ncParts.length ? `<p><b>${ncParts.some(t => t.startsWith("Reception")) ? "EYFS and national curriculum (England)" : "National curriculum (England)"}:</b></p><ul>${[...new Set(ncParts)].map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : "")
        : codes.length ? `<p><b>CfE experiences and outcomes:</b> ${esc(codes.join(", "))}</p>` : ""}
      <table><thead><tr><th>Part</th><th>Time</th><th>Where</th><th>What to do</th><th>✓</th></tr></thead><tbody>
        ${parts.map(p => `<tr><td><b>${esc(p.title)}</b></td><td>${p.minutes} min</td><td>${WHERE[p.where].replace(/^\S+ /, "")}</td><td>${esc(p.how)}</td><td class="check-box">□</td></tr>`).join("")}</tbody></table>
      <p><b>Notes</b> (what went well, sounds or facts to revisit):</p><div class="ws-comment"></div>`;
  }
  function lessonPackDialog(x, parts, date, length) {
    const A = A_();
    const sheets = parts.filter(p => p.sheet).map(p => {
      const act = p.sheet.kind === "activity" ? A.get(p.sheet.id) : null;
      const label = { sounds: "Sound map", read: "Story", maths: "Maths sheet", dictation: "Dictation" }[p.key];
      return { title: `${label}: ${p.title.replace(/^[^:]+: /, "")}`, kind: p.sheet.kind, id: p.sheet.id, act, qs: act ? act.make() : null };
    });
    const sheetLevel = s => (inEngland(x.r) ? (enWork(s.id) || {}).label || "" : s.id.startsWith("dictate:") ? levelOfStage(stageOf(s.id.slice(8))) : s.act.level);
    const made = {};
    const pagesOf = (s, i) => (made[i] = made[i] || activityPages(s.act, s.qs, sheetLevel(s), x.r.name));
    const sheetHTML = (s, i) => (s.kind === "mapping" ? worksheetSpec(x.r.name, { list: s.id, from: date, band: bandFor(x.r.yearGroup) }, "practice").html : pagesOf(s, i).pupil);
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>Lesson ${x.prog.lesson} pack</h2>
      ${hideLevelBox()}
      <label class="check"><input type="checkbox" data-sheet="plan" checked> Lesson plan (for you)</label>
      ${sheets.map((s, i) => `<label class="check"><input type="checkbox" data-sheet="${i}" checked> ${esc(s.title)}</label>`).join("")}
      ${sheets.map((s, i) => (s.act ? `<label class="check"><input type="checkbox" data-sheet="a${i}"${heardOnly(s.act) ? " checked" : ""}> ${heardOnly(s.act) ? "To read aloud" : "Answers"} (for you): ${esc(s.title.replace(/^[^:]+: /, ""))}</label>`
        : `<label class="check"><input type="checkbox" data-sheet="a${i}" checked> Words to say (for you): ${esc(s.title.replace(/^[^:]+: /, ""))}</label>`)).join("")}
      <button class="btn small" type="button" data-close>Close</button>
      <button class="btn small primary" type="button" data-print>Print / Save PDF</button></div>
      <section class="sheet-preview-page ws-activity"></section>`;
    document.body.append(dialog);
    // The pupil's sheets together first, then everything for the tutor (plan, words to say, answers).
    // all: every page, chosen or not (for Recently printed)
    const html = (all = false) => {
      const chosen = key => all || dialog.querySelector(`[data-sheet="${key}"]`).checked;
      const pupil = sheets.map((s, i) => (chosen(i) ? sheetHTML(s, i) : ""));
      const adult = [chosen("plan") ? lessonPlanHTML(x, parts, date, length) : ""]
        .concat(sheets.map((s, i) => (!chosen(`a${i}`) ? "" : s.act ? pagesOf(s, i).answers : worksheetSpec(x.r.name, { list: s.id, from: date }, "key").html)));
      return pupil.filter(Boolean).map(h => `<div class="ws-page">${h}</div>`).join("")
        + adult.filter(Boolean).map(h => `<div class="ws-page ws-adult">${h}</div>`).join("");
    };
    const render = () => { const page = dialog.querySelector(".sheet-preview-page"); page.className = `sheet-preview-page ${sheetClass("ws-activity")}`;
      page.innerHTML = html(); fitPages(page, sheetClass("ws-activity")); };
    dialog.querySelectorAll("[data-sheet]").forEach(el => { el.onchange = render; });
    wireHideLevel(dialog, render);
    render();
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.querySelector("[data-print]").onclick = () => { const sheet = html(); dialog.close();
      if (sheet) printSheet(sheetClass("ws-activity"), sheet, { title: `Lesson ${x.prog.lesson} pack`, who: x.r.name, pages: html(true) }); };
    dialog.showModal();
  }

  /* ---------- Private lesson diary ---------- */

  async function drawDiary(body) {
    body.innerHTML = `<div class="empty">Loading…</div>`;
    let entries, sessions, assignments;
    try { [entries, sessions, assignments] = await Promise.all([
      cloud.diary(current.id), cloud.sessions(current.id, 365), cloud.assignments(current.id)
    ]); } catch (err) { return showError(err); }
    if (tab !== "diary" || !body.isConnected) return;
    const names = [...new Set(sessions.map(s => s.pupil).concat(assignments.map(a => a.who))
      .concat(entries.map(e => e.pupil)).filter(n => n && n.toLowerCase() !== "everyone"))]
      .sort((a, b) => a.localeCompare(b));
    const summaries = summarise(sessions);
    body.innerHTML = `<p class="hint">Keep a private record of what each pupil did and what to cover next. Choose a next list and date to put it on their online schedule automatically. These notes are visible to teachers and site admins only.</p>
      <form class="t-diary-form" id="diaryForm">
        <div class="add-row"><label>Pupil <input type="text" id="diaryPupil" list="diaryNames" maxlength="40" required></label>
          <datalist id="diaryNames">${names.map(n => `<option value="${esc(n)}">`).join("")}</datalist>
          <label>Lesson date <input type="date" id="diaryDate" value="${todayKey()}" required></label></div>
        <div class="empty" id="diaryProgress">Choose a pupil to see their recorded progress.</div>
        <label>Last work and progress <textarea id="diaryLast" rows="4" maxlength="2000" placeholder="What did the pupil practise? What went well or needs more work? Your evidence: what they said or explained, what they did without help, and anything they used in a new context."></textarea></label>
        <button class="btn small" type="button" id="useProgress">Use latest result as a starting note</button>
        <label>Next lesson <textarea id="diaryNext" rows="4" maxlength="2000" placeholder="What should happen next lesson?"></textarea></label>
        <div class="add-row"><label>Next spelling list (optional) <select id="diaryNextList">${catalogueOptions()}</select></label>
          <label>On this date <input type="date" id="diaryNextDate"></label></div>
        <div class="row end"><button class="btn primary" type="submit">Save diary entry</button></div>
      </form>
      <h2 class="t-h2">Recent diary entries</h2>
      ${entries.length ? `<div class="pupil-grid">${entries.map(e => `<article class="pcard diary-entry" data-pupil="${esc(e.pupil.toLowerCase())}">
        <h3>${esc(e.pupil)} · ${esc(e.lessonDate)}</h3>
        <p><b>Last work:</b> ${esc(e.lastWork || "—")}</p><p><b>Next lesson:</b> ${esc(e.nextLesson || "—")}</p>
        ${e.nextList ? `<p class="meta">Scheduled: ${esc(listTitle(e.nextList))} · ${esc(e.nextDate)}</p>` : ""}
        <p class="meta">Recorded by ${esc(e.by)}</p></article>`).join("")}</div>` : `<div class="empty">No diary entries yet.</div>`}`;
    const progress = () => {
      const name = $("#diaryPupil").value.trim().toLowerCase();
      const p = summaries.find(x => x.pupil.toLowerCase() === name);
      const latest = sessions.find(s => String(s.pupil || "").trim().toLowerCase() === name);
      $("#diaryProgress").innerHTML = p ? `<b>Recorded progress:</b> ${p.lists} lists, ${p.right}/${p.words} words right,
        ${p.firstGo} first time. ${p.topSounds.length ? `Sounds to revisit: ${p.topSounds.map(([s]) => esc(s)).join(", ")}.` : ""}
        ${latest ? `Latest: ${esc(latest.list)} on ${day(latest.at)} (${latest.source === "worksheet" ? "worksheet" : "online"}).` : ""}`
        : "No recorded work yet for this pupil.";
      return latest;
    };
    $("#diaryPupil").oninput = progress;
    $("#useProgress").onclick = () => {
      const latest = progress();
      if (!latest) return;
      const words = latest.words || [];
      const first = words.filter(w => w.correct && w.triesUsed === 1).length;
      const right = words.filter(w => w.correct).length;
      const missed = [...new Set(words.flatMap(w => w.missed || []))];
      $("#diaryLast").value = `${latest.list} (${latest.source === "worksheet" ? "worksheet" : "online"}): ${right}/${words.length} correct, ${first} first time.`
        + (missed.length ? ` Sounds to revisit: ${missed.join(", ")}.` : "");
    };
    $("#diaryForm").onsubmit = async e => {
      e.preventDefault();
      const entry = { pupil: $("#diaryPupil").value.trim(), lessonDate: $("#diaryDate").value,
        lastWork: $("#diaryLast").value.trim(), nextLesson: $("#diaryNext").value.trim(),
        nextList: $("#diaryNextList").value, nextDate: $("#diaryNextDate").value };
      if (!entry.lastWork && !entry.nextLesson) return showError(new Error("Write at least one lesson note."));
      if (entry.nextList && !entry.nextDate) return $("#diaryNextDate").focus();
      if (entry.nextDate && !entry.nextList) return $("#diaryNextList").focus();
      try { await cloud.saveDiary(current.id, entry); drawDiary(body); } catch (err) { showError(err); }
    };
  }

  /* ---------- Pupils' results ---------- */

  function summarise(sessions) {
    const pupils = {};
    sessions.forEach(s => {
      const key = String(s.pupil || "").trim().toLowerCase();
      const p = pupils[key] = pupils[key] || { pupil: String(s.pupil || "").trim(), lists: 0,
        worksheets: 0, words: 0, right: 0, firstGo: 0, last: 0, recent: [], sounds: {}, lastSwitch: null, lastCanopy: null };
      const words = s.words || [];
      p.lists++;
      if (s.source === "worksheet") p.worksheets++;
      p.words += words.length;
      p.right += words.filter(w => w.correct).length;
      const first = words.filter(w => w.correct && w.triesUsed === 1).length;
      p.firstGo += first;
      p.last = Math.max(p.last, s.at);
      if (p.recent.length < 4) p.recent.push({ at: s.at, list: s.list,
        source: s.source === "worksheet" ? "Worksheet" : "Online", score: `${first}/${words.length}` });
      if (String(s.listId || "").startsWith("g-switch-") && (!p.lastSwitch || s.at > p.lastSwitch.at))
        p.lastSwitch = { at: s.at, list: s.list, words };
      if (String(s.listId || "").startsWith("g-canopy-") && (!p.lastCanopy || s.at > p.lastCanopy.at))
        p.lastCanopy = { at: s.at, list: s.list, words };
      words.forEach(w => (w.missed || []).forEach(m => { p.sounds[m] = (p.sounds[m] || 0) + 1; }));
    });
    return Object.values(pupils).map(p => Object.assign(p, {
      topSounds: Object.entries(p.sounds).sort((a, b) => b[1] - a[1]).slice(0, 6)
    })).sort((a, b) => a.pupil.localeCompare(b.pupil));
  }

  function downloadCSV(sessions) {
    const cell = v => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
    const lines = [["Date", "Time", "Pupil", "List", "Source", "Word", "Sounds", "Result", "Wrong tries", "Skills missed", "Seconds", "Number groups"].map(cell).join(",")];
    sessions.slice().reverse().forEach(s => (s.words || []).forEach(w => {
      const d = new Date(s.at);
      const result = (w.challenge ? "New word: " : "") + (w.correct ? (w.triesUsed === 1 ? "Right first time" : `Right on try ${w.triesUsed}`) : "Missed");
      lines.push([d.toLocaleDateString("en-GB"), d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }), s.pupil, s.list,
        s.source === "worksheet" ? "Worksheet" : "Online", w.word, w.sounds, result,
        (w.wrong || []).join(" "), (w.missed || []).join(" "), w.seconds ?? "", (w.methods || []).join("; ")].map(cell).join(","));
    }));
    const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `popspell-${current.name.replace(/[^\w]+/g, "-").toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  /* ---------- Curriculum for Excellence: progress by organiser ---------- */

  // Secure in practice: 85%+ right first time on 10+ questions over 2+ days. Developing: 60%+. Below that: needs support.
  // It's evidence from PopSpell practice for the teacher's judgement, never a level or curriculum judgement in itself.
  function cfeStatus(row) {
    if (row.items < 5) return { key: "none", text: "Not enough yet" };
    const pct = row.first / row.items;
    if (pct >= 0.85 && row.items >= 10 && row.days.size >= 2) return { key: "secure", text: "Secure in practice" };
    if (pct >= 0.6) return { key: "developing", text: "Developing" };
    return { key: "support", text: "Needs support" };
  }

  const SECURE_NOTE = "Secure in practice means 85% or more right first time, on at least 10 questions over two or more days, in PopSpell work. It is evidence for the teacher's judgement, alongside what they see in lessons, how the pupil explains their thinking and work in new contexts. It is not a CfE level or a national curriculum judgement.";
  const evidence = r => `${r.items} questions on ${r.days.size} ${r.days.size === 1 ? "day" : "days"}${r.from ? `, ${shortDay(r.from)}${r.to && shortDay(r.to) !== shortDay(r.from) ? `–${shortDay(r.to)}` : ""}` : ""}`;
  const shortDay = t => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  // England pupils' rows are national curriculum strands with the years of the work done in them
  const enStrandOf = id => { const w = enWork(id); return w && w.strand ? w.strand : "Other work"; };
  function cfeRows(sessions, pupilName, en = false) {
    const A = window.PopActivities;
    const rows = {};
    // Starting checks deliberately go past what a pupil can do, so they'd drag the status down
    sessions.filter(s => !P().isAssessment(s.listId))
      .filter(s => !pupilName || String(s.pupil || "").trim().toLowerCase() === pupilName.toLowerCase()).forEach(s => {
      const tag = (A && A.tag(s.listId)) || { organiser: "Other work", level: "" };
      // Scottish pupils' England-only work has its own row, so it never counts towards a CfE organiser
      const key = en ? enStrandOf(s.listId) : englandOnly(s.listId) ? EN_PRACTICE : tag.organiser;
      const r = rows[key] = rows[key] || { organiser: key, levels: new Set(), years: new Set(), work: new Set(), items: 0, first: 0, days: new Set(), skills: {}, from: 0, to: 0 };
      if (!r.from || s.at < r.from) r.from = s.at;
      if (s.at > r.to) r.to = s.at;
      if (tag.level && key !== EN_PRACTICE) r.levels.add(tag.level);
      const w = en ? enWork(s.listId) : null;
      if (w && w.lo !== null) r.years.add(w.lo);
      r.work.add(s.list);
      r.days.add(new Date(s.at).toDateString());
      (s.words || []).forEach(w => {
        r.items++;
        if (w.correct && w.triesUsed === 1) r.first++;
        (w.missed || []).forEach(m => { r.skills[m] = (r.skills[m] || 0) + 1; });
      });
    });
    const levelOrder = ["Early", "First", "Second", "Third", "Fourth"];
    return Object.values(rows).map(r => Object.assign(r, {
      status: cfeStatus(r), pct: r.items ? Math.round((r.first / r.items) * 100) : 0,
      levelText: en ? (r.years.size ? E_().rangeLabel(Math.min(...r.years), Math.max(...r.years)) : "")
        : levelOrder.filter(l => r.levels.has(l)).join(", "),
      topSkills: Object.entries(r.skills).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([s]) => s)
    })).sort((a, b) => (a.organiser === EN_PRACTICE) - (b.organiser === EN_PRACTICE)
      || (en ? E_().STRAND_ORDER.indexOf(a.organiser) - E_().STRAND_ORDER.indexOf(b.organiser) : 0) || a.organiser.localeCompare(b.organiser));
  }

  const PAPER_STATUS = { secure: "Secure in this lesson", developing: "Developing, with support", support: "Needs more teaching or practice" };
  const paperWorkTitle = r => r.sheetTitle ? `${r.lessonTitle}: ${r.sheetTitle}` : r.lessonTitle;
  const paperDetail = r => [r.criteria?.length ? `Seen: ${r.criteria.join("; ")}` : "", r.note || ""].filter(Boolean).join(". ") || "—";

  function pupilLoginDialog(pupil, refresh) {
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview cal-dialog";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>${pupil.loginCode ? "Replace" : "Issue"} ${esc(pupil.name)}'s login</h2><button class="btn small" type="button" data-close>Close</button></div>
      <p>${esc(pupil.name)} will tap their name on a prepared tablet or open their personal link at home, then enter this four-digit PIN.</p>
      ${pupil.loginCode ? "<p class=\"hint\">Replacing this login stops the old link and PIN opening pupil records.</p>" : ""}
      <form id="issuePupilLogin"><label>Choose a four-digit PIN with the pupil <input type="text" name="pin" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required></label>
        <div class="row end"><button class="btn primary" type="submit">${pupil.loginCode ? "Replace login" : "Issue login"}</button></div></form>`;
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.querySelector("#issuePupilLogin").onsubmit = async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const pin = form.elements.pin.value;
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      try {
        const { code } = await cloud.issuePupilLogin(current.id, pupil.name, pin);
        try {
          const saved = JSON.parse(localStorage.getItem(TABLET_KEY) || "{}");
          if (Array.isArray(saved[current.id])) {
            const tile = saved[current.id].find(t => sameName(t.name, pupil.name));
            if (tile) tile.code = code; else saved[current.id].push({ name: pupil.name, code });
            localStorage.setItem(TABLET_KEY, JSON.stringify(saved));
          }
        } catch { /* this device has not been set up as a pupil tablet */ }
        const link = `${location.origin}${location.pathname}#/p/${code}`;
        form.remove();
        dialog.insertAdjacentHTML("beforeend", `<p><b>Login ready.</b> ${esc(pupil.name)} can use this PIN now. Tell them the four digits; PopSpell does not store or show the PIN again.</p>
          <label>Personal link for home <input type="text" readonly class="t-link" value="${esc(link)}"></label>
          <button class="btn small" type="button" data-copy-login>Copy link</button>`);
        dialog.querySelector("[data-copy-login]").onclick = async () => {
          await navigator.clipboard.writeText(link);
          dialog.querySelector("[data-copy-login]").textContent = "Copied";
        };
        refresh();
      } catch (err) { button.disabled = false; dialogError(dialog, err); }
    };
    dialog.showModal();
  }
  function printReport(pupilName, sessions, en = false, paperEvidence = []) {
    const rows = cfeRows(sessions, pupilName, en);
    const paper = paperEvidence.filter(r => sameName(r.pupil, pupilName)).slice(0, 8);
    const period = (PERIODS.find(([d]) => d === days) || [0, ""])[1];
    printSheet("ws-report", `${brandHead("Progress report")}
      <p><b>Pupil:</b> ${esc(pupilName)} &nbsp; <b>Class:</b> ${esc(current.name)} &nbsp; <b>Period:</b> ${esc(period)} &nbsp; <b>Printed:</b> ${esc(new Date().toLocaleDateString("en-GB"))}</p>
      <p>Grouped by ${en ? "national curriculum (England) strand, with the years the work comes from" : "Curriculum for Excellence organiser"}. “Right first time” counts questions answered correctly without help.
        ${SECURE_NOTE}${!en && rows.some(r => r.organiser === EN_PRACTICE) ? ` Work from England's curriculum is shown on its own row, as extra practice: it isn't part of any CfE organiser.` : ""}</p>
      <table><thead><tr><th>${en ? "Strand" : "Organiser"}</th><th>${en ? "Year" : "Level"}</th><th>Work done</th><th>Evidence</th><th>Right first time</th><th>Status</th><th>To work on</th></tr></thead>
      <tbody>${rows.map(r => `<tr><td>${esc(r.organiser)}</td><td>${esc(r.levelText)}</td><td>${esc([...r.work].slice(0, 6).join(", "))}${r.work.size > 6 ? "…" : ""}</td>
        <td>${esc(evidence(r))}</td><td>${r.pct}%</td><td><b>${esc(r.status.text)}</b></td><td>${esc(r.topSkills.join(", ") || "—")}</td></tr>`).join("")
        || `<tr><td colspan="7">No work recorded in this period.</td></tr>`}</tbody></table>
      ${paper.length ? `<h2>Teacher-marked paper lessons</h2><p>These are the teacher's judgements from paper work. They are kept separate from online scores.</p>
        <table><thead><tr><th>Date</th><th>Lesson</th><th>Judgement</th><th>Evidence and next step</th></tr></thead><tbody>
        ${paper.map(r => `<tr><td>${esc(day(r.at))}</td><td>${esc(paperWorkTitle(r))}</td><td>${esc(PAPER_STATUS[r.status] || r.status)}</td><td>${esc(paperDetail(r))}</td></tr>`).join("")}</tbody></table>` : ""}
      <p><b>The teacher's own evidence</b> (what you've seen in lessons, how the pupil explains their thinking, work in new contexts):</p><p class="ws-comment"></p>
      <p><b>Teacher's comment:</b></p><p class="ws-comment"></p>`);
  }

  /* ---------- New pupil: profile, Pip's Sound Quest, and the starting assessment report ---------- */

  // A pupil's year group also says which curriculum they follow: P1 to S6 are Scotland's,
  // Reception and Year 1 to Year 13 are England's
  const YEAR_GROUPS = ["Nursery", "P1", "P2", "P3", "P4", "P5", "P6", "P7", "S1", "S2", "S3", "S4", "S5", "S6"];
  const ENGLAND_YEARS = () => (E_() ? E_().YEARS.map(y => y[0]) : []);
  const yearOptions = chosen => `<optgroup label="Scotland (Curriculum for Excellence)">${YEAR_GROUPS.map(y => `<option${chosen === y ? " selected" : ""}>${y}</option>`).join("")}</optgroup>
    ${ENGLAND_YEARS().length ? `<optgroup label="England (national curriculum)">${ENGLAND_YEARS().map(y => `<option${chosen === y ? " selected" : ""}>${y}</option>`).join("")}</optgroup>` : ""}`;
  // The next school year, for the New school year button ("" after the last year of school)
  const nextYear = y => {
    const scot = YEAR_GROUPS.indexOf(y);
    if (scot >= 0) return YEAR_GROUPS[scot + 1] || "";
    const en = ENGLAND_YEARS().indexOf(y);
    return en >= 0 ? ENGLAND_YEARS()[en + 1] || "" : "";
  };
  // Pupils from S1 and Year 7 up see the older look: no mascot or stickers, calmer colours. Their
  // work still follows the level they're working at; this is only how the screens look.
  const OLDER_FROM = new Set(["S1", "S2", "S3", "S4", "S5", "S6", "Year 7", "Year 8", "Year 9", "Year 10", "Year 11", "Year 12", "Year 13"]);
  const LOOK_CHOICES = [["auto", "Automatic (from their year group)"], ["younger", "PopSpell's usual look, with Pip"], ["older", "Older look, no mascot or stickers"]];
  const lookFor = (choice, yearGroup) => (choice === "older" || (choice !== "younger" && OLDER_FROM.has(yearGroup)) ? "older" : "");
  const NEED_CHIPS = ["Dyslexia (or suspected)", "English as an additional language", "ADHD", "Speech and language", "Hearing", "Sight", "Anxious about learning", "Needs short tasks"];
  // The quest's link: joins the class, signs the device in as the child, and opens the quest
  const assessLink = name => homeLink(name) ? `${homeLink(name)}?then=assess` : "";
  const stageOf = listId => P().STAGES.findIndex(st => st.lists.some(l => l.id === listId));
  const levelOfStage = i => ((P().STAGES[i] || {}).level || (i <= 0 ? "Early" : "First")); // as the lists' CfE labels

  // The latest go at each island, from the results the teacher already has
  function questSessions(name, sessions) {
    const mine = sessions.filter(s => sameName(s.pupil, name)).sort((a, b) => b.at - a.at);
    return Object.fromEntries(P().QUEST.map(isl => [isl.key, mine.find(s => s.listId === isl.id) || null]));
  }

  // What each island shows: a CfE level (where it can say), a plain-English finding, and a next step
  function questFindings(found, en = false) {
    const A = window.PopActivities;
    const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
    const status = p => (p >= 80 ? "Secure" : p >= 50 ? "Developing" : "Needs support");
    const out = {};
    if (found.listen) {
      const words = found.listen.words || [];
      const by = {};
      words.forEach(w => { const k = w.from || "other"; by[k] = by[k] || [0, 0]; by[k][1]++; if (w.correct) by[k][0]++; });
      const name = { "l-rhyme": "Rhyme", "l-first-sound": "First sounds", "l-count-sounds": "Counting sounds" };
      const right = words.filter(w => w.correct).length;
      out.listen = { area: "Listening for sounds (phonological awareness)", level: "Early", id: "l-count-sounds", status: status(pct(right, words.length)),
        detail: Object.entries(by).map(([k, [r, n]]) => `${name[k] || k} ${r} of ${n}`).join(" · "),
        next: pct(right, words.length) >= 80 ? "Secure: no extra sound games needed." : "Short daily sound games: rhyme, first sounds and tapping out sounds." };
    }
    // Reading and spelling are placed on the phonics stages: secure up to the stage before the first gap
    const phonics = (s, area, verb) => {
      if (!s) return null;
      const gaps = P().checkGaps(s.words || []);
      if (!gaps.length) return { area, level: "Second", top: "kn-wr", status: "Secure", gap: null,
        detail: `${verb} every stage tested, through EA Stage 3 (more ways to write sounds).`,
        next: en ? "Move on to the Years 3–4 spelling rules and word list, and longer texts." : "Move on to EA Stages 4 to 7 (phonics into spelling), Block 1, and longer texts." };
      const g = stageOf(gaps[0]);
      const st = P().STAGES[g];
      return { area, level: levelOfStage(g), id: gaps[0], status: g === 0 ? "Needs support" : "Developing", gap: gaps[0],
        detail: `${g ? `Secure up to ${P().STAGES[g - 1].stage}. ` : ""}Starts to find it tricky at ${st.stage}: ${gaps.map(titleOf).slice(0, 3).join(", ")}.`,
        next: `Start ${verb === "Read" ? "reading" : "spelling"} practice at ${titleOf(gaps[0])}.` };
    };
    out.read = phonics(found.read, "Reading: sounding out words (decoding)", "Read");
    out.spell = phonics(found.spell, "Spelling", "Spelt");
    if (found.story) {
      const words = found.story.words || [];
      const id = String((words.find(w => w.from) || {}).from || "").replace(/^story:/, "");
      const story = (window.STORIES || []).find(s => s.id === id) || (window.PASSAGES || []).find(p => p.id === id);
      const level = story ? story.level || levelOfStage((story.stage || 1) - 1) : "";
      const right = words.filter(w => w.correct).length;
      const storyAct = story ? `${(window.STORIES || []).includes(story) ? "s" : "r"}-${story.id}` : "";
      out.story = { area: "Reading: understanding a story", level, id: storyAct, status: status(pct(right, words.length)),
        detail: `${story ? `"${story.title}"` : "A story"} read alone: ${right} of ${words.length} questions right.`,
        next: pct(right, words.length) >= 80 ? "Understanding is secure at this level: build up to longer texts." : "Talk about stories together: who, where, what happened, and why." };
    }
    if (found.numbers) {
      const gaps = P().checkGaps(found.numbers.words || []);
      const act = gaps.length && A ? A.get(gaps[0]) : null;
      out.numbers = { area: en ? "Maths: number and calculation" : "Numeracy: number and number processes", level: act ? act.level : "Second", id: act ? act.id : "", top: act ? "" : "n-percent", status: act ? (act.level === "Early" ? "Needs support" : "Developing") : "Secure",
        detail: act ? `Starts to find it tricky at ${act.title} (${en ? ncLine(act.id) || act.level : `${act.level} level`})${gaps.length > 1 ? `; also ${gaps.slice(1, 3).map(id => (A.get(id) || {}).title || id).join(", ")}` : ""}.` : `Answered every number question tested, through ${en ? "Year 5 and 6 work" : "Second level"}.`,
        next: act ? `Start number practice at ${act.title}.` : en ? "Move on to Year 5 and 6 measurement, fractions and statistics." : "Move on to Second-level measurement, fractions and data." };
    }
    return out;
  }

  function assessmentReport(pupil, sessions) {
    const found = questSessions(pupil.name, sessions);
    const f = questFindings(found, inEngland(pupil));
    const rows = ["listen", "read", "story", "spell", "numbers"].filter(k => f[k]);
    const dates = Object.values(found).filter(Boolean).map(s => s.at);
    const lower = (...ls) => ls.filter(Boolean).sort((a, b) => LEVEL_ORDER.indexOf(a) - LEVEL_ORDER.indexOf(b))[0];
    const literacy = lower(f.read && f.read.level, f.spell && f.spell.level);
    const badge = s => `<span class="ar-status ar-${s.toLowerCase().replace(/\s+/g, "-")}">${esc(s)}</span>`;
    const strengths = rows.filter(k => f[k].status === "Secure").map(k => f[k].area);
    // England: national curriculum years instead of CfE levels
    const en = inEngland(pupil);
    const enLabel = x => { const w = enWork(x.id || x.top); return !w || w.lo === null ? "—" : x.top && !x.id ? `Secure through ${w.label}` : w.label; };
    const enLow = (...xs) => xs.filter(x => x && enWork(x.id || x.top)).map(x => enWork(x.id || x.top)).sort((a, b) => a.lo - b.lo)[0];
    const exp = en ? E_().expected(pupil.yearGroup) : null;
    const lit = en ? enLow(f.read, f.spell) : null, num = en && f.numbers ? enWork(f.numbers.id || f.numbers.top) : null;
    return `<div class="ar">
      <div class="ar-head"><img src="assets/brand/wordmark.png" alt="PopSpell" width="96">
        <div><h1>Starting assessment</h1><p class="ar-sub">Pip's Sound Quest · ${esc(current.name)}</p></div>
        <img src="assets/brand/pip-mascot.png" alt="" width="70"></div>
      <table class="ar-facts"><tr><th>Pupil</th><td>${esc(pupil.name)}</td><th>Year group</th><td>${esc(pupil.yearGroup || "—")}</td></tr>
        <tr><th>Assessed</th><td>${dates.length ? esc([...new Set(dates.sort().map(day))].join(", ")) : "—"}</td><th>Teacher</th><td>${esc(current.teacherName || me.name || "")}</td></tr></table>
      ${en ? (lit || num ? `<div class="ar-summary">
        ${lit ? `<div><span>Literacy</span><b>Working on ${esc(lit.label)} work</b>${exp ? `<small>${esc(yearStatus(pupil.yearGroup, E_().status(pupil.yearGroup, lit)))}</small>` : ""}</div>` : ""}
        ${num ? `<div><span>Maths</span><b>Working on ${esc(num.label)} work</b>${exp ? `<small>${esc(yearStatus(pupil.yearGroup, E_().status(pupil.yearGroup, num)))}</small>` : ""}</div>` : ""}
      </div>${exp ? `<p class="hint">Expected for ${esc(pupil.yearGroup)}: ${esc(exp.text)}.</p>` : ""}` : "")
      : literacy || f.numbers ? `<div class="ar-summary">
        ${literacy ? `<div><span>Literacy</span><b>Working within ${esc(literacy)} level</b></div>` : ""}
        ${f.numbers ? `<div><span>Numeracy</span><b>Working within ${esc(f.numbers.level)} level</b></div>` : ""}
      </div>` : ""}
      <h2>What we found</h2>
      ${rows.length ? `<table class="ar-table"><thead><tr><th>Area</th><th>${en ? "Curriculum year" : "CfE level"}</th><th>Status</th><th>What we found</th><th>Next step</th></tr></thead><tbody>
        ${rows.map(k => `<tr><td><b>${esc(f[k].area)}</b></td><td>${esc(en ? enLabel(f[k]) : f[k].level || "—")}</td><td>${badge(f[k].status)}</td><td>${esc(f[k].detail)}</td><td>${esc(f[k].next)}</td></tr>`).join("")}
      </tbody></table>` : `<p>No islands finished yet.</p>`}
      ${strengths.length ? `<h2>Strengths</h2><ul>${strengths.map(s => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
      <h2>Recommended starting points</h2><ul>
        ${f.read && f.read.gap ? `<li>Reading practice: <b>${esc(titleOf(f.read.gap))}</b></li>` : ""}
        ${f.spell && f.spell.gap ? `<li>Spelling list: <b>${esc(titleOf(f.spell.gap))}</b></li>` : ""}
        ${f.numbers && f.numbers.status !== "Secure" ? `<li>${esc(f.numbers.next)}</li>` : ""}
        ${f.listen && f.listen.status !== "Secure" ? `<li>${esc(f.listen.next)}</li>` : ""}
        <li>These are planned with one click in PopSpell's Next steps.</li></ul>
      ${pupil.needs || pupil.likes ? `<h2>About ${esc(pupil.name)}</h2>
        ${pupil.needs ? `<p><b>Things to bear in mind:</b> ${esc(pupil.needs)}</p>` : ""}
        ${pupil.likes ? `<p><b>Enjoys:</b> ${esc(pupil.likes)}</p>` : ""}` : ""}
      <h2>Teacher's comments</h2><div class="ws-comment"></div>
      <p class="ar-note"><b>About this assessment.</b> Pip's Sound Quest is a short, adaptive check played as a game. Each part stops as soon as the work becomes too hard, so the child is never left struggling, and it shows a starting point rather than everything they can do. ${en
      ? "Curriculum years are indicative: they show which year of England's national curriculum (or, for Reception, the Early Learning Goals) the work comes from, and should be confirmed by the teacher's own judgement against the programmes of study."
      : "CfE levels are indicative: they should be confirmed by the teacher's own judgement against the Curriculum for Excellence benchmarks."}</p>
    </div>`;
  }

  function previewReport(pupil, sessions) {
    const html = assessmentReport(pupil, sessions);
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>Assessment report</h2>
        <button class="btn small" type="button" data-close>Close</button>
        <button class="btn small primary" type="button" data-print>🖨️ Print / Save PDF</button></div>
      <section class="sheet-preview-page ws-report">${html}</section>`;
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.querySelector("[data-print]").onclick = () => { dialog.close(); printSheet("ws-report", html); };
    dialog.showModal();
  }

  /* ---------- Phonics check practice, marked live (England's Year 1 phonics screening check) ---------- */

  // Like the real check: 40 words in two sections, a mix of real words and pseudo-words (shown with
  // an alien), read aloud by the child and marked by the teacher. Section 2 has harder graphemes and
  // more letters. Real words come from PopSpell's phonics stages; the pseudo-words follow the same
  // patterns but aren't English words.
  const PSEUDO_1 = ["vot", "jat", "fep", "zid", "yop", "keb", "shum", "thig", "chab", "quen", "zell", "vock", "gax", "thep", "shob",
    "nump", "jeck", "lom", "wib", "chiv", "zang"];
  const PSEUDO_2 = ["zort", "thurk", "prowt", "fleak", "skoid", "glurn", "trime", "zoam", "strom", "blurd", "thrail", "splog", "dright",
    "glaim", "snoath", "frelp", "jeest", "scrund", "whid", "koil", "vurt", "plew", "quaib", "sporl", "jound", "chaib"];
  function phonicsCheckWords() {
    const realFrom = stages => shuffle([...new Set(stages.flatMap(i => (P().STAGES[i] || { lists: [] }).lists)
      .flatMap(l => (catalogueList(l.id) || { items: [] }).items).filter(it => !it.whole && /^[a-z]{3,6}$/.test(it.spelling))
      .map(it => it.spelling))]);
    const section = (n, real, pseudo) => shuffle(real.slice(0, 10).map(word => ({ word, alien: false }))
      .concat(shuffle(pseudo).slice(0, 10).map(word => ({ word, alien: true })))).map(w => Object.assign(w, { section: n }));
    return section(1, realFrom([0]), PSEUDO_1).concat(section(2, realFrom([1]), PSEUDO_2));
  }
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function phonicsCheckDialog(r) {
    const words = phonicsCheckWords();
    const marks = [];   // { correct, missed: [graphemes] } per word
    let i = -1, onMyScreen = false, saved = false;
    const link = homeLink(r.name) ? `${homeLink(r.name)}?then=phonics` : "";
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview cal-dialog phonics-dialog";
    document.body.append(dialog);
    const push = () => cloud.setDrive(current.id, r.name, i >= 0 && i < words.length
      ? { word: words[i].word, n: i + 1, total: words.length, alien: words[i].alien, section: words[i].section } : null)
      .catch(err => showError(err));
    const close = () => { if (i >= 0 && !saved) cloud.setDrive(current.id, r.name, null).catch(() => {}); dialog.close(); };
    const head = title => `<div class="worksheet-preview-actions"><h2>🔤 ${esc(title)}</h2><button class="btn small" type="button" data-close>Close</button></div>`;

    const intro = () => {
      dialog.innerHTML = `${head(`Phonics check practice: ${r.name}`)}
        <p>Practice for England's Year 1 <b>phonics screening check</b>: 40 words in two sections, a mix of real words and pseudo-words (made-up words, shown with an alien). ${esc(r.name)} reads each word aloud and you mark it. Section 2 is harder.</p>
        <ol class="help-steps">
          <li>On ${esc(r.name)}'s device, open this link. It shows each word as you move through: <span class="t-link-row"><input class="t-link" readonly value="${esc(link)}" aria-label="Phonics check link"> <button class="btn small" type="button" data-copy>Copy</button></span></li>
          <li>Or, if they're not on a device, share your screen and press <b>Show on my screen</b> during the check.</li>
          <li>Mark each word: <b>✓ Right</b> (key 1) or <b>✗ Not right</b> (key 2). If you like, tap the sound they got wrong first, so it shows in their results.</li>
        </ol>
        <p class="hint">Mark a word right if it's read correctly, sounded out and blended or not. A pseudo-word is right for any reading that fits its letters' sounds.</p>
        <div class="row end"><button class="btn primary" type="button" data-start>▶ Start the check</button></div>`;
      dialog.querySelector("[data-copy]").onclick = async e => { try { await navigator.clipboard.writeText(link); e.target.textContent = "✓ Copied"; } catch { dialog.querySelector(".t-link").select(); } };
      dialog.querySelector("[data-start]").onclick = () => { i = 0; push(); word(); };
      dialog.querySelector("[data-close]").onclick = close;
    };

    const word = () => {
      const w = words[i];
      const item = P().analyse(w.word);
      const missed = new Set((marks[i] && marks[i].missed) || []);
      dialog.innerHTML = `${head(`Phonics check: ${r.name}`)}
        <p class="meta">Word ${i + 1} of ${words.length} · Section ${w.section} · ${w.alien ? "👽 Pseudo-word" : "Real word"}</p>
        <div class="phonics-mark"><div class="phonics-word">${P().wordHTML(item, new Set([...missed].map(g => item.tokens.indexOf(g))))}</div>
          <p class="hint">Tap a sound they got wrong (optional).</p></div>
        <div class="row center"><button class="btn primary big" type="button" data-mark="1">✓ Right <small>(1)</small></button>
          <button class="btn big" type="button" data-mark="0">✗ Not right <small>(2)</small></button></div>
        <div class="row"><button class="btn small" type="button" data-back${i ? "" : " disabled"}>← Back</button>
          <button class="btn small" type="button" data-screen>${onMyScreen ? "Hide from my screen" : "🖥️ Show on my screen"}</button>
          <span class="meta">${marks.filter(m => m && m.correct).length} right so far</span></div>
        ${onMyScreen ? `<div class="phonics-share">${w.alien ? `<div class="phonics-alien">👽</div>` : ""}<div class="phonics-word">${esc(w.word)}</div>
          <button class="btn small" type="button" data-screen>Hide</button></div>` : ""}`;
      dialog.querySelector("[data-close]").onclick = close;
      dialog.querySelectorAll(".phonics-mark .g").forEach(el => { el.onclick = () => {
        const g = item.tokens[Number(el.dataset.g)];
        if (missed.has(g)) missed.delete(g); else missed.add(g);
        marks[i] = Object.assign({ correct: false }, marks[i], { missed: [...missed] });
        el.classList.toggle("missed");
      }; });
      const mark = correct => {
        marks[i] = { correct, missed: correct ? [] : [...missed] };
        i++;
        if (i >= words.length) return finish();
        push(); word();
      };
      dialog.querySelectorAll("[data-mark]").forEach(b => { b.onclick = () => mark(b.dataset.mark === "1"); });
      dialog.querySelector("[data-back]").onclick = () => { if (i) { i--; push(); word(); } };
      dialog.querySelectorAll("[data-screen]").forEach(b => { b.onclick = () => { onMyScreen = !onMyScreen; word(); }; });
    };
    dialog.addEventListener("keydown", e => {
      if (i < 0 || i >= words.length || e.target.closest("input")) return;
      if (e.key === "1") dialog.querySelector('[data-mark="1"]').click();
      if (e.key === "2") dialog.querySelector('[data-mark="0"]').click();
    });

    const finish = async () => {
      push(); // clears the child's screen
      const results = words.map((w, k) => {
        const item = P().analyse(w.word);
        return { word: w.word, correct: !!marks[k].correct, triesUsed: 1, sounds: item.tokens.join(" · "), missed: marks[k].missed || [],
          wrong: marks[k].correct ? [] : ["read wrongly"], from: w.alien ? "pseudo" : "real", section: w.section };
      });
      const right = results.filter(x => x.correct);
      const of = f => `${results.filter(x => f(x) && x.correct).length} of ${results.filter(f).length}`;
      const sounds = [...new Set(results.flatMap(x => x.missed))];
      try { await cloud.recordPhonicsCheck(current.id, r.name, results); saved = true; } catch (err) { showError(err); }
      dialog.innerHTML = `${head(`Phonics check: ${r.name}`)}
        <div class="ar-summary"><div><span>Words read correctly</span><b>${right.length} of ${results.length}</b></div>
          <div><span>Section 1</span><b>${of(x => x.section === 1)}</b></div><div><span>Section 2</span><b>${of(x => x.section === 2)}</b></div>
          <div><span>Real words / pseudo-words</span><b>${of(x => x.from === "real")} · ${of(x => x.from === "pseudo")}</b></div></div>
        ${right.length < results.length ? `<p><b>Not read correctly:</b> ${results.filter(x => !x.correct).map(x => `${esc(x.word)}${x.from === "pseudo" ? " 👽" : ""}`).join(", ")}</p>` : `<p>Every word read correctly. 🎉</p>`}
        ${sounds.length ? `<p><b>Sounds to practise:</b> ${sounds.map(g => `<span class="sound-chip">${esc(g)}</span>`).join(" ")}</p>` : ""}
        <p class="hint">${saved ? `Saved to ${esc(r.name)}'s results as a phonics check you marked.` : "Not saved."} The Department for Education sets the national pass mark each year and publishes it after the check in June, so this practice gives a score, not a pass or fail.</p>
        <div class="row end"><button class="btn" type="button" data-again>Do another</button><button class="btn primary" type="button" data-done>Done</button></div>`;
      dialog.querySelector("[data-close]").onclick = () => dialog.close();
      dialog.querySelector("[data-done]").onclick = () => dialog.close();
      dialog.querySelector("[data-again]").onclick = () => { dialog.close(); phonicsCheckDialog(r); };
    };

    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.addEventListener("cancel", e => { e.preventDefault(); close(); });
    intro();
    dialog.showModal();
  }

  /* ---------- Parents' night: a year of progress, trends, and what's changed since the last report ---------- */

  const DAY_MS = 864e5;
  const longDay = ms => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  // Scottish school years start in August, English ones in September
  const schoolYearStart = (now = new Date(), en = false) => {
    const m = en ? 8 : 7;
    return new Date(now.getMonth() >= m ? now.getFullYear() : now.getFullYear() - 1, m, 1).getTime();
  };
  const REPORT_PERIODS = [["year", "This school year (from 1 August in Scotland, 1 September in England)"], ["last", "Since the last parents' night report"],
    ["12m", "The last 12 months"], ["date", "Since a date I choose"]];
  let reportPeriod = "year", reportDate = "";
  const lastReportOf = r => Math.max(0, ...((r && r.reports) || []));
  function reportFrom(r) {
    if (reportPeriod === "12m") return Date.now() - 365 * DAY_MS;
    if (reportPeriod === "date" && reportDate) return new Date(`${reportDate}T00:00:00`).getTime();
    if (reportPeriod === "last" && lastReportOf(r)) return lastReportOf(r);
    return schoolYearStart(new Date(), inEngland(r));
  }
  const firstTimePct = ws => (ws.length ? Math.round((ws.filter(w => w.correct && w.triesUsed === 1).length / ws.length) * 100) : null);
  const weekOf = ms => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7).getTime(); };
  const wordsOf = list => list.flatMap(s => s.words || []);
  // The first half of an area's questions against the second half: ▲ up, ▼ down, or steady
  function trendOf(ws) {
    if (ws.length < 10) return null;
    const half = Math.floor(ws.length / 2);
    const before = firstTimePct(ws.slice(0, half)), after = firstTimePct(ws.slice(half));
    return { before, after, key: after - before >= 8 ? "up" : before - after >= 8 ? "down" : "steady" };
  }
  // How often each sound came up in literacy work, and how often it was missed
  function soundTally(list) {
    const A = window.PopActivities;
    const t = {};
    const at = x => (t[x] = t[x] || { seen: 0, missed: 0 });
    wordsOf(list.filter(s => String(((A && A.tag(s.listId)) || {}).organiser || "").startsWith("Literacy"))).forEach(w => {
      String(w.sounds || "").split("·").map(x => x.trim()).filter(Boolean).forEach(x => { at(x).seen++; });
      (w.missed || []).forEach(x => { at(x).missed++; });
    });
    return t;
  }
  // Missed at least twice before, then met three or more times since without a slip
  const securedSounds = (before, after) => {
    const a = soundTally(before), b = soundTally(after);
    return Object.keys(a).filter(x => a[x].missed >= 2 && b[x] && b[x].seen >= 3 && !b[x].missed);
  };
  // Which CfE organisers each part of the starting assessment belongs to
  const QUEST_STRAND = {
    listen: o => o === "Spoken language", read: o => o === "Word reading", story: o => o === "Comprehension", spell: o => o === "Spelling",
    numbers: o => ["Number and place value", "Addition and subtraction", "Multiplication and division"].includes(o)
  };
  const QUEST_ORGANISER = {
    listen: o => o.startsWith("Literacy · Listening"), read: o => o.startsWith("Literacy · Reading"),
    story: o => o.startsWith("Literacy · Reading"), spell: o => o.includes("(spelling)"),
    numbers: o => o === "Numeracy · Number and number processes"
  };

  // Everything the report says, worked out from the pupil's results. "Now" means the last 8 weeks.
  function yearProgress(name, sessions, from, to, lastReport, en = false) {
    const A = window.PopActivities;
    const all = sessions.filter(s => sameName(s.pupil, name) && !P().isAssessment(s.listId)).sort((a, b) => a.at - b.at);
    const mine = all.filter(s => s.at >= from && s.at <= to);
    const recentCut = Math.max(from, to - 56 * DAY_MS);
    const recent = mine.filter(s => s.at > recentCut);
    const organiserOf = s => (en ? enStrandOf(s.listId) : ((A && A.tag(s.listId)) || { organiser: "Other work" }).organiser);

    const months = [];
    const first = new Date(from);
    for (let d = new Date(first.getFullYear(), first.getMonth(), 1); d.getTime() <= to; d.setMonth(d.getMonth() + 1)) {
      const start = d.getTime(), end = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
      const these = mine.filter(s => s.at >= start && s.at < end);
      const ws = wordsOf(these);
      months.push({ start, sessions: these.length, items: ws.length, pct: ws.length >= 5 ? firstTimePct(ws) : null });
    }
    const long = months.length > 12;
    months.forEach(m => { m.label = new Date(m.start).toLocaleDateString("en-GB", long ? { month: "short", year: "2-digit" } : { month: "short" }); });

    const weeks = new Set(mine.map(s => weekOf(s.at)));
    let run = 0, bestRun = 0, totalWeeks = 0;
    for (let w = weekOf(from); w <= to; w = weekOf(w + 8 * DAY_MS)) { totalWeeks++; run = weeks.has(w) ? run + 1 : 0; bestRun = Math.max(bestRun, run); }

    const nowRows = cfeRows(recent, name, en);
    const areas = cfeRows(mine, name, en).map(row => {
      const now = nowRows.find(x => x.organiser === row.organiser);
      const ws = wordsOf(mine.filter(s => organiserOf(s) === row.organiser));
      const useNow = now && now.status.key !== "none";
      return Object.assign({}, row, { now: useNow ? now : null, statusNow: useNow ? now.status : row.status,
        trend: trendOf(ws), focus: (useNow ? now : row).topSkills });
    });

    // Since the last parents' night: the year before it against the time since
    let since = null;
    if (lastReport && lastReport < to) {
      const before = all.filter(s => s.at <= lastReport && s.at > lastReport - 365 * DAY_MS);
      const after = all.filter(s => s.at > lastReport && s.at <= to);
      since = { at: lastReport, sessions: after.length, before: firstTimePct(wordsOf(before)), after: firstTimePct(wordsOf(after)),
        sounds: securedSounds(before, after),
        areas: [...new Set(after.map(organiserOf))].map(o => ({ organiser: o,
          before: firstTimePct(wordsOf(before.filter(s => organiserOf(s) === o))),
          after: firstTimePct(wordsOf(after.filter(s => organiserOf(s) === o))),
          items: wordsOf(after.filter(s => organiserOf(s) === o)).length })).filter(a => a.items >= 5) };
    }

    const tally = soundTally(recent.length ? recent : mine);
    const focusSounds = Object.entries(tally).filter(([, v]) => v.missed).sort((a, b) => b[1].missed - a[1].missed).slice(0, 6).map(([x]) => x);
    const phonicsNow = (recent.length ? recent : mine).map(s => stageOf(s.listId)).filter(i => i >= 0);
    const pcts = months.filter(m => m.pct != null);
    return { mine, months, weeks: weeks.size, totalWeeks, bestRun, areas, since, focusSounds,
      secured: securedSounds(mine.filter(s => s.at <= recentCut), recent),
      stageNow: phonicsNow.length ? Math.max(...phonicsNow) : -1,
      pct: firstTimePct(wordsOf(mine)), startPct: pcts.length > 1 ? pcts[0] : null, endPct: pcts.length > 1 ? pcts[pcts.length - 1] : null,
      quiet: !mine.some(s => s.at > to - 28 * DAY_MS) };
  }

  // Two small charts rather than one with two scales: how much was practised, and how much was right first time
  function monthChart(months, kind) {
    const W = 340, H = 150, L = 34, R = 10, T = 14, B = 24;
    const pw = (W - L - R) / Math.max(months.length, 1);
    const base = H - B, h = base - T;
    const x = i => L + pw * i + pw / 2;
    const every = months.length > 8 ? 2 : 1;
    const labels = months.map((m, i) => (i % every ? "" : `<text x="${x(i)}" y="${H - 7}" class="pn-tick" text-anchor="middle">${esc(m.label)}</text>`)).join("");
    if (kind === "practice") {
      const top = Math.max(10, ...months.map(m => m.items));
      const max = Math.ceil(top / 10) * 10;
      const bw = Math.min(26, pw - 6);
      const bars = months.map((m, i) => {
        if (!m.items) return "";
        const bh = Math.max(2, (m.items / max) * h), bx = x(i) - bw / 2, by = base - bh, r = Math.min(4, bh);
        return `<path class="pn-bar" d="M${bx},${base} V${by + r} Q${bx},${by} ${bx + r},${by} H${bx + bw - r} Q${bx + bw},${by} ${bx + bw},${by + r} V${base} Z"><title>${esc(m.label)}: ${m.items} questions in ${m.sessions} session${m.sessions === 1 ? "" : "s"}</title></path>`;
      }).join("");
      return `<svg class="pn-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Questions answered each month">
        ${[0, max / 2, max].map(v => `<line x1="${L}" x2="${W - R}" y1="${base - (v / max) * h}" y2="${base - (v / max) * h}" class="pn-grid"/>
          <text x="${L - 6}" y="${base - (v / max) * h + 4}" class="pn-tick" text-anchor="end">${v}</text>`).join("")}
        ${bars}${labels}</svg>`;
    }
    const y = p => base - (p / 100) * h;
    const segs = [];
    let seg = [];
    months.forEach((m, i) => { if (m.pct == null) { if (seg.length) segs.push(seg); seg = []; } else seg.push([x(i), y(m.pct)]); });
    if (seg.length) segs.push(seg);
    const lastI = months.map(m => m.pct != null).lastIndexOf(true);
    return `<svg class="pn-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Right first time each month">
      ${[0, 50, 100].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="pn-grid"/>
        <text x="${L - 6}" y="${y(v) + 4}" class="pn-tick" text-anchor="end">${v}%</text>`).join("")}
      <line x1="${L}" x2="${W - R}" y1="${y(85)}" y2="${y(85)}" class="pn-ref"/>
      <text x="${L + 4}" y="${y(85) - 4}" class="pn-tick">Secure 85%</text>
      ${segs.map(s => `<polyline class="pn-line" points="${s.map(p => p.join(",")).join(" ")}"/>`).join("")}
      ${months.map((m, i) => (m.pct == null ? "" : `<circle class="pn-dot" cx="${x(i)}" cy="${y(m.pct)}" r="4.5"><title>${esc(m.label)}: ${m.pct}% right first time (${m.items} questions)</title></circle>`)).join("")}
      ${lastI >= 0 ? `<text x="${x(lastI)}" y="${y(months[lastI].pct) - 9}" class="pn-value" text-anchor="middle">${months[lastI].pct}%</text>` : ""}
      ${labels}</svg>`;
  }

  const ARROW = { up: ["▲", "Improving"], down: ["▼", "Slipping"], steady: ["▶", "Steady"] };
  const shortArea = o => o.replace(/^(Literacy|Numeracy) · /, "").replace(/ · Tools for (reading|writing|listening and talking)/, "");
  const statusBadge = s => `<span class="ar-status ar-${s.toLowerCase().replace(/ in practice$/, "").replace(/\s+/g, "-")}">${esc(s)}</span>`;

  function parentsNightReport(pupil, sessions, assessments, { from, to, comment, notes = [] }) {
    const last = lastReportOf(pupil);
    const en = inEngland(pupil);
    const y = yearProgress(pupil.name, sessions, from, to, last, en);
    const start = questFindings(questSessions(pupil.name, assessments), inEngland(pupil));
    const startAt = Math.min(...Object.values(questSessions(pupil.name, assessments)).filter(Boolean).map(s => s.at));
    const name = esc(pupil.name);
    const change = (a, b) => (a == null || b == null ? "" : b > a ? `up from ${a}%` : b < a ? `down from ${a}%` : `same as ${a}%`);
    const trendCell = t => (t ? `<span class="pn-trend pn-${t.key}">${ARROW[t.key][0]} ${ARROW[t.key][1]}</span><br><span class="meta">${t.before}% → ${t.after}%</span>` : `<span class="meta">Not enough yet</span>`);

    const strengths = [
      ...y.areas.filter(a => a.statusNow.key === "secure").map(a => `${shortArea(a.organiser)} is secure (${(a.now || a).pct}% right first time).`),
      ...y.areas.filter(a => a.trend && a.trend.key === "up" && a.statusNow.key !== "secure").map(a => `${shortArea(a.organiser)} is improving: ${a.trend.before}% to ${a.trend.after}%.`),
      ...(y.secured.length ? [`Sounds now secure: ${y.secured.slice(0, 8).join(", ")}.`] : []),
      ...(y.bestRun >= 3 ? [`Practised ${y.bestRun} weeks in a row.`] : [])
    ];
    const support = [
      ...y.areas.filter(a => a.statusNow.key === "support").map(a => `<b>${esc(shortArea(a.organiser))}</b>: ${(a.now || a).pct}% right first time${a.focus.length ? `, especially ${esc(a.focus.slice(0, 4).join(", "))}` : ""}.`),
      ...y.areas.filter(a => a.trend && a.trend.key === "down" && a.statusNow.key !== "support").map(a => `<b>${esc(shortArea(a.organiser))}</b> has slipped from ${a.trend.before}% to ${a.trend.after}%: worth a closer look.`),
      ...(y.focusSounds.length ? [`Sounds still being missed: <b>${esc(y.focusSounds.join(", "))}</b>.`] : []),
      ...(y.mine.length && y.quiet ? ["Little or no practice in the last four weeks."] : [])
    ];
    const next = [
      ...(y.focusSounds.length ? [`Practise ${esc(y.focusSounds.slice(0, 3).join(", "))} for a few minutes most days: reading words with them aloud, then spelling them.`] : []),
      ...y.areas.filter(a => a.statusNow.key === "support").slice(0, 2).map(a => `Short, regular practice in ${esc(shortArea(a.organiser).toLowerCase())}, at a level where most answers are right.`),
      ...(y.stageNow >= 0 && y.stageNow < P().STAGES.length - 1 && y.areas.some(a => a.organiser.includes("(spelling)") && a.statusNow.key === "secure")
        ? [`Move on to ${esc(P().STAGES[y.stageNow + 1].stage)} in spelling.`] : []),
      ...(y.totalWeeks && y.weeks / y.totalWeeks < 0.5 ? ["Little and often works best: aim for two or three short PopSpell sessions a week."] : []),
      ...(!y.mine.length ? ["Start with a few short PopSpell sessions so progress can be tracked."] : [])
    ];
    const startRows = ["listen", "read", "story", "spell", "numbers"].filter(k => start[k]).map(k => {
      const now = y.areas.filter(a => (en ? QUEST_STRAND : QUEST_ORGANISER)[k](a.organiser)).sort((a, b) => b.items - a.items)[0];
      const stage = (k === "spell" || k === "read") && y.stageNow >= 0 ? `Now practising ${P().STAGES[y.stageNow].stage}. ` : "";
      const startLevel = en ? ((enWork(start[k].id || start[k].top) || {}).label || "") : start[k].level || "";
      return `<tr><td><b>${esc(start[k].area)}</b></td><td>${statusBadge(start[k].status)} <span class="meta">${esc(startLevel)}</span><br>${esc(start[k].detail)}</td>
        <td>${now ? `${statusBadge(now.statusNow.text)} ${(now.now || now).pct}% right first time<br>` : ""}${esc(stage)}${!now && !stage ? `<span class="meta">No practice in this area yet</span>` : ""}</td></tr>`;
    });

    return `<div class="ar pn">
      <div class="ar-head"><img src="assets/brand/wordmark.png" alt="PopSpell" width="96">
        <div><h1>Parents' night report</h1><p class="ar-sub">${esc(current.name)} · ${esc(longDay(from))} to ${esc(longDay(to))}</p></div>
        <img src="assets/brand/pip-celebrate.png" alt="" width="70"></div>
      <table class="ar-facts"><tr><th>Pupil</th><td>${name}</td><th>Year group</th><td>${esc(pupil.yearGroup || "—")}</td></tr>
        <tr><th>Teacher</th><td>${esc(current.teacherName || me.name || "")}</td><th>Last report</th><td>${last ? esc(longDay(last)) : "This is the first"}</td></tr></table>
      <div class="ar-summary pn-tiles">
        <div><span>Right first time</span><b>${y.pct == null ? "—" : `${y.pct}%`}</b>${y.startPct ? `<small>${esc(y.startPct.label)} ${y.startPct.pct}% → ${esc(y.endPct.label)} ${y.endPct.pct}%</small>` : ""}</div>
        <div><span>Practice</span><b>${y.mine.length} session${y.mine.length === 1 ? "" : "s"}</b><small>in ${y.weeks} of ${y.totalWeeks} weeks</small></div>
        <div><span>Sounds now secure</span><b>${y.secured.length}</b><small>${y.focusSounds.length} still to work on</small></div>
        <div><span>Best run</span><b>${y.bestRun} week${y.bestRun === 1 ? "" : "s"}</b><small>in a row</small></div>
      </div>
      ${y.mine.length ? `<h2>Progress through the year</h2>
        <div class="pn-charts"><figure><figcaption>Questions answered each month</figcaption>${monthChart(y.months, "practice")}</figure>
          <figure><figcaption>Right first time each month</figcaption>${monthChart(y.months, "score")}</figure></div>
        <table class="pn-months"><tr><th>Month</th>${y.months.map(m => `<th>${esc(m.label)}</th>`).join("")}</tr>
          <tr><th>Sessions</th>${y.months.map(m => `<td>${m.sessions || "–"}</td>`).join("")}</tr>
          <tr><th>Right first time</th>${y.months.map(m => `<td>${m.pct == null ? "–" : `${m.pct}%`}</td>`).join("")}</tr></table>` : `<p>No PopSpell work recorded in this period.</p>`}
      ${y.since ? `<h2>Since the last report (${esc(longDay(y.since.at))})</h2><ul>
        <li>${y.since.sessions} session${y.since.sessions === 1 ? "" : "s"} done.${y.since.after != null ? ` Right first time: ${y.since.after}%${y.since.before != null ? `, ${change(y.since.before, y.since.after)} before then` : ""}.` : ""}</li>
        ${y.since.sounds.length ? `<li>Sounds now secure: ${esc(y.since.sounds.join(", "))}.</li>` : ""}
        ${y.since.areas.filter(a => a.before != null).map(a => `<li>${esc(shortArea(a.organiser))}: ${a.after}%, ${change(a.before, a.after)}.</li>`).join("")}
        ${y.since.areas.filter(a => a.before == null).map(a => `<li>New since then: ${esc(shortArea(a.organiser))} (${a.after}% right first time).</li>`).join("")}</ul>` : ""}
      ${startRows.length ? `<h2>Starting point and now</h2>
        <table class="ar-table"><thead><tr><th>Area</th><th>At the start (${esc(longDay(startAt))})</th><th>Now</th></tr></thead><tbody>${startRows.join("")}</tbody></table>` : ""}
      ${y.areas.length ? `<h2>How each area is going</h2>
        <table class="ar-table"><thead><tr><th>Area</th><th>${en ? "Curriculum year" : "CfE level"}</th><th>Questions</th><th>Trend over the period</th><th>Now</th><th>To work on</th></tr></thead><tbody>
        ${y.areas.map(a => `<tr class="${a.statusNow.key === "support" || (a.trend && a.trend.key === "down") ? "pn-flag" : ""}"><td><b>${esc(shortArea(a.organiser))}</b></td><td>${esc(a.levelText || "—")}</td>
          <td>${a.items}</td><td>${trendCell(a.trend)}</td><td>${statusBadge(a.statusNow.text)}${a.now ? `<br><span class="meta">${a.now.pct}%, last 8 weeks</span>` : ""}</td>
          <td>${esc(a.focus.slice(0, 5).join(", ") || "—")}</td></tr>`).join("")}</tbody></table>` : ""}
      <div class="pn-boxes">
        <div class="pn-box pn-good"><h2>Strengths</h2>${strengths.length ? `<ul>${strengths.map(s => `<li>${esc(s)}</li>`).join("")}</ul>` : `<p class="meta">Building up: more practice will show strengths here.</p>`}</div>
        <div class="pn-box pn-support"><h2>Needs further support</h2>${support.length ? `<ul>${support.map(s => `<li>${s}</li>`).join("")}</ul>` : `<p>Nothing stands out: keep going!</p>`}</div>
      </div>
      <h2>Next steps</h2>${next.length ? `<ul>${next.map(s => `<li>${s}</li>`).join("")}</ul>` : `<p>Keep up the good work, and keep stretching with new lists.</p>`}
      ${notes.length ? `<h2>From my lesson notes</h2><ul class="pn-notes">${notes.map(e => `<li><b>${esc(day(Date.parse(`${e.lessonDate}T12:00:00Z`)))}</b> ${esc(e.lastWork)}</li>`).join("")}</ul>` : ""}
      <h2>Teacher's comment</h2>${comment ? `<p class="pn-comment">${esc(comment).replace(/\n/g, "<br>")}</p>` : `<div class="ws-comment"></div>`}
      <p class="ar-note"><b>About this report.</b> It is worked out from ${name}'s PopSpell results. “Right first time” counts questions answered correctly without help.
        ${SECURE_NOTE} “Now” uses the last 8 weeks. Trends compare the first half of the period's questions in an area with the second half.
        ${en ? "Curriculum years show which year of England's national curriculum the work comes from. They are indicative and should be confirmed by the teacher's own judgement against the programmes of study."
          : "CfE levels are indicative and should be confirmed by the teacher's own judgement against the benchmarks."}</p>
    </div>`;
  }

  // One pupil, or the whole class one per page. Loads enough history for the period, the
  // comparison with each pupil's last report, and the starting assessment however long ago it was.
  function parentsNight(pupils) {
    const single = pupils.length === 1;
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview pn-dialog";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>Parents' night report${single ? `: ${esc(pupils[0].name)}` : `s · ${pupils.length} pupils`}</h2>
        <button class="btn small" type="button" data-close>Close</button>
        <button class="btn small primary" type="button" data-print disabled>🖨️ Print / Save PDF</button></div>
      <div class="pn-controls">
        <label>Covering <select data-period>${REPORT_PERIODS.map(([k, t]) => `<option value="${k}"${k === reportPeriod ? " selected" : ""}>${t}</option>`).join("")}</select></label>
        <label data-date-wrap ${reportPeriod === "date" ? "" : "hidden"}>From <input type="date" data-date value="${esc(reportDate)}"></label>
        ${single ? `<label class="pn-comment-box">Teacher's comment, printed on the report (leave blank to write by hand)
          <textarea data-comment rows="3" maxlength="1500"></textarea></label>` : ""}
        <label class="check"><input type="checkbox" data-notes> Include my diary notes from this period (check they are suitable for parents to read)</label>
        <label class="check"><input type="checkbox" data-mark checked> When printing, save today as ${single ? `${esc(pupils[0].name)}'s` : "each pupil's"} latest report, so the next one shows what's changed</label>
      </div>
      <div data-pages><div class="empty">Loading a year of results…</div></div>`;
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.showModal();

    let loaded = null, loadedFrom = Infinity, html = "";
    const pages = dialog.querySelector("[data-pages]");
    const earliest = () => Math.min(...pupils.map(r => Math.min(reportFrom(r), lastReportOf(r) ? lastReportOf(r) - 365 * DAY_MS : Infinity)));
    async function render() {
      const need = earliest();
      try {
        if (!loaded || need < loadedFrom) {
          pages.innerHTML = `<div class="empty">Loading a year of results…</div>`;
          const days = Math.min(3650, Math.ceil((Date.now() - need) / DAY_MS) + 1);
          const [sessions, assessments, diary] = await Promise.all([cloud.sessions(current.id, days), cloud.assessments(current.id, P().QUEST.map(q => q.id)), cloud.diary(current.id).catch(() => [])]);
          loaded = { sessions, assessments, diary };
          loadedFrom = need;
        }
      } catch (err) { pages.innerHTML = `<div class="empty">${esc(err.message || "Couldn't load the results.")}</div>`; return; }
      const comment = single ? dialog.querySelector("[data-comment]").value.trim() : "";
      const withNotes = dialog.querySelector("[data-notes]").checked;
      const notesOf = r => (!withNotes ? [] : (loaded.diary || []).filter(e => sameName(e.pupil, r.name) && e.lastWork
        && Date.parse(`${e.lessonDate}T12:00:00Z`) >= reportFrom(r) && Date.parse(`${e.lessonDate}T12:00:00Z`) <= Date.now())
        .sort((a, b) => String(a.lessonDate).localeCompare(String(b.lessonDate))).slice(-8));
      const reports = pupils.map(r => parentsNightReport(r, loaded.sessions, loaded.assessments, { from: reportFrom(r), to: Date.now(), comment, notes: notesOf(r) }));
      html = reports.map(h => `<section class="pn-page">${h}</section>`).join("");
      pages.innerHTML = reports.map(h => `<section class="sheet-preview-page ws-report">${h}</section>`).join("");
      dialog.querySelector("[data-print]").disabled = false;
    }
    dialog.querySelector("[data-period]").onchange = e => {
      reportPeriod = e.target.value;
      dialog.querySelector("[data-date-wrap]").hidden = reportPeriod !== "date";
      render();
    };
    dialog.querySelector("[data-date]").onchange = e => { reportDate = e.target.value; render(); };
    dialog.querySelector("[data-notes]").onchange = () => { if (loaded) render(); };
    if (single) dialog.querySelector("[data-comment]").oninput = () => { if (loaded) render(); };
    dialog.querySelector("[data-print]").onclick = async () => {
      const mark = dialog.querySelector("[data-mark]").checked;
      dialog.close();
      if (mark) {
        const now = Date.now();
        await Promise.all(pupils.filter(r => r.key).map(r => cloud.savePupil(current.id, Object.assign({}, r, { reports: [...(r.reports || []), now].slice(-12) }))
          .then(() => { r.reports = [...(r.reports || []), now].slice(-12); }))).catch(showError);
      }
      printSheet("ws-report", html);
    };
    render();
  }

  // Three steps: about the child, Pip's Sound Quest, then the report and first lessons.
  // Opened from the Pupils tab, blank for a new child or at step 2 for one already in the class.
  function newPupilFlow(pupil, roster, done, startStep = 1) {
    let r = pupil ? Object.assign({}, pupil) : null;
    let step = r ? startStep : 1;
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview pupil-flow";
    document.body.append(dialog);
    dialog.addEventListener("close", () => { dialog.remove(); done(); }, { once: true });
    const steps = ["About the child", "Pip's Sound Quest", "Report and first lessons"];
    const frame = inner => {
      dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>🌟 ${r ? esc(r.name) : "New pupil"}</h2>
          <button class="btn small" type="button" data-close>Close</button></div>
        <ol class="flow-steps">${steps.map((s, i) => `<li class="${i + 1 === step ? "now" : i + 1 < step ? "done" : ""}"><button type="button" data-step="${i + 1}" ${!r && i ? "disabled" : ""}>${i + 1}. ${s}</button></li>`).join("")}</ol>
        <div class="flow-body">${inner}</div>`;
      dialog.querySelector("[data-close]").onclick = () => dialog.close();
      dialog.querySelectorAll("[data-step]").forEach(b => { b.onclick = () => { step = Number(b.dataset.step); render(); }; });
    };
    const render = () => (step === 1 ? drawAbout() : step === 2 ? drawQuest() : drawResults());
    // Errors show inside the window, where the teacher is looking
    const fail = err => dialog.querySelector(".flow-body").insertAdjacentHTML("afterbegin", `<div class="t-error">${esc(err.message || err)}</div>`);

    function drawAbout() {
      frame(`<p class="hint">A few details help PopSpell (and you) plan for this child. Only teachers can see them.</p>
        <form class="t-diary-form" id="flowAbout">
          <label>Pupil name, shown on their tablet tile ${r ? `<input type="text" value="${esc(r.name)}" disabled>` : `<input type="text" id="flowName" maxlength="40" required>`}</label>
          <label>Year group <select id="flowYear"><option value="">Choose…</option>${yearOptions(r && r.yearGroup)}</select></label>
          <label>Parent email (optional) <input type="email" id="flowEmail" value="${esc(r ? r.parentEmail || "" : "")}" placeholder="parent@example.com"></label>
          <label>Things to bear in mind <textarea id="flowNeeds" rows="2" maxlength="500" placeholder="e.g. diagnosed dyslexia, gets tired quickly" aria-describedby="flowNeedsHint">${esc(r ? r.needs || "" : "")}</textarea></label>
          <p class="hint" id="flowNeedsHint">A diagnosis or additional need is health information: note it only with the parent's agreement, and only what helps you teach.</p>
          <div class="chips">${NEED_CHIPS.map(c => `<button type="button" class="t-chip need-chip" data-need="${esc(c)}">＋ ${esc(c)}</button>`).join("")}</div>
          <label>What they enjoy (for choosing stories and keeping it fun) <input type="text" id="flowLikes" maxlength="300" value="${esc(r ? r.likes || "" : "")}" placeholder="e.g. football, dinosaurs, drawing"></label>
          <div class="row end"><button class="btn primary" type="submit">Save and continue →</button></div>
        </form>`);
      dialog.querySelectorAll("[data-need]").forEach(b => { b.onclick = () => {
        const box = dialog.querySelector("#flowNeeds");
        if (!box.value.includes(b.dataset.need)) box.value = box.value.trim() ? `${box.value.trim()}; ${b.dataset.need}` : b.dataset.need;
      }; });
      dialog.querySelector("#flowAbout").onsubmit = async e => {
        e.preventDefault();
        const name = r ? r.name : dialog.querySelector("#flowName").value.trim();
        if (!name) return;
        if (!r && roster.some(p => sameName(p.name, name))) return fail(new Error("This pupil is already in the class. Use the Assessment and report button on their card."));
        const details = Object.assign({}, r || {}, { name, yearGroup: dialog.querySelector("#flowYear").value,
          parentEmail: dialog.querySelector("#flowEmail").value.trim(), needs: dialog.querySelector("#flowNeeds").value, likes: dialog.querySelector("#flowLikes").value });
        try { await cloud.savePupil(current.id, details); r = details; step = 2; render(); } catch (err) { fail(err); }
      };
    }

    async function drawQuest() {
      frame(`<div class="empty">Loading…</div>`);
      let sessions = [];
      try { sessions = await cloud.sessions(current.id, 365); } catch (err) { return fail(err); }
      const found = questSessions(r.name, sessions);
      const link = assessLink(r.name);
      if (!link) {
        frame(`<h3>Set up ${esc(r.name)}'s login</h3><p>Choose a four-digit PIN together. ${esc(r.name)} can then open the assessment on a shared tablet or through a personal link.</p>
          <form id="flowLogin"><label>Four-digit PIN <input name="pin" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required></label>
          <button class="btn primary" type="submit">Issue login and continue</button></form>`);
        dialog.querySelector("#flowLogin").onsubmit = async e => {
          e.preventDefault();
          const button = e.currentTarget.querySelector('button[type="submit"]');
          button.disabled = true;
          try {
            const issued = await cloud.issuePupilLogin(current.id, r.name, e.currentTarget.elements.pin.value);
            r.loginCode = issued.code;
            drawQuest();
          } catch (err) { button.disabled = false; fail(err); }
        };
        return;
      }
      frame(`<div class="flow-quest">
          <img src="assets/brand/pip-hop-small.webp" alt="" width="80" height="80">
          <div><p><b>Pip's Sound Quest</b> is a 15–25 minute assessment that ${esc(r.name)} plays as a game: five short islands for listening, reading, a story, spelling and numbers. There are no marks on screen, and each island stops by itself when it gets too hard. Islands can be done across more than one lesson.</p>
          <p>Open this link on ${esc(r.name)}'s device. They enter their PIN, and PopSpell opens Pip's map.</p></div></div>
        <div class="add-row"><input type="text" readonly class="t-link" value="${esc(link)}" aria-label="Assessment link">
          <button class="btn small" type="button" data-copy-assess>📋 Copy</button>
          <a class="btn small primary" href="${esc(link)}" target="_blank" rel="noopener">▶ Open the quest</a></div>
        <h3 class="t-h2">Islands</h3>
        <ul class="flow-islands">${P().QUEST.map(isl => `<li class="${found[isl.key] ? "done" : ""}"><span>${isl.icon}</span> ${esc(isl.title)}
          <b>${found[isl.key] ? `✓ ${esc(day(found[isl.key].at))}` : "Not yet"}</b></li>`).join("")}</ul>
        <div class="row"><button class="btn small" type="button" data-refresh>↻ Check again</button>
          <button class="btn primary" type="button" data-next ${Object.values(found).some(Boolean) ? "" : "disabled"}>See the report →</button></div>`);
      dialog.querySelector("[data-copy-assess]").onclick = async e => {
        try { await navigator.clipboard.writeText(link); e.target.textContent = "✓ Copied"; } catch { dialog.querySelector(".t-link").select(); }
      };
      dialog.querySelector("[data-refresh]").onclick = () => drawQuest();
      dialog.querySelector("[data-next]").onclick = () => { step = 3; render(); };
    }

    async function drawResults() {
      frame(`<div class="empty">Loading…</div>`);
      let sessions = [];
      try { sessions = await cloud.sessions(current.id, 365); } catch (err) { return fail(err); }
      const en = inEngland(r);
      const f = questFindings(questSessions(r.name, sessions), en);
      const keys = Object.keys(f).filter(k => f[k]);
      const levelOf = x => (en ? ((enWork(x.id || x.top) || {}).label || "") : x.level ? `${x.level} level` : "");
      frame(`${keys.length ? `<ul class="flow-findings">${keys.map(k => `<li><b>${esc(f[k].area)}</b> · ${levelOf(f[k]) ? `${esc(levelOf(f[k]))} · ` : ""}${esc(f[k].status)}<br><span class="meta">${esc(f[k].detail)}</span></li>`).join("")}</ul>`
          : `<div class="empty">No islands finished yet. Go back a step to start the quest.</div>`}
        <div class="row">
          <button class="btn primary" type="button" data-report ${keys.length ? "" : "disabled"}>📄 View the assessment report</button>
          <button class="btn" type="button" data-plan>🧭 Plan the first lessons</button>
          <button class="btn" type="button" data-email ${homeLink(r.name) ? "" : "disabled"}>✉️ Email the home login</button>
        </div>
        <p class="hint">Next steps already suggests where to start from the spelling and number islands.</p>`);
      dialog.querySelector("[data-report]").onclick = () => previewReport(r, sessions);
      // The teacher area's own draw(): over to Next steps, which suggests where to start
      dialog.querySelector("[data-plan]").onclick = () => { tab = "next"; dialog.close(); draw(); };
      dialog.querySelector("[data-email]").onclick = () => previewEmail(r.parentEmail || "", homeLoginEmail(r));
    }

    render();
    dialog.showModal();
  }

  /* ---------- Branded emails the teacher sends from their own email app ---------- */

  // No email service (it stays free): the teacher previews the email here, copies it with its
  // logo, colours and button, and pastes it into their own email. Inline styles and table layout,
  // because that's what email apps keep; pictures load from the website.
  const SITE_ROOT = `${location.origin}${location.pathname.replace(/[^/]*$/, "")}`;
  function brandedEmail({ title, paragraphs, button, boxes = [], sign }) {
    const p = html => `<p style="margin:0 0 14px;font-size:16px;line-height:1.55;color:#142a56;">${html}</p>`;
    return `<div style="background:#eaf3ff;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#142a56;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #d6e5f7;border-radius:18px;border-collapse:separate;">
<tr><td style="padding:20px 24px 14px;text-align:center;border-bottom:4px solid #ffc837;">
  <img src="${SITE_ROOT}assets/brand/wordmark.png" alt="PopSpell" width="150" style="display:block;margin:0 auto 8px;border:0;width:150px;height:auto;">
  <img src="${SITE_ROOT}assets/brand/pip-mascot.png" alt="Pip" width="110" style="display:block;margin:0 auto;border:0;width:110px;height:auto;">
</td></tr>
<tr><td style="padding:22px 28px 10px;">
  <h1 style="margin:0 0 14px;font-size:24px;line-height:1.25;color:#0b2e6b;">${title}</h1>
  ${paragraphs.map(p).join("")}
  ${button ? `<p style="margin:22px 0 8px;text-align:center;"><a href="${button.href}" style="display:inline-block;background:#0eb5f2;color:#ffffff;text-decoration:none;font-weight:bold;font-size:18px;padding:14px 28px;border-radius:999px;">${button.text}</a></p>
  <p style="margin:0 0 18px;text-align:center;font-size:12px;color:#5b6b8c;word-break:break-all;">Or open this link: <a href="${button.href}" style="color:#0b2e6b;">${button.href}</a></p>` : ""}
  ${boxes.map(box => `<div style="background:#fff6df;border:2px solid #ffc837;border-radius:14px;padding:12px 16px;margin:0 0 14px;font-size:15px;line-height:1.5;color:#142a56;">${box}</div>`).join("")}
  ${p(`Best wishes,<br><b>${sign}</b>`)}
</td></tr>
<tr><td style="padding:14px 24px;background:#f5f9ff;border-top:1px solid #d6e5f7;border-radius:0 0 18px 18px;text-align:center;font-size:12px;line-height:1.5;color:#5b6b8c;">
  PopSpell · Hear it. Map it. Spell it. · <a href="${SITE_ROOT}" style="color:#0b2e6b;">popspell.com</a><br>Please keep these links private to your family.
</td></tr>
</table></div>`;
  }

  function homeLoginEmail(pupil) {
    const name = esc(pupil.name);
    const link = homeLink(pupil.name);
    const homework = pupil.homeworkList ? esc(listTitle(pupil.homeworkList)) : "";
    const boxes = [];
    if (homework) boxes.push(`📌 <b>This week's homework: ${homework}</b><br>It's at the top of the PopSpell home page, under "Your lists today".`);
    if (pupil.parentLink) boxes.push(`👪 <b>See ${name}'s progress</b><br><a href="${parentURL(pupil.parentLink)}" style="color:#0b2e6b;">${name}'s progress page</a> shows their sounds, recent work and what to practise.`);
    const html = brandedEmail({
      title: `${name}'s PopSpell login for home`,
      paragraphs: [
        "Hello,",
        `Here is ${name}'s own PopSpell link for practising at home. Open it on a tablet, laptop or phone.`,
        `${name} enters the four-digit PIN chosen with their teacher. The link alone does not open progress. Homework, stars and review words will carry on from our lessons, and work done at home comes back to me too.`
      ],
      button: { href: link, text: `▶ Open PopSpell as ${name}` },
      boxes,
      sign: esc(shortName(me.name))
    });
    const text = `Hello,\n\nHere is ${pupil.name}'s PopSpell link for practising at home:\n${link}\n\n`
      + `${pupil.name} enters the four-digit PIN chosen with their teacher. The link alone does not open progress. Their homework, stars and review words will be there.\n\n`
      + (pupil.homeworkList ? `This week's homework: ${listTitle(pupil.homeworkList)}.\n\n` : "")
      + (pupil.parentLink ? `${pupil.name}'s progress: ${parentURL(pupil.parentLink)}\n\n` : "")
      + `Please keep these links private to your family.\n\nBest wishes,\n${shortName(me.name)}`;
    return { subject: `${pupil.name}'s PopSpell login for home`, html, text };
  }

  // Preview, then copy (with pictures and styling) and paste into the teacher's own email
  function previewEmail(to, email) {
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview email-preview";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>Email preview</h2>
        <button class="btn small" type="button" data-close>Close</button>
        <button class="btn small" type="button" data-open>✉️ Open email app</button>
        <button class="btn small primary" type="button" data-copy>📋 Copy email</button></div>
      <p class="hint email-steps"><b>1.</b> Copy email &nbsp; <b>2.</b> Open email app (the parent's address${to ? ` <b>${esc(to)}</b>` : ""} and subject are filled in) &nbsp; <b>3.</b> Paste into the message and send.</p>
      <p class="email-subject"><b>Subject:</b> ${esc(email.subject)}</p>
      <section class="email-page">${email.html}</section>`;
    document.body.append(dialog);
    const page = dialog.querySelector(".email-page");
    const copyBtn = dialog.querySelector("[data-copy]");
    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.write([new ClipboardItem({
          "text/html": new Blob([email.html], { type: "text/html" }),
          "text/plain": new Blob([email.text], { type: "text/plain" })
        })]);
      } catch {
        // Older browsers: copy what's on screen, which keeps the formatting too
        const range = document.createRange();
        range.selectNodeContents(page);
        const sel = getSelection();
        sel.removeAllRanges(); sel.addRange(range);
        document.execCommand("copy");
        sel.removeAllRanges();
      }
      copyBtn.textContent = "✓ Copied — now paste it";
    };
    dialog.querySelector("[data-open]").onclick = () => {
      location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(email.subject)}`;
    };
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.showModal();
  }

  /* ---------- Parent pages: a private progress link for each pupil's family (parent.html) ---------- */

  const PARENT_DAYS = 120; // the parent page covers about the last four months
  const parentURL = link => `${location.origin}${location.pathname.replace(/[^/]*$/, "")}parent.html#${link}`;
  const sameName = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();

  // What the parent page shows, worked out from the results that reach the teacher. Stars are kept
  // on the pupil's own device, so sounds are counted here with the same rule as My sounds.
  function parentSummary(name, sessions, assignment, r) {
    const mine = sessions.filter(s => sameName(s.pupil, name)).sort((a, b) => a.at - b.at);
    const sounds = {};
    // Starting checks deliberately go past what's been taught, so they don't count here
    mine.filter(s => !P().isAssessment(s.listId)).forEach(s => (s.words || []).forEach(w => {
      const missed = new Set(w.missed || []);
      const d = new Date(s.at).toDateString();
      new Set(String(w.sounds || "").split("·").filter(t => t && t.length <= 3)).forEach(snd => {
        const x = sounds[snd] = sounds[snd] || { right: 0, days: new Set(), recent: [] };
        const ok = !missed.has(snd);
        if (ok) { x.right++; x.days.add(d); }
        x.recent.push(ok);
      });
    }));
    const level = x => (x.right >= 4 && x.days.size >= 2 && x.recent.length >= 3 && x.recent.slice(-3).every(Boolean)) ? "secure"
      : x.recent.slice(-2).includes(false) ? "practise" : "learning";
    const soundsAt = lv => Object.keys(sounds).filter(s => level(sounds[s]) === lv).slice(0, 60);
    const weekAgo = Date.now() - 7 * 86400000;
    const thisWeek = mine.filter(s => s.at >= weekAgo);
    const firstTime = s => (s.words || []).filter(w => w.correct && w.triesUsed === 1).length;
    return {
      teacher: shortName(current.teacherName || (me && me.name) || ""),
      days: PARENT_DAYS,
      week: { done: thisWeek.length, questions: thisWeek.reduce((t, s) => t + (s.words || []).length, 0),
        days: new Set(thisWeek.map(s => new Date(s.at).toDateString())).size,
        maths: thisWeek.filter(s => P().isMathsWork && P().isMathsWork(s.listId)).length },
      sounds: { secure: soundsAt("secure"), learning: soundsAt("learning"), practise: soundsAt("practise") },
      recent: mine.slice(-8).reverse().map(s => ({ title: s.list, at: s.at, worksheet: s.source === "worksheet",
        score: P().isAssessment(s.listId) ? "" : `${firstTime(s)} of ${(s.words || []).length} right first time` })),
      homework: r && r.homeworkList ? titleOf(r.homeworkList) : "",
      // The lesson notes and practice the teacher last sent home. Plans and next lesson dates stay off
      // this page: the teacher may change them after thinking about how the lesson went.
      lesson: r && r.parentLesson && (r.parentLesson.notes || r.parentLesson.practice)
        ? { date: r.parentLesson.date || "", notes: r.parentLesson.notes || "", practice: r.parentLesson.practice || "" } : null,
      curriculum: inEngland(r) ? "england" : "scotland",
      cfe: cfeRows(sessions, name, inEngland(r)).filter(x => x.status.key !== "none")
        .map(x => ({ organiser: x.organiser, level: x.levelText, status: x.status.text, evidence: evidence(x) }))
    };
  }

  async function publishParent(r, sessions, assignments, link = r.parentLink || cloud.newParentLink()) {
    const a = assignments.find(x => sameName(x.who, r.name)) || null;
    await cloud.publishParent(current.id, r.name, link, parentSummary(r.name, sessions, a, r), r.parentNote || "");
    return link;
  }

  // Whenever the teacher area loads results, any parent page with newer work behind it is updated
  function refreshParents(roster, sessions, assignments) {
    roster.filter(r => r.parentLink).forEach(r => {
      const latest = Math.max(0, ...sessions.filter(s => sameName(s.pupil, r.name)).map(s => s.at));
      if (latest > (r.parentAt || 0)) publishParent(r, sessions, assignments).catch(err => console.warn("PopSpell: parent page not updated", err));
    });
  }
  // The Pupils tab shows any period, but a parent page always covers the same months
  const parentData = () => Promise.all([cloud.sessions(current.id, PARENT_DAYS), cloud.assignments(current.id)]);

  let days = 30;
  let pupilsView = "roster"; // which part of the Pupils page is showing
  const openRoster = new Set();
  const PERIODS =[[7, "Last 7 days"], [30, "Last 30 days"], [91, "Last 3 months (a term)"], [365, "Last year"], [3650, "Everything"]];

  // New school year: moves pupils up a year group (P7 to S1, Year 6 to Year 7…). Their levels,
  // programme, results and progress stay exactly as they are; only the year group changes, so what's
  // expected for their age (and, for "Automatic", how their screens look) follows.
  function newSchoolYear(roster, lookRow, done) {
    const moving = roster.filter(r => nextYear(r.yearGroup));
    const staying = roster.filter(r => r.yearGroup && !nextYear(r.yearGroup));
    const dialog = document.createElement("dialog");
    dialog.className = "worksheet-preview cal-dialog assign-dialog";
    dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>🎓 New school year</h2>
        <button class="btn small" type="button" data-close>Close</button></div>
      <p class="hint">Moves each ticked pupil in <b>${esc(current.name)}</b> up a year group. Their level, programme, results and progress don't change. Untick anyone who is staying in the same year.</p>
      <div class="assign-names">${moving.map(r => `<label class="check"><input type="checkbox" value="${esc(r.key)}" checked>
        ${esc(r.name)}: ${esc(r.yearGroup)} → <b>${esc(nextYear(r.yearGroup))}</b></label>`).join("")}</div>
      ${staying.length ? `<p class="hint">In their last school year, so not moved: ${esc(staying.map(r => `${r.name} (${r.yearGroup})`).join(", "))}.</p>` : ""}
      <div class="row end"><button class="btn primary" type="button" data-go>Move up a year</button></div>`;
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    dialog.querySelector("[data-close]").onclick = () => dialog.close();
    dialog.querySelector("[data-go]").onclick = async () => {
      const keys = [...dialog.querySelectorAll("input:checked")].map(el => el.value);
      if (!keys.length) return dialog.close();
      const go = dialog.querySelector("[data-go]");
      go.disabled = true;
      try {
        for (const r of moving.filter(p => keys.includes(p.key))) {
          const yearGroup = nextYear(r.yearGroup), row = lookRow(r);
          await cloud.savePupil(current.id, { name: r.name, yearGroup });
          const look = lookFor(row.lookChoice, yearGroup);
          if (look !== (row.look || "")) await cloud.saveLook(current.id, r.name, row.lookChoice, look);
        }
        dialog.close();
        notice(`Moved ${keys.length} pupil${keys.length === 1 ? "" : "s"} up a year group. Levels and progress are unchanged.`);
        done();
      } catch (err) { go.disabled = false; dialogError(dialog, err); }
    };
    dialog.showModal();
  }

  async function drawPupils(body) {
    body.innerHTML = `<div class="empty">Loading…</div>`;
    let sessions, roster, assigns, paperEvidence;
    try { [sessions, roster, assigns, paperEvidence] = await Promise.all([
      cloud.sessions(current.id, days), cloud.pupils(current.id), cloud.assignments(current.id), cloud.paperEvidence(current.id, days)]); }
    catch (err) { return showError(err); }
    if (tab !== "pupils" || !body.isConnected) return;
    const pupils = summarise(sessions);
    // Each pupil's look setting (kept with their assigned work, which their device reads)
    const lookRow = r => assigns.find(a => a.key !== "everyone" && sameName(a.who, r.name)) || { lookChoice: "auto", look: "" };
    // Keep each pupil's look in step with their year group (for "Automatic")
    roster.forEach(r => { const row = lookRow(r), want = lookFor(row.lookChoice, r.yearGroup);
      if (want !== (row.look || "")) cloud.saveLook(current.id, r.name, row.lookChoice, want).catch(() => {}); });
    const dueTomorrow = roster.filter(r => r.reminderOptIn && r.parentEmail && r.nextLessonDate === tomorrowKey()).length;
    // The page shows one part at a time: the pupils themselves, their progress, the parent page and reports
    const PANES = [["roster", "👥 Pupils"], ["progress", "📊 Progress"], ["parent", "👪 Parent page"], ["reports", "📄 Reports"]];
    if (!PANES.some(([k]) => k === pupilsView)) pupilsView = "roster";
    const pane = (key, html) => `<section class="pupil-pane" id="pane-${key}" role="tabpanel" aria-labelledby="ptab-${key}"${pupilsView === key ? "" : " hidden"}>${html}</section>`;
    // Pupils with results who aren't on the roster yet still get reports
    const reportNames = [...roster.map(r => r.name), ...pupils.filter(p => !roster.some(r => sameName(r.name, p.pupil))).map(p => p.pupil)]
      .sort((x, y) => x.localeCompare(y));
    body.innerHTML = `
      <h2 class="t-h2">Pupils in ${esc(current.name)}</h2>
      <div class="pupil-tabs" role="tablist" aria-label="Pupils page">${PANES.map(([k, t]) =>
        `<button type="button" role="tab" id="ptab-${k}" data-pane="${k}" aria-controls="pane-${k}" aria-selected="${pupilsView === k}">${t}</button>`).join("")}</div>
      ${pane("roster", `
      <div class="row"><button class="btn primary" id="newPupil">🌟 New pupil: profile and assessment</button>
        <button class="btn" id="setUpTablet">Set up pupil tablet</button>
        <button class="btn" id="calAll">🗓️ Lessons to my calendar</button>
        ${roster.some(r => nextYear(r.yearGroup)) ? `<button class="btn" id="newYear">🎓 New school year</button>` : ""}</div>
      <p class="hint">Pupils can already sign in with the class code and their first name: nothing more is needed. A personal link and four-digit PIN (<b>Issue pupil login</b>) is optional, for families who want extra privacy at home. On a shared tablet, set up name tiles here once; children then tap their own tile and enter the PIN.</p>
      <form class="add-row" id="addPupil"><input type="text" id="rosterName" maxlength="40" aria-label="Pupil's first name" placeholder="Pupil's first name (and initial)" required>
        <input type="email" id="rosterParent" aria-label="Parent email (optional)" placeholder="Parent email (optional)">
        <button class="btn primary" type="submit">Add pupil</button></form>
      ${roster.length ? `<div class="pupil-grid roster-grid">${roster.map(r => `<article class="pcard roster-card" data-roster="${esc(r.key)}" data-pk="${esc(r.key)}">
        <div class="next-head"><h3>${esc(r.name)}${r.yearGroup ? ` <span class="meta">${esc(r.yearGroup)}</span>` : ""}${r.reminderOptIn && r.nextLessonDate === tomorrowKey() ? ` <span class="t-role">Reminder tomorrow</span>` : ""}</h3>
          <div class="row"><button class="btn small primary" data-assign-pupil="${esc(r.name)}">📌 Set work</button>
            <button class="btn small" data-issue-login="${esc(r.key)}">${r.loginCode ? "Replace PIN" : "Issue pupil login"}</button>
            <button class="btn small" data-assess="${esc(r.key)}">🌟 Assessment and report</button>
            ${pupils.some(p => sameName(p.pupil, r.name)) ? `<button class="btn small" data-results="${esc(r.name)}">📊 Results</button>` : ""}</div></div>
        <details class="roster-more" data-key="${esc(r.key)}"${openRoster.has(r.key) ? " open" : ""}>
          <summary>${r.nextLessonDate >= todayKey() ? `Next lesson ${esc(day(new Date(`${r.nextLessonDate}T12:00:00Z`).getTime()))}${r.lessonTime ? ` at ${esc(r.lessonTime)}` : ""} · ` : ""}More: year group, lesson date and homework</summary>
          <div class="roster-more-body">
        <div class="add-row"><label>Year group <select data-year><option value="">Not set</option>${yearOptions(r.yearGroup)}</select></label>
          <label>${esc(r.name)}'s screens <select data-look>${LOOK_CHOICES.map(([v, t]) => `<option value="${v}"${lookRow(r).lookChoice === v ? " selected" : ""}>${t}</option>`).join("")}</select></label></div>
        <p class="hint">Automatic gives S1 and Year 7 upwards the older look. Their work still follows the level they're working at.</p>
        <div class="add-row"><label>Next lesson <input type="date" data-lesson-date value="${esc(r.nextLessonDate || "")}"></label>
          <label>Time <input type="time" data-lesson-time value="${esc(r.lessonTime || "")}"></label>
          <button class="btn small" type="button" data-calendar="${esc(r.key)}">🗓️ Add to calendar</button></div>
        <label>Homework list <select data-homework>${catalogueOptions()}</select></label>
        <p class="hint">Parent email, reminders, home login and the parent page are under <button class="linklike" type="button" data-go-pane="parent">👪 Parent page</button>.</p>
        <div class="row"><button class="btn small" data-save-pupil="${esc(r.key)}">Save details</button>
          ${r.homeworkList ? `<button class="btn small" data-print-homework="${esc(r.key)}">Print homework / Save PDF</button>` : ""}
          <button class="btn small danger" data-delete-pupil="${esc(r.key)}">🗑️ Delete pupil and records</button></div>
          </div></details>
      </article>`).join("")}</div>` : `<div class="empty">No pupils added yet.</div>`}`)}
      ${pane("progress", `
      <div class="row t-row">
        <label class="t-class">Show <select id="days">${PERIODS.map(([d, t]) => `<option value="${d}"${d === days ? " selected" : ""}>${t}</option>`).join("")}</select></label>
        <p class="hint">${esc(current.name)}: ${sessions.length} lists done by ${pupils.length} pupils.</p>
        ${sessions.length ? `<button class="btn" id="csv">⬇ Download every word (spreadsheet)</button>` : ""}</div>
      ${pupils.length ? `<div class="pupil-grid">${pupils.map(p => `
        <article class="pcard" data-results-of="${esc(p.pupil.trim().toLowerCase())}" tabindex="-1">
          <div class="next-head"><h3>${esc(p.pupil)}</h3><div class="row"><button class="btn small" data-report="${esc(p.pupil)}">📄 Progress report</button>
            <button class="btn small" data-pn="${esc(p.pupil)}">📅 Parents' night</button></div></div>
           <p class="meta">${p.lists} lists (${p.worksheets} worksheets) · ${p.right}/${p.words} words right · ${p.firstGo} first time · last ${day(p.last)}</p>
          ${p.topSounds.length ? `<div><b>Skills to practise</b><br>${p.topSounds.map(([s, n]) => `<span class="sound-chip">${esc(s)} ×${n}</span>`).join("")}</div>` : `<div>No missed skills 🎉</div>`}
           <ul class="recent">${p.recent.map(r => `<li>${day(r.at)} · ${esc(r.source)} · ${esc(r.list)} · ${esc(r.score)} first time</li>`).join("")}</ul>
           ${p.lastSwitch ? `<details class="game-review"><summary>🎮 Last Sound Switch game · ${day(p.lastSwitch.at)}</summary>
             <p class="hint">Time includes listening and thinking; it is never used to score the child.</p>
             <ul>${p.lastSwitch.words.map(w => `<li><b>${esc(w.word)}</b> · ${w.triesUsed === 1 ? "first go" : "with support"}
               ${Number.isFinite(w.seconds) ? ` · ${w.seconds}s` : ""}
               ${(w.wrong || []).length ? `<br><span class="meta">${esc(w.wrong.join(", "))}</span>` : ""}</li>`).join("")}</ul></details>` : ""}
           ${p.lastCanopy ? `<details class="game-review"><summary>✨ Last Counting Canopy game · ${day(p.lastCanopy.at)}</summary>
             <p class="hint">Time shows thinking time only; it never changes the score.</p>
             <ul>${p.lastCanopy.words.map(w => `<li><b>${esc(w.word)}</b> · ${w.triesUsed === 1 ? "first go" : "with support"}
               ${Number.isFinite(w.seconds) ? ` · ${w.seconds}s` : ""}
               ${(w.methods || []).length ? `<br><span class="meta">Firefly groups: ${esc(w.methods.join(" and "))}</span>` : ""}
               ${(w.wrong || []).length ? `<br><span class="meta">Tried: ${esc(w.wrong.join(", "))}</span>` : ""}</li>`).join("")}</ul></details>` : ""}
        </article>`).join("")}</div>` : `<div class="empty">No results yet. Each pupil appears here after finishing (or stopping) a list.</div>`}
      ${paperEvidence.length ? `<h2 class="t-h2">Teacher-marked paper lessons</h2><p class="hint">Paper judgements support your assessment and appear on progress reports. They do not change online right-first-time percentages.</p>
        <div class="t-scroll"><table class="t-table"><thead><tr><th>Marked</th><th>Pupil</th><th>Lesson</th><th>Judgement</th><th>Evidence and next step</th></tr></thead><tbody>
        ${paperEvidence.map(r => `<tr><td>${esc(day(r.at))}</td><td>${esc(r.pupil)}</td><td>${esc(paperWorkTitle(r))}</td><td>${esc(PAPER_STATUS[r.status] || r.status)}</td><td>${esc(paperDetail(r))}</td></tr>`).join("")}
        </tbody></table></div>` : ""}
      ${pupils.length ? (() => {
        // Scottish pupils by CfE organiser, English pupils by national curriculum strand
        const isEn = p => inEngland(roster.find(r => sameName(r.name, p.pupil)));
        const table = (group, en) => {
          const names = new Set(group.map(p => p.pupil.trim().toLowerCase()));
          const areas = [...new Set(cfeRows(sessions.filter(s => names.has(String(s.pupil || "").trim().toLowerCase())), "", en).map(r => r.organiser))];
          return `<div class="t-scroll"><table class="t-table cfe-table"><thead><tr><th>Pupil</th>${areas.map(o => `<th>${esc(o.replace(/^(Literacy|Numeracy) · /, ""))}</th>`).join("")}</tr></thead>
          <tbody>${group.map(p => { const rows = cfeRows(sessions, p.pupil, en);
            return `<tr><td class="who">${esc(p.pupil)}</td>${areas.map(o => { const r = rows.find(x => x.organiser === o);
              return `<td>${r ? `<span class="cfe ${r.status.key}">${esc(r.status.text)}</span><br><span class="meta">${r.pct}% · ${r.items} q · ${r.days.size} d</span>` : "—"}</td>`; }).join("")}</tr>`; }).join("")}</tbody></table></div>`;
        };
        const scots = pupils.filter(p => !isEn(p)), english = pupils.filter(isEn);
        const key = "Secure in practice = 85%+ right first time on 10+ questions over 2+ days; Developing = 60%+. This is practice evidence for your judgement, not a level.";
        return `${scots.length ? `<h2 class="t-h2">Curriculum for Excellence overview</h2>
          <p class="hint">Each pupil's status for each organiser in this period. ${key}</p>${table(scots, false)}` : ""}
          ${english.length ? `<h2 class="t-h2">National curriculum (England) overview</h2>
          <p class="hint">Pupils with an England year group, by national curriculum strand, in this period. ${key}</p>${table(english, true)}` : ""}`;
      })() : ""}
`)}
      ${pane("parent", `
      <p class="hint">Each family can have a parent page (a private link showing progress, your note and homework) and, if you issued a pupil login, a home login link. Parent contact details stay in the teacher area.</p>
      <p class="pill">${dueTomorrow} reminder${dueTomorrow === 1 ? "" : "s"} due tomorrow</p>
      ${roster.length ? `<div class="pupil-grid roster-grid">${roster.map(r => `<article class="pcard parent-card" data-pk="${esc(r.key)}">
        <h3>${esc(r.name)}${r.reminderOptIn && r.nextLessonDate === tomorrowKey() ? ` <span class="t-role">Reminder tomorrow</span>` : ""}</h3>
        <label>Parent email <input type="email" data-parent-email value="${esc(r.parentEmail || "")}" placeholder="parent@example.com"></label>
        <label class="check"><input type="checkbox" data-optin ${r.reminderOptIn ? "checked" : ""}> Parent requested reminders</label>
        <div class="parent-box">
          <p><b>👪 Parent page</b>${r.parentLink ? ` <span class="meta">· updated ${r.parentAt ? esc(day(r.parentAt)) : "—"}</span>` : ""}</p>
          <label>Note for home, shown on the parent page
            <textarea data-parent-note rows="2" maxlength="1000" placeholder="e.g. Great effort this week! Practise the ai words at bedtime.">${esc(r.parentNote || "")}</textarea></label>
          ${r.parentLink ? `
            <div class="add-row"><input type="text" readonly class="t-link" value="${esc(parentURL(r.parentLink))}" aria-label="Parent link">
              <button class="btn small" data-parent-copy="${esc(r.key)}">📋 Copy</button>
              <a class="btn small" href="${esc(parentURL(r.parentLink))}" target="_blank" rel="noopener">Open</a></div>
            <div class="row"><button class="btn small" data-parent="update" data-key="${esc(r.key)}">Update now</button>
              <button class="btn small" data-parent="new" data-key="${esc(r.key)}">Make a new link</button>
              <button class="btn small" data-parent="off" data-key="${esc(r.key)}">Turn off</button></div>`
          : `<button class="btn small" data-parent="make" data-key="${esc(r.key)}">Make a parent link</button>`}
        </div>
        <div class="parent-box">
          <p><b>🏠 Home login</b></p>
          <p class="hint">A parent opens ${esc(r.name)}'s personal link; ${esc(r.name)} enters the PIN. The link alone cannot change progress.</p>
          ${r.loginCode ? `<div class="add-row"><input type="text" readonly class="t-link" value="${esc(homeLink(r.name))}" aria-label="Home login link">
            <button class="btn small" data-home-copy="${esc(r.key)}">📋 Copy</button>
            <button class="btn small primary" data-home-email="${esc(r.key)}">✉️ Email home login</button></div>` : `<p class="hint">Issue this pupil's login (on the Pupils part of this page) to make their home link.</p>`}
        </div>
        <div class="row"><button class="btn small" data-save-pupil="${esc(r.key)}">Save details</button>
          ${r.reminderOptIn && r.parentEmail && r.nextLessonDate === tomorrowKey() ? `<button class="btn small" data-email-pupil="${esc(r.key)}">Prepare tomorrow's reminder</button>` : ""}</div>
      </article>`).join("")}</div>` : `<div class="empty">Add pupils first.</div>`}`)}
      ${pane("reports", `
      <div class="row"><button class="btn primary" id="pnAll">📅 Parents' night reports (whole class)</button></div>
      ${reportNames.length ? `<div class="t-scroll"><table class="t-table"><thead><tr><th>Pupil</th><th>Reports</th></tr></thead><tbody>
        ${reportNames.map(name => { const r = roster.find(x => sameName(x.name, name));
          return `<tr><td class="who">${esc(name)}</td><td><div class="row"><button class="btn small" type="button" data-report="${esc(name)}">📄 Progress report</button>
            <button class="btn small" type="button" data-pn="${esc(name)}">📅 Parents' night report</button>
            ${r ? `<button class="btn small" type="button" data-phonics="${esc(r.key)}">🔤 Phonics check practice</button>` : ""}</div></td></tr>`; }).join("")}
        </tbody></table></div>` : `<div class="empty">Add pupils first: each one gets a report.</div>`}
      <h2 class="t-h2">🧹 Old records</h2>
      <p class="hint">PopSpell's privacy page promises to delete a child's records within 12 months of their last lesson.
        This checks every result ever saved in ${esc(current.name)} and lists anyone with no lessons or results for over a year.</p>
      <button class="btn" id="checkOld">Check for records over 12 months old</button>
      <div id="oldRecords"></div>`)}`;
    if ($("#csv")) $("#csv").onclick = () => downloadCSV(sessions);
    body.querySelectorAll("[data-report]").forEach(b => { b.onclick = () => printReport(b.dataset.report, sessions,
      inEngland(roster.find(r => sameName(r.name, b.dataset.report))), paperEvidence); });
    $("#days").onchange = e => { days = Number(e.target.value); drawPupils(body); };
    // Each pupil's details fold away; the open ones stay open when the tab redraws
    body.querySelectorAll(".roster-more").forEach(d => d.addEventListener("toggle", () => { if (d.open) openRoster.add(d.dataset.key); else openRoster.delete(d.dataset.key); }));
    // One part of the page at a time; switching parts doesn't reload anything
    const showPane = key => {
      pupilsView = key;
      body.querySelectorAll("[data-pane]").forEach(t => t.setAttribute("aria-selected", String(t.dataset.pane === key)));
      body.querySelectorAll(".pupil-pane").forEach(el => { el.hidden = el.id !== `pane-${key}`; });
    };
    body.querySelectorAll("[data-pane]").forEach(t => { t.onclick = () => showPane(t.dataset.pane); });
    body.querySelectorAll("[data-go-pane]").forEach(t => { t.onclick = () => { showPane(t.dataset.goPane); $(`#ptab-${t.dataset.goPane}`).focus(); }; });
    // A pupil's fields sit on their card under Pupils and under Parent page
    const field = (key, sel) => body.querySelector(`[data-pk="${CSS.escape(key)}"] ${sel}`);
    body.querySelectorAll("[data-results]").forEach(b => { b.onclick = () => {
      showPane("progress");
      const card = body.querySelector(`[data-results-of="${CSS.escape(b.dataset.results.trim().toLowerCase())}"]`);
      if (card) { card.scrollIntoView({ block: "start" }); card.focus({ preventScroll: true }); card.classList.add("t-flash"); setTimeout(() => card.classList.remove("t-flash"), 1600); }
    }; });
    $("#newPupil").onclick = () => newPupilFlow(null, roster, () => drawPupils(body));
    body.querySelectorAll("[data-assign-pupil]").forEach(b => { b.onclick = () => { assignFor = b.dataset.assignPupil; tab = "assign"; draw(); }; });
    $("#setUpTablet").onclick = async () => {
      const ready = (await cloud.pupils(current.id)).filter(r => r.loginCode).map(r => ({ name: r.name, code: r.loginCode }));
      if (!ready.length) return showError(new Error("Issue at least one pupil login first."));
      const link = `${location.origin}${location.pathname}#/tablet/${encodeURIComponent(JSON.stringify({ classId: current.id, tiles: ready }))}`;
      const dialog = document.createElement("dialog");
      dialog.className = "worksheet-preview cal-dialog";
      dialog.innerHTML = `<div class="worksheet-preview-actions"><h2>Set up a pupil tablet</h2><button class="btn small" type="button" data-close>Close</button></div>
        <p>Open this link once on the shared tablet. Pupils will then tap their name and enter their PIN. Keep the setup link private because it contains the class's pupil names and login codes.</p>
        <label>Tablet setup link <input class="t-link" type="text" readonly value="${esc(link)}"></label>
        <div class="row"><button class="btn primary" type="button" data-copy>Copy setup link</button><a class="btn" href="${esc(link)}">Set up this device</a></div>`;
      document.body.append(dialog);
      dialog.addEventListener("close", () => dialog.remove(), { once: true });
      dialog.querySelector("[data-close]").onclick = () => dialog.close();
      dialog.querySelector("[data-copy]").onclick = async () => {
        await navigator.clipboard.writeText(link);
        dialog.querySelector("[data-copy]").textContent = "Copied";
      };
      dialog.showModal();
    };
    body.querySelectorAll("[data-issue-login]").forEach(b => { b.onclick = () => {
      const pupil = roster.find(r => r.key === b.dataset.issueLogin);
      pupilLoginDialog(pupil, () => drawPupils(body));
    }; });
    if ($("#newYear")) $("#newYear").onclick = () => newSchoolYear(roster, lookRow, () => drawPupils(body));
    // Roster pupils, plus anyone with results who isn't on the roster yet
    const reportPupil = name => roster.find(r => sameName(r.name, name)) || { name };
    body.querySelectorAll("[data-pn]").forEach(b => { b.onclick = () => parentsNight([reportPupil(b.dataset.pn)]); });
    $("#pnAll").onclick = () => {
      const everyone = [...roster, ...pupils.filter(p => !roster.some(r => sameName(r.name, p.pupil))).map(p => ({ name: p.pupil }))]
        .sort((a, b) => a.name.localeCompare(b.name));
      if (!everyone.length) return showError(new Error("Add pupils first: each one gets a page."));
      parentsNight(everyone);
    };
    body.querySelectorAll("[data-phonics]").forEach(b => { b.onclick = () => phonicsCheckDialog(roster.find(r => r.key === b.dataset.phonics)); });
    body.querySelectorAll("[data-assess]").forEach(b => {
      b.onclick = () => newPupilFlow(roster.find(r => r.key === b.dataset.assess), roster, () => drawPupils(body), 2);
    });
    $("#addPupil").onsubmit = async e => {
      e.preventDefault();
      const name = $("#rosterName").value.trim();
      const parentEmail = $("#rosterParent").value.trim();
      if (roster.some(p => p.name.toLowerCase() === name.toLowerCase()))
        return showError(new Error("This pupil is already in the class roster."));
      try {
        await cloud.savePupil(current.id, { name, parentEmail });
        await drawPupils(body);
        notice(`✓ ${name} added. Press "Set work" on their card to give them something to do.`, "ok");
        $("#rosterName")?.focus();
      }
      catch (err) { showError(err); }
    };
    body.querySelectorAll("[data-homework]").forEach((el, i) => { el.value = roster[i].homeworkList || ""; });
    body.querySelectorAll("[data-save-pupil]").forEach(b => { b.onclick = async () => {
      const pupil = roster.find(r => r.key === b.dataset.savePupil);
      const f = sel => field(pupil.key, sel);
      const parentEmail = f("[data-parent-email]").value.trim();
      const reminderOptIn = f("[data-optin]").checked;
      if (reminderOptIn && !parentEmail) return showError(new Error("Add a parent email before enabling reminders."));
      const details = { name: pupil.name, parentEmail, reminderOptIn,
        nextLessonDate: f("[data-lesson-date]").value,
        lessonTime: f("[data-lesson-time]").value,
        homeworkList: f("[data-homework]").value,
        parentNote: f("[data-parent-note]").value,
        yearGroup: f("[data-year]").value };
      const choice = f("[data-look]").value;
      try {
        await cloud.savePupil(current.id, details);
        const row = lookRow(pupil), look = lookFor(choice, details.yearGroup);
        if (choice !== row.lookChoice || look !== (row.look || "")) await cloud.saveLook(current.id, pupil.name, choice, look);
        if (pupil.parentLink) { const [s, a] = await parentData(); await publishParent(Object.assign({}, pupil, details), s, a); }
        if (details.nextLessonDate !== (pupil.nextLessonDate || "") || details.lessonTime !== (pupil.lessonTime || "") || details.homeworkList !== (pupil.homeworkList || ""))
          await calendarAfterSave(Object.assign({}, pupil, details));
        drawPupils(body);
      } catch (err) { showError(err); }
    }; });
    // Deleting is for good, so the teacher types the pupil's name to confirm
    async function deletePupil(name, record, button) {
      const typed = prompt(`This permanently deletes everything PopSpell holds about ${name} in ${current.name}: their results, saved progress, plans, lesson notes, parent page and roster details. It can't be undone.\n\nType ${name} to confirm.`);
      if (typed == null) return;
      if (!sameName(typed, name)) return notice("The name didn't match, so nothing was deleted.");
      if (button) button.disabled = true;
      try {
        const n = await cloud.deletePupilRecords(current.id, name, record && record.parentLink);
        // Their lesson comes out of Google Calendar too, while Google's permission lasts
        if (record && calendarPrefs().google) {
          const token = await cloud.calendarToken();
          if (token) await gcalRemove(token, record).catch(() => {});
        }
        forgetPrinted(name);
        await drawPupils(body);
        notice(`🗑️ Deleted everything PopSpell held about ${name} (${plural(n, "result", "results")}).`);
      } catch (err) { if (button) button.disabled = false; showError(err); }
    }
    body.querySelectorAll("[data-delete-pupil]").forEach(b => {
      b.onclick = () => { const r = roster.find(x => x.key === b.dataset.deletePupil); deletePupil(r.name, r, b); };
    });
    // Everyone with results or on the roster, and when they last had a lesson or a result
    $("#checkOld").onclick = async () => {
      const button = $("#checkOld"), out = $("#oldRecords");
      button.disabled = true;
      out.innerHTML = `<div class="empty">Checking every result in ${esc(current.name)}…</div>`;
      try {
        const all = await cloud.sessions(current.id, 3650);
        const yearAgo = Date.now() - 365 * DAY_MS;
        const people = new Map();
        const add = n => {
          const k = String(n || "").trim().toLowerCase();
          if (!people.has(k)) people.set(k, { name: String(n || "").trim(), last: 0, results: 0, record: null });
          return people.get(k);
        };
        roster.forEach(r => {
          const p = add(r.name);
          p.record = r;
          if (r.nextLessonDate) p.last = Math.max(p.last, new Date(`${r.nextLessonDate}T12:00:00`).getTime());
        });
        all.forEach(x => { const p = add(x.pupil); p.results++; p.last = Math.max(p.last, x.at); });
        const rows = [...people.values()].filter(p => p.name).map(p => Object.assign(p, { old: !!p.last && p.last < yearAgo }))
          .sort((a, b) => b.old - a.old || a.last - b.last);
        const old = rows.filter(p => p.old).length;
        out.innerHTML = `<p class="pill${old ? " stuck" : ""}">${old ? `⚠ ${plural(old, "pupil has", "pupils have")} had no lessons or results for over 12 months` : "✓ Nobody's records are over 12 months old"}</p>
          ${rows.length ? `<div class="t-scroll"><table class="t-table old-table"><thead><tr><th>Pupil</th><th>Last lesson or result</th><th>Results</th><th></th></tr></thead><tbody>
          ${rows.map((p, i) => `<tr${p.old ? ` class="old-row"` : ""}><td class="who">${esc(p.name)}${p.record ? "" : ` <span class="meta">(not on the roster)</span>`}</td>
            <td>${p.last ? esc(longDay(p.last)) : "No lessons yet"}${p.old ? " ⚠ over 12 months" : ""}</td><td>${p.results}</td>
            <td><button class="btn small danger" data-old="${i}">🗑️ Delete</button></td></tr>`).join("")}</tbody></table></div>` : ""}`;
        out.querySelectorAll("[data-old]").forEach(b => { b.onclick = () => deletePupil(rows[b.dataset.old].name, rows[b.dataset.old].record, b); });
      } catch (err) { out.innerHTML = ""; showError(err); }
      button.disabled = false;
    };
    // Uses what's on the card now, saved or not
    body.querySelectorAll("[data-calendar]").forEach(b => { b.onclick = () => {
      const card = b.closest(".roster-card");
      const pupil = Object.assign({}, roster.find(r => r.key === b.dataset.calendar), {
        nextLessonDate: card.querySelector("[data-lesson-date]").value, lessonTime: card.querySelector("[data-lesson-time]").value,
        homeworkList: card.querySelector("[data-homework]").value });
      if (!pupil.nextLessonDate) return showError(new Error(`Set ${pupil.name}'s next lesson date first.`));
      calendarDialog([pupil]);
    }; });
    $("#calAll").onclick = () => {
      const due = roster.filter(r => r.nextLessonDate && r.nextLessonDate >= todayKey())
        .sort((a, b) => (a.nextLessonDate + (a.lessonTime || "")).localeCompare(b.nextLessonDate + (b.lessonTime || "")));
      if (!due.length) return showError(new Error("No upcoming lessons yet. Set a next lesson date on a pupil's card and save it."));
      calendarDialog(due, roster);
    };
    body.querySelectorAll("[data-home-copy]").forEach(b => { b.onclick = async () => {
      const pupil = roster.find(r => r.key === b.dataset.homeCopy);
      try { await navigator.clipboard.writeText(homeLink(pupil.name)); b.textContent = "✓ Copied"; }
      catch { b.closest(".add-row").querySelector("input").select(); }
    }; });
    body.querySelectorAll("[data-home-email]").forEach(b => { b.onclick = () => {
      const pupil = roster.find(r => r.key === b.dataset.homeEmail);
      const to = field(pupil.key, "[data-parent-email]").value.trim() || pupil.parentEmail || "";
      previewEmail(to, homeLoginEmail(pupil));
    }; });
    body.querySelectorAll("[data-parent-copy]").forEach(b => { b.onclick = async () => {
      const pupil = roster.find(r => r.key === b.dataset.parentCopy);
      try { await navigator.clipboard.writeText(parentURL(pupil.parentLink)); b.textContent = "✓ Copied"; }
      catch { b.closest(".add-row").querySelector("input").select(); }
    }; });
    // Make, update, replace or turn off a pupil's parent page. The note is saved with it.
    body.querySelectorAll("[data-parent]").forEach(b => { b.onclick = async () => {
      const pupil = roster.find(r => r.key === b.dataset.key);
      const action = b.dataset.parent;
      const parentNote = field(pupil.key, "[data-parent-note]").value;
      if (action === "off" && !confirm(`Turn off ${pupil.name}'s parent page? The link will stop working.`)) return;
      if (action === "new" && !confirm(`Make a new link for ${pupil.name}? The old link will stop working.`)) return;
      b.disabled = true;
      try {
        if (action !== "make" && action !== "update") await cloud.stopParent(current.id, pupil.name, pupil.parentLink);
        if (action !== "off") {
          const withNote = Object.assign({}, pupil, { parentNote }, action === "new" ? { parentLink: "" } : {});
          await cloud.savePupil(current.id, withNote);
          const [s, a] = await parentData();
          await publishParent(withNote, s, a);
        }
        drawPupils(body);
      } catch (err) { b.disabled = false; showError(err); }
    }; });
    body.querySelectorAll("[data-print-homework]").forEach(b => { b.onclick = () => {
      const pupil = roster.find(r => r.key === b.dataset.printHomework);
      printWorksheet(pupil.name, { list: pupil.homeworkList, from: pupil.nextLessonDate || todayKey(), band: bandFor(pupil.yearGroup) }, "practice");
    }; });
    body.querySelectorAll("[data-email-pupil]").forEach(b => { b.onclick = () => {
      const pupil = roster.find(r => r.key === b.dataset.emailPupil);
      const date = new Date(`${pupil.nextLessonDate}T12:00:00Z`).toLocaleDateString("en-GB",
        { weekday: "long", day: "numeric", month: "long" });
      const list = catalogueList(pupil.homeworkList);
      const name = esc(pupil.name);
      const when = `${date}${pupil.lessonTime ? ` at ${pupil.lessonTime}` : ""}`;
      const subject = `PopSpell lesson tomorrow for ${pupil.name}`;
      const calendar = googleCalendarLink(lessonEvent(pupil, Object.assign(calendarPrefs(), { repeat: "once" }), true));
      const boxes = [...(list ? [`📌 <b>Homework: ${esc(list.title)}</b><br>The sound-mapping worksheet is attached. Please say each word aloud, then ask ${name} to say its sounds and write the matching letters in the boxes.`] : []),
        `📅 <a href="${esc(calendar)}">Add this lesson to Google Calendar</a>`];
      const html = brandedEmail({
        title: `${name}'s lesson is tomorrow`,
        paragraphs: ["Hello,", `A reminder that ${name} has a PopSpell lesson tomorrow, <b>${esc(when)}</b>.`],
        button: { href: homeLink(pupil.name), text: `▶ Practise on PopSpell as ${name}` },
        boxes, sign: esc(shortName(me.name))
      });
      const text = `Hello,\n\nA reminder that ${pupil.name} has a PopSpell lesson tomorrow, ${when}.\n\n`
        + (list ? `Homework: ${list.title}. The sound-mapping worksheet is attached.\n\n` : "")
        + `Practise on PopSpell: ${homeLink(pupil.name)}\n\nAdd this lesson to Google Calendar: ${calendar}\n\nBest wishes,\n${shortName(me.name)}`;
      previewEmail(pupil.parentEmail, { subject, html, text });
    }; });
  }

  /* ---------- Classes ---------- */

  function drawClasses(body) {
    const shownClasses = visibleClasses();
    const mine = shownClasses.filter(c => c.teacher === me.uid);
    const others = shownClasses.filter(c => c.teacher !== me.uid);
    const card = c => `
      <article class="pcard t-classcard">
        <h3>${esc(c.name)}</h3>
        ${c.teacher !== me.uid ? `<p class="meta">${esc(c.teacherName)}</p>` : ""}
        <p class="t-code" aria-label="Class code">${esc(c.id)}</p>
        <p class="hint">Pupils type this class code and their first name at popspell.com, or open this link.</p>
        <div class="add-row"><input type="text" readonly value="${esc(joinLink(c.id))}" class="t-link" aria-label="Join link for ${esc(c.name)}">
          <button class="btn" data-copy="${esc(c.id)}">📋 Copy link</button></div>
        <div class="row"><button class="btn small primary" type="button" data-class-go="${esc(c.id)}" data-tab-go="class">Open class</button></div>
        ${c.teacher === me.uid || canAdmin() ? `<details class="t-class-settings"><summary>Class settings</summary>
          <div class="add-row"><input type="text" maxlength="60" value="${esc(c.name)}" aria-label="Class name" data-rename-input="${esc(c.id)}">
          <button class="btn" data-rename="${esc(c.id)}">Rename</button></div>
          <label class="check"><input type="checkbox" data-assigned-only="${esc(c.id)}"${c.assignedOnly ? " checked" : ""}>
            Pupils only see the work I set (hide the rest of the library)</label>
          <label class="field">Accent for sounds
            <select data-class-accent="${esc(c.id)}">
              <option value="scottish"${c.accent !== "english" ? " selected" : ""}>Scottish: the r is its own sound (c·a·r, h·e·r)</option>
              <option value="english"${c.accent === "english" ? " selected" : ""}>English: ar, er, ir, or, ur are one sound (c·ar, h·er)</option>
            </select></label>
          <p class="hint">Every pupil device in this class uses it, from the next time PopSpell opens. Pupils can't change it.</p></details>` : ""}
      </article>`;
    body.innerHTML = `
      <form class="add-row" id="newClass">
        <input type="text" id="className" maxlength="60" aria-label="New class name" placeholder="New class name, e.g. Tuesday 4pm group">
        <button class="btn primary" type="submit">＋ Make class</button>
      </form>
      <h2 class="t-h2">My classes</h2>
      ${mine.length ? `<div class="pupil-grid">${mine.map(card).join("")}</div>` : `<div class="empty">No classes yet — make one above.</div>`}
      ${others.length ? `<h2 class="t-h2">Other teachers' classes</h2><div class="pupil-grid">${others.map(card).join("")}</div>` : ""}`;
    $("#newClass").onsubmit = async e => {
      e.preventDefault();
      const name = $("#className").value.trim();
      if (!name) return $("#className").focus();
      try {
        const id = await cloud.createClass(name);
        classes = await cloud.classes();
        current = classes.find(c => c.id === id);
        try { localStorage.setItem(CLASS_KEY, id); } catch { /* not remembered */ }
        tab = "class";
        draw();
        notice(`✓ ${name} is ready. Next, add the pupils in it.`, "ok");
      } catch (err) { showError(err); }
    };
    body.querySelectorAll("[data-class-go]").forEach(b => {
      b.onclick = () => {
        current = classes.find(c => c.id === b.dataset.classGo) || current;
        try { localStorage.setItem(CLASS_KEY, current.id); } catch { /* not remembered */ }
        tab = b.dataset.tabGo;
        draw();
      };
    });
    body.querySelectorAll("[data-copy]").forEach(b => {
      b.onclick = async () => {
        const link = joinLink(b.dataset.copy);
        try { await navigator.clipboard.writeText(link); b.textContent = "✓ Copied"; } catch { prompt("Copy this link:", link); }
      };
    });
    body.querySelectorAll("[data-assigned-only]").forEach(box => {
      box.onchange = async () => {
        try { await cloud.setAssignedOnly(box.dataset.assignedOnly, box.checked); classes = await cloud.classes(); }
        catch (err) { box.checked = !box.checked; showError(err); }
      };
    });
    body.querySelectorAll("[data-class-accent]").forEach(select => {
      select.onchange = async () => {
        try { await cloud.setAccent(select.dataset.classAccent, select.value); classes = await cloud.classes(); }
        catch (err) { showError(err); drawClasses(body); }
      };
    });
    body.querySelectorAll("[data-rename]").forEach(b => {
      b.onclick = async () => {
        const input = body.querySelector(`[data-rename-input="${b.dataset.rename}"]`);
        try { await cloud.renameClass(b.dataset.rename, input.value); classes = await cloud.classes(); draw(); } catch (err) { showError(err); }
      };
    });
  }

  /* ---------- Teachers (owner and site admins) ---------- */

  async function drawTeachers(body) {
    body.innerHTML = `<div class="empty">Loading…</div>`;
    let list;
    try { list = await cloud.teachers(); } catch (err) { return showError(err); }
    if (tab !== "teachers" || !body.isConnected) return;
    const count = email => classes.filter(c => (c.teacherEmail || "").toLowerCase() === email).length;
    body.innerHTML = `
      <p class="hint">Invite someone by their <b>Google</b> email address. Teachers see their own classes; site admins can manage all classes, plans, results and teachers. Only the owner can grant site admin access.</p>
      <form class="add-row" id="invite">
        <input type="email" id="invEmail" aria-label="Teacher's Google email" placeholder="tutor@gmail.com" required>
        <input type="text" id="invName" aria-label="Teacher's name" placeholder="Name, e.g. Mrs Green" maxlength="60">
        ${me.role === "owner" ? `<select id="invRole" aria-label="Role"><option value="teacher">Teacher</option><option value="admin">Site admin</option></select>` : ""}
        <button class="btn primary" type="submit">Invite</button>
      </form>
      <table class="t-table">
        <thead><tr><th>Teacher</th><th>Email</th><th>Classes</th><th></th></tr></thead>
        <tbody>${list.map(t => `
          <tr>
            <td class="who">${esc(t.name)}${t.role !== "teacher" ? ` <span class="t-role">${roleLabel(t.role)}</span>` : ""}</td>
            <td>${esc(t.email)}</td>
            <td>${count(t.email)}</td>
            <td>${t.email !== me.email && t.role !== "owner" && (t.role !== "admin" || me.role === "owner")
              ? `<button class="btn small" data-remove-teacher="${esc(t.email)}">Remove</button>` : ""}</td>
          </tr>`).join("")}</tbody>
      </table>
      <p class="hint">Removing a teacher stops them signing in. Their classes and pupils' results stay, and you can still see them.</p>`;
    $("#invite").onsubmit = async e => {
      e.preventDefault();
      const email = $("#invEmail").value.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return $("#invEmail").focus();
      const role = $("#invRole") ? $("#invRole").value : "teacher";
      try { await cloud.inviteTeacher(email, $("#invName").value, role); drawTeachers(body); } catch (err) { showError(err); }
    };
    body.querySelectorAll("[data-remove-teacher]").forEach(b => {
      b.onclick = async () => {
        if (!confirm(`Stop ${b.dataset.removeTeacher} signing in as a teacher?`)) return;
        try { await cloud.removeTeacher(b.dataset.removeTeacher); drawTeachers(body); } catch (err) { showError(err); }
      };
    });
  }

  // The home-school packs (home-packs.js) print each lesson's own pages, made the way the Library makes them
  window.PopTeacher = { show, lessonPages, viewOf, sheetClass, sheetFonts, bandForLevel, kduOf, pupilVoice };
})();


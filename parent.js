/* PopSpell parent page (parent.html#<link>): one pupil's progress, for their family.
   The teacher area writes the summary (teacher.js); this page only reads it, with no sign-in. */
(() => {
  "use strict";

  const app = document.getElementById("app");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const day = ms => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const date = key => new Date(`${key}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const chips = (list, kind) => list.map(s => `<span class="chip ${kind}">${esc(s)}</span>`).join(" ");
  const STATUS = { Secure: "secure", "Secure in practice": "secure", Developing: "developing", "Needs support": "support" };

  const notWorking = () => {
    document.title = "PopSpell · Link not working";
    app.innerHTML = `<section class="panel start"><h1>This link isn't working</h1>
      <p>It may have been turned off or replaced. Please ask your child's tutor for a new link.</p></section>`;
  };

  function show(p) {
    const s = p.summary || {};
    const name = p.pupil;
    const sounds = s.sounds || { secure: [], learning: [], practise: [] };
    const week = s.week || { done: 0, questions: 0 };
    document.title = `${name} · PopSpell progress`;
    app.innerHTML = `
      <section class="panel parent-page">
        <p class="eyebrow">👪 Progress at home</p>
        <div class="page-head"><img class="pip" src="assets/brand/pip-celebrate-small.webp" alt="Pip" width="64" height="64"><h1>${esc(name)}'s progress</h1></div>
        <p class="meta">${s.teacher ? `From ${esc(s.teacher)} · ` : ""}updated ${esc(day(p.updated))}</p>

        ${s.lesson ? `<div class="parent-lesson">
          <h2>📝 Lesson notes${s.lesson.date ? ` · ${esc(date(s.lesson.date))}` : ""}</h2>
          ${s.lesson.notes ? `<p>${esc(s.lesson.notes)}</p>` : ""}
          ${s.lesson.practice ? `<h3>🏠 Practice at home</h3><p>${esc(s.lesson.practice)}</p>` : ""}
          ${s.teacher ? `<p class="meta">${esc(s.teacher)}</p>` : ""}
        </div>` : ""}

        ${p.note ? `<div class="parent-note"><b>💬 A note from ${esc(s.teacher || "the tutor")}</b><p>${esc(p.note)}</p></div>` : ""}

        ${week.done ? `<p class="parent-week">📅 This week ${esc(name)} practised on ${week.days ? `${week.days} ${week.days === 1 ? "day" : "days"}` : "some days"} and finished ${week.done} ${week.done === 1 ? "piece" : "pieces"} of work${
          week.maths != null ? `: ${week.maths} in maths and ${week.done - week.maths} in spelling, reading and English` : ""}.</p>`
          : `<p class="parent-week">📅 Nothing finished on PopSpell yet this week. Ten minutes on most days makes a real difference.</p>`}
        <div class="bests-stats">
          <div><b>${week.done}</b><span>${week.done === 1 ? "piece of work" : "pieces of work"} this week</span></div>
          <div><b>${week.questions}</b><span>words and questions this week</span></div>
          <div><b>${sounds.secure.length}</b><span>${sounds.secure.length === 1 ? "sound" : "sounds"} known well ⭐</span></div>
        </div>

        ${s.homework && !(s.lesson && s.lesson.practice) ? `
          <h2>📌 Homework</h2>
          <ul class="parent-list"><li><b>${esc(s.homework)}</b> on PopSpell</li></ul>` : ""}

        <h2>🔶 Sounds to practise at home</h2>
        ${sounds.practise.length ? `<p>${chips(sounds.practise, "practise")}</p>` : `<p class="hint">Nothing to catch up on right now. Well done!</p>`}
        ${sounds.learning.length ? `<h2>🌱 Getting there</h2><p>${chips(sounds.learning, "learn")}</p>` : ""}
        ${sounds.secure.length ? `<h2>⭐ Sounds ${esc(name)} knows well</h2><p>${chips(sounds.secure, "good")}</p>` : ""}
        <p class="hint">A sound counts as known well once it has been spelled right first time at least four times, on two different days, and the last three times in a row.</p>

        ${(s.recent || []).length ? `
          <h2>Recent work</h2>
          <ul class="parent-list">${s.recent.map(r => `<li>${esc(day(r.at))} · ${esc(r.title)}${r.worksheet ? " (worksheet)" : ""}${r.score ? ` · ${esc(r.score)}` : ""}</li>`).join("")}</ul>` : ""}

        ${(s.cfe || []).length ? `
          <h2>${s.curriculum === "england" ? "National curriculum (England)" : "Curriculum for Excellence"}</h2>
          <div class="t-scroll"><table class="t-table cfe-table">
            <thead><tr><th>Area</th><th>${s.curriculum === "england" ? "Year" : "Level"}</th><th>Progress</th></tr></thead>
            <tbody>${s.cfe.map(c => `<tr><td>${esc(c.organiser)}</td><td>${esc(c.level)}</td>
              <td><span class="cfe ${STATUS[c.status] || ""}">${esc(c.status)}</span>${c.evidence ? `<br><span class="hint">${esc(c.evidence)}</span>` : ""}</td></tr>`).join("")}</tbody>
          </table></div>
          <p class="hint">Secure in practice means 85% or more right first time, on at least 10 questions over two or more days. It comes from PopSpell work only: it isn't a ${s.curriculum === "england" ? "national curriculum" : "Curriculum for Excellence"} level or a school report. Your child's teacher looks at this alongside their own work in lessons.</p>` : ""}

        <h2>How to help at home</h2>
        <ul class="parent-list">
          <li><b>Say the sounds, not the letter names.</b> "c-a-t", not "see-ay-tee".</li>
          <li><b>For spelling:</b> say the word, count its sounds on your fingers, then write the letter or letters for each sound.</li>
          <li><b>For reading:</b> point under each sound, say it, then blend them together into the word.</li>
          <li><b>Little and often:</b> ten minutes a day helps more than an hour once a week.</li>
          <li><b>Praise the effort.</b> Mistakes show which sound to practise next.</li>
        </ul>

        <p class="hint">This page covers about the last ${Math.round((s.days || 120) / 30)} months and is brought up to date whenever ${esc(name)}'s tutor looks at the latest work. The link is private to your family, so please don't share it.</p>
      </section>`;
  }

  (window.PopCloudReady || Promise.resolve(null)).then(async api => {
    const link = location.hash.replace(/^#\/?/, "");
    if (!api || !link) return notWorking();
    try {
      const p = await api.parentPage(link);
      if (p) show(p); else notWorking();
    } catch (err) {
      console.warn("PopSpell: parent page", err);
      notWorking();
    }
  });
})();

(() => {
"use strict";
const $ = s => document.querySelector(s), YEAR = 2027;
const MONTHS = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
const DAYS = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
const MOODS = { warm:["دفء","#D98A87"], hope:["أمل","#D4B06A"], grow:["نمو","#7A8B6A"], nature:["طبيعة","#A7B89A"], calm:["هدوء","#C7D6E4"], balance:["توازن","#B8A6C9"] };

// نسخة المراجعة تفتح كل الأيام، وتشتغل على جهازك فقط
const local = location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname);
const review = local && !location.search.includes("live");
$("#review").hidden = !review;
$("#logo").src = window.LOGO;

let store = {}; try { store = JSON.parse(localStorage.getItem("dreamy-2027")) || {}; } catch {}
const key = (m, d) => m + "-" + d, get = (m, d) => store[key(m, d)] || {};
const put = (m, d, o) => { store[key(m, d)] = { ...get(m, d), ...o }; try { localStorage.setItem("dreamy-2027", JSON.stringify(store)); return true; } catch { return false; } };

/* ---------- التاريخ ---------- */
const now = new Date(), inYear = now.getFullYear() === YEAR;
const ask = new URLSearchParams(review ? location.search : ""); // معاينة أي يوم: ?month=2&day=4
const before = now < new Date(YEAR, 0, 1), real = before ? 1 : inYear ? now.getMonth() + 1 : 12;
// شهر اليوم: الشهر الحالي، أو آخر شهر وصلت رسائله
const C = +ask.get("month") || Math.max(...Object.keys(window.MESSAGES).map(Number).filter(m => m <= real));
const TODAY = +ask.get("day") || (before || (ask.has("month") && C !== real) ? 1 : inYear && C === real ? now.getDate() : new Date(YEAR, C, 0).getDate());
let M = C; // الشهر المعروض
const date = (d, m = M) => new Date(YEAR, m - 1, d);
const long = (d, m = M) => `${DAYS[date(d, m).getDay()]} ${d} ${MONTHS[m - 1]}`;
const entry = (d, m = M) => {
  const e = window.MESSAGES[m].days[d - 1];
  if (typeof e === "string") return { t: e, by: "", k: "" };
  if (Array.isArray(e)) return { t: e[0], by: e[1], k: "verse" };
  return { t: `﴿${e.aya}﴾`, by: e.sura, k: "aya" };
};
const arrived = (d, m = M) => review || new Date() >= date(d, m);
const friday = (d, m = M) => date(d, m).getDay() === 5;
let hijri = ""; try { hijri = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "long", year: "numeric" }).format(date(TODAY, C)); } catch {}

/* ---------- ثيم الشهر ---------- */
const mix = (a, b, k) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, "0")).join("");
const theme = m => { const t = window.THEMES[m]; return { ...t, dark: mix(t.env, "#38402F", .2), light: mix(t.env, "#FFFFFF", .32), flap: mix(t.env, "#FFFFFF", .16), sealDark: mix(t.seal, "#5A3F10", .3) }; };
const bloom = (d, m = M) => window.THEMES[m][friday(d, m) ? "fri" : "day"];
function dress(el, m) {
  const t = theme(m);
  Object.entries({ sky: t.sky, env: t.env, "env-d": t.dark, "env-l": t.light, "env-f": t.flap, seal: t.seal, "seal-d": t.sealDark, "seal-i": t.seal === "#F9F3E7" ? "#B96A6B" : "#F9F3E7" }).forEach(([k, v]) => el.style.setProperty("--" + k, v));
}
const T = +ask.get("theme") || C; // ?theme=7 لمعاينة ثيم شهر
dress(document.documentElement, T); $("#themeColor").content = theme(T).sky;
document.querySelectorAll(".branch [data-f]").forEach(u => u.setAttribute("href", "#" + window.THEMES[T][u.dataset.f]));
$("#topUse").setAttribute("href", "#" + window.THEMES[T].top); $(".crescent").classList.add(window.THEMES[T].top);

let toastT; const toast = t => { const e = $("#toast"); (reader.open ? reader : document.body).append(e); e.textContent = t; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 2800); };

/* ---------- ظرف اليوم ---------- */
$("#today").textContent = long(TODAY, C); $("#hijri").textContent = hijri;
const env = $("#envelope");
function paintHero() {
  const o = !!get(C, TODAY).o;
  env.classList.toggle("open", o); env.classList.toggle("sealed", !o);
  const e = entry(TODAY, C); $("#peek").textContent = o ? e.t : ""; $("#peek").className = e.k;
  env.setAttribute("aria-label", o ? "قراءة رسالة اليوم مرة أخرى" : "فتح رسالة اليوم");
  $("#hint").textContent = o ? "لمسة على الورقة تعيد فتح الرسالة" : "لمسة على الختم تفتحها";
}
env.onclick = () => {
  if (get(C, TODAY).o) return read(TODAY, C);
  put(C, TODAY, { o: 1 }); navigator.vibrate && navigator.vibrate(20);
  paintHero(); paintDays();
  setTimeout(() => read(TODAY, C), matchMedia("(prefers-reduced-motion:reduce)").matches ? 100 : 2300);
};

/* ---------- أظرف الشهر ---------- */
function mini(d) {
  const s = get(M, d), t = theme(M), c = s.m ? MOODS[s.m][1] : t.env;
  if (!arrived(d)) return `<svg viewBox="0 0 60 56" aria-hidden="true"><path d="M3 17h54v36H3zM3 17l27 21 27-21" fill="#F1E6D5" stroke="#CDB99C" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  if (s.o) return `<svg viewBox="0 0 60 56" aria-hidden="true"><path d="M3 18 30 0 57 18z" fill="${c}"/><path d="M3 18 30 0 57 18z" fill="#38402F" opacity=".22"/><path d="M8 7h44v34H8z" fill="#FFFCF5" stroke="#E8D7C1"/><use href="#${bloom(d)}" x="20" y="9" width="20" height="20"/><path d="M3 17 30 38 57 17V53H3Z" fill="${c}"/><path d="M3 53 30 33 57 53Z" fill="#fff" opacity=".3"/></svg>`;
  return `<svg viewBox="0 0 60 56" aria-hidden="true"><path d="M3 17h54v36H3z" fill="${t.env}"/><path d="M3 53 30 33 57 53Z" fill="${t.light}"/><path d="M3 17h54L30 39z" fill="${t.dark}"/><circle cx="30" cy="37" r="7.5" fill="${t.seal}" stroke="${t.sealDark}" stroke-width="1.5"/></svg>`;
}
function paintDays() {
  const box = $("#days"), n = window.MESSAGES[M].days.length; box.innerHTML = "";
  for (let d = 1; d <= n; d++) {
    const b = document.createElement("button"), ok = arrived(d), s = get(M, d);
    b.className = "day" + (ok ? "" : " future") + (M === C && d === TODAY ? " now" : "");
    if (d === 1) b.style.gridColumnStart = date(1).getDay() + 1;
    b.innerHTML = mini(d) + `<b>${d}</b>`;
    b.setAttribute("aria-label", `${long(d)}، ${!ok ? "لم تصل بعد" : s.o ? "مفتوحة" : "رسالة مغلقة"}`);
    b.onclick = () => {
      if (!ok) return toast(`هذه الرسالة تصل ${long(d)}`);
      if (!s.o) { put(M, d, { o: 1 }); paintDays(); if (M === C && d === TODAY) paintHero(); }
      read(d);
    };
    box.append(b);
  }
  let o = 0; for (let d = 1; d <= n; d++) if (get(M, d).o) o++;
  $("#count").textContent = `${o} من ${n} فُتحت`;
  $("#monthName").textContent = `${MONTHS[M - 1]}: ${window.MESSAGES[M].theme}`;
  document.querySelectorAll("#months button").forEach((b, i) => {
    b.classList.toggle("on", i + 1 === M);
    i + 1 === M ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current");
  });
}

$("#months").append(...MONTHS.map((m, i) => {
  const b = document.createElement("button"); b.textContent = m; b.style.setProperty("--m", window.THEMES[i + 1].env); b.style.setProperty("--ms", window.THEMES[i + 1].sky);
  if (!window.MESSAGES[i + 1] || new Date() < date(1, i + 1)) { const s = document.createElement("small"); s.textContent = "قريبًا"; b.append(" ", s); }
  b.onclick = () => {
    if (!window.MESSAGES[i + 1] || !arrived(1, i + 1)) return toast(`رسائل ${m} قريبًا`);
    M = i + 1; paintDays(); $("#month").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  };
  return b;
}));

/* ---------- قراءة الرسالة ---------- */
let cur = TODAY, curM = C; const reader = $("#reader");
$("#moods").innerHTML = Object.entries(MOODS).map(([k, [n, c]]) => `<button type="button" data-m="${k}" style="--c:${c}"><i></i>${n}</button>`).join("");
const paintMood = () => document.querySelectorAll("#moods button").forEach(b => b.setAttribute("aria-pressed", get(curM, cur).m === b.dataset.m));
function read(d, m = M) {
  if (reader.open) return;
  cur = d; curM = m; const s = get(m, d);
  $("#rDate").textContent = long(d, m); const e = entry(d, m); $("#rText").textContent = e.t; $("#rText").className = e.k; $("#rBy").textContent = e.by;
  $("#stampDay").textContent = d; $("#stampMonth").textContent = `${MONTHS[m - 1]} ${YEAR}`; $("#stampUse").setAttribute("href", "#" + bloom(d, m)); dress(reader, m);
  $("#note").value = s.n || ""; $("#saved").textContent = "يُحفظ على هذا الجهاز فقط"; paintMood(); paintKeep();
  reader.showModal(); reader.scrollTop = 0; $("#close").focus({ preventScroll: true });
}
$("#close").onclick = () => reader.close();
reader.onclick = e => { if (e.target === reader) reader.close(); };
reader.onclose = () => paintDays();
$("#note").oninput = e => { $("#saved").textContent = put(curM, cur, { n: e.target.value }) ? "حُفظ على هذا الجهاز" : "تعذّر الحفظ هنا، والصورة تحفظ الملاحظة"; paintKeep(); };
$("#moods").onclick = e => { const b = e.target.closest("button"); if (!b) return; put(curM, cur, { m: get(curM, cur).m === b.dataset.m ? "" : b.dataset.m }); paintMood(); };

/* ---------- بطاقة المشاركة ---------- */
const image = src => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = src; });
const flower = id => { const s = document.getElementById(id); return image("data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="-50 -50 100 100">${s.innerHTML}</svg>`)); };
async function card(d, m = M) {
  const e = entry(d, m), size = { aya: 74, verse: 60 }[e.k] || 78, font = `400 ${size}px ` + (e.k === "aya" ? '"Amiri"' : '"Aref Ruqaa"');
  await Promise.all([document.fonts.load(font, e.t), document.fonts.load('700 58px "Aref Ruqaa"', "عالم دريمي"), document.fonts.load('600 40px "Markazi Text"', "رسالة 2027")]).catch(() => {});
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; const g = c.getContext("2d");
  const th = theme(m), other = th[friday(d, m) ? "day" : "fri"];
  const [logo, f, h] = await Promise.all([image(window.LOGO), flower(bloom(d, m)), flower(other)]);
  g.fillStyle = th.sky; g.fillRect(0, 0, 1080, 1920);
  // الظرف والورقة الطالعة منه
  g.fillStyle = th.dark; g.beginPath(); g.moveTo(90, 1130); g.lineTo(540, 700); g.lineTo(990, 1130); g.fill(); g.fillRect(90, 1130, 900, 560);
  g.fillStyle = "#FFFCF5"; g.fillRect(150, 300, 780, 1150);
  g.fillStyle = th.env; g.beginPath(); g.moveTo(90, 1130); g.lineTo(540, 1470); g.lineTo(990, 1130); g.lineTo(990, 1690); g.lineTo(90, 1690); g.fill();
  g.fillStyle = th.light; g.beginPath(); g.moveTo(90, 1690); g.lineTo(540, 1360); g.lineTo(990, 1690); g.fill();
  g.drawImage(logo, 400, 1385, 280, 280);
  g.drawImage(f, 60, 210, 210, 210); g.drawImage(h, 215, 190, 130, 130); g.drawImage(f, 840, 1040, 170, 170);
  g.direction = "rtl"; g.textAlign = "center"; g.fillStyle = "#5E5A4C"; g.font = '600 46px "Markazi Text"'; g.fillText(`${long(d, m)} ${YEAR}`, 540, 490);
  g.fillStyle = "#38402F"; g.font = font;
  const lines = [];
  for (const part of e.t.split("\n")) {
    let line = "";
    for (const w of part.split(" ")) { const t = line ? line + " " + w : w; if (g.measureText(t).width > 690) { lines.push(line); line = w; } else line = t; }
    lines.push(line);
  }
  const gap = size * 1.72, mid = 790;
  lines.forEach((l, i) => g.fillText(l, 540, mid + (i - (lines.length - 1) / 2) * gap));
  if (e.by) { g.fillStyle = "#5E5A4C"; g.font = '600 48px "Markazi Text"'; g.fillText(e.by, 540, mid + (lines.length - 1) / 2 * gap + 118); g.fillStyle = "#38402F"; }
  g.font = '700 58px "Aref Ruqaa"'; g.fillText("عالم دريمي", 540, 1800);
  return new Promise(r => c.toBlob(r, "image/png"));
}
window.dreamyCard = card;
$("#share").onclick = async () => {
  const b = $("#share"); if (b.disabled) return; b.disabled = true;
  try {
    const file = new File([await card(cur, curM)], `dreamy-${YEAR}-${curM}-${cur}.png`, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
    else { download(file); toast("نزلت البطاقة على جهازك"); }
  } catch (e) { if (e.name !== "AbortError") toast("لم تكتمل المشاركة"); }
  b.disabled = false;
};

/* ---------- الملاحظة كصورة ---------- */
function wrap(g, text, max) {
  const out = [];
  for (const part of text.split("\n")) {
    let line = "";
    for (let w of part.split(" ")) {
      if (line && g.measureText(line + " " + w).width > max) { out.push(line); line = ""; }
      while (g.measureText(w).width > max) { let n = w.length - 1; while (n > 1 && g.measureText(w.slice(0, n)).width > max) n--; out.push(w.slice(0, n)); w = w.slice(n); }
      line = line ? line + " " + w : w;
    }
    out.push(line);
  }
  return out;
}
async function noteCard(d, m) {
  const e = entry(d, m), s = get(m, d), th = theme(m), note = (s.n || "").trim().replace(/\n{3,}/g, "\n\n"), mood = MOODS[s.m];
  const F = { msg: `400 ${e.k === "aya" ? 60 : 62}px ` + (e.k === "aya" ? '"Amiri"' : '"Aref Ruqaa"'), head: '700 54px "Aref Ruqaa"', note: '500 54px "Markazi Text"', small: '600 44px "Markazi Text"' };
  await Promise.all([document.fonts.load(F.msg, e.t), document.fonts.load(F.head, "عالم"), document.fonts.load(F.note, "رسالة 2027"), document.fonts.load(F.small, "رسالة 2027")]).catch(() => {});
  const [logo, f, h] = await Promise.all([image(window.LOGO), flower(bloom(d, m)), flower(th[friday(d, m) ? "day" : "fri"])]);
  const c = document.createElement("canvas"), g = c.getContext("2d");
  g.font = F.msg; const a = wrap(g, e.t, 740); g.font = F.note; const b = wrap(g, note, 740);
  const aGap = 112, bGap = 74, y1 = 440, y2 = y1 + a.length * aGap + (e.by ? 70 : 0), y3 = y2 + 180, end = y3 + b.length * bGap + (mood ? 110 : 10);
  const paper = Math.max(end + 50, 1180); c.width = 1080; c.height = paper + 300;
  g.fillStyle = th.sky; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#FFFCF5"; g.fillRect(90, 150, 900, paper - 150); g.fillStyle = th.env; g.fillRect(90, 150, 900, 18);
  g.drawImage(f, 30, 60, 220, 220); g.drawImage(h, 195, 70, 130, 130); g.drawImage(f, 890, paper - 90, 150, 150);
  g.direction = "rtl"; g.textAlign = "center"; g.fillStyle = "#5E5A4C"; g.font = F.small; g.fillText(`${long(d, m)} ${YEAR}`, 540, 310);
  g.fillStyle = "#38402F"; g.font = F.msg; a.forEach((l, i) => g.fillText(l, 540, y1 + i * aGap));
  if (e.by) { g.fillStyle = "#5E5A4C"; g.font = F.small; g.fillText(e.by, 540, y1 + a.length * aGap - 10); }
  g.strokeStyle = th.env; g.lineWidth = 4; g.setLineDash([14, 12]); g.beginPath(); g.moveTo(170, y2); g.lineTo(910, y2); g.stroke();
  g.textAlign = "right"; g.fillStyle = "#38402F"; g.font = F.head; g.fillText("ما الذي بقي معي؟", 910, y2 + 104);
  g.font = F.note; b.forEach((l, i) => g.fillText(l, 910, y3 + 20 + i * bGap));
  if (mood) { g.fillStyle = mood[1]; g.beginPath(); g.arc(884, end - 24, 26, 0, 7); g.fill(); g.fillStyle = "#5E5A4C"; g.font = F.small; g.fillText(mood[0], 840, end - 10); }
  g.drawImage(logo, 450, paper + 30, 180, 180); g.textAlign = "center"; g.fillStyle = "#38402F"; g.font = '700 44px "Aref Ruqaa"'; g.fillText("عالم دريمي", 540, paper + 262);
  return new Promise(r => c.toBlob(r, "image/png"));
}
window.dreamyNote = noteCard;
// الآيفون يحفظ الصور من قائمة المشاركة، وغيره ينزّلها مباشرة
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const download = file => { const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const paintKeep = () => { const nt = $("#note"), left = nt.maxLength - nt.value.length; $("#left").textContent = left > 0 ? `باقي ${left} حرف` : "اكتملت المساحة"; $("#left").classList.toggle("full", left <= 0); const on = !!$("#note").value.trim(); $("#keep").hidden = !on; $("#keepHint").hidden = !on || !ios; };
$("#keep").onclick = async () => {
  const b = $("#keep"); if (b.disabled) return; b.disabled = true;
  try {
    const file = new File([await noteCard(cur, curM)], `dreamy-note-${YEAR}-${curM}-${cur}.png`, { type: "image/png" });
    if (ios && navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
    else { download(file); toast("نزلت الصورة على جهازك"); }
  } catch (e) { if (e.name !== "AbortError") toast("لم تُحفظ الصورة"); }
  b.disabled = false;
};

// إذا بقيت الصفحة مفتوحة إلى يوم جديد، تتحدث وحدها عند الرجوع لها
document.addEventListener("visibilitychange", () => { if (!document.hidden && !reader.open && new Date().toDateString() !== now.toDateString()) location.reload(); });
if (!local && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

/* ---------- دعاء البداية ---------- */
$("#dua").textContent = window.WELCOME.dua; $("#wish").textContent = window.WELCOME.wish;
const wel = $("#welcome"), rest = ["#top", "main", "footer"].map($);
function welcome(on) {
  wel.classList.toggle("gone", !on); document.body.classList.toggle("locked", on); rest.forEach(e => e.inert = on);
  if (on) { wel.scrollTop = 0; } else { scrollTo(0, 0); env.focus({ preventScroll: true }); }
}
$("#enter").onclick = () => { store.w = 1; put(C, TODAY, {}); welcome(false); };
$("#again").onclick = () => welcome(true);
paintHero(); paintDays();
if (review || !store.w) welcome(true); else { wel.style.transition = "none"; wel.classList.add("gone"); requestAnimationFrame(() => wel.style.transition = ""); }
})();

(function () {
  "use strict";

  var MOODS = {
    great: { label: "ดีมาก", score: 5, color: "#18A77B", soft: "#DFF7ED", face: "M18 3a15 15 0 1 0 .01 0M8 14c2.2 2.6 5.8 2.6 8 0M8.5 10h.01M15.5 10h.01" },
    good: { label: "โอเค", score: 4, color: "#2A9D8F", soft: "#DDF3EF", face: "M18 3a15 15 0 1 0 .01 0M9 14.5c1.8 1.7 4.2 1.7 6 0M8.5 10h.01M15.5 10h.01" },
    meh: { label: "เฉย ๆ", score: 3, color: "#8B98AD", soft: "#EEF2F7", face: "M18 3a15 15 0 1 0 .01 0M9 15h8M8.5 10h.01M15.5 10h.01" },
    low: { label: "กังวล", score: 2, color: "#E9A23B", soft: "#FFF1D8", face: "M18 3a15 15 0 1 0 .01 0M9 16c1.7-1.5 3.6-2.2 6-2.2S20.3 14.5 22 16M8.5 10h.01M15.5 10h.01" },
    sad: { label: "เศร้า", score: 1, color: "#C9574A", soft: "#FBE2DF", face: "M18 3a15 15 0 1 0 .01 0M9 17c1.8-2.2 4.3-3.2 6.5-3S21 16 22.5 18M8.5 10h.01M15.5 10h.01" }
  };
  var ORDER = ["sad", "low", "meh", "good", "great"];
  var DAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
  var MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

  function ymd(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function pretty(dateString) {
    var d = new Date(dateString + "T00:00:00");
    return d.getDate() + " " + MONTHS[d.getMonth()];
  }
  function readJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  }
  function loadLegacyHistory() {
    var raw = readJSON("smindy_history", {});
    var entries = [];
    Object.keys(raw || {}).forEach(function (date) {
      if (MOODS[raw[date]]) entries.push({ date: date, mood: raw[date], note: "", createdAt: date + "T12:00:00" });
    });
    return entries;
  }
  function getEntries() {
    var entries = readJSON("smindy_entries", null);
    if (!Array.isArray(entries)) entries = loadLegacyHistory();
    var byDate = {};
    entries.forEach(function (entry) {
      if (!entry || !MOODS[entry.mood] || !entry.date) return;
      if (!byDate[entry.date] || String(entry.createdAt || "") > String(byDate[entry.date].createdAt || "")) byDate[entry.date] = entry;
    });
    return Object.keys(byDate).sort().map(function (date) { return byDate[date]; });
  }
  function saveToday(mood, note) {
    if (!MOODS[mood]) return false;
    var now = new Date();
    var entry = { date: ymd(now), mood: mood, note: String(note || "").slice(0, 300), createdAt: now.toISOString() };
    var entries = readJSON("smindy_entries", []);
    if (!Array.isArray(entries)) entries = [];
    entries.push(entry);
    entries = entries.slice(-180);
    var ok = writeJSON("smindy_entries", entries);
    var hist = readJSON("smindy_history", {});
    hist[entry.date] = mood;
    writeJSON("smindy_history", hist);
    return ok;
  }
  function clearAll() {
    ["smindy_entries", "smindy_history", "smindy_journal", "smindy_settings"].forEach(function (key) { localStorage.removeItem(key); });
  }
  function lastNDays(n) {
    var out = [];
    for (var i = n - 1; i >= 0; i--) {
      var d = new Date();
      d.setDate(d.getDate() - i);
      out.push(ymd(d));
    }
    return out;
  }
  function entriesByDate(entries) {
    var map = {};
    entries.forEach(function (e) { map[e.date] = e; });
    return map;
  }
  function scoreStats(entries) {
    var total = 0, count = 0, heavy = 0, best = null, streak = 0, today = ymd(new Date());
    entries.forEach(function (e) {
      if (!MOODS[e.mood]) return;
      total += MOODS[e.mood].score; count++;
      if (e.mood === "low" || e.mood === "sad") heavy++;
      if (!best || MOODS[e.mood].score > MOODS[best.mood].score) best = e;
    });
    var dates = entries.map(function (e) { return e.date; }).sort();
    for (var i = dates.length - 1; i >= 0; i--) {
      var expected = new Date(); expected.setDate(expected.getDate() - (dates.length - 1 - i));
      if (dates[i] === ymd(expected)) streak++; else break;
    }
    if (!dates.includes(today) && dates.length) {
      var yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
      streak = dates[dates.length - 1] === ymd(yesterday) ? dates.length : 0;
    }
    return { avg: count ? total / count : 0, count: count, heavy: heavy, best: best, streak: streak };
  }
  function svgFace(mood, title) {
    var m = MOODS[mood] || MOODS.meh;
    return '<svg viewBox="0 0 36 36" role="img" aria-label="' + (title || m.label) + '"><circle cx="18" cy="18" r="16" fill="' + m.soft + '" stroke="' + m.color + '" stroke-width="2.5"/><path d="' + m.face + '" fill="none" stroke="' + m.color + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  function toast(message) {
    var node = document.querySelector(".toast");
    if (!node) {
      node = document.createElement("div");
      node.className = "toast"; node.setAttribute("role", "status"); node.setAttribute("aria-live", "polite");
      document.body.appendChild(node);
    }
    node.textContent = message;
    node.classList.add("show");
    clearTimeout(node._timer);
    node._timer = setTimeout(function () { node.classList.remove("show"); }, 2400);
  }
  function download(filename, text) {
    var blob = new Blob([text], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  }

  window.SMINDY = {
    MOODS: MOODS, ORDER: ORDER, DAYS: DAYS, ymd: ymd, pretty: pretty,
    getEntries: getEntries, saveToday: saveToday, clearAll: clearAll, lastNDays: lastNDays,
    entriesByDate: entriesByDate, scoreStats: scoreStats, svgFace: svgFace, toast: toast, download: download
  };
})();

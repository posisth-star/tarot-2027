/* 2027 정미년 사주풀이 — 만세력 계산 엔진 + 입력 폼 + 결과 렌더링 */
(function () {
  "use strict";

  var STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
  var BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
  var HAN_NAME = { "甲": "갑목", "乙": "을목", "丙": "병화", "丁": "정화", "戊": "무토", "己": "기토", "庚": "경금", "辛": "신금", "壬": "임수", "癸": "계수" };
  var ELEMS = ["목", "화", "토", "금", "수"];             /* 0목 1화 2토 3금 4수 */
  var STEM_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var BRANCH_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];  /* 子水 丑土 寅木 卯木 辰土 巳火 午火 未土 申金 酉金 戌土 亥水 */
  var BRANCH_MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8]; /* 지지 본기 천간 index */
  var HOUR_NAMES = ["자시", "축시", "인시", "묘시", "진시", "사시", "오시", "미시", "신시", "유시", "술시", "해시"];
  var HOUR_HAN = ["子時", "丑時", "寅時", "卯時", "辰時", "巳時", "午時", "未時", "申時", "酉時", "戌時", "亥時"];
  var HOUR_RANGE = ["23:00~00:59", "01:00~02:59", "03:00~04:59", "05:00~06:59", "07:00~08:59", "09:00~10:59", "11:00~12:59", "13:00~14:59", "15:00~16:59", "17:00~18:59", "19:00~20:59", "21:00~22:59"];

  /* 1900~2049 음력 월 크기·윤달 정보 (공개 만세력 데이터) */
  var LUNAR_INFO = [
0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
  0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
  0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
  0x06566, 0x0d4a0, 0x0ea50, 0x16a95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
  0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
  0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0,
  0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
  0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6,
  0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
  0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x05ac0, 0x0ab60, 0x096d5, 0x092e0,
  0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
  0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
  0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
  0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
  ];

  /* ---------- 음력 ↔ 양력 ---------- */
  function leapMonth(y) { return LUNAR_INFO[y - 1900] & 0xf; }
  function leapDays(y) { return leapMonth(y) ? (LUNAR_INFO[y - 1900] & 0x10000 ? 30 : 29) : 0; }
  function lunarMonthDays(y, m) { return (LUNAR_INFO[y - 1900] & (0x10000 >> m)) ? 30 : 29; }
  function lunarYearDays(y) {
    var sum = 348, i;
    for (i = 0x8000; i > 0x8; i >>= 1) sum += (LUNAR_INFO[y - 1900] & i) ? 1 : 0;
    return sum + leapDays(y);
  }
  function lunarToSolar(y, m, d) {
    var offset = 0, i, leap = 0, isAdd = false;
    for (i = 1900; i < y; i++) offset += lunarYearDays(i);
    for (i = 1; i < m; i++) {
      leap = leapMonth(y);
      if (!isAdd) { if (leap <= i && leap > 0) { offset += leapDays(y); isAdd = true; } }
      offset += lunarMonthDays(y, i);
    }
    var ms = (offset + d - 31) * 86400000 + Date.UTC(1900, 1, 30);
    var dt = new Date(ms);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  }
  function solarToLunar(y, m, d) {
    var offset = (Date.UTC(y, m - 1, d) - Date.UTC(1900, 0, 31)) / 86400000;
    var i, temp = 0;
    for (i = 1900; i < 2101 && offset > 0; i++) { temp = lunarYearDays(i); offset -= temp; }
    if (offset < 0) { offset += temp; i--; }
    var year = i, leap = leapMonth(i), isLeap = false;
    for (i = 1; i < 13 && offset > 0; i++) {
      if (leap > 0 && i === leap + 1 && isLeap === false) { --i; isLeap = true; temp = leapDays(year); }
      else temp = lunarMonthDays(year, i);
      if (isLeap === true && i === leap + 1) isLeap = false;
      offset -= temp;
    }
    if (offset === 0 && leap > 0 && i === leap + 1) { if (isLeap) isLeap = false; else { isLeap = true; --i; } }
    if (offset < 0) { offset += temp; --i; }
    return { y: year, m: i, d: offset + 1, isLeap: isLeap };
  }
  function solarMonthDays(y, m) {
    if (m === 2) return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28;
    return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  }

  /* ---------- 태양 황경 (절기 계산) ---------- */
  function sunLongitude(jd) {
    var T = (jd - 2451545.0) / 36525.0;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    var Mr = M * Math.PI / 180;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr)
      + (0.019993 - 0.000101 * T) * Math.sin(2 * Mr)
      + 0.000289 * Math.sin(3 * Mr);
    var omega = 125.04 - 1934.136 * T;
    var lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(omega * Math.PI / 180);
    return ((lambda % 360) + 360) % 360;
  }
  function angDiff(a, b) { return ((a - b + 540) % 360) - 180; }

  /* year년 month월(1~12)의 '절' 시각 — KST 기준 UTC ms + 9h (pseudo-KST ms) */
  function jeolTime(year, month) {
    var target = (285 + (month - 1) * 30) % 360; /* 1월 소한 285° … 12월 대설 255° */
    var est = [5.6, 4.2, 5.8, 4.8, 5.8, 5.8, 7.2, 7.8, 7.8, 8.2, 7.4, 7.2][month - 1];
    var jd = Date.UTC(year, month - 1, 1) / 86400000 + 2440587.5 + (est - 1) + 0.0007; /* ΔT 약 60초 */
    var lo = jd - 6, hi = jd + 6, t, prev, cur, bracket = null;
    prev = angDiff(sunLongitude(lo), target);
    for (t = lo + 0.25; t <= hi; t += 0.25) {
      cur = angDiff(sunLongitude(t), target);
      if (prev <= 0 && cur > 0) { bracket = [t - 0.25, t]; break; }
      prev = cur;
    }
    if (!bracket) return null;
    var a = bracket[0], c = bracket[1], mid;
    for (var i = 0; i < 46; i++) {
      mid = (a + c) / 2;
      if (angDiff(sunLongitude(mid), target) <= 0) a = mid; else c = mid;
    }
    return ((a + c) / 2 - 2440587.5) * 86400000; /* UTC ms */
  }
  function kstMs(utcMs) { return utcMs + 9 * 3600000; }

  /* ---------- 십성 ---------- */
  function tenGod(dayStem, otherStem) {
    var de = STEM_EL[dayStem], oe = STEM_EL[otherStem];
    var samePol = (dayStem % 2) === (otherStem % 2);
    if (de === oe) return samePol ? "비견" : "겁재";
    if ((de + 1) % 5 === oe) return samePol ? "식신" : "상관";
    if ((de + 2) % 5 === oe) return samePol ? "편재" : "정재";
    if ((de + 3) % 5 === oe) return samePol ? "편관" : "정관";
    return samePol ? "편인" : "정인";
  }

  /* ---------- 사주 계산 ---------- */
  function computeSaju(input) {
    var sy, sm, sd, lunarInfoOut = null;
    if (input.calendar === "lunar") {
      var s = lunarToSolar(input.year, input.month, input.day);
      sy = s.y; sm = s.m; sd = s.d;
      lunarInfoOut = { y: input.year, m: input.month, d: input.day, isLeapMonth: leapMonth(input.year) === input.month };
    } else {
      sy = input.year; sm = input.month; sd = input.day;
    }

    var hb = input.hourBranch, timeKnown = hb >= 0;
    /* 시진 대표 시각(KST): 자시 23:30, 축시 02:00, 인시 04:00 … 해시 22:00 / 모름이면 정오 */
    var repHour = !timeKnown ? 12 : (hb === 0 ? 23 : (hb === 1 ? 2 : hb * 2));
    var repMin = (!timeKnown) ? 0 : (hb === 0 ? 30 : 0);
    var kst = Date.UTC(sy, sm - 1, sd, repHour, repMin); /* KST 벽시계 기준 ms */

    /* 년주: 입춘 절입 시각 기준 */
    var lichun = jeolTime(sy, 2);
    var sajuYear = sy;
    if (lichun != null && kst < kstMs(lichun)) sajuYear = sy - 1;
    var yearStem = ((sajuYear - 4) % 10 + 10) % 10;
    var yearBranch = ((sajuYear - 4) % 12 + 12) % 12;

    /* 월주: 절입 시각 기준 */
    var terms = [], yi, mi, jt, cur = null;
    for (yi = sy - 1; yi <= sy; yi++) {
      for (mi = 1; mi <= 12; mi++) {
        jt = jeolTime(yi, mi);
        if (jt != null) terms.push({ y: yi, m: mi, t: kstMs(jt) });
      }
    }
    terms.sort(function (a, b) { return a.t - b.t; });
    for (var ti = 0; ti < terms.length; ti++) {
      if (terms[ti].t <= kst) cur = terms[ti];
    }
    if (!cur) cur = terms[0];
    var monthBranch = cur.m % 12;
    var firstMonthStem = ((yearStem % 5) * 2 + 2) % 10; /* 寅월 천간 */
    var monthStem = (firstMonthStem + ((monthBranch - 2 + 12) % 12)) % 10;

    /* 일주: 자시(23:00~00:59)는 23시 이후를 다음 날 일주로 계산 */
    var dayOffset = (timeKnown && hb === 0) ? 1 : 0;
    var dayIndex = ((Date.UTC(sy, sm - 1, sd) / 86400000 + 25567 + 10 + dayOffset) % 60 + 60) % 60;
    var dayStem = dayIndex % 10, dayBranch = dayIndex % 12;

    /* 시주 */
    var hourStem = null, hourBranch = null;
    if (timeKnown) {
      hourBranch = hb;
      hourStem = ((dayStem % 5) * 2 + hb) % 10;
    }

    /* 오행 개수 (천간 4 + 지지 4, 각 글자의 본기 오행) */
    var cnt = [0, 0, 0, 0, 0];
    var st = [yearStem, monthStem, dayStem, hourStem];
    var br = [yearBranch, monthBranch, dayBranch, hourBranch];
    st.forEach(function (v) { if (v != null) cnt[STEM_EL[v]]++; });
    br.forEach(function (v) { if (v != null) cnt[BRANCH_EL[v]]++; });

    /* 절입일 근접 안내 (대표 시각 기준 ±18시간) */
    var nearTerm = false;
    terms.forEach(function (t) { if (Math.abs(t.t - kst) < 18 * 3600000) nearTerm = true; });

    return {
      solar: { y: sy, m: sm, d: sd },
      lunar: lunarInfoOut || solarToLunar(sy, sm, sd),
      lunarInput: input.calendar === "lunar",
      input: input,
      timeKnown: timeKnown,
      pillars: {
        year: { stem: yearStem, branch: yearBranch },
        month: { stem: monthStem, branch: monthBranch },
        day: { stem: dayStem, branch: dayBranch },
        hour: timeKnown ? { stem: hourStem, branch: hourBranch } : null
      },
      counts: cnt,
      nearTerm: nearTerm,
      lichun: lichun
    };
  }

  /* ---------- 2027 세운 분석 ---------- */
  function analyze(r) {
    var p = r.pillars, ds = p.day.stem;
    var stemChar = STEMS[ds];
    var prof = window.SAJU_DATA.stems[stemChar];
    var dayEl = STEM_EL[ds];
    var total = r.counts.reduce(function (a, b) { return a + b; }, 0) || 1;
    var support = r.counts[dayEl] + r.counts[(dayEl + 4) % 5];
    var strong = support / total >= 0.5;
    /* 개운 오행: 신강이면 설기·재성·관성 중 가장 약한 오행, 신약이면 비겁·인성 중 가장 약한 오행 */
    var fav, i, best;
    if (strong) {
      var poolS = [(dayEl + 1) % 5, (dayEl + 2) % 5, (dayEl + 3) % 5];
      best = poolS[0];
      for (i = 1; i < poolS.length; i++) if (r.counts[poolS[i]] < r.counts[best]) best = poolS[i];
      fav = best;
    } else {
      var inEl = (dayEl + 4) % 5;
      fav = r.counts[inEl] <= r.counts[dayEl] ? inEl : dayEl;
    }
    /* 조심할 오행: 사주에서 가장 많은 오행(개운 오행 제외) */
    var avoid = -1;
    for (i = 0; i < 5; i++) {
      if (i === fav) continue;
      if (avoid === -1 || r.counts[i] > r.counts[avoid]) avoid = i;
    }
    var strongest = 0, weakest = 0;
    for (i = 1; i < 5; i++) {
      if (r.counts[i] > r.counts[strongest]) strongest = i;
      if (r.counts[i] < r.counts[weakest]) weakest = i;
    }

    var gods = {
      year: { stem: tenGod(ds, p.year.stem), branch: tenGod(ds, BRANCH_MAIN[p.year.branch]) },
      month: { stem: tenGod(ds, p.month.stem), branch: tenGod(ds, BRANCH_MAIN[p.month.branch]) },
      day: { stem: tenGod(ds, ds), branch: tenGod(ds, BRANCH_MAIN[p.day.branch]) },
      hour: p.hour ? { stem: tenGod(ds, p.hour.stem), branch: tenGod(ds, BRANCH_MAIN[p.hour.branch]) } : null,
      y2027: { stem: tenGod(ds, 3), branch: tenGod(ds, 5) } /* 丁(3) · 未 본기 己(5) */
    };
    return {
      stemChar: stemChar, prof: prof, dayEl: dayEl, strong: strong,
      support: support, total: total,
      fav: fav, favEl: ELEMS[fav], avoid: avoid, avoidEl: ELEMS[avoid],
      strongestEl: ELEMS[strongest], weakestEl: ELEMS[weakest],
      gods: gods
    };
  }

  /* ---------- DOM helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function fmtDate(y, m, d) { return y + "." + pad2(m) + "." + pad2(d); }

  var API = null;
  var form = { calendar: "solar", gender: "m" };
  var state = { result: null, analysis: null };

  /* ---------- 입력 폼 ---------- */
  function populateSelects() {
    var ySel = $("#syYear"), mSel = $("#syMonth"), dSel = $("#syDay"), hSel = $("#syHour");
    if (!ySel || !mSel || !dSel || !hSel) return;
    var yh = '<option value="">출생 연도</option>', i;
    for (i = 2026; i >= 1930; i--) yh += '<option value="' + i + '">' + i + "년</option>";
    ySel.innerHTML = yh;
    var mh = '<option value="">월</option>';
    for (i = 1; i <= 12; i++) mh += '<option value="' + i + '">' + i + "월</option>";
    mSel.innerHTML = mh;
    dSel.innerHTML = '<option value="">일</option>';
    var hh = '<option value="-1">모름 · 시간을 모르겠어요</option>';
    for (i = 0; i < 12; i++) hh += '<option value="' + i + '">' + HOUR_NAMES[i] + " " + HOUR_HAN[i] + " (" + HOUR_RANGE[i] + ")</option>";
    hSel.innerHTML = hh;
  }
  function refreshDays() {
    var ySel = $("#syYear"), mSel = $("#syMonth"), dSel = $("#syDay");
    if (!dSel) return;
    var y = parseInt(ySel.value, 10), m = parseInt(mSel.value, 10);
    var max = 31;
    if (m) {
      if (form.calendar === "lunar" && y) max = lunarMonthDays(y, m);
      else if (y) max = solarMonthDays(y, m);
      else max = solarMonthDays(2024, m);
    }
    var keep = dSel.value;
    var h = '<option value="">일</option>';
    for (var d = 1; d <= max; d++) h += '<option value="' + d + '">' + d + "일</option>";
    dSel.innerHTML = h;
    if (keep && parseInt(keep, 10) <= max) dSel.value = keep;
  }
  function bindForm() {
    var ySel = $("#syYear"), mSel = $("#syMonth"), dSel = $("#syDay");
    if (ySel) ySel.addEventListener("change", refreshDays);
    if (mSel) mSel.addEventListener("change", refreshDays);

    $all("#calSeg .seg-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        form.calendar = b.getAttribute("data-cal");
        $all("#calSeg .seg-btn").forEach(function (x) {
          var on = x === b;
          x.classList.toggle("is-active", on);
          x.setAttribute("aria-pressed", on ? "true" : "false");
        });
        refreshDays();
      });
    });
    $all("#genderSeg .seg-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        form.gender = b.getAttribute("data-gender");
        $all("#genderSeg .seg-btn").forEach(function (x) {
          var on = x === b;
          x.classList.toggle("is-active", on);
          x.setAttribute("aria-pressed", on ? "true" : "false");
        });
      });
    });

    var go = $("#sajuGoBtn");
    if (go) go.addEventListener("click", submit);
  }

  function submit() {
    var y = parseInt(($("#syYear") || {}).value, 10);
    var m = parseInt(($("#syMonth") || {}).value, 10);
    var d = parseInt(($("#syDay") || {}).value, 10);
    var hSel = $("#syHour");
    var h = hSel ? parseInt(hSel.value, 10) : -1;
    if (!y || !m || !d) {
      if (API && API.toast) API.toast("생년월일을 모두 선택해 주세요.");
      return;
    }
    var maxD = form.calendar === "lunar" ? lunarMonthDays(y, m) : solarMonthDays(y, m);
    if (d > maxD) {
      if (API && API.toast) API.toast((form.calendar === "lunar" ? "음력 " : "") + m + "월은 " + maxD + "일까지 있어요.");
      return;
    }
    var input = { year: y, month: m, day: d, calendar: form.calendar, hourBranch: isNaN(h) ? -1 : h, gender: form.gender };
    var res = computeSaju(input);
    var ana = analyze(res);
    state.result = res;
    state.analysis = ana;
    if (API && API.buzz) API.buzz(8);
    if (API && API.goTo) API.goTo("saju", 1);
  }

  /* ---------- 결과 렌더 ---------- */
  function pillarCell(label, pillar, gods, highlight) {
    if (!pillar) {
      return '<div class="pillar is-unknown' + (highlight ? " is-day" : "") + '">' +
        '<span class="p-label">' + label + '</span>' +
        '<span class="p-god">-</span>' +
        '<span class="p-han p-empty">?</span>' +
        '<span class="p-han p-empty">?</span>' +
        '<span class="p-god">모름</span></div>';
    }
    var sEl = ELEMS[STEM_EL[pillar.stem]], bEl = ELEMS[BRANCH_EL[pillar.branch]];
    return '<div class="pillar' + (highlight ? " is-day" : "") + '">' +
      '<span class="p-label">' + label + '</span>' +
      '<span class="p-god">' + esc(gods.stem) + '</span>' +
      '<span class="p-han el-' + esc(sEl) + '">' + STEMS[pillar.stem] + '</span>' +
      '<span class="p-han el-' + esc(bEl) + '">' + BRANCHES[pillar.branch] + '</span>' +
      '<span class="p-god">' + esc(gods.branch) + '</span></div>';
  }

  function buildShareText() {
    if (!state.result || !state.analysis) return "";
    var r = state.result, a = state.analysis, p = r.pillars, y = a.prof.y2027;
    var lines = [];
    lines.push("🎄 2027 정미년 사주풀이 — " + a.stemChar + a.prof.name + " 일간");
    lines.push("양력 " + fmtDate(r.solar.y, r.solar.m, r.solar.d) + " · " +
      (r.input.calendar === "lunar" ? "음력 " + r.input.year + "." + pad2(r.input.month) + "." + pad2(r.input.day) + " 입력 · " : "") +
      (r.timeKnown ? HOUR_NAMES[r.input.hourBranch] + "(" + HOUR_HAN[r.input.hourBranch] + ")" : "시간 모름") + " · " + (r.input.gender === "m" ? "남성" : "여성"));
    lines.push("");
    lines.push("사주 명식: 년주 " + STEMS[p.year.stem] + BRANCHES[p.year.branch] +
      " / 월주 " + STEMS[p.month.stem] + BRANCHES[p.month.branch] +
      " / 일주 " + STEMS[p.day.stem] + BRANCHES[p.day.branch] +
      " / 시주 " + (p.hour ? STEMS[p.hour.stem] + BRANCHES[p.hour.branch] : "모름"));
    lines.push("오행: " + ELEMS.map(function (e, i) { return e + " " + r.counts[i]; }).join(" · ") + " (" + (a.strong ? "신강" : "신약") + ")");
    lines.push("일간: " + a.stemChar + " · " + a.prof.name + " (" + a.prof.tree + ")");
    lines.push("2027 정미년: 천간 丁 " + a.gods.y2027.stem + " · 지지 未 " + a.gods.y2027.branch);
    lines.push("");
    lines.push("한 줄 요약: " + y.sum);
    lines.push("");
    lines.push("[2027 총운] " + y.general);
    lines.push("");
    lines.push("[재물운] " + y.money);
    lines.push("");
    lines.push("[직장·사업운] " + y.work);
    lines.push("");
    lines.push("[애정·인간관계] " + y.love);
    lines.push("");
    lines.push("[건강·주의할 계절] " + y.health);
    lines.push("");
    lines.push("[개운 오행] " + a.favEl + " — " + window.SAJU_DATA.elements[a.favEl].color + " / " + window.SAJU_DATA.elements[a.favEl].dir + " / " + window.SAJU_DATA.elements[a.favEl].item);
    lines.push("");
    lines.push("[2027 맞춤 조언] " + y.advice + " " + (a.strong ? a.prof.strong : a.prof.weak));
    lines.push("");
    lines.push("무료로 내 2027 사주 보기 → https://posisth-star.github.io/tarot-2027/");
    return lines.join("\n");
  }

  function render() {
    var box = $("#sajuBody");
    if (!box || !state.result || !state.analysis) return;
    var r = state.result, a = state.analysis, p = r.pillars;
    var D = window.SAJU_DATA;
    var y = a.prof.y2027;
    var el = D.elements[a.favEl];
    var avoidEl = D.elements[a.avoidEl];
    var hb = r.input.hourBranch;
    var meta = (r.input.gender === "m" ? "남성" : "여성") + " · 양력 " + fmtDate(r.solar.y, r.solar.m, r.solar.d) +
      (r.lunarInput ? " (음력 입력)" : " · 음력 " + r.lunar.y + "." + pad2(r.lunar.m) + "." + pad2(r.lunar.d) + (r.lunar.isLeap ? " 윤달" : "")) +
      " · " + (r.timeKnown ? HOUR_NAMES[hb] + " " + HOUR_HAN[hb] : "시간 모름");

    var html = "";
    html += '<div class="saju-head">';
    html += '<p class="eyebrow">STEP 2 · SAJU READING</p>';
    html += '<h2 class="saju-title">2027 정미년 사주풀이</h2>';
    html += '<p class="saju-meta">' + esc(meta) + '</p>';
    html += "</div>";

    /* 일간 카드 */
    html += '<section class="rsec saju-daymaster">';
    html += '<div class="dm-top"><span class="dm-badge">일간</span><span class="dm-han el-text-' + esc(a.prof.el) + '">' + a.stemChar + '</span>' +
      '<div class="dm-name"><b>' + esc(a.prof.name) + '</b><small>' + esc(a.prof.tree) + ' · ' + esc(a.prof.el) + '의 기운</small></div></div>';
    html += '<div class="kw dm-kw">' + a.prof.kw.map(function (k) { return "<span>" + esc(k) + "</span>"; }).join("") + "</div>";
    html += '<p class="rtext dm-persona">' + esc(a.prof.persona) + "</p>";
    html += "</section>";

    /* 사주 명식 */
    html += '<section class="rsec">';
    html += '<h3 class="sect-title"><span class="snum">01</span>사주 명식 · 오행 균형</h3>';
    html += '<div class="pillars">';
    html += pillarCell("년주", p.year, a.gods.year, false);
    html += pillarCell("월주", p.month, a.gods.month, false);
    html += pillarCell("일주", p.day, a.gods.day, true);
    html += pillarCell("시주", p.hour, a.gods.hour || { stem: "-", branch: "-" }, false);
    html += "</div>";
    html += '<p class="saju-foot">천간·지지 위아래 글씨는 일간(' + a.stemChar + ') 기준 십성입니다. 일간은 일주 천간 ' + a.stemChar + '(' + a.prof.name + ')이며, 오행은 8글자(시간 모름 시 6글자) 본기 기준으로 셉니다.</p>';
    html += '<div class="ohaeng">';
    ELEMS.forEach(function (e, i) {
      var c = r.counts[i];
      var pct = Math.round(c / a.total * 100);
      var isFav = i === a.fav, isAvoid = i === a.avoid;
      html += '<div class="oh-row' + (isFav ? " is-fav" : "") + (isAvoid ? " is-avoid" : "") + '">' +
        '<span class="oh-name el-text-' + e + '">' + e + '</span>' +
        '<span class="oh-bar"><i style="width:' + Math.max(pct, 4) + '%"></i></span>' +
        '<span class="oh-num">' + c + '개' + (isFav ? ' <em>개운</em>' : (isAvoid ? ' <em class="avoid">과다</em>' : "")) + '</span></div>';
    });
    html += "</div>";
    html += '<p class="saju-foot">가장 강한 기운은 <b>' + a.strongestEl + '</b>, 가장 약한 기운은 <b>' + a.weakestEl + '</b>입니다. 일간을 돕는 기운이 ' + a.support + '/' + a.total + '로 <b>' + (a.strong ? "신강(身強)" : "신약(身弱)") + '</b>에 해당합니다.</p>';
    if (r.nearTerm) html += '<p class="saju-warn">※ 절입 시각 경계 부근(±18시간) 출생입니다. 태어난 시각이 정확하지 않다면 연주·월주가 달라질 수 있어요.</p>';
    if (r.lunarInput && r.lunar.isLeapMonth) html += '<p class="saju-warn">※ 입력하신 음력 ' + r.input.month + '월은 ' + r.input.year + '년에 윤달이 있는 달입니다. 평달 기준으로 변환했으니 윤달이라면 양력 날짜로 다시 확인해 주세요.</p>';
    html += "</section>";

    /* 2027 세운 */
    html += '<section class="rsec saju-un">';
    html += '<p class="eyebrow">2027 정미년 丁未 · 붉은 양의 해</p>';
    html += '<h3 class="saju-un-title">올해 내 일간과 만나는 기운</h3>';
    html += '<div class="un-chips">' +
      '<span class="un-chip"><small>천간 丁 정화</small><b>' + esc(a.gods.y2027.stem) + '</b><em>' + esc(D.tenGods[a.gods.y2027.stem]) + '</em></span>' +
      '<span class="un-chip"><small>지지 未 미토 (본기 己)</small><b>' + esc(a.gods.y2027.branch) + '</b><em>' + esc(D.tenGods[a.gods.y2027.branch]) + '</em></span>' +
      "</div>";
    html += '<p class="rsum">' + esc(y.sum) + '</p>';
    html += '<p class="saju-foot">2027 정미년은 천간 <b>정화(丁)</b>와 지지 <b>미토(未)</b>로 이루어진 <b>화·토</b>의 해입니다. 일간 ' + a.stemChar + '(' + esc(a.prof.name) + ') 기준으로 ' + esc(y.relation) + '의 작용이 일어납니다.</p>';
    html += "</section>";

    var secs = [
      ["02", "2027 총운", y.general + "\n\n" + (a.strong ? a.prof.strong : a.prof.weak)],
      ["03", "재물운", y.money],
      ["04", "직장·사업운", y.work],
      ["05", "애정·인간관계", y.love],
      ["06", "건강 · 주의할 계절", y.health + " 특히 " + a.avoidEl + " 기운이 " + r.counts[a.avoid] + "개로 많은 해라 " + avoidEl.season + "에 " + avoidEl.organ + " 컨디션을 조심하고, " + el.season + "에 개운 기운을 보충해 주세요."],
      ["07", "2027 맞춤 조언", y.advice]
    ];
    secs.forEach(function (s) {
      html += '<section class="rsec"><h3 class="sect-title"><span class="snum">' + s[0] + '</span>' + esc(s[1]) + '</h3>';
      s[2].split("\n\n").forEach(function (para) { html += '<p class="rtext">' + esc(para) + "</p>"; });
      html += "</section>";
    });

    /* 개운 오행 */
    html += '<section class="rsec rsec-lucky">';
    html += '<p class="eyebrow">LUCKY POINT · 개운 오행</p>';
    html += '<h3 class="saju-un-title">2027년을 돕는 개운 오행은 <span class="el-text-' + esc(a.favEl) + '">' + esc(a.favEl) + '(' + esc(el.han) + ')</span></h3>';
    html += '<div class="lucky-grid">';
    html += '<div><small>행운의 색</small><b><span class="swatch" style="background:' + esc(el.hex) + '"></span>' + esc(el.color) + '</b></div>';
    html += '<div><small>행운의 방향</small><b>' + esc(el.dir) + '</b></div>';
    html += '<div><small>행운의 숫자</small><b>' + esc(el.nums) + '</b></div>';
    html += '<div class="wide"><small>행운의 아이템</small><b>' + esc(el.item) + '</b></div>';
    html += "</div>";
    html += '<p class="saju-foot">보충할 기운은 <b>' + esc(a.favEl) + '</b>, 조심할 기운은 <b>' + esc(a.avoidEl) + '</b>입니다. ' + esc(avoidEl.season) + '에는 무리한 일정을 피하고, ' + esc(el.item) + '처럼 ' + esc(a.favEl) + '의 기운을 닮은 소품과 색을 가까이해 보세요.</p>';
    html += "</section>";

    /* actions + CTA */
    html += '<div class="result-actions">';
    html += '<button class="btn btn-outline btn-sm" type="button" id="sajuCopyBtn">결과 복사하기</button>';
    if (navigator.share) html += '<button class="btn btn-outline btn-sm" type="button" id="sajuShareBtn">공유하기</button>';
    html += "</div>";
    html += '<div class="cta-mini">';
    html += '<p class="eyebrow">HOLIDAY GIFT · DEEPER READING</p>';
    html += "<h3>2027년을 더 깊이 알고 싶다면</h3>";
    html += '<div class="cta-list">';
    html += '<a class="cta-item" href="https://kmong.com/gig/926243" target="_blank" rel="noopener"><span class="cta-dot"></span><div><b>타로 78장 셀프 리딩 가이드</b><small>78장 정·역방향 해석 + 5가지 스프레드 · 41쪽 PDF · 크몽 15,000원</small></div><span class="cta-arrow">→</span></a>';
    html += '<a class="cta-item" href="https://kmong.com/gig/926165" target="_blank" rel="noopener"><span class="cta-dot"></span><div><b>2027 정미년 12띠 총람</b><small>12띠 총운·재물·직장·연애·건강 + 월별 흐름 · 42쪽 PDF · 크몽 12,000원</small></div><span class="cta-arrow">→</span></a>';
    html += "</div>";
    html += '<a class="btn btn-gold btn-sm" href="https://kmong.com/@푸른연예인8381" target="_blank" rel="noopener">국내 · 크몽에서 바로 구매</a>';
    html += '<a class="btn btn-outline btn-sm" href="https://posisthuser.gumroad.com" target="_blank" rel="noopener">해외 · 즉시 다운로드 (Gumroad · $9)</a>';
    html += "</div>";

    html += '<p class="saju-disclaimer">※ 절기(입춘·절입 시각) 기준 만세력으로 계산합니다. 자시(23:00~00:59) 출생은 23시 이후를 다음 날 일주로 보고, 음력은 평달 기준으로 변환합니다. 이 풀이는 재미로 즐기는 운세 콘텐츠이며 중요한 결정의 유일한 근거가 아닙니다.</p>';

    box.innerHTML = html;
    box.scrollTop = 0;

    var cb = $("#sajuCopyBtn");
    if (cb) cb.addEventListener("click", function () { if (API && API.copyText) API.copyText(buildShareText()); });
    var sb = $("#sajuShareBtn");
    if (sb) sb.addEventListener("click", function () {
      var text = buildShareText();
      if (navigator.share) navigator.share({ title: "2027 정미년 사주풀이", text: text, url: "https://posisth-star.github.io/tarot-2027/" }).catch(function () {});
    });
  }

  function init(api) {
    API = api || {};
    populateSelects();
    refreshDays();
    bindForm();
  }

  window.SAJU_UI = { init: init, render: render, compute: computeSaju, analyze: analyze };
})();

/* 크리스마스 특별 타로 · 2027 신년 운세 — 스텝형 앱 로직 (78장 풀 덱 · 부채꼴 뽑기 · 섹션형 리딩) */
(function () {
  "use strict";

  var TAROT = window.TAROT || [];
  var FIELDS = window.FIELDS || [];
  var ZODIAC = window.ZODIAC || [];
  var SITE_URL = "https://posisth-star.github.io/tarot-2027/";

  var FAN_SIZE = 23;     /* 한 화면에 펼쳐 보이는 카드 수 */
  var PAGE_SHIFT = 13;   /* 한 페이지 넘길 때 이동하는 카드 수 */
  var PAGES = Math.ceil(TAROT.length / PAGE_SHIFT) || 6;

  var SUIT_GLYPH = { wands: "u-wand", cups: "u-cup", swords: "u-sword", pentacles: "u-coin" };
  var COURT_GLYPH = { 11: "u-feather", 12: "u-helm", 13: "u-tiara", 14: "u-crown" };
  var SUIT_LABEL = { wands: "완즈", cups: "컵", swords: "소드", pentacles: "펜타클" };

  /* 타로 4단계: 홈 → 분야 → 카드 뽑기 → 결과 / 띠별 2단계: 태어난 해 → 결과 */
  var FLOWS = {
    tarot: ["s-home", "s-field", "s-pick", "s-result"],
    zodiac: ["s-zyear", "s-zresult"]
  };

  var state = {
    mode: "tarot",
    idx: 0,
    field: "general",
    pool: [],          /* 78장 전체 추첨 풀 (정·역방향 랜덤) */
    page: 0,
    fanSlots: [],      /* 현재 페이지에 펼쳐진 23장 */
    drawn: null,
    shuffling: false,
    shufToken: 0,
    pickToken: 0,
    flipToken: 0,
    fieldTimer: 0,
    suppressClickUntil: 0,
    zodiacIdx: -1
  };

  /* ---------- small utils ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(msg) {
    var t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }
  function buzz(ms) { if (navigator.vibrate) { try { navigator.vibrate(ms || 8); } catch (e) {} } }

  function hasJong(word) {
    var s = String(word);
    if (!s) return false;
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xac00 || c > 0xd7a3) return false;
    return (c - 0xac00) % 28 !== 0;
  }
  function fieldMeta(key) {
    for (var i = 0; i < FIELDS.length; i++) if (FIELDS[i].key === key) return FIELDS[i];
    return FIELDS[0] || { key: key, label: "2027 신년운", icon: "✧" };
  }
  function fieldLabel(key) { return fieldMeta(key).label || "2027 신년운"; }
  function orientWord(rev) { return rev ? "역방향" : "정방향"; }
  function oKey(rev) { return rev ? "rv" : "up"; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- 카드 아트 (메이저 22 심볼 + 마이너 56 핍 배치) ---------- */
  var PIP_LAYOUT = {
    1: { size: 70, pts: [[50, 50]] },
    2: { size: 36, pts: [[50, 28], [50, 72]] },
    3: { size: 34, pts: [[50, 22], [30, 66], [70, 66]] },
    4: { size: 34, pts: [[30, 30], [70, 30], [30, 70], [70, 70]] },
    5: { size: 32, pts: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]] },
    6: { size: 32, pts: [[30, 22], [70, 22], [30, 50], [70, 50], [30, 78], [70, 78]] },
    7: { size: 26, pts: [[25, 21], [50, 21], [75, 21], [25, 50], [75, 50], [25, 79], [75, 79]] },
    8: { size: 27, pts: [[32, 17], [68, 17], [32, 39], [68, 39], [32, 61], [68, 61], [32, 83], [68, 83]] },
    9: { size: 23, pts: [[22, 22], [50, 22], [78, 22], [22, 50], [50, 50], [78, 50], [22, 78], [50, 78], [78, 78]] },
    10: { size: 21, pts: [[16, 22], [38, 22], [62, 22], [84, 22], [38, 50], [62, 50], [16, 78], [38, 78], [62, 78], [84, 78]] }
  };

  function cardArt(card) {
    if (card.arcana === "major" && card.sym) {
      return '<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#' + card.sym + '"></use></svg>';
    }
    var glyph = SUIT_GLYPH[card.suit] || "u-coin";
    var r = card.rank;
    var out = '<svg viewBox="0 0 100 100" aria-hidden="true">';
    if (r >= 11) {
      var cg = COURT_GLYPH[r] || "u-feather";
      out += '<use href="#' + cg + '" x="56" y="0" width="30" height="30"></use>';
      out += '<use href="#' + glyph + '" x="26" y="30" width="48" height="48"></use>';
      out += '<path d="M22 86 H78" stroke-width="1.6" opacity=".7"></path>';
      out += '<circle cx="50" cy="91" r="2.2"></circle>';
    } else {
      var lay = PIP_LAYOUT[clamp(r, 1, 10)] || PIP_LAYOUT[1];
      var s = lay.size;
      lay.pts.forEach(function (p) {
        out += '<use href="#' + glyph + '" x="' + (p[0] - s / 2) + '" y="' + (p[1] - s / 2) + '" width="' + s + '" height="' + s + '"></use>';
      });
    }
    out += "</svg>";
    return out;
  }

  function cardRankLine(card) {
    if (card.arcana === "major") return "MAJOR ARCANA · " + card.num;
    return (SUIT_LABEL[card.suit] || "") + " · " + card.rankLabel;
  }

  /* ---------- 스텝 라우터 ---------- */
  function updateChrome() {
    var total = FLOWS[state.mode].length;
    var badge = $("#stepBadge");
    if (badge) badge.textContent = (state.idx + 1) + " / " + total;
    var back = $("#backBtn");
    var atRoot = state.mode === "tarot" && state.idx === 0;
    if (back) back.disabled = atRoot;
    var prog = $("#progress");
    if (prog) {
      if (prog.children.length !== total) {
        prog.innerHTML = "";
        for (var i = 0; i < total; i++) prog.appendChild(el("span", "pbar"));
      }
      for (var j = 0; j < prog.children.length; j++) {
        prog.children[j].className = "pbar" + (j < state.idx ? " is-done" : (j === state.idx ? " is-now" : ""));
      }
    }
  }

  function goTo(mode, idx, opts) {
    opts = opts || {};
    if (!FLOWS[mode]) return;
    idx = Math.max(0, Math.min(FLOWS[mode].length - 1, idx));
    var dir = opts.dir || ((mode === state.mode && idx < state.idx) ? "back" : "forward");
    state.mode = mode;
    state.idx = idx;
    state.pickToken++;
    state.flipToken++;
    clearTimeout(state.fieldTimer);

    var toId = FLOWS[mode][idx];
    updateChrome();

    var next = document.getElementById(toId);
    $all(".screen").forEach(function (s) {
      if (s === next) return;
      if (s.classList.contains("is-active")) {
        s.classList.remove("is-active", "is-back");
        s.classList.add(dir === "back" ? "is-right" : "is-left");
      }
      s.setAttribute("aria-hidden", "true");
      s.setAttribute("inert", "");
    });
    if (next) {
      next.classList.remove("is-left", "is-right");
      next.classList.add("is-active");
      next.classList.toggle("is-back", dir === "back");
      next.removeAttribute("aria-hidden");
      next.removeAttribute("inert");
      var b = next.querySelector(".body");
      if (b) b.scrollTop = 0;
    }
    onEnter(toId, opts);
  }

  function goBack() {
    if (state.mode === "tarot") {
      if (state.idx === 0) return;
      if (state.idx === 3) { goTo("tarot", 2, { dir: "back", keepDeck: true }); return; }
      goTo("tarot", state.idx - 1, { dir: "back" });
    } else {
      if (state.idx === 0) { goTo("tarot", 0, { dir: "back" }); return; }
      goTo("zodiac", state.idx - 1, { dir: "back" });
    }
  }

  function onEnter(screenId, opts) {
    if (screenId === "s-field") {
      syncFieldTiles();
    } else if (screenId === "s-pick") {
      if (opts && opts.keepDeck && state.pool.length) {
        var hint = $("#pickHint");
        renderFan(false);
        state.shuffling = false;
        if (hint) hint.innerHTML = "다른 카드를 눌러 다시 뽑을 수 있어요.";
      } else {
        buildDeck(true);
      }
    } else if (screenId === "s-result") {
      renderResult();
    } else if (screenId === "s-zresult") {
      renderZodiac(state.zodiacIdx);
    }
  }

  /* ---------- STEP 2 · 분야 선택 ---------- */
  function buildFieldList() {
    var wrap = $("#fieldList");
    if (!wrap) return;
    wrap.innerHTML = "";
    FIELDS.forEach(function (f) {
      var b = el("button", "field-tile" + (f.key === state.field ? " is-active" : ""));
      b.type = "button";
      b.setAttribute("data-field", f.key);
      b.setAttribute("aria-pressed", f.key === state.field ? "true" : "false");
      b.innerHTML = '<span class="fic" aria-hidden="true">' + esc(f.icon) + '</span>' +
        '<span class="ftxt"><b>' + esc(f.label) + '</b><small>' + esc(f.desc || "") + '</small></span>' +
        '<span class="far" aria-hidden="true">→</span>';
      b.addEventListener("click", function () { chooseField(f.key, true); });
      wrap.appendChild(b);
    });
  }
  function syncFieldTiles() {
    $all("#fieldList .field-tile").forEach(function (t) {
      var on = t.getAttribute("data-field") === state.field;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function chooseField(key, autoNext) {
    state.field = key;
    syncFieldTiles();
    buzz(6);
    clearTimeout(state.fieldTimer);
    if (autoNext) {
      state.fieldTimer = setTimeout(function () { goTo("tarot", 2); }, 260);
    }
  }

  /* ---------- STEP 3 · 78장 부채꼴 카드 덱 ---------- */
  function buildDots() {
    var dots = $("#deckDots");
    if (!dots) return;
    dots.innerHTML = "";
    for (var p = 0; p < PAGES; p++) dots.appendChild(el("span", "deck-dot" + (p === state.page ? " is-on" : "")));
  }
  function syncDeckMeta() {
    $all("#deckDots .deck-dot").forEach(function (d, i) { d.classList.toggle("is-on", i === state.page); });
    var pg = $("#deckPage");
    if (pg) pg.textContent = (state.page + 1) + " / " + PAGES;
  }

  function buildDeck(animate) {
    var fan = $("#deck");
    if (!fan) return;
    /* 실제 추첨 풀: 78장 전체를 섞고 각 카드의 정/역방향을 무작위로 정한다 */
    var order = shuffle(TAROT.map(function (_, i) { return i; }));
    state.pool = order.map(function (idx) {
      return { card: TAROT[idx], reversed: Math.random() < 0.5 };
    });
    state.page = 0;
    state.drawn = null;
    state.shuffling = !!animate;
    var token = ++state.shufToken;
    var hint = $("#pickHint");
    buildDots();
    renderFan(animate);
    if (animate) {
      if (hint) hint.textContent = "78장의 카드를 섞고 있습니다…";
      setTimeout(function () {
        if (token !== state.shufToken) return;
        state.shuffling = false;
        if (hint) hint.innerHTML = "78장 중 <b>마음이 가는 카드 한 장</b>을 눌러 주세요.";
      }, 860);
    } else if (hint) {
      hint.innerHTML = "78장 중 <b>마음이 가는 카드 한 장</b>을 눌러 주세요.";
    }
  }

  function renderFan(animate) {
    var fan = $("#deck");
    if (!fan) return;
    fan.innerHTML = "";
    fan.classList.remove("is-locked", "is-shuffling");
    fan.style.transform = "";
    var total = state.pool.length || TAROT.length;
    var start = (state.page * PAGE_SHIFT) % total;
    var n = Math.min(FAN_SIZE, total);
    state.fanSlots = [];
    var mid = (n - 1) / 2;
    for (var i = 0; i < n; i++) {
      var slot = state.pool[(start + i) % total];
      state.fanSlots.push(slot);
      var k = i - mid;
      var x = k * 10.2;
      var y = k * k * 0.5;
      var rot = k * 3.6;
      var b = el("button", "tcard");
      b.type = "button";
      b.setAttribute("data-i", String(i));
      b.setAttribute("aria-label", "카드 " + (start + i + 1) + "번째");
      b.style.setProperty("--x", x.toFixed(2) + "px");
      b.style.setProperty("--y", y.toFixed(2) + "px");
      b.style.setProperty("--r", rot.toFixed(2) + "deg");
      b.style.setProperty("--z", String(i + 1));
      b.style.setProperty("--d", (i * 14) + "ms");
      b.innerHTML =
        '<span class="inner">' +
        '<span class="face face-back"><span class="num"></span></span>' +
        '<span class="face face-front" aria-hidden="true">' +
        (slot.reversed ? '<span class="rev">역</span>' : "") +
        cardArt(slot.card) + '<span class="cn">' + esc(slot.card.name) + "</span></span>" +
        "</span>";
      (function (idx, btn, sl) {
        btn.addEventListener("click", function () { pick(idx, btn, sl); });
      })(i, b, slot);
      fan.appendChild(b);
    }
    syncDeckMeta();
    if (animate) {
      fan.classList.add("is-shuffling");
      setTimeout(function () { fan.classList.remove("is-shuffling"); }, 640);
    }
  }

  function shiftPage(dir) {
    if (state.shuffling) return;
    state.page = (state.page + dir + PAGES) % PAGES;
    state.drawn = null;
    renderFan(true);
    buzz(6);
  }

  function pick(i, btn, slot) {
    if (state.shuffling) return;
    if (performance.now() < state.suppressClickUntil) return;
    var fan = $("#deck");
    if (fan && fan.classList.contains("is-locked")) return;
    if (!slot || btn.classList.contains("picked")) return;
    state.drawn = slot;
    $all("#deck .tcard").forEach(function (c) { c.classList.remove("picked"); });
    btn.classList.add("picked");
    if (fan) fan.classList.add("is-locked");
    var hint = $("#pickHint");
    if (hint) hint.textContent = "카드를 뒤집는 중…";
    buzz(12);
    var token = ++state.pickToken;
    setTimeout(function () {
      if (token !== state.pickToken) return;
      goTo("tarot", 3);
    }, 460);
  }

  /* ---------- STEP 4 · 섹션형 결과 리딩 ---------- */
  function buildShareText() {
    var d = state.drawn;
    if (!d) return "";
    var o = d.card[oKey(d.reversed)];
    var fLabel = fieldLabel(state.field);
    var lines = [];
    lines.push("🎄 크리스마스 특별 타로 — 2027 정미년 " + fLabel + " 한 장 리딩");
    lines.push("");
    lines.push("✦ " + d.card.name + " (" + orientWord(d.reversed) + ") · " + d.card.group);
    lines.push("한 줄 요약: " + o.sum);
    lines.push("키워드: " + o.kw.join(" · "));
    lines.push("");
    lines.push("[이 카드가 전하는 전체 메시지]");
    lines.push("상징 — " + o.sym);
    lines.push(o.text);
    lines.push("");
    lines.push("[" + fLabel + " 맞춤 상세 풀이]");
    lines.push(o[state.field] || o.general);
    lines.push("");
    lines.push("[지금 당장 챙길 행동 조언]");
    lines.push(o.adv);
    lines.push("");
    lines.push("[조심할 점]");
    lines.push(o.cau);
    lines.push("");
    lines.push("🍀 행운 포인트 — 색 " + d.card.lucky.color + " · 숫자 " + d.card.lucky.number + " · 아이템 " + d.card.lucky.item);
    lines.push("");
    lines.push("무료로 내 카드 뽑아보기 → " + SITE_URL);
    return lines.join("\n");
  }

  function renderResult() {
    var box = $("#resultBody");
    var d = state.drawn;
    if (!box || !d) return;
    var o = d.card[oKey(d.reversed)];
    var fm = fieldMeta(state.field);
    var fLabel = fm.label || "2027 신년운";
    var lk = d.card.lucky || { color: "", hex: "#e8c06a", number: 7, item: "" };
    var token = ++state.flipToken;

    var html = "";
    html += '<div class="reading-head">';
    html += '<p class="eyebrow">YOUR CHRISTMAS READING</p>';
    html += '<div class="flip-stage"><div class="flip-card" id="flipCard" role="img" aria-label="' +
      esc(d.card.name) + " " + orientWord(d.reversed) + '">';
    html += '<div class="flip-inner">';
    html += '<div class="flip-face flip-back" aria-hidden="true"></div>';
    html += '<div class="flip-face flip-front' + (d.reversed ? " is-rev" : "") + '" aria-hidden="true">' +
      (d.reversed ? '<span class="rev-badge">역방향</span>' : "") +
      '<span class="card-rank">' + esc(cardRankLine(d.card)) + "</span>" +
      '<span class="card-emblem">' + cardArt(d.card) + "</span>" +
      '<span class="fname' + (d.card.name.length > 5 ? " long" : "") + '">' + esc(d.card.name) + "</span></div>";
    html += "</div></div></div>";
    html += '<div class="rname"><h2>' + esc(d.card.name) + '</h2><span class="ren">' + esc(d.card.en) + " · " + orientWord(d.reversed) + "</span></div>";
    html += '<div class="rfield-wrap"><span class="rfield">' + esc(fm.icon || "✦") + " " + esc(fLabel) + " 리딩</span>" +
      '<span class="rgroup">' + esc(d.card.group) + " · " + esc(d.card.groupEn) + "</span></div>";
    html += "</div>";

    html += '<div class="reading">';
    html += '<section class="rsec rsec-summary">';
    html += '<p class="eyebrow">01 · TODAY\'S ONE LINE</p>';
    html += '<p class="rsum">' + esc(o.sum) + "</p>";
    html += '<div class="kw">' + o.kw.map(function (k) { return "<span>" + esc(k) + "</span>"; }).join("") + "</div>";
    html += "</section>";

    html += '<section class="rsec">';
    html += '<h3 class="sect-title"><span class="snum">02</span>이 카드가 전하는 전체 메시지</h3>';
    html += '<p class="rsym"><b>상징 ·</b>' + esc(o.sym) + "</p>";
    html += '<p class="rtext">' + esc(o.text) + "</p>";
    html += "</section>";

    html += '<section class="rsec rsec-field">';
    html += '<h3 class="sect-title"><span class="snum">03</span>' + esc(fLabel) + " 맞춤 상세 풀이</h3>";
    html += '<p class="lens">' + esc(o[state.field] || o.general) + "</p>";
    html += "</section>";

    html += '<section class="rsec rsec-act">';
    html += '<h3 class="sect-title"><span class="snum">04</span>지금 당장 챙길 행동 조언</h3>';
    html += '<p class="rtext">' + esc(o.adv) + "</p>";
    html += "</section>";

    html += '<section class="rsec rsec-cau">';
    html += '<h3 class="sect-title"><span class="snum">05</span>조심할 점</h3>';
    html += '<p class="rtext">' + esc(o.cau) + "</p>";
    html += "</section>";

    html += '<section class="rsec rsec-lucky">';
    html += '<p class="eyebrow">LUCKY POINT · 행운 포인트</p>';
    html += '<div class="lucky-grid">';
    html += '<div><small>행운의 색</small><b><span class="swatch" style="background:' + esc(lk.hex) + '"></span>' + esc(lk.color) + "</b></div>";
    html += "<div><small>행운의 숫자</small><b>" + esc(lk.number) + "</b></div>";
    html += '<div class="wide"><small>행운의 아이템</small><b>' + esc(lk.item) + "</b></div>";
    html += "</div></section>";

    html += '<div class="result-actions">';
    html += '<button class="btn btn-outline btn-sm" type="button" id="copyBtn">결과 복사하기</button>';
    if (navigator.share) html += '<button class="btn btn-outline btn-sm" type="button" id="shareBtn">공유하기</button>';
    html += "</div>";
    html += '<div class="cta-mini">';
    html += '<p class="eyebrow">HOLIDAY GIFT · DEEPER READING</p>';
    html += "<h3>카드 한 장으로 부족하다면</h3>";
    html += '<div class="cta-list">';
    html += '<a class="cta-item" href="https://kmong.com/gig/926243" target="_blank" rel="noopener"><span class="cta-dot"></span><div><b>타로 78장 셀프 리딩 가이드</b><small>78장 정·역방향 해석 + 5가지 스프레드 · 41쪽 PDF · 크몽 15,000원</small></div><span class="cta-arrow">→</span></a>';
    html += '<a class="cta-item" href="https://kmong.com/gig/926165" target="_blank" rel="noopener"><span class="cta-dot"></span><div><b>2027 정미년 12띠 총람</b><small>12띠 총운·재물·직장·연애·건강 + 월별 흐름 · 42쪽 PDF · 크몽 12,000원</small></div><span class="cta-arrow">→</span></a>';
    html += "</div>";
    html += '<a class="btn btn-gold btn-sm" href="https://kmong.com/@푸른연예인8381" target="_blank" rel="noopener">국내 · 크몽에서 바로 구매</a>';
    html += '<a class="btn btn-outline btn-sm" href="https://posisthuser.gumroad.com" target="_blank" rel="noopener">해외 · 즉시 다운로드 (Gumroad · $9)</a>';
    html += '<p class="cta-note">PDF 전자책 · 크몽 결제 후 즉시 다운로드 · 해외 결제는 Gumroad</p>';
    html += "</div>";
    html += "</div>";

    box.innerHTML = html;
    box.classList.remove("is-lit");
    box.scrollTop = 0;

    var copy = $("#copyBtn");
    if (copy) copy.addEventListener("click", function () { copyText(buildShareText()); });
    var share = $("#shareBtn");
    if (share) share.addEventListener("click", shareResult);

    var card = $("#flipCard");
    setTimeout(function () {
      if (token !== state.flipToken) return;
      if (card) card.classList.add("is-open");
      buzz(8);
      setTimeout(function () {
        if (token !== state.flipToken) return;
        box.classList.add("is-lit");
      }, 480);
    }, 340);
  }

  /* ---------- copy / share ---------- */
  function copyText(text) {
    var done = function () { toast("복사했어요. 붙여 넣어 공유해 보세요."); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }
  function fallbackCopy(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); }
    catch (e) { toast("복사가 막혔어요. 길게 눌러 선택해 주세요."); }
    document.body.removeChild(ta);
  }
  function shareResult() {
    var text = buildShareText();
    if (navigator.share) {
      navigator.share({ title: "크리스마스 특별 타로 · 2027 신년 운세", text: text, url: SITE_URL }).catch(function () {});
    } else {
      copyText(text);
    }
  }

  /* ---------- 12띠 운세 ---------- */
  function zodiacIndexForYear(y) {
    return ((y - 4) % 12 + 12) % 12;
  }

  function buildZodiacGrid() {
    var wrap = $("#zodiacGrid");
    if (!wrap) return;
    wrap.innerHTML = "";
    ZODIAC.forEach(function (z, i) {
      var b = el("button", "zbtn", esc(z.name));
      b.type = "button";
      b.setAttribute("data-z", String(i));
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () { buzz(6); openZodiac(i); });
      wrap.appendChild(b);
    });
  }
  function syncZodiacTiles() {
    $all("#zodiacGrid .zbtn").forEach(function (c, i) {
      var on = i === state.zodiacIdx;
      c.classList.toggle("is-active", on);
      c.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function openZodiac(i) {
    if (!ZODIAC[i]) return;
    state.zodiacIdx = i;
    syncZodiacTiles();
    goTo("zodiac", 1);
  }

  function zodiacShareText(z) {
    return [
      "🎄 2027 정미년 " + z.name + " 운세",
      "키워드: " + z.kw.join(" · "),
      z.summary,
      "💰 재물 — " + z.money,
      "♡ 연애 — " + z.love,
      "⌘ 직장 — " + z.work,
      "행운의 색 " + z.color + " · 숫자 " + z.number,
      "",
      "무료로 내 띠 운세 보기 → " + SITE_URL
    ].join("\n");
  }

  function renderZodiac(i) {
    var z = ZODIAC[i];
    var box = $("#zodiacBody");
    if (!z || !box) return;
    var html = "";
    html += '<div class="zhead">';
    html += '<p class="eyebrow">STEP 2 · ZODIAC READING</p>';
    html += '<div class="sign">2027 · 정미년 · 붉은 양의 해</div>';
    html += "<h2>" + esc(z.name) + " 2027 운세</h2>";
    html += '<div class="years">' + esc(z.years) + "년생</div>";
    html += "</div>";
    html += '<div class="kw">' + z.kw.map(function (k) { return "<span>" + esc(k) + "</span>"; }).join("") + "</div>";
    html += '<div class="zsummary">' + esc(z.summary) + "</div>";
    html += '<div class="zpoints">';
    html += '<div class="zpoint"><h4><span class="ic">◈</span>재물운</h4><p>' + esc(z.money) + "</p></div>";
    html += '<div class="zpoint"><h4><span class="ic">♡</span>연애·인간관계</h4><p>' + esc(z.love) + "</p></div>";
    html += '<div class="zpoint"><h4><span class="ic">⌘</span>직장·일</h4><p>' + esc(z.work) + "</p></div>";
    html += "</div>";
    html += '<div class="zluck">';
    html += '<div><small>LUCKY COLOR</small><b><span class="swatch" style="background:' + esc(z.hex) + '"></span>' + esc(z.color) + "</b></div>";
    html += '<div><small>LUCKY NUMBER</small><b>' + esc(z.number) + "</b></div>";
    html += "</div>";
    html += '<div class="advice-box"><p class="eyebrow">ONE LINE ADVICE</p><p>' + esc(z.advice) + "</p></div>";
    html += '<div class="result-actions">';
    html += '<button class="btn btn-outline btn-sm" type="button" id="zCopy">내 띠 운세 복사하기</button>';
    if (navigator.share) html += '<button class="btn btn-outline btn-sm" type="button" id="zShare">공유하기</button>';
    html += "</div>";
    html += '<div class="cta-mini">';
    html += '<p class="eyebrow">HOLIDAY GIFT</p>';
    html += "<h3>2027 정미년, 띠별 총람으로 더 자세히</h3>";
    html += '<div class="cta-list">';
    html += '<a class="cta-item" href="https://kmong.com/gig/926165" target="_blank" rel="noopener"><span class="cta-dot"></span><div><b>2027 정미년 12띠 총람</b><small>12띠별 총운·재물·직장·연애·건강 + 월별 흐름 · 42쪽 PDF · 크몽 12,000원</small></div><span class="cta-arrow">→</span></a>';
    html += '<a class="cta-item" href="https://kmong.com/gig/926243" target="_blank" rel="noopener"><span class="cta-dot"></span><div><b>타로 78장 셀프 리딩 가이드</b><small>78장 정·역방향 해석 + 5가지 스프레드 · 41쪽 PDF · 크몽 15,000원</small></div><span class="cta-arrow">→</span></a>';
    html += "</div>";
    html += '<a class="btn btn-gold btn-sm" href="https://kmong.com/@푸른연예인8381" target="_blank" rel="noopener">국내 · 크몽에서 바로 구매</a>';
    html += '<a class="btn btn-outline btn-sm" href="https://posisthuser.gumroad.com" target="_blank" rel="noopener">해외 · 즉시 다운로드 (Gumroad · $9)</a>';
    html += "</div>";
    box.innerHTML = html;
    box.scrollTop = 0;

    var c = $("#zCopy");
    if (c) c.addEventListener("click", function () { copyText(zodiacShareText(z)); });
    var s = $("#zShare");
    if (s) s.addEventListener("click", function () {
      navigator.share({ title: "2027 " + z.name + " 운세", text: zodiacShareText(z), url: SITE_URL }).catch(function () {});
    });
  }

  function bindYear() {
    var input = $("#birthYear");
    var btn = $("#yearBtn");
    if (!input || !btn) return;
    function run() {
      var v = parseInt(String(input.value).replace(/[^0-9]/g, ""), 10);
      if (!v || v < 1900 || v > 2027) {
        toast("출생연도를 4자리로 입력해 주세요 (1900~2027)");
        input.focus();
        return;
      }
      var idx = zodiacIndexForYear(v);
      var note = $("#yearNote");
      if (note) note.textContent = v + "년생은 " + ZODIAC[idx].name + "입니다.";
      openZodiac(idx);
    }
    btn.addEventListener("click", run);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); run(); } });
    input.addEventListener("input", function () {
      if (input.value.length > 4) input.value = input.value.slice(0, 4);
    });
  }

  /* ---------- 부채꼴 덱 스와이프 / 키보드 / 화살표 ---------- */
  function bindFanControls() {
    var wrap = $("#fanWrap");
    var fan = $("#deck");
    if (!wrap || !fan) return;

    var drag = { active: false, x0: 0, dx: 0, moved: false };
    wrap.addEventListener("pointerdown", function (e) {
      if (state.shuffling || fan.classList.contains("is-locked")) return;
      drag.active = true;
      drag.x0 = e.clientX;
      drag.dx = 0;
      drag.moved = false;
    });
    window.addEventListener("pointermove", function (e) {
      if (!drag.active) return;
      drag.dx = e.clientX - drag.x0;
      if (Math.abs(drag.dx) > 10) drag.moved = true;
      if (drag.moved) {
        fan.style.transform = "translateX(" + clamp(drag.dx * 0.22, -28, 28).toFixed(1) + "px) rotate(" + (drag.dx * 0.012).toFixed(2) + "deg)";
      }
    });
    function endDrag() {
      if (!drag.active) return;
      drag.active = false;
      fan.style.transform = "";
      if (Math.abs(drag.dx) > 42) {
        state.suppressClickUntil = performance.now() + 180;
        shiftPage(drag.dx < 0 ? 1 : -1);
      }
      drag.dx = 0;
    }
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);

    var prev = $("#fanPrev");
    var next = $("#fanNext");
    if (prev) prev.addEventListener("click", function () { shiftPage(-1); });
    if (next) next.addEventListener("click", function () { shiftPage(1); });
    window.addEventListener("keydown", function (e) {
      if (state.mode !== "tarot" || state.idx !== 2) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); shiftPage(-1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); shiftPage(1); }
    });
  }

  /* ---------- snow (가벼운 눈송이 캔버스) ---------- */
  function initSnow() {
    var cv = document.getElementById("snow");
    var host = document.getElementById("app");
    if (!cv || !cv.getContext || !host) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var ctx = cv.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0, flakes = [], last = 0, raf = 0;

    function count() { return w < 520 ? 20 : 32; }
    function size() {
      w = host.clientWidth || 390;
      h = host.clientHeight || 700;
      cv.width = Math.max(1, Math.round(w * dpr));
      cv.height = Math.max(1, Math.round(h * dpr));
      cv.style.width = w + "px";
      cv.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function make() {
      flakes = [];
      for (var i = 0; i < count(); i++) {
        flakes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.7 + Math.random() * 2.0,
          vy: 0.16 + Math.random() * 0.42,
          sway: 0.3 + Math.random() * 0.8,
          ph: Math.random() * Math.PI * 2,
          a: 0.25 + Math.random() * 0.55,
          gold: Math.random() < 0.25
        });
      }
    }
    function frame(t) {
      raf = 0;
      if (document.hidden) return;
      var dt = Math.min(48, t - last || 16.67) / 16.67;
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * dt;
        f.ph += 0.008 * dt;
        if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
        var x = f.x + Math.sin(f.ph) * (5 + f.sway * 9);
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = f.gold ? "rgba(251,231,181," + f.a + ")" : "rgba(255,250,242," + f.a + ")";
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }
    function start() {
      if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
    }
    size();
    make();
    start();
    var rt = 0;
    function refresh() {
      clearTimeout(rt);
      rt = setTimeout(function () { size(); make(); }, 140);
    }
    window.addEventListener("resize", refresh);
    if (window.ResizeObserver) {
      try { new ResizeObserver(refresh).observe(host); } catch (e) {}
    }
    document.addEventListener("visibilitychange", function () { if (!document.hidden) start(); });
  }

  /* ---------- init ---------- */
  function init() {
    initSnow();
    buildFieldList();
    buildZodiacGrid();
    buildDots();
    bindYear();
    bindFanControls();
    updateChrome();

    var startBtn = $("#startBtn");
    if (startBtn) startBtn.addEventListener("click", function () { buzz(6); goTo("tarot", 1); });
    var zodiacEntry = $("#zodiacEntry");
    if (zodiacEntry) zodiacEntry.addEventListener("click", function () { buzz(6); goTo("zodiac", 0); });
    var backBtn = $("#backBtn");
    if (backBtn) backBtn.addEventListener("click", goBack);
    var toPick = $("#toPickBtn");
    if (toPick) toPick.addEventListener("click", function () { goTo("tarot", 2); });
    var reset = $("#resetDraw");
    if (reset) reset.addEventListener("click", function () {
      buildDeck(true);
      toast("78장의 카드를 다시 섞었어요.");
    });
    var again = $("#againBtn");
    if (again) again.addEventListener("click", function () { goTo("tarot", 1); });
    var zAgain = $("#zAgainBtn");
    if (zAgain) zAgain.addEventListener("click", function () { goTo("zodiac", 0, { dir: "back" }); });

    if (location.hash === "#zodiac") goTo("zodiac", 0);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

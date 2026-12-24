/* 크리스마스 특별 타로 · 2027 신년 운세 — 스텝형 앱 로직 */
(function () {
  "use strict";

  var TAROT = window.TAROT || [];
  var FIELDS = window.FIELDS || [];
  var ZODIAC = window.ZODIAC || [];
  var SITE_URL = "https://posisth-star.github.io/tarot-2027/";

  /* 타로 4단계: 홈 → 분야 → 카드 뽑기 → 결과 / 띠별 2단계: 태어난 해 → 결과 */
  var FLOWS = {
    tarot: ["s-home", "s-field", "s-pick", "s-result"],
    zodiac: ["s-zyear", "s-zresult"]
  };

  var state = {
    mode: "tarot",
    idx: 0,
    field: "general",
    deck: [],
    drawn: null,
    shuffling: false,
    shufToken: 0,
    pickToken: 0,
    flipToken: 0,
    fieldTimer: 0,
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
  function objParticle(word) { return hasJong(word) ? "을" : "를"; }
  function gwa(word) { return hasJong(word) ? "과" : "와"; }
  function fieldMeta(key) {
    for (var i = 0; i < FIELDS.length; i++) if (FIELDS[i].key === key) return FIELDS[i];
    return FIELDS[0] || { key: key, label: "2027 신년운", icon: "✧" };
  }
  function fieldLabel(key) { return fieldMeta(key).label || "2027 신년운"; }
  function orientWord(rev) { return rev ? "역방향" : "정방향"; }
  function oKey(rev) { return rev ? "rv" : "up"; }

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
      if (opts && opts.keepDeck && state.deck.length) {
        var d = $("#deck");
        if (d) d.classList.remove("is-locked");
        state.shuffling = false;
        var hint = $("#pickHint");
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

  /* ---------- STEP 3 · 카드 셔플 & 1장 뽑기 ---------- */
  function cardArt(card) {
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#' + card.sym + '"></use></svg>';
  }

  function buildDeck(animate) {
    var deckEl = $("#deck");
    if (!deckEl) return;
    deckEl.innerHTML = "";
    deckEl.classList.remove("is-locked");
    var order = shuffle(TAROT.map(function (_, i) { return i; }));
    state.deck = order.map(function (idx, i) {
      return { card: TAROT[idx], reversed: Math.random() < 0.5, pos: i + 1 };
    });
    state.drawn = null;
    state.shuffling = !!animate;
    var token = ++state.shufToken;
    var hint = $("#pickHint");

    state.deck.forEach(function (slot, i) {
      var b = el("button", "tcard");
      b.type = "button";
      b.setAttribute("data-i", String(i));
      b.setAttribute("aria-label", "카드 " + slot.pos);
      if (animate) b.style.animationDelay = (i * 15) + "ms";
      b.innerHTML =
        '<span class="inner">' +
        '<span class="face face-back"><span class="num">' + slot.pos + '</span></span>' +
        '<span class="face face-front" aria-hidden="true">' + (slot.reversed ? '<span class="rev">역</span>' : "") +
        cardArt(slot.card) + '<span class="cn">' + esc(slot.card.name) + "</span></span>" +
        "</span>";
      b.addEventListener("click", function () { pick(i, b); });
      deckEl.appendChild(b);
    });

    if (animate) {
      deckEl.classList.add("is-shuffling");
      if (hint) hint.textContent = "22장의 카드를 섞고 있습니다…";
      setTimeout(function () {
        if (token !== state.shufToken) return;
        state.shuffling = false;
        deckEl.classList.remove("is-shuffling");
        if (hint) hint.innerHTML = "22장 중 <b>마음이 가는 카드 한 장</b>을 눌러 주세요.";
      }, 820);
    } else if (hint) {
      hint.innerHTML = "22장 중 <b>마음이 가는 카드 한 장</b>을 눌러 주세요.";
    }
  }

  function pick(i, btn) {
    if (state.shuffling) return;
    var slot = state.deck[i];
    if (!slot || btn.classList.contains("picked")) return;
    state.drawn = slot;
    $all("#deck .tcard").forEach(function (c) { c.classList.remove("picked"); });
    btn.classList.add("picked");
    var deckEl = $("#deck");
    if (deckEl) deckEl.classList.add("is-locked");
    var hint = $("#pickHint");
    if (hint) hint.textContent = "카드를 뒤집는 중…";
    buzz(10);
    var token = ++state.pickToken;
    setTimeout(function () {
      if (token !== state.pickToken) return;
      goTo("tarot", 3);
    }, 430);
  }

  /* ---------- STEP 4 · 결과 ---------- */
  var FIELD_CLOSER = {
    general: "이번 해에 무엇을 먼저 할지 하나만 정하면, 나머지는 그 결정을 따라옵니다.",
    love: "관계에서는 상대의 속도를 한 번 확인하는 것만으로 오해의 절반이 사라집니다.",
    money: "돈은 크게 벌기보다 새는 곳을 막는 쪽이 빠릅니다. 고정지출부터 한 번 정리해 보세요.",
    career: "자리를 옮기는 결정보다 지금 자리에서 무엇을 남길지가 먼저입니다."
  };

  function oneLineAdvice(d, field) {
    var o = d.card[oKey(d.reversed)];
    var kw = o.kw;
    var lead;
    if (d.reversed) {
      lead = "역방향으로 나온 ‘" + d.card.name + "’" + (hasJong(d.card.name) ? "은" : "는") + " 잠시 멈추고 안을 살피라는 신호입니다. ‘" + kw[0] + "’" + gwa(kw[0]) +
        " ‘" + kw[1] + "’" + objParticle(kw[1]) + " 곁들여 조용히 다스려 보세요.";
    } else {
      lead = "정방향으로 나온 ‘" + d.card.name + "’" + (hasJong(d.card.name) ? "은" : "는") + " ‘" + kw[0] + "’" + gwa(kw[0]) + " ‘" + kw[1] + "’의 기운을 2027년 문 앞에 놓아 줍니다. ‘" +
        kw[2] + "’" + objParticle(kw[2]) + " 챙기면 한 해가 한결 수월합니다.";
    }
    return lead + " " + (FIELD_CLOSER[field] || FIELD_CLOSER.general);
  }

  function buildShareText() {
    var d = state.drawn;
    if (!d) return "";
    var o = d.card[oKey(d.reversed)];
    var fLabel = fieldLabel(state.field);
    var lines = [];
    lines.push("🎄 크리스마스 특별 타로 — 2027 정미년 " + fLabel + " 한 장 리딩");
    lines.push("");
    lines.push("✦ " + d.card.name + " (" + orientWord(d.reversed) + ")");
    lines.push("키워드: " + o.kw.join(" · "));
    lines.push("");
    lines.push(o.text);
    lines.push("");
    lines.push("[" + fLabel + "에서 보면] " + (o[state.field] || o.general));
    lines.push("💡 " + oneLineAdvice(d, state.field));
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
    var token = ++state.flipToken;

    var html = "";
    html += '<div class="reading-head">';
    html += '<p class="eyebrow">YOUR CHRISTMAS READING</p>';
    html += '<div class="flip-stage"><div class="flip-card" id="flipCard" role="img" aria-label="' +
      esc(d.card.name) + " " + orientWord(d.reversed) + '">';
    html += '<div class="flip-inner">';
    html += '<div class="flip-face flip-back" aria-hidden="true"></div>';
    html += '<div class="flip-face flip-front" aria-hidden="true">' + (d.reversed ? '<span class="rev-badge">역방향</span>' : "") +
      '<span class="fstar">✦</span>' + cardArt(d.card) + '<span class="fname">' + esc(d.card.name) + "</span></div>";
    html += "</div></div></div>";
    html += '<div class="rname"><h2>' + esc(d.card.name) + '</h2><span class="ren">' + esc(d.card.en) + " · " + orientWord(d.reversed) + "</span></div>";
    html += '<div class="rfield-wrap"><span class="rfield">' + esc(fm.icon || "✦") + " " + esc(fLabel) + " 리딩</span></div>";
    html += "</div>";

    html += '<div class="reading">';
    html += '<div class="kw">' + o.kw.map(function (k) { return "<span>" + esc(k) + "</span>"; }).join("") + "</div>";
    html += '<p class="rtext">' + esc(o.text) + "</p>";
    html += '<p class="lens"><b>' + esc(fLabel) + "에서 보면</b> — " + esc(o[state.field] || o.general) + "</p>";
    html += '<div class="advice-box"><p class="eyebrow">ONE LINE ADVICE</p><p>' + esc(oneLineAdvice(d, state.field)) + "</p></div>";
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
      }, 500);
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

  /* ---------- snow (가벼운 눈송이 캔버스) ---------- */
  function initSnow() {
    var cv = document.getElementById("snow");
    var host = document.getElementById("app");
    if (!cv || !cv.getContext || !host) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var ctx = cv.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0, flakes = [], last = 0, raf = 0;

    function count() { return w < 520 ? 18 : 30; }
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
          r: 0.7 + Math.random() * 1.9,
          vy: 0.16 + Math.random() * 0.42,
          sway: 0.3 + Math.random() * 0.8,
          ph: Math.random() * Math.PI * 2,
          a: 0.22 + Math.random() * 0.5,
          gold: Math.random() < 0.22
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
        ctx.fillStyle = f.gold ? "rgba(247,224,166," + f.a + ")" : "rgba(255,250,240," + f.a + ")";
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
    bindYear();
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
      toast("카드를 다시 섞었어요.");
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

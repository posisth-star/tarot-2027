/* 크리스마스 특별 타로 · 2027 신년 운세 — 앱 로직 */
(function () {
  "use strict";

  var TAROT = window.TAROT || [];
  var FIELDS = window.FIELDS || [];
  var SPREADS = window.SPREADS || { time: ["과거", "현재", "조언"], half: ["상반기", "하반기", "핵심 조언"] };
  var ZODIAC = window.ZODIAC || [];
  var SITE_URL = "https://posisth-star.github.io/tarot-2027/";
  var PICK = 3;

  var state = { field: "general", spread: "time", deck: [], drawn: [] };

  /* ---------- small utils ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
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
  function scrollToEl(node, offset) {
    if (!node) return;
    var y = node.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0) - (offset || 14);
    window.scrollTo({ top: y, behavior: "smooth" });
  }

  function fieldLabel(key) {
    for (var i = 0; i < FIELDS.length; i++) if (FIELDS[i].key === key) return FIELDS[i].label;
    return "종합운";
  }
  function orientWord(rev) { return rev ? "역방향" : "정방향"; }
  function oKey(rev) { return rev ? "rv" : "up"; }
  function hasJong(word) {
    var s = String(word);
    if (!s) return false;
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xac00 || c > 0xd7a3) return false;
    return (c - 0xac00) % 28 !== 0;
  }
  function josa(word, withJong, without) {
    return String(word) + (hasJong(word) ? withJong : without);
  }
  function objParticle(word) { return hasJong(word) ? "을" : "를"; }
  function dirParticle(word) {
    var s = String(word);
    if (!s) return "로";
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xac00 || c > 0xd7a3) return "로";
    var jong = (c - 0xac00) % 28;
    if (jong === 0 || jong === 8) return "로";
    return "으로";
  }

  /* ---------- tabs ---------- */
  var tabs = document.querySelectorAll(".tab");
  Array.prototype.forEach.call(tabs, function (tab) {
    tab.addEventListener("click", function () {
      var name = tab.getAttribute("data-tab");
      Array.prototype.forEach.call(tabs, function (t) {
        var on = t === tab;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      ["tarot", "zodiac"].forEach(function (k) {
        var p = document.getElementById("panel-" + k);
        if (p) p.hidden = k !== name;
      });
      var panel = document.getElementById("panel-" + name);
      scrollToEl(panel, 64);
    });
  });

  /* ---------- 01. field chips ---------- */
  function buildFieldChips() {
    var wrap = $("#fieldChips");
    if (!wrap) return;
    FIELDS.forEach(function (f) {
      var b = el("button", "chip" + (f.key === state.field ? " is-active" : ""));
      b.type = "button";
      b.setAttribute("data-field", f.key);
      b.setAttribute("aria-pressed", f.key === state.field ? "true" : "false");
      b.innerHTML = '<span class="ic">' + esc(f.icon) + "</span>" + esc(f.label);
      b.addEventListener("click", function () {
        state.field = f.key;
        Array.prototype.forEach.call(wrap.children, function (c) {
          var on = c.getAttribute("data-field") === f.key;
          c.classList.toggle("is-active", on);
          c.setAttribute("aria-pressed", on ? "true" : "false");
        });
        buzz(6);
        if (state.drawn.length === PICK) renderTarotResult(true);
      });
      wrap.appendChild(b);
    });
  }

  /* ---------- 02. spread ---------- */
  function buildSpread() {
    var wrap = $("#spreadSeg");
    if (!wrap) return;
    Array.prototype.forEach.call(wrap.querySelectorAll(".seg-btn"), function (btn) {
      btn.addEventListener("click", function () {
        state.spread = btn.getAttribute("data-spread");
        Array.prototype.forEach.call(wrap.querySelectorAll(".seg-btn"), function (b) {
          b.classList.toggle("is-active", b === btn);
        });
        if (state.drawn.length === PICK) renderTarotResult(true);
      });
    });
  }

  /* ---------- deck ---------- */
  function cardArt(card) {
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#' + card.sym + '"></use></svg>';
  }

  function buildDeck() {
    var deckEl = $("#deck");
    if (!deckEl) return;
    deckEl.innerHTML = "";
    var order = shuffle(TAROT.map(function (_, i) { return i; }));
    state.deck = order.map(function (idx, i) {
      return { card: TAROT[idx], reversed: Math.random() < 0.5, pos: i + 1, taken: false };
    });
    state.drawn = [];

    state.deck.forEach(function (slot, i) {
      var b = el("button", "tcard");
      b.type = "button";
      b.setAttribute("data-i", String(i));
      b.setAttribute("aria-label", "카드 " + slot.pos + " 뽑기");
      b.innerHTML =
        '<span class="inner">' +
        '<span class="face face-back"><span class="num">' + slot.pos + '</span><span class="glyph">✦</span></span>' +
        '<span class="face face-front" aria-hidden="true">' + (slot.reversed ? '<span class="rev">역</span>' : "") +
        cardArt(slot.card) + '<span class="cn">' + esc(slot.card.name) + "</span></span>" +
        "</span>";
      b.addEventListener("click", function () { pick(i, b); });
      deckEl.appendChild(b);
    });
    updateDrawUI();
    var hint = $("#drawHint");
    if (hint) hint.innerHTML = "22장의 카드가 별빛 아래 놓여 있습니다. <b>3장</b>을 눌러 뽑아 주세요.";
    var res = $("#tarotResult");
    if (res) { res.hidden = true; res.innerHTML = ""; }
  }

  function pick(i, btn) {
    var slot = state.deck[i];
    if (!slot || slot.taken || state.drawn.length >= PICK) return;
    slot.taken = true;
    state.drawn.push(slot);
    btn.classList.add("flipped", "picked");
    var front = btn.querySelector(".face-front");
    if (front) front.removeAttribute("aria-hidden");
    btn.setAttribute("aria-label", "뽑은 카드 " + slot.pos + " — " + slot.card.name + (slot.reversed ? " (역방향)" : " (정방향)"));
    buzz(10);
    setTimeout(function () { btn.classList.add("drawn"); }, 900);
    updateDrawUI();

    if (state.drawn.length === PICK) {
      var rb = $("#revealBtn");
      if (rb) rb.disabled = false;
      setTimeout(function () {
        var hint = $("#drawHint");
        if (hint) hint.innerHTML = "세 장이 모두 뽑혔습니다. <b>운세 해석 보기</b>를 눌러 주세요.";
      }, 700);
    }
  }

  function updateDrawUI() {
    var c = $("#drawCount");
    if (c) c.textContent = String(state.drawn.length);
    var rb = $("#revealBtn");
    if (rb) rb.disabled = state.drawn.length !== PICK;
  }

  /* ---------- result ---------- */
  var FIELD_CLOSER = {
    general: "이번 해에 무엇을 먼저 할지 하나만 정하면, 나머지는 그 결정을 따라옵니다.",
    love: "관계에서는 상대의 속도를 한 번 확인하는 것만으로 오해의 절반이 사라집니다.",
    money: "돈은 크게 벌기보다 새는 곳을 막는 쪽이 빠릅니다. 고정지출부터 한 번 정리해 보세요.",
    career: "자리를 옮기는 결정보다 지금 자리에서 무엇을 남길지가 먼저입니다."
  };

  function oneLineAdvice(drawn, field) {
    var kw = drawn.map(function (d) { var o = d.card[oKey(d.reversed)]; return o.kw[0]; });
    var rev = drawn.filter(function (d) { return d.reversed; }).length;
    var open = "‘" + kw[0] + "’에서 시작해 ‘" + kw[1] + "’" + objParticle(kw[1]) + " 지나 ‘" + kw[2] + "’" + dirParticle(kw[2]) + " 흐르는 2027년입니다. ";
    var closers = [
      "세 장 모두 정방향이니, 망설이던 일을 지금 시작하기에 가장 좋은 흐름입니다.",
      "한 장의 역방향은 잠깐의 정체를 뜻합니다. 속도보다 방향을 확인하며 가세요.",
      "역방향이 두 장이니, 무리하게 밀기보다 정리하고 비우는 쪽이 이득입니다.",
      "세 장 모두 역방향입니다. 올해는 새로 벌이기보다 지키고 정리하는 편이 안전합니다."
    ];
    return open + closers[rev] + " " + (FIELD_CLOSER[field] || FIELD_CLOSER.general);
  }

  function buildShareText(drawn, field, spread) {
    var labels = SPREADS[spread] || SPREADS.time;
    var lines = [];
    lines.push("🎄 크리스마스 특별 타로 — 2027 정미년 " + fieldLabel(field));
    lines.push("(" + labels.join(" · ") + ")");
    lines.push("");
    drawn.forEach(function (d, i) {
      var o = d.card[oKey(d.reversed)];
      lines.push((i + 1) + ". " + labels[i] + " · " + d.card.name + " (" + orientWord(d.reversed) + ")");
      lines.push("   " + o.kw.join(" · "));
    });
    lines.push("");
    lines.push("💡 " + oneLineAdvice(drawn, field));
    lines.push("");
    lines.push("무료로 내 카드 뽑아보기 → " + SITE_URL);
    return lines.join("\n");
  }

  function renderTarotResult(updateOnly) {
    var box = $("#tarotResult");
    if (!box || state.drawn.length !== PICK) return;
    var labels = SPREADS[state.spread] || SPREADS.time;
    var html = "";

    html += '<div class="result-head">';
    html += '<p class="eyebrow">YOUR CHRISTMAS READING</p>';
    html += "<h2>2027년 " + esc(fieldLabel(state.field)) + " 리딩</h2>";
    html += "<p>" + esc(labels.join(" · ")) + " · 메이저 아르카나 3장</p>";
    html += "</div>";

    html += '<div class="rcards">';
    state.drawn.forEach(function (d, i) {
      html += '<div class="rcard">';
      html += '<div class="art">' + (d.reversed ? '<span class="rev-badge">역방향</span>' : "") + cardArt(d.card) + "</div>";
      html += '<div class="pos">' + esc(labels[i]) + "</div>";
      html += '<div class="nm">' + esc(d.card.name) + "</div>";
      html += '<div class="orient">' + (d.reversed ? "역방향" : "정방향") + "</div>";
      html += "</div>";
    });
    html += "</div>";

    /* per-card details */
    state.drawn.forEach(function (d, i) {
      var o = d.card[oKey(d.reversed)];
      html += '<div class="rdetail">';
      html += '<div class="rdetail-top"><span class="tag">' + esc(labels[i]) + '</span><h3>' + esc(d.card.name) +
        '</h3><span class="en">' + esc(d.card.en) + " · " + orientWord(d.reversed) + "</span></div>";
      html += '<div class="kw">' + o.kw.map(function (k) { return "<span>" + esc(k) + "</span>"; }).join("") + "</div>";
      html += "<p>" + esc(o.text) + "</p>";
      html += '<p class="lens"><b>' + esc(fieldLabel(state.field)) + "에서 보면</b> — " + esc(o[state.field] || o.general) + "</p>";
      html += "</div>";
    });

    html += '<div class="advice-box"><p class="eyebrow">ONE LINE ADVICE</p><p>' +
      esc(oneLineAdvice(state.drawn, state.field)) + "</p></div>";

    html += '<div class="result-actions">';
    html += '<button class="btn btn-primary" type="button" id="copyBtn">결과 복사하기</button>';
    if (navigator.share) {
      html += '<button class="btn btn-outline" type="button" id="shareBtn">공유하기</button>';
    }
    html += '<button class="btn btn-outline" type="button" id="againBtn">다시 뽑기</button>';
    html += "</div>";

    box.innerHTML = html;
    box.hidden = false;

    var copy = $("#copyBtn");
    if (copy) copy.addEventListener("click", function () {
      copyText(buildShareText(state.drawn, state.field, state.spread));
    });
    var share = $("#shareBtn");
    if (share) share.addEventListener("click", shareResult);
    var again = $("#againBtn");
    if (again) again.addEventListener("click", function () {
      buildDeck();
      scrollToEl($("#deck"), 140);
    });

    if (!updateOnly) {
      scrollToEl(box, 12);
    }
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
    var text = buildShareText(state.drawn, state.field, state.spread);
    if (navigator.share) {
      navigator.share({ title: "크리스마스 특별 타로 · 2027 신년 운세", text: text, url: SITE_URL }).catch(function () {});
    } else {
      copyText(text);
    }
  }

  /* ---------- zodiac ---------- */
  function zodiacIndexForYear(y) {
    return ((y - 4) % 12 + 12) % 12;
  }

  function buildZodiacGrid() {
    var wrap = $("#zodiacGrid");
    if (!wrap) return;
    ZODIAC.forEach(function (z, i) {
      var b = el("button", "zbtn", esc(z.name));
      b.type = "button";
      b.setAttribute("data-z", String(i));
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(wrap.children, function (c) {
          var on = c === b;
          c.classList.toggle("is-active", on);
          c.setAttribute("aria-pressed", on ? "true" : "false");
        });
        buzz(6);
        renderZodiac(i);
      });
      wrap.appendChild(b);
    });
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
    var box = $("#zodiacResult");
    if (!z || !box) return;
    var html = "";
    html += '<div class="zhead">';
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
    html += '<button class="btn btn-primary" type="button" id="zCopy">내 띠 운세 복사하기</button>';
    if (navigator.share) html += '<button class="btn btn-outline" type="button" id="zShare">공유하기</button>';
    html += "</div>";

    box.innerHTML = html;
    box.hidden = false;

    var c = $("#zCopy");
    if (c) c.addEventListener("click", function () { copyText(zodiacShareText(z)); });
    var s = $("#zShare");
    if (s) s.addEventListener("click", function () {
      navigator.share({ title: "2027 " + z.name + " 운세", text: zodiacShareText(z), url: SITE_URL }).catch(function () {});
    });

    scrollToEl(box, 12);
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
      var wrap = $("#zodiacGrid");
      if (wrap) Array.prototype.forEach.call(wrap.children, function (c, i) {
        var on = i === idx;
        c.classList.toggle("is-active", on);
        c.setAttribute("aria-pressed", on ? "true" : "false");
      });
      renderZodiac(idx);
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
    if (!cv || !cv.getContext) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var ctx = cv.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0, h = 0, flakes = [], last = 0, raf = 0;

    function count() { return (document.documentElement.clientWidth || window.innerWidth) < 520 ? 18 : 34; }
    function size() {
      w = document.documentElement.clientWidth || window.innerWidth;
      h = window.innerHeight || document.documentElement.clientHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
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
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () { size(); make(); }, 150);
    });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) start(); });
  }

  /* ---------- init ---------- */
  function init() {
    initSnow();
    buildFieldChips();
    buildSpread();
    buildDeck();
    buildZodiacGrid();
    bindYear();

    var reveal = $("#revealBtn");
    if (reveal) reveal.addEventListener("click", function () { renderTarotResult(false); });
    var reset = $("#resetDraw");
    if (reset) reset.addEventListener("click", function () {
      buildDeck();
      toast("카드를 다시 섞었어요.");
    });

    if (location.hash === "#zodiac") {
      var t = document.querySelector('.tab[data-tab="zodiac"]');
      if (t) t.click();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

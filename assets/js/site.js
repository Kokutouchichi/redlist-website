/* REDLIST — site behaviour. No dependencies. */
(function () {
  "use strict";
  var cfg = window.REDLIST_CONFIG || {};
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- links from config.js ---------- */
  $$("[data-link]").forEach(function (el) {
    var url = cfg[el.getAttribute("data-link")];
    if (url) {
      el.href = url;
      el.target = "_blank";
      el.rel = "noopener";
    } else {
      el.classList.add("is-pending");
      el.setAttribute("aria-disabled", "true");
      var sub = el.querySelector("[data-pending-text]");
      if (sub) sub.textContent = sub.getAttribute("data-pending-text");
      el.addEventListener("click", function (e) { e.preventDefault(); });
    }
  });

  /* ---------- header ---------- */
  var header = $("[data-header]");
  var onScroll = function () { header.classList.toggle("is-solid", window.scrollY > 40); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var navLinks = $$(".nav a");
  if ("IntersectionObserver" in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.toggle("is-current", a.getAttribute("href") === "#" + en.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    navLinks.forEach(function (a) { var s = $(a.getAttribute("href")); if (s) secObs.observe(s); });
  }

  /* ---------- reveal on scroll ---------- */
  if ("IntersectionObserver" in window && !reduceMotion) {
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); revObs.unobserve(en.target); }
      });
    }, { threshold: 0.15 });
    $$(".reveal").forEach(function (el) { revObs.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- gameplay clips: load + play only while on screen ---------- */
  $$(".clip video").forEach(function (v) {
    var src = v.getAttribute("data-src");
    if (!src) return;
    v.src = src;
    v.closest(".clip").classList.add("has-video");
  });
  var vids = $$(".clip.has-video video");
  if (vids.length && "IntersectionObserver" in window) {
    var vidObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting && !reduceMotion) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.35 });
    vids.forEach(function (v) { vidObs.observe(v); });
  }

  /* ---------- Meet Redline: vertical cards that slide left ---------- */
  var track = $("[data-slider]");
  if (track) {
    var cards = $$(".op-card", track);
    var curEl = $("[data-slider-cur]");
    var active = 0;
    var pad = function (n) { return ("0" + (n + 1)).slice(-2); };
    var setActive = function (n, scroll) {
      n = (n + cards.length) % cards.length;
      // width of a collapsed card, measured before classes change (cards animate their width)
      var ref = cards[(n + 1) % cards.length] === cards[active] ? cards[(n + 2) % cards.length] : cards[(n + 1) % cards.length];
      var baseW = ref.getBoundingClientRect().width;
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      active = n;
      cards.forEach(function (c, i) { c.classList.toggle("is-active", i === n); c.setAttribute("aria-current", i === n ? "true" : "false"); });
      if (curEl) curEl.textContent = pad(n);
      if (scroll) {
        // slide the card to the left edge, using its final position (every card before it is collapsed)
        var left = cards[0].offsetLeft + n * (baseW + gap) - parseFloat(getComputedStyle(track).scrollPaddingLeft || 0);
        track.scrollTo({ left: left, behavior: reduceMotion ? "auto" : "smooth" });
      }
    };
    $("[data-slider-prev]").addEventListener("click", function () { setActive(active - 1, true); });
    $("[data-slider-next]").addEventListener("click", function () { setActive(active + 1, true); });
    cards.forEach(function (c, i) { c.addEventListener("click", function () { if (i !== active) setActive(i, true); }); });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); setActive(active + 1, true); }
      if (e.key === "ArrowLeft") { e.preventDefault(); setActive(active - 1, true); }
    });
    // when the visitor swipes or drags, the card snapped to the left edge becomes active
    var settle = null;
    track.addEventListener("scroll", function () {
      clearTimeout(settle);
      settle = setTimeout(function () {
        var edge = track.scrollLeft + parseFloat(getComputedStyle(track).scrollPaddingLeft || 0);
        var best = 0, bestD = Infinity;
        cards.forEach(function (c, i) { var d = Math.abs(c.offsetLeft - edge); if (d < bestD) { bestD = d; best = i; } });
        if (best !== active) setActive(best, false);
      }, 140);
    }, { passive: true });
  }

  /* ---------- Hear Redline audio player (user-initiated only) ---------- */
  var player = $("[data-player]");
  if (player) {
    var audio = $("[data-player-audio]", player);
    var toggle = $("[data-player-toggle]", player);
    var seek = $("[data-player-seek]", player);
    var titleEl = $("[data-player-title]", player);
    var artEl = $("[data-player-art]", player);
    var defaultArt = artEl.getAttribute("src");
    var items = $$("[data-player-tracks] li", player);
    var current = -1;
    var fmt = function (s) { if (!isFinite(s)) return "0:00"; s = Math.floor(s); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); };

    items.forEach(function (li, i) {
      var has = !!li.getAttribute("data-src");
      li.classList.toggle("is-empty", !has);
      if (has) $(".s", li).textContent = "Play";
      $("button", li).addEventListener("click", function () {
        if (!has) return;
        if (i === current) { audio.paused ? audio.play() : audio.pause(); return; }
        load(i, true);
      });
    });

    var load = function (i, autoplay) {
      current = i;
      var li = items[i];
      audio.src = li.getAttribute("data-src");
      titleEl.textContent = $(".t", li).textContent;
      artEl.src = li.getAttribute("data-art") || defaultArt;
      items.forEach(function (x, j) { x.classList.toggle("is-current", j === i); });
      toggle.disabled = false; seek.disabled = false;
      if (autoplay) audio.play().catch(function () {});
    };
    // Show the first available track as selected (does NOT play it)
    var first = items.findIndex(function (li) { return li.getAttribute("data-src"); });
    if (first > -1) load(first, false);
    else $(".player-now", player).textContent = "Music coming soon";

    // Hero "Play intro" button drives the same player, so only one song plays at a time
    var intro = $("[data-intro-play]");
    if (intro) {
      var introIdx = items.findIndex(function (li) { return li.getAttribute("data-id") === intro.getAttribute("data-intro-play"); });
      if (introIdx < 0 || !items[introIdx].getAttribute("data-src")) intro.hidden = true;
      intro.addEventListener("click", function () {
        if (current === introIdx) { audio.paused ? audio.play().catch(function () {}) : audio.pause(); }
        else load(introIdx, true);
      });
      var syncIntro = function () { intro.classList.toggle("is-playing", current === introIdx && !audio.paused); };
      audio.addEventListener("play", syncIntro); audio.addEventListener("pause", syncIntro); audio.addEventListener("emptied", syncIntro);
    }

    toggle.addEventListener("click", function () { audio.paused ? audio.play().catch(function () {}) : audio.pause(); });
    audio.addEventListener("play", function () { player.classList.add("is-playing"); toggle.setAttribute("aria-label", "Pause"); });
    audio.addEventListener("pause", function () { player.classList.remove("is-playing"); toggle.setAttribute("aria-label", "Play"); });
    audio.addEventListener("loadedmetadata", function () { $("[data-player-dur]", player).textContent = fmt(audio.duration); });
    audio.addEventListener("timeupdate", function () {
      $("[data-player-cur]", player).textContent = fmt(audio.currentTime);
      if (audio.duration) seek.value = Math.round((audio.currentTime / audio.duration) * 1000);
    });
    seek.addEventListener("input", function () { if (audio.duration) audio.currentTime = (seek.value / 1000) * audio.duration; });
    audio.addEventListener("ended", function () {
      for (var k = current + 1; k < items.length; k++) if (items[k].getAttribute("data-src")) return load(k, true);
    });
  }

  /* ---------- email signup ---------- */
  var form = $("[data-signup]");
  if (form) {
    var msg = $("[data-signup-msg]", form);
    var input = $("input[type=email]", form);
    if (!cfg.signupEndpoint) {
      input.disabled = true;
      $("button", form).disabled = true;
      form.classList.add("is-pending");
      msg.textContent = "Email signup opens soon. Join the Discord in the meantime.";
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!cfg.signupEndpoint) return;
      if (!input.checkValidity()) { msg.className = "signup-msg err"; msg.textContent = "Please enter a valid email."; return; }
      msg.className = "signup-msg"; msg.textContent = "Sending…";
      fetch(cfg.signupEndpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (r) {
          if (!r.ok) throw new Error();
          msg.className = "signup-msg ok"; msg.textContent = "You're on the list. Watch your inbox.";
          form.reset();
        })
        .catch(function () { msg.className = "signup-msg err"; msg.textContent = "Something went wrong. Please try again."; });
    });
  }

  var y = $("[data-year]"); if (y) y.textContent = new Date().getFullYear();
})();

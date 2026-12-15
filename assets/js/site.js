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

  /* ---------- Meet Redline sliding banner ---------- */
  var banner = $("[data-banner]");
  if (banner) {
    var slides = $$(".member", banner);
    var tabs = $$(".banner-tabs button", banner);
    var SLIDE_MS = 7000;
    var idx = 0, timer = null, view = "stage";
    banner.style.setProperty("--slide-ms", SLIDE_MS + "ms");

    var updateOperative = function () {
      var hasArt = !!slides[idx].getAttribute("data-operative");
      banner.classList.toggle("show-operative-ph", view === "operative" && !hasArt);
    };
    var setArt = function (slide) {
      var img = $(".member-art img", slide);
      if (!img.dataset.stage) img.dataset.stage = img.getAttribute("src");
      var op = slide.getAttribute("data-operative");
      img.src = view === "operative" && op ? op : img.dataset.stage;
    };
    var go = function (n) {
      n = (n + slides.length) % slides.length;
      if (n === idx) return;
      var old = slides[idx];
      old.classList.remove("is-active");
      old.classList.add("is-leaving");
      setTimeout(function () { old.classList.remove("is-leaving"); }, 900);
      idx = n;
      setArt(slides[idx]);
      slides[idx].classList.add("is-active");
      tabs.forEach(function (t, i) {
        t.classList.toggle("is-active", i === idx);
        t.setAttribute("aria-selected", i === idx ? "true" : "false");
      });
      updateOperative();
      restart();
    };
    var restart = function () {
      clearTimeout(timer);
      // restart the tab progress bar animation
      var a = tabs[idx]; a.classList.remove("is-active"); void a.offsetWidth; a.classList.add("is-active");
      if (!reduceMotion && !banner.classList.contains("is-paused")) timer = setTimeout(function () { go(idx + 1); }, SLIDE_MS);
    };
    tabs.forEach(function (t, i) { t.addEventListener("click", function () { go(i); }); });
    $(".banner-arrow.prev", banner).addEventListener("click", function () { go(idx - 1); });
    $(".banner-arrow.next", banner).addEventListener("click", function () { go(idx + 1); });
    banner.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") go(idx + 1);
      if (e.key === "ArrowLeft") go(idx - 1);
    });
    banner.addEventListener("mouseenter", function () { banner.classList.add("is-paused"); clearTimeout(timer); });
    banner.addEventListener("mouseleave", function () { banner.classList.remove("is-paused"); restart(); });
    banner.addEventListener("focusin", function () { banner.classList.add("is-paused"); clearTimeout(timer); });

    // swipe on touch screens
    var x0 = null;
    banner.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    banner.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1));
    });

    $$(".view-toggle button", banner).forEach(function (b) {
      b.addEventListener("click", function () {
        view = b.getAttribute("data-view");
        $$(".view-toggle button", banner).forEach(function (x) {
          var on = x === b; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", on ? "true" : "false");
        });
        setArt(slides[idx]);
        updateOperative();
      });
    });

    // only auto-advance while the banner is on screen
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) restart(); else clearTimeout(timer);
      }, { threshold: 0.3 }).observe(banner);
    } else restart();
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

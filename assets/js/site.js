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

  /* ---------- gameplay clips: buffer early, play only while on screen ----------
     Clips start downloading once the rest of the page has loaded, so they are
     already looping by the time the visitor scrolls to them. */
  $$(".clip video").forEach(function (v) {
    var src = v.getAttribute("data-src");
    if (!src) return;
    v.src = src;
    v.closest(".clip").classList.add("has-video");
  });
  var vids = $$(".clip.has-video video");
  function bufferClips() {
    vids.forEach(function (v) {
      if (v.preload === "auto") return;
      v.preload = "auto";
      if (v.paused && v.readyState === 0) v.load();
    });
  }
  if (document.readyState === "complete") bufferClips();
  else window.addEventListener("load", bufferClips);
  if (vids.length && "IntersectionObserver" in window) {
    var vidObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting && !reduceMotion) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.1 });
    vids.forEach(function (v) { vidObs.observe(v); });
  }

  /* ---------- trailer: load YouTube only when the visitor presses play ---------- */
  $$(".yt[data-yt]").forEach(function (box) {
    var id = box.getAttribute("data-yt");
    if (!/^[\w-]{6,20}$/.test(id)) return;
    var thumb = $(".yt-play img", box);
    if (thumb) thumb.addEventListener("error", function () {
      if (thumb.src.indexOf("maxresdefault") > -1) thumb.src = "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
    });
    $(".yt-play", box).addEventListener("click", function () {
      // stop any song so the trailer audio isn't fighting the player
      var au = $("[data-player-audio]"); if (au && !au.paused) au.pause();
      var f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&modestbranding=1&playsinline=1";
      f.title = "REDLIST trailer";
      f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      f.allowFullscreen = true;
      f.referrerPolicy = "strict-origin-when-cross-origin";
      box.innerHTML = "";
      box.appendChild(f);
    });
  });

  /* ---------- Meet Redline: slanted slots that expand to the left ---------- */
  var squad = $("[data-squad]");
  if (squad) {
    var slots = $$(".slot", squad);
    var tabsS = slots.map(function (sl) { return $(".slot-tab", sl); });
    var openSlot = function (n, focus) {
      n = (n + slots.length) % slots.length;
      slots.forEach(function (sl, i) {
        var on = i === n;
        sl.classList.toggle("is-open", on);
        tabsS[i].setAttribute("aria-selected", on ? "true" : "false");
        tabsS[i].tabIndex = on ? -1 : 0;
      });
      if (focus) tabsS[n].focus({ preventScroll: true });
    };
    tabsS.forEach(function (t, i) { t.addEventListener("click", function () { openSlot(i); }); });
    squad.addEventListener("keydown", function (e) {
      var cur = slots.findIndex(function (sl) { return sl.classList.contains("is-open"); });
      if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); openSlot(cur + 1, true); }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); openSlot(cur - 1, true); }
    });
    // load every slot's art up front so opening one is instant
    $$(".slot img", squad).forEach(function (img) { img.loading = "eager"; });
    openSlot(0);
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
    // Each song stops when it ends: no auto-advance, the listener picks the next clip.
    audio.addEventListener("ended", function () { audio.currentTime = 0; seek.value = 0; });
  }

  /* ---------- email signup ---------- */
  var form = $("[data-signup]");
  if (form) {
    var msg = $("[data-signup-msg]", form);
    var input = $("input[type=email]", form);
    var eo = /^https:\/\/[a-z0-9.-]+\/form\/([a-f0-9-]{8,64})\.js$/i.exec(cfg.emailOctopusForm || "");
    if (eo) {
      // Swap our placeholder inputs for the EmailOctopus embed (restyled in site.css under .eo-host)
      $(".signup-row", form).remove();
      msg.remove();
      var host = document.createElement("div");
      host.className = "eo-host";
      var sc = document.createElement("script");
      sc.async = true;
      sc.src = eo[0];
      sc.setAttribute("data-form", eo[1]);
      host.appendChild(sc);
      // EmailOctopus renders its own <form>, which can't sit inside ours
      var card = document.createElement("div");
      card.className = form.className;
      while (form.firstChild) card.appendChild(form.firstChild);
      card.appendChild(host);
      form.replaceWith(card);
      form = null;
    }
    if (form && !cfg.signupEndpoint) {
      input.disabled = true;
      $("button", form).disabled = true;
      form.classList.add("is-pending");
      msg.textContent = "Email signup opens soon. Join the Discord in the meantime.";
    }
    if (form) form.addEventListener("submit", function (e) {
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

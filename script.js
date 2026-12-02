(function () {
  "use strict";

  var reduce =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SIGNAL = "255,107,61";

  /* ------------------------------------------------------------------------
     Hero title: split into letters for a staggered entrance.
     Plain text stays visible if this never runs.
     ------------------------------------------------------------------------ */
  var title = document.getElementById("hero-title");
  if (title && !reduce) {
    var text = title.textContent.trim();
    title.setAttribute("aria-label", text);
    title.textContent = "";
    var idx = 0;
    text.split(" ").forEach(function (word, wi, arr) {
      var w = document.createElement("span");
      w.className = "word";
      w.setAttribute("aria-hidden", "true");
      Array.prototype.forEach.call(word, function (c) {
        var s = document.createElement("span");
        s.className = "ch";
        s.textContent = c;
        s.style.setProperty("--i", idx++);
        w.appendChild(s);
      });
      title.appendChild(w);
      if (wi < arr.length - 1) title.appendChild(document.createTextNode(" "));
    });
  }

  /* ------------------------------------------------------------------------
     Flow field: tangled signal streams resolve into ordered lanes at a
     boundary that follows the pointer.
     ------------------------------------------------------------------------ */
  function createFlow(canvas, o) {
    if (!canvas || !canvas.getContext) return null;
    var ctx = canvas.getContext("2d");
    var w = 0, h = 0, t = 0, last = 0, raf = 0, visible = false;
    var bx = 0, bxT = 0;
    var band = { top: 0, bottom: 0 };
    var lanes = [], parts = [], flashes = [];

    function rand(a, b) { return a + Math.random() * (b - a); }

    function spawn(initial) {
      return {
        lane: Math.floor(Math.random() * lanes.length),
        x: initial ? rand(-0.2 * w, w) : rand(-0.4 * w, -20),
        v: rand(70, 150) * (w < 640 ? 0.7 : 1),
        len: rand(40, 110),
        sig: Math.random() < 0.18,
        crossed: false
      };
    }

    function build() {
      var r = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      if (!w || !h) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      band = o.band(w, h);
      var n = w < 640 ? o.lanesSm : o.lanes;
      var bh = Math.max(band.bottom - band.top, 60);
      lanes = [];
      for (var i = 0; i < n; i++) {
        lanes.push({
          y: band.top + ((i + 0.5) * bh) / n,
          p1: rand(0, 6.28), p2: rand(0, 6.28), p3: rand(0, 6.28),
          f: rand(0.8, 1.25)
        });
      }
      bxT = o.boundary * w;
      if (!bx) bx = bxT;
      bx = Math.min(Math.max(bx, w * 0.2), w * 0.85);

      parts = [];
      var pc = Math.round(n * o.density);
      for (var j = 0; j < pc; j++) {
        var p = spawn(true);
        p.crossed = p.x > bx;
        parts.push(p);
      }
    }

    function yAt(L, x) {
      var bh = band.bottom - band.top;
      var n =
        Math.sin(x * 0.0105 * L.f + L.p1 + t * 0.42) * 0.55 +
        Math.sin(x * 0.024 * L.f + L.p2 - t * 0.66) * 0.3 +
        Math.sin(x * 0.0043 + L.p3 + t * 0.18) * 0.45;
      var yc = band.top + bh * (0.5 + 0.5 * (n / 1.3));
      var fw = w * o.converge;
      var u = Math.min(Math.max((x - (bx - fw)) / fw, 0), 1);
      var s = u * u * (3 - 2 * u);
      return yc + (L.y - yc) * s;
    }

    function draw() {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      var mid = (band.top + band.bottom) / 2;
      var bh = band.bottom - band.top;

      // Warm glow where structure begins
      var g0 = ctx.createRadialGradient(bx, mid, 0, bx, mid, bh * 0.95);
      g0.addColorStop(0, "rgba(" + SIGNAL + ",0.11)");
      g0.addColorStop(1, "rgba(" + SIGNAL + ",0)");
      ctx.fillStyle = g0;
      ctx.fillRect(bx - bh, mid - bh, bh * 2, bh * 2);

      // Lanes
      var b = Math.min(Math.max(bx / w, 0.02), 0.98);
      var gx = ctx.createLinearGradient(0, 0, w, 0);
      gx.addColorStop(0, "rgba(155,167,190,0.07)");
      gx.addColorStop(b * 0.6, "rgba(155,167,190,0.2)");
      gx.addColorStop(b, "rgba(190,200,218,0.36)");
      gx.addColorStop(1, "rgba(210,220,236,0.2)");
      ctx.strokeStyle = gx;
      ctx.lineWidth = 1;
      var step = w < 640 ? 10 : 7;
      for (var i = 0; i < lanes.length; i++) {
        var L = lanes[i];
        ctx.beginPath();
        ctx.moveTo(0, yAt(L, 0));
        for (var x = step; x <= w + step; x += step) ctx.lineTo(x, yAt(L, x));
        ctx.stroke();
      }

      // Boundary
      ctx.strokeStyle = "rgba(" + SIGNAL + ",0.6)";
      ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.moveTo(bx + 0.5, band.top - 18);
      ctx.lineTo(bx + 0.5, band.bottom + 18);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgb(" + SIGNAL + ")";
      ctx.fillRect(bx - 2.5, band.top - 24, 6, 6);

      // Streaks
      ctx.lineCap = "round";
      for (var k = 0; k < parts.length; k++) {
        var p = parts[k];
        var PL = lanes[p.lane];
        if (!PL || p.x < 0) continue;
        var x0 = Math.max(p.x - p.len, -10);
        var x1 = p.x;
        var after = x1 > bx;
        var col = after ? (p.sig ? SIGNAL : "236,241,248") : "200,210,228";
        var gr = ctx.createLinearGradient(x0, 0, x1, 0);
        gr.addColorStop(0, "rgba(" + col + ",0)");
        gr.addColorStop(1, "rgba(" + col + "," + (after ? 0.95 : 0.55) + ")");
        ctx.strokeStyle = gr;
        ctx.lineWidth = after && p.sig ? 2 : 1.5;
        ctx.beginPath();
        ctx.moveTo(x0, yAt(PL, x0));
        for (var sx = x0 + 6; sx < x1; sx += 6) ctx.lineTo(sx, yAt(PL, sx));
        var y1 = yAt(PL, x1);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        if (after) {
          ctx.fillStyle = "rgba(" + col + ",1)";
          ctx.fillRect(x1 - 1.5, y1 - 1.5, 3, 3);
        }
      }

      // Snap rings at the boundary
      for (var f = 0; f < flashes.length; f++) {
        var fl = flashes[f];
        var a = 1 - fl.age / 0.6;
        ctx.strokeStyle = "rgba(" + SIGNAL + "," + (a * 0.8).toFixed(3) + ")";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(fl.x, fl.y, 3 + fl.age * 18, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    function frame(now) {
      var dt = Math.min((now - (last || now)) / 1000, 0.05);
      last = now;
      t += dt;
      bx += (bxT - bx) * (1 - Math.exp(-dt * 3.5));
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.x += p.v * dt;
        if (!p.crossed && p.x > bx) {
          p.crossed = true;
          if ((p.sig || Math.random() < 0.2) && lanes[p.lane]) {
            flashes.push({ x: bx, y: yAt(lanes[p.lane], bx), age: 0 });
          }
        }
        if (p.x - p.len > w) parts[i] = spawn(false);
      }
      for (var f = 0; f < flashes.length; f++) flashes[f].age += dt;
      flashes = flashes.filter(function (fl) { return fl.age < 0.6; });
      draw();
      raf = window.requestAnimationFrame(frame);
    }

    function start() {
      if (raf || reduce) return;
      last = 0;
      raf = window.requestAnimationFrame(frame);
    }

    function stop() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    }

    function refresh() { build(); draw(); }

    refresh();

    if ("ResizeObserver" in window) {
      new ResizeObserver(refresh).observe(canvas);
    } else {
      window.addEventListener("resize", refresh);
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible && !document.hidden) start(); else stop();
      }).observe(canvas);
    } else {
      visible = true;
      start();
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else if (visible) start();
    });

    if (o.pointerTarget && !reduce) {
      o.pointerTarget.addEventListener("pointermove", function (e) {
        if (e.pointerType === "touch") return;
        var r = canvas.getBoundingClientRect();
        bxT = Math.min(Math.max(e.clientX - r.left, w * 0.22), w * 0.82);
      });
      o.pointerTarget.addEventListener("pointerleave", function () {
        bxT = o.boundary * w;
      });
    }

    return { refresh: refresh };
  }

  var header = document.getElementById("site-header");
  var heroContent = document.getElementById("hero-content");
  var heroSection = document.getElementById("top");

  var heroFlow = createFlow(document.getElementById("hero-canvas"), {
    lanes: 22,
    lanesSm: 14,
    density: 2.4,
    boundary: 0.56,
    converge: 0.26,
    pointerTarget: heroSection,
    band: function (w, h) {
      var top = (header ? header.offsetHeight : 72) + (h > 700 ? 44 : 28);
      var bottom = heroContent ? heroContent.offsetTop + parseFloat(getComputedStyle(heroContent).paddingTop) - 44 : h * 0.55;
      return { top: top, bottom: Math.max(bottom, top + 120) };
    }
  });

  var contactStage = document.getElementById("contact-stage");
  createFlow(document.getElementById("contact-canvas"), {
    lanes: 12,
    lanesSm: 8,
    density: 2,
    boundary: 0.5,
    converge: 0.3,
    pointerTarget: contactStage,
    band: function (w, h) {
      return { top: h * 0.2, bottom: h * 0.8 };
    }
  });

  if (document.fonts && document.fonts.ready && heroFlow) {
    document.fonts.ready.then(heroFlow.refresh);
  }

  /* ------------------------------------------------------------------------
     About statement: words light up as the reader scrolls through.
     ------------------------------------------------------------------------ */
  var statement = document.getElementById("statement");
  var words = [];
  if (statement) {
    var nodes = Array.prototype.slice.call(statement.childNodes);
    statement.textContent = "";
    nodes.forEach(function (node) {
      var isSignal = node.nodeType === 1;
      node.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          statement.appendChild(document.createTextNode(" "));
          return;
        }
        var s = document.createElement("span");
        s.className = "w" + (isSignal ? " w--signal" : "");
        s.textContent = part;
        statement.appendChild(s);
        words.push(s);
      });
    });
    if (reduce) words.forEach(function (wd) { wd.classList.add("is-lit"); });
  }

  function updateStatement() {
    if (!statement || reduce || !words.length) return;
    var r = statement.getBoundingClientRect();
    var vh = window.innerHeight;
    var p = Math.min(Math.max((vh * 0.88 - r.top) / (r.height + vh * 0.35), 0), 1);
    var n = Math.round(p * words.length);
    for (var i = 0; i < words.length; i++) words[i].classList.toggle("is-lit", i < n);
  }

  /* ------------------------------------------------------------------------
     Scroll: header surface + statement progress
     ------------------------------------------------------------------------ */
  var ticking = false;
  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 16);
    updateStatement();
    ticking = false;
  }
  onScroll();
  window.addEventListener("scroll", function () {
    if (!ticking) {
      window.requestAnimationFrame(onScroll);
      ticking = true;
    }
  }, { passive: true });
  window.addEventListener("resize", updateStatement);

  /* ------------------------------------------------------------------------
     Mobile menu
     ------------------------------------------------------------------------ */
  var toggle = document.getElementById("menu-toggle");
  var drawer = document.getElementById("mobile-drawer");
  if (toggle && drawer) {
    var setOpen = function (open) {
      drawer.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      if (open && header) header.classList.add("is-scrolled");
    };
    toggle.addEventListener("click", function () {
      setOpen(!drawer.classList.contains("is-open"));
    });
    drawer.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false); });
    });
  }

  /* ------------------------------------------------------------------------
     Active nav link
     ------------------------------------------------------------------------ */
  var navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
  if ("IntersectionObserver" in window) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = "#" + entry.target.id;
        navLinks.forEach(function (link) {
          link.setAttribute("aria-current", link.getAttribute("href") === id ? "true" : "false");
        });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    ["top", "about", "experience", "recognition", "contact"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) navObserver.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
     Career skyline <-> ledger linking
     ------------------------------------------------------------------------ */
  var bars = Array.prototype.slice.call(document.querySelectorAll(".bar"));
  var linked = Array.prototype.slice.call(document.querySelectorAll("[data-keys]"));
  var progs = Array.prototype.slice.call(document.querySelectorAll("[data-prog]"));

  function linkKeys(keys, on) {
    bars.forEach(function (b) {
      b.classList.toggle("is-linked", on && keys.indexOf(b.dataset.key) > -1);
    });
    linked.forEach(function (el) {
      var mine = el.dataset.keys.split(" ");
      var match = on && mine.some(function (k) { return keys.indexOf(k) > -1; });
      el.classList.toggle("is-linked", match);
    });
    progs.forEach(function (el) {
      el.classList.toggle("is-linked", on && keys.length === 1 && keys[0] === el.dataset.prog);
    });
  }

  bars.forEach(function (bar) {
    var key = bar.dataset.key;
    bar.addEventListener("mouseenter", function () { linkKeys([key], true); });
    bar.addEventListener("mouseleave", function () { linkKeys([key], false); });
    bar.addEventListener("focus", function () { linkKeys([key], true); });
    bar.addEventListener("blur", function () { linkKeys([key], false); });
    bar.addEventListener("click", function () {
      var target = document.getElementById(bar.dataset.target);
      if (!target) return;
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      linkKeys([key], true);
      window.setTimeout(function () { linkKeys([key], false); }, 1800);
    });
  });

  linked.forEach(function (el) {
    if (el.closest(".ledger") === null) return;
    var keys = el.dataset.keys.split(" ");
    el.addEventListener("mouseenter", function () { linkKeys(keys, true); });
    el.addEventListener("mouseleave", function () { linkKeys(keys, false); });
  });

  var trackScroll = document.getElementById("track-scroll");
  if (trackScroll && trackScroll.scrollWidth > trackScroll.clientWidth) {
    trackScroll.scrollLeft = trackScroll.scrollWidth;
  }

  /* ------------------------------------------------------------------------
     Count-up figures (final values are in the HTML already)
     ------------------------------------------------------------------------ */
  var counters = document.querySelectorAll("[data-count]");
  if (!reduce && "IntersectionObserver" in window && counters.length) {
    var countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        countObserver.unobserve(entry.target);
        var el = entry.target;
        var raw = el.dataset.count;
        var target = parseFloat(raw);
        var decimals = (raw.split(".")[1] || "").length;
        var startTime = 0;
        var tick = function (now) {
          if (!startTime) startTime = now;
          var k = Math.min((now - startTime) / 1100, 1);
          var eased = 1 - Math.pow(1 - k, 3);
          el.textContent = (target * eased).toFixed(decimals);
          if (k < 1) window.requestAnimationFrame(tick);
          else el.textContent = raw;
        };
        window.requestAnimationFrame(tick);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { countObserver.observe(c); });
  }
})();

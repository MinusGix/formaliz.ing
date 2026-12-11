/* ───────────────────────────────────────────────────────────────────────────
   heather-vine.js
   1. Interactive engraved hero wordmark ("heather" + seamless mouse-leave
      flowering vine + live osculating arc, tangent, and ⊢ proof rule)
   2. Viewport-gated, step-dot controlled, auto-restarting proof sketches:
      - memchr8 (with bold memchr8_none_before & memchr8_hit badges)
      - get_checked vs. get_unchecked proof erasure into x86-64
      - midpoint overflow (both naive & safe together + ⊢ bv_omega seal)
      - graphical optimizer rewrite trace (slower, poppy/mergy, X-out steps)
   ─────────────────────────────────────────────────────────────────────────── */

(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, attrs, parent) {
    var node = document.createElementNS(NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  var BELL_STALK = "M 0 0 Q 3 5 4 10";
  var BELL_BODY  = "M 4 9 C -0.5 12, -2 19, 1.5 23.5 L 4 21.3 L 6.2 24 L 8.2 21.3 L 10.6 23 C 12.5 18, 9.6 11.5, 4 9 Z";
  var BELL_CALYX = "M 1.2 10.6 Q 4.2 7.6 7.2 10.4";

  // A small hanging bell: outer <g> places it, inner <g class=cls> is what CSS animates.
  function bell(parent, x, y, deg, scale, cls, delayMs) {
    var outer = el("g", { transform: "translate(" + x.toFixed(1) + "," + y.toFixed(1) + ") rotate(" + deg.toFixed(1) + ") scale(" + scale + ")" }, parent);
    var inner = el("g", { class: cls, style: "--d:" + Math.round(delayMs) + "ms" }, outer);
    el("path", { d: BELL_STALK, class: "bell-line" }, inner);
    el("path", { d: BELL_BODY, class: "bell-body" }, inner);
    el("path", { d: BELL_CALYX, class: "bell-line" }, inner);
    return inner;
  }

  // Bud cluster that overhangs a sketch card; `.bloomed` opens it.
  function attachBloom(card) {
    var svg = el("svg", { class: "bloom", viewBox: "0 0 48 44", "aria-hidden": "true" });
    el("circle", { class: "bloom-halo", cx: "27", cy: "22", r: "7" }, svg);
    el("path", { class: "bloom-stem", d: "M 8 44 C 7 30, 13 17, 25 12 C 31 9.5, 38 10, 43 14" }, svg);
    el("path", { class: "bloom-stem", d: "M 8.4 35 L 3 30 M 9.6 28 L 15.5 24.5 M 12 22.5 L 7.5 18" }, svg);
    bell(svg, 18, 16.6, 8, 0.6, "bloom-bell", 0);
    bell(svg, 27, 11.3, -2, 0.74, "bloom-bell", 150);
    bell(svg, 37.5, 10.7, -14, 0.58, "bloom-bell", 300);
    card.appendChild(svg);
    return svg;
  }

  /* ── 1. Theme toggle ─────────────────────────────────────────────────── */
  var themeBtn = document.querySelector(".theme-btn");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var root = document.documentElement;
      var dark = root.dataset.theme
        ? root.dataset.theme === "dark"
        : window.matchMedia("(prefers-color-scheme: dark)").matches;
      root.dataset.theme = dark ? "light" : "dark";
      try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
    });
  }

  /* ── 2. Shared Stepper Controller (dots + pause + replay + auto-loop) ── */
  function makeStepper(cfg) {
    var step = 0;
    var timer = null;
    var paused = false;
    var dots = [];
    var card = cfg.dotsEl && cfg.dotsEl.closest(".sketch-card");
    var bloom = card ? attachBloom(card) : null;

    function rebuildDots() {
      if (!cfg.dotsEl) return;
      cfg.dotsEl.innerHTML = "";
      dots = [];
      for (var i = 0; i < cfg.count(); i++) {
        (function (idx) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "step-dot";
          b.setAttribute("aria-label", "Stage " + (idx + 1));
          b.addEventListener("click", function () {
            stop();
            paused = true;
            step = idx;
            paint();
          });
          cfg.dotsEl.appendChild(b);
          dots.push(b);
        })(i);
      }
    }

    function syncDots() {
      for (var i = 0; i < dots.length; i++) {
        dots[i].classList.toggle("active", i === step);
        dots[i].classList.toggle("paused", paused && i === step);
      }
    }

    function paint() {
      syncDots();
      cfg.render(step);
      // The proof closes on the last step: that is when the bud opens.
      if (bloom) bloom.classList.toggle("bloomed", step === cfg.count() - 1);
    }

    function stop() {
      if (timer) { clearTimeout(timer); timer = null; }
    }

    function scheduleNext() {
      stop();
      if (paused || reduced) return;
      var last = cfg.count() - 1;
      var wait = (step >= last) ? (cfg.endPauseMs || 3800) : (cfg.delayMs || 1800);
      timer = setTimeout(function () {
        if (paused || !cfg.isActive()) return;
        step = (step >= last) ? 0 : step + 1;
        paint();
        scheduleNext();
      }, wait);
    }

    function start(fromZero) {
      stop();
      paused = false;
      rebuildDots();
      if (fromZero) step = 0;
      if (reduced) step = cfg.count() - 1;
      paint();
      scheduleNext();
    }

    function showStatic() {
      stop();
      rebuildDots();
      step = 0;
      paint();
    }

    if (cfg.replayBtn) {
      cfg.replayBtn.addEventListener("click", function () {
        start(true);
      });
    }

    return {
      start: start,
      stop: stop,
      showStatic: showStatic,
      rebuildAndStart: function () { start(true); }
    };
  }

  /* ── 3. Interactive Hero Wordmark (Seamless Mouse-Leave Continuity!) ─── */
  (function initHero() {
    var svg = document.getElementById("heather-hero-svg");
    if (!svg) return;

    var gGeomBack = el("g", {}, svg);
    var gStemBack = el("g", {}, svg);
    var gText     = el("g", {}, svg);
    var gFront    = el("g", {}, svg);
    var gRule     = el("g", {}, svg);

    // Delicate ⊢ proof bar beneath the wordmark
    el("path", {
      d: "M 155 292 L 155 308 M 155 300 L 170 300 M 184 300 L 706 300",
      stroke: "currentColor",
      "stroke-width": "1.2",
      "stroke-opacity": "0.52",
      fill: "none"
    }, gRule);

    var word = el("text", {
      x: "430", y: "194", "text-anchor": "middle",
      class: "hero-wordmark-text"
    }, gText);
    word.textContent = "heather";

    var P0 = { x: 86,  y: 230 };
    var P1 = { x: 270, y: 158 };
    var P2 = { x: 585, y: 268 };
    var P3 = { x: 786, y: 132 };

    function evalB(t, sway) {
      var s = sway || 0;
      var p1y = P1.y + s * 6.5;
      var p2y = P2.y - s * 5.5;
      var p3y = P3.y + s * 5.0;
      var u = 1 - t, u2 = u * u, u3 = u2 * u;
      var t2 = t * t, t3 = t2 * t;
      return {
        x: u3 * P0.x + 3 * u2 * t * P1.x + 3 * u * t2 * P2.x + t3 * P3.x,
        y: u3 * P0.y + 3 * u2 * t * p1y  + 3 * u * t2 * p2y  + t3 * p3y,
        p1y: p1y, p2y: p2y, p3y: p3y
      };
    }
    function d1(t, p1y, p2y, p3y) {
      var u = 1 - t;
      return {
        x: 3 * u * u * (P1.x - P0.x) + 6 * u * t * (P2.x - P1.x) + 3 * t * t * (P3.x - P2.x),
        y: 3 * u * u * (p1y  - P0.y) + 6 * u * t * (p2y  - p1y)  + 3 * t * t * (p3y  - p2y)
      };
    }
    function d2(t, p1y, p2y, p3y) {
      var u = 1 - t;
      return {
        x: 6 * u * (P2.x - 2 * P1.x + P0.x) + 6 * t * (P3.x - 2 * P2.x + P1.x),
        y: 6 * u * (p2y  - 2 * p1y  + P0.y) + 6 * t * (p3y  - 2 * p2y  + p1y)
      };
    }

    var echoCurve   = el("path", { fill: "none", stroke: "currentColor", "stroke-width": "0.85", "stroke-opacity": "0.2" }, gGeomBack);
    var oscArc      = el("path", { fill: "none", stroke: "currentColor", "stroke-width": "0.95", "stroke-opacity": "0.32" }, gGeomBack);
    var tangentLine = el("line", { stroke: "currentColor", "stroke-width": "0.95", "stroke-opacity": "0.38", "stroke-dasharray": "3.5 3" }, gGeomBack);
    var radiusLine  = el("line", { stroke: "currentColor", "stroke-width": "0.75", "stroke-opacity": "0.22", "stroke-dasharray": "2 3" }, gGeomBack);
    var centerDot   = el("circle", { r: "2.2", fill: "currentColor", "fill-opacity": "0.32" }, gGeomBack);
    var stemMain    = el("path", { fill: "none", stroke: "currentColor", "stroke-width": "2.3", "stroke-linecap": "round" }, gStemBack);
    var stemInner   = el("path", { fill: "none", stroke: "var(--bg)", "stroke-width": "0.65", "stroke-opacity": "0.45", "stroke-linecap": "round" }, gStemBack);

    var needles = [
      { t: 0.08, len: 28, ang: -0.58, front: false },
      { t: 0.13, len: 26, ang:  0.54, front: true  },
      { t: 0.27, len: 24, ang: -0.46, front: false },
      { t: 0.34, len: 26, ang:  0.58, front: true  },
      { t: 0.47, len: 22, ang: -0.42, front: false },
      { t: 0.61, len: 25, ang:  0.52, front: true  },
      { t: 0.72, len: 24, ang: -0.50, front: false },
      { t: 0.83, len: 22, ang:  0.48, front: true  },
      { t: 0.91, len: 20, ang: -0.44, front: true  }
    ];
    var needleEls = needles.map(function (ns) {
      return el("path", { fill: "none", stroke: "currentColor", "stroke-width": "1.1", "stroke-linecap": "round", "stroke-opacity": "0.86" }, ns.front ? gFront : gStemBack);
    });

    var bells = [
      { t: 0.19, side:  1, scale: 1.05, spread:  0.65 },
      { t: 0.23, side:  1, scale: 0.88, spread:  0.90 },
      { t: 0.26, side:  1, scale: 0.72, spread:  0.48 },
      { t: 0.49, side:  1, scale: 0.84, spread:  0.68 },
      { t: 0.53, side:  1, scale: 0.72, spread:  0.92 },
      { t: 0.65, side: -1, scale: 0.74, spread: -0.52 },
      { t: 0.76, side:  1, scale: 0.96, spread:  0.66 },
      { t: 0.80, side:  1, scale: 0.86, spread:  0.92 },
      { t: 0.84, side: -1, scale: 0.92, spread: -0.52 },
      { t: 0.87, side:  1, scale: 1.06, spread:  0.56 },
      { t: 0.90, side: -1, scale: 0.94, spread: -0.45 },
      { t: 0.93, side:  1, scale: 0.90, spread:  0.44 },
      { t: 0.96, side: -1, scale: 0.76, spread: -0.34 },
      { t: 0.985, side: 1, scale: 0.68, spread:  0.22 }
    ];
    var bellEls = bells.map(function () {
      var g = el("g", {}, gFront);
      el("path", { d: "M 0 0 Q 3 5 4 10", fill: "none", stroke: "currentColor", "stroke-width": "1" }, g);
      el("path", { d: "M 4 9 C -0.5 12, -2 19, 1.5 23.5 L 4 21.3 L 6.2 24 L 8.2 21.3 L 10.6 23 C 12.5 18, 9.6 11.5, 4 9 Z", fill: "var(--crimson)", stroke: "currentColor", "stroke-width": "1.05", "stroke-linejoin": "round" }, g);
      el("path", { d: "M 3.6 12.5 C 2.6 15.2, 2.7 17.8, 3.6 19.6", fill: "none", stroke: "var(--bg)", "stroke-width": "0.9", "stroke-opacity": "0.55", "stroke-linecap": "round" }, g);
      el("path", { d: "M 1.2 10.6 Q 4.2 7.6 7.2 10.4", fill: "none", stroke: "currentColor", "stroke-width": "1.15" }, g);
      return g;
    });

    var focusDot = el("circle", { r: "3.4", fill: "var(--crimson)", stroke: "var(--bg)", "stroke-width": "1.3" }, gFront);

    // Smooth drift state — continues seamlessly from exact t on pointerleave!
    var DRIFT_CENTER = 0.54;
    var DRIFT_AMP    = 0.36;
    var swayPhase    = 0;
    var driftAngle   = Math.asin((0.82 - DRIFT_CENTER) / DRIFT_AMP);
    var driftDir     = 1;
    var currentT     = 0.82;
    var targetT      = 0.82;
    var lastT        = 0.82;
    var hovering     = false;

    function render(sway) {
      var p0 = evalB(0, sway);
      var p1y = p0.p1y, p2y = p0.p2y, p3y = p0.p3y;

      var stemD = "M " + P0.x + " " + P0.y +
        " C " + P1.x + " " + p1y.toFixed(1) + ", " +
                P2.x + " " + p2y.toFixed(1) + ", " +
                P3.x + " " + p3y.toFixed(1);
      stemMain.setAttribute("d", stemD);
      stemInner.setAttribute("d", stemD);

      echoCurve.setAttribute("d",
        "M " + (P0.x + 12) + " " + (P0.y + 8) +
        " C " + (P1.x + 10) + " " + (p1y - 16).toFixed(1) + ", " +
                (P2.x - 10) + " " + (p2y + 18).toFixed(1) + ", " +
                (P3.x + 8) + " " + (p3y + 20).toFixed(1)
      );

      for (var i = 0; i < needles.length; i++) {
        var ns = needles[i];
        var p = evalB(ns.t, sway);
        var v = d1(ns.t, p1y, p2y, p3y);
        var a0 = Math.atan2(v.y, v.x) + ns.ang;
        var ex = p.x + Math.cos(a0) * ns.len;
        var ey = p.y + Math.sin(a0) * ns.len;
        var d = "M " + p.x.toFixed(1) + " " + p.y.toFixed(1) + " L " + ex.toFixed(1) + " " + ey.toFixed(1);
        for (var k = 1; k <= 3; k++) {
          var f = k / 3.5;
          var lx = p.x + (ex - p.x) * f;
          var ly = p.y + (ey - p.y) * f;
          var ll = 6.2 - k * 0.7;
          d += " M " + lx.toFixed(1) + " " + ly.toFixed(1) + " l " + (Math.cos(a0 - 0.56) * ll).toFixed(1) + " " + (Math.sin(a0 - 0.56) * ll).toFixed(1);
          d += " M " + lx.toFixed(1) + " " + ly.toFixed(1) + " l " + (Math.cos(a0 + 0.56) * ll).toFixed(1) + " " + (Math.sin(a0 + 0.56) * ll).toFixed(1);
        }
        needleEls[i].setAttribute("d", d);
      }

      for (var j = 0; j < bells.length; j++) {
        var bs = bells[j];
        var bp = evalB(bs.t, sway);
        var bv = d1(bs.t, p1y, p2y, p3y);
        var near = Math.exp(-Math.pow((bs.t - currentT) / 0.11, 2));
        var deg = (Math.atan2(bv.y, bv.x) + bs.spread) * (180 / Math.PI) + near * bs.side * 10 +
          (reduced ? 0 : Math.sin(swayPhase * 2.3 + j * 1.7) * 2.4);
        var sc = bs.scale * (1 + near * 0.19);
        bellEls[j].setAttribute(
          "transform",
          "translate(" + bp.x.toFixed(1) + "," + bp.y.toFixed(1) + ") rotate(" + deg.toFixed(1) + ") scale(" + sc.toFixed(3) + ")"
        );
      }

      var fp = evalB(currentT, sway);
      var v1 = d1(currentT, p1y, p2y, p3y);
      var v2 = d2(currentT, p1y, p2y, p3y);
      var sp = Math.hypot(v1.x, v1.y) || 1;
      var tx = v1.x / sp, ty = v1.y / sp;

      var tHalf = 82;
      tangentLine.setAttribute("x1", (fp.x - tx * tHalf).toFixed(1));
      tangentLine.setAttribute("y1", (fp.y - ty * tHalf).toFixed(1));
      tangentLine.setAttribute("x2", (fp.x + tx * tHalf).toFixed(1));
      tangentLine.setAttribute("y2", (fp.y + ty * tHalf).toFixed(1));

      var kappa = (v1.x * v2.y - v1.y * v2.x) / Math.pow(sp, 3);
      var absK = Math.abs(kappa);

      if (absK > 0.0012) {
        var R = Math.min(220, 1 / absK);
        var sign = kappa >= 0 ? 1 : -1;
        var nx = -ty * sign, ny = tx * sign;
        var cx = fp.x + nx * R, cy = fp.y + ny * R;
        var ang0 = Math.atan2(fp.y - cy, fp.x - cx);
        var span = Math.min(0.95, 84 / R);
        var a1 = ang0 - span, a2 = ang0 + span;
        oscArc.setAttribute("d",
          "M " + (cx + Math.cos(a1) * R).toFixed(1) + " " + (cy + Math.sin(a1) * R).toFixed(1) +
          " A " + R.toFixed(1) + " " + R.toFixed(1) + " 0 0 1 " +
          (cx + Math.cos(a2) * R).toFixed(1) + " " + (cy + Math.sin(a2) * R).toFixed(1)
        );
        oscArc.setAttribute("opacity", "1");
        radiusLine.setAttribute("x1", fp.x.toFixed(1));
        radiusLine.setAttribute("y1", fp.y.toFixed(1));
        radiusLine.setAttribute("x2", cx.toFixed(1));
        radiusLine.setAttribute("y2", cy.toFixed(1));
        radiusLine.setAttribute("opacity", R < 175 ? "1" : "0");
        centerDot.setAttribute("cx", cx.toFixed(1));
        centerDot.setAttribute("cy", cy.toFixed(1));
        centerDot.setAttribute("opacity", R < 175 ? "1" : "0");
      } else {
        oscArc.setAttribute("opacity", "0");
        radiusLine.setAttribute("opacity", "0");
        centerDot.setAttribute("opacity", "0");
      }

      focusDot.setAttribute("cx", fp.x.toFixed(1));
      focusDot.setAttribute("cy", fp.y.toFixed(1));
    }

    function ptrToT(clientX) {
      var rect = svg.getBoundingClientRect();
      var rel = (clientX - rect.left) / (rect.width || 1);
      return Math.min(0.94, Math.max(0.10, (rel - 0.1) / 0.82));
    }

    svg.addEventListener("pointerenter", function (e) { hovering = true; targetT = ptrToT(e.clientX); });
    svg.addEventListener("pointermove", function (e) {
      hovering = true;
      targetT = ptrToT(e.clientX);
      if (reduced) { currentT = targetT; render(0); }
    });
    svg.addEventListener("pointerleave", function () {
      // Seamlessly hand off to gentle drift at the EXACT currentT & movement direction!
      hovering = false;
      var vel = currentT - lastT;
      if (Math.abs(vel) > 0.0004) driftDir = vel >= 0 ? 1 : -1;
      var norm = Math.max(-1, Math.min(1, (currentT - DRIFT_CENTER) / DRIFT_AMP));
      var base = Math.asin(norm);
      driftAngle = driftDir >= 0 ? base : (Math.PI - base);
    });

    // Weather: now and then a petal lets go of a bell and drifts off downwind.
    var petals = [];
    var petalWait = 170;
    function stepPetals(k, sway) {
      petalWait -= k;
      if (petalWait <= 0 && petals.length < 2) {
        var bs = bells[(Math.random() * bells.length) | 0];
        var bp = evalB(bs.t, sway);
        petals.push({
          node: el("path", { d: "M 0 0 C 2.4 -2.2, 6 -1.6, 7.4 1 C 5 3.2, 1.8 2.6, 0 0 Z", fill: "var(--crimson)", "pointer-events": "none", opacity: "0" }, gFront),
          x: bp.x + 3, y: bp.y + 17,
          rot: Math.random() * 360, vr: (Math.random() - 0.5) * 2.6,
          age: 0, life: 380 + Math.random() * 140,
          ph: Math.random() * 6.28, sc: 0.8 + Math.random() * 0.45
        });
        petalWait = 280 + Math.random() * 400;
      }
      for (var i = petals.length - 1; i >= 0; i--) {
        var pt = petals[i];
        pt.age += k;
        if (pt.age >= pt.life) {
          gFront.removeChild(pt.node);
          petals.splice(i, 1);
          continue;
        }
        pt.x += (0.30 + 0.34 * Math.sin(pt.age * 0.021 + pt.ph)) * k;
        pt.y += (0.30 + 0.16 * Math.sin(pt.age * 0.047 + pt.ph * 1.7)) * k;
        pt.rot += (pt.vr + 1.6 * Math.sin(pt.age * 0.04 + pt.ph)) * k;
        var op = Math.min(1, pt.age / 24) * Math.min(1, (pt.life - pt.age) / 110) * 0.78;
        pt.node.setAttribute("opacity", op.toFixed(3));
        pt.node.setAttribute("transform", "translate(" + pt.x.toFixed(1) + "," + pt.y.toFixed(1) + ") rotate(" + pt.rot.toFixed(1) + ") scale(" + pt.sc.toFixed(2) + ")");
      }
    }

    if (reduced) {
      render(0);
    } else {
      var heroVisible = true;
      var rafId = null;
      var lastNow = 0;
      var frame = function (now) {
        rafId = null;
        // k normalises to 60 Hz so the vine moves the same on faster displays.
        var k = lastNow ? Math.min(3, (now - lastNow) / 16.667) : 1;
        lastNow = now;
        swayPhase += 0.011 * k;
        lastT = currentT;
        if (hovering) {
          currentT += (targetT - currentT) * Math.min(1, 0.11 * k);
        } else {
          driftAngle += 0.0046 * k;
          targetT = DRIFT_CENTER + DRIFT_AMP * Math.sin(driftAngle);
          currentT += (targetT - currentT) * Math.min(1, 0.08 * k);
        }
        // A slow swell on top of the sway reads as passing gusts.
        var sway = Math.sin(swayPhase * 0.8) * (0.78 + 0.22 * Math.sin(swayPhase * 0.21));
        render(sway);
        stepPetals(k, sway);
        if (heroVisible) rafId = window.requestAnimationFrame(frame);
      };
      rafId = window.requestAnimationFrame(frame);
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          heroVisible = entries[entries.length - 1].isIntersecting;
          if (heroVisible && rafId === null) {
            lastNow = 0;
            rafId = window.requestAnimationFrame(frame);
          }
        }).observe(svg);
      }
    }
  })();

  /* ── 4. Sketch 1: memchr8 (with explicit theorem callouts) ───────────── */
  var activeTab = "memchr";
  var inView = false;

  var memchrBytes = ["h", "e", "a", "t", "h", "e", "r", "\\0"];
  var memchrTargets = ["t", "r", "z"];
  var memchrTargetIdx = 0;

  function memchrStopAt() {
    var idx = memchrBytes.indexOf(memchrTargets[memchrTargetIdx]);
    return idx === -1 ? memchrBytes.length : idx;
  }

  var memchrStepper = makeStepper({
    dotsEl: document.getElementById("dots-memchr"),
    replayBtn: document.getElementById("replay-memchr"),
    count: function () { return memchrStopAt() + 1; },
    delayMs: 900,
    endPauseMs: 3600,
    isActive: function () { return inView && activeTab === "memchr"; },
    render: function (step) {
      var svg = document.getElementById("sketch-memchr");
      var status = document.getElementById("memchr-status");
      var chip = document.getElementById("memchr-call");
      if (!svg) return;

      var target = memchrTargets[memchrTargetIdx];
      var matchIdx = memchrBytes.indexOf(target);
      var stopAt = matchIdx === -1 ? memchrBytes.length : matchIdx;
      if (chip) chip.innerHTML = 'memchr8("heather", <span class="chip-arg">\'' + target + '\'</span>, 8)';

      svg.innerHTML = "";
      var startX = 18, cellW = 43, cellH = 42, cellY = 58;

      for (var i = 0; i < memchrBytes.length; i++) {
        var x = startX + i * cellW;
        var ix = el("text", {
          x: x + (cellW - 3) / 2, y: cellY - 9,
          "text-anchor": "middle", "font-family": "var(--mono)", "font-size": "10",
          fill: "var(--ink-muted)"
        }, svg);
        ix.textContent = String(i);

        var isPassed = (i < step && i < stopAt);
        var isHit = (i === stopAt && step >= stopAt && matchIdx !== -1);
        var isCur = (i === step && step < stopAt);

        el("rect", {
          x: x, y: cellY, width: cellW - 3, height: cellH, rx: "2.5",
          fill: isHit ? "var(--crimson-soft)" : (isPassed ? "var(--sage-soft)" : (isCur ? "var(--bg-code)" : "var(--bg)")),
          stroke: isHit ? "var(--crimson)" : (isPassed ? "var(--sage)" : (isCur ? "var(--crimson)" : "var(--rule-strong)")),
          "stroke-width": isHit ? "1.9" : (isCur ? "1.5" : "1")
        }, svg);

        var ch = el("text", {
          x: x + (cellW - 3) / 2, y: cellY + 26,
          "text-anchor": "middle", "font-family": "var(--mono)", "font-size": "13.5",
          "font-weight": isHit ? "700" : "400",
          fill: isHit ? "var(--crimson)" : "var(--ink)"
        }, svg);
        ch.textContent = memchrBytes[i];

        if (isPassed) {
          var st = el("text", {
            x: x + (cellW - 3) / 2, y: cellY + cellH + 16,
            "text-anchor": "middle", "font-family": "var(--mono)", "font-size": "9.5", "font-weight": "600",
            fill: "var(--sage)"
          }, svg);
          st.textContent = "≠" + target;
        }
        if (isHit) {
          var htag = el("text", {
            x: x + (cellW - 3) / 2, y: cellY + cellH + 16,
            "text-anchor": "middle", "font-family": "var(--mono)", "font-size": "10", "font-weight": "700",
            fill: "var(--crimson)", class: "pop-in"
          }, svg);
          htag.textContent = "= '" + target + "'";
        }
      }

      // Pointer cursor above current index
      if (step < memchrBytes.length) {
        var cx = startX + step * cellW + (cellW - 3) / 2;
        el("path", { d: "M 0 0 L -5.5 -9 L 5.5 -9 Z", fill: "var(--crimson)", transform: "translate(" + cx + ", 39)" }, svg);
        var ilbl = el("text", { x: cx, y: 24, "text-anchor": "middle", "font-family": "var(--mono)", "font-size": "10", "font-weight": "700", fill: "var(--crimson)" }, svg);
        ilbl.textContent = "i=" + step;
      }

      // Bold theorem callout 1: memchr8_none_before bracket over [0 .. step)
      var passedEnd = Math.min(step, stopAt);
      if (passedEnd > 0) {
        var bx2 = startX + passedEnd * cellW - 5;
        el("path", { d: "M " + startX + " 124 L " + startX + " 133 L " + bx2 + " 133 L " + bx2 + " 124", fill: "none", stroke: "var(--sage)", "stroke-width": "1.5" }, svg);
        var midX = Math.max(82, (startX + bx2) / 2);
        var thm1 = el("text", { x: midX, y: 152, "text-anchor": "middle", "font-family": "var(--mono)", "font-size": "10.5", "font-weight": "700", fill: "var(--sage)" }, svg);
        thm1.textContent = "memchr8_none_before";
        var thm1s = el("text", { x: midX, y: 168, "text-anchor": "middle", "font-family": "var(--serif)", "font-style": "italic", "font-size": "12.5", fill: "var(--ink-soft)" }, svg);
        thm1s.textContent = "nothing before i = " + passedEnd + " is '" + target + "'";
      }

      // Bold theorem callout 2: memchr8_hit badge when matched
      if (step >= stopAt && matchIdx !== -1) {
        var hx = Math.min(308, Math.max(245, startX + stopAt * cellW + 46));
        el("rect", { x: hx - 66, y: 138, width: 132, height: 42, rx: "3", fill: "var(--crimson-soft)", stroke: "var(--crimson)", "stroke-width": "1.3", class: "pop-in" }, svg);
        var thm2 = el("text", { x: hx, y: 155, "text-anchor": "middle", "font-family": "var(--mono)", "font-size": "10.5", "font-weight": "700", fill: "var(--crimson)" }, svg);
        thm2.textContent = "memchr8_hit ✓";
        var thm2s = el("text", { x: hx, y: 171, "text-anchor": "middle", "font-family": "var(--mono)", "font-size": "10", fill: "var(--ink)" }, svg);
        thm2s.textContent = "s[" + stopAt + "] = '" + target + "'";
      }

      if (status) {
        if (step < stopAt) {
          status.innerHTML = "Step <code>i = " + step + "</code>: checking <code>s[" + step + "]</code> — prefix holds <strong><code>memchr8_none_before</code></strong>.";
        } else if (matchIdx !== -1) {
          status.innerHTML = "Returns <code>" + stopAt + "</code>: <strong><code>memchr8_none_before</code></strong> + <strong><code>memchr8_hit</code></strong> both established.";
        } else {
          status.innerHTML = "Returns <code>8</code>: entire buffer satisfies <strong><code>memchr8_none_before</code></strong>.";
        }
      }
    }
  });

  var memchrChip = document.getElementById("memchr-call");
  if (memchrChip) {
    memchrChip.addEventListener("click", function () {
      memchrTargetIdx = (memchrTargetIdx + 1) % memchrTargets.length;
      memchrStepper.rebuildAndStart();
    });
  }

  /* ── 5. Sketch 2: get_checked vs. get_unchecked proof erasure ────────── */
  var erasedStepper = makeStepper({
    dotsEl: document.getElementById("dots-erased"),
    replayBtn: document.getElementById("replay-erased"),
    count: function () { return 3; },
    delayMs: 2400,
    endPauseMs: 4000,
    isActive: function () { return inView && activeTab === "erased"; },
    render: function (stage) {
      var svg = document.getElementById("sketch-erased");
      var status = document.getElementById("erased-status");
      if (!svg) return;
      svg.innerHTML = "";

      // Top signature bar
      var sigTitle = el("text", { x: 14, y: 18, "font-family": "var(--mono)", "font-size": "11", "font-weight": "700", fill: stage === 0 ? "var(--ink)" : "var(--crimson)" }, svg);
      sigTitle.textContent = stage === 0 ? "get_checked(xs, i)" : "get_unchecked(xs, i, h)";

      function pill(x, y, w, text, st) {
        var g = el("g", { class: st.cls || "" }, svg);
        el("rect", {
          x: x, y: y, width: w, height: 27, rx: "3",
          fill: st.fill, stroke: st.stroke, "stroke-width": st.sw || "1.1",
          "stroke-dasharray": st.dash || "none", opacity: st.op || "1"
        }, g);
        var t = el("text", {
          x: x + w / 2, y: y + 17.5, "text-anchor": "middle",
          "font-family": "var(--mono)", "font-size": "10.2", "font-weight": st.bold ? "700" : "400",
          fill: st.color, opacity: st.op || "1"
        }, g);
        t.textContent = text;
        return g;
      }

      pill(14, 28, 102, "xs: *u64, len", { fill: "var(--bg)", stroke: "var(--rule-strong)", color: "var(--ink)" });
      pill(124, 28, 56, "i: u64", { fill: "var(--bg)", stroke: "var(--rule-strong)", color: "var(--ink)" });

      if (stage === 0) {
        pill(188, 28, 178, "(no bounds proof)", { fill: "transparent", stroke: "var(--rule-strong)", dash: "3 3", color: "var(--ink-muted)" });
      } else if (stage === 1) {
        pill(188, 28, 178, "h: i.toNat() < xs.len()", {
          fill: "var(--crimson-soft)", stroke: "var(--crimson)", sw: "1.6", color: "var(--crimson)", bold: true, cls: "pop-in"
        });
        var ok = el("text", { x: 277, y: 71, "text-anchor": "middle", "font-family": "var(--serif)", "font-style": "italic", "font-size": "12", fill: "var(--sage)", class: "soft-fade" }, svg);
        ok.textContent = "✓ h automatically discharges xs[i]";
      } else {
        pill(188, 28, 178, "h: i.toNat() < xs.len()", {
          fill: "transparent", stroke: "var(--crimson)", dash: "3 3", color: "var(--crimson)", op: "0.35"
        });
        el("line", { x1: 194, y1: 41.5, x2: 360, y2: 41.5, stroke: "var(--crimson)", "stroke-width": "1.2", "stroke-opacity": "0.7" }, svg);
        var gone = el("text", { x: 277, y: 71, "text-anchor": "middle", "font-family": "var(--serif)", "font-style": "italic", "font-size": "12", fill: "var(--crimson)", class: "pop-in" }, svg);
        gone.textContent = "h erased — 0 registers";
      }

      // Emitted x86-64 panel
      var asmTitle = el("text", { x: 14, y: 88, "font-family": "var(--serif)", "font-style": "italic", "font-size": "12.5", fill: "var(--ink-muted)" }, svg);
      asmTitle.textContent = stage === 0 ? "Compiled x86-64 (runtime bounds check)" : (stage === 1 ? "Checking before codegen…" : "Compiled x86-64 (bare load)");

      el("rect", {
        x: 14, y: 96, width: 352, height: 108, rx: "3",
        fill: "var(--bg-code)",
        stroke: stage === 2 ? "var(--sage)" : "var(--rule-strong)",
        "stroke-width": stage === 2 ? "1.6" : "1.1"
      }, svg);

      function asmRow(y, ins, comment, opts) {
        opts = opts || {};
        var g = el("g", { opacity: opts.op || "1" }, svg);
        if (opts.bg) {
          el("rect", { x: 20, y: y - 13, width: 340, height: 19, rx: "2", fill: opts.bg }, g);
        }
        var t1 = el("text", { x: 28, y: y, "font-family": "var(--mono)", "font-size": "11.5", "font-weight": opts.bold ? "700" : "500", fill: opts.color || "var(--ink)" }, g);
        t1.textContent = ins;
        if (comment) {
          var t2 = el("text", { x: 214, y: y, "font-family": "var(--mono)", "font-size": "9.8", fill: opts.ccolor || "var(--ink-muted)" }, g);
          t2.textContent = comment;
        }
        if (opts.strike) {
          el("line", { x1: 24, y1: y - 4, x2: 205, y2: y - 4, stroke: "var(--crimson)", "stroke-width": "1.3" }, g);
        }
      }

      if (stage === 0) {
        asmRow(118, "cmp  %rsi, %rdx", "; runtime i < len?", { bg: "var(--crimson-soft)", color: "var(--crimson)", bold: true, ccolor: "var(--crimson)" });
        asmRow(140, "jae  .oob", "; branch if out of bounds", { bg: "var(--crimson-soft)", color: "var(--crimson)", bold: true, ccolor: "var(--crimson)" });
        asmRow(164, "mov  (%rdi,%rdx,8), %rax", "; load xs[i]", { bold: true });
        asmRow(186, "ret", "", { bold: true });
      } else if (stage === 1) {
        asmRow(118, "cmp  %rsi, %rdx", "; redundant — proved by h", { op: "0.55", strike: true, color: "var(--crimson)", ccolor: "var(--sage)" });
        asmRow(140, "jae  .oob", "; dead branch", { op: "0.55", strike: true, color: "var(--crimson)", ccolor: "var(--sage)" });
        asmRow(164, "mov  (%rdi,%rdx,8), %rax", "; load xs[i]", { bold: true });
        asmRow(186, "ret", "", { bold: true });
      } else {
        var note = el("text", { x: 28, y: 120, "font-family": "var(--mono)", "font-size": "10", fill: "var(--sage)" }, svg);
        note.textContent = "; %rdi = xs.ptr, %rdx = i  (no cmp, no jae, no h)";
        asmRow(148, "mov  (%rdi,%rdx,8), %rax", "; unchecked bare load ✓", { bg: "var(--sage-soft)", bold: true, ccolor: "var(--sage)" });
        asmRow(174, "ret", "", { bold: true });
      }

      if (status) {
        status.innerHTML = stage === 0
          ? "<strong><code>get_checked</code></strong>: no proof parameter — must emit <code>cmp</code> + <code>jae</code> at run time."
          : stage === 1
            ? "<strong><code>get_unchecked</code></strong>: kernel checks <code>h: i.toNat() &lt; xs.len()</code> at compile time."
            : "<strong>Erased</strong>: proof <code>h</code> and bounds branch vanish — bare <code>mov</code> + <code>ret</code>.";
      }
    }
  });

  /* ── 6. Sketch 3: Midpoint overflow — BOTH naive & safe + ⊢ bv_omega ─── */
  var midStepper = makeStepper({
    dotsEl: document.getElementById("dots-midpoint"),
    replayBtn: document.getElementById("replay-midpoint"),
    count: function () { return 3; },
    delayMs: 2400,
    endPauseMs: 4200,
    isActive: function () { return inView && activeTab === "midpoint"; },
    render: function (stage) {
      var svg = document.getElementById("sketch-midpoint");
      var status = document.getElementById("midpoint-status");
      if (!svg) return;
      svg.innerHTML = "";

      var x0 = 26, x1 = 354, xLo = 224, xHi = 286, xMid = (xLo + xHi) / 2;

      function drawTrack(y, formula, accent) {
        var fText = el("text", {
          x: 190, y: y - 26, "text-anchor": "middle",
          "font-family": "var(--mono)", "font-size": "13", "font-weight": "700",
          fill: accent
        }, svg);
        fText.textContent = formula;

        el("rect", { x: xLo, y: y - 7, width: xHi - xLo, height: 14, fill: "var(--sage-soft)", rx: "2" }, svg);
        el("line", { x1: x0, y1: y, x2: x1, y2: y, stroke: "var(--ink)", "stroke-width": "1.2", "stroke-opacity": "0.7" }, svg);
        el("line", { x1: x0, y1: y - 5, x2: x0, y2: y + 5, stroke: "var(--ink)", "stroke-width": "1.2" }, svg);
        el("line", { x1: x1, y1: y - 5, x2: x1, y2: y + 5, stroke: "var(--ink)", "stroke-width": "1.2" }, svg);
        el("circle", { cx: xLo, cy: y, r: "3", fill: "var(--ink)" }, svg);
        el("circle", { cx: xHi, cy: y, r: "3", fill: "var(--ink)" }, svg);

        var t0 = el("text", { x: x0, y: y + 17, "text-anchor": "middle", "font-family": "var(--mono)", "font-size": "9.5", fill: "var(--ink-muted)" }, svg);
        t0.textContent = "0";
        var tLo = el("text", { x: xLo, y: y + 17, "text-anchor": "middle", "font-family": "var(--mono)", "font-size": "9.5", fill: "var(--ink)" }, svg);
        tLo.textContent = "lo";
        var tHi = el("text", { x: xHi, y: y + 17, "text-anchor": "middle", "font-family": "var(--mono)", "font-size": "9.5", fill: "var(--ink)" }, svg);
        tHi.textContent = "hi";
        var tMax = el("text", { x: x1, y: y + 17, "text-anchor": "end", "font-family": "var(--mono)", "font-size": "9.5", fill: "var(--ink-muted)" }, svg);
        tMax.textContent = "2⁶⁴−1";
      }

      // Top track: Naive (lo + hi) / 2
      drawTrack(58, "(lo + hi) / 2", stage >= 1 ? "var(--crimson)" : "var(--ink-soft)");

      if (stage >= 1) {
        var gWrap = el("g", { class: "pop-in" }, svg);
        el("path", { d: "M " + xHi + " 50 Q 332 16 364 38", fill: "none", stroke: "var(--crimson)", "stroke-width": "1.6", "stroke-dasharray": "4 3" }, gWrap);
        el("path", { d: "M 14 38 Q 28 24 " + (x0 + 4) + " 49", fill: "none", stroke: "var(--crimson)", "stroke-width": "1.6" }, gWrap);
        el("circle", { cx: x0 + 4, cy: 58, r: "5.2", fill: "var(--crimson)", stroke: "var(--bg)", "stroke-width": "1.4" }, gWrap);
        var fail = el("text", { x: x0 + 18, y: 48, "font-family": "var(--mono)", "font-size": "9.8", "font-weight": "700", fill: "var(--crimson)" }, gWrap);
        fail.textContent = "✗ wraps to 0 < lo";
      }

      // Bottom track: Safe lo + (hi - lo) / 2
      drawTrack(144, "lo + (hi − lo) / 2", stage >= 2 ? "var(--sage)" : "var(--ink-soft)");

      if (stage >= 2) {
        var gSafe = el("g", { class: "pop-in" }, svg);
        el("path", { d: "M " + xLo + " 136 Q " + ((xLo + xMid) / 2) + " 120 " + xMid + " 136", fill: "none", stroke: "var(--sage)", "stroke-width": "1.7" }, gSafe);
        el("circle", { cx: xMid, cy: 144, r: "5.2", fill: "var(--sage)", stroke: "var(--bg)", "stroke-width": "1.4" }, gSafe);
        var ok = el("text", { x: xLo - 10, y: 135, "text-anchor": "end", "font-family": "var(--mono)", "font-size": "9.8", "font-weight": "700", fill: "var(--sage)" }, gSafe);
        ok.textContent = "✓ stays in [lo, hi)";
      }

      // Fancy engraved ⊢ bv_omega seal along the bottom
      var sealOp = stage === 2 ? "1" : "0.42";
      var gSeal = el("g", { opacity: sealOp, class: stage === 2 ? "pop-in" : "" }, svg);
      el("line", { x1: 26, y1: 196, x2: 112, y2: 196, stroke: "var(--rule-strong)", "stroke-width": "1" }, gSeal);
      el("line", { x1: 268, y1: 196, x2: 354, y2: 196, stroke: "var(--rule-strong)", "stroke-width": "1" }, gSeal);
      el("rect", { x: 118, y: 183, width: 144, height: 26, rx: "13", fill: stage === 2 ? "var(--crimson-soft)" : "var(--bg)", stroke: "var(--crimson)", "stroke-width": "1.2" }, gSeal);
      var sealTxt = el("text", { x: 190, y: 200, "text-anchor": "middle", "font-family": "var(--mono)", "font-size": "11", "font-weight": "700", fill: "var(--crimson)" }, gSeal);
      sealTxt.textContent = "⊢ bv_omega";

      if (status) {
        status.innerHTML = stage === 0
          ? "Given <code>lo &lt; hi : u64</code> near the top half of 64-bit space…"
          : stage === 1
            ? "<strong>Naive</strong> <code>(lo + hi) / 2</code> overflows mod 2⁶⁴ and wraps to <code>0 &lt; lo</code>."
            : "<strong><code>⊢ bv_omega</code></strong> certifies both the overflow counterexample and the safe formula’s proof.";
      }
    }
  });

  /* ── 7. Sketch 4: Optimizer rewrite trace (slower, poppy/mergy, X-out) ─ */
  var optStepper = makeStepper({
    dotsEl: document.getElementById("dots-optimizer"),
    replayBtn: document.getElementById("replay-optimizer"),
    count: function () { return 5; },
    delayMs: 2500,
    endPauseMs: 4200,
    isActive: function () { return inView && activeTab === "rules"; },
    render: function (stage) {
      var svg = document.getElementById("sketch-optimizer");
      var log = document.getElementById("opt-log");
      if (!svg) return;
      svg.innerHTML = "";

      function node(cx, cy, label, o) {
        o = o || {};
        var w = o.w || 58, h = 28;
        var g = el("g", { class: o.cls || "", opacity: o.op || "1" }, svg);
        el("rect", {
          x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: "4",
          fill: o.fill || "var(--bg)", stroke: o.stroke || "var(--rule-strong)",
          "stroke-width": o.sw || "1.2", "stroke-dasharray": o.dash || "none"
        }, g);
        var t = el("text", {
          x: cx, y: cy + 4.5, "text-anchor": "middle",
          "font-family": "var(--mono)", "font-size": "11.5", "font-weight": o.bold ? "700" : "500",
          fill: o.color || "var(--ink)"
        }, g);
        t.textContent = label;
        return g;
      }

      function edge(x1, y1, x2, y2, o) {
        o = o || {};
        el("line", {
          x1: x1, y1: y1, x2: x2, y2: y2,
          stroke: o.stroke || "var(--rule-strong)", "stroke-width": "1.25",
          "stroke-dasharray": o.dash || "none", opacity: o.op || "1"
        }, svg);
      }

      function crossOut(x, y, w, h) {
        var g = el("g", { class: "pop-in" }, svg);
        el("rect", { x: x, y: y, width: w, height: h, rx: "5", fill: "var(--crimson-soft)", stroke: "var(--crimson)", "stroke-width": "1.2", "stroke-dasharray": "4 3" }, g);
        el("line", { x1: x + 8, y1: y + 8, x2: x + w - 8, y2: y + h - 8, stroke: "var(--crimson)", "stroke-width": "1.8", "stroke-linecap": "round" }, g);
        el("line", { x1: x + w - 8, y1: y + 8, x2: x + 8, y2: y + h - 8, stroke: "var(--crimson)", "stroke-width": "1.8", "stroke-linecap": "round" }, g);
      }

      // Header intuition pill showing current algebraic expression
      var exprs = [
        "s[0] + (n − n)",
        "s[0] + (n − n)   ⟶   s[0] + 0",
        "s[0] + 0",
        "s[0] + 0   ⟶   s[0]",
        "s[0]"
      ];
      var hdr = el("text", { x: 190, y: 17, "text-anchor": "middle", "font-family": "var(--mono)", "font-size": "11", "font-weight": "600", fill: stage === 4 ? "var(--sage)" : "var(--ink-soft)" }, svg);
      hdr.textContent = exprs[stage];

      if (stage === 0) {
        // Stage 0: original clean tree s[0] + (n - n)
        edge(168, 54, 96, 94);
        edge(168, 54, 240, 94);
        edge(240, 122, 196, 146);
        edge(240, 122, 284, 146);
        node(168, 42, "+", { w: 46, bold: true });
        node(96, 106, "s[0]", { w: 66 });
        node(240, 106, "−", { w: 46, bold: true });
        node(196, 154, "n", { w: 44 });
        node(284, 154, "n", { w: 44 });
      } else if (stage === 1) {
        // Stage 1: match sub_self, X out (n - n), pop in replacement 0!
        edge(150, 54, 84, 94);
        edge(150, 54, 214, 94, { dash: "3 3", stroke: "var(--crimson)" });
        edge(214, 122, 176, 146, { op: "0.35" });
        edge(214, 122, 252, 146, { op: "0.35" });
        node(150, 42, "+", { w: 46, bold: true });
        node(84, 106, "s[0]", { w: 66 });
        node(214, 106, "−", { w: 44, op: "0.38" });
        node(176, 154, "n", { w: 40, op: "0.38" });
        node(252, 154, "n", { w: 40, op: "0.38" });
        crossOut(152, 86, 124, 84);
        // Arrow + popped replacement 0
        el("path", { d: "M 280 120 Q 302 104 316 112", fill: "none", stroke: "var(--crimson)", "stroke-width": "1.6", class: "pop-in" }, svg);
        node(340, 114, "0", { w: 44, fill: "var(--crimson-soft)", stroke: "var(--crimson)", sw: "1.8", color: "var(--crimson)", bold: true, cls: "pop-in" });
        var r1 = el("text", { x: 332, y: 146, "text-anchor": "middle", "font-family": "var(--serif)", "font-style": "italic", "font-size": "11.5", fill: "var(--crimson)", class: "soft-fade" }, svg);
        r1.textContent = "by sub_self";
      } else if (stage === 2) {
        // Stage 2: cleanly merged s[0] + 0
        edge(190, 62, 124, 114);
        edge(190, 62, 256, 114);
        node(190, 50, "+", { w: 48, bold: true, cls: "soft-fade" });
        node(124, 124, "s[0]", { w: 68 });
        node(256, 124, "0", { w: 48, fill: "var(--crimson-soft)", stroke: "var(--crimson)", color: "var(--crimson)", bold: true, cls: "pop-in" });
      } else if (stage === 3) {
        // Stage 3: match add_zero, X out (+ 0), pop s[0] forward!
        edge(152, 62, 92, 114, { op: "0.4" });
        edge(152, 62, 212, 114, { dash: "3 3", stroke: "var(--crimson)", op: "0.45" });
        node(152, 50, "+", { w: 46, op: "0.4" });
        node(92, 124, "s[0]", { w: 64, stroke: "var(--sage)", sw: "1.6", bold: true });
        node(212, 124, "0", { w: 44, op: "0.35" });
        crossOut(124, 32, 116, 110);
        el("path", { d: "M 244 88 Q 272 74 288 84", fill: "none", stroke: "var(--crimson)", "stroke-width": "1.6", class: "pop-in" }, svg);
        node(324, 88, "s[0]", { w: 68, fill: "var(--sage-soft)", stroke: "var(--sage)", sw: "1.8", color: "var(--ink)", bold: true, cls: "pop-in" });
        var r2 = el("text", { x: 320, y: 122, "text-anchor": "middle", "font-family": "var(--serif)", "font-style": "italic", "font-size": "11.5", fill: "var(--crimson)", class: "soft-fade" }, svg);
        r2.textContent = "by add_zero";
      } else {
        // Stage 4: final collapsed single node s[0]
        node(190, 82, "s[0]", { w: 96, fill: "var(--sage-soft)", stroke: "var(--sage)", sw: "2", color: "var(--ink)", bold: true, cls: "pop-in" });
        var done = el("text", { x: 190, y: 126, "text-anchor": "middle", "font-family": "var(--serif)", "font-style": "italic", "font-size": "13", fill: "var(--sage)", class: "soft-fade" }, svg);
        done.textContent = "✓ subtraction & addition removed — replay checked by kernel";
      }

      if (log) {
        log.innerHTML =
          '<div class="log-line' + (stage >= 1 ? ' lit' : '') + '">t9 = t1 - t1 = 0   <span class="log-rule">by sub_self</span></div>' +
          '<div class="log-line' + (stage >= 3 ? ' lit' : '') + '">t10 = t8 + 0 = t8  <span class="log-rule">by add_zero</span></div>';
      }
    }
  });

  /* ── 8. Tab switching + Viewport-Gated Start (IntersectionObserver) ──── */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab-btn"));
  var panels = Array.prototype.slice.call(document.querySelectorAll(".specimen-panel"));
  var steppers = {
    memchr: memchrStepper,
    erased: erasedStepper,
    midpoint: midStepper,
    rules: optStepper
  };

  function stopAll() {
    Object.keys(steppers).forEach(function (k) { steppers[k].stop(); });
  }

  function activateTab(id) {
    stopAll();
    activeTab = id;
    tabs.forEach(function (t) {
      t.setAttribute("aria-selected", t.dataset.tab === id ? "true" : "false");
    });
    panels.forEach(function (p) {
      p.classList.toggle("active", p.id === "panel-" + id);
    });
    if (inView) {
      steppers[id].start(true);
    } else {
      steppers[id].showStatic();
    }
    refreshPens();
  }

  tabs.forEach(function (t, idx) {
    t.addEventListener("click", function () { activateTab(t.dataset.tab); });
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        var next = tabs[(idx + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
        activateTab(next.dataset.tab);
        next.focus();
      }
    });
  });

  // Render initial resting frames before scrolling into view
  Object.keys(steppers).forEach(function (k) { steppers[k].showStatic(); });

  // Wait until #specimens is properly visible in viewport before starting animations!
  var specSection = document.getElementById("specimens");
  if (specSection && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      var vis = entries.some(function (e) { return e.isIntersecting; });
      if (vis && !inView) {
        inView = true;
        steppers[activeTab].start(true);
      } else if (!vis && inView) {
        inView = false;
        stopAll();
      }
    }, { threshold: 0.35 });
    io.observe(specSection);
  } else if (specSection) {
    inView = true;
    steppers[activeTab].start(true);
  }

  /* ── 9. Chapter III: Constructive Reals (exp, exp' = exp, log) ──────── */
  var mathInView = false;
  var mathStepper = makeStepper({
    dotsEl: document.getElementById("dots-math"),
    replayBtn: document.getElementById("replay-math"),
    count: function () { return 4; },
    delayMs: 2500,
    endPauseMs: 4200,
    isActive: function () { return mathInView; },
    render: function (stage) {
      var svg = document.getElementById("sketch-math");
      var status = document.getElementById("math-status");
      if (!svg) return;
      svg.innerHTML = "";

      var ox = 126, oy = 172, sc = 46;
      function sx(x) { return ox + x * sc; }
      function sy(y) { return oy - y * sc; }

      // Subtle engraved coordinate axes & ticks
      el("line", { x1: 24, y1: oy, x2: 356, y2: oy, stroke: "var(--rule-strong)", "stroke-width": "1" }, svg);
      el("line", { x1: ox, y1: 14, x2: ox, y2: 208, stroke: "var(--rule-strong)", "stroke-width": "1" }, svg);
      [-1, 1, 2, 3, 4].forEach(function (tx) {
        var x = sx(tx);
        el("line", { x1: x, y1: oy - 3, x2: x, y2: oy + 3, stroke: "var(--rule-strong)", "stroke-width": "1" }, svg);
        if (tx > 0 && tx <= 3) {
          var lbl = el("text", { x: x, y: oy + 14, "text-anchor": "middle", "font-family": "var(--mono)", "font-size": "9", fill: "var(--ink-muted)" }, svg);
          lbl.textContent = String(tx);
        }
      });
      [1, 2, 3].forEach(function (ty) {
        var y = sy(ty);
        el("line", { x1: ox - 3, y1: y, x2: ox + 3, y2: y, stroke: "var(--rule-strong)", "stroke-width": "1" }, svg);
        var lbl = el("text", { x: ox - 9, y: y + 3, "text-anchor": "end", "font-family": "var(--mono)", "font-size": "9", fill: "var(--ink-muted)" }, svg);
        lbl.textContent = String(ty);
      });

      // Dashed reflection axis y = x
      el("line", {
        x1: sx(-0.65), y1: sy(-0.65), x2: sx(3.25), y2: sy(3.25),
        stroke: "var(--rule-strong)", "stroke-width": "1", "stroke-dasharray": "4 4",
        opacity: stage === 3 ? "0.95" : "0.45"
      }, svg);
      var yxLbl = el("text", {
        x: sx(2.85), y: sy(3.05), "font-family": "var(--serif)", "font-style": "italic",
        "font-size": "11", fill: "var(--ink-muted)", opacity: stage === 3 ? "0.95" : "0.55"
      }, svg);
      yxLbl.textContent = "y = x";

      // Plot y = exp(x) for x in [-2.05, 1.18]
      var expPts = [];
      for (var i = 0; i <= 48; i++) {
        var xv = -2.05 + (3.23 * i) / 48;
        var yv = Math.exp(xv);
        expPts.push((i === 0 ? "M " : "L ") + sx(xv).toFixed(1) + " " + sy(yv).toFixed(1));
      }
      el("path", { d: expPts.join(" "), fill: "none", stroke: "var(--ink)", "stroke-width": "1.8", "stroke-linecap": "round" }, svg);
      var expLbl = el("text", {
        x: sx(1.25), y: sy(3.02), "font-family": "var(--serif)", "font-style": "italic",
        "font-size": "12.5", fill: "var(--ink)"
      }, svg);
      expLbl.textContent = "exp(x)";

      // Base intercept (0, 1)
      el("circle", { cx: sx(0), cy: sy(1), r: "2.6", fill: "var(--bg)", stroke: "var(--ink)", "stroke-width": "1.3" }, svg);

      var x0 = 0.72, y0 = Math.exp(x0);
      var px = sx(x0), py = sy(y0);

      // Stage 1: Nested Cauchy rational error boxes around (x0, exp(x0))
      if (stage === 1) {
        var gBox = el("g", { class: "pop-in" }, svg);
        [24, 14, 7].forEach(function (r, idx) {
          el("rect", {
            x: px - r, y: py - r, width: r * 2, height: r * 2, rx: "2",
            fill: idx === 2 ? "var(--crimson-soft)" : "none",
            stroke: "var(--crimson)",
            "stroke-width": idx === 2 ? "1.3" : "0.95",
            "stroke-dasharray": idx < 2 ? "3 2.5" : "none",
            opacity: String(0.4 + idx * 0.28)
          }, gBox);
        });
        var bLbl = el("text", {
          x: px + 30, y: py - 6, "font-family": "var(--mono)", "font-size": "9.5",
          "font-weight": "600", fill: "var(--crimson)"
        }, gBox);
        bLbl.textContent = "|qₖ − y| ≤ 2⁻ᵏ";
        var bSub = el("text", {
          x: px + 30, y: py + 8, "font-family": "var(--serif)", "font-style": "italic",
          "font-size": "11", fill: "var(--ink-soft)"
        }, gBox);
        bSub.textContent = "computable modulus";
      }

      // Stage 2: Exact subtangent right triangle (base = 1, rise = exp(x0)) + tangent line
      if (stage >= 2) {
        var gTan = el("g", { class: stage === 2 ? "pop-in" : "", opacity: stage === 2 ? "1" : "0.3" }, svg);
        var xFoot = sx(x0 - 1);
        el("polygon", {
          points: xFoot.toFixed(1) + "," + oy + " " + px.toFixed(1) + "," + oy + " " + px.toFixed(1) + "," + py.toFixed(1),
          fill: "var(--crimson-soft)", stroke: "var(--crimson)", "stroke-width": "1", "stroke-dasharray": "3 2.5"
        }, gTan);
        // Tangent line extending slightly past both ends
        var tX1 = x0 - 1.24, tY1 = y0 * (1 + (tX1 - x0));
        var tX2 = x0 + 0.42, tY2 = y0 * (1 + (tX2 - x0));
        el("line", {
          x1: sx(tX1), y1: sy(tY1), x2: sx(tX2), y2: sy(tY2),
          stroke: "var(--crimson)", "stroke-width": "1.65", "stroke-linecap": "round"
        }, gTan);
        if (stage === 2) {
          var runLbl = el("text", {
            x: (xFoot + px) / 2, y: oy + 14, "text-anchor": "middle",
            "font-family": "var(--mono)", "font-size": "9.5", "font-weight": "700", fill: "var(--crimson)"
          }, gTan);
          runLbl.textContent = "1";
          var riseLbl = el("text", {
            x: px + 8, y: (oy + py) / 2 + 4,
            "font-family": "var(--serif)", "font-style": "italic", "font-size": "11.5", fill: "var(--crimson)"
          }, gTan);
          riseLbl.textContent = "exp(x₀)";
          var dLbl = el("text", {
            x: sx(2.75), y: sy(1.65), "text-anchor": "middle",
            "font-family": "var(--mono)", "font-size": "10", "font-weight": "600", fill: "var(--crimson)"
          }, gTan);
          dLbl.textContent = "exp′ = exp";
        }
      }

      // Stage 3: Plot y = log(x) in sage + perpendicular reflection across y = x
      if (stage === 3) {
        var logPts = [];
        for (var j = 0; j <= 48; j++) {
          var lx = 0.42 + (4.25 * j) / 48;
          var ly = Math.log(lx);
          logPts.push((j === 0 ? "M " : "L ") + sx(lx).toFixed(1) + " " + sy(ly).toFixed(1));
        }
        var gLog = el("g", { class: "pop-in" }, svg);
        el("path", { d: logPts.join(" "), fill: "none", stroke: "var(--sage)", "stroke-width": "1.85", "stroke-linecap": "round" }, gLog);
        var logLbl = el("text", {
          x: sx(3.65), y: sy(1.66), "font-family": "var(--serif)", "font-style": "italic",
          "font-size": "12.5", fill: "var(--sage)"
        }, gLog);
        logLbl.textContent = "log(x)";

        var qx = sx(y0), qy = sy(x0);
        el("line", {
          x1: px, y1: py, x2: qx, y2: qy,
          stroke: "var(--crimson)", "stroke-width": "1.4", "stroke-dasharray": "4 3"
        }, gLog);
        el("circle", { cx: qx, cy: qy, r: "4.6", fill: "var(--sage)", stroke: "var(--bg)", "stroke-width": "1.4" }, gLog);
        var qTxt = el("text", {
          x: qx + 8, y: qy + 15, "font-family": "var(--mono)", "font-size": "9.2",
          "font-weight": "600", fill: "var(--sage)"
        }, gLog);
        qTxt.textContent = "(y, log y)";
        var invTxt = el("text", {
          x: sx(3.35), y: sy(0.28), "text-anchor": "middle",
          "font-family": "var(--mono)", "font-size": "9.8", "font-weight": "700", fill: "var(--crimson)"
        }, gLog);
        invTxt.textContent = "exp(log y) ≈ y";
      }

      // Highlight point P = (x0, exp(x0)) on stages >= 1
      if (stage >= 1) {
        el("circle", { cx: px, cy: py, r: "4.6", fill: "var(--crimson)", stroke: "var(--bg)", "stroke-width": "1.4" }, svg);
      }

      if (status) {
        status.innerHTML = stage === 0
          ? "Constructive <code>exp(x)</code> defined directly from rational partial sums."
          : stage === 1
            ? "<strong><code>CReal::cauchy_complete</code></strong>: limits carry explicit <code>2⁻ᵏ</code> rational witnesses, with no choice axiom."
            : stage === 2
              ? "<strong><code>CReal::exp_deriv</code></strong>: unit subtangent gives slope <code>exp(x₀)</code> uniformly on bounded domains."
              : "<strong><code>CReal::exp_log</code></strong>: reflecting across <code>y = x</code> pairs <code>exp</code> and <code>log</code> as inverses.";
      }
    }
  });

  mathStepper.showStatic();
  var mathSection = document.getElementById("math");
  if (mathSection && "IntersectionObserver" in window) {
    var ioMath = new IntersectionObserver(function (entries) {
      var vis = entries.some(function (e) { return e.isIntersecting; });
      if (vis && !mathInView) {
        mathInView = true;
        mathStepper.start(true);
      } else if (!vis && mathInView) {
        mathInView = false;
        mathStepper.stop();
      }
    }, { threshold: 0.35 });
    ioMath.observe(mathSection);
  } else if (mathSection) {
    mathInView = true;
    mathStepper.start(true);
  }

  /* ── 10. Watercolour wash behind the Heather column ──────────────────── */
  var layoutWash = function () {};
  (function initWash() {
    var table = document.querySelector(".compare");
    var frame = table && table.closest(".compare-frame");
    var head = table && table.querySelector("thead th.col-heather");
    if (!frame || !head) return;

    var wash = document.createElement("div");
    wash.className = "wash";
    wash.setAttribute("aria-hidden", "true");
    frame.insertBefore(wash, table);
    document.documentElement.classList.add("has-wash");

    var lastKey = "";
    layoutWash = function () {
      var fr = frame.getBoundingClientRect();
      var tr = table.getBoundingClientRect();
      var cr = head.getBoundingClientRect();
      if (!cr.width) return;
      // `pad` is room for the wobbling edge; the wash stops at the table's right
      // edge so it never adds to what the scrolling wrapper has to scroll.
      var pad = 12;
      var left = Math.round(cr.left - fr.left - pad - 5);
      var top = Math.round(cr.top - fr.top - pad - 7);
      var W = Math.round(tr.right - fr.left - left);
      var H = Math.round(tr.bottom - cr.top + 14 + pad * 2);
      var key = [left, top, W, H].join(",");
      if (key === lastKey) return;
      lastKey = key;
      wash.style.left = left + "px";
      wash.style.top = top + "px";
      wash.style.width = W + "px";
      wash.style.height = H + "px";
      var rw = W - pad - 9, rh = H - pad * 2;
      var warp = '<feTurbulence type="fractalNoise" baseFrequency="0.007 0.011" numOctaves="2" seed="11" result="warp"/>' +
        '<feDisplacementMap in="SourceGraphic" in2="warp" scale="34" xChannelSelector="R" yChannelSelector="G" result="shape"/>';
      var region = 'filterUnits="userSpaceOnUse" x="0" y="0" width="' + W + '" height="' + H + '" color-interpolation-filters="sRGB"';
      wash.innerHTML =
        '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><defs>' +
        // Fill: wobble the edge, then let slow noise pool the pigment and fine noise grain it.
        '<filter id="wash-fill" ' + region + '>' + warp +
          '<feTurbulence type="fractalNoise" baseFrequency="0.019 0.027" numOctaves="4" seed="4" result="slow"/>' +
          '<feColorMatrix in="slow" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.25 1.27" result="pool"/>' +
          '<feComposite in="shape" in2="pool" operator="in" result="pooled"/>' +
          '<feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="2" result="fine"/>' +
          '<feColorMatrix in="fine" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 1.3" result="grain"/>' +
          '<feComposite in="pooled" in2="grain" operator="in"/>' +
        '</filter>' +
        // Rim: pigment gathers where the wash dried, along the same wobbling edge.
        '<filter id="wash-rim" ' + region + '>' + warp + '<feGaussianBlur in="shape" stdDeviation="1.1"/></filter>' +
        '</defs>' +
        '<rect class="wash-fill" filter="url(#wash-fill)" x="' + pad + '" y="' + pad + '" width="' + rw + '" height="' + rh + '" rx="9"/>' +
        '<rect class="wash-glaze" filter="url(#wash-fill)" x="' + (pad + 10) + '" y="' + (pad + 4) + '" width="' + Math.round(rw * 0.78) + '" height="' + Math.round(rh * 0.6) + '" rx="30"/>' +
        '<rect class="wash-rim" filter="url(#wash-rim)" x="' + pad + '" y="' + pad + '" width="' + rw + '" height="' + rh + '" rx="9"/>' +
        '</svg>';
    };
    layoutWash();

    if (reduced || !("IntersectionObserver" in window)) {
      wash.classList.add("painted");
    } else {
      var ioWash = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) {
          wash.classList.add("painted");
          ioWash.disconnect();
        }
      }, { threshold: 0.3 });
      ioWash.observe(table);
    }
  })();

  /* ── 11. Pen strokes under `.pen` phrases ────────────────────────────── */
  var penEls = Array.prototype.slice.call(document.querySelectorAll(".pen"));

  function seededRandom(str) {
    var seed = 2166136261;
    for (var i = 0; i < str.length; i++) seed = Math.imul(seed ^ str.charCodeAt(i), 16777619);
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // One pass of a pen: a tapered ribbon along a slightly unsteady line that
  // presses in at the start and lifts away at the end.
  function penPath(W, H, k, rnd) {
    var a1 = (rnd() - 0.5) * 2.6 * k;
    var a2 = (rnd() - 0.5) * 1.3 * k;
    var p1 = rnd() * 2, p2 = rnd() * 6;
    var lift = (0.6 + rnd() * 1.3) * k;
    var n = Math.max(12, Math.round(W / 7));
    var top = [], bot = [];
    for (var i = 0; i <= n; i++) {
      var u = i / n;
      var x = 1.5 * k + u * (W - 3 * k);
      var cy = H / 2 + a1 * Math.sin(u * Math.PI * 1.25 + p1) + a2 * Math.sin(u * Math.PI * 3.3 + p2) - lift * u * u;
      var th = (0.3 + 1.5 * Math.pow(Math.sin(Math.PI * (0.04 + u * 0.94)), 0.5) * (1 - 0.4 * u)) * k;
      top.push(x.toFixed(1) + " " + (cy - th / 2).toFixed(2));
      bot.unshift(x.toFixed(1) + " " + (cy + th / 2).toFixed(2));
    }
    return "M " + top.concat(bot).join(" L ") + " Z";
  }

  function refreshPens() {
    penEls.forEach(function (span, pi) {
      var old = span.querySelectorAll(".pen-stroke");
      for (var o = 0; o < old.length; o++) span.removeChild(old[o]);
      var rects = Array.prototype.slice.call(span.getClientRects()).filter(function (r) { return r.width > 4; });
      if (!rects.length) return;
      var fs = parseFloat(window.getComputedStyle(span).fontSize) || 18;
      var k = fs / 18;
      var rnd = seededRandom(span.textContent + pi);
      rects.forEach(function (r, i) {
        var padX = 4 * k, H = 10 * k, W = r.width + padX * 2;
        var svg = el("svg", { class: "pen-stroke", width: W.toFixed(1), height: H.toFixed(1), viewBox: "0 0 " + W.toFixed(1) + " " + H.toFixed(1), "aria-hidden": "true" });
        el("path", { d: penPath(W, H, k, rnd) }, svg);
        svg.style.setProperty("--d", (i * 430) + "ms");
        span.appendChild(svg);
        // Where an absolutely positioned child of a wrapped inline lands is
        // browser-defined, so measure and correct rather than assume.
        var at = svg.getBoundingClientRect();
        svg.style.left = (r.left - padX - at.left) + "px";
        svg.style.top = (r.bottom - fs * 0.12 - H / 2 - at.top) + "px";
      });
    });
  }
  refreshPens();

  if (reduced || !("IntersectionObserver" in window)) {
    penEls.forEach(function (p) { p.classList.add("inked"); });
  } else {
    var ioPen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("inked");
          ioPen.unobserve(e.target);
        }
      });
    }, { threshold: 0.9, rootMargin: "0px 0px -10% 0px" });
    penEls.forEach(function (p) { ioPen.observe(p); });
  }

  /* ── 12. Sprig dividers: chapter n carries n bells ───────────────────── */
  (function initSprigs() {
    var heads = Array.prototype.slice.call(document.querySelectorAll(".chapter-head"));
    if (!heads.length) return;
    document.documentElement.classList.add("has-sprigs");

    var leafT = [0.06, 0.15, 0.26, 0.37, 0.63, 0.73, 0.84, 0.93];
    var bellT = [0.79, 0.67, 0.89, 0.30, 0.20, 0.955];
    var bellTilt = [-10, 9, -18, 12, -6, -24];
    var sprigs = [];

    heads.forEach(function (head, idx) {
      var rubric = head.querySelector(".rubric");
      if (!rubric) return;
      var s = idx % 2 ? -1 : 1;
      var P = [{ x: 8, y: 20 + 2 * s }, { x: 98, y: 20 - 9 * s }, { x: 224, y: 20 + 9 * s }, { x: 312, y: 20 - 4 * s }];
      function at(t) {
        var u = 1 - t;
        return {
          x: u * u * u * P[0].x + 3 * u * u * t * P[1].x + 3 * u * t * t * P[2].x + t * t * t * P[3].x,
          y: u * u * u * P[0].y + 3 * u * u * t * P[1].y + 3 * u * t * t * P[2].y + t * t * t * P[3].y
        };
      }
      function angle(t) {
        var u = 1 - t;
        return Math.atan2(
          3 * u * u * (P[1].y - P[0].y) + 6 * u * t * (P[2].y - P[1].y) + 3 * t * t * (P[3].y - P[2].y),
          3 * u * u * (P[1].x - P[0].x) + 6 * u * t * (P[2].x - P[1].x) + 3 * t * t * (P[3].x - P[2].x)
        );
      }

      var svg = el("svg", { class: "sprig", viewBox: "0 0 320 50", "aria-hidden": "true" });
      el("path", {
        class: "sprig-stem", pathLength: "1",
        d: "M " + P[0].x + " " + P[0].y + " C " + P[1].x + " " + P[1].y + ", " + P[2].x + " " + P[2].y + ", " + P[3].x + " " + P[3].y
      }, svg);

      var nBells = Math.min(idx + 1, bellT.length);
      leafT.forEach(function (t, i) {
        var up = i % 2 === 0;
        // Bells hang below the stem, so a needle that shares their spot goes above.
        for (var b = 0; b < nBells; b++) if (Math.abs(bellT[b] - t) < 0.05) up = true;
        var p = at(t);
        var a0 = angle(t) + (up ? -1 : 1) * (0.62 + (i % 3) * 0.08);
        var len = 9.5 + (i % 3);
        var ex = p.x + Math.cos(a0) * len, ey = p.y + Math.sin(a0) * len;
        var d = "M " + p.x.toFixed(1) + " " + p.y.toFixed(1) + " L " + ex.toFixed(1) + " " + ey.toFixed(1);
        for (var q = 1; q <= 2; q++) {
          var f = q / 2.6;
          var lx = p.x + (ex - p.x) * f, ly = p.y + (ey - p.y) * f;
          var ll = 3.6 - q * 0.6;
          d += " M " + lx.toFixed(1) + " " + ly.toFixed(1) + " l " + (Math.cos(a0 - 0.6) * ll).toFixed(1) + " " + (Math.sin(a0 - 0.6) * ll).toFixed(1);
          d += " M " + lx.toFixed(1) + " " + ly.toFixed(1) + " l " + (Math.cos(a0 + 0.6) * ll).toFixed(1) + " " + (Math.sin(a0 + 0.6) * ll).toFixed(1);
        }
        el("path", {
          class: "sprig-leaf", d: d,
          style: "--ox:" + p.x.toFixed(1) + "px;--oy:" + p.y.toFixed(1) + "px;--d:" + Math.round(120 + t * 1000) + "ms"
        }, svg);
      });

      for (var b = 0; b < nBells; b++) {
        var bp = at(bellT[b]);
        bell(svg, bp.x, bp.y, angle(bellT[b]) * 180 / Math.PI + bellTilt[b], 0.6, "sprig-bell", 420 + bellT[b] * 1000);
      }

      head.insertBefore(svg, rubric.nextSibling);
      sprigs.push(svg);
    });

    if (reduced || !("IntersectionObserver" in window)) {
      sprigs.forEach(function (sv) { sv.classList.add("grown"); });
    } else {
      var ioSprig = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("grown");
            ioSprig.unobserve(e.target);
          }
        });
      }, { threshold: 0.8, rootMargin: "0px 0px -6% 0px" });
      sprigs.forEach(function (sv) { ioSprig.observe(sv); });
    }
  })();

  /* ── 13. Charts: bars grow in when their figure scrolls into view ────── */
  (function initFigures() {
    var figs = Array.prototype.slice.call(document.querySelectorAll(".bench"));
    if (!figs.length || reduced || !("IntersectionObserver" in window)) return;
    figs.forEach(function (f) { f.classList.add("pre"); });
    var ioFig = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.remove("pre");
          ioFig.unobserve(e.target);
        }
      });
    }, { threshold: 0.25 });
    figs.forEach(function (f) { ioFig.observe(f); });
  })();

  /* ── 14. Keep measured overlays in step with layout ──────────────────── */
  var relayoutTimer = null;
  function relayout() {
    if (relayoutTimer) clearTimeout(relayoutTimer);
    relayoutTimer = setTimeout(function () {
      relayoutTimer = null;
      layoutWash();
      refreshPens();
    }, 120);
  }
  // Sprigs were inserted after the first measurements, and webfonts shift text.
  relayout();
  window.addEventListener("resize", relayout);
  window.addEventListener("load", relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
})();

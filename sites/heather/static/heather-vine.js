(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  const motion = matchMedia("(prefers-reduced-motion: reduce)");

  const theme = document.querySelector(".theme-btn");
  const root = document.documentElement;
  theme.hidden = false;
  theme.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    try { localStorage.setItem("theme", root.dataset.theme); } catch {}
  });

  const menu = document.querySelector(".menu-btn");
  menu.hidden = false;
  function closeMenu() { menu.setAttribute("aria-expanded", "false"); }
  document.addEventListener("click", event => {
    if (event.target === menu) {
      menu.setAttribute("aria-expanded", menu.getAttribute("aria-expanded") !== "true");
    } else closeMenu();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      closeMenu();
      menu.focus();
    }
  });
  document.querySelector(".topnav").addEventListener("focusout", event => {
    if (!event.currentTarget.contains(event.relatedTarget)) closeMenu();
  });

  /* Charts: bars grow in when their figure scrolls into view */
  (function initFigures() {
    var figs = Array.prototype.slice.call(document.querySelectorAll(".bench"));
    if (!figs.length || motion.matches || !("IntersectionObserver" in window)) return;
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

  if (!document.querySelector(".hero")) return;

  // The drawing stays fixed. Only the transparent tangent layer moves.
  function followStem() {
    const box = document.querySelector(".drawing");
    const line = box.querySelector(".indicator");
    // Control points in botany.svg's 660 × 540 viewBox.
    const home = .44;
    let current = home, target = home, frame = 0, last = 0, returning;
    let bounds;

    function cubic(t, a, b, c, d) {
      const u = 1 - t;
      return u*u*u*a + 3*u*u*t*b + 3*u*t*t*c + t*t*t*d;
    }
    const x = t => cubic(t, 86, 381, 350, 551);
    const y = t => cubic(t, 486, 387, 151, 59);
    function draw(t) {
      const angle = Math.atan2(y(t+.0001) - y(t-.0001), x(t+.0001) - x(t-.0001));
      line.style.transform = `translate3d(${x(t)/6.6-50}%, ${y(t)/5.4-50}%, 0) rotate(${angle}rad)`;
    }
    function advance(now) {
      const dt = last ? Math.min(now - last, 48) : 16;
      last = now;
      if (returning) {
        const u = Math.min(1, (returning.elapsed += dt) / returning.duration);
        current = returning.from + (home - returning.from) * u*u*(3 - 2*u);
        if (u === 1) { current = home; returning = null; }
      } else {
        const delta = target - current;
        const limit = dt * .0016;
        current += Math.max(-limit, Math.min(limit, delta * (1 - Math.exp(-dt/84))));
        if (Math.abs(target - current) < .00018) current = target;
      }
      draw(current);
      if (current !== target) frame = requestAnimationFrame(advance);
      else frame = last = 0;
    }
    function aim(t) {
      target = t;
      if (!frame && current !== target) frame = requestAnimationFrame(advance);
    }
    function move(event) {
      if (motion.matches || !event.isPrimary) return;
      bounds ??= box.getBoundingClientRect();
      returning = null;
      const px = (event.clientX - bounds.left) * 660 / bounds.width;
      let lo = .04, hi = .96;
      for (let i = 0; i < 13; i++) {
        const mid = (lo + hi)/2;
        if (x(mid) < px) lo = mid;
        else hi = mid;
      }
      aim((lo + hi)/2);
    }
    function release() {
      bounds = null;
      if (current !== home && !returning) {
        returning = { from: current, elapsed: 0, duration: 2000 + Math.abs(home - current)*3300 };
      }
      aim(home);
    }
    function reset() {
      cancelAnimationFrame(frame);
      bounds = returning = null;
      frame = last = 0;
      current = target = home;
      line.style.removeProperty("transform");
    }
    box.addEventListener("pointerenter", move);
    box.addEventListener("pointermove", move, { passive: true });
    for (const event of ["pointerleave", "pointercancel", "pointerup"]) {
      box.addEventListener(event, e => { if (e.isPrimary && (event !== "pointerup" || e.pointerType === "touch")) release(); });
    }
    window.addEventListener("resize", () => { bounds = null; });
    motion.addEventListener("change", reset);
    document.addEventListener("visibilitychange", () => { if (document.hidden) reset(); });
  }
  followStem();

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

  /* Shared Stepper Controller (dots + pause + replay + auto-loop) */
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
      if (paused || motion.matches) return;
      var last = cfg.count() - 1;
      var wait = (step >= last) ? (cfg.endPauseMs || 3800) : (cfg.delayMs || 1800);
      timer = setTimeout(function () {
        if (motion.matches || paused || !cfg.isActive()) return;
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
      if (motion.matches) step = cfg.count() - 1;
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

  /* Sketch 1: memchr8 (with explicit theorem callouts) */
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

  /* Sketch 2: get_checked vs. get_unchecked proof erasure */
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
      asmTitle.textContent = stage === 0 ? "x86-64 excerpt (runtime bounds check)" : (stage === 1 ? "Checking before codegen…" : "Compiled x86-64 (bare load)");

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
        asmRow(164, "mov  (%rdi,%rdx,8), %rcx", "; load xs[i]", { bold: true });
        asmRow(186, "mov  %rcx, %rax", "; return value", { bold: true });
      } else if (stage === 1) {
        asmRow(118, "cmp  %rsi, %rdx", "; redundant — proved by h", { op: "0.55", strike: true, color: "var(--crimson)", ccolor: "var(--sage)" });
        asmRow(140, "jae  .oob", "; dead branch", { op: "0.55", strike: true, color: "var(--crimson)", ccolor: "var(--sage)" });
        asmRow(164, "mov  (%rdi,%rdx,8), %rcx", "; load xs[i]", { bold: true });
        asmRow(186, "mov  %rcx, %rax", "; return value", { bold: true });
      } else {
        var note = el("text", { x: 28, y: 120, "font-family": "var(--mono)", "font-size": "10", fill: "var(--sage)" }, svg);
        note.textContent = "; %rdi = xs.ptr, %rdx = i  (no cmp, no jae, no h)";
        asmRow(145, "mov  (%rdi,%rdx,8), %rcx", "; unchecked load ✓", { bg: "var(--sage-soft)", bold: true, ccolor: "var(--sage)" });
        asmRow(167, "mov  %rcx, %rax", "; return value", { bold: true });
        asmRow(189, "ret", "", { bold: true });
      }

      if (status) {
        status.innerHTML = stage === 0
          ? "<strong><code>get_checked</code></strong>: no proof parameter — must emit <code>cmp</code> + <code>jae</code> at run time."
          : stage === 1
            ? "<strong><code>get_unchecked</code></strong>: kernel checks <code>h: i.toNat() &lt; xs.len()</code> at compile time."
            : "<strong>Erased</strong>: proof <code>h</code> and bounds branch vanish — the load remains.";
      }
    }
  });

  /* Sketch 3: Midpoint overflow — BOTH naive & safe + ⊢ bv_omega */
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

  /* Sketch 4: Optimizer rewrite trace (slower, poppy/mergy, X-out) */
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

  /* Tab switching + Viewport-Gated Start (IntersectionObserver) */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab-btn"));
  var panels = Array.prototype.slice.call(document.querySelectorAll("#specimens .specimen-panel"));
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
      t.tabIndex = t.dataset.tab === id ? 0 : -1;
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
  }

  tabs.forEach(function (t, idx) {
    t.tabIndex = idx ? -1 : 0;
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

  // Tall mobile sections may never reach a fixed percentage of visibility.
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
    });
    io.observe(specSection);
  } else if (specSection) {
    inView = true;
    steppers[activeTab].start(true);
  }

  /* Constructive Reals (exp, exp' = exp, log) */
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

  motion.addEventListener("change", () => {
    if (inView) steppers[activeTab].start(true);
    if (mathInView) mathStepper.start(true);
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
    });
    ioMath.observe(mathSection);
  } else if (mathSection) {
    mathInView = true;
    mathStepper.start(true);
  }

})();

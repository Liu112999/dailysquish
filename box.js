window.DS_SOUNDS={"fruit":{"strawberry":[0.06,1.04],"apples":[1.22,1.02],"watermelon":[2.36,1.12],"pineapple":[3.6,1.06],"durian":[4.78,1.04],"grapes":[5.94,0.87],"peach":[6.93,0.86],"coconut":[7.91,1.04],"platter":[9.07,1.12],"orange":[10.31,1.0],"dragonfruit":[11.43,1.0],"grape":[12.55,1.12],"lychee":[13.79,0.87],"avocado":[14.78,1.02],"mango":[15.92,0.87],"pomegranate":[16.91,1.02]},"food":{"icecream":[0.06,1.19],"sushi":[1.37,1.19],"tanghulu":[2.68,1.12],"honeycomb":[3.92,1.04],"cookie":[5.08,1.23],"chocolates":[6.43,1.38],"xuemei":[7.93,1.19],"bun":[9.24,1.27],"kohakuto":[10.63,1.12],"eggs":[11.87,1.13],"brulee":[13.12,1.13],"macarons":[14.37,1.25],"jiaozi":[15.74,1.22],"croissant":[17.08,1.26],"dumplings":[18.46,0.96],"tangyuan":[19.54,1.22],"apple":[20.88,1.12],"bao":[22.12,1.22],"butter":[23.46,1.07],"egg":[24.65,1.11]},"thing":{"bubblewrap":[0.06,1.18],"soap":[1.36,1.18],"tree":[2.66,1.28],"china":[4.06,1.12],"balloons":[5.3,0.94],"capsules":[6.36,1.19],"sand":[7.67,1.21],"bulb":[9.0,1.45],"keycaps":[10.57,1.13],"can":[11.82,1.51],"candle":[13.45,1.19],"snowglobe":[14.76,1.17],"baubles":[16.05,1.15],"foam":[17.32,1.25],"paperball":[18.69,1.25],"clock":[20.06,1.16],"palette":[21.34,1.44]},"cute":{"paw":[0.06,1.04],"capybara":[1.22,1.21],"santa":[2.55,1.19],"tomatoes":[3.86,1.03],"bunny":[5.01,1.47],"piggy":[6.6,1.12],"gummies":[7.84,1.1],"dino":[9.06,1.06],"luckycat":[10.24,1.13],"hedgehog":[11.49,1.25],"puffer":[12.86,1.06],"jellyfish":[14.04,1.1],"duck":[15.26,1.62],"snowman":[17.0,1.17],"ghost":[18.29,1.47],"shiba":[19.88,1.25],"doll":[21.25,1.22]},"dream":{"moon":[0.06,1.44],"firework":[1.62,1.48],"planets":[3.22,1.13],"bathbomb":[4.47,0.86],"storm":[5.45,1.39],"starjar":[6.96,1.13],"disco":[8.21,1.39],"dandelion":[9.72,1.12],"icecubes":[10.96,1.13],"geode":[12.21,1.44],"blackhole":[13.77,1.15],"heart":[15.04,1.36],"planet":[16.52,1.13],"hourglass":[17.77,1.12],"pearl":[19.01,1.1],"amber":[20.23,1.03]}};
(function () {
  "use strict";
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches, $ = function (q, el) { return [].slice.call((el || document).querySelectorAll(q)); };

  // The little silent loops: fetched and played only while they are on screen.
  var clips = $("video[data-src]"), seen = [];
  function roll(v) { var on = seen.indexOf(v) >= 0 && !document.hidden, p; if (on && !v.getAttribute("src")) v.src = v.dataset.src; if (on && !calm) { p = v.play(); if (p) p.catch(function () {}); } else if (!on && !v.paused) v.pause(); }
  if ("IntersectionObserver" in window) {
    var eye = new IntersectionObserver(function (l) { l.forEach(function (e) { seen = seen.filter(function (v) { return v !== e.target; }); if (e.isIntersecting) seen.push(e.target); roll(e.target); }); }, { rootMargin: "80px 0px", threshold: 0.2 });
    clips.forEach(function (v) { eye.observe(v); }); document.addEventListener("visibilitychange", function () { clips.forEach(roll); });
  } else clips.forEach(function (v) { v.src = v.dataset.src; v.controls = true; });
  if (calm) clips.forEach(function (v) { v.addEventListener("click", function () { if (v.paused) v.play(); else v.pause(); }); });

  // The shelf: tap one, its shell breaks with its own sound, tap again and it closes up.
  var box = document.getElementById("box"), SND = window.DS_SOUNDS, tabs = $("[role=tab]", box), panels = $("[role=tabpanel]", box), tally = box.querySelector(".tally"), say = tally.dataset, ALL = $(".it", box).length, met = {}, many = 0;
  var ac = null, bufs = {}, got = {}, Off = window.OfflineAudioContext || window.webkitOfflineAudioContext, On = window.AudioContext || window.webkitAudioContext;
  /** One file per kind, decoded before the first tap so that the first tap is not late. */
  function load(k) { return got[k] || (got[k] = fetch("box/" + k + ".mp3").then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (a) { return new Promise(function (ok, no) { new Off(2, 1, 44100).decodeAudioData(a, ok, no); }); }).then(function (b) { bufs[k] = b; }).catch(function () { got[k] = null; })); }
  /** Call from inside a tap. On an iPhone with the ringer off, "playback" is what lets a page be heard at all. */
  function wake() { if (!On) return; if (!ac) { try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* older phones */ } ac = new On(); } if (ac.state !== "running") ac.resume(); }
  function sound(k, id) { wake(); if (!ac) return; var t0 = performance.now(), go = function () { var b = bufs[k], q = SND[k][id], s, g; if (!b || !q || performance.now() - t0 > 700) return; s = ac.createBufferSource(); g = ac.createGain(); s.buffer = b; s.playbackRate.value = 0.97 + 0.06 * Math.random(); g.gain.value = 0.95; s.connect(g); g.connect(ac.destination); s.start(0, Math.max(0, q[0] - 0.008), q[1] + 0.03); }; if (bufs[k]) go(); else load(k).then(go); }

  /** Cut the unit square into cells around scattered points. */
  function cells(nx, ny) {
    var P = [], i, x, y; for (i = 0; i < nx * ny; i++) { x = i % nx; y = Math.floor(i / nx); P.push([(x + 0.5 + (Math.random() - 0.5) * 0.85 + (y % 2 ? 0.2 : -0.2)) / nx, (y + 0.5 + (Math.random() - 0.5) * 0.85) / ny]); }
    return P.map(function (p) { var poly = [[-0.02, -0.02], [1.02, -0.02], [1.02, 1.02], [-0.02, 1.02]]; P.forEach(function (q) { if (q === p) return; var a = q[0] - p[0], b = q[1] - p[1], c = a * (p[0] + q[0]) / 2 + b * (p[1] + q[1]) / 2, out = []; poly.forEach(function (u, j) { var w = poly[(j + 1) % poly.length], du = a * u[0] + b * u[1] - c, dw = a * w[0] + b * w[1] - c, t; if (du <= 0) out.push(u); if (du <= 0 !== dw <= 0) { t = du / (du - dw); out.push([u[0] + (w[0] - u[0]) * t, u[1] + (w[1] - u[1]) * t]); } }); poly = out; }); return { p: poly, x: p[0], y: p[1] }; });
  }
  var CUTS = [cells(4, 4), cells(4, 4), cells(5, 3), cells(3, 5)], live = [], ticking = false;
  /** Pieces of the picture itself, on one canvas over the shelf. home = true plays it backwards. */
  function burst(it, home) {
    var panel = it.closest("[role=tabpanel]"), cv = panel.querySelector("canvas"), img = it.querySelector(".out"), a = img.getBoundingClientRect(), b, d = Math.min(2, window.devicePixelRatio || 1), g;
    if (!cv) { cv = document.createElement("canvas"); cv.setAttribute("aria-hidden", "true"); panel.appendChild(cv); }
    b = cv.getBoundingClientRect(); if (cv.width !== Math.round(b.width * d) || cv.height !== Math.round(b.height * d)) { cv.width = Math.round(b.width * d); cv.height = Math.round(b.height * d); } g = cv.getContext("2d");
    live.push({ g: g, d: d, w: b.width, h: b.height, img: img, x: a.left - b.left, y: a.top - b.top, s: a.width, home: home, t0: performance.now(), l: CUTS[Math.floor(Math.random() * CUTS.length)].map(function (c) { var far = c.x - 0.5, r = Math.random; return { c: c, vx: far * 2.9 + (r() - 0.5) * 0.8, vy: -1.3 * r() - 0.5 + (c.y - 0.5) * 1.3, w: (r() - 0.5) * 10 }; }) });
    if (!ticking) { ticking = true; requestAnimationFrame(tick); }
  }
  function tick(now) {
    var clean = []; live.forEach(function (B) { if (clean.indexOf(B.g) < 0) { clean.push(B.g); B.g.setTransform(1, 0, 0, 1, 0, 0); B.g.clearRect(0, 0, B.g.canvas.width, B.g.canvas.height); } });
    live = live.filter(function (B) {
      var t = Math.max(0, now - B.t0) / 1000, k = B.home ? Math.min(1, t / 0.34) : 0, e = B.home ? 1 - k * k * (3 - 2 * k) : 1, u = B.home ? 0.52 : t, g = B.g; if (B.home ? k >= 1 : t > 0.95) return false;
      B.l.forEach(function (q) { var x = q.vx * u * e, y = (q.vy * u + 4.4 * u * u) * e; g.save(); g.setTransform(B.d, 0, 0, B.d, 0, 0); g.globalAlpha = B.home ? Math.min(1, k * 3) : 1 - Math.max(0, Math.min(1, (t - 0.55) / 0.36)); g.translate(B.x + (q.c.x + x) * B.s, B.y + (q.c.y + y) * B.s); g.rotate(q.w * u * e); g.scale(B.s, B.s); g.beginPath(); q.c.p.forEach(function (v, i) { g[i ? "lineTo" : "moveTo"](v[0] - q.c.x, v[1] - q.c.y); }); g.closePath(); g.clip(); g.drawImage(B.img, -q.c.x, -q.c.y, 1, 1); g.restore(); });
      return true;
    });
    if (live.length) requestAnimationFrame(tick); else ticking = false;
  }
  function shut(it, quick) { it.classList.remove("open"); it.querySelector("b").textContent = it.dataset.name; if (!quick) { it.classList.add("back"); setTimeout(function () { it.classList.remove("back"); }, 420); } }
  function tap(it) {
    if (it.busy) return; var k = it.closest("[role=tabpanel]").dataset.kind, id = it.dataset.id, label = it.querySelector("b");
    if (it.classList.contains("open")) { it.busy = true; if (window.DS) DS.wake(function () { DS.play("land", 0.5, 0.24); }); if (calm) { shut(it, true); it.busy = false; return; } burst(it, true); it.classList.add("mend"); setTimeout(function () { it.classList.remove("mend"); shut(it); it.busy = false; }, 330); return; }
    if (!it.dataset.name) it.dataset.name = label.textContent; it.busy = true; sound(k, id); it.classList.add("hit");
    setTimeout(function () {
      it.classList.remove("hit"); it.classList.add("open"); label.textContent = it.dataset.in; if (!calm) burst(it, false);
      if (!met[id]) { met[id] = 1; many++; tally.textContent = many >= ALL ? say.all : say.some.replace("{n}", many).replace("{m}", ALL - many); }
      if (it.classList.contains("toy")) setTimeout(function () { if (!calm) burst(it, true); setTimeout(function () { it.classList.remove("open"); it.classList.add("back"); setTimeout(function () { it.classList.remove("back"); }, 420); setTimeout(function () { label.textContent = it.dataset.name; it.busy = false; }, 1100); }, calm ? 0 : 330); }, 850); else setTimeout(function () { it.busy = false; }, 420);
    }, 160);
  }
  box.addEventListener("click", function (e) { var it = e.target.closest && e.target.closest(".it"); if (it) tap(it); });
  function pick(t) { tabs.forEach(function (x) { var on = x === t; x.setAttribute("aria-selected", on); x.tabIndex = on ? 0 : -1; }); panels.forEach(function (p) { p.hidden = p.id !== t.getAttribute("aria-controls"); }); load(t.dataset.kind); }
  tabs.forEach(function (t, i) { t.addEventListener("click", function () { pick(t); }); t.addEventListener("keydown", function (e) { var to = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (to) { e.preventDefault(); t = tabs[(i + to + tabs.length) % tabs.length]; t.focus(); pick(t); t = tabs[i]; } }); });
  if ("IntersectionObserver" in window) { var near = new IntersectionObserver(function (l) { if (l.some(function (e) { return e.isIntersecting; })) { near.disconnect(); load(tabs[0].dataset.kind); } }, { rootMargin: "500px 0px" }); near.observe(box); }
})();

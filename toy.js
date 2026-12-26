// One squishy to try on the page. The frames are the real game, rendered ahead of time; the word is carved on here, in the browser.
// Nothing you type is sent anywhere: it is drawn on a canvas and forgotten when you leave.
(function () {
  "use strict";
  var sec = document.getElementById("try"); if (!sec || sec.hidden) return;
  var cv = document.getElementById("toy"), g = cv.getContext("2d"), inp = document.getElementById("word"), said = sec.querySelector(".gone"), tip = sec.querySelector(".tip"), hold = tip.textContent;
  var W = 684, H = 560, HOLD = 10, END = 20, S = 1, img = [], mask = null, data = null, word = null, cut = [], at = 0, held = 0, down = false, mode = "whole", last = 0, run = false;
  var WHEN = [0, 0.09, 0.2, 0.36, 0.5, 0.64, 0.8, 0.95, 1.1, 1.24, 1.38], BURST = 1.47, FALL = [34, 34, 34, 34, 34, 40, 50, 60, 80, 120];
  var sheet = function () { var c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; return c; };

  // ---- the word: laid out by the game's own rule, bent over the shell, then shaded like a groove cut in wax ----
  function to(u, v) { var x = u * 12, y = (v - 0.18) / 0.64 * 6, i = Math.max(0, Math.min(11, Math.floor(x))), j = Math.max(0, Math.min(5, Math.floor(y))), m = data.mesh, a = m[j * 13 + i], b = m[j * 13 + i + 1], c = m[j * 13 + i + 13], d = m[j * 13 + i + 14]; x -= i; y -= j; return [0, 1].map(function (k) { return (a[k] * (1 - x) + b[k] * x) * (1 - y) + (c[k] * (1 - x) + d[k] * x) * y; }); }
  function letters(x, text) {
    var G = data.glyphs, wide = function (c) { var m = 0; G[c].forEach(function (s) { for (var i = 0; i < s.length; i += 2) m = Math.max(m, s[i]); }); return m / 100 + 0.12; }, len = function (l) { return l.join(" ").split("").reduce(function (a, c) { return a + (c === " " ? 0.34 : wide(c)); }, 0); }, ws = text.split(" "), best = null;
    for (var m = 0; m < 1 << (ws.length - 1); m++) { var r = [[ws[0]]]; for (var i = 1; i < ws.length; i++) if (m & 1 << (i - 1)) r.push([ws[i]]); else r[r.length - 1].push(ws[i]); var k = Math.min(0.96 / Math.max.apply(null, r.map(len)), (r.length > 1 ? 0.62 : 0.9) / (r.length * 1.02), 0.5); if (!best || k > best.k) best = { k: k, r: r }; }
    var px = to(1, 0.5)[0] - to(0, 0.5)[0]; x.lineCap = x.lineJoin = "round"; x.lineWidth = Math.max(0.026, 0.13 * best.k) * px;
    best.r.forEach(function (l, j) { var u = 0.5 - len(l) * best.k / 2, v = 0.5 + (j - best.r.length / 2) * 1.02 * best.k; l.join(" ").split("").forEach(function (c) { if (c === " ") { u += 0.34 * best.k; return; } G[c].forEach(function (s) { x.beginPath(); for (var i = 0; i < s.length; i += 2) { var p = to(u + s[i] / 100 * best.k, v + s[i + 1] / 100 * best.k); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } if (s.length < 3) x.lineTo(p[0] + 0.1, p[1]); x.stroke(); }); u += wide(c) * best.k; }); });
  }
  /** Any other script: set it in type, then lay it over the shell cell by cell. */
  function type(x, text) {
    var c = document.createElement("canvas"), t = c.getContext("2d"), w = 720, h = 461, l = Array.from(text), rows = l.length > 4 && text.indexOf(" ") < 0 ? [l.slice(0, Math.ceil(l.length / 2)).join(""), l.slice(Math.ceil(l.length / 2)).join("")] : text.split(" ").length > 1 && l.length > 5 ? [text.slice(0, text.indexOf(" ")), text.slice(text.indexOf(" ") + 1)] : [text]; c.width = w; c.height = h;
    var f = '"YiSui Round", "PingFang SC", "Hiragino Sans", "Microsoft YaHei", system-ui, sans-serif'; t.font = "100px " + f; var k = Math.min(w * 0.94 / Math.max.apply(null, rows.map(function (r) { return t.measureText(r).width; })), h * 0.86 / rows.length / 100, 3); t.font = 100 * k + "px " + f; t.textAlign = "center"; t.textBaseline = "middle"; rows.forEach(function (r, i) { t.fillText(r, w / 2, h / 2 + (i - (rows.length - 1) / 2) * 104 * k); });
    var cw = w / 12, ch = h / 6; for (var j = 0; j < 6; j++) for (var i = 0; i < 12; i++) { var a = data.mesh[j * 13 + i], b = data.mesh[j * 13 + i + 1], d = data.mesh[j * 13 + i + 13]; x.save(); x.transform((b[0] - a[0]) / cw, (b[1] - a[1]) / cw, (d[0] - a[0]) / ch, (d[1] - a[1]) / ch, a[0], a[1]); x.drawImage(c, i * cw, j * ch, Math.min(cw + 1.5, w - i * cw), Math.min(ch + 1.5, h - j * ch), 0, 0, cw + 1.5, ch + 1.5); x.restore(); }
  }
  function carve() {
    if (!data) return; var text = (inp.value.trim() || inp.placeholder).replace(/\s+/g, " ").replace(/[’‘]/g, "'"), M = sheet(), m = M.getContext("2d"); m.scale(S, S); m.strokeStyle = m.fillStyle = "#000"; if (text.split("").every(function (c) { return c === " " || data.glyphs[c]; })) letters(m, text); else type(m, text);
    var ink = function (color) { var c = sheet(), x = c.getContext("2d"); x.drawImage(M, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); return c; }, n = 1.25 * S;
    word = sheet(); var x = word.getContext("2d"); x.drawImage(ink("rgba(255,205,196,.82)"), n, n * 1.15); x.globalCompositeOperation = "destination-out"; x.drawImage(M, 0, 0); x.globalCompositeOperation = "source-over"; x.drawImage(ink("rgba(150,20,40,.6)"), 0, 0);
    var e = ink("rgba(84,0,20,.62)"), y = e.getContext("2d"); y.globalCompositeOperation = "destination-out"; y.drawImage(M, n * 0.95, n * 1.1); x.drawImage(e, 0, 0); cut = [];
  }
  function left(k) { if (!cut[k]) { var c = cut[k] = sheet(), x = c.getContext("2d"); x.drawImage(word, 0, 0); x.globalCompositeOperation = "destination-in"; x.drawImage(mask, 0, 280 * k, 342, 280, 0, 0, c.width, c.height); } return cut[k]; }
  function draw() { if (!img[at]) return; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(img[at], 0, 0, cv.width, cv.height); if (word && at <= HOLD) g.drawImage(at ? left(at) : word, 0, 0); }

  // ---- hold it, hear it crack, let it fall; tap and it all flies back ----
  var snd = function (n, v, l) { if (window.DS) DS.wake(function () { DS.play(n, v, l); }); }, buzz = function (n) { if (navigator.vibrate) try { navigator.vibrate(n); } catch (e) { /* not allowed */ } };
  function say(text) { said.textContent = ""; if (text) { said.append(text + ": "); var b = document.createElement("b"); b.textContent = said.dataset.gone; said.append(b); } }
  function loop(t) {
    var dt = Math.min(0.12, (t - last) / 1000 || 0); last = t;
    if (mode === "whole" && down) { held += dt; while (at < HOLD && held >= WHEN[at + 1]) { at++; if (at !== 3 && at !== 7) { snd("snap", 0.5 + 0.04 * at); buzz(9); } } if (held >= BURST) { mode = "fall"; held = 0; snd("last", 0.95); buzz([18, 30, 40]); tip.style.opacity = 0; } }
    if (mode === "fall") { held += dt * 1000; while (at < END && held >= FALL[at - HOLD]) { held -= FALL[at - HOLD]; at++; } if (at === END) { mode = "gone"; say(inp.value.trim() || inp.placeholder); setTimeout(function () { if (mode === "gone") { tip.textContent = tip.dataset.again; tip.style.opacity = 1; } }, 650); } }
    if (mode === "back") { held += dt * 1000; while (at > 0 && held >= 27) { held -= 27; at--; } if (!at) { mode = "whole"; held = 0; snd("land", 0.8); buzz(12); tip.textContent = hold; tip.style.opacity = 1; } }
    draw(); if (mode === "fall" || mode === "back" || (mode === "whole" && down)) requestAnimationFrame(loop); else run = false;
  }
  function go() { if (!run) { run = true; last = performance.now(); requestAnimationFrame(loop); } }
  function ready() { for (var k = 0; k <= END; k++) if (!img[k]) return false; return !!mask && !!data; }
  function press() { if (!ready()) { more(); return; } if (mode === "gone") { mode = "back"; held = 0; say(""); tip.style.opacity = 0; go(); return; } if (mode === "whole") { down = true; go(); } }
  function lift() { down = false; }
  cv.addEventListener("pointerdown", function (e) { if (e.button) return; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } press(); }); ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (e) { cv.addEventListener(e, lift); }); cv.addEventListener("click", function () { snd("snap", 0); }); cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  cv.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); press(); } }); cv.addEventListener("keyup", lift);
  inp.addEventListener("input", function () { say(""); tip.textContent = hold; tip.style.opacity = 1; mode = "whole"; at = 0; held = 0; carve(); draw(); }); inp.addEventListener("keydown", function (e) { if (e.key === "Enter") inp.blur(); });

  // ---- the still strawberry comes when it is nearly in sight, the twenty cracking frames only once it is ----
  var asked = false, pic = function (src, then) { var i = new Image(); i.onload = function () { then(i); }; i.src = src; };
  function more() { if (asked) return; asked = true; for (var k = 1; k <= END; k++) (function (k) { pic("toy/" + k + ".webp", function (i) { img[k] = i; }); })(k); }
  function load() {
    S = Math.max(1, Math.min(2, cv.clientWidth * (window.devicePixelRatio || 1) / W)); cv.width = Math.round(W * S); cv.height = Math.round(H * S);
    pic("toy/0.webp", function (i) { img[0] = i; draw(); });
    pic("toy/m.webp", function (i) { mask = i; }); fetch("toy/data.json").then(function (r) { return r.json(); }).then(function (d) { data = d; carve(); draw(); });
  }
  function near(margin, then) { if (!("IntersectionObserver" in window)) return then(); var io = new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) { io.disconnect(); then(); } }, { rootMargin: margin }); io.observe(cv); }
  near("500px", load); near("-160px", more); inp.addEventListener("focus", more);
})();

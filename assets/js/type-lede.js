/* Home hero: types the lede out on load, with a blinking block cursor.
   The full sentence is already in the DOM (server-rendered), so no-JS
   visitors, crawlers and reduced-motion users see all of it; this only
   animates the reveal.

   Smoothness rules (issue #16):
   - the reveal runs on requestAnimationFrame, quantized to a whole number of
     frames per character, so the cadence is even on any refresh rate;
   - the invisible sizer copy in the paragraph holds its final height, so
     nothing below the lede moves while characters land;
   - typing waits for the lede's rise animation and the webfonts to settle;
   - the cursor holds solid while characters land, blinks only when idle.
   The reveal is elapsed-time based, so a backgrounded tab (browsers throttle
   timers and pause rAF) still completes on schedule. */
(function () {
  var nodes = Array.prototype.slice.call(document.querySelectorAll('.js-type'));
  if (!nodes.length) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  document.documentElement.classList.add('js-type');

  nodes.forEach(function (el) {
    var full = el.textContent.replace(/\s+/g, ' ').trim();
    el.setAttribute('data-full', full);
    el.__full = full;
    el.textContent = '';
  });

  var CPS = 30;         // target characters per second
  var GAP = 16;         // characters of quiet between typed blocks
  var BEAT = 250;       // quiet beat after the hero settles, before typing
  var MAX_INTRO = 2000; // upper bound on waiting for the entrance animation

  var total = 0;
  nodes.forEach(function (el, i) {
    total += el.__full.length + (i < nodes.length - 1 ? GAP : 0);
  });

  var hosts = nodes.map(function (el) {
    return el.closest ? el.closest('.hero__lede') : null;
  });

  /* ms from now until the lede's own entrance animation has finished */
  function introMs() {
    var host = hosts[0];
    if (!host || !window.getComputedStyle) return 0;
    var cs = window.getComputedStyle(host);
    if (!cs.animationName || cs.animationName === 'none') return 0;
    var names = cs.animationName.split(',');
    var durs = cs.animationDuration.split(',');
    var dels = cs.animationDelay.split(',');
    var end = 0;
    for (var i = 0; i < names.length; i++) {
      if (names[i].trim() === 'none') continue;
      var d = parseFloat(durs[i % durs.length]) || 0;
      var delay = parseFloat(dels[i % dels.length]) || 0;
      end = Math.max(end, (d + delay) * 1000);
    }
    return end;
  }

  /* Measure the frame interval once, then pick a step that is a whole number
     of frames close to the target rate, so no frame gets two characters while
     the next gets none. */
  function calibrate(done) {
    var stamps = [];
    function probe(now) {
      stamps.push(now);
      if (stamps.length < 5) { requestAnimationFrame(probe); return; }
      var dt = (stamps[stamps.length - 1] - stamps[0]) / (stamps.length - 1);
      if (!(dt > 4 && dt < 50)) dt = 1000 / 60;
      var frames = Math.max(1, Math.round((1000 / CPS) / dt));
      done(frames * dt);
    }
    requestAnimationFrame(probe);
  }

  function reveal(stepMs) {
    hosts.forEach(function (h) { if (h) h.classList.add('is-typing'); });
    var startAt = performance.now();

    function frame(now) {
      var budget = Math.floor(Math.max(0, now - startAt) / stepMs);
      var cursor = 0;
      nodes.forEach(function (el, i) {
        var full = el.__full || '';
        var take = Math.max(0, Math.min(full.length, budget - cursor));
        if (el.textContent.length !== take) el.textContent = full.slice(0, take);
        cursor += full.length + (i < nodes.length - 1 ? GAP : 0);
      });
      if (budget >= total) {
        hosts.forEach(function (h) { if (h) h.classList.remove('is-typing'); });
        return;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* wait for the webfonts and the entrance animation, then a short beat.
     The font wait is capped so a stalled font request can never leave the
     lede empty; it types in the fallback face instead. */
  var fonts = document.fonts && document.fonts.ready ? document.fonts.ready : null;
  var fontWait = new Promise(function (resolve) {
    if (!fonts) { resolve(); return; }
    fonts.then(resolve, resolve);
    setTimeout(resolve, 1200);
  });
  var settled = new Promise(function (resolve) {
    setTimeout(resolve, Math.min(MAX_INTRO, introMs() + BEAT));
  });
  Promise.all([fontWait, settled]).then(function () { calibrate(reveal); });
})();

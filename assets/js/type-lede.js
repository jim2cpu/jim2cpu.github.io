/* Home hero: types the lede out on load, with a blinking block cursor.
   The full sentence is already in the DOM (server-rendered), so no-JS
   visitors, crawlers and reduced-motion users see all of it; this only
   animates the reveal. Reveal is elapsed-time based, not a fixed step
   count, so a backgrounded tab (browsers throttle timers) still completes
   on schedule. */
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

  var CPS = 58, DELAY = 900, GAP = 16, start = null;

  function step() {
    var now = performance.now();
    if (start === null) start = now;
    var budget = ((now - start - DELAY) / 1000) * CPS;
    if (budget < 0) budget = 0;
    var cursor = 0;
    nodes.forEach(function (el) {
      var full = el.__full || '';
      var take = Math.max(0, Math.min(full.length, Math.floor(budget - cursor)));
      if (el.textContent.length !== take) el.textContent = full.slice(0, take);
      cursor += full.length + GAP;
    });
    if (budget >= cursor) clearInterval(timer);
  }

  var timer = setInterval(step, 28);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) step(); });
})();

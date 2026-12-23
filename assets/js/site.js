/* Minimal vanilla UI helpers (replaces jQuery + greedy-navigation + _main.js).
   Handles mobile nav overflow, masthead offset, and mobile sidebar Follow toggle. */
(function () {
  var LARGE_BP = 925;

  // ---- Greedy navigation & masthead offset ----
  var nav = document.getElementById('site-nav');
  if (nav) {
    var btn = nav.querySelector('button');
    var vlinks = nav.querySelector('.visible-links');
    var hlinks = nav.querySelector('.hidden-links');
    var masthead = document.querySelector('.masthead');
    var sidebar = document.querySelector('.sidebar');
    var followBtn = document.querySelector('.author__urls-wrapper button');
    var breaks = [];

    function movableItems() {
      return Array.prototype.filter.call(vlinks.children, function (el) {
        return !el.classList.contains('persist');
      });
    }

    function availableWidth() {
      return btn.classList.contains('hidden')
        ? nav.clientWidth
        : nav.clientWidth - btn.offsetWidth - 30;
    }

    function setNavOpen(open) {
      hlinks.classList.toggle('hidden', !open);
      btn.classList.toggle('close', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    function updateNav() {
      if (!btn || !vlinks || !hlinks) return;

      var space = availableWidth();
      if (vlinks.offsetWidth > space) {
        var items = movableItems();
        while (vlinks.offsetWidth > space && items.length > 0) {
          breaks.push(vlinks.offsetWidth);
          hlinks.insertBefore(items[items.length - 1], hlinks.firstChild);
          btn.classList.remove('hidden');
          space = availableWidth();
          items = movableItems();
        }
      } else {
        while (breaks.length > 0 && space > breaks[breaks.length - 1]) {
          if (hlinks.firstElementChild) {
            vlinks.appendChild(hlinks.firstElementChild);
          }
          breaks.pop();
        }
        if (breaks.length < 1) {
          btn.classList.add('hidden');
          setNavOpen(false);
        }
      }

      btn.setAttribute('count', String(breaks.length));

      if (masthead) {
        var h = masthead.offsetHeight;
        document.body.style.paddingTop = h + 'px';
        if (sidebar) {
          var mobileFollow = followBtn && followBtn.offsetParent !== null;
          sidebar.style.paddingTop = mobileFollow ? '' : h + 'px';
        }
      }
    }

    btn.addEventListener('click', function () {
      setNavOpen(hlinks.classList.contains('hidden'));
    });

    document.addEventListener('click', function (e) {
      if (!hlinks.classList.contains('hidden') && !nav.contains(e.target)) {
        setNavOpen(false);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !hlinks.classList.contains('hidden')) {
        setNavOpen(false);
        btn.focus();
      }
    });

    window.addEventListener('resize', updateNav);
    if (window.screen && screen.orientation && screen.orientation.addEventListener) {
      screen.orientation.addEventListener('change', updateNav);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateNav);
    }
    updateNav();
  }

  // ---- Mobile sidebar Follow dropdown ----
  var authorBtn = document.querySelector('.author__urls-wrapper button');
  var authorUrls = document.querySelector('.author__urls');
  if (authorBtn && authorUrls) {
    authorBtn.setAttribute('type', 'button');
    authorBtn.setAttribute('aria-expanded', 'false');

    authorBtn.addEventListener('click', function () {
      var open = !authorBtn.classList.contains('open');
      authorBtn.classList.toggle('open', open);
      authorBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      authorUrls.style.display = open ? 'block' : 'none';
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth >= LARGE_BP) {
        authorUrls.style.display = '';
        authorBtn.classList.remove('open');
        authorBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // ---- Press '/' to search (focus input on /search/, or navigate there) ----
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) {
      return;
    }
    var searchInput = document.getElementById('search-input');
    if (searchInput) {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
      return;
    }
    var searchLink = document.querySelector('[data-search-link]');
    if (searchLink && searchLink.href) {
      e.preventDefault();
      try { sessionStorage.setItem('jk.focusSearch', '1'); } catch (err) {}
      window.location.href = searchLink.href;
    }
  });
})();

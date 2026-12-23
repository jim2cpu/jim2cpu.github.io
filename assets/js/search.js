// Client-side search for The Log and core pages.
// Loads /search.json once, syncs ?q= in the URL, ranks matches, and renders
// contextual highlighted snippets.
(function () {
  var input = document.getElementById('search-input');
  if (!input) return;
  var list = document.getElementById('search-results');
  var hint = document.getElementById('search-hint');
  var indexUrl = input.getAttribute('data-index') || '/search.json';
  var MAX_RESULTS = 25;
  var data = null;
  var loading = false;

  function esc(s) {
    return (s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function escRe(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function highlight(text, terms) {
    var raw = text || '';
    if (!terms.length) return esc(raw);
    var sorted = terms.slice().sort(function (a, b) { return b.length - a.length; });
    var re = new RegExp('(' + sorted.map(escRe).join('|') + ')', 'gi');
    var parts = raw.split(re);
    for (var i = 0; i < parts.length; i++) {
      parts[i] = (i % 2 === 1) ? '<mark>' + esc(parts[i]) + '</mark>' : esc(parts[i]);
    }
    return parts.join('');
  }

  function makeSnippet(item, terms) {
    var body = item.body || item.excerpt || '';
    var lower = body.toLowerCase();
    var first = -1;
    for (var i = 0; i < terms.length; i++) {
      var idx = lower.indexOf(terms[i]);
      if (idx !== -1 && (first === -1 || idx < first)) first = idx;
    }
    if (first === -1 || first < 120) {
      return item.excerpt || body.slice(0, 220);
    }
    var start = Math.max(0, first - 65);
    if (start > 0) {
      var sp = body.indexOf(' ', start);
      if (sp !== -1 && sp < first) start = sp + 1;
    }
    var end = Math.min(body.length, start + 210);
    if (end < body.length) {
      var lastSp = body.lastIndexOf(' ', end);
      if (lastSp > start + 80) end = lastSp;
    }
    var prefix = start > 0 ? '...' : '';
    var suffix = end < body.length ? '...' : '';
    return prefix + body.slice(start, end).trim() + suffix;
  }

  function syncUrl(raw) {
    if (!window.history || !window.history.replaceState) return;
    try {
      var url = new URL(window.location.href);
      if (raw) {
        url.searchParams.set('q', raw);
      } else {
        url.searchParams.delete('q');
      }
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (e) {}
  }

  function load() {
    if (data || loading) return;
    loading = true;
    fetch(indexUrl)
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (d) {
        data = d;
        loading = false;
        if (input.value.trim()) run();
      })
      .catch(function () {
        hint.textContent = 'Search index failed to load.';
        loading = false;
      });
  }

  function run() {
    var raw = input.value.trim();
    syncUrl(raw);
    if (!data) return;
    var q = raw.toLowerCase();
    list.innerHTML = '';
    if (!q) {
      hint.textContent = 'Start typing. Results appear below.';
      return;
    }

    var terms = q.split(/\s+/).filter(Boolean);
    var scored = [];
    for (var i = 0; i < data.length; i++) {
      var p = data[i];
      var titleL = (p.title || '').toLowerCase();
      var tagsL = (p.tags || '').toLowerCase();
      var bodyL = (p.body || p.excerpt || '').toLowerCase();
      var hay = titleL + ' ' + tagsL + ' ' + bodyL;

      var allMatch = true;
      var score = 0;
      for (var t = 0; t < terms.length; t++) {
        var term = terms[t];
        if (hay.indexOf(term) === -1) {
          allMatch = false;
          break;
        }
        if (titleL.indexOf(term) !== -1) score += 3;
        if (tagsL.indexOf(term) !== -1) score += 2;
        if (bodyL.indexOf(term) !== -1) score += 1;
      }
      if (allMatch) scored.push({ item: p, score: score, idx: i });
    }

    scored.sort(function (a, b) {
      return (b.score - a.score) || (a.idx - b.idx);
    });

    var total = scored.length;
    var shown = scored.slice(0, MAX_RESULTS);
    if (!total) {
      hint.textContent = 'No entries matched.';
    } else if (total > shown.length) {
      hint.textContent = 'Showing ' + shown.length + ' of ' + total + ' results';
    } else {
      hint.textContent = total + ' result' + (total === 1 ? '' : 's');
    }

    var frag = document.createDocumentFragment();
    shown.forEach(function (entry) {
      var p = entry.item;
      var snippet = makeSnippet(p, terms);
      var meta = esc(p.date);
      if (p.tags) {
        var tagsL = p.tags.toLowerCase();
        var tagHit = terms.some(function (t) { return tagsL.indexOf(t) !== -1; });
        if (tagHit) meta += ' &middot; ' + highlight(p.tags, terms);
      }
      var li = document.createElement('li');
      li.className = 'search-result';
      li.innerHTML =
        '<a href="' + esc(p.url) + '">' +
        '<span class="search-result__title">' + highlight(p.title, terms) + '</span>' +
        '<span class="search-result__meta">' + meta + '</span>' +
        '<span class="search-result__excerpt">' + highlight(snippet, terms) + '</span>' +
        '</a>';
      frag.appendChild(li);
    });
    list.appendChild(frag);
  }

  try {
    var initial = new URLSearchParams(window.location.search).get('q');
    if (initial) input.value = initial;
    if (sessionStorage.getItem('jk.focusSearch') === '1') {
      sessionStorage.removeItem('jk.focusSearch');
      input.focus();
    }
  } catch (e) {}

  input.addEventListener('focus', load);
  input.addEventListener('input', function () {
    if (!data) {
      syncUrl(input.value.trim());
      load();
    } else {
      run();
    }
  });
  load();
})();

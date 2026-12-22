---
layout: single
title: "Search"
permalink: /search/
author_profile: false
---

{% include base_path %}
<p class="log-lead">Search every entry and page by title, tags, or text. Results narrow as you type.</p>

<div class="search-wrap">
  <input id="search-input" class="search-input" type="search" placeholder="Type to search the log" autocomplete="off" aria-label="Search the log" data-index="{{ '/search.json' | relative_url }}">
  <p class="search-hint" id="search-hint" role="status" aria-live="polite">Start typing. Results appear below.</p>
  <ul class="search-results" id="search-results"></ul>
</div>

<script src="{{ '/assets/js/search.js' | relative_url }}" defer></script>

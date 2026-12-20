// Search, archive filtering and paging. Jekyll provides every destination.
// URL parameters let a reader bookmark a particular combination of filters.
(function () {
  'use strict';

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function decode(text) {
    return (text || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
  }

  // Quoted phrases stay together. Ordinary space-separated terms must all
  // be present. Never interpret a reader's input as a regular expression.
  function termsFor(query) {
    const normalized = query.toLowerCase().replace(/[“”]/g, '"');
    const pieces = normalized.match(/"[^"]+"|[^\s"]+/g) || [];
    const terms = pieces.map(s => s.replace(/^"|"$/g, '').trim().replace(/\s+/g, ' ')).filter(Boolean);
    return [...new Set(terms.length ? terms : [query.toLowerCase()])];
  }

  function rank(post, terms) {
    let score = 0;
    for (const term of terms) {
      if (post.heading.includes(term)) score += 8;
      else if (post.subjects.includes(term)) score += 4;
      else if (post.body.includes(term)) score += 2;
      else if (post.metadata.includes(term)) score += 1;
      else return 0;
    }
    return score;
  }

  function highlight(node, text, terms) {
    const lower = text.toLowerCase();
    let start = 0;
    while (start < text.length) {
      let first = text.length;
      let length = 0;
      for (const term of terms) {
        const i = lower.indexOf(term, start);
        if (i >= 0 && (i < first || (i === first && term.length > length))) {
          first = i;
          length = term.length;
        }
      }
      node.append(text.slice(start, first));
      if (!length) break;
      node.append(el('mark', text.slice(first, first + length)));
      start = first + length;
    }
  }

  function excerpt(post, terms) {
    const offsets = terms.map(word => post.body.indexOf(word)).filter(i => i >= 0);
    const text = offsets.length ? post.text : post.summary;
    const first = offsets.length ? Math.min(...offsets) : 0;
    let start = Math.max(0, first - 64);
    if (start) start = Math.max(0, start - 18, text.lastIndexOf(' ', start) + 1);
    let stop = start + 220;
    if (stop < text.length) stop = Math.max(stop - 24, text.lastIndexOf(' ', stop));
    return (start ? '…' : '') + text.slice(start, stop).trim() + (stop < text.length ? '…' : '');
  }

  function pageInfo(size, count, requested) {
    const total = Math.max(1, Math.ceil(count / size));
    const current = Math.max(1, Math.min(Number.parseInt(requested, 10) || 1, total));
    return { current, total, start: (current - 1) * size, end: Math.min(count, size * current) };
  }

  window.createBlogBrowser = function ({ main, page, directory, catalog, home, refresh, closeSearch }) {
    const find = selector => directory.querySelector(selector);
    const isArchive = directory.hasAttribute('data-archive');
    const originalTitle = document.title;
    const portable = new URL(home).pathname.endsWith('/index.html');
    const filters = find('.filter-bar');
    const fields = [...filters.querySelectorAll('select')];
    const reset = find('#reset-filters');
    const exit = find('.exit-search');
    const status = document.getElementById('result-status');
    const items = find('#directory-items');
    const heading = find('h1') || el('h1');
    if (!heading.parentNode) find('#search-heading').append(heading);
    const fullList = page.querySelector('[data-paged]');
    const fullPager = el('nav', '', 'pager');
    fullPager.setAttribute('aria-label', 'Post pages');
    if (fullList) fullList.after(fullPager);

    const index = catalog.map(entry => {
      const text = decode(entry.text);
      const path = portable && entry.path.endsWith('/') ? entry.path + 'index.html' : entry.path;
      return {
        ...entry, text, summary: decode(entry.summary), href: new URL(path, home).href,
        heading: entry.title.toLowerCase(), body: text.toLowerCase(),
        subjects: [entry.label, ...entry.topics].join(' ').toLowerCase(),
        metadata: [entry.date, entry.iso, entry.author].join(' ').toLowerCase()
      };
    });

    // Keep a local URL too. file:// viewers may deny history updates.
    let url = new URL(location.href);
    let query = '';
    function change(next, replace = false, focus = false) {
      next.hash = '';
      if (next.href === url.href) return;
      url = next;
      try { history[replace ? 'replaceState' : 'pushState'](null, '', url); }
      catch { /* Filtering and paging still work in the portable copy. */ }
      render();
      if (focus) main.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    function withPage(key, number) {
      const next = new URL(url);
      if (number === 1) next.searchParams.delete(key);
      else next.searchParams.set(key, number);
      return next;
    }

    function pager(nav, key, { current, total }) {
      nav.replaceChildren();
      nav.hidden = total <= 1;
      if (nav.hidden) return;
      function add(number, label, rel) {
        const link = el('a', label);
        const next = withPage(key, number);
        link.href = next.href;
        if (rel) link.rel = rel;
        else link.setAttribute('aria-label', 'Page ' + number);
        if (number === current) link.setAttribute('aria-current', 'page');
        link.addEventListener('click', event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          change(next, false, true);
        });
        nav.append(link);
      }
      if (current > 1) add(current - 1, 'Previous', 'prev');
      for (let n = 1; n <= total; n++) {
        if (total <= 5 || n === 1 || n === total || Math.abs(n - current) <= 1) add(n, String(n));
        else if (n === 2 || n === total - 1) nav.append(el('span', '…'));
      }
      if (current < total) add(current + 1, 'Next', 'next');
    }

    // Category, topic and Saved lists start as full static cards. The home
    // feed has its own physical Jekyll pages and never passes through here.
    function paginate(posts) {
      if (!fullList) return;
      const info = pageInfo(Number(main.dataset.pageSize) || 3, posts.length, url.searchParams.get('page'));
      posts.forEach((post, i) => { post.node.hidden = i < info.start || i >= info.end; });
      pager(fullPager, 'page', info);
    }

    function row(entry, terms) {
      const section = el('section', '', query ? 'search-entry' : 'archive-entry');
      const title = el(query ? 'h2' : 'h3');
      const link = el('a');
      link.href = entry.href;
      highlight(link, entry.title, terms);
      title.append(link);
      const category = el('span', entry.label, 'category-label ' + entry.category);
      const time = el('time', query ? entry.date : entry.shortDate);
      time.dateTime = entry.iso;
      if (query) {
        const details = el('div', '', 'result-details');
        details.append(category, time);
        const summary = el('p', '', 'excerpt');
        highlight(summary, excerpt(entry, terms), terms);
        section.append(details, title, summary);
      } else section.append(time, title, category);
      return section;
    }

    function render() {
      query = (url.searchParams.get('q') || '').trim().slice(0, 120);
      page.hidden = Boolean(query) && !isArchive;
      directory.hidden = !isArchive && !query;
      document.title = originalTitle;
      status.textContent = '';
      refresh();
      if (directory.hidden) return;

      heading.textContent = query ? 'Search results' : 'Archive';
      exit.hidden = !query;
      find('.browse-link').hidden = Boolean(query);
      filters.hidden = false;
      find('.directory-meta').hidden = false;
      const relevance = find('option[value="relevance"]');
      relevance.hidden = relevance.disabled = !query;
      const defaultOrder = query ? 'relevance' : 'newest';
      const state = {};
      for (const field of fields) {
        const raw = url.searchParams.get(field.name);
        const valid = [...field.options].some(option => !option.disabled && option.value === raw);
        field.value = valid ? raw : field.name === 'order' ? defaultOrder : '';
        state[field.name] = field.value;
      }
      reset.hidden = !state.topic && !state.category && !state.date && state.order === defaultOrder;
      const terms = query ? termsFor(query) : [];
      const matches = [];
      for (const post of index) {
        if (state.category && post.category !== state.category) continue;
        if (state.topic && !post.topicKeys.includes(state.topic)) continue;
        if (state.date && !post.iso.startsWith(state.date)) continue;
        const score = query ? rank(post, terms) : 1;
        if (score) matches.push({ post, score });
      }
      // Jekyll supplies newest first. Stable sorting preserves this for ties.
      if (state.order === 'oldest') matches.reverse();
      if (state.order === 'relevance') matches.sort((a,b) => b.score - a.score);
      const count = matches.length;
      const size = Number(query ? directory.dataset.searchSize : directory.dataset.archiveSize) || 10;
      const info = pageInfo(size, count, url.searchParams.get('results'));
      const noun = (query ? 'result' : 'post') + (count === 1 ? '' : 's');
      const range = info.total > 1 ? (info.start + 1) + '–' + info.end + ' of ' : '';
      const displayQuery = /["“”]/.test(query) ? query : '“' + query + '”';
      const message = range + count + ' ' + noun + (query ? ' for ' + displayQuery : '');
      find('#match-count').textContent = status.textContent = message;
      if (query) document.title = message + ' — ' + main.dataset.site;
      items.replaceChildren();
      if (!count) {
        const empty = el('div', '', 'empty-results');
        empty.append(el('h2', 'No matching posts'));
        empty.append(el('p', !reset.hidden ? 'Try a different filter or reset the filters above.'
          : 'Try fewer words or another search, such as “Python”.'));
        items.append(empty);
      }
      let month;
      for (const { post } of matches.slice(info.start, info.end)) {
        if (!query && post.month !== month) {
          month = post.month;
          items.append(el('h2', month, 'month'));
        }
        items.append(row(post, terms));
      }
      pager(find('#directory-paging'), 'results', info);
    }

    filters.addEventListener('change', event => {
      const field = event.target;
      const next = withPage('results', 1);
      if (field.value) next.searchParams.set(field.name, field.value);
      else next.searchParams.delete(field.name);
      change(next);
    });
    reset.addEventListener('click', () => {
      const next = withPage('results', 1);
      fields.forEach(field => next.searchParams.delete(field.name));
      change(next);
      fields[0].focus({ preventScroll: true });
    });
    exit.addEventListener('click', closeSearch);

    return {
      paginate,
      restore() {
        url = new URL(location.href);
        render();
        return query;
      },
      search(value) {
        if (value === query) return;
        const next = withPage('results', 1);
        if (value) next.searchParams.set('q', value);
        else {
          next.searchParams.delete('q');
          if (!isArchive) fields.forEach(field => next.searchParams.delete(field.name));
        }
        if (!value && next.searchParams.get('order') === 'relevance') next.searchParams.delete('order');
        change(next, Boolean(query));
      }
    };
  };
})();

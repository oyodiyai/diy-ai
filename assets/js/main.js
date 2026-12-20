(function initDIYAI() {
  'use strict';

  // Jekyll has already rendered the page, its navigation and every article.
  // Enhance it with reading controls, saved posts and browser-side search.
  const storageKey = 'diy-ai.saved.v1';
  const find = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function link(text, hash) {
    const node = element('a', text);
    node.href = hash;
    return node;
  }
  const main = find('#main');
  const page = find('#page-content');
  const directory = find('#search-results');
  const sidebar = find('#sidebar');
  const mobileNav = find('.mobile-nav');
  const form = find('#search-form');
  const search = find('#search');
  const searchToggle = find('#search-toggle');
  const narrow = window.matchMedia('(max-width: 991.98px)');
  const home = find('.brand').href;
  const savedURL = find('.saved-link').href;
  const catalog = window.DIY_AI_POSTS || [];
  const available = new Set(catalog.map(item => item.slug));
  const savedOnly = Boolean(find('[data-saved-only]'));
  const posts = all('.post').map(node => ({
    node, slug: node.dataset.slug, button: find('.save', node),
    title: find('.post-title', node).textContent.trim()
  }));

  // Keep the keyboard tab order aligned with the responsive design.
  const menuButton = find('#menu-toggle');
  const drawerBody = find('.offcanvas-body', sidebar);
  const pageIndex = find('.page-index');
  const jumps = find('#jump-links');
  const panelButtons = all('.panel-toggle');
  function arrangeSidebar() {
    if (narrow.matches) {
      find('.featured').before(pageIndex);
      drawerBody.append(find('.about-card'));
    } else {
      mobileNav.after(find('.about-card'));
      drawerBody.append(pageIndex);
    }
  }
  arrangeSidebar();
  for (const control of panelButtons) {
    const panel = document.getElementById(control.getAttribute('aria-controls'));
    function expand(open) {
      control.setAttribute('aria-expanded', String(open));
      panel.classList.toggle('panel-closed', !open);
    }
    expand(control.getAttribute('aria-expanded') === 'true');
    control.addEventListener('click', () => expand(control.getAttribute('aria-expanded') !== 'true'));
  }
  // Index the current feed, or the sections of one long post. Buttons move
  // within the existing page without changing the route or hiding other posts.
  let outline = [];
  let frame = 0;
  function indexPage(matches) {
    jumps.replaceChildren();
    const headings = matches.length === 1 ? all('.prose h2, .prose h3', matches[0].node) : [];
    const targets = headings.length ? [find('.post-title', matches[0].node), ...headings]
      : matches.map(post => find('.post-title', post.node));
    pageIndex.hidden = targets.length < 2;
    outline = [];
    if (pageIndex.hidden) return;
    outline = targets.map((target, i) => {
      const label = headings.length && i === 0 ? 'Introduction' : target.textContent;
      const button = element('button', label);
      button.type = 'button';
      // Measure the same point we scroll to, including the post metadata.
      const anchor = target.closest('header') ? target.closest('article') : target;
      button.addEventListener('click', () => afterMenu(() => {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
        anchor.scrollIntoView({ block: 'start' });
      }));
      jumps.append(button);
      return { button, anchor };
    });
    queueProgress();
  }
  function queueProgress() {
    if (frame || outline.length < 2) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!outline.length) return;
      const threshold = find('.site-header').offsetHeight + 54;
      const positions = outline.map(entry => entry.anchor.getBoundingClientRect().top);
      const atEnd = window.scrollY > 0 && window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      let active = 0;
      positions.forEach((top, i) => { if (top <= threshold || atEnd) active = i; });
      const start = positions[active];
      const end = positions[active + 1] ?? find('#post-list').getBoundingClientRect().bottom;
      const percent = atEnd ? 100 : Math.max(0, Math.min(100, 100 * (threshold - start) / Math.max(1, end - start)));
      outline.forEach(({button}, i) => {
        if (i === active) {
          button.setAttribute('aria-current', 'location');
          button.style.setProperty('--progress', Math.round(percent) + '%');
        } else button.removeAttribute('aria-current');
      });
    });
  }
  window.addEventListener('scroll', queueProgress, { passive: true });
  window.addEventListener('resize', queueProgress);
  document.fonts.ready.then(queueProgress);

  // A single saved list is shared across page loads at this origin.
  const saved = new Set();
  let persistent = true;
  function readSaved() {
    if (!persistent) return;
    try {
      const entries = JSON.parse(localStorage.getItem(storageKey) || '[]');
      saved.clear();
      for (const slug of entries) if (available.has(slug)) saved.add(slug);
    } catch { persistent = false; }
  }
  function refreshPage() {
    updateBookmarks();
    if (savedOnly) {
      for (const post of posts) post.node.hidden = !saved.has(post.slug);
      find('#saved-empty').hidden = saved.size !== 0;
    }
    browse.paginate(posts.filter(post => !savedOnly || saved.has(post.slug)));
    indexPage(page.hidden ? [] : posts.filter(p => !p.node.hidden));
  }

  let noticeTimer;
  function notify(message, offerSaved = false) {
    const status = find('#notice');
    const messageBox = element('div', message);
    if (offerSaved) messageBox.append(link('View saved', savedURL));
    status.replaceChildren(messageBox);
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => status.replaceChildren(), 4000);
  }
  function updateBookmarks() {
    for (const { slug, button, title } of posts) {
      const on = saved.has(slug);
      button.setAttribute('aria-pressed', String(on));
      find('.save-label', button).textContent = on ? 'Saved' : 'Save';
      button.title = on ? 'Remove bookmark' : 'Save post';
      button.setAttribute('aria-label', button.title + ' — ' + title);
    }
    for (const count of all('.mobile-nav .count, .saved-link .count')) count.textContent = saved.size;
  }
  for (const post of posts) {
    post.button.addEventListener('click', () => {
      readSaved();
      const adding = !saved.has(post.slug);
      if (adding) saved.add(post.slug);
      else saved.delete(post.slug);
      try { localStorage.setItem(storageKey, JSON.stringify([...saved])); }
      catch { persistent = false; }
      refreshPage();
      const confirmation = persistent ? 'Post saved' : 'Saved for this visit';
      notify(adding ? confirmation : 'Bookmark removed', adding);

    });
  }

  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) {
      readSaved();
      refreshPage();
    }
  });

  // Copy exactly the displayed source. A manual selection works if clipboard
  // access is unavailable when the page is opened with a file:// URL.
  for (const block of all('.post pre')) {
    const code = find('code', block);
    if (!code) continue;
    const language = (code.className.match(/language-([a-z0-9_+-]+)/i) || [])[1] || 'code';
    const label = language[0].toUpperCase() + language.slice(1);
    const box = element('div', '', 'code-box');
    const bar = element('div', label, 'code-tools');
    const button = element('button');
    button.type = 'button';
    button.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg><span>Copy code</span>';
    block.tabIndex = 0;
    block.setAttribute('aria-label', label + ' example');
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        find('span', button).textContent = 'Copied';
        setTimeout(() => { find('span', button).textContent = 'Copy code'; }, 2000);
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        notify('Code selected. Use Copy on your device.');
      }
    });
    bar.append(button);
    block.before(box);
    box.append(bar, block);
  }

  function showSearch(open) {
    form.classList.toggle('is-open', open);
    searchToggle.setAttribute('aria-expanded', String(open));
    searchToggle.setAttribute('aria-label', open ? 'Close search' : 'Search posts');
    find('use', searchToggle).setAttribute('href', open ? '#i-close' : '#i-search');
  }
  // The Bootstrap component owns scroll locking, focus trapping and the
  // backdrop. Keep navigation pending until its exit transition is finished.
  const menu = bootstrap.Offcanvas.getOrCreateInstance(sidebar);
  let menuPhase = 'closed';
  let closeRequested = false;
  let nextAction = null;
  let resumeSearch = false;
  let searchTimer;
  let menuScroll = 0;
  let navigating = false;
  const background = all('.site-header, #main, .site-footer, .skip, #notice');

  // A temporary history entry makes phone Back dismiss the drawer first.
  // Hosts that restrict the History API can still use the normal controls.
  const inMenuHistory = () => history.state?.diyMenu === true;
  if (inMenuHistory()) history.replaceState(null, '');
  function afterMenu(action) {
    if (menuPhase === 'closed') return action();
    nextAction = action;
    if (menuPhase !== 'closing') menu.hide();
  }
  menuButton.addEventListener('click', () => {
    if (menuPhase === 'closed' && narrow.matches) menu.show(menuButton);
  });
  sidebar.addEventListener('show.bs.offcanvas', () => {
    menuPhase = 'opening';
    closeRequested = false;
    clearTimeout(searchTimer);
    menuScroll = window.scrollY;
    resumeSearch = form.classList.contains('is-open');
    if (resumeSearch) {
      runSearch();
      showSearch(false);
    }
    navigating = false;
    menuButton.setAttribute('aria-expanded', 'true');
    drawerBody.scrollTop = 0;
    if (!inMenuHistory()) {
      try { history.pushState({ diyMenu: true }, ''); }
      catch { /* An embedded viewer can prohibit same-page history entries. */ }
    }
    for (const node of background) node.inert = true;
  });
  sidebar.addEventListener('shown.bs.offcanvas', () => {
    menuPhase = 'open';
    if (closeRequested || !narrow.matches) menu.hide();
    else find('[data-bs-dismiss="offcanvas"]', sidebar).focus({ preventScroll: true });
  });
  sidebar.addEventListener('hide.bs.offcanvas', event => {
    // A close, rapid selection or resize can arrive before Bootstrap has
    // activated its focus trap. Wait for shown before deactivating it.
    if (menuPhase === 'opening') {
      event.preventDefault();
      closeRequested = true;
      return;
    }
    menuPhase = 'closing';
    menuButton.setAttribute('aria-expanded', 'false');
    if (inMenuHistory() && !navigating) history.back();
  });
  sidebar.addEventListener('hidden.bs.offcanvas', () => {
    menuPhase = 'closed';
    for (const node of background) node.inert = false;
    drawerBody.scrollTop = 0;
    const action = nextAction;
    nextAction = null;
    if (action) return action();
    if (resumeSearch && narrow.matches) showSearch(true);
    if (narrow.matches) {
      menuButton.focus({ preventScroll: true });
      window.scrollTo({ top: menuScroll, behavior: 'instant' });
    } else {
      // The trigger is hidden on desktop. Send keyboard focus to the article.
      main.focus({ preventScroll: true });
    }
  });
  window.addEventListener('popstate', () => {
    if (inMenuHistory()) {
      if (narrow.matches && menuPhase === 'closed') menu.show(menuButton);
      else if (!narrow.matches) history.replaceState(null, '');
    } else if (menuPhase !== 'closed') {
      menu.hide();
    } else syncSearch();
  });
  // Escape during entry precedes Bootstrap's focus trap.
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuPhase === 'opening') {
      event.preventDefault();
      closeRequested = true;
    }
  });

  // Ignore multi-touch gestures, text selections and ordinary vertical scrolling.
  let origin;
  sidebar.addEventListener('touchstart', event => {
    origin = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  sidebar.addEventListener('touchcancel', () => { origin = null; }, { passive: true });
  sidebar.addEventListener('touchend', event => {
    if (!origin || event.touches.length || !event.changedTouches.length) return;
    const point = event.changedTouches[0];
    const dx = point.clientX - origin.clientX;
    const dy = point.clientY - origin.clientY;
    origin = null;
    if (dx > 70 && dx > 2 * Math.abs(dy) && !window.getSelection()?.toString()) menu.hide();
  }, { passive: true });


  // On a menu selection, replace only its temporary history entry. Going
  // Back from a new page then leads to the article the visitor was reading.
  sidebar.addEventListener('click', event => {
    const a = event.target.closest('a[href]');
    if (!a || menuPhase === 'closed' || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || a.target || event.defaultPrevented) return;
    event.preventDefault();
    if (a.href === location.href) return menu.hide();
    const replace = inMenuHistory();
    navigating = true;
    afterMenu(() => replace ? location.replace(a.href) : location.assign(a.href));
  });

  find('#back-top').addEventListener('click', () => {
    window.scrollTo(0, 0);
    find('.brand').focus({ preventScroll: true });
  });


  const browse = window.createBlogBrowser({
    main, page, directory, catalog, home, refresh: refreshPage, closeSearch
  });
  function syncSearch() {
    clearTimeout(searchTimer);
    search.value = browse.restore();
    showSearch(Boolean(search.value) && narrow.matches);
  }
  function runSearch() {
    clearTimeout(searchTimer);
    browse.search(search.value.trim());
  }
  function closeSearch() {
    search.value = '';
    runSearch();
    showSearch(false);
    if (narrow.matches) searchToggle.focus();
    else search.blur();
  }
  search.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(runSearch, 180);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    runSearch();
    if (search.value.trim()) find('#main').focus({ preventScroll: true });
    else search.focus();
  });
  searchToggle.addEventListener('click', () => {
    if (form.classList.contains('is-open')) closeSearch();
    else {
      showSearch(true);
      search.focus();
    }
  });
  document.addEventListener('keydown', event => {
    if (menuPhase !== 'closed' || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '/' && document.activeElement !== search) {
      event.preventDefault();
      showSearch(narrow.matches);
      search.focus();
      search.select();
    }
    if (event.key === 'Escape' && (form.contains(document.activeElement) || form.classList.contains('is-open'))) {
      event.preventDefault();
      closeSearch();
    }
  });
  narrow.addEventListener('change', () => {
    arrangeSidebar();
    if (!narrow.matches && menuPhase !== 'closed') menu.hide();
    if (narrow.matches) bootstrap.Dropdown.getInstance(find('#topic-toggle'))?.hide();
    showSearch(narrow.matches && (document.activeElement === search || Boolean(search.value.trim())));
  });

  // Keep the current browser's bookmarks in sync on Back/Forward, too.
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      readSaved();
      syncSearch();
    }
  });
  readSaved();
  syncSearch();
})();

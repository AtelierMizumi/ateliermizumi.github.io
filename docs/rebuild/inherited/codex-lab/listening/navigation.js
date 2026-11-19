function pageKey(url) {
  return url.pathname + url.search;
}

// Resolve document-relative URLs before moving a main into the shell document.
function resolveLinks(main, url) {
  for (const element of main.querySelectorAll('[href], [src]')) {
    const attribute = element.hasAttribute('href') ? 'href' : 'src';
    const value = element.getAttribute(attribute);
    if (!value.startsWith('#')) element.setAttribute(attribute, new URL(value, url).href);
  }
}

export function bindNavigation(onPage) {
  let main = document.querySelector('main');
  let visibleUrl = new URL(location.href);
  let entry = 0;
  let nextEntry = 0;
  let pending;
  const pages = new Map();
  const visits = new Map();
  const headerLinks = [...document.querySelectorAll('.site-header a[data-route]')];

  history.scrollRestoration = 'manual';
  history.replaceState({ companion: entry }, '');
  resolveLinks(main, visibleUrl);
  for (const link of headerLinks) link.href = link.href;
  pages.set(pageKey(visibleUrl), { main, title: document.title });

  function remember(link = document.activeElement) {
    visits.set(entry, { x: scrollX, y: scrollY, link: link instanceof HTMLElement ? link : null });
  }

  async function navigate(url, historyMode = 'push', toEntry) {
    pending?.abort();
    const controller = pending = new AbortController();
    let page = pages.get(pageKey(url));
    if (!page) {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error('Page request failed');
        const incoming = new DOMParser().parseFromString(await response.text(), 'text/html');
        const content = incoming.querySelector('main[data-view]');
        if (!content || !incoming.title) throw new Error('Page has no companion content');
        resolveLinks(content, url);
        page = { main: document.adoptNode(content), title: incoming.title };
        pages.set(pageKey(url), page);
      } catch {
        if (!controller.signal.aborted) {
          if (historyMode === 'pop') location.reload();
          else location.assign(url);
        }
        return;
      }
    }
    if (controller.signal.aborted) return;
    pending = null;

    if (historyMode === 'push') {
      entry = ++nextEntry;
      history.pushState({ companion: entry }, '', url);
    } else {
      entry = toEntry ?? ++nextEntry;
      if (toEntry == null) history.replaceState({ companion: entry }, '');
    }

    const changed = main !== page.main;
    if (changed) main.replaceWith(page.main);
    main = page.main;
    visibleUrl = url;
    document.title = page.title;
    document.body.dataset.view = main.dataset.view;
    for (const link of headerLinks) {
      if (new URL(link.href).pathname === url.pathname) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }

    const visit = historyMode === 'pop' ? visits.get(entry) : undefined;
    if (visit?.link?.isConnected) visit.link.focus({ preventScroll: true });
    else if (changed) main.focus({ preventScroll: true });
    if (visit) window.scrollTo(visit.x, visit.y);
    else if (url.hash) document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView();
    else window.scrollTo(0, 0);
    if (changed) onPage(main);
  }

  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[data-route]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin) return;
    event.preventDefault();
    if (url.href === visibleUrl.href) {
      pending?.abort();
      if (location.href !== visibleUrl.href) history.replaceState({ companion: entry }, '', visibleUrl);
      return;
    }
    remember(link);
    void navigate(url);
  });

  window.addEventListener('popstate', event => {
    if (event.state?.companion === entry && location.pathname === visibleUrl.pathname) return;
    const url = new URL(location.href);
    remember();
    void navigate(url, 'pop', event.state?.companion);
  });

  onPage(main);
}

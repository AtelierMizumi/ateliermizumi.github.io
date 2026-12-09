import { t, type SupportedLocale } from '../lib/i18n';
import { getActiveLocale } from './i18n-runtime';

function formatReadTime(words: number, lang: SupportedLocale): string {
  const mins = Math.max(1, Math.round(words / 210));
  if (lang === 'en') return `${mins} min read`;
  if (lang === 'ja') return `約${mins}分`;
  return `~${mins} phút đọc`;
}

function slugifyHeading(text: string, idx: number): string {
  const clean = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return clean ? `sec-${clean}-${idx}` : `sec-${idx}`;
}

export function mountPostReading(): () => void {
  if (typeof document === 'undefined') return () => {};
  const root = document.querySelector<HTMLElement>('.scene--post');
  const article = root?.querySelector<HTMLElement>('.post-main');
  if (!root || !article) return () => {};

  const tocDesktop = root.querySelector<HTMLElement>('[data-post-toc]');
  const tocMobile = root.querySelector<HTMLElement>('[data-post-toc-mobile]');
  const readTimeEl = root.querySelector<HTMLElement>('[data-post-readtime]');
  const lightbox = document.querySelector<HTMLElement>('[data-post-lightbox]');
  const lbFig = lightbox?.querySelector<HTMLElement>('[data-lightbox-fig]');
  const lbCap = lightbox?.querySelector<HTMLElement>('[data-lightbox-caption]');
  const lbClose = lightbox?.querySelector<HTMLButtonElement>('[data-lightbox-close]');

  const cleanups: Array<() => void> = [];

  // 1. Reading time estimate
  const words = (article.textContent ?? '').trim().split(/\s+/).filter(Boolean).length;
  const syncReadTime = () => {
    if (readTimeEl) readTimeEl.textContent = formatReadTime(words, getActiveLocale());
  };
  syncReadTime();

  // 2. Build TOC from h2/h3 headings (skipping article title itself and series nav heading)
  const headings = [...article.querySelectorAll<HTMLElement>('h2:not(.post__title), h3')].filter(
    (h) => !h.closest('.series-nav'),
  );
  const tocEntries = headings.map((h, i) => {
    if (!h.id) h.id = slugifyHeading(h.textContent ?? '', i);
    return { id: h.id, label: (h.textContent ?? '').trim(), level: h.tagName === 'H3' ? 3 : 2, el: h };
  });

  const renderTocInto = (navEl: HTMLElement | null) => {
    if (!navEl) return;
    if (tocEntries.length === 0) {
      navEl.innerHTML = '';
      return;
    }
    const ul = document.createElement('ul');
    ul.className = 'post-toc__list';
    for (const entry of tocEntries) {
      const li = document.createElement('li');
      li.className = entry.level === 3 ? 'post-toc__item post-toc__item--sub' : 'post-toc__item';
      const a = document.createElement('a');
      a.href = `#${entry.id}`;
      a.textContent = entry.label;
      a.dataset.tocId = entry.id;
      a.addEventListener('click', (e) => {
        e.preventDefault();
        entry.el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const det = a.closest('details');
        if (det) det.open = false;
      });
      li.appendChild(a);
      ul.appendChild(li);
    }
    navEl.innerHTML = '';
    navEl.appendChild(ul);
  };

  renderTocInto(tocDesktop ?? null);
  renderTocInto(tocMobile ?? null);

  const rail = root.querySelector<HTMLElement>('[data-post-rail]');
  const mobileWrap = root.querySelector<HTMLElement>('.post-toc-mobile');
  if (tocEntries.length === 0) {
    if (rail) rail.hidden = true;
    if (mobileWrap) mobileWrap.hidden = true;
  }

  // Highlight active TOC heading based on scroll position inside .post-main
  const syncActiveToc = () => {
    if (tocEntries.length === 0) return;
    const artTop = article.getBoundingClientRect().top;
    let activeId = tocEntries[0].id;
    for (const entry of tocEntries) {
      if (entry.el.getBoundingClientRect().top - artTop <= 72) {
        activeId = entry.id;
      }
    }
    root.querySelectorAll<HTMLAnchorElement>('[data-toc-id]').forEach((a) => {
      if (a.dataset.tocId === activeId) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };
  article.addEventListener('scroll', syncActiveToc, { passive: true });
  cleanups.push(() => article.removeEventListener('scroll', syncActiveToc));
  syncActiveToc();

  // 3. Inject Copy Code buttons on every <pre> block
  const copyButtons: HTMLButtonElement[] = [];
  article.querySelectorAll<HTMLPreElement>('pre').forEach((pre) => {
    if (pre.querySelector('.post-copy-btn')) return;
    pre.classList.add('post-pre-has-copy');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'post-copy-btn';
    btn.textContent = t(getActiveLocale(), 'post.copy');
    let resetTimer = 0;
    btn.addEventListener('click', async () => {
      const code = pre.querySelector('code')?.textContent ?? pre.textContent ?? '';
      try {
        await navigator.clipboard.writeText(code.trimEnd());
        btn.textContent = t(getActiveLocale(), 'post.copied');
        btn.dataset.copied = '1';
      } catch {
        btn.textContent = t(getActiveLocale(), 'post.copied');
      }
      clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        delete btn.dataset.copied;
        btn.textContent = t(getActiveLocale(), 'post.copy');
      }, 1600);
    });
    pre.appendChild(btn);
    copyButtons.push(btn);
  });

  // 4. Image Lightbox (create <img> dynamically only when opened)
  const closeLightbox = () => {
    if (!lightbox) return;
    lightbox.hidden = true;
    lightbox.dataset.open = '0';
    lightbox.querySelector('[data-lightbox-img]')?.remove();
  };
  const openLightbox = (img: HTMLImageElement) => {
    if (!lightbox || !lbFig) return;
    lightbox.querySelector('[data-lightbox-img]')?.remove();
    const preview = document.createElement('img');
    preview.className = 'post-lightbox__img';
    preview.setAttribute('data-lightbox-img', '');
    preview.src = img.currentSrc || img.src;
    preview.alt = img.alt || '';
    lbFig.insertBefore(preview, lbCap ?? null);
    if (lbCap) lbCap.textContent = img.alt || '';
    lightbox.hidden = false;
    lightbox.dataset.open = '1';
    lbClose?.focus();
  };

  article.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
    img.classList.add('post-zoomable-img');
    const onImgClick = () => openLightbox(img);
    img.addEventListener('click', onImgClick);
    cleanups.push(() => img.removeEventListener('click', onImgClick));
  });

  if (lightbox && lbClose) {
    const onBackdropClick = (e: Event) => {
      if (e.target === lightbox) closeLightbox();
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lightbox.dataset.open === '1') {
        e.stopImmediatePropagation();
        e.preventDefault();
        closeLightbox();
      }
    };
    lbClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', onBackdropClick);
    addEventListener('keydown', onEsc, true);
    cleanups.push(() => {
      lbClose.removeEventListener('click', closeLightbox);
      lightbox.removeEventListener('click', onBackdropClick);
      removeEventListener('keydown', onEsc, true);
      closeLightbox();
    });
  }

  // 5. Locale change updates read-time & copy button labels
  const onLang = () => {
    syncReadTime();
    const label = t(getActiveLocale(), 'post.copy');
    for (const btn of copyButtons) {
      if (btn.dataset.copied !== '1') btn.textContent = label;
    }
  };
  window.addEventListener('atelier:lang-change', onLang);
  cleanups.push(() => window.removeEventListener('atelier:lang-change', onLang));

  return () => {
    cleanups.forEach((fn) => fn());
  };
}

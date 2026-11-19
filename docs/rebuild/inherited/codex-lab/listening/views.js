export function bindView(main) {
  const filters = main.querySelector('[data-filters]');
  const gallery = main.querySelector('[data-gallery]');
  if (filters?.hidden) {
    const rows = [...main.querySelectorAll('[data-topic]')];
    const buttons = [...filters.querySelectorAll('button')];
    const count = filters.querySelector('output');
    filters.hidden = false;
    count.textContent = `${rows.length} mục`;
    filters.addEventListener('click', event => {
      const filter = event.target.closest('[data-filter]');
      if (!filter) return;
      for (const button of buttons) button.setAttribute('aria-pressed', String(button === filter));
      for (const row of rows) row.hidden = filter.dataset.filter !== 'all' && row.dataset.topic !== filter.dataset.filter;
      count.textContent = `${rows.filter(row => !row.hidden).length} mục`;
    });
  }
  const controls = gallery?.querySelector('[data-gallery-controls]');
  if (controls?.hidden) {
    const buttons = [...controls.querySelectorAll('button')];
    const panels = [...gallery.querySelectorAll('[data-panel]')];
    const status = gallery.querySelector('output');
    controls.hidden = false;
    for (const panel of panels.slice(1)) panel.hidden = true;
    controls.addEventListener('click', event => {
      const preview = event.target.closest('[data-preview]');
      if (!preview) return;
      for (const button of buttons) button.setAttribute('aria-pressed', String(button === preview));
      for (const panel of panels) panel.hidden = panel.dataset.panel !== preview.dataset.preview;
      status.textContent = panels.find(panel => !panel.hidden).dataset.caption;
    });
  }
}

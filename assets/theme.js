(() => {
  // Shared original navigation treatment and Premium layout.
  const source = document.currentScript?.src;
  if (source && !document.querySelector('link[data-premium-design]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = new URL('premium-design.css?v=112', source).href;
    css.setAttribute('data-premium-design', '');
    document.head.append(css);
  }
  const key = 'pn-theme';
  const root = document.documentElement;
  let chosen;
  try { chosen = localStorage.getItem(key); } catch {}
  const theme = chosen === 'light' || chosen === 'dark' ? chosen : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  root.dataset.theme = theme;
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('theme-toggle');
    const apply = value => {
      root.dataset.theme = value;
      button.textContent = value === 'dark' ? '☀ Tema claro' : '☾ Tema escuro';
      button.setAttribute('aria-pressed', String(value === 'dark'));
      button.setAttribute('aria-label', value === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro');
    };
    apply(theme);
    button.addEventListener('click', () => {
      const value = root.dataset.theme === 'dark' ? 'light' : 'dark';
      apply(value);
      try { localStorage.setItem(key, value); } catch {}
    });
  });
})();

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
    let themeFrame = 0;
    button.addEventListener('click', () => {
      const value = root.dataset.theme === 'dark' ? 'light' : 'dark';
      // Commit theme colours together, rather than animating the background
      // while the foreground is already using the new theme.
      cancelAnimationFrame(themeFrame);
      root.classList.add('pn-theme-changing');
      apply(value);
      try { localStorage.setItem(key, value); } catch {}
      themeFrame = requestAnimationFrame(() => {
        themeFrame = requestAnimationFrame(() => {
          root.classList.remove('pn-theme-changing');
          themeFrame = 0;
        });
      });
    });
  });
})();

/* v1.7.1 — shared navigation, without changing authentication or page content. */
(() => {
  const source = document.currentScript?.src;
  if (source && !document.querySelector('link[data-revision-nav]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = new URL('revision-nav.css?v=222', source).href;
    css.setAttribute('data-revision-nav', '');
    document.head.append(css);
  }
  function addRevisionLink() {
    const nav = document.querySelector('header .header-inner nav');
    if (!nav) return;
    nav.classList.add('pn-has-review');
    let link = nav.querySelector('a[href="revisao.html"]');
    if (!link) {
      link = document.createElement('a');
      link.href = 'revisao.html';
      const premium = nav.querySelector('a[href="premium.html"]');
      if (premium) nav.insertBefore(link, premium);
      else nav.append(link);
    }
    link.classList.add('pn-revision-nav');
    if (!link.querySelector('.pn-brain-icon')) {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '1.65');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      svg.classList.add('pn-brain-icon');
      const outline = 'M12 5.2c-1.5-2.7-5.2-2.5-6.3.7C3.2 6.6 2.3 9.1 3.5 11.2c-1.5 2.1-.6 5.1 1.9 6.1.2 2.9 4.3 4.1 6.6 1.5V5.2Z';
      const folds = 'M5.7 5.9c.2 1.4 1 2.4 2.4 2.9M3.5 11.2c1.4-.7 3-.1 3.6 1.4M5.4 17.3c1.5.2 2.7-.5 3.4-1.8M12 11c-1.7 0-2.8.9-3.3 2.1';
      for (const mirror of [false, true]) {
        const group = document.createElementNS(ns, 'g');
        if (mirror) group.setAttribute('transform', 'translate(24 0) scale(-1 1)');
        for (const d of [outline, folds]) {
          const path = document.createElementNS(ns, 'path');
          path.setAttribute('d', d);
          group.append(path);
        }
        svg.append(group);
      }
      const label = document.createElement('span');
      label.textContent = 'Revisão';
      link.replaceChildren(svg, label);
    }
    if (location.pathname.split('/').pop() === 'revisao.html') {
      nav.querySelectorAll('[aria-current="page"]').forEach(a => { if (a !== link) a.removeAttribute('aria-current'); });
      link.setAttribute('aria-current', 'page');
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addRevisionLink, { once: true });
  else addRevisionLink();
})();

/* v2.2.2 — compact, accessible achievements and account shortcuts. */
(() => {
  function addIconLinks() {
    const nav = document.querySelector('header .header-inner nav');
    if (!nav) return;
    const ns = 'http://www.w3.org/2000/svg';
    const icons = [
      {href:'conquistas.html', label:'Conquistas', type:'trophy',
       paths:['M8 3h8v6a4 4 0 0 1-8 0V3Z','M8 5H4v2a4 4 0 0 0 4 4','M16 5h4v2a4 4 0 0 1-4 4','M12 13v5','M8 21h8','M9 18h6']},
      {href:'conta.html', label:'A minha conta', type:'profile',
       paths:['M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z','M5 20v-1a7 7 0 0 1 14 0v1']}
    ];
    const page = location.pathname.split('/').pop();
    for (const {href,label,type,paths} of icons) {
      let link = nav.querySelector('a[href="'+href+'"]');
      if (!link) {
        link = document.createElement('a');
        link.href = href;
        const account = nav.querySelector('a[href="conta.html"]');
        if (type==='trophy' && account) nav.insertBefore(link,account);
        else nav.append(link);
      }
      link.classList.add('pn-icon-nav');
      link.classList.add('pn-'+type+'-nav');
      link.setAttribute('aria-label',label);
      link.setAttribute('title',label);
      if (!link.querySelector('.pn-nav-glyph')) {
        const svg = document.createElementNS(ns,'svg');
        for (const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'})) svg.setAttribute(k,v);
        svg.classList.add('pn-nav-glyph');
        for (const d of paths) {
          const path = document.createElementNS(ns,'path');
          path.setAttribute('d',d);
          svg.append(path);
        }
        link.replaceChildren(svg);
      }
      if (page===href) {
        nav.querySelectorAll('[aria-current="page"]').forEach(a=>{if(a!==link)a.removeAttribute('aria-current');});
        link.setAttribute('aria-current','page');
      } else link.removeAttribute('aria-current');
    }
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',addIconLinks,{once:true});
  else addIconLinks();
})();

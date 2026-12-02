(() => {
  'use strict';
  const root = document.documentElement;
  const translations = window.octelTranslations || {};
  const supported = new Set(['fr', 'en', 'es', 'de', 'it']);
  const key = 'octel-language';
  const normalize = s => s.trim().replace(/\s+/g, ' ');
  const translate = (text, locale = root.lang) => translations[locale]?.[normalize(text)] ?? text;
  window.octelTranslate = translate;
  const originals = [];
  const excluded = 'script,style,noscript,.legal-original,.mediation,[data-locale],[data-language-code]';
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.parentElement.closest(excluded) && translations.en?.[normalize(node.nodeValue)]) {
      originals.push([node, null, node.nodeValue]);
    }
  }
  for (const attr of ['aria-label', 'alt', 'data-photo-alt', 'content']) {
    document.querySelectorAll(`[${attr}]`).forEach(el => {
      if (!el.closest(excluded) && translations.en?.[normalize(el.getAttribute(attr))]) originals.push([el, attr, el.getAttribute(attr)]);
    });
  }
  const pageTitle = document.title;
  const legal = document.querySelector('.legal-original');
  const legalPage = legal && (location.pathname.endsWith('/cgv.html') ? 'cgv' : 'mentions-legales');
  const cache = new Map();
  let originalDetails, legalTranslation, originalLabel, legalNote;
  if (legal) {
    originalDetails = document.createElement('details');
    originalDetails.className = 'legal-source';
    originalLabel = document.createElement('summary');
    originalDetails.append(originalLabel);
    legalTranslation = document.createElement('div');
    legalTranslation.hidden = true;
    legalNote = document.createElement('p');
    legalNote.className = 'legal-translation-note';
    legalNote.hidden = true;
    legal.before(legalNote, legalTranslation, originalDetails);
    originalDetails.append(legal);
    const mediation = document.querySelector('.mediation');
    if (mediation) originalDetails.append(mediation);
  }
  async function renderLegal(locale) {
    if (!legal) return;
    originalDetails.classList.remove('has-translation');
    originalDetails.open = true;
    legalTranslation.hidden = legalNote.hidden = true;
    if (locale === 'fr') return;
    originalLabel.textContent = translate('Texte français d’origine', locale);
    try {
      if (!cache.has(locale)) cache.set(locale, fetch(`legal-locales/${legalPage}-${locale}.json`).then(r => {
        if (!r.ok) throw new Error('Translation unavailable');
        return r.json();
      }).catch(e => {cache.delete(locale); throw e;}));
      const blocks = await cache.get(locale);
      if (root.lang !== locale) return;
      const content = document.createDocumentFragment();
      let target = content;
      for (const [tag, text, links] of blocks) {
        if (!['h2','h3','h4','p','address'].includes(tag)) continue;
        if (tag === 'h2' && legalPage === 'cgv') {
          target = document.createElement('section');
          target.className = 'mediation'; content.append(target);
        }
        const line = document.createElement(tag);
        line.textContent = text;
        for (const [url, label] of links) {
          if (!/^(https?:\/\/|mailto:)/.test(url)) continue;
          const a = document.createElement('a'); a.href = url;
          a.textContent = label || url;
          const last = line.lastChild;
          const ix = label && last?.nodeType === Node.TEXT_NODE ? last.nodeValue.indexOf(label) : -1;
          if (ix >= 0) {
            const rest = last.nodeValue.slice(ix + label.length);
            last.nodeValue = last.nodeValue.slice(0, ix);
            line.append(a, rest);
          } else {
            line.append(' (', a, ')');
          }
        }
        target.append(line);
      }
      legalTranslation.replaceChildren(content);
      legalTranslation.lang = locale;
      legalTranslation.hidden = legalNote.hidden = false;
      legalNote.textContent = translate('Traduction automatique à titre informatif. Le texte français fait foi.', locale);
      originalDetails.classList.add('has-translation');
      originalDetails.open = false;
    } catch (e) {
      if (root.lang === locale) {
        legalNote.hidden = false;
        legalNote.textContent = translate('Traduction indisponible. Le texte original est affiché.', locale);
      }
    }
  }
  function update(locale, persist = false) {
    root.lang = locale;
    if (persist) {try {localStorage.setItem(key, locale);} catch (e) {}}
    for (const [node, attr, original] of originals) {
      const value = translate(original, locale);
      if (attr) node.setAttribute(attr, value);
      else node.nodeValue = original.replace(/\S(?:[\s\S]*\S)?/, () => value.trim());
    }
    document.title = translate(pageTitle, locale);
    document.querySelectorAll('[data-language-code]').forEach(el => {el.textContent = locale.toUpperCase();});
    document.querySelectorAll('[data-locale]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.locale === locale)));
    renderLegal(locale);
    document.dispatchEvent(new CustomEvent('octel:languagechange'));
  }
  document.querySelectorAll('[data-language-picker]').forEach(picker => {
    const button = picker.querySelector('.language-button');
    const list = picker.querySelector('.language-list');
    let pinned = false;
    const show = () => {list.hidden = false; button.setAttribute('aria-expanded', 'true');};
    const hide = () => {pinned = false; list.hidden = true; button.setAttribute('aria-expanded', 'false');};
    picker.addEventListener('pointerenter', e => {if (e.pointerType === 'mouse') show();});
    picker.addEventListener('pointerleave', () => {if (!pinned && !list.contains(document.activeElement)) hide();});
    button.addEventListener('click', () => {if (pinned) hide(); else {pinned = true; show();}});
    picker.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !list.hidden) {e.stopPropagation(); hide(); button.focus();}
      if (e.key === 'ArrowDown' && e.target === button) {e.preventDefault(); pinned = true; show(); list.querySelector('[aria-pressed="true"]').focus();}
    });
    picker.addEventListener('focusout', e => {if (!picker.contains(e.relatedTarget)) hide();});
    document.addEventListener('pointerdown', e => {if (!picker.contains(e.target)) hide();});
    list.addEventListener('click', e => {
      const option = e.target.closest('[data-locale]');
      if (option) {update(option.dataset.locale, true); hide(); button.focus();}
    });
  });
  let stored; try {stored = localStorage.getItem(key);} catch (e) {}
  const preference = (navigator.languages || [navigator.language]).map(s => s?.split('-')[0]).find(s => supported.has(s));
  update(supported.has(stored) ? stored : preference || 'fr');
})();

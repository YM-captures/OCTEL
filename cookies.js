(() => {
  'use strict';
  const key = 'octel-preferences-choice';
  const preferenceKeys = ['octel-language', 'octel-theme'];
  const read = name => {try {return localStorage.getItem(name);} catch (e) {return null;}};
  const write = (name, value) => {try {localStorage.setItem(name, value);} catch (e) {}};
  const remove = name => {try {localStorage.removeItem(name);} catch (e) {}};
  const available = new Map();
  let choice = null;
  try {
    const saved = JSON.parse(read(key));
    if (saved && typeof saved.remember === 'boolean' && saved.until > Date.now()) choice = saved.remember;
    else if (saved) {remove(key); preferenceKeys.forEach(remove);}
  } catch (e) {}
  window.octelPreferences = {
    get(name) {return choice === true && preferenceKeys.includes(name) ? read(name) : null;},
    set(name, value) {
      if (!preferenceKeys.includes(name)) return;
      available.set(name, value);
      if (choice === true) write(name, value);
    }
  };
  if (window.octelPreferences.get('octel-theme') === 'light') document.documentElement.dataset.theme = 'light';

  document.addEventListener('DOMContentLoaded', () => {
    const note = document.querySelector('#cookie-note');
    if (!note) return;
    const buttons = [...note.querySelectorAll('[data-preference-choice]')];
    let opener = null;
    note.hidden = choice !== null;
    document.querySelectorAll('[data-cookie-open]').forEach(button => {
      button.hidden = false;
      button.addEventListener('click', () => {
        opener = button;
        note.hidden = false;
        (buttons.find(b => b.dataset.preferenceChoice === (choice === true ? 'yes' : 'no')) ?? buttons[0])?.focus({preventScroll:true});
      });
    });
    function close() {
      note.hidden = true;
      opener?.focus({preventScroll:true});
      opener = null;
    }
    buttons.forEach(button => button.addEventListener('click', () => {
      choice = button.dataset.preferenceChoice === 'yes';
      if (choice) available.forEach((value, name) => write(name, value));
      else preferenceKeys.forEach(remove);
      // Remember the privacy choice itself in both cases so neither is prompted again.
      write(key, JSON.stringify({remember: choice, until: Date.now() + 180 * 24 * 60 * 60 * 1000}));
      close();
    }));
    note.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
    });
  });
})();

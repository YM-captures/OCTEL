(() => {
  'use strict';
  const note = document.querySelector('#cookie-note');
  const acknowledge = note?.querySelector('[data-cookie-ack]');
  if (!acknowledge) return;
  const key = 'octel-cookie-notice-v1';
  let opener = null;
  let seen = false;
  for (const storage of ['localStorage', 'sessionStorage']) {
    try { seen ||= window[storage].getItem(key) === 'seen'; } catch (e) {}
  }
  note.hidden = seen;
  document.querySelectorAll('[data-cookie-open]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => {
      opener = button;
      note.hidden = false;
      acknowledge.focus({preventScroll:true});
    });
  });
  function close() {
    note.hidden = true;
    for (const storage of ['localStorage', 'sessionStorage']) {
      try { window[storage].setItem(key, 'seen'); break; } catch (e) {}
    }
    opener?.focus({preventScroll:true});
    opener = null;
  }
  acknowledge.addEventListener('click', close);
  note.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
  });
})();

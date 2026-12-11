import { RINGS } from './index';

// Buttons to compare the rings: local only, at /?rings (see heroSignal.js).
export function ringSwitcher(current, choose) {
  const bar = document.createElement('div');
  Object.assign(bar.style, {
    position: 'fixed', top: '84px', right: 'var(--gutter)', zIndex: 60, display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '6px', maxWidth: '560px',
  });
  const names = Object.keys(RINGS);
  const buttons = names.map((name, i) => {
    const el = document.createElement('button');
    el.className = 'btn btn-secondary';
    el.style.minHeight = '38px';
    el.dataset.ring = name;
    el.textContent = `${i + 1}. ${RINGS[name].name}`;
    el.onclick = () => pick(name);
    bar.append(el);
    return el;
  });
  const mark = (name) => buttons.forEach((el) => { el.style.borderColor = el.dataset.ring === name ? 'var(--accent)' : ''; });
  const pick = (name) => { choose(name); mark(name); };
  const onKey = (e) => {
    const name = names[Number(e.key) - 1];
    if (name && !e.target.closest?.('input, textarea')) pick(name);
  };
  window.addEventListener('keydown', onKey);
  document.body.append(bar);
  mark(current);
  return () => { window.removeEventListener('keydown', onKey); bar.remove(); };
}

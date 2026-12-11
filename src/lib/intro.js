import { useSyncExternalStore } from 'react';

/*
 * Intro state shared by the preloader and the page. The hero waits for the
 * preloader to finish before it plays its entrance, so the two read as one
 * sequence. Components subscribe with useIntroDone().
 */
let done = false;
const listeners = new Set();

export function markIntroDone() {
  if (done) return;
  done = true;
  document.documentElement.classList.remove('is-loading');
  document.documentElement.classList.add('intro-done');
  listeners.forEach((fn) => fn());
}

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const isIntroDone = () => done;

export function useIntroDone() {
  return useSyncExternalStore(subscribe, isIntroDone, () => true);
}

export function onIntroDone(fn) {
  if (done) { fn(); return () => {}; }
  const once = () => { listeners.delete(once); fn(); };
  listeners.add(once);
  return () => listeners.delete(once);
}

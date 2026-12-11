import { useSyncExternalStore } from 'react';

/*
 * Intro state shared by the loading screen and the page. The hero waits for
 * the loading screen to finish before it plays its entrance, so the two read as one
 * sequence. Components subscribe with useIntroDone().
 */
let done = false;
const listeners = new Set();

// Did the loading screen play on this load? (theme.js decides, before first
// paint, by putting `is-loading` on <html>.)
export const introShown = typeof document !== 'undefined'
  && document.documentElement.classList.contains('is-loading');

// The loading screen also waits for the WebGL scene, so its start-up cost is
// paid behind the curtain. Called once it draws, fails, or is not used.
// 'webgl' when it is drawing, 'static' when the page goes without it.
let scene = null;
const sceneListeners = new Set();
export const markScene = (kind) => {
  scene = kind;
  sceneListeners.forEach((fn) => fn(kind));
};
export const sceneKind = () => scene;
export function onScene(fn) {
  sceneListeners.add(fn);
  if (scene) fn(scene);
  return () => sceneListeners.delete(fn);
}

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

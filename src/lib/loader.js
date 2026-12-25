import { introShown, markIntroDone, onIntroDone } from './intro';
import './loader.css';

export function startLoader() {
  if (!introShown || window.scrollY > window.innerHeight * .4) {
    markIntroDone();
    return;
  }
  // A slow or offscreen WebGL canvas must never keep the page locked.
  const deadline = setTimeout(markIntroDone, 850);
  onIntroDone(() => clearTimeout(deadline));
}

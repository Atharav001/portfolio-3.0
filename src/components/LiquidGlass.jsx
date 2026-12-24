import React, { useEffect, useState } from 'react';

/*
 * Liquid-glass refraction for a pill-shaped element.
 *
 * Builds an SVG displacement map sized to the element: neutral (no shift) in
 * the middle, and a smooth inward pull in a thin band along the rounded edge.
 * Applied through `backdrop-filter: url(#id)`, content scrolling under the
 * edge bends like it would under thick glass while the centre stays sharp.
 *
 * Only Chromium-based browsers apply SVG filters in backdrop-filter, so the
 * refraction is enabled there only (html.has-liquid-glass). Other browsers
 * keep the plain blurred glass defined in CSS.
 */

const EDGE = 22; // px width of the refracting band along the rim
const SCALE = 70; // px maximum displacement

function supportsLiquidGlass() {
  if (typeof window === 'undefined') return false;
  const brands = navigator.userAgentData?.brands || [];
  const isChromium = brands.some((b) => /Chromium|Google Chrome|Microsoft Edge/i.test(b.brand));
  const reduceTransparency = window.matchMedia?.('(prefers-reduced-transparency: reduce)').matches;
  return isChromium && !reduceTransparency && CSS.supports('backdrop-filter', 'blur(1px)');
}

// Encode a displacement map for a w×h pill with the given corner radius.
function buildMap(w, h, radius) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const r = Math.min(radius, h / 2, w / 2);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      // Nearest point on the inner rectangle (the pill's "spine").
      const cx = Math.min(Math.max(x + 0.5, r), w - r);
      const cy = Math.min(Math.max(y + 0.5, r), h - r);
      let dx = x + 0.5 - cx;
      let dy = y + 0.5 - cy;
      const dist = Math.hypot(dx, dy);
      const toEdge = r - dist; // distance from the rim, inward
      let red = 128;
      let green = 128;
      if (toEdge < EDGE && dist > 0) {
        const t = 1 - Math.max(toEdge, 0) / EDGE;
        const strength = t * t; // ease-in towards the rim
        dx /= dist;
        dy /= dist;
        // Sample from further inside the glass (opposite the outward normal).
        red = 128 - dx * strength * 127;
        green = 128 - dy * strength * 127;
      }
      const i = (y * w + x) * 4;
      img.data[i] = red;
      img.data[i + 1] = green;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Renders the SVG filter and keeps its map in sync with the element's size.
 * `targetRef` points at the glass element; `id` is the filter id used in CSS.
 */
export default function LiquidGlassFilter({ targetRef, id }) {
  const [map, setMap] = useState(null);
  const [enabled] = useState(supportsLiquidGlass);

  useEffect(() => {
    if (!enabled) return undefined;
    document.documentElement.classList.add('has-liquid-glass');
    const el = targetRef.current;
    if (!el) return undefined;

    let last = '';
    const update = () => {
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      const key = `${w}x${h}`;
      if (!w || !h || key === last) return;
      last = key;
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || h / 2;
      setMap({ href: buildMap(w, h, radius), w, h });
    };
    // Defer the contact card's pixel map until the visitor nears the footer.
    const ro = new ResizeObserver(update);
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) ro.observe(el);
      else ro.unobserve(el);
    }, { rootMargin: '400px' });
    io.observe(el);
    return () => {
      io.disconnect();
      ro.disconnect();
      document.documentElement.classList.remove('has-liquid-glass');
    };
  }, [enabled, targetRef]);

  if (!enabled || !map) return null;

  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <filter id={id} x="0" y="0" width={map.w} height={map.h} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feImage href={map.href} x="0" y="0" width={map.w} height={map.h} preserveAspectRatio="none" result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale={SCALE} xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

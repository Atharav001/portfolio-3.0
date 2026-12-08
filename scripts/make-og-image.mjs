// Builds the 1200×630 social preview for the home page: node scripts/make-og-image.mjs
import sharp from 'sharp';

const SANS = 'Inter, Helvetica Neue, Helvetica, Arial, sans-serif';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';
// A few glowing strokes echo the hero's light-tube cursor.
const tubes = [
  ['M760 700 C 820 520, 1000 520, 980 330 S 1100 60, 1260 40', 18, .55],
  ['M700 720 C 860 560, 900 420, 1060 380 S 1180 200, 1240 -20', 10, .45],
  ['M820 690 C 900 600, 1120 560, 1110 400 S 1000 180, 1150 -30', 6, .7],
];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<defs>
  <radialGradient id="g" cx="85%" cy="40%" r="70%"><stop offset="0" stop-color="#3a1a10"/><stop offset=".55" stop-color="#14131a"/><stop offset="1" stop-color="#0d0e12"/></radialGradient>
  <linearGradient id="name" x1="0" x2="1"><stop offset="0" stop-color="#ff6b3d"/><stop offset="1" stop-color="#f4b74e"/></linearGradient>
  <linearGradient id="t" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#5b6cff"/><stop offset=".55" stop-color="#ff6b3d"/><stop offset="1" stop-color="#f4b74e"/></linearGradient>
  <filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
  <pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#fff" fill-opacity=".045"/></pattern>
</defs>
<rect width="1200" height="630" fill="url(#g)"/><rect width="1200" height="630" fill="url(#dots)"/>
${tubes.map(([d, w, o]) => `<path d="${d}" fill="none" stroke="url(#t)" stroke-width="${w * 3}" stroke-linecap="round" opacity="${o * .5}" filter="url(#blur)"/><path d="${d}" fill="none" stroke="url(#t)" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/><path d="${d}" fill="none" stroke="#fff3ea" stroke-width="${Math.max(1.5, w / 5)}" stroke-linecap="round" opacity=".8"/>`).join('')}
<rect x="72" y="70" width="330" height="40" rx="20" fill="#ffffff" fill-opacity=".06" stroke="#fff" stroke-opacity=".14"/>
<circle cx="96" cy="90" r="6" fill="#4fd1c0"/>
<text x="112" y="96" font-family="${MONO}" font-size="16" letter-spacing="1.5" fill="#d4d4d8">OPEN TO SWE / AI INTERNSHIPS</text>
<text x="68" y="250" font-family="${SANS}" font-size="118" font-weight="700" letter-spacing="-6" fill="#f2eee7">Atharav</text>
<text x="68" y="362" font-family="${SANS}" font-size="118" font-weight="700" letter-spacing="-6" fill="url(#name)">Narang</text>
<text x="72" y="440" font-family="${SANS}" font-size="34" font-weight="600" letter-spacing="-1" fill="#e4e4e7">I build AI systems, and measure whether they work.</text>
<text x="72" y="556" font-family="${MONO}" font-size="18" letter-spacing="1" fill="#8f8e96">CS @ MIT MANIPAL, BENGALURU · RAG · MULTIMODAL · AGENTS</text>
<text x="1128" y="590" text-anchor="end" font-family="${MONO}" font-size="18" fill="#ff8d68">atharav001.vercel.app</text>
</svg>`;
await sharp(Buffer.from(svg)).jpeg({ quality: 88, mozjpeg: true }).toFile('public/og-image.jpg');
console.log('og-image.jpg written');

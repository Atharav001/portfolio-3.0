// Builds the "More projects" card images, each at the shape of its card slot
// (wide strips for Scroller's Dashboard, TabVault and PreciCast; a near-square
// panel for AI Support Triage). The key visual sits in the centre so the image
// still reads when narrower screens crop the sides (object-fit: cover).
// Screenshots come from the projects' repositories (design-src/build-cards).
//   node scripts/make-build-cards.mjs
import sharp from 'sharp';

const SRC = 'design-src/build-cards';
const OUT = 'public/assets/optimized';
const SANS = 'Inter, Helvetica Neue, Helvetica, Arial, sans-serif';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';
// Accent of the card being drawn (matches the card's colour on the site)
let ACC = '#ff6b3d';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const stage = (w, h, glowA, glowB) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
<defs>
  <radialGradient id="a" cx="50%" cy="55%" r="55%"><stop offset="0" stop-color="${glowA}" stop-opacity=".42"/><stop offset="1" stop-color="${glowA}" stop-opacity="0"/></radialGradient>
  <radialGradient id="b" cx="85%" cy="0%" r="60%"><stop offset="0" stop-color="${glowB}" stop-opacity=".25"/><stop offset="1" stop-color="${glowB}" stop-opacity="0"/></radialGradient>
  <radialGradient id="v" cx="50%" cy="50%" r="75%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
  <pattern id="d" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1.1" fill="#fff" fill-opacity=".05"/></pattern>
</defs>
<rect width="100%" height="100%" fill="#0f1015"/><rect width="100%" height="100%" fill="url(#d)"/>
<rect width="100%" height="100%" fill="url(#a)"/><rect width="100%" height="100%" fill="url(#b)"/><rect width="100%" height="100%" fill="url(#v)"/>
</svg>`;

// A phone: screenshot with rounded corners inside a dark bezel, plus shadow.
async function phone(file, h) {
  const w = Math.round(h * 0.47);
  const r = Math.round(w * 0.13);
  const bez = Math.round(w * 0.035);
  const sw = w - bez * 2;
  const sh = h - bez * 2;
  const screen = await sharp(`${SRC}/${file}`).resize(sw, sh, { fit: 'cover', position: 'top' })
    .composite([{ input: Buffer.from(`<svg width="${sw}" height="${sh}"><rect width="${sw}" height="${sh}" rx="${r - bez}" fill="#fff"/></svg>`), blend: 'dest-in' }])
    .png().toBuffer();
  const body = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b3c45"/><stop offset=".5" stop-color="#17181e"/><stop offset="1" stop-color="#2d2e36"/></linearGradient></defs>
    <rect width="${w}" height="${h}" rx="${r}" fill="url(#g)"/>
    <rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="${r}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1.5"/></svg>`);
  return sharp(body).composite([{ input: screen, left: bez, top: bez }]).png().toBuffer();
}

// Soft drop shadow drawn as a full-size layer (so nothing overflows the canvas).
const shadowLayer = (W, H, boxes) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><filter id="s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"/></filter></defs>
  ${boxes.map(([x, y, w, h, o = 0.7]) => `<rect x="${x}" y="${y + 26}" width="${w}" height="${h}" rx="40" fill="#000" fill-opacity="${o}" filter="url(#s)"/>`).join('')}</svg>`);

async function save(name, img) {
  const buf = await img.png().toBuffer();
  await sharp(buf).jpeg({ quality: 86, mozjpeg: true }).toFile(`${OUT}/${name}.jpg`);
  await sharp(buf).webp({ quality: 84 }).toFile(`${OUT}/${name}.webp`);
  await sharp(buf).resize({ width: 800 }).webp({ quality: 82 }).toFile(`${OUT}/${name}-mobile.webp`);
  console.log('built', name);
}

const overlay = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);
const chip = (x, y, w, value, label, accent = ACC) => `
  <g><rect x="${x}" y="${y}" width="${w}" height="118" rx="20" fill="#16171d" fill-opacity=".86" stroke="#fff" stroke-opacity=".12"/>
  <text x="${x + 26}" y="${y + 62}" font-family="${SANS}" font-size="42" font-weight="700" letter-spacing="-1.5" fill="${accent}">${esc(value)}</text>
  <text x="${x + 26}" y="${y + 96}" font-family="${SANS}" font-size="20" fill="#a5a4aa">${esc(label)}</text></g>`;

// ---- Scroller's Dashboard: five real screens fanned across a strip --------
{
  ACC = '#ff7ba6'; // rose
  const W = 2520; const H = 720;
  const base = sharp(Buffer.from(stage(W, H, '#ff3d81', '#8d9bff')));
  const order = [['scrollers-todo.jpg', 520, -1], ['scrollers-activity.jpg', 580, 0], ['scrollers-dashboard.jpg', 640, 0], ['scrollers-history.jpg', 580, 0], ['scrollers-habits.jpg', 520, 1]];
  const gap = 34;
  const widths = order.map(([, h]) => Math.round(h * 0.47));
  let x = Math.round((W - (widths.reduce((a, b) => a + b, 0) + gap * 4)) / 2);
  const layers = [];
  const boxes = [];
  for (let i = 0; i < order.length; i += 1) {
    const [file, h] = order[i];
    const w = widths[i];
    const y = Math.round((H - h) / 2) + (i === 2 ? 0 : 18);
    boxes.push([x, y, w, h]);
    layers.push({ input: await phone(file, h), left: x, top: y });
    x += w + gap;
  }
  layers.unshift({ input: shadowLayer(W, H, boxes), left: 0, top: 0 });
  layers.push({ input: overlay(W, H, `
    ${chip(70, 230, 330, '328 / 600', 'Reels counted today')}
    ${chip(70, 372, 330, 'At limit', 'goals appear over the feed', '#f4f4f5')}
    ${chip(W - 400, 230, 330, '100%', 'stored on the device')}
    ${chip(W - 400, 372, 330, 'Kotlin', 'AccessibilityService · Room', '#f4f4f5')}`), left: 0, top: 0 });
  await save('scrollers_banner_v2', base.composite(layers));
}

// ---- PreciCast: the real app in a browser frame, stats either side --------
{
  ACC = '#f4b74e'; // amber
  const W = 2592; const H = 720;
  const base = sharp(Buffer.from(stage(W, H, '#f4b74e', '#ff6b3d')));
  const fw = 1150; const bar = 44; const sh = Math.round(fw * (1592 / 2792)); const fh = sh + bar;
  const fx = Math.round((W - fw) / 2); const fy = Math.round((H - fh) / 2) + 10;
  const shot = await sharp(`${SRC}/precicast-home.png`).resize(fw, sh).png().toBuffer();
  const frame = overlay(fw, fh, `<rect width="${fw}" height="${fh}" rx="18" fill="#1c1d24" stroke="#fff" stroke-opacity=".14"/>
    <circle cx="26" cy="22" r="7" fill="#ff5f57"/><circle cx="50" cy="22" r="7" fill="#febc2e"/><circle cx="74" cy="22" r="7" fill="#28c840"/>
    <rect x="${fw / 2 - 210}" y="10" width="420" height="24" rx="12" fill="#111218"/>
    <text x="${fw / 2}" y="27" text-anchor="middle" font-family="${MONO}" font-size="14" fill="#8f8e96">precipitation-forecast.vercel.app</text>`);
  const mask = overlay(fw, sh, `<rect width="${fw}" height="${sh}" rx="0" fill="#fff"/><rect y="${sh - 18}" width="${fw}" height="18" fill="#fff"/>`);
  const shotR = await sharp(shot).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  const framed = await sharp(frame).composite([{ input: shotR, left: 0, top: bar }]).png().toBuffer();
  const round = overlay(fw, fh, `<rect width="${fw}" height="${fh}" rx="18" fill="#fff"/>`);
  const framedR = await sharp(framed).composite([{ input: round, blend: 'dest-in' }]).png().toBuffer();
  await save('precicast_banner_v2', base.composite([
    { input: shadowLayer(W, H, [[fx, fy, fw, fh, 0.75]]), left: 0, top: 0 },
    { input: framedR, left: fx, top: fy },
    { input: overlay(W, H, `
      ${chip(110, 222, 380, 'IFS vs AIFS', 'physics vs AI · 7-day rainfall', '#f4f4f5')}
      ${chip(110, 364, 380, '120', 'city-days checked against ERA5')}
      ${chip(W - 490, 222, 380, '2.204 mm', 'AIFS mean absolute error')}
      ${chip(W - 490, 364, 380, 'Next.js', 'Recharts · Leaflet · Open-Meteo', '#f4f4f5')}`), left: 0, top: 0 },
  ]));
}

// ---- TabVault: side-panel illustration centred, flow either side ----------
{
  ACC = '#8d9bff'; // blue
  const W = 2520; const H = 720;
  const rows = [
    ['React docs · Synchronizing with Effects', 'Today', ACC],
    ['MDN · Using IndexedDB', 'Today', '#4fd1c0'],
    ['Chrome for Developers · chrome.sidePanel', 'Today', '#f6c453'],
    ['Dexie.js · Getting started', 'Yesterday', '#c4a5ff'],
  ];
  const px = 760; const py = 70; const pw = 1000; const ph = 580;
  const panel = `
    <rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="28" fill="#15161c" stroke="#fff" stroke-opacity=".13"/>
    <rect x="${px + 36}" y="${py + 34}" width="${pw - 280}" height="60" rx="14" fill="#1e1f26" stroke="#fff" stroke-opacity=".08"/>
    <text x="${px + 66}" y="${py + 73}" font-family="${SANS}" font-size="24" fill="#706f78">Search vault…</text>
    <rect x="${px + pw - 224}" y="${py + 34}" width="188" height="60" rx="14" fill="#2a2140" stroke="#a78bfa" stroke-opacity=".55"/>
    <text x="${px + pw - 130}" y="${py + 73}" text-anchor="middle" font-family="${SANS}" font-size="22" font-weight="600" fill="#d6c8ff">Snapshot</text>
    ${['work', 'research', 'reading'].map((c, i) => `<rect x="${px + 36 + i * 150}" y="${py + 116}" width="136" height="42" rx="21" fill="#1e1f26" stroke="#fff" stroke-opacity=".1"/><text x="${px + 104 + i * 150}" y="${py + 144}" text-anchor="middle" font-family="${SANS}" font-size="19" fill="#bcbbc0">${c}</text>`).join('')}
    <text x="${px + 36}" y="${py + 200}" font-family="${MONO}" font-size="18" letter-spacing="2" fill="#a78bfa">SESSION · SAT 6 DEC</text>
    ${rows.map(([t, d, c], i) => `<g transform="translate(${px + 36} ${py + 222 + i * 84})">
      <rect width="${pw - 72}" height="70" rx="14" fill="${i === 0 ? '#1b1e36' : '#18191f'}" stroke="${i === 0 ? ACC : '#fff'}" stroke-opacity="${i === 0 ? 0.5 : 0.06}"/>
      <rect x="20" y="23" width="24" height="24" rx="6" fill="${c}" fill-opacity=".85"/>
      <text x="62" y="43" font-family="${SANS}" font-size="22" fill="#e4e4e7">${esc(t)}</text>
      <text x="${pw - 150}" y="43" text-anchor="end" font-family="${SANS}" font-size="17" fill="#706f78">${d}</text>
      <text x="${pw - 110}" y="45" text-anchor="middle" font-family="${SANS}" font-size="26" fill="${i === 0 ? ACC : '#706f78'}">↻</text></g>`).join('')}`;
  await save('tabvault_banner_v2', sharp(Buffer.from(stage(W, H, '#5b6cff', '#ff7ba6'))).composite([
    { input: shadowLayer(W, H, [[px, py, pw, ph]]), left: 0, top: 0 },
    { input: overlay(W, H, `${panel}
      ${chip(110, 222, 380, '2 h idle', 'tab archives itself', '#f4f4f5')}
      ${chip(110, 364, 380, 'Exact restore', 'scroll position + tab group')}
      ${chip(W - 490, 222, 380, '50+ tabs', 'memory-pressure mode', '#f4f4f5')}
      ${chip(W - 490, 364, 380, '10 s undo', 'after a mass archive')}`), left: 0, top: 0 },
  ]));
}

// ---- AI Support Triage: vertical pipeline for a near-square slot ---------
{
  ACC = '#4fd1c0'; // teal
  const W = 1300; const H = 1060;
  const node = (x, y, w, title, sub, kind = '') => {
    const accent = kind === 'lime'; const danger = kind === 'red';
    return `<g><rect x="${x}" y="${y}" width="${w}" height="96" rx="18" fill="${danger ? '#2a1414' : accent ? '#10272a' : '#17181e'}" stroke="${danger ? '#f87171' : accent ? ACC : '#fff'}" stroke-opacity="${danger ? 0.55 : accent ? 0.8 : 0.14}" stroke-width="${accent || danger ? 2 : 1.5}"/>
      <circle cx="${x + 30}" cy="${y + 48}" r="6" fill="${danger ? '#f87171' : accent ? ACC : '#8f8e96'}"/>
      <text x="${x + 52}" y="${y + 44}" font-family="${SANS}" font-size="28" font-weight="700" fill="#f4f4f5">${esc(title)}</text>
      <text x="${x + 52}" y="${y + 74}" font-family="${MONO}" font-size="18" fill="#a09fa6">${esc(sub)}</text></g>`;
  };
  const arrow = (x, y1, y2, lit) => `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2 - 8}" stroke="${lit ? ACC : '#706f78'}" stroke-width="2.5"/><path d="M${x - 8} ${y2 - 12} L${x} ${y2} L${x + 8} ${y2 - 12}z" fill="${lit ? ACC : '#706f78'}"/>`;
  const cx = 470; const nw = 560; const nx = cx - nw / 2;
  const body = `
    <text x="80" y="104" font-family="${MONO}" font-size="20" letter-spacing="3" fill="${ACC}">TERMINAL RAG AGENT · HACKERRANK ORCHESTRATE</text>
    <text x="80" y="168" font-family="${SANS}" font-size="56" font-weight="700" letter-spacing="-2" fill="#f4f4f5">AI Support Triage Agent</text>
    <text x="80" y="214" font-family="${SANS}" font-size="24" fill="#a09fa6">Answer from the help centre, or hand it to a human.</text>
    ${node(nx, 270, nw, 'Tickets', 'support_tickets.csv')}
    ${arrow(cx, 366, 404)}
    ${node(nx, 404, nw, 'classifier.py', 'type · product area · risk sweep', 'lime')}
    <path d="M${nx + nw} 452 L${nx + nw + 60} 452" stroke="#706f78" stroke-width="2.5"/><path d="M${nx + nw + 52} 444 L${nx + nw + 64} 452 L${nx + nw + 52} 460z" fill="#706f78"/>
    ${node(nx + nw + 66, 404, 380, 'Escalate', 'fraud · legal · security', 'red')}
    ${arrow(cx, 500, 538, true)}
    ${node(nx, 538, nw, 'retriever.py', 'FAISS · MiniLM-L6, embedded locally')}
    ${arrow(cx, 634, 672, true)}
    ${node(nx, 672, nw, 'agent.py', 'OpenAI · grounded reply + reason')}
    ${arrow(cx, 768, 806, true)}
    ${node(nx, 806, nw, 'output.csv', 'one row per ticket, in order')}
    <text x="${nx + nw + 66}" y="600" font-family="${MONO}" font-size="18" letter-spacing="2" fill="${ACC}">SAFE TICKETS ONLY</text>
    <text x="${nx + nw + 66}" y="632" font-family="${MONO}" font-size="18" letter-spacing="2" fill="#706f78">NO WEB ACCESS</text>
    <text x="${nx + nw + 66}" y="664" font-family="${MONO}" font-size="18" letter-spacing="2" fill="#706f78">SEEDED RUNS</text>
    ${[['3', 'help centres'], ['4', 'request types'], ['0', 'web calls']].map(([v, l], i) => `
      <text x="${nx + nw + 66}" y="${760 + i * 0}" dx="${i * 125}" font-family="${SANS}" font-size="52" font-weight="700" letter-spacing="-2" fill="${i === 0 ? ACC : '#f4f4f5'}">${v}</text>
      <text x="${nx + nw + 66}" y="796" dx="${i * 125}" font-family="${SANS}" font-size="17" fill="#8f8e96">${l}</text>`).join('')}
    <text x="80" y="${H - 60}" font-family="${SANS}" font-size="22" fill="#706f78">HackerRank · Claude · Visa support corpora</text>`;
  await save('ai_support_triage_card_v2', sharp(Buffer.from(stage(W, H, '#4fd1c0', '#5b6cff'))).composite([{ input: overlay(W, H, body), left: 0, top: 0 }]));
}

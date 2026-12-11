// Generates the designed project-card images for projects whose source has
// no graphical UI (or whose screenshots showed personal browsing data).
// Facts on each card come from the project's README. Run:
//   node scripts/make-project-cards.mjs
import sharp from 'sharp';

const OUT = 'public/assets/optimized';
const W = 1500;
const H = 1000;
const SANS = 'Inter, Helvetica Neue, Helvetica, Arial, sans-serif';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';
// Accent of the card being drawn
let ACC = '#4fd1c0';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const frame = (tint, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
  <radialGradient id="glow" cx="82%" cy="-5%" r="85%"><stop offset="0" stop-color="${tint}" stop-opacity=".22"/><stop offset="1" stop-color="${tint}" stop-opacity="0"/></radialGradient>
  <radialGradient id="glow2" cx="0%" cy="100%" r="70%"><stop offset="0" stop-color="#4fd1c0" stop-opacity=".08"/><stop offset="1" stop-color="#4fd1c0" stop-opacity="0"/></radialGradient>
  <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#fff" fill-opacity=".05"/></pattern>
  <linearGradient id="lime" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ACC}"/><stop offset="1" stop-color="${ACC}" stop-opacity=".55"/></linearGradient>
  <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#706f78"/></marker>
  <marker id="arrowL" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="${ACC}"/></marker>
</defs>
<rect width="${W}" height="${H}" fill="#0f1015"/>
<rect width="${W}" height="${H}" fill="url(#dots)"/>
<rect width="${W}" height="${H}" fill="url(#glow)"/>
<rect width="${W}" height="${H}" fill="url(#glow2)"/>
${body}
</svg>`;

const header = (eyebrow, title, sub) => `
<text x="80" y="104" font-family="${MONO}" font-size="20" letter-spacing="3" fill="${ACC}">${esc(eyebrow)}</text>
<text x="80" y="172" font-family="${SANS}" font-size="58" font-weight="700" letter-spacing="-2" fill="#f4f4f5">${esc(title)}</text>
<text x="80" y="222" font-family="${SANS}" font-size="25" fill="#a09fa6">${esc(sub)}</text>`;

const box = (x, y, w, h, title, lines = [], { accent = false, danger = false } = {}) => {
  const stroke = danger ? '#f87171' : accent ? ACC : '#ffffff';
  const so = danger ? 0.55 : accent ? 0.8 : 0.14;
  const fill = danger ? '#2a1414' : accent ? '#10272a' : '#17181e';
  return `<g>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${fill}" stroke="${stroke}" stroke-opacity="${so}" stroke-width="${accent || danger ? 2 : 1.5}"/>
  <circle cx="${x + 26}" cy="${y + 36}" r="5" fill="${danger ? '#f87171' : accent ? ACC : '#8f8e96'}"/>
  <text x="${x + 42}" y="${y + 44}" font-family="${SANS}" font-size="24" font-weight="700" fill="#f4f4f5">${esc(title)}</text>
  ${lines.map((l, i) => `<text x="${x + 26}" y="${y + 80 + i * 28}" font-family="${MONO}" font-size="18" fill="#a09fa6">${esc(l)}</text>`).join('')}
</g>`;
};

const line = (x1, y1, x2, y2, lit = false) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${lit ? ACC : '#706f78'}" stroke-width="2" marker-end="url(#${lit ? 'arrowL' : 'arrow'})"/>`;
const path = (d, lit = false, dash = false) => `<path d="${d}" fill="none" stroke="${lit ? ACC : '#706f78'}" stroke-width="2" ${dash ? 'stroke-dasharray="7 7"' : ''} marker-end="url(#${lit ? 'arrowL' : 'arrow'})"/>`;

const stats = (items, y = 862) => {
  const w = (W - 160) / items.length;
  return `<line x1="80" x2="${W - 80}" y1="${y - 70}" y2="${y - 70}" stroke="#fff" stroke-opacity=".1"/>` + items.map(([v, l], i) => `
  <text x="${80 + i * w}" y="${y}" font-family="${SANS}" font-size="52" font-weight="700" letter-spacing="-2" fill="${i === 0 ? ACC : '#f4f4f5'}">${esc(v)}</text>
  <text x="${80 + i * w}" y="${y + 38}" font-family="${SANS}" font-size="20" fill="#8f8e96">${esc(l)}</text>`).join('');
};

const label = (x, y, text, color = '#706f78', anchor = 'start') => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${MONO}" font-size="16" letter-spacing="1.5" fill="${color}">${esc(text)}</text>`;

// ---- AI Support Triage ----------------------------------------------------
const triage = frame('#7cc4ff', `
${header('TERMINAL RAG AGENT · HACKERRANK ORCHESTRATE', 'AI Support Triage Agent', 'Answer from the help centre, or hand it to a human. HackerRank · Claude · Visa')}
${box(80, 330, 230, 170, 'Tickets', ['support_tickets', '.csv'])}
${line(310, 415, 360, 415)}
${box(362, 330, 290, 170, 'classifier.py', ['type · product area', 'keyword + LLM', 'risk sweep first'], { accent: true })}
${path('M507 500 L507 560 L507 590', false)}
${box(347, 592, 320, 130, 'Escalate', ['fraud · legal · security'], { danger: true })}
${line(652, 415, 702, 415, true)}
${box(704, 330, 300, 170, 'retriever.py', ['FAISS index', 'all-MiniLM-L6-v2', 'embedded locally'])}
${line(1004, 415, 1054, 415, true)}
${box(1056, 330, 364, 170, 'agent.py', ['OpenAI · grounded reply', '+ justification', 'context-only prompt'])}
${path('M1238 500 L1238 640 L1180 640', true)}
${box(900, 592, 280, 130, 'output.csv', ['in input order'])}
${label(704, 300, 'SAFE TICKETS ONLY', ACC)}
${label(80, 560, 'WEB ACCESS DISABLED · SEEDED RUNS', '#706f78')}
${stats([['3', 'product help centres'], ['4', 'request types'], ['0', 'web calls while answering'], ['Seeded', 'reproducible predictions']])}
`);

// ---- Deep Research ----------------------------------------------------------
ACC = '#8d9bff';
const research = frame(ACC, `
${header('LOCAL AGENTIC RAG · OLLAMA GEMMA 3', 'Agentic Deep Research', 'Plan → retrieve → reflect → cite, over 374 arXiv papers, fully on-device')}
${box(80, 300, 200, 150, 'Planner', ['2–5 sub-', 'questions'])}
${line(280, 375, 316, 375)}
${box(318, 300, 250, 150, 'Hybrid search', ['BM25 + FAISS', 'RRF · k = 60'], { accent: true })}
${line(568, 375, 604, 375)}
${box(606, 300, 220, 150, 'Rerank', ['cross-encoder'])}
${line(826, 375, 862, 375)}
${box(864, 300, 220, 150, 'Compress', ['keep relevant', 'sentences'])}
${line(1084, 375, 1120, 375)}
${box(1122, 300, 298, 150, 'Reflect', ['enough evidence?', 'else refine queries'], { accent: true })}
${path('M1271 300 L1271 268 L443 268 L443 296', true, true)}
${label(857, 258, 'LOOP UNTIL SUFFICIENT', ACC, 'middle')}
${path('M1271 450 L1271 520', true)}
${box(1046, 522, 374, 150, 'Synthesise + verify', ['cited answer; drop any', 'sentence citing unretrieved'])}
${label(80, 520, 'ABLATION · LLM-AS-JUDGE ACCURACY', '#8f8e96')}
${[['baseline', .65], ['no_planner', .68], ['no_reranker', .72], ['no_reflector', .70], ['no_hybrid', .66], ['no_verifier', .75], ['full_agent', .78]].map(([n, v], i) => {
  const x = 80 + i * 132; const h = (v - 0.5) * 420; const hi = n === 'full_agent';
  return `<rect x="${x}" y="${690 - h}" width="96" height="${h}" rx="8" fill="${hi ? 'url(#lime)' : '#2b2c34'}"/>
  <text x="${x + 48}" y="${684 - h}" text-anchor="middle" font-family="${MONO}" font-size="15" fill="${hi ? ACC : '#8f8e96'}" dy="-6">${v.toFixed(2)}</text>
  <text x="${x + 48}" y="716" text-anchor="middle" font-family="${MONO}" font-size="13" fill="${hi ? ACC : '#706f78'}">${n}</text>`;
}).join('')}
${stats([['374', 'arXiv papers (from ~4,200)'], ['13,656', 'context-enriched chunks'], ['7 × 30', 'configs × questions'], ['$0', 'local inference']])}
`);

// ---- TabVault -------------------------------------------------------------
ACC = '#8d9bff';
const rows = [
  ['React docs · Synchronizing with Effects', 'Today', ACC],
  ['MDN · Using IndexedDB', 'Today', '#4fd1c0'],
  ['Chrome for Developers · chrome.sidePanel', 'Today', '#f6c453'],
  ['Dexie.js · Getting started', 'Yesterday', '#c4a5ff'],
  ['Tailwind CSS · Theme variables', 'Yesterday', '#7cc4ff'],
];
const tabvault = frame('#a78bfa', `
${header('MANIFEST V3 EXTENSION · LOCAL-FIRST', 'TabVault', 'Archive idle tabs; restore them at the same scroll position, in the same group')}
<g>
  <rect x="80" y="290" width="640" height="560" rx="22" fill="#15161c" stroke="#fff" stroke-opacity=".12"/>
  <rect x="108" y="318" width="430" height="48" rx="12" fill="#1e1f26" stroke="#fff" stroke-opacity=".08"/>
  <text x="132" y="349" font-family="${SANS}" font-size="19" fill="#706f78">Search vault…</text>
  <rect x="552" y="318" width="140" height="48" rx="12" fill="#2a2140" stroke="#a78bfa" stroke-opacity=".5"/>
  <text x="622" y="349" text-anchor="middle" font-family="${SANS}" font-size="17" font-weight="600" fill="#d6c8ff">Snapshot</text>
  ${['work', 'research', 'reading'].map((c, i) => `<rect x="${108 + i * 128}" y="384" width="116" height="34" rx="17" fill="#1e1f26" stroke="#fff" stroke-opacity=".1"/><text x="${166 + i * 128}" y="407" text-anchor="middle" font-family="${SANS}" font-size="16" fill="#bcbbc0">${c}</text>`).join('')}
  ${label(108, 452, 'SESSION · SAT 6 DEC', '#a78bfa')}
  ${rows.map(([t, d, c], i) => `<g transform="translate(108 ${470 + i * 70})">
    <rect width="584" height="58" rx="12" fill="${i === 0 ? '#1b1e36' : '#18191f'}" stroke="${i === 0 ? ACC : '#fff'}" stroke-opacity="${i === 0 ? .5 : .06}"/>
    <rect x="16" y="19" width="20" height="20" rx="5" fill="${c}" fill-opacity=".85"/>
    <text x="50" y="35" font-family="${SANS}" font-size="18" fill="#e4e4e7">${esc(t)}</text>
    <text x="520" y="35" text-anchor="end" font-family="${SANS}" font-size="14" fill="#706f78">${d}</text>
    <text x="560" y="36" text-anchor="middle" font-family="${SANS}" font-size="20" fill="${i === 0 ? ACC : '#706f78'}">↻</text>
  </g>`).join('')}
</g>
${box(800, 290, 620, 120, 'Idle 2 h → archived', ['alarm every 5 min · pinned tabs skipped'])}
${line(1110, 410, 1110, 446)}
${box(800, 448, 620, 120, 'Saved to a local vault', ['IndexedDB via Dexie · scroll + group kept'], { accent: true })}
${line(1110, 568, 1110, 604)}
${box(800, 606, 620, 120, 'Restore, exactly', ['same scroll position · same group colour'])}
${label(800, 770, '50+ TABS → MEMORY-PRESSURE MODE ARCHIVES THE 5 OLDEST', '#8f8e96')}
${label(800, 800, 'MASS ARCHIVE → 10-SECOND UNDO', '#8f8e96')}
${label(80, 900, 'ILLUSTRATION OF THE SIDE PANEL · REACT · TYPESCRIPT · ZUSTAND · @DND-KIT', '#5a5a63')}
`);

// ai_support_triage_card_v2 is built by make-build-cards.mjs (shaped for its card slot)
const cards = { deep_research_card_v2: research, tabvault_card_v2: tabvault };
for (const [name, svg] of Object.entries(cards)) {
  const buf = Buffer.from(svg);
  await sharp(buf).jpeg({ quality: 86, mozjpeg: true }).toFile(`${OUT}/${name}.jpg`);
  await sharp(buf).webp({ quality: 84 }).toFile(`${OUT}/${name}.webp`);
  await sharp(buf).resize({ width: 800 }).webp({ quality: 82 }).toFile(`${OUT}/${name}-mobile.webp`);
  console.log('card:', name);
}

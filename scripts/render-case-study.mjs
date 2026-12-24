const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

const plain = (value = '') => String(value)
  .replace(/<\/(?:p|div|li|h[1-6]|figure|figcaption)>/gi, ' ')
  .replace(/<br\s*\/?\s*>/gi, ' ')
  .replace(/<[^>]*>/g, ' ')
  .replace(/\*\*/g, '')
  .replace(/&nbsp;/gi, ' ')
  .replace(/&amp;/gi, '&')
  .replace(/&lt;/gi, '<')
  .replace(/&gt;/gi, '>')
  .replace(/&quot;/gi, '"')
  .replace(/&#39;/gi, "'")
  .replace(/\s+/g, ' ')
  .trim();

const blocks = (value = '') => String(value)
  .replace(/<br\s*\/?\s*>\s*<br\s*\/?\s*>/gi, '</p><p>')
  .split(/<\/p>|<p(?:\s[^>]*)?>/gi)
  .map(plain)
  .filter(Boolean);

const excerpt = (value = '', max = 320) => {
  const text = plain(value);
  if (text.length <= max) return text;
  const short = text.slice(0, max);
  return `${short.slice(0, short.lastIndexOf(' '))}…`;
};

const projectPath = (project) => `/projects/${project.slug}.html`;
const jsonLd = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

const displayTitles = {
  'debiased-multimodal-pipeline': 'Two-Step Claim Review',
  'hybrid-multimodal-whatsapp-router': 'WhatsApp Message Router',
  'deep-research': 'Agentic Deep Research',
  'ai-support-triage': 'AI Support Triage',
  'scrollers-dashboard': 'Scroller’s Dashboard',
  'portfolio-v3': 'Portfolio 3.0',
  tabvault: 'TabVault',
  precicast: 'PreciCast',
};

const visualCaptions = {
  'basketball-match-analysis': 'Illustrative possession sequence. The court positions are examples, and the thresholds come from the GitHub implementation.',
  'tennis-player-analysis': 'Illustrative rally path with counts from the fresh YOLO run. The linked replay shows the actual detections.',
  'debiased-multimodal-pipeline': 'Architecture and evaluation artifact from a batch claim-review pipeline. No graphical application was built.',
  'hybrid-multimodal-whatsapp-router': 'Routing logic and measured outcomes from a Python batch pipeline. No graphical application was built.',
  'deep-research': 'Pipeline and ablation results from the repository, redrawn as a diagram. The system is a local command-line agent with no graphical interface.',
  'ai-support-triage': 'Pipeline diagram drawn from the repository’s modules. The agent runs in the terminal with no graphical interface.',
  tabvault: 'Illustration of the side panel and archive flow. Tab titles are examples, not real browsing data.',
};

const curatedProblemPoints = {
  precicast: [
    'One rainfall total hides how the two models and their ensembles differ.',
    'A disagreement badge provides context; it is not a validated warning or a forecast skill score.',
    'ERA5 offers historical context, but it is reanalysis rather than independent gauge truth.',
  ],
};

// Each project keeps the accent it has on the home page.
const tones = {
  'basketball-match-analysis': 'orange',
  'tennis-player-analysis': 'teal',
  'hybrid-multimodal-whatsapp-router': 'orange',
  'deep-research': 'blue',
  'debiased-multimodal-pipeline': 'amber',
  'ai-support-triage': 'teal',
  'scrollers-dashboard': 'rose',
  tabvault: 'blue',
  precicast: 'amber',
  'portfolio-v3': 'orange',
};

// A chapter: its title sits in a sticky left column, the content on the right.
const chapter = (id, title, body, extraClass = '') => `
  <section class="cs-chapter ${extraClass}" id="${id}" aria-labelledby="${id}-title">
    <h2 class="cs-chapter-title" id="${id}-title">${title}</h2>
    <div class="cs-chapter-body">${body}</div>
  </section>`;

const imagePanel = (src, alt, caption, extraClass = '') => `
  <figure class="case-visual ${extraClass}">
    <div class="case-visual-field"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async"></div>
    ${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ''}
  </figure>`;

export function renderCaseStudy(project, allProjects, site) {
  const detail = project.caseStudyDetails || {};
  const url = `${site}${projectPath(project)}`;
  const title = `${project.title} | Atharav Narang`;
  const description = excerpt(project.description, 160);
  const image = new URL(project.image, site).href;
  const codeUrl = project.repoLink || project.liveLink;
  const hasLiveApp = Boolean(project.repoLink && project.liveLink);
  const titleShort = displayTitles[project.slug] || project.title;
  const features = Array.isArray(detail.features) ? detail.features : [];
  const steps = Array.isArray(detail.pipeline) ? detail.pipeline : [];
  const metrics = Array.isArray(detail.metrics) ? detail.metrics.filter((item) => item?.label && item?.value) : [];
  const problemPoints = curatedProblemPoints[project.slug] || blocks(detail.problemText).slice(0, 4);
  const supportPoints = problemPoints.slice(1);
  const heroOutcome = detail.resultsNote
    ? plain(detail.resultsNote)
    : metrics.length ? `${metrics[0].label}: ${metrics[0].value}.` : plain(detail.closingQuote || project.description);
  // "What I learned" only when it says something the design principle didn't.
  const lesson = plain(detail.closingQuote || '');
  const showLesson = lesson && lesson !== plain(detail.designPhilosophy || '');
  const decisionCopy = excerpt(blocks(detail.solutionText)[0] || detail.solutionTitle || project.description, 340);
  const principalImage = features.find((feature) => feature.image && feature.image !== project.image);
  const keyFlows = features.slice(0, 4);
  const otherProjects = allProjects.filter((item) => item.slug !== project.slug).slice(0, 3);
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': url, url, name: title, description, inLanguage: 'en', primaryImageOfPage: image },
      { '@type': 'SoftwareSourceCode', '@id': `${url}#project`, name: project.title, description, image, url, author: { '@type': 'Person', name: 'Atharav Narang', url: site }, ...(codeUrl?.includes('github.com') ? { codeRepository: codeUrl } : {}) },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${site}/` },
        { '@type': 'ListItem', position: 2, name: 'Projects', item: `${site}/#projects` },
        { '@type': 'ListItem', position: 3, name: project.title, item: url },
      ] },
    ],
  };

  const tone = tones[project.slug] || 'orange';
  const facts = [
    ['Role', detail.role || 'Developer'],
    ['Platform', detail.platform || 'Software project'],
    ['When', project.date || '—'],
    ['Built with', detail.techStack || project.technologies?.join(', ') || ''],
  ].filter(([, value]) => value);

  return `<!doctype html>
<html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title><meta name="description" content="${escapeHtml(description)}">
<meta name="robots" content="index,follow"><link rel="canonical" href="${url}">
<meta name="theme-color" content="#0d0e12" id="theme-color-meta"><link rel="icon" type="image/svg+xml" href="/favicon.svg">
<script src="/theme.js"></script>
<link rel="preload" href="/fonts/geist-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/case-study.css">
<meta property="og:type" content="article"><meta property="og:site_name" content="Atharav Narang">
<meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${escapeHtml(image)}"><meta property="og:image:alt" content="${escapeHtml(project.title)} project preview">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHtml(title)}"><meta name="twitter:description" content="${escapeHtml(description)}"><meta name="twitter:image" content="${escapeHtml(image)}">
<script type="application/ld+json">${jsonLd(schema)}</script>
</head><body class="seo-article cs tone-${tone} project-${escapeHtml(project.slug)}">
<a class="skip" href="#content">Skip to content</a>
<header class="cs-header">
  <div class="cs-header-inner">
    <a class="cs-brand" href="/">Atharav Narang</a>
    <nav class="nav-sections" aria-label="On this page"><a href="#problem">Problem</a><a href="#decision">Approach</a><a href="#process">How it works</a><a href="#impact">Results</a></nav>
    <a class="cs-back" href="/#projects"><span aria-hidden="true">←</span> All work</a>
    <button class="case-theme" type="button" aria-label="Toggle light and dark theme"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/></svg></button>
  </div>
</header>
<main id="content" class="cs-main"><article>
  <header class="case-hero">
    <h1>${escapeHtml(titleShort)}</h1>
    <p class="cs-lede">${escapeHtml(project.description)}</p>
    <dl class="cs-facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${escapeHtml(v)}</dd></div>`).join('')}</dl>
    <div class="cs-actions">
      <a class="cs-btn cs-btn-primary" href="${escapeHtml(codeUrl)}" target="_blank" rel="noopener noreferrer">View source <span aria-hidden="true">↗</span></a>
      ${project.videoLink ? `<a class="cs-btn" href="${escapeHtml(project.videoLink)}" target="_blank" rel="noopener noreferrer">Annotated replay <span aria-hidden="true">↗</span></a>` : ''}
      ${hasLiveApp ? `<a class="cs-btn" href="${escapeHtml(project.liveLink)}" target="_blank" rel="noopener noreferrer">Open live app <span aria-hidden="true">↗</span></a>` : ''}
    </div>
  </header>

  ${imagePanel(project.image, `${project.title} project artifact`, visualCaptions[project.slug] || 'A visual from the working project.', 'hero-art')}

  <aside class="cs-outcome" aria-label="Result">
    <p class="cs-label">Result</p>
    <p class="cs-outcome-text">${escapeHtml(excerpt(heroOutcome, 240))}</p>
  </aside>

  ${chapter('problem', 'Problem', `
    <h3 class="cs-h3">${escapeHtml(detail.problemTitle || 'The challenge behind the project')}</h3>
    <p class="cs-p">${escapeHtml(problemPoints[0] || detail.problemLead || project.description)}</p>
    ${supportPoints.length ? `<ol class="cs-list">${supportPoints.map((point) => `<li>${escapeHtml(point)}</li>`).join('')}</ol>` : ''}
  `)}

  ${chapter('decision', 'Approach', `
    <h3 class="cs-h3">${escapeHtml(detail.solutionTitle || 'What I built')}</h3>
    <p class="cs-p">${escapeHtml(decisionCopy)}</p>
    <p class="cs-p cs-muted"><span class="cs-inline-label">Constraint.</span> ${escapeHtml(excerpt(detail.problemLead || project.description, 240))}</p>
    <blockquote class="cs-quote"><p>${escapeHtml(excerpt(detail.designPhilosophy || detail.closingQuote || decisionCopy, 360))}</p></blockquote>
  `)}

  ${chapter('process', 'How it works', `
    ${detail.technicalText ? `<p class="cs-p">${escapeHtml(excerpt(detail.technicalText, 260))}</p>` : ''}
    ${principalImage ? imagePanel(principalImage.image, principalImage.caption || principalImage.title, principalImage.caption || '', 'process-art') : ''}
    ${steps.length ? `<ol class="cs-steps">${steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>` : ''}
  `)}

  ${keyFlows.length ? chapter('details', 'Details', keyFlows.map((feature) => `
    <div class="cs-detail">
      <h3 class="cs-h3">${escapeHtml(feature.title)}</h3>
      <p class="cs-p cs-muted">${escapeHtml(feature.text)}</p>
      ${feature.image && feature.image !== principalImage?.image && feature.image !== project.image ? imagePanel(feature.image, feature.caption || feature.title, feature.caption, 'flow-art') : ''}
    </div>`).join('')) : ''}

  ${chapter('impact', 'Results', `
    ${detail.resultsNote ? `<p class="cs-p">${escapeHtml(plain(detail.resultsNote))}</p>` : ''}
    ${metrics.length ? `<dl class="cs-metrics">${metrics.map((metric) => `<div class="metric"><dt>${escapeHtml(metric.label)}</dt><dd><strong>${escapeHtml(metric.value)}</strong></dd></div>`).join('')}</dl>` : ''}
    ${showLesson ? `<blockquote class="cs-quote"><p class="cs-label">What I learned</p><p>${escapeHtml(lesson)}</p></blockquote>` : ''}
  `)}
</article>

<nav class="next-work" aria-label="More case studies">
  <h2 class="cs-chapter-title">More work</h2>
  <ul>${otherProjects.map((item) => `<li><a href="${projectPath(item)}"><span>${escapeHtml(displayTitles[item.slug] || item.title)}</span><span class="next-kind">${escapeHtml(item.tabTag || '')}</span><span aria-hidden="true">→</span></a></li>`).join('')}</ul>
</nav>
</main>
<footer class="case-footer"><span>© Atharav Narang</span><a href="/">Home</a><a href="mailto:atharavnarang05@gmail.com">Email ↗</a></footer>
<script src="/case-study.js" defer></script>
</body></html>`;
}

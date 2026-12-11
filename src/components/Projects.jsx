import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Maximize2, X } from 'lucide-react';
import { projectsData } from '../data/projects';
import WorkflowVisual from './WorkflowVisual';
import { useModalFocus } from '../hooks/useModalFocus';
import SplitReveal from './SplitReveal';
import './Projects.css';

// Order: strongest result first. Each project owns one accent colour.
const FEATURED = [
  { slug: 'hybrid-multimodal-whatsapp-router', tone: 'orange' },
  { slug: 'deep-research', tone: 'blue' },
  { slug: 'debiased-multimodal-pipeline', tone: 'amber' },
];
const BUILD_TONES = ['teal', 'rose', 'blue', 'amber'];

// Projects that keep their case-study page but are not shown in the grid.
// Portfolio 3.0 is this site itself, so listing it here is circular.
const hiddenFromGrid = ['portfolio-v3'];

// Card copy, drawn from each project's notes in src/data/projects.js.
const showcase = {
  'debiased-multimodal-pipeline': {
    title: 'Two-Step Claim Review',
    context: 'Hackathon build',
    scope: 'Image and claim evaluation',
    outcome: '65% claim-status accuracy on the published set (30% baseline); 20% severity accuracy',
  },
  'hybrid-multimodal-whatsapp-router': {
    title: 'WhatsApp Message Router',
    context: 'Solo, 24-hour hackathon',
    scope: 'Text, image and voice routing',
    outcome: '30/30 correct actions on a labelled sample; ranked #323 of 1,983',
  },
  'deep-research': {
    title: 'Agentic Deep Research',
    context: 'Personal research project',
    scope: '374 papers, hybrid retrieval',
    outcome: 'Cited synthesis with parallel evaluation, running fully on local hardware',
  },
};

const buildTitles = {
  'ai-support-triage': 'AI Support Triage',
  'scrollers-dashboard': 'Scroller’s Dashboard',
  'portfolio-v3': 'Portfolio 3.0',
  tabvault: 'TabVault',
  precicast: 'PreciCast',
};

const EASE = [0.16, 1, 0.3, 1];
const rise = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.9, ease: EASE },
};

// Progressive reveal: the image stays soft and slightly zoomed until it has
// loaded AND scrolled into view, then resolves.
const ProjectImage = ({ project, className = '', card = false }) => {
  const src = (card && project.cardImage) || project.image;
  const base = src.split('/').pop().replace(/\.(png|jpe?g)$/i, '');
  const ref = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    // A cached image may finish before React attaches onLoad.
    const img = el.querySelector('img');
    const raf = requestAnimationFrame(() => { if (img?.complete && img.naturalWidth) setLoaded(true); });
    if (!('IntersectionObserver' in window)) {
      const raf2 = requestAnimationFrame(() => setSeen(true));
      return () => { cancelAnimationFrame(raf); cancelAnimationFrame(raf2); };
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setSeen(true); io.disconnect(); }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  return (
    <picture ref={ref} className={`progressive ${loaded && seen ? 'is-ready' : ''} ${className}`.trim()}>
      <source
        srcSet={`/assets/optimized/${base}-mobile.webp 800w, /assets/optimized/${base}.webp 1600w`}
        sizes="(max-width: 720px) 92vw, 60vw"
        type="image/webp"
      />
      <img src={`/assets/optimized/${base}.jpg`} alt={`${project.title} project preview`} loading="lazy" onLoad={() => setLoaded(true)} />
    </picture>
  );
};

const FeaturedCard = ({ project, tone, onImage }) => {
  const detail = showcase[project.slug];
  const caseHref = `/projects/${project.slug}.html`;
  return (
    <motion.article className="project glass" style={{ '--p': `var(--c-${tone})` }} {...rise}>
      <button
        type="button"
        className="project-visual"
        onClick={() => onImage(project)}
        aria-label={`Open the original artifact for ${detail.title}`}
      >
        <span className="project-visual-frame"><WorkflowVisual slug={project.slug} /></span>
        <span className="project-visual-hint t-small"><Maximize2 size={14} aria-hidden="true" /> Original artifact</span>
      </button>

      <div className="project-body">
        <div className="project-main">
          <h3 className="t-title"><a href={caseHref}>{detail.title}</a></h3>
          <p className="project-desc">{project.description}</p>
          <div className="project-actions">
            <a className="btn btn-primary" href={caseHref}>
              Read case study <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a className="btn btn-secondary" href={project.liveLink} target="_blank" rel="noopener noreferrer" aria-label={`${detail.title} code on GitHub`}>
              Code <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
        <dl className="project-facts t-small">
          <div><dt>Context</dt><dd>{detail.context}</dd></div>
          <div><dt>Scope</dt><dd>{detail.scope}</dd></div>
          <div className="is-result"><dt>Result</dt><dd>{detail.outcome}</dd></div>
        </dl>
      </div>
    </motion.article>
  );
};

const BuildCard = ({ project, index }) => {
  const caseHref = `/projects/${project.slug}.html`;
  const title = buildTitles[project.slug] || project.title;
  return (
    <motion.article
      className={`build glass build-${index + 1}`}
      style={{ '--p': `var(--c-${BUILD_TONES[index % BUILD_TONES.length]})` }}
      {...rise}
      transition={{ ...rise.transition, delay: (index % 2) * 0.08 }}
    >
      <a className="build-visual" href={caseHref} tabIndex={-1} aria-hidden="true">
        <ProjectImage project={project} card />
      </a>
      <div className="build-body">
        <div className="build-head">
          <h3><a href={caseHref}>{title}</a></h3>
          <span className="build-kind t-small">{project.tabTag}</span>
        </div>
        <p className="build-desc t-small">{project.description}</p>
        <div className="build-foot t-small">
          {project.technologies?.length > 0 && (
            <ul className="build-tags" aria-label="Built with">
              {project.technologies.slice(0, 3).map((tech) => <li key={tech}>{tech}</li>)}
            </ul>
          )}
          <div className="build-links">
            {project.repoLink && (
              <a href={project.liveLink} target="_blank" rel="noopener noreferrer">Live <ArrowUpRight size={14} aria-hidden="true" /></a>
            )}
            <a href={project.repoLink || project.liveLink} target="_blank" rel="noopener noreferrer">Code <ArrowUpRight size={14} aria-hidden="true" /></a>
            <a href={caseHref} className="build-case">Case study <ArrowRight size={14} aria-hidden="true" /></a>
          </div>
        </div>
      </div>
    </motion.article>
  );
};

// Smaller projects, placed after Experience so the strongest work is seen first.
export function MoreProjects() {
  const featured = FEATURED.map((f) => f.slug);
  const more = projectsData.filter((p) => !featured.includes(p.slug) && !hiddenFromGrid.includes(p.slug));
  return (
    <section id="more-projects" className="section builds" aria-labelledby="more-projects-title">
      <header className="builds-head">
        <SplitReveal id="more-projects-title" segments={[{ text: 'More projects' }]} />
        <p>Smaller tools and apps, each built to solve a practical problem I had.</p>
      </header>
      <div className="builds-grid">
        {more.map((project, index) => (
          <BuildCard key={project.id} project={project} index={index} />
        ))}
      </div>
    </section>
  );
}

export default function Projects() {
  const [selected, setSelected] = useState(null);
  const dialogRef = useRef(null);
  useModalFocus(dialogRef, Boolean(selected), () => setSelected(null));
  const featured = FEATURED
    .map((f) => ({ ...f, project: projectsData.find((p) => p.slug === f.slug) }))
    .filter((f) => f.project);

  return (
    <section id="projects" className="section work" aria-labelledby="selected-work-title">
      <header className="section-head">
        <SplitReveal id="selected-work-title" segments={[{ text: 'Selected work' }]} />
        <p>Three systems I designed, built and measured, each shown with its results and its limits.</p>
      </header>

      <div className="section-body work-list">
        {featured.map(({ project, tone }) => (
          <FeaturedCard key={project.id} project={project} tone={tone} onImage={setSelected} />
        ))}
      </div>

      {createPortal(
        <AnimatePresence>
          {selected && (
            <motion.div
              className="fullscreen-modal"
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label={`${selected.title} preview`}
              tabIndex={-1}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelected(null)}
            >
              <button type="button" className="modal-close-btn" onClick={(e) => { e.stopPropagation(); setSelected(null); }} aria-label="Close preview">
                <X size={20} />
              </button>
              <div className="fullscreen-image-frame" onClick={(e) => e.stopPropagation()}>
                <ProjectImage project={selected} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </section>
  );
}

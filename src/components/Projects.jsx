import React, { createRef, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { projectsData } from '../data/projects';
import WorkflowVisual from './WorkflowVisual';
import { useModalFocus } from '../hooks/useModalFocus';
import './Projects.css';
import SplitReveal from './SplitReveal';

// Order: strongest result first.
const featuredSlugs = [
  'hybrid-multimodal-whatsapp-router',
  'deep-research',
  'debiased-multimodal-pipeline',
];

// Projects that keep their case-study page but are not shown in the grid.
// Portfolio 3.0 is this site itself, so listing it here is circular.
const hiddenFromGrid = ['portfolio-v3'];

// Card copy. "context" comes from each project's own notes and artifacts in
// src/data/projects.js and /assets.
const showcase = {
  'debiased-multimodal-pipeline': {
    title: 'Two-Step Claim Review',
    source: 'Multimodal AI / Hackathon',
    context: 'Hackathon build',
    scope: 'Image + claim evaluation',
    outcome: '65% claim-status accuracy on the published set (30% baseline); 20% severity accuracy',
  },
  'hybrid-multimodal-whatsapp-router': {
    title: 'WhatsApp Message Router',
    source: 'Messaging / Applied AI',
    context: 'Solo · 24-hour hackathon build',
    scope: 'Text, image + voice routing',
    outcome: '30/30 correct actions on a labelled sample · ranked #323 of 1,983',
  },
  'deep-research': {
    title: 'Agentic Deep Research',
    source: 'Research / Local AI',
    context: 'Personal research project',
    scope: '374 papers, hybrid retrieval',
    outcome: 'Cited synthesis with parallel evaluation, running fully on local hardware',
  },
};

const FEATURED = featuredSlugs.map((slug) => projectsData.find((project) => project.slug === slug)).filter(Boolean);

const buildTitles = {
  'ai-support-triage': 'AI Support Triage',
  'scrollers-dashboard': 'Scroller’s Dashboard',
  'portfolio-v3': 'Portfolio 3.0',
  tabvault: 'TabVault',
  precicast: 'PreciCast',
};

// Progressive reveal: the image stays blurred and slightly zoomed until it has
// loaded AND scrolled into view, then resolves with one scan-line sweep.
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
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  return (
    <picture ref={ref} className={`work-progressive ${loaded && seen ? 'is-ready' : ''} ${className}`.trim()}>
      <source
        srcSet={`/assets/optimized/${base}-mobile.webp 800w, /assets/optimized/${base}.webp 1600w`}
        sizes="(max-width: 720px) 90vw, 52vw"
        type="image/webp"
      />
      <img src={`/assets/optimized/${base}.jpg`} alt={`${project.title} project preview`} loading="lazy" onLoad={() => setLoaded(true)} />
    </picture>
  );
};

const SectionHeading = ({ eyebrow, title, description, id }) => (
  <header className="work-section-heading">
    <span className="work-section-eyebrow">{eyebrow}</span>
    <div className="work-section-heading-row">
      <SplitReveal id={id} segments={[{ text: title }]} />
      <p>{description}</p>
    </div>
  </header>
);

// Sticky stacking cards. As the next card slides over this one, this card
// recedes (scales down, darkens, lifts slightly) so the stack reads as depth.
const FeaturedCard = ({ project, index, total, cardRef, nextRef, onImage }) => {
  const detail = showcase[project.slug];
  const reduceMotion = useReducedMotion();
  const isLast = index === total - 1;
  const { scrollYProgress } = useScroll({ target: nextRef, offset: ['start end', 'start start'] });
  const covered = useTransform(scrollYProgress, (v) => (isLast || reduceMotion ? 0 : v));
  const scale = useTransform(covered, [0, 1], [1, 0.94]);
  const y = useTransform(covered, [0, 1], [0, -10]);
  const shade = useTransform(covered, [0, 1], [0, 0.55]);
  const [isCovered, setIsCovered] = useState(false);
  useMotionValueEvent(covered, 'change', (v) => setIsCovered(v > 0.6));

  return (
    <motion.article
      ref={cardRef}
      data-glow
      className={`work-showcase-card glow-surface work-tone-${index + 1}${isCovered ? ' is-covered' : ''}`}
      style={{ '--stack-index': index, scale, y, transformOrigin: 'top center' }}
      aria-hidden={isCovered || undefined}
    >
      <motion.span className="work-stack-shade" style={{ opacity: shade }} aria-hidden="true" />
      <div className="work-showcase-copy">
        <div className="work-showcase-topline">
          <span>{detail.source}</span>
          <span>{String(index + 1).padStart(2, '0')} / 03</span>
        </div>
        <h3><a className="work-project-title-link" href={`/projects/${project.slug}.html`}>{detail.title}</a></h3>
        <p className="work-showcase-description">{project.description}</p>
        <dl className="work-showcase-facts">
          <div><dt>Context</dt><dd>{detail.context}</dd></div>
          <div><dt>Scope</dt><dd>{detail.scope}</dd></div>
          <div className="work-fact-wide"><dt>Result</dt><dd>{detail.outcome}</dd></div>
        </dl>
        <div className="work-showcase-actions">
          <a className="work-case-study-link" href={`/projects/${project.slug}.html`} aria-label={`Read the ${detail.title} case study`}>
            <span className="work-round-arrow" aria-hidden="true"><ArrowUpRight size={19} /></span>
            Read case study
          </a>
          <a href={project.liveLink} target="_blank" rel="noopener noreferrer" className="work-repo-link" aria-label={`${detail.title} code on GitHub`}>
            GitHub <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
      <button
        type="button"
        className="work-showcase-visual"
        onClick={() => onImage(project)}
        aria-label={`Open original project artifact for ${project.title}`}
      >
        <span className="work-visual-orbit work-visual-orbit-one" aria-hidden="true" />
        <span className="work-visual-orbit work-visual-orbit-two" aria-hidden="true" />
        <span className="work-art-frame">
          <WorkflowVisual slug={project.slug} />
        </span>
        <span className="work-image-hint">View original artifact <ArrowUpRight size={16} /></span>
      </button>
    </motion.article>
  );
};

const BuildCard = ({ project, index }) => (
  <motion.article
    data-glow
    className={`work-build-card glow-surface work-build-tone-${(index % 4) + 1} work-build-project-${project.slug}`}
    initial={{ opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.16 }}
    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
  >
    <div className="work-build-topline">
      <span>{project.tabTag}</span>
      <span className="work-build-status"><i aria-hidden="true" /> Built</span>
    </div>
    <a
      className="work-build-visual"
      href={`/projects/${project.slug}.html`}
      aria-label={`Read ${project.title} case study`}
    >
      <span className="work-project-window work-build-window">
        <span className="work-project-window-bar" aria-hidden="true">
          <span className="work-window-controls"><i /><i /><i /></span>
        </span>
        <ProjectImage project={project} card />
      </span>
    </a>
    <div className="work-build-bottom">
      <div>
        <h3><a className="work-project-title-link" href={`/projects/${project.slug}.html`}>{buildTitles[project.slug] || project.title}</a></h3>
        <p>{project.description}</p>
        {project.technologies?.length > 0 && (
          <ul className="work-build-tags" aria-label="Built with">
            {project.technologies.slice(0, 3).map((tech) => <li key={tech}>{tech}</li>)}
          </ul>
        )}
      </div>
      <a className="work-build-arrow" href={`/projects/${project.slug}.html`} aria-label={`Read ${project.title} case study`}>
        <ArrowUpRight size={20} />
      </a>
    </div>
    <div className="work-build-links">
      {project.repoLink && <a href={project.liveLink} target="_blank" rel="noopener noreferrer" className="work-build-repo">Live app <ArrowUpRight size={15} /></a>}
      <a href={project.repoLink || project.liveLink} target="_blank" rel="noopener noreferrer" className="work-build-repo">
        View code on GitHub <ArrowRight size={15} />
      </a>
    </div>
  </motion.article>
);

// Smaller projects, placed later on the page (after Experience) so the
// strongest work is seen first.
export function MoreProjects() {
  const more = projectsData.filter((project) => !featuredSlugs.includes(project.slug) && !hiddenFromGrid.includes(project.slug));
  return (
    <section id="more-projects" className="projects-section work-builds" aria-labelledby="things-built-title">
      <SectionHeading
        eyebrow="04 / MORE PROJECTS"
        title="More projects"
        id="things-built-title"
        description="Smaller tools and apps, each built to solve a practical problem."
      />
      <div className="work-build-grid">
        {more.map((project, index) => (
          <BuildCard key={project.id} project={project} index={index} />
        ))}
      </div>
    </section>
  );
}

export default function Projects() {
  const [selectedImage, setSelectedImage] = useState(null);
  const imageDialogRef = useRef(null);
  useModalFocus(imageDialogRef, Boolean(selectedImage), () => setSelectedImage(null));

  const featured = FEATURED;
  const cardRefs = useMemo(() => FEATURED.map(() => createRef()), []);

  return (
    <section id="projects" className="projects-section" aria-labelledby="selected-work-title">
      <SectionHeading
        eyebrow="01 / SELECTED WORK"
        title="Selected work"
        id="selected-work-title"
        description="Three systems I designed, built, and measured — with the results and the limits."
      />

      <div className="work-showcase-stack">
        {featured.map((project, index) => (
          <FeaturedCard
            key={project.id}
            project={project}
            index={index}
            total={featured.length}
            cardRef={cardRefs[index]}
            nextRef={cardRefs[index + 1] || cardRefs[index]}
            onImage={setSelectedImage}
          />
        ))}
        <div className="work-stack-spacer" aria-hidden="true" />
      </div>

      {createPortal(
        <AnimatePresence>
          {selectedImage && (
            <motion.div
              className="fullscreen-modal"
              ref={imageDialogRef}
              role="dialog"
              aria-modal="true"
              aria-label={`${selectedImage.title} preview`}
              tabIndex={-1}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedImage(null)}
            >
              <button type="button" className="modal-close-btn" onClick={(event) => { event.stopPropagation(); setSelectedImage(null); }} aria-label="Close preview">
                <X size={24} />
              </button>
              <div className="fullscreen-image-frame" onClick={(event) => event.stopPropagation()}>
                <ProjectImage project={selectedImage} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

    </section>
  );
}

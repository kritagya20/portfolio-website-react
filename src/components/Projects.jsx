import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { projects, githubProfileUrl, projectsHeader } from '../data/portfolio.js';
import { GithubSvg } from '../icon_jsx';
import ScrambleText from './ScrambleText.jsx';
import { useScrollLock } from '../hooks/useScrollLock.js';
import { useDialogFocus } from '../hooks/useDialogFocus.js';

const STANDARD_TECH_LIMIT = 3;
const LEAD_TECH_LIMIT = 4;

export default function Projects() {
  const [selectedProject, setSelectedProject] = useState(null);
  const [highlightedIndex, setHighlightedIndex] = useState(null);
  const sectionRef = useRef(null);
  const dossierRef = useRef(null);
  const highlightTimerRef = useRef(null);

  useScrollLock(Boolean(selectedProject));
  useDialogFocus(dossierRef, Boolean(selectedProject));

  // Close dossier modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedProject(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Listen for direct satellite / navbar navigation events
  useEffect(() => {
    const handleSelectProject = (e) => {
      const targetIdx = e.detail?.index;
      const clampedIdx =
        typeof targetIdx === 'number'
          ? Math.max(0, Math.min(targetIdx, projects.length - 1))
          : 0;

      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
      setHighlightedIndex(clampedIdx);
      highlightTimerRef.current = setTimeout(() => {
        setHighlightedIndex(null);
      }, 2200);

      requestAnimationFrame(() => {
        const targetCard = document.querySelector(
          `[data-project-index="${clampedIdx}"]`
        );
        const section = sectionRef.current;
        if (!section || !targetCard) return;

        // Scroll to the section heading, or to the card itself when it would end up below the screen
        const cardBottom =
          targetCard.getBoundingClientRect().bottom - section.getBoundingClientRect().top;
        const navbarOffset = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
        const isCardBelowScreen =
          clampedIdx > 0 && navbarOffset + cardBottom > window.innerHeight;

        if (isCardBelowScreen) {
          targetCard.scrollIntoView({ behavior: 'auto', block: 'center' });
        } else {
          section.scrollIntoView({ behavior: 'auto', block: 'start' });
        }
      });
    };

    window.addEventListener('selectProjectSlide', handleSelectProject);
    return () => {
      window.removeEventListener('selectProjectSlide', handleSelectProject);
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const handleCardKeyDown = (e, project) => {
    // Let the links and button inside the card handle their own keys
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelectedProject(project);
    }
  };

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="section"
      test-id="projects__container_section"
    >
      <div className="container">
        <div className="projects-header-row">
          <motion.div
            initial={{ opacity: 0, y: 35 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
          >
            <span className="eyebrow" test-id="projects__eyebrow_badge">
              <span className="dot" /> {projectsHeader.eyebrow}
            </span>
            <h2 className="section-title" test-id="projects__title_heading">
              Featured <ScrambleText text={projectsHeader.titleAccent} className="accent" />
            </h2>
          </motion.div>
        </div>

        {/* Responsive Cosmic Bento Grid (All projects visible at once: 3 -> 2 -> 1 columns) */}
        <div className="projects-bento-grid" test-id="projects__bento_grid">
          {projects.map((p, idx) => {
            const isLead = idx === 0 && p.featured;
            const isHighlighted = highlightedIndex === idx;
            const isInternal = p.type === 'Internal' || (!p.links?.code && !p.links?.live);
            const techLimit = isLead ? LEAD_TECH_LIMIT : STANDARD_TECH_LIMIT;
            const visibleTech = p.tech.slice(0, techLimit);
            const extraTechCount = Math.max(0, p.tech.length - techLimit);

            return (
              <motion.article
                key={p.title}
                data-project-index={idx}
                className={[
                  'card',
                  'project',
                  'project-bento-card',
                  isLead ? 'project-bento-lead' : '',
                  p.featured ? 'is-featured' : '',
                  isHighlighted ? 'is-highlighted' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                test-id="projects__project_card"
                role="button"
                tabIndex={0}
                aria-label={`Inspect ${p.title} project dossier`}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.06, ease: 'easeOut' }}
                onClick={() => setSelectedProject(p)}
                onKeyDown={(e) => handleCardKeyDown(e, p)}
              >
                <div className="card-nebula-glow" aria-hidden="true" />

                <div className="project-content-lead">
                  <div className="tag-row">
                    <span className="badge badge-type" title={p.type}>
                      {p.type}
                    </span>
                  </div>
                  <h3>{p.title}</h3>
                  <p className="project-summary" test-id="projects__card_summary">
                    {p.desc}
                  </p>
                </div>

                <div className="tech-row" test-id="projects__card_techRow">
                  {visibleTech.map((t) => (
                    <span key={t} className="tech">
                      {t}
                    </span>
                  ))}
                  {extraTechCount > 0 && (
                    <span
                      className="tech tech-more"
                      test-id="projects__tech_overflow"
                      title={`${extraTechCount} more technologies`}
                    >
                      +{extraTechCount}
                    </span>
                  )}
                </div>

                <div className="actions">
                  <div className="actions-links">
                    {p.links?.code && (
                      <a
                        className="icon-btn"
                        href={p.links.code}
                        target="_blank"
                        rel="noreferrer"
                        test-id="projects__code_link"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <GithubSvg className="icon" />
                        Code
                      </a>
                    )}
                    {p.links?.live && (
                      <a
                        className="icon-btn"
                        href={p.links.live}
                        target="_blank"
                        rel="noreferrer"
                        test-id="projects__live_link"
                        onClick={(e) => e.stopPropagation()}
                      >
                        ↗ Live
                      </a>
                    )}
                    {isInternal && (
                      <span
                        className="icon-btn icon-btn-muted"
                        title="Built inside an organization — source not publicly available"
                        test-id="projects__internal_badge"
                        onClick={(e) => e.stopPropagation()}
                      >
                        🔒 Internal Project
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="project-dossier-trigger"
                    test-id="projects__details_btn"
                    aria-label={`View full details for ${p.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedProject(p);
                    }}
                  >
                    <span>Details</span>
                    <span className="link-icon" aria-hidden="true">↗</span>
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>

        <motion.div
          className="projects-cta"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <a
            className="btn btn-primary"
            href={githubProfileUrl}
            target="_blank"
            rel="noreferrer"
            test-id="projects__githubCta_link"
          >
            <GithubSvg className="icon" />
            View all repos on GitHub →
          </a>
        </motion.div>
      </div>

      {/* Reused Fullscreen Cosmic Dossier Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            className="exp-modal-backdrop"
            test-id="projects__modal_overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedProject(null)}
          >
            <motion.div
              ref={dossierRef}
              className="exp-modal-content project-dossier-modal"
              test-id="projects__dossier_modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="project-dossier-title"
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                className="exp-modal-close"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project dossier"
                test-id="projects__modalClose_btn"
              >
                ✕
              </button>

              <div className="exp-modal-header">
                <span className="exp-modal-badge">{selectedProject.type}</span>
                <h3
                  id="project-dossier-title"
                  className="exp-modal-title"
                  test-id="projects__modal_heading"
                >
                  {selectedProject.title}
                </h3>
              </div>

              <div className="exp-modal-body">
                <div className="exp-modal-section-title">
                  PROJECT OVERVIEW &amp; ARCHITECTURE
                </div>
                <p className="project-modal-desc" test-id="projects__modal_desc">
                  {selectedProject.desc}
                </p>
              </div>

              <div className="exp-modal-footer">
                <div className="exp-modal-section-title">TECHNICAL STACK</div>
                <div className="tech-row">
                  {selectedProject.tech.map((t) => (
                    <span key={t} className="tech">
                      {t}
                    </span>
                  ))}
                </div>

                <div className="project-modal-actions">
                  {selectedProject.links?.code && (
                    <a
                      className="btn btn-primary"
                      href={selectedProject.links.code}
                      target="_blank"
                      rel="noreferrer"
                      test-id="projects__modalCode_link"
                    >
                      <GithubSvg className="icon" />
                      View Source Code →
                    </a>
                  )}
                  {selectedProject.links?.live && (
                    <a
                      className="btn"
                      href={selectedProject.links.live}
                      target="_blank"
                      rel="noreferrer"
                      test-id="projects__modalLive_link"
                    >
                      ↗ Open Live Deployment
                    </a>
                  )}
                  {(selectedProject.type === 'Internal' ||
                    (!selectedProject.links?.code && !selectedProject.links?.live)) && (
                    <span
                      className="icon-btn icon-btn-muted"
                      test-id="projects__modalInternal_badge"
                    >
                      🔒 Internal Project — proprietary organization codebase
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

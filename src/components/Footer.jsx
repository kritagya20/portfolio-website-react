import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { footerData } from '../data/portfolio.js';
import { getOrdinalString } from '../utils/formatters.js';

const GITHUB_RAW_STATS_URL =
  'https://raw.githubusercontent.com/kritagya20/portfolio-website-react/main/public/visitor-stats.json';
const HARDCODED_VISITOR_COUNT = 451;
const FALLBACK_VISITOR_COUNT =
  typeof __BUNDLED_VISITOR_COUNT__ === 'number' && Number.isFinite(__BUNDLED_VISITOR_COUNT__)
    ? __BUNDLED_VISITOR_COUNT__
    : HARDCODED_VISITOR_COUNT;

function getStatsTimestamp(data) {
  const parsed = data?.lastUpdated ? Date.parse(data.lastUpdated) : NaN;
  return Number.isFinite(parsed) ? parsed : 0;
}

function isFresherStats(candidate, current) {
  if (!current) return true;
  const candidateTs = getStatsTimestamp(candidate);
  const currentTs = getStatsTimestamp(current);
  if (candidateTs !== currentTs) return candidateTs > currentTs;
  return candidate.totalViews > current.totalViews;
}

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [visitorCount, setVisitorCount] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    // Resolve exact base URL path for Vite / GitHub Pages compatibility
    const baseUrl = (import.meta.env.BASE_URL || '/').endsWith('/')
      ? (import.meta.env.BASE_URL || '/')
      : `${import.meta.env.BASE_URL}/`;

    // Unique cache-buster per page load bypasses CDN/edge (Fastly) and proxy caches
    const cacheBuster = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const localStatsUrl = `${baseUrl}visitor-stats.json?cb=${cacheBuster}`;
    const isLocalhost =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

    const sources = [
      {
        url: localStatsUrl,
        options: {
          cache: 'no-store',
          signal: controller.signal,
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            Pragma: 'no-cache',
          },
        },
      },
    ];

    // In production, also fetch directly from the GitHub main source so updates
    // reflect immediately even if GitHub Pages edge CDN holds a stale copy
    if (import.meta.env.PROD && !isLocalhost) {
      sources.unshift({
        url: `${GITHUB_RAW_STATS_URL}?cb=${cacheBuster}`,
        options: {
          cache: 'no-store',
          signal: controller.signal,
        },
      });
    }

    let bestStats = null;

    Promise.allSettled(
      sources.map(({ url, options }) =>
        fetch(url, options)
          .then((res) => {
            if (!res.ok) throw new Error(`Network response failed: ${res.status}`);
            return res.json();
          })
          .then((data) => {
            if (isMounted && data && typeof data.totalViews === 'number') {
              if (isFresherStats(data, bestStats)) {
                bestStats = data;
                setVisitorCount(data.totalViews);
              }
            }
            return data;
          })
      )
    ).then((results) => {
      clearTimeout(timeoutId);
      if (!isMounted || bestStats) return;
      const firstError = results.find((r) => r.status === 'rejected')?.reason;
      console.warn('[Footer] Visitor stats fetch warning:', firstError?.message || 'Unavailable');
      setVisitorCount(FALLBACK_VISITOR_COUNT);
    });

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  const ordinalViews = getOrdinalString(visitorCount, '...');

  return (
    <footer className="footer space-footer" test-id="footer__container_footer">
      <div className="container footer-inner">
        <motion.div
          className="space-footer-card visitor-card"
          test-id="footer__visitor_card"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="visitor-info">
            <span className="visitor-text">
              You are <strong className="visitor-highlight" test-id="footer__visitor_count">{ordinalViews}</strong> visitor to my site in {currentYear}
            </span>
          </div>
        </motion.div>

        <motion.div
          className="space-footer-card greeting-card"
          test-id="footer__greeting_card"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.15 }}
        >
          <span className="space-footer-sparkle" aria-hidden="true">🚀</span>
          <span className="single-line-greeting">
            <strong>{footerData.greeting}</strong> {footerData.greetingSub}
          </span>
        </motion.div>
      </div>
    </footer>
  );
}

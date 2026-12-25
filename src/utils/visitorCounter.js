const LIVE_API_URL = 'https://visitor-counter-service.vercel.app';
// Development and tests never call the live API. Set VITE_VISITOR_API_URL to use a local one.
const API_URL = import.meta.env.VITE_VISITOR_API_URL || (import.meta.env.PROD ? LIVE_API_URL : '');

// Shown when the API cannot be reached. Without it, the footer keeps its "..." placeholder.
const INITIAL_VIEWS = Number(import.meta.env.VITE_VISITOR_INITIAL_VIEWS) || null;

let visit = null;

function getReferrerOrigin() {
  try {
    return document.referrer ? new URL(document.referrer).origin : '';
  } catch {
    return '';
  }
}

async function sendVisit() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    // No content type: a JSON one makes the browser send a preflight, which the API does not answer
    const response = await fetch(`${API_URL}/v1/sites/portfolio/visits`, {
      method: 'POST',
      body: JSON.stringify({ referrer: getReferrerOrigin() }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Visitor counter answered ${response.status}`);

    const { totalViews } = await response.json();
    if (!Number.isFinite(totalViews)) throw new Error('Visitor counter sent no total');
    return totalViews;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Records this page load and returns the site's total views.
 * Every call shares one request, because React's strict mode runs effects twice. A failed visit is
 * never sent again, because it may already have been counted.
 *
 * @returns {Promise<number|null>} Total views, or INITIAL_VIEWS if the API cannot be reached
 */
export function recordVisit() {
  if (!API_URL) return Promise.resolve(INITIAL_VIEWS);

  visit ??= sendVisit().catch((err) => {
    console.warn('[Footer] Visitor counter unavailable:', err.message);
    return INITIAL_VIEWS;
  });
  return visit;
}

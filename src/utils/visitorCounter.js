const LIVE_API_URL = 'https://visitor-counter-service.vercel.app';
// Development and tests never call the live API. Set VITE_VISITOR_API_URL to use a local one.
const API_URL = import.meta.env.VITE_VISITOR_API_URL || (import.meta.env.PROD ? LIVE_API_URL : '');

// Shown when the API cannot be reached. Without it, the footer keeps its "..." placeholder.
const INITIAL_VIEWS = Number(import.meta.env.VITE_VISITOR_INITIAL_VIEWS) || null;

// Each browser is counted once in this period, so a refresh shows the latest number without raising it
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
// Every site on the same github.io address shares localStorage, so the key names this one
const CACHE_KEY = 'kritagya-portfolio-visit';

let visit = null;

function readSavedVisit() {
  try {
    const { totalViews, countedAt } = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (!Number.isFinite(totalViews)) return null;

    const age = Date.now() - countedAt;
    return { totalViews, countedAt, isFresh: age >= 0 && age < CACHE_TTL_MS };
  } catch {
    return null; // Nothing saved, unreadable data, or storage is blocked
  }
}

function saveVisit(totalViews, countedAt) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ totalViews, countedAt }));
  } catch {
    // Storage is blocked or full: every page load is counted
  }
}

function getReferrerOrigin() {
  try {
    return document.referrer ? new URL(document.referrer).origin : '';
  } catch {
    return '';
  }
}

async function requestTotal(path, options) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(`${API_URL}/v1/sites/portfolio/${path}`, {
      ...options,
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

async function countVisit() {
  // No content type: a JSON one makes the browser send a preflight, which the API does not answer
  const totalViews = await requestTotal('visits', {
    method: 'POST',
    body: JSON.stringify({ referrer: getReferrerOrigin() }),
  });
  saveVisit(totalViews, Date.now());
  return totalViews;
}

// Reads the latest total without adding a view
async function refreshTotal(saved) {
  // The API caches this answer for 15 seconds, so it can be behind the number already shown here
  const totalViews = Math.max(await requestTotal('summary'), saved.totalViews);
  // Keep the time of the counted visit, so that refreshing does not extend the 24 hours
  saveVisit(totalViews, saved.countedAt);
  return totalViews;
}

/**
 * Returns the site's total views, and records a visit at most once per browser every 24 hours.
 * Every call shares one request, because React's strict mode runs effects twice. A failed visit is
 * not sent again until the next page load, because it may already have been counted.
 *
 * @returns {Promise<number|null>} Total views. If the API cannot be reached, the last number this
 * browser was given, or INITIAL_VIEWS if there is none
 */
export function recordVisit() {
  if (!API_URL) return Promise.resolve(INITIAL_VIEWS);
  if (visit) return visit;

  const saved = readSavedVisit();
  visit = (saved?.isFresh ? refreshTotal(saved) : countVisit()).catch((err) => {
    console.warn('[Footer] Visitor counter unavailable:', err.message);
    return saved?.totalViews ?? INITIAL_VIEWS;
  });
  return visit;
}

/**
 * helpAssistant.js - offline Q&A. Fuzzy-matches a question against the FAQ
 * (Fuse.js) after normalising text and expanding synonyms. Not AI: free, private, offline.
 */
import Fuse from 'fuse.js';
import faq from '../data/faq.json';

const FILLER = new Set(['how', 'do', 'i', 'a', 'an', 'the', 'to', 'can', 'my', 'is', 'it', 'does', 'what', 'where', 'why', 'me', 'of', 'in', 'on']);
const SYNONYMS = { stamp: 'check in', checkin: 'check in', wifi: 'offline', internet: 'offline', pdf: 'report', csv: 'report', award: 'badge', picture: 'photo' };

const fuse = new Fuse(faq, {
  keys: [
    { name: 'keywords', weight: 0.6 },
    { name: 'q', weight: 0.4 },
  ],
  includeScore: true,
  threshold: 0.3,
  ignoreLocation: true,
});

/** Lowercases, strips punctuation and filler words, expands synonyms. */
export function normalize(text) {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !FILLER.has(w))
    .map((w) => SYNONYMS[w] ?? w);
  return words.join(' ');
}

export const CONFIDENCE = 0.6; // minimum total match strength to answer

/** Searches each word separately and adds up how well each FAQ item matches. */
function rank(q) {
  const totals = new Map();
  for (const token of q.split(' ').filter((t) => t.length >= 3)) {
    for (const r of fuse.search(token)) totals.set(r.item, (totals.get(r.item) ?? 0) + (1 - r.score));
  }
  return [...totals.entries()].sort((a, b) => b[1] - a[1]);
}

/**
 * @param {string} question
 * @returns {{type:'answer',item:object}|{type:'unsure',suggestions:object[]}|{type:'empty'}}
 */
export function ask(question) {
  const q = normalize(question.trim());
  if (!q) return { type: 'empty' };
  const ranked = rank(q);
  if (ranked.length && ranked[0][1] >= CONFIDENCE) return { type: 'answer', item: ranked[0][0] };
  const top = ranked.slice(0, 3).map(([item]) => item);
  return { type: 'unsure', suggestions: top.length ? top : faq.slice(0, 3) };
}

/** Suggested questions per page route. */
export function suggestionsFor(pathname) {
  const pick = (kw) => faq.filter((f) => f.keywords.some((k) => kw.includes(k))).slice(0, 3);
  if (pathname.startsWith('/reports')) return pick(['report']);
  if (pathname.startsWith('/passport')) return pick(['badge', 'photo']);
  if (pathname.startsWith('/community')) return pick(['challenge', 'suggest']);
  if (pathname.startsWith('/explore') || pathname.startsWith('/place')) return pick(['filter', 'check in', 'date']);
  return faq.slice(0, 3);
}

export { faq };

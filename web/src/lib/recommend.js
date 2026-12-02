/**
 * recommend.js - "Plan My Next Adventure" scoring. Transparent and explainable:
 *   score = 3*(least-visited category) + 2*(open today) + 2*(in joined challenge)
 *         + 1*(community rating >= 4) + 1*(matches filters)
 */
import { isOpenToday } from './hours';

/**
 * @param {Array} destinations all places
 * @param {Array} checkIns the user's visits
 * @param {{filters?:{free?:boolean,indoor?:boolean},challengeCategories?:string[],ratings?:Record<string,number>,now?:Date}} opts
 * @returns {Array<{dest:object,score:number,reasons:string[]}>} top 3
 */
export function recommend(destinations, checkIns, opts = {}) {
  const { filters = {}, challengeCategories = [], ratings = {}, now = new Date() } = opts;
  const visited = new Set(checkIns.map((c) => c.destinationId));
  const counts = {};
  destinations.forEach((d) => (counts[d.category] = 0));
  const byId = new Map(destinations.map((d) => [d.id, d]));
  for (const c of checkIns) {
    const d = byId.get(c.destinationId);
    if (d) counts[d.category] += 1;
  }
  const min = Math.min(...Object.values(counts));

  return destinations
    .filter((d) => !visited.has(d.id))
    .map((d) => {
      let score = 0;
      const reasons = [];
      if (counts[d.category] === min) {
        score += 3;
        reasons.push(`you have visited the fewest ${d.category.replace('_', ' ')} places`);
      }
      if (isOpenToday(d.hours, now)) {
        score += 2;
        reasons.push('it is open today');
      }
      if (challengeCategories.includes(d.category)) {
        score += 2;
        reasons.push('it counts toward a challenge you joined');
      }
      if ((ratings[d.id] ?? 0) >= 4) {
        score += 1;
        reasons.push('the community rates it 4+ stars');
      }
      const anyFilter = filters.free || filters.indoor;
      const matches = (!filters.free || d.isFree) && (!filters.indoor || d.isIndoor);
      if (anyFilter && matches) {
        score += 1;
        reasons.push('it matches your filters');
      }
      return { dest: d, score, reasons };
    })
    .sort((a, b) => b.score - a.score || a.dest.name.localeCompare(b.dest.name))
    .slice(0, 3);
}

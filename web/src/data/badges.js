/**
 * badges.js - badge definitions and the rule evaluator.
 * The same rules are stored in the Supabase `badges` table and awarded by a
 * server trigger; this copy lets the app show badges offline.
 */
export const badges = [
  { id: 'first-stamp', name: 'First Stamp', icon: '🎟️', description: 'Make your first check-in.', rule: { type: 'total_visits', count: 1 } },
  { id: 'bookworm', name: 'Bookworm', icon: '📚', description: 'Visit 2 different libraries.', rule: { type: 'category_visits', category: 'library', count: 2 } },
  { id: 'trailblazer', name: 'Trailblazer', icon: '🥾', description: 'Visit 2 different trails.', rule: { type: 'category_visits', category: 'trail', count: 2 } },
  { id: 'time-traveler', name: 'Time Traveler', icon: '🏛️', description: 'Visit 2 historic sites.', rule: { type: 'category_visits', category: 'historic_site', count: 2 } },
  { id: 'curious-mind', name: 'Curious Mind', icon: '🔬', description: 'Visit 2 museums.', rule: { type: 'category_visits', category: 'museum', count: 2 } },
  { id: 'park-ranger', name: 'Park Ranger', icon: '🌳', description: 'Visit 2 parks.', rule: { type: 'category_visits', category: 'park', count: 2 } },
  { id: 'local-legend', name: 'Local Legend', icon: '🏆', description: 'Make 10 check-ins.', rule: { type: 'total_visits', count: 10 } },
];

/**
 * @param {Array} checkIns
 * @param {Map<string,object>} destMap
 * @returns {Array} badges earned
 */
export function earnedBadges(checkIns, destMap) {
  return badges.filter((b) => {
    if (b.rule.type === 'total_visits') return checkIns.length >= b.rule.count;
    const ids = new Set(
      checkIns.filter((c) => destMap.get(c.destinationId)?.category === b.rule.category).map((c) => c.destinationId),
    );
    return ids.size >= b.rule.count;
  });
}

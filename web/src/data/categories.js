/** categories.js - place categories from the topic: parks, museums, libraries, historical sites, trails, attractions. */
export const categories = [
  { id: 'park', label: 'Park', color: '#496d53', icon: '🌳' },
  { id: 'museum', label: 'Museum', color: '#70745e', icon: '🖼️' },
  { id: 'library', label: 'Library', color: '#5f7967', icon: '📚' },
  { id: 'historic_site', label: 'Historic site', color: '#80634b', icon: '🏛️' },
  { id: 'trail', label: 'Trail', color: '#88764f', icon: '🥾' },
  { id: 'attraction', label: 'Attraction', color: '#60765c', icon: '🎡' },
];

export const categoryById = Object.fromEntries(categories.map((c) => [c.id, c]));

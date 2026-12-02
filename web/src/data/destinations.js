/**
 * destinations.js - SAMPLE destinations so the app runs out of the box.
 * TODO (team): replace with 20-40 REAL places from your own community, and
 * record the credible source for each one here and in SOURCES.md.
 */
const weekdays = { mon: '09:00-17:00', tue: '09:00-17:00', wed: '09:00-17:00', thu: '09:00-17:00', fri: '09:00-17:00', sat: null, sun: null };
const daily = null; // null = always open
const SRC = { sourceName: 'SAMPLE DATA - replace with an official source', sourceUrl: 'https://example.org/replace-me' };

export const destinations = [
  { id: 'd-riverside-park', name: 'Riverside Park', category: 'park', description: 'Sample riverside park with picnic areas and a playground.', address: '100 River Rd', lat: 40.01, lng: -95.01, isFree: true, isIndoor: false, accessibility: 'Paved paths; accessible restrooms.', hours: daily, ...SRC },
  { id: 'd-oak-grove', name: 'Oak Grove Nature Park', category: 'park', description: 'Sample wooded park with a pond and bird-watching deck.', address: '210 Oak St', lat: 40.02, lng: -95.03, isFree: true, isIndoor: false, accessibility: 'Gravel paths; some slopes.', hours: daily, ...SRC },
  { id: 'd-history-museum', name: 'Town History Museum', category: 'museum', description: 'Sample museum about the early days of the town.', address: '12 Main St', lat: 40.0, lng: -95.0, isFree: false, isIndoor: true, accessibility: 'Elevator and wheelchair ramp.', hours: { ...weekdays, sat: '10:00-16:00' }, ...SRC },
  { id: 'd-science-center', name: 'Discovery Science Center', category: 'museum', description: 'Sample hands-on science exhibits for all ages.', address: '55 Lab Ave', lat: 40.03, lng: -94.99, isFree: false, isIndoor: true, accessibility: 'Fully accessible.', hours: { ...weekdays, sat: '10:00-17:00', sun: '12:00-17:00' }, ...SRC },
  { id: 'd-public-library', name: 'Central Public Library', category: 'library', description: 'Sample main library with a reading garden.', address: '1 Book Ln', lat: 40.005, lng: -95.005, isFree: true, isIndoor: true, accessibility: 'Accessible entrance and restrooms.', hours: { ...weekdays, sat: '10:00-14:00' }, ...SRC },
  { id: 'd-branch-library', name: 'Eastside Branch Library', category: 'library', description: 'Sample branch library with a kids corner.', address: '88 East Blvd', lat: 40.012, lng: -94.97, isFree: true, isIndoor: true, accessibility: 'Accessible entrance.', hours: { ...weekdays, sat: '10:00-13:00' }, ...SRC },
  { id: 'd-old-mill', name: 'Old Mill Historic Site', category: 'historic_site', description: 'Sample restored mill from the 1800s.', address: '3 Mill Rd', lat: 40.04, lng: -95.04, isFree: true, isIndoor: false, accessibility: 'Ground floor accessible only.', hours: { ...weekdays, sat: '10:00-15:00' }, ...SRC },
  { id: 'd-founders-hall', name: "Founders' Hall", category: 'historic_site', description: 'Sample historic hall used for early town meetings.', address: '7 Court St', lat: 40.001, lng: -95.012, isFree: false, isIndoor: true, accessibility: 'Ramp at side entrance.', hours: weekdays, ...SRC },
  { id: 'd-creek-trail', name: 'Creek Trail', category: 'trail', description: 'Sample 3-mile trail along the creek.', address: 'Trailhead at 400 Creek Rd', lat: 40.05, lng: -95.02, isFree: true, isIndoor: false, accessibility: 'First mile is paved and flat.', hours: daily, ...SRC },
  { id: 'd-ridge-trail', name: 'Ridge Loop Trail', category: 'trail', description: 'Sample moderate loop with a lookout point.', address: 'Trailhead at 900 Ridge Rd', lat: 40.06, lng: -94.98, isFree: true, isIndoor: false, accessibility: 'Rocky; not wheelchair accessible.', hours: daily, ...SRC },
  { id: 'd-farmers-market', name: 'Saturday Farmers Market', category: 'attraction', description: 'Sample weekly market with local food and crafts.', address: 'Town Square', lat: 40.002, lng: -95.002, isFree: true, isIndoor: false, accessibility: 'Flat, paved square.', hours: { mon: null, tue: null, wed: null, thu: null, fri: null, sat: '08:00-13:00', sun: null }, ...SRC },
  { id: 'd-art-walk', name: 'Downtown Mural Walk', category: 'attraction', description: 'Sample self-guided walk past public murals.', address: 'Downtown', lat: 40.003, lng: -95.008, isFree: true, isIndoor: false, accessibility: 'Sidewalks; curb cuts at crossings.', hours: daily, ...SRC },
];

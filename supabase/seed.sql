-- Seed data. Replace the SAMPLE destinations with real local places and sources.
insert into badges (id, name, description, icon, rule) values
  ('first-stamp', 'First Stamp', 'Make your first check-in.', '🎟️', '{"type":"total_visits","count":1}'),
  ('bookworm', 'Bookworm', 'Visit 2 different libraries.', '📚', '{"type":"category_visits","category":"library","count":2}'),
  ('trailblazer', 'Trailblazer', 'Visit 2 different trails.', '🥾', '{"type":"category_visits","category":"trail","count":2}'),
  ('time-traveler', 'Time Traveler', 'Visit 2 historic sites.', '🏛️', '{"type":"category_visits","category":"historic_site","count":2}'),
  ('curious-mind', 'Curious Mind', 'Visit 2 museums.', '🔬', '{"type":"category_visits","category":"museum","count":2}'),
  ('park-ranger', 'Park Ranger', 'Visit 2 parks.', '🌳', '{"type":"category_visits","category":"park","count":2}'),
  ('local-legend', 'Local Legend', 'Make 10 check-ins.', '🏆', '{"type":"total_visits","count":10}')
on conflict do nothing;

insert into destinations (id, name, category, description, address, lat, lng, is_free, is_indoor, accessibility_notes, source_name, source_url) values
  ('d-riverside-park', 'Riverside Park', 'park', 'Sample riverside park.', '100 River Rd', 40.01, -95.01, true, false, 'Paved paths.', 'SAMPLE DATA', 'https://example.org/replace-me'),
  ('d-oak-grove', 'Oak Grove Nature Park', 'park', 'Sample wooded park.', '210 Oak St', 40.02, -95.03, true, false, 'Gravel paths.', 'SAMPLE DATA', 'https://example.org/replace-me'),
  ('d-history-museum', 'Town History Museum', 'museum', 'Sample museum.', '12 Main St', 40.0, -95.0, false, true, 'Elevator.', 'SAMPLE DATA', 'https://example.org/replace-me'),
  ('d-science-center', 'Discovery Science Center', 'museum', 'Sample science museum.', '55 Lab Ave', 40.03, -94.99, false, true, 'Fully accessible.', 'SAMPLE DATA', 'https://example.org/replace-me'),
  ('d-public-library', 'Central Public Library', 'library', 'Sample main library.', '1 Book Ln', 40.005, -95.005, true, true, 'Accessible.', 'SAMPLE DATA', 'https://example.org/replace-me'),
  ('d-branch-library', 'Eastside Branch Library', 'library', 'Sample branch library.', '88 East Blvd', 40.012, -94.97, true, true, 'Accessible.', 'SAMPLE DATA', 'https://example.org/replace-me'),
  ('d-old-mill', 'Old Mill Historic Site', 'historic_site', 'Sample mill.', '3 Mill Rd', 40.04, -95.04, true, false, 'Ground floor only.', 'SAMPLE DATA', 'https://example.org/replace-me'),
  ('d-founders-hall', 'Founders'' Hall', 'historic_site', 'Sample historic hall.', '7 Court St', 40.001, -95.012, false, true, 'Side ramp.', 'SAMPLE DATA', 'https://example.org/replace-me'),
  ('d-creek-trail', 'Creek Trail', 'trail', 'Sample creek trail.', '400 Creek Rd', 40.05, -95.02, true, false, 'First mile paved.', 'SAMPLE DATA', 'https://example.org/replace-me'),
  ('d-ridge-trail', 'Ridge Loop Trail', 'trail', 'Sample loop.', '900 Ridge Rd', 40.06, -94.98, true, false, 'Rocky.', 'SAMPLE DATA', 'https://example.org/replace-me'),
  ('d-farmers-market', 'Saturday Farmers Market', 'attraction', 'Sample market.', 'Town Square', 40.002, -95.002, true, false, 'Flat.', 'SAMPLE DATA', 'https://example.org/replace-me'),
  ('d-art-walk', 'Downtown Mural Walk', 'attraction', 'Sample mural walk.', 'Downtown', 40.003, -95.008, true, false, 'Sidewalks.', 'SAMPLE DATA', 'https://example.org/replace-me')
on conflict do nothing;

-- Challenges and events use dates relative to today so the demo never looks stale.
insert into challenges (id, title, description, starts_on, ends_on, rule) values
  ('ch-parks', 'Park Hopper', 'Visit 2 different parks this month.', date_trunc('month', current_date)::date, (date_trunc('month', current_date) + interval '1 month' - interval '1 day')::date, '{"categories":["park"],"target":2}'),
  ('ch-culture', 'Culture Crawl', 'Visit 2 museums or historic sites this month.', date_trunc('month', current_date)::date, (date_trunc('month', current_date) + interval '1 month' - interval '1 day')::date, '{"categories":["museum","historic_site"],"target":2}'),
  ('ch-trails', 'Trail Explorer', 'Walk 1 trail this month.', date_trunc('month', current_date)::date, (date_trunc('month', current_date) + interval '1 month' - interval '1 day')::date, '{"categories":["trail"],"target":1}')
on conflict (id) do nothing;

insert into events (id, destination_id, title, description, starts_at, ends_at) values
  ('ev-1', 'd-farmers-market', 'Harvest Tasting Day (sample)', 'Sample event: taste local produce.', now() + interval '4 days', now() + interval '4 days 3 hours'),
  ('ev-2', 'd-public-library', 'Story Hour (sample)', 'Sample event: stories for all ages.', now() + interval '2 days', now() + interval '2 days 1 hour'),
  ('ev-3', 'd-creek-trail', 'Guided Nature Walk (sample)', 'Sample event: ranger-led walk.', now() + interval '9 days', now() + interval '9 days 2 hours')
on conflict (id) do nothing;

insert into faq (question, answer, keywords, route) values
  ('How do I check in at a place?', 'Open a place from Explore and fill in the Check-in form: date, stars, a note and an optional photo. Then press Stamp my passport.', array['check in', 'stamp', 'visit', 'log', 'record'], '/explore'),
  ('How do I earn a badge?', 'Badges are awarded automatically when you reach a goal, like visiting 2 libraries. See all badges and your progress on the Passport page.', array['badge', 'award', 'earn', 'achievement', 'trophy'], '/passport'),
  ('Why can''t I pick tomorrow''s date?', 'A check-in records a visit that already happened, so future dates are blocked. Pick today or an earlier date.', array['date', 'future', 'tomorrow', 'calendar', 'invalid'], '/explore'),
  ('How do I export my report?', 'Open Reports, choose a date range and sections, then use Download CSV or Print / Save as PDF.', array['export', 'report', 'csv', 'pdf', 'print', 'download'], '/reports'),
  ('Does it work without internet?', 'Yes. After the first load the app works offline. Check-ins are saved on your device and sync automatically when you are back online. Watch the status chip at the top.', array['offline', 'internet', 'wifi', 'wi-fi', 'network', 'sync', 'connection'], '/settings'),
  ('How do I find places that are free or indoors?', 'On Explore, use the filters for Free, Indoor, Open today and Accessible. You can also search by name.', array['filter', 'free', 'indoor', 'search', 'find', 'accessible'], '/explore'),
  ('How do I join a challenge?', 'Go to Community, find a challenge and press Join. Your visits count automatically.', array['challenge', 'join', 'monthly', 'goal'], '/community'),
  ('How do I suggest a new place?', 'On the Community page, use Suggest a place. An admin reviews it before it appears.', array['suggest', 'add place', 'new place', 'submit'], '/community'),
  ('How do I add a photo?', 'The check-in form has an optional photo field. JPEG, PNG or WebP up to 2 MB. Photos stay private to you.', array['photo', 'picture', 'image', 'upload'], '/explore'),
  ('Is my data private?', 'Yes. We only store a display name and your check-ins. Photos are private. The leaderboard is opt-in. You can export or delete your data in Settings.', array['privacy', 'private', 'data', 'safe', 'delete', 'security'], '/settings'),
  ('How do I change the text size or colors?', 'Open Settings and choose a theme (light, dark or high contrast) and a text size.', array['theme', 'dark', 'contrast', 'font', 'text size', 'accessibility'], '/settings'),
  ('What should I visit next?', 'Use Plan My Next Adventure on the Home page. It scores places you have not visited and explains why each is suggested.', array['recommend', 'next', 'suggestion', 'what should', 'plan'], '/');

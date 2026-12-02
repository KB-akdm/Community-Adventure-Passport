-- Table privileges are required in addition to RLS policies.
grant usage on schema public to anon, authenticated;

grant select on destinations, badges, challenges, events, faq to anon, authenticated;

grant select, update on profiles to authenticated;
grant select, insert, update, delete on check_ins to authenticated;
grant select, insert, update, delete on destinations, badges, challenges, events, faq to authenticated;
grant select on user_badges to authenticated;
grant select, insert, update, delete on challenge_joins, event_rsvps, saved_reports to authenticated;
grant select, insert, update on suggestions to authenticated;

grant usage, select on sequence public.faq_id_seq to authenticated;

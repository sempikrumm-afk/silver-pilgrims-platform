-- Minimal approved Phase 1 option catalogue (names/labels only; zero copyrighted sourcebook text).
-- Expanded into full curated `library_entries` in Phase 2.

insert into public.phase1_option_catalog (option_type, code, label, source_origin, source_citation, sort_order) values
  -- Heroic Cultures (names only)
  ('heroic_culture', 'bardings', 'Bardings', 'official_reference', 'LOTR Roleplaying 5E Core Rulebook', 10),
  ('heroic_culture', 'dwarves-durins-folk', 'Dwarves of Durin''s Folk', 'official_reference', 'LOTR Roleplaying 5E Core Rulebook', 20),
  ('heroic_culture', 'elves-lindon', 'Elves of Lindon', 'official_reference', 'LOTR Roleplaying 5E Core Rulebook', 30),
  ('heroic_culture', 'hobbits-shire', 'Hobbits of the Shire', 'official_reference', 'LOTR Roleplaying 5E Core Rulebook', 40),
  ('heroic_culture', 'men-bree', 'Men of Bree', 'official_reference', 'LOTR Roleplaying 5E Core Rulebook', 50),
  ('heroic_culture', 'rangers-north', 'Rangers of the North', 'official_reference', 'LOTR Roleplaying 5E Core Rulebook', 60),
  ('heroic_culture', 'gondor-campaign', 'People of Gondor (Campaign)', 'campaign_original', 'Silver Pilgrims Campaign', 70),
  -- Callings (names only)
  ('calling', 'captain', 'Captain', 'official_reference', 'LOTR Roleplaying 5E Core Rulebook', 10),
  ('calling', 'champion', 'Champion', 'official_reference', 'LOTR Roleplaying 5E Core Rulebook', 20),
  ('calling', 'messenger', 'Messenger', 'official_reference', 'LOTR Roleplaying 5E Core Rulebook', 30),
  ('calling', 'scholar', 'Scholar', 'official_reference', 'LOTR Roleplaying 5E Core Rulebook', 40),
  ('calling', 'treasure-hunter', 'Treasure Hunter', 'official_reference', 'LOTR Roleplaying 5E Core Rulebook', 50),
  ('calling', 'warden', 'Warden', 'official_reference', 'LOTR Roleplaying 5E Core Rulebook', 60),
  -- Sample Distinctive Features (minimal neutral tags for AC-4 testing)
  ('distinctive_feature', 'steadfast', 'Steadfast', 'campaign_original', 'Phase 1 test catalogue', 10),
  ('distinctive_feature', 'keen-eyed', 'Keen-eyed', 'campaign_original', 'Phase 1 test catalogue', 20),
  ('distinctive_feature', 'fair-spoken', 'Fair-spoken', 'campaign_original', 'Phase 1 test catalogue', 30),
  ('distinctive_feature', 'wary', 'Wary', 'campaign_original', 'Phase 1 test catalogue', 40),
  ('distinctive_feature', 'lordly', 'Lordly', 'campaign_original', 'Phase 1 test catalogue', 50),
  ('distinctive_feature', 'merry', 'Merry', 'campaign_original', 'Phase 1 test catalogue', 60)
on conflict (code) do nothing;

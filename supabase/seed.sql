delete from public.route_stops where is_demo = true;
delete from public.routes where is_demo = true;

insert into public.routes (
  id,
  route_hash,
  name,
  origin,
  destination,
  description,
  fare_npr,
  status,
  confidence_bps,
  duration_minutes,
  color,
  geometry_json,
  crowd_level,
  delay_minutes,
  road_warning,
  is_demo,
  last_verified_at
)
values
  (
    'ratnapark-koteshwor',
    encode(digest('ratnapark-koteshwor', 'sha256'), 'hex'),
    'Ratnapark to Koteshwor',
    'Ratnapark',
    'Koteshwor',
    'A demonstration eastbound corridor through Putalisadak, New Baneshwor, and Tinkune.',
    35,
    'active',
    9200,
    38,
    '#B4233B',
    '[
      {"latitude":27.7068,"longitude":85.3153},
      {"latitude":27.7031,"longitude":85.3235},
      {"latitude":27.6889,"longitude":85.3358},
      {"latitude":27.6845,"longitude":85.3490},
      {"latitude":27.6786,"longitude":85.3497}
    ]'::jsonb,
    'moderate',
    0,
    null,
    true,
    '2026-07-14T08:15:00Z'
  ),
  (
    'lagankhel-ratnapark',
    encode(digest('lagankhel-ratnapark', 'sha256'), 'hex'),
    'Lagankhel to Ratnapark',
    'Lagankhel',
    'Ratnapark',
    'A demonstration northbound corridor through Jawalakhel, Pulchowk, Thapathali, and Tripureshwor.',
    30,
    'active',
    8800,
    42,
    '#176B4D',
    '[
      {"latitude":27.6663,"longitude":85.3227},
      {"latitude":27.6722,"longitude":85.3161},
      {"latitude":27.6784,"longitude":85.3168},
      {"latitude":27.6902,"longitude":85.3150},
      {"latitude":27.6934,"longitude":85.3146},
      {"latitude":27.7068,"longitude":85.3153}
    ]'::jsonb,
    'low',
    0,
    null,
    true,
    '2026-07-13T11:30:00Z'
  ),
  (
    'kalanki-new-baneshwor',
    encode(digest('kalanki-new-baneshwor', 'sha256'), 'hex'),
    'Kalanki to New Baneshwor',
    'Kalanki',
    'New Baneshwor',
    'A demonstration cross-city corridor through Soltee Mode, Kalimati, Tripureshwor, and Maitighar.',
    40,
    'delayed',
    8400,
    48,
    '#A76516',
    '[
      {"latitude":27.6931,"longitude":85.2810},
      {"latitude":27.6961,"longitude":85.2938},
      {"latitude":27.6992,"longitude":85.2990},
      {"latitude":27.6934,"longitude":85.3146},
      {"latitude":27.6932,"longitude":85.3200},
      {"latitude":27.6889,"longitude":85.3358}
    ]'::jsonb,
    'busy',
    12,
    'Peak-hour congestion around Kalimati.',
    true,
    '2026-07-15T06:45:00Z'
  );

insert into public.route_stops (
  id,
  route_id,
  name,
  latitude,
  longitude,
  stop_order,
  is_demo
)
values
  ('rp-ratnapark', 'ratnapark-koteshwor', 'Ratnapark', 27.7068, 85.3153, 1, true),
  ('rp-putalisadak', 'ratnapark-koteshwor', 'Putalisadak', 27.7031, 85.3235, 2, true),
  ('rp-baneshwor', 'ratnapark-koteshwor', 'New Baneshwor', 27.6889, 85.3358, 3, true),
  ('rp-tinkune', 'ratnapark-koteshwor', 'Tinkune', 27.6845, 85.3490, 4, true),
  ('rp-koteshwor', 'ratnapark-koteshwor', 'Koteshwor', 27.6786, 85.3497, 5, true),
  ('lr-lagankhel', 'lagankhel-ratnapark', 'Lagankhel', 27.6663, 85.3227, 1, true),
  ('lr-jawalakhel', 'lagankhel-ratnapark', 'Jawalakhel', 27.6722, 85.3161, 2, true),
  ('lr-pulchowk', 'lagankhel-ratnapark', 'Pulchowk', 27.6784, 85.3168, 3, true),
  ('lr-thapathali', 'lagankhel-ratnapark', 'Thapathali', 27.6902, 85.3150, 4, true),
  ('lr-tripureshwor', 'lagankhel-ratnapark', 'Tripureshwor', 27.6934, 85.3146, 5, true),
  ('lr-ratnapark', 'lagankhel-ratnapark', 'Ratnapark', 27.7068, 85.3153, 6, true),
  ('kb-kalanki', 'kalanki-new-baneshwor', 'Kalanki', 27.6931, 85.2810, 1, true),
  ('kb-soltee-mode', 'kalanki-new-baneshwor', 'Soltee Mode', 27.6961, 85.2938, 2, true),
  ('kb-kalimati', 'kalanki-new-baneshwor', 'Kalimati', 27.6992, 85.2990, 3, true),
  ('kb-tripureshwor', 'kalanki-new-baneshwor', 'Tripureshwor', 27.6934, 85.3146, 4, true),
  ('kb-maitighar', 'kalanki-new-baneshwor', 'Maitighar', 27.6932, 85.3200, 5, true),
  ('kb-new-baneshwor', 'kalanki-new-baneshwor', 'New Baneshwor', 27.6889, 85.3358, 6, true);

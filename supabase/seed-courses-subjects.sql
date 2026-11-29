-- ==============================================================================
-- Al-Muntazir Technical Training & Trade Center, Kot Addu
-- Seed Data: 12 Technical Trades with Exact 20 Subjects Each
-- File: supabase/seed-courses-subjects.sql
-- ==============================================================================

INSERT INTO public.courses (course_name, duration, display_order, is_active, photo_url, subjects)
VALUES
(
    'Multi Welder',
    '4-5 Months',
    1,
    true,
    '',
    '[
        "Safety Orientation", "Classification of Electrodes", "Welding Applications", "Welding Procedures", "SMAW & MIG Welders",
        "Safety in Welding", "Electrodes", "Welding Metallurgy", "Schedules & Variables", "Gas Cutting",
        "Principles of Welding", "Covered Electrodes", "Types of Joints", "Pre-Weld Preparations", "Non Destructive Tests",
        "Welding Equipment", "Arc Welding Positions", "Welding Symbols", "Welding Defects", "WPS & WPQR"
    ]'::jsonb
),
(
    'Argon Welder',
    '3 Months',
    2,
    true,
    '',
    '[
        "Safety Orientation", "TIG Welding Principles", "Argon Gas Properties", "Tungsten Electrodes", "AC & DC Welding",
        "Safety in TIG Welding", "Gas Shielding", "Filler Metals", "Welding Positions", "Joint Preparation",
        "Principles of Argon Welding", "Power Sources", "Torch Handling", "Welding Symbols", "Pipe Welding",
        "Welding Equipment", "Stainless Steel Welding", "Aluminium Welding", "Welding Defects", "Inspection & Testing"
    ]'::jsonb
),
(
    'Electric Welder',
    '3 Months',
    3,
    true,
    '',
    '[
        "Safety Orientation", "Arc Welding Principles", "Electrodes & Types", "Power Sources", "Welding Positions",
        "Safety in Arc Welding", "Electrode Selection", "Arc Length Control", "Welding Joints", "Metal Preparation",
        "Principles of Welding", "SMAW Process", "Welding Metallurgy", "Welding Symbols", "Gas Cutting",
        "Welding Equipment", "Mild Steel Welding", "Hard Facing", "Welding Defects", "Inspection & Testing"
    ]'::jsonb
),
(
    '6GR Welder',
    '3 Months',
    4,
    true,
    '',
    '[
        "Safety Orientation", "Pipe Welding Principles", "6G Position Welding", "6GR Position Welding", "Root Pass Techniques",
        "Safety in Pipe Welding", "Electrodes for Pipe", "Hot Pass & Fill Pass", "Cap Pass", "Pipe Joint Preparation",
        "Principles of Welding", "Pipe Beveling", "Welding Metallurgy", "Welding Symbols", "WPS & PQR",
        "Welding Equipment", "GTAW Root Pass", "SMAW Fill & Cap", "Welding Defects", "NDT & Inspection"
    ]'::jsonb
),
(
    'Pipe Fitter',
    '2 Months',
    5,
    true,
    '',
    '[
        "Safety Orientation", "Pipe Fittings & Flanges", "Pipe Cutting Methods", "Pipe Erection & Installation", "Welding Joints in Piping",
        "Safety in Pipe Fitting", "Valves & Accessories", "Pipe Threading", "Pipe Supports & Hangers", "Piping Drawings & Isometrics",
        "Measuring & Marking Tools", "Gaskets & Jointing Materials", "Pipe Bending Techniques", "Pressure Testing", "Piping Symbols & Codes",
        "Pipe Materials & Types", "Flange Jointing & Bolting", "Pipe Fabrication", "Pipe Insulation & Painting", "Maintenance & Repair"
    ]'::jsonb
),
(
    'Pipe Fabricator',
    '3 Months',
    6,
    true,
    '',
    '[
        "Safety Orientation", "Pipe Materials", "Pipe Cutting Methods", "Pipe Bending", "Fabrication Drawings",
        "Safety in Fabrication", "Pipe Fittings & Flanges", "Measuring & Marking", "Pipe Threading", "Welding Joints",
        "Fabrication Principles", "Pipe Supports", "Isometric Drawings", "Pressure Testing", "Piping Symbols",
        "Fabrication Equipment", "Flange Jointing", "Pipe Erection", "Insulation & Painting", "Inspection & Testing"
    ]'::jsonb
),
(
    'Fire Watcher',
    '2 Months',
    7,
    true,
    '',
    '[
        "Safety Orientation", "Fire Prevention", "Hot Work Permits", "Fire Triangle", "PPE for Hot Work",
        "Fire Hazards", "Extinguisher Types", "Fire Watch Duties", "Gas Detection", "Emergency Response",
        "Principles of Fire Safety", "Welding Hazards", "Confined Space Safety", "Fire Alarm Systems", "Evacuation Procedures",
        "Safety Equipment", "First Aid Basics", "Incident Reporting", "Housekeeping", "Safety Regulations"
    ]'::jsonb
),
(
    'Instrument Technician',
    '2 Months',
    8,
    true,
    '',
    '[
        "Safety Orientation", "Instrumentation Basics", "Pressure Measurement", "Temperature Measurement", "Flow Measurement",
        "Safety in Instrumentation", "Level Measurement", "Transmitters", "Control Valves", "Calibration Basics",
        "Principles of Measurement", "Pneumatic Instruments", "Electronic Instruments", "Control Loops", "PLC Basics",
        "Instrument Equipment", "Loop Checking", "Troubleshooting", "Instrument Drawings", "Maintenance & Testing"
    ]'::jsonb
),
(
    'Electrical Technician',
    '2 Months',
    9,
    true,
    '',
    '[
        "Safety Orientation", "Electrical Fundamentals", "Ohm''s Law", "DC Circuits", "AC Circuits",
        "Electrical Safety", "Measuring Instruments", "Wiring Systems", "Earthing", "Protective Devices",
        "Principles of Electricity", "Motors & Generators", "Transformers", "Lighting Systems", "Cable Jointing",
        "Electrical Equipment", "Control Panels", "Troubleshooting", "Electrical Drawings", "Testing & Inspection"
    ]'::jsonb
),
(
    'Industrial Electrician',
    '2 Months',
    10,
    true,
    '',
    '[
        "Safety Orientation", "Industrial Wiring", "Three Phase Systems", "Motors & Starters", "Control Circuits",
        "Industrial Safety", "Power Distribution", "Switchgear", "PLC Fundamentals", "Sensors & Relays",
        "Principles of Industrial Electricity", "Transformers", "Motor Control", "VFD Basics", "Pneumatic Controls",
        "Industrial Equipment", "Panel Wiring", "Troubleshooting", "Electrical Drawings", "Testing & Commissioning"
    ]'::jsonb
),
(
    'Building Electrician',
    '2 Months',
    11,
    true,
    '',
    '[
        "Safety Orientation", "Domestic Wiring", "Lighting Circuits", "Power Circuits", "Earthing Systems",
        "Electrical Safety", "Wiring Accessories", "Switches & Sockets", "Distribution Boards", "Cable Selection",
        "Principles of Building Wiring", "Conduit Wiring", "Concealed Wiring", "Fans & Appliances", "Energy Meters",
        "Building Equipment", "Testing & Inspection", "Fault Finding", "Electrical Drawings", "Safety Regulations"
    ]'::jsonb
),
(
    'Plumber',
    '2 Months',
    12,
    true,
    '',
    '[
        "Safety Orientation", "Plumbing Tools", "Pipe Materials", "Water Supply Systems", "Drainage Systems",
        "Plumbing Safety", "Pipe Fittings", "Pipe Jointing", "Sanitary Fixtures", "Valves & Taps",
        "Principles of Plumbing", "Pipe Installation", "Water Tanks", "Sewerage Systems", "Plumbing Drawings",
        "Plumbing Equipment", "Hot Water Systems", "Leak Detection", "Maintenance & Repair", "Testing & Inspection"
    ]'::jsonb
)
ON CONFLICT (course_name) DO UPDATE SET
    duration = EXCLUDED.duration,
    display_order = EXCLUDED.display_order,
    is_active = EXCLUDED.is_active,
    subjects = EXCLUDED.subjects;

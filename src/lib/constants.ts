import { Course, SignatoriesSettings, InstituteSettings } from "@/types";

export const INSTITUTE_DETAILS = {
  name: "Al-Muntazir Technical Training & Trade Center",
  fullLocation: "Kot Addu, Punjab, Pakistan",
  owner: "Haji Imdad Hussain",
  licenceNo: "H.213918-6",
  tradeMarkNo: "909294",
  address: "Pull 88 Road, Near Benazir Income Support Office, Building Old Nadra Office, Kot Addu",
  phoneLandline: "+92 66 2240999",
  whatsapp1: "+92 314 4037212",
  whatsapp2: "+92 333 4060028",
  domain: "almuntazirttc.com",
  adminDomain: "admin.almuntazirttc.com",
};

export const OFFICIAL_LOGO_URL = "/assets/logo.png";

const BLOCKED_LOGO_PATTERNS = [
  "1796028779033-hfcwnk6",
  "1796486961784-p8gayh3",
  "test-logo",
  "test_logo",
  "testlogo",
  "placeholder",
];

/**
 * Resolves the institute logo URL, stripping known test/placeholder URLs
 * and guaranteeing a fallback to the bundled official transparent crest.
 */
export function resolveOfficialLogoUrl(rawUrl?: string | null): string {
  const candidate = typeof rawUrl === "string" ? rawUrl.trim() : "";
  if (!candidate) return OFFICIAL_LOGO_URL;
  const lower = candidate.toLowerCase();
  if (BLOCKED_LOGO_PATTERNS.some((pattern) => lower.includes(pattern))) {
    return OFFICIAL_LOGO_URL;
  }
  return candidate;
}

export const DEFAULT_SIGNATORIES: SignatoriesSettings = {
  left_signatory_name: "TALHA HUSSAIN",
  left_signatory_title: "Workshop Incharge",
  left_signature_url: "/assets/signature_talha.png",
  right_signatory_name: "IMDAD HUSSAIN",
  right_signatory_title: "Project Incharge",
  right_signature_url: "/assets/signature_imdad.png",
  stamp_url: "/assets/stamp.png",
  logo_url: OFFICIAL_LOGO_URL,
};

export const DEFAULT_INSTITUTE_SETTINGS: InstituteSettings = {
  name: "Al-Muntazir Technical Training & Trade Center",
  owner: "Haji Imdad Hussain",
  licence_no: "H.213918-6",
  trademark_no: "909294",
  address: "Pull 88 Road, Near Benazir Income Support Office, Building Old Nadra Office, Kot Addu",
  map_url: "https://www.google.com/maps/place/Al-Muntazir+Technical+Training+Centre/@30.4540473,70.9738084,17z/data=!3m1!4b1!4m6!3m5!1s0x6062445b24c2351f:0xb26bc59a4a8dd476!8m2!3d30.4540473!4d70.9738084!16s%2Fg%2F11yz6g751b",
  landline: "+92 66 2240999",
  whatsapp1: "+92 314 4037212",
  whatsapp2: "+92 333 4060028",
  timings: "Mon–Sat 8:00 AM – 5:00 PM",
  hero_headline: "Premier Technical Training & Trade Center in Kot Addu",
  hero_subtext: "Empowering youth with certified technical trade skills, government-licensed trade tests, and direct international employment pathways.",
  about_text: "Al-Muntazir Technical Training & Trade Center is a leading technical training and certification institute located in Kot Addu, Punjab. Operating under Government Licence No. H.213918-6 and Trade Mark No. 909294, we provide hands-on workshop training across welding, pipe fabrication, electrical, plumbing, and industrial trades.",
  footer_text: "Al-Muntazir Technical Training & Trade Center, Kot Addu. Government Licensed & Trade Marked Technical Institute.",
  floating_whatsapp: "+92 314 4037212",
  social_links: {
    facebook: "https://facebook.com/almuntazirttc",
    instagram: "https://instagram.com/almuntazirttc",
    youtube: "https://youtube.com/@almuntazirttc",
    tiktok: "",
  },
  faqs: [
    {
      question: "What is the duration of courses?",
      answer: "Courses range from 2 to 5 months depending on the trade. Durations are listed next to each course.",
    },
    {
      question: "Will I receive an official certificate after completing the training?",
      answer: "Yes, every passed-out student receives an official certificate with a unique QR code for online verification.",
    },
    {
      question: "How can employers verify our certificate?",
      answer: "Employers can scan the QR code on the certificate or visit almuntazirttc.com/verify/<ID> to confirm legitimacy live.",
    },
    {
      question: "Where is the institute located?",
      answer: "We are located at Pull 88 Road, Near Benazir Income Support Office, Building Old Nadra Office, Kot Addu.",
    },
    {
      question: "How do I get information about fees and admissions?",
      answer: "Please contact our admissions office via WhatsApp at +92 314 4037212 or call +92 66 2240999.",
    },
  ],
};

// All 12 Courses with exact subjects (Part 7 & 7.1)
export const DEFAULT_COURSES: Course[] = [
  {
    id: "course-1",
    course_name: "Multi Welder",
    duration: "4-5 Months",
    subjects: [
      // Verified V12
      "Safety Orientation", "Classification of Electrodes", "Welding Applications", "Welding Procedures", "SMAW & MIG Welders",
      "Safety in Welding", "Electrodes", "Welding Metallurgy", "Schedules & Variables", "Gas Cutting",
      "Principles of Welding", "Covered Electrodes", "Types of Joints", "Pre-Weld Preparations", "Non Destructive Tests",
      "Welding Equipment", "Arc Welding Positions", "Welding Symbols", "Welding Defects", "WPS & WPQR"
    ],
  },
  {
    id: "course-2",
    course_name: "Argon Welder",
    duration: "3 Months",
    subjects: [
      "Safety Orientation", "TIG Welding Principles", "Argon Gas Properties", "Tungsten Electrodes", "AC & DC Welding",
      "Safety in TIG Welding", "Gas Shielding", "Filler Metals", "Welding Positions", "Joint Preparation",
      "Principles of Argon Welding", "Power Sources", "Torch Handling", "Welding Symbols", "Pipe Welding",
      "Welding Equipment", "Stainless Steel Welding", "Aluminium Welding", "Welding Defects", "Inspection & Testing"
    ],
  },
  {
    id: "course-3",
    course_name: "Electric Welder",
    duration: "3 Months",
    subjects: [
      "Safety Orientation", "Arc Welding Principles", "Electrodes & Types", "Power Sources", "Welding Positions",
      "Safety in Arc Welding", "Electrode Selection", "Arc Length Control", "Welding Joints", "Metal Preparation",
      "Principles of Welding", "SMAW Process", "Welding Metallurgy", "Welding Symbols", "Gas Cutting",
      "Welding Equipment", "Mild Steel Welding", "Hard Facing", "Welding Defects", "Inspection & Testing"
    ],
  },
  {
    id: "course-4",
    course_name: "6GR Welder",
    duration: "3 Months",
    subjects: [
      "Safety Orientation", "Pipe Welding Principles", "6G Position Welding", "6GR Position Welding", "Root Pass Techniques",
      "Safety in Pipe Welding", "Electrodes for Pipe", "Hot Pass & Fill Pass", "Cap Pass", "Pipe Joint Preparation",
      "Principles of Welding", "Pipe Beveling", "Welding Metallurgy", "Welding Symbols", "WPS & PQR",
      "Welding Equipment", "GTAW Root Pass", "SMAW Fill & Cap", "Welding Defects", "NDT & Inspection"
    ],
  },
  {
    id: "course-5",
    course_name: "Pipe Fitter",
    duration: "2 Months",
    subjects: [
      // Verified V12
      "Safety Orientation", "Pipe Fittings & Flanges", "Pipe Cutting Methods", "Pipe Erection & Installation", "Welding Joints in Piping",
      "Safety in Pipe Fitting", "Valves & Accessories", "Pipe Threading", "Pipe Supports & Hangers", "Piping Drawings & Isometrics",
      "Measuring & Marking Tools", "Gaskets & Jointing Materials", "Pipe Bending Techniques", "Pressure Testing", "Piping Symbols & Codes",
      "Pipe Materials & Types", "Flange Jointing & Bolting", "Pipe Fabrication", "Pipe Insulation & Painting", "Maintenance & Repair"
    ],
  },
  {
    id: "course-6",
    course_name: "Pipe Fabricator",
    duration: "3 Months",
    subjects: [
      "Safety Orientation", "Pipe Materials", "Pipe Cutting Methods", "Pipe Bending", "Fabrication Drawings",
      "Safety in Fabrication", "Pipe Fittings & Flanges", "Measuring & Marking", "Pipe Threading", "Welding Joints",
      "Fabrication Principles", "Pipe Supports", "Isometric Drawings", "Pressure Testing", "Piping Symbols",
      "Fabrication Equipment", "Flange Jointing", "Pipe Erection", "Insulation & Painting", "Inspection & Testing"
    ],
  },
  {
    id: "course-7",
    course_name: "Fire Watcher",
    duration: "2 Months",
    subjects: [
      "Safety Orientation", "Fire Prevention", "Hot Work Permits", "Fire Triangle", "PPE for Hot Work",
      "Fire Hazards", "Extinguisher Types", "Fire Watch Duties", "Gas Detection", "Emergency Response",
      "Principles of Fire Safety", "Welding Hazards", "Confined Space Safety", "Fire Alarm Systems", "Evacuation Procedures",
      "Safety Equipment", "First Aid Basics", "Incident Reporting", "Housekeeping", "Safety Regulations"
    ],
  },
  {
    id: "course-8",
    course_name: "Instrument Technician",
    duration: "2 Months",
    subjects: [
      "Safety Orientation", "Instrumentation Basics", "Pressure Measurement", "Temperature Measurement", "Flow Measurement",
      "Safety in Instrumentation", "Level Measurement", "Transmitters", "Control Valves", "Calibration Basics",
      "Principles of Measurement", "Pneumatic Instruments", "Electronic Instruments", "Control Loops", "PLC Basics",
      "Instrument Equipment", "Loop Checking", "Troubleshooting", "Instrument Drawings", "Maintenance & Testing"
    ],
  },
  {
    id: "course-9",
    course_name: "Electrical Technician",
    duration: "2 Months",
    subjects: [
      "Safety Orientation", "Electrical Fundamentals", "Ohm's Law", "DC Circuits", "AC Circuits",
      "Electrical Safety", "Measuring Instruments", "Wiring Systems", "Earthing", "Protective Devices",
      "Principles of Electricity", "Motors & Generators", "Transformers", "Lighting Systems", "Cable Jointing",
      "Electrical Equipment", "Control Panels", "Troubleshooting", "Electrical Drawings", "Testing & Inspection"
    ],
  },
  {
    id: "course-10",
    course_name: "Industrial Electrician",
    duration: "2 Months",
    subjects: [
      "Safety Orientation", "Industrial Wiring", "Three Phase Systems", "Motors & Starters", "Control Circuits",
      "Industrial Safety", "Power Distribution", "Switchgear", "PLC Fundamentals", "Sensors & Relays",
      "Principles of Industrial Electricity", "Transformers", "Motor Control", "VFD Basics", "Pneumatic Controls",
      "Industrial Equipment", "Panel Wiring", "Troubleshooting", "Electrical Drawings", "Testing & Commissioning"
    ],
  },
  {
    id: "course-11",
    course_name: "Building Electrician",
    duration: "2 Months",
    subjects: [
      "Safety Orientation", "Domestic Wiring", "Lighting Circuits", "Power Circuits", "Earthing Systems",
      "Electrical Safety", "Wiring Accessories", "Switches & Sockets", "Distribution Boards", "Cable Selection",
      "Principles of Building Wiring", "Conduit Wiring", "Concealed Wiring", "Fans & Appliances", "Energy Meters",
      "Building Equipment", "Testing & Inspection", "Fault Finding", "Electrical Drawings", "Safety Regulations"
    ],
  },
  {
    id: "course-12",
    course_name: "Plumber",
    duration: "2 Months",
    subjects: [
      "Safety Orientation", "Plumbing Tools", "Pipe Materials", "Water Supply Systems", "Drainage Systems",
      "Plumbing Safety", "Pipe Fittings", "Pipe Jointing", "Sanitary Fixtures", "Valves & Taps",
      "Principles of Plumbing", "Pipe Installation", "Water Tanks", "Sewerage Systems", "Plumbing Drawings",
      "Plumbing Equipment", "Hot Water Systems", "Leak Detection", "Maintenance & Repair", "Testing & Inspection"
    ],
  },
];

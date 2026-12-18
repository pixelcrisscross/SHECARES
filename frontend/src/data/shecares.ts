export type Theme = 'light' | 'dark';

export type CareHubTab =
  | 'pregnancy'
  | 'period'
  | 'mental'
  | 'safety'
  | 'caretaker'
  | 'food';

export interface CarePillar {
  id: CareHubTab;
  number: string;
  title: string;
  shortTitle: string;
  desc: string;
  span: 2 | 3;
  highlight: string;
  ctaLabel: string;
  details: Array<[string, string]>;
}

export interface TimelineItem {
  year: string;
  title: string;
  desc: string;
}

export interface WellnessState {
  glasses: number;
  mood: number;
  energy: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  streaming?: boolean;
  error?: boolean;
  retryPrompt?: string;
}

export type CaretakerCategory =
  | 'Postpartum & Newborn'
  | 'Pregnancy Support'
  | 'Elder Care'
  | 'Post-Surgery Recovery'
  | 'Night Nanny';

export type ShiftType = 'Day' | 'Night' | 'Live-in / 24h' | 'Hourly';

export interface CaretakerProfile {
  id: string;
  name: string;
  ini: string;
  role: string;
  category: CaretakerCategory;
  exp: number;
  languages: string;
  rate: string;
  shifts: ShiftType[];
  skills: string[];
  rating: number;
  reviews: number;
  available: boolean;
  gradient: string;
  bio: string;
}

export interface PregnancyWeekInfo {
  week: number;
  size: string;
  lengthCm: string;
  weightG: string;
  baby: string;
  mom: string;
  nutrition: string;
}

export interface FoodAnalysisResult {
  id: string;
  analyzedAt: string;
  goal: string;
  mealName: string;
  servingSummary: string;
  wellnessScore: number;
  glycemicImpact: 'Low' | 'Moderate' | 'High';
  pregnancySafety: 'Safe' | 'Eat with Caution' | 'Avoid in Pregnancy';
  pregnancySafetyNote: string;
  bestCyclePhase: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  micronutrients: Array<{
    name: string;
    level: 'Low' | 'Moderate' | 'High';
    note: string;
  }>;
  highlights: string[];
  suggestions: string[];
}

export const NAV_LINKS = [
  { href: '#about', label: 'About' },
  { href: '#services', label: 'Programs' },
  { href: '#care-hub', label: 'Care Hub' },
  { href: '#checkin', label: 'Wellness' },
  { href: '#contact', label: 'Contact' },
] as const;

export const TIMELINE: TimelineItem[] = [
  {
    year: '2016',
    title: 'SheCares begins',
    desc: 'Founded to give women accessible, judgement-free health guidance and community screening camps across 4 cities.',
  },
  {
    year: '2020',
    title: 'Private digital care',
    desc: 'Expanded into 24/7 confidential guidance and home-support coordination reaching over 20,000 women.',
  },
  {
    year: '2023',
    title: 'Holistic life-stage tools',
    desc: 'Brought together pregnancy care, cycle tracking, mental wellness, nutrition, and verified home caretakers in one studio.',
  },
  {
    year: '2026',
    title: 'AI companion & food analyzer',
    desc: 'Added an always-on women’s health AI companion, instant meal & pregnancy-safety analyzer, and personal safety toolkit.',
  },
];

export const CARE_PILLARS: CarePillar[] = [
  {
    id: 'pregnancy',
    number: '01',
    title: 'Pregnancy Care',
    shortTitle: 'Pregnancy',
    desc: 'Week-by-week fetal growth, due-date calculator, live kick counter, contraction timer, and trimester prenatal checklists.',
    span: 3,
    highlight: 'Weeks 1–40 tracker',
    ctaLabel: 'Open Pregnancy Care',
    details: [
      [
        'What is tracked week by week?',
        'Baby size comparisons, length and weight estimates, milestone highlights, body changes, and trimester nutrition focus.',
      ],
      [
        'Can I time kicks and contractions?',
        'Yes — log 10-kick movement sessions and time contractions with automatic duration and interval tracking saved locally.',
      ],
    ],
  },
  {
    id: 'period',
    number: '02',
    title: 'Period Tracking',
    shortTitle: 'Period',
    desc: 'Interactive cycle calendar with phase insights, fertile-window and ovulation predictions, flow intensity, and daily symptom logs.',
    span: 3,
    highlight: 'Cycle & phase insights',
    ctaLabel: 'Open Period Tracker',
    details: [
      [
        'How are phases calculated?',
        'Using your last period start date, average cycle length (21–40 days), and period duration to estimate menstrual, follicular, ovulation, and luteal phases.',
      ],
      [
        'Does it track symptoms privately?',
        'Every flow level, symptom tag, and personal note stays right inside your browser storage.',
      ],
    ],
  },
  {
    id: 'mental',
    number: '03',
    title: 'Mental Wellness',
    shortTitle: 'Mental',
    desc: 'Guided breathing pacer, 5-4-3-2-1 grounding exercise, private emotion journal with reflection prompts, and daily affirmations.',
    span: 2,
    highlight: 'Breathe & journal',
    ctaLabel: 'Open Mental Wellness',
    details: [
      [
        'Which breathing routines are included?',
        '4-7-8 calm breathing, box breathing (4-4-4-4), and 4-6 relax breathing with a live animated pacer.',
      ],
      [
        'Are journal entries private?',
        'Yes — journal reflections and saved affirmations stay strictly on your device.',
      ],
    ],
  },
  {
    id: 'safety',
    number: '04',
    title: 'Emergency Safety',
    shortTitle: 'Safety',
    desc: 'One-tap SOS alert with live GPS link, trusted safety circle, safe-walk countdown timer, discreet fake call, and 24/7 helplines.',
    span: 2,
    highlight: 'SOS & safe-walk',
    ctaLabel: 'Open Safety Toolkit',
    details: [
      [
        'How does the safe-walk timer work?',
        'Set a timer before commuting or walking alone. Tap “I’m Safe” when you arrive; if it expires, an urgent alert prompts instant SOS sharing.',
      ],
      [
        'What is the discreet fake call?',
        'Schedule a realistic incoming call screen with a subtle ringtone to help you step away from uncomfortable situations.',
      ],
    ],
  },
  {
    id: 'caretaker',
    number: '05',
    title: 'Caretaker Support',
    shortTitle: 'Caretaker',
    desc: 'Browse trained postpartum, pregnancy, elder-care, and recovery caretakers, manage daily duty checklists, medications, and shift notes.',
    span: 2,
    highlight: 'Verified home help',
    ctaLabel: 'Open Caretaker Hub',
    details: [
      [
        'How are caretakers vetted?',
        'Profiles highlight ID verification, background checks, CPR/first-aid training, languages, and flexible shift availability.',
      ],
      [
        'Can families coordinate shifts?',
        'Yes — maintain a shared daily task checklist, medication tracker, and copyable shift-handoff note.',
      ],
    ],
  },
  {
    id: 'food',
    number: '06',
    title: 'Food Analyzer',
    shortTitle: 'Food AI',
    desc: 'Snap a photo or describe any meal for instant AI calories, macros, iron & folate checks, cycle-phase fit, and pregnancy safety guidance.',
    span: 3,
    highlight: 'AI photo & text scan',
    ctaLabel: 'Open Food Analyzer',
    details: [
      [
        'What does the analyzer check?',
        'Calories, protein, carbs, fat, fiber, glycemic impact, key women’s micronutrients (iron, folate, calcium, omega-3), and pregnancy safety.',
      ],
      [
        'Can I tailor it to my goal?',
        'Choose general wellness, pregnancy, menstrual phase, PCOS balance, postpartum lactation, or iron boost before analyzing.',
      ],
    ],
  },
];

export const CARE_BOOKING_OPTIONS = [
  { name: 'Pregnancy Care Session', subtitle: 'Prenatal guidance & planning' },
  { name: 'Period & Cycle Support', subtitle: 'Hormonal & cycle guidance' },
  { name: 'Mental Wellness Session', subtitle: 'Stress, sleep & emotional care' },
  { name: 'Nutrition & PCOS Plan', subtitle: 'Meal & micronutrient review' },
  { name: 'Caretaker Placement', subtitle: 'Home, postpartum & recovery help' },
  { name: 'Urgent Care Callback', subtitle: 'Priority coordinator support' },
];

export const CARETAKER_CATEGORIES: Array<'all' | CaretakerCategory> = [
  'all',
  'Postpartum & Newborn',
  'Pregnancy Support',
  'Night Nanny',
  'Post-Surgery Recovery',
  'Elder Care',
];

export const CARETAKERS: CaretakerProfile[] = [
  {
    id: 'ct-1',
    name: 'Lakshmi Devi',
    ini: 'LD',
    role: 'Postpartum & Newborn Caretaker',
    category: 'Postpartum & Newborn',
    exp: 9,
    languages: 'English, Hindi, Kannada',
    rate: '$14 / hr',
    shifts: ['Day', 'Live-in / 24h'],
    skills: ['Newborn bath & massage', 'Lactation meal prep', 'Mother recovery care', 'CPR certified'],
    rating: 4.9,
    reviews: 142,
    available: true,
    gradient: 'linear-gradient(135deg,#FF7A9C,#E11D48)',
    bio: 'Warm, calm postpartum helper supporting new mothers through the first 12 weeks with gentle baby care and nourishing home meals.',
  },
  {
    id: 'ct-2',
    name: 'Maria Santos',
    ini: 'MS',
    role: 'Certified Birth & Prenatal Doula',
    category: 'Pregnancy Support',
    exp: 7,
    languages: 'English, Spanish',
    rate: '$22 / hr',
    shifts: ['Hourly', 'Day', 'Night'],
    skills: ['Birth plan prep', 'Comfort measures', 'Third-trimester support', 'First-Aid trained'],
    rating: 4.9,
    reviews: 98,
    available: true,
    gradient: 'linear-gradient(135deg,#5EEAD4,#0D9488)',
    bio: 'Provides steady emotional, physical, and practical accompaniment during late pregnancy, hospital check-ins, and early recovery.',
  },
  {
    id: 'ct-3',
    name: 'Sunita Verma',
    ini: 'SV',
    role: 'Overnight Newborn Specialist',
    category: 'Night Nanny',
    exp: 11,
    languages: 'English, Hindi, Marathi',
    rate: '$18 / hr',
    shifts: ['Night'],
    skills: ['Safe sleep routines', 'Bottle & pump sterilizing', 'Gentle soothing', 'Feeding logs'],
    rating: 4.8,
    reviews: 164,
    available: true,
    gradient: 'linear-gradient(135deg,#A5B4FC,#4338CA)',
    bio: 'Helps exhausted parents catch restorative overnight sleep while maintaining detailed feeding, diaper, and comfort logs.',
  },
  {
    id: 'ct-4',
    name: 'Grace Okafor',
    ini: 'GO',
    role: 'C-Section & Recovery Attendant',
    category: 'Post-Surgery Recovery',
    exp: 8,
    languages: 'English',
    rate: '$20 / hr',
    shifts: ['Day', 'Night', 'Live-in / 24h'],
    skills: ['Mobility assistance', 'Medication reminders', 'Vitals tracking', 'CPR & First-Aid'],
    rating: 4.9,
    reviews: 113,
    available: true,
    gradient: 'linear-gradient(135deg,#F9A8D4,#BE185D)',
    bio: 'Experienced home recovery attendant helping women recuperate safely after C-sections, fibroid procedures, or laparoscopic surgery.',
  },
  {
    id: 'ct-5',
    name: 'Fatima Begum',
    ini: 'FB',
    role: 'Senior Women’s Companion',
    category: 'Elder Care',
    exp: 12,
    languages: 'English, Hindi, Urdu',
    rate: '$13 / hr',
    shifts: ['Day', 'Live-in / 24h'],
    skills: ['Daily companionship', 'Pill scheduling', 'Light physiotherapy help', 'Blood sugar logs'],
    rating: 4.8,
    reviews: 189,
    available: false,
    gradient: 'linear-gradient(135deg,#FCD34D,#D97706)',
    bio: 'Patient, attentive companion dedicated to helping mothers and grandmothers stay independent, active, and comforted at home.',
  },
  {
    id: 'ct-6',
    name: 'Anjali Kulkarni',
    ini: 'AK',
    role: 'Bed-Rest & High-Risk Helper',
    category: 'Pregnancy Support',
    exp: 6,
    languages: 'English, Marathi, Gujarati',
    rate: '$16 / hr',
    shifts: ['Day', 'Hourly'],
    skills: ['Hydration & meal prep', 'Clinic visit escort', 'Errand coordination', 'First-Aid trained'],
    rating: 4.7,
    reviews: 76,
    available: true,
    gradient: 'linear-gradient(135deg,#6EE7B7,#059669)',
    bio: 'Supports expectant mothers advised to rest by keeping meals balanced, appointments organized, and daily routines stress-free.',
  },
  {
    id: 'ct-7',
    name: 'Meenakshi Sundaram',
    ini: 'MS',
    role: 'Postpartum & Lactation Helper',
    category: 'Postpartum & Newborn',
    exp: 10,
    languages: 'Tamil, English, Kannada',
    rate: '$15 / hr',
    shifts: ['Day', 'Live-in / 24h'],
    skills: ['Traditional postnatal care', 'Newborn swaddling', 'Pathiyam meal prep', 'CPR certified'],
    rating: 4.9,
    reviews: 128,
    available: true,
    gradient: 'linear-gradient(135deg,#F472B6,#9D174D)',
    bio: 'Experienced maternal helper blending calm newborn soothing with warm, nourishing South Indian postpartum recovery meals.',
  },
  {
    id: 'ct-8',
    name: 'Padma Reddy',
    ini: 'PR',
    role: 'Recovery & Elder Care Attendant',
    category: 'Post-Surgery Recovery',
    exp: 9,
    languages: 'Telugu, Hindi, English',
    rate: '$15 / hr',
    shifts: ['Day', 'Night', 'Hourly'],
    skills: ['C-section mobility help', 'BP & glucose logs', 'Medicine tracking', 'First-Aid trained'],
    rating: 4.8,
    reviews: 94,
    available: true,
    gradient: 'linear-gradient(135deg,#38BDF8,#0369A1)',
    bio: 'Dependable, attentive home attendant skilled in post-surgery assistance, gentle exercise encouragement, and clear family updates.',
  },
  {
    id: 'ct-9',
    name: 'Ritu Chatterjee',
    ini: 'RC',
    role: 'Overnight Baby & Mom Doula',
    category: 'Night Nanny',
    exp: 8,
    languages: 'Bengali, Hindi, English',
    rate: '$17 / hr',
    shifts: ['Night', 'Live-in / 24h'],
    skills: ['Night-time soothing', 'Pump & bottle hygiene', 'Burping & sleep logs', 'Infant CPR'],
    rating: 4.9,
    reviews: 87,
    available: true,
    gradient: 'linear-gradient(135deg,#C084FC,#6B21A8)',
    bio: 'Gentle overnight specialist dedicated to protecting new parents’ rest while keeping calm, hygienic feeding and sleep logs.',
  },
];

const PREGNANCY_MILESTONES: PregnancyWeekInfo[] = [
  {
    week: 4,
    size: 'Poppy seed',
    lengthCm: '0.2 cm',
    weightG: '< 1 g',
    baby: 'Implantation completes and the amniotic sac and placenta begin forming.',
    mom: 'You may notice a missed period, mild fatigue, or heightened sensitivity.',
    nutrition: 'Start 400–600 mcg folate daily and stay well hydrated.',
  },
  {
    week: 8,
    size: 'Raspberry',
    lengthCm: '1.6 cm',
    weightG: '1 g',
    baby: 'Tiny fingers, toes, eyelids, and the rhythmic heartbeat are actively developing.',
    mom: 'Morning nausea, tender breasts, and vivid dreams are common around now.',
    nutrition: 'Small, frequent snacks with ginger or vitamin B6 can ease nausea.',
  },
  {
    week: 12,
    size: 'Plum',
    lengthCm: '5.4 cm',
    weightG: '14 g',
    baby: 'Essential organs are formed; baby can open and close tiny fists.',
    mom: 'First trimester wraps up soon and early fatigue often begins easing.',
    nutrition: 'Prioritize protein, calcium, and folate-rich leafy greens.',
  },
  {
    week: 16,
    size: 'Avocado',
    lengthCm: '11.6 cm',
    weightG: '100 g',
    baby: 'Facial muscles practice expressions and scalp hair patterns start emerging.',
    mom: 'Energy typically lifts and your bump may begin showing gently.',
    nutrition: 'Pair iron sources (lentils, greens) with vitamin C for better absorption.',
  },
  {
    week: 20,
    size: 'Banana',
    lengthCm: '25.6 cm',
    weightG: '300 g',
    baby: 'Halfway mark! Baby swallows amniotic fluid and responds to muffled sounds.',
    mom: 'You might feel first gentle flutters (quickening) and schedule your anomaly scan.',
    nutrition: 'Include omega-3 DHA (walnuts, chia, or low-mercury fish) for brain growth.',
  },
  {
    week: 24,
    size: 'Ear of corn',
    lengthCm: '30 cm',
    weightG: '600 g',
    baby: 'Lungs develop branching airways and taste buds begin registering flavors.',
    mom: 'Round-ligament twinges, warm feet, and skin stretching are normal.',
    nutrition: 'Aim for steady fiber, water, and balanced complex carbs before glucose screening.',
  },
  {
    week: 28,
    size: 'Eggplant',
    lengthCm: '37.6 cm',
    weightG: '1,000 g',
    baby: 'Third trimester starts! Baby blinks, practices breathing, and enters sleep cycles.',
    mom: 'Good time to begin gentle daily kick counts when baby is usually active.',
    nutrition: 'Boost iron, calcium (1,000 mg/day), and magnesium for leg-cramp comfort.',
  },
  {
    week: 32,
    size: 'Squash',
    lengthCm: '42.4 cm',
    weightG: '1,700 g',
    baby: 'Toenails and soft skin fill out as baby puts on healthy insulating fat.',
    mom: 'Shorter breaths and mild Braxton Hicks tightenings may appear.',
    nutrition: 'Choose nutrient-dense smaller meals to reduce heartburn.',
  },
  {
    week: 36,
    size: 'Papaya',
    lengthCm: '47.4 cm',
    weightG: '2,600 g',
    baby: 'Baby likely settles head-down and digestive & immune systems mature further.',
    mom: 'Pack your hospital bag and review your birth and caretaker support plan.',
    nutrition: 'Keep protein, dates (if approved by clinician), and electrolytes handy.',
  },
  {
    week: 40,
    size: 'Watermelon',
    lengthCm: '51 cm',
    weightG: '3,400 g',
    baby: 'Full term and ready to meet you, with strong grasping and rooting reflexes.',
    mom: 'Rest as much as you can and keep your contraction timer and contacts close.',
    nutrition: 'Light, easy-to-digest snacks and frequent sips of water keep stamina steady.',
  },
];

export function getPregnancyWeekInfo(week: number): PregnancyWeekInfo {
  const clamped = Math.max(1, Math.min(42, Math.round(week)));
  let closest = PREGNANCY_MILESTONES[0];
  let bestDiff = Math.abs(clamped - closest.week);
  for (const m of PREGNANCY_MILESTONES) {
    const diff = Math.abs(clamped - m.week);
    if (diff <= bestDiff) {
      closest = m;
      bestDiff = diff;
    }
  }
  return { ...closest, week: clamped };
}

export const WELLNESS_TIPS = [
  'Drink water before coffee — hydration first',
  'Consistent wake time beats consistent bedtime',
  'Track 3 cycles before drawing conclusions',
  '4-7-8 breathing calms the nervous system in 60s',
  'Folate-rich greens matter most in trimester one',
  '10 minutes of morning light anchors your circadian rhythm',
  'Strength training improves insulin sensitivity',
  'Pair plant iron with lemon or bell pepper for absorption',
];

export const TESTIMONIALS = [
  {
    quote: 'The food analyzer checked my pregnancy lunch in seconds and flagged a simple swap for more iron.',
    author: 'Ritika M.',
  },
  {
    quote: 'Having my kick counter, period history, and breathing pacer in one calm space saves so much stress.',
    author: 'Claire D.',
  },
  {
    quote: 'Finding a postpartum caretaker and keeping our shift handoff notes organized was a lifesaver.',
    author: 'Amina K.',
  },
  {
    quote: 'The safe-walk timer and discreet fake call give me real peace of mind on late commutes home.',
    author: 'Sneha P.',
  },
  {
    quote: 'Phase-aware period tracking helped me spot how closely sleep and luteal energy connect.',
    author: 'Hannah L.',
  },
  {
    quote: 'Private daily journaling with gentle prompts helped me set healthier boundaries this month.',
    author: 'Divya S.',
  },
];

export const TIME_SLOTS = [
  { value: '09:00', period: 'AM', live: false },
  { value: '10:30', period: 'AM', live: false },
  { value: '12:00', period: 'PM', live: true },
  { value: '14:30', period: 'PM', live: false },
  { value: '16:00', period: 'PM', live: false },
  { value: '17:30', period: 'PM', live: true },
  { value: '19:00', period: 'PM', live: false },
  { value: '20:30', period: 'PM', live: false },
];

export const QUICK_CHIPS = [
  'I feel stressed today',
  'Tips for my luteal phase',
  'Pregnancy iron-rich snacks',
  'How do I count baby kicks?',
  'PCOS breakfast ideas',
];

export const EMERGENCY_KEYWORDS = [
  'chest pain',
  'severe bleeding',
  'heavy bleeding',
  'suicid',
  'self harm',
  'self-harm',
  'unconscious',
  'fainting',
  'fainted',
  "can't breathe",
  'cannot breathe',
  'breathless',
  'severe pain',
  'blood clot',
  'stroke',
  'seizure',
  'passed out',
];

export const HELPLINES = [
  {
    title: 'National Emergency',
    desc: 'Police · Fire · Ambulance',
    number: '112',
    href: 'tel:112',
  },
  {
    title: 'Women Helpline (24/7)',
    desc: 'Immediate support & safety',
    number: '181',
    href: 'tel:181',
  },
  {
    title: 'Women in Distress',
    desc: 'Police women safety desk',
    number: '1091',
    href: 'tel:1091',
  },
  {
    title: 'SheCares 24/7 Helpline',
    desc: 'Talk to a care coordinator now',
    number: '1800 555 CARE',
    href: 'tel:18005552273',
  },
  {
    title: 'Mental Health Crisis Line',
    desc: 'Confidential emotional support',
    number: '9152 987 821',
    href: 'tel:9152987821',
  },
  {
    title: 'Suicide & Crisis Lifeline',
    desc: '24/7 free & confidential (US/CA)',
    number: '988',
    href: 'tel:988',
  },
];

export function hasEmergencySymptom(text: string): boolean {
  const lower = text.toLowerCase();
  return EMERGENCY_KEYWORDS.some((kw) => lower.includes(kw));
}

export function formatTodayLabel(): string {
  const d = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `Today, ${d.getDate()} ${months[d.getMonth()]}`;
}

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

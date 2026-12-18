import type { LanguageCode } from '../i18n/translations';

/* ── 1. Pregnancy Care Details ── */

export type HospitalBagCategory = 'Mom' | 'Baby' | 'Documents';

export interface HospitalBagItem {
  id: string;
  category: HospitalBagCategory;
  label: string;
  detail: string;
}

export const HOSPITAL_BAG_ITEMS: HospitalBagItem[] = [
  { id: 'hb-m1', category: 'Mom', label: '2–3 soft front-open gowns', detail: 'Breathable cotton for labor & nursing' },
  { id: 'hb-m2', category: 'Mom', label: 'Maternity pads & disposable briefs', detail: 'Heavy-flow postpartum pack (2+ packs)' },
  { id: 'hb-m3', category: 'Mom', label: 'Nursing bras & breast pads', detail: 'Wire-free, 2 sizes comfortable' },
  { id: 'hb-m4', category: 'Mom', label: 'Warm socks & non-slip slippers', detail: 'Hospital rooms get chilly' },
  { id: 'hb-m5', category: 'Mom', label: 'Toiletries, lip balm & hair ties', detail: 'Fragrance-free preferred' },
  { id: 'hb-m6', category: 'Mom', label: 'Extra-long phone charger & power bank', detail: 'Outlets can be far from the bed' },
  { id: 'hb-m7', category: 'Mom', label: 'Healthy snacks & reusable water bottle', detail: 'Dates, nuts, electrolyte sachets' },
  { id: 'hb-m8', category: 'Mom', label: 'Peri bottle & soothing nipple balm', detail: 'Gentle postpartum comfort' },
  { id: 'hb-b1', category: 'Baby', label: '4–5 soft cotton jhablas / onesies', detail: 'Pre-washed, front-snap, newborn + 0–3m' },
  { id: 'hb-b2', category: 'Baby', label: '2–3 muslin swaddle wraps', detail: 'Lightweight, breathable warmth' },
  { id: 'hb-b3', category: 'Baby', label: 'Caps, mittens & booties (3 sets)', detail: 'Newborns lose heat quickly' },
  { id: 'hb-b4', category: 'Baby', label: 'Newborn diapers & water wipes', detail: 'At least 20 diapers + diaper cream' },
  { id: 'hb-b5', category: 'Baby', label: 'Soft burp cloths & hooded towel', detail: 'Fragrance-free cotton' },
  { id: 'hb-b6', category: 'Baby', label: 'Going-home outfit & receiving blanket', detail: 'Weather-appropriate layer' },
  { id: 'hb-d1', category: 'Documents', label: 'Government photo ID (both parents)', detail: 'Originals + 2 photocopies' },
  { id: 'hb-d2', category: 'Documents', label: 'Complete prenatal file & scans', detail: 'Blood group, latest CBC, anomaly/growth scans' },
  { id: 'hb-d3', category: 'Documents', label: 'Health insurance card & cashless form', detail: 'Pre-authorization approval if applicable' },
  { id: 'hb-d4', category: 'Documents', label: 'Printed birth preferences & allergy list', detail: 'Include current prescriptions' },
  { id: 'hb-d5', category: 'Documents', label: 'Doctor, pediatrician & emergency numbers', detail: 'Saved on phone and written on paper' },
];

export interface LaborComparisonRow {
  feature: string;
  braxtonHicks: string;
  trueLabor: string;
}

export const LABOR_COMPARISON: LaborComparisonRow[] = [
  { feature: 'Timing', braxtonHicks: 'Irregular, unpredictable gaps', trueLabor: 'Regular intervals that grow shorter' },
  { feature: 'Duration', braxtonHicks: 'Brief (15–30 sec), does not lengthen', trueLabor: '30–70 sec, steadily getting longer' },
  { feature: 'Intensity', braxtonHicks: 'Mild to moderate; stays flat or fades', trueLabor: 'Noticeably stronger with each wave' },
  { feature: 'Where felt', braxtonHicks: 'Front of abdomen or pelvis only', trueLabor: 'Starts in lower back, wraps to front' },
  { feature: 'With movement', braxtonHicks: 'Often eases when walking, resting, or hydrating', trueLabor: 'Continues regardless of rest or position' },
  { feature: 'Other signs', braxtonHicks: 'No fluid leak or bloody show', trueLabor: 'May include mucus plug/bloody show or water breaking' },
];

export interface PrenatalScanVaccine {
  id: string;
  weeks: string;
  trimester: 1 | 2 | 3;
  title: string;
  kind: 'Scan' | 'Lab' | 'Vaccine' | 'Visit';
  purpose: string;
}

export const PRENATAL_SCANS_VACCINES: PrenatalScanVaccine[] = [
  { id: 'sv-1', weeks: '6–9 wks', trimester: 1, title: 'Dating & Viability Scan', kind: 'Scan', purpose: 'Confirms heartbeat, single/multiple pregnancy, and accurate due date.' },
  { id: 'sv-2', weeks: '8–10 wks', trimester: 1, title: 'Baseline Blood & Urine Panel', kind: 'Lab', purpose: 'Blood group/Rh, CBC, thyroid (TSH), blood sugar, HIV, Hep B, VDRL, rubella.' },
  { id: 'sv-3', weeks: '11–13 wks', trimester: 1, title: 'NT Scan & Double Marker', kind: 'Scan', purpose: 'Measures nuchal translucency and screens early chromosomal risk.' },
  { id: 'sv-4', weeks: '12–16 wks', trimester: 1, title: 'Td-1 Vaccine (or Tdap per OB)', kind: 'Vaccine', purpose: 'First maternal tetanus/diphtheria dose if not vaccinated in last 3 years.' },
  { id: 'sv-5', weeks: '18–22 wks', trimester: 2, title: 'TIFFA / Anomaly Scan', kind: 'Scan', purpose: 'Detailed head-to-toe check of baby’s organs, placenta position, and fluid.' },
  { id: 'sv-6', weeks: '24–28 wks', trimester: 2, title: 'Glucose Challenge / OGTT', kind: 'Lab', purpose: 'Screens for gestational diabetes mellitus (GDM).' },
  { id: 'sv-7', weeks: '27–32 wks', trimester: 3, title: 'Tdap Booster & Flu Shot', kind: 'Vaccine', purpose: 'Passes protective pertussis antibodies to baby before birth.' },
  { id: 'sv-8', weeks: '28–30 wks', trimester: 3, title: 'Anti-D Injection (if Rh-negative)', kind: 'Lab', purpose: 'Prevents Rh sensitization when mother is Rh-negative.' },
  { id: 'sv-9', weeks: '32–34 wks', trimester: 3, title: 'Growth & Doppler Scan', kind: 'Scan', purpose: 'Tracks baby weight percentile, amniotic fluid index (AFI), and blood flow.' },
  { id: 'sv-10', weeks: '36–38 wks', trimester: 3, title: 'Presentation & Birth Readiness Visit', kind: 'Visit', purpose: 'Checks head-down position, Group B Strep screening, BP, and birth plan.' },
];

export interface PrenatalYogaPose {
  id: string;
  name: string;
  sanskrit: string;
  trimesters: string;
  duration: string;
  benefit: string;
  caution: string;
}

export const PRENATAL_YOGA: PrenatalYogaPose[] = [
  { id: 'py-1', name: 'Cat–Cow Stretch', sanskrit: 'Marjaryasana–Bitilasana', trimesters: 'T1, T2, T3', duration: '5–8 slow rounds', benefit: 'Relieves lower-back tension and encourages gentle pelvic mobility.', caution: 'Keep belly softly supported; avoid extreme arching.' },
  { id: 'py-2', name: 'Butterfly Pose', sanskrit: 'Baddha Konasana', trimesters: 'T1, T2, T3', duration: '1–2 min', benefit: 'Opens hips and inner thighs, boosts pelvic circulation.', caution: 'Sit on a folded cushion; place blocks under knees if tight.' },
  { id: 'py-3', name: 'Wide-Knee Child’s Pose', sanskrit: 'Balasana (modified)', trimesters: 'T1, T2, T3', duration: '1–3 min', benefit: 'Calms the nervous system and eases hip and back fatigue.', caution: 'Keep knees wide to give the belly full room; rest head on bolster.' },
  { id: 'py-4', name: 'Supported Garland Squat', sanskrit: 'Malasana', trimesters: 'T2, T3', duration: '30–60 sec', benefit: 'Strengthens legs and prepares the pelvic floor for birth.', caution: 'Skip after 34 wks if baby is breech, or if you have placenta previa.' },
  { id: 'py-5', name: 'Side-Lying Savasana', sanskrit: 'Parsva Savasana', trimesters: 'T2, T3', duration: '5–10 min', benefit: 'Deep relaxation that optimizes blood flow to the placenta.', caution: 'Lie on your left side with a pillow between knees and under belly.' },
  { id: 'py-6', name: 'Seated Side Bend', sanskrit: 'Parivrtta Sukhasana (gentle)', trimesters: 'T1, T2, T3', duration: '4 breaths/side', benefit: 'Creates ribcage space for deeper breathing as baby grows.', caution: 'Avoid deep belly-compressing twists or lying flat on back after T1.' },
];

export const PREGNANCY_FOOD_QUICK: Array<{
  group: 'Enjoy Often' | 'Limit / Caution' | 'Avoid';
  items: string[];
}> = [
  { group: 'Enjoy Often', items: ['Spinach, methi, lentils & chickpeas (folate/iron)', 'Pasteurized curd, paneer & milk (calcium)', 'Well-cooked eggs, chicken & low-mercury fish', 'Oranges, amla & guava (vitamin C for iron uptake)', 'Walnuts, chia, soaked almonds & ripe papaya/banana'] },
  { group: 'Limit / Caution', items: ['Caffeine — stay under 200 mg/day (~2 cups chai)', 'Added sugar, packaged snacks & excess salt', 'Herbal teas — confirm safety with your OB/GYN', 'Liver / high-vitamin-A organ meats'] },
  { group: 'Avoid', items: ['Raw/unpasteurized milk, soft cheeses (brie, feta)', 'Raw/undercooked eggs, sushi, runny yolks, deli meats', 'High-mercury fish (shark, swordfish, king mackerel)', 'Unripe/semi-ripe papaya & raw sprouts', 'Alcohol, tobacco, and unprescribed painkillers'] },
];

export const POSTPARTUM_GUIDE: Array<{
  window: string;
  title: string;
  expectations: string;
  careTip: string;
}> = [
  { window: 'Days 1–7', title: 'Rest, Lochia & Milk Coming In', expectations: 'Heavy period-like bleeding, afterpains during feeds, colostrum transitioning to mature milk around day 3–5, and tearful "baby blues".', careTip: 'Stay off stairs, hydrate at every feed, use warm/cold packs for breast fullness, and accept practical help.' },
  { window: 'Weeks 2–4', title: 'Healing & Feeding Rhythm', expectations: 'Bleeding lightens to pink/brown; C-section or perineal stitches itch as they heal; fragmented sleep.', careTip: 'Keep incision clean and dry. Watch for sadness, panic, or numbness lasting beyond 2 weeks — talk to your doctor early.' },
  { window: 'Weeks 5–6', title: '6-Week Postpartum Checkup', expectations: 'Uterus returns near pre-pregnancy size; OB checks stitches, hemoglobin, BP, mood, and contraception options.', careTip: 'Wait for medical clearance before intense workouts, swimming, or intercourse. Ask about pelvic floor physio.' },
  { window: 'Months 2–3', title: 'Rebuilding Strength & Iron', expectations: 'Gradual energy return, hair shedding may start around month 3 (temporary), core and pelvic floor slowly recovering.', careTip: 'Continue iron, calcium, vitamin D, and DHA supplements if breastfeeding. Start with short walks and gentle breathing.' },
];

/* ── 2. Period Tracking Details ── */

export interface MenstrualProduct {
  name: string;
  wearTime: string;
  costProfile: string;
  waste: string;
  bestFor: string;
  note: string;
}

export const MENSTRUAL_PRODUCTS: MenstrualProduct[] = [
  { name: 'Sanitary Pads', wearTime: '4–6 hrs', costProfile: 'Low upfront, ongoing', waste: 'High (unless cloth)', bestFor: 'Beginners, postpartum, overnight backup', note: 'Choose unscented breathable cotton to reduce chafing.' },
  { name: 'Cloth Reusable Pads', wearTime: '4–6 hrs', costProfile: 'Medium upfront, lasts 2–3 yrs', waste: 'Very low', bestFor: 'Sensitive skin, eco-friendly home/overnight use', note: 'Rinse in cold water promptly and sun-dry thoroughly.' },
  { name: 'Tampons', wearTime: '4–6 hrs (max 8)', costProfile: 'Low upfront, ongoing', waste: 'Moderate–High', bestFor: 'Swimming, active sports, discreet wear', note: 'Use lowest absorbency needed; never exceed 8 hrs (TSS risk).' },
  { name: 'Menstrual Cup', wearTime: '8–12 hrs', costProfile: 'Medium upfront, lasts 5–10 yrs', waste: 'Minimal', bestFor: 'Long shifts, travel, heavy flow, swimming', note: 'Medical-grade silicone; sterilize in boiling water between cycles.' },
  { name: 'Menstrual Disc', wearTime: '8–12 hrs', costProfile: 'Medium (reusable) / ongoing', waste: 'Low (reusable)', bestFor: 'IUD users (no suction), very heavy flow', note: 'Sits in the vaginal fornix rather than the canal.' },
  { name: 'Period Underwear', wearTime: '6–10 hrs', costProfile: 'Higher upfront, lasts 2–3 yrs', waste: 'Very low', bestFor: 'Teens, light days, leak-proof overnight backup', note: 'Rinse cold after wear; avoid fabric softener so absorbency lasts.' },
];

export const PCOS_PMS_CHECKS: Array<{ id: string; text: string; cluster: 'PCOS' | 'PMS' | 'Endo' }> = [
  { id: 'pc-1', text: 'Cycles are frequently shorter than 21 days, longer than 35 days, or skipped for 2+ months.', cluster: 'PCOS' },
  { id: 'pc-2', text: 'Persistent chin/jawline acne, oily skin, or coarser facial/body hair growth.', cluster: 'PCOS' },
  { id: 'pc-3', text: 'Thinning scalp hair or dark, velvety skin patches near the neck/underarms.', cluster: 'PCOS' },
  { id: 'pc-4', text: 'Unexplained weight gain around the midsection or intense sugar/carb crashes.', cluster: 'PCOS' },
  { id: 'pm-1', text: 'Predictable irritability, anxiety, sadness, or fatigue starting 5–10 days before your period and easing once bleeding begins.', cluster: 'PMS' },
  { id: 'pm-2', text: 'Bloating, breast tenderness, headaches, or disrupted sleep only in the luteal week.', cluster: 'PMS' },
  { id: 'en-1', text: 'Period cramps severe enough to miss work/school or require strong painkillers most months.', cluster: 'Endo' },
  { id: 'en-2', text: 'Pelvic pain outside your period, soaking through a pad/tampon every hour for 2+ hours, or clots larger than a coin.', cluster: 'Endo' },
];

export const SEED_CYCLING_GUIDE: Array<{ phase: string; days: string; seeds: string; meals: string; movement: string }> = [
  { phase: 'Menstrual + Follicular', days: 'Day 1 → Ovulation (~Day 14)', seeds: '1 tbsp ground flaxseed + 1 tbsp pumpkin seeds daily', meals: 'Iron-rich greens, lentils, citrus, fermented foods, light colorful bowls.', movement: 'Gentle stretching & walks on bleed days; build to brisk walks or strength by Day 6.' },
  { phase: 'Ovulatory + Luteal', days: 'Ovulation → Next Period (~Day 15–28)', seeds: '1 tbsp ground sesame seeds + 1 tbsp sunflower seeds daily', meals: 'Complex carbs (oats, millets, sweet potato), magnesium (spinach, dark chocolate), B6 (banana, chickpeas).', movement: 'Steady strength/pilates early luteal; softer yoga & extra sleep the week before your period.' },
];

export const CRAMP_RELIEF_TIPS: Array<{ title: string; detail: string; timing: string }> = [
  { title: 'Warm Heat Compress', detail: 'Place a warm water bag or heating pad on your lower abdomen or lower back to relax uterine muscle spasms.', timing: '15–20 min' },
  { title: 'Ginger, Ajwain or Chamomile', detail: 'Sipping warm ginger-honey or roasted ajwain water reduces prostaglandins and eases bloating.', timing: '2–3 cups/day' },
  { title: 'Child’s Pose & Reclined Twist', detail: 'Gentle hip-opening stretches boost pelvic blood flow without straining sore muscles.', timing: '5–10 min' },
  { title: 'Magnesium & Hydration', detail: 'Warm water, coconut water, bananas, and a handful of almonds/pumpkin seeds help calm cramps.', timing: 'All day' },
  { title: 'Cut Excess Salt & Caffeine', detail: 'Less caffeine and salty snacks reduces blood-vessel constriction and breast/belly bloating.', timing: 'Days 1–3' },
  { title: 'When to See a Doctor', detail: 'If pain regularly stops daily activities, worsens over time, or comes with fever or fainting.', timing: 'Promptly' },
];

export const PERIOD_STAGE_GUIDES: Array<{ stage: string; age: string; summary: string; bullets: string[] }> = [
  {
    stage: 'First Periods & Teens',
    age: 'Typically ages 9–16',
    summary: 'In the first 1–2 years after menarche, irregular cycles (21–45 days) are very common while the brain–ovary rhythm matures.',
    bullets: [
      'Keep a small period pouch in school bags (2 pads, spare underwear, zip bag, tissues).',
      'Mild cramps are normal; severe pain or bleeding longer than 7–8 days deserves a pediatric/gyne check.',
      'Tracking start dates early helps build body confidence and spot anemia or PCOS sooner.',
    ],
  },
  {
    stage: 'Perimenopause',
    age: 'Typically ages 40–52 (can start earlier)',
    summary: 'The multi-year transition before menopause (12 straight months without a period) as estrogen and progesterone fluctuate.',
    bullets: [
      'Common shifts: shorter or skipped cycles, heavier or lighter flow, hot flashes, night sweats, brain fog, or joint stiffness.',
      'Prioritize calcium, vitamin D, protein, and resistance training to protect bone density and heart health.',
      'Always evaluate any bleeding that occurs after 12 full period-free months.',
    ],
  },
];

/* ── 3. Mental Wellness Details ── */

export const PMR_STEPS: Array<{ group: string; tense: string; relax: string; seconds: number }> = [
  { group: 'Hands & Forearms', tense: 'Clench both fists gently and feel the tightness in your forearms.', relax: 'Open your fingers wide and let your hands rest heavy and warm.', seconds: 10 },
  { group: 'Shoulders & Neck', tense: 'Lift both shoulders up toward your ears without straining your neck.', relax: 'Drop your shoulders all the way down, noticing space opening up.', seconds: 10 },
  { group: 'Forehead & Jaw', tense: 'Raise your eyebrows and lightly press your lips together.', relax: 'Smooth your forehead, unclench your jaw, and let your tongue soften.', seconds: 10 },
  { group: 'Chest & Belly', tense: 'Take a full breath in and lightly tighten your abdominal muscles.', relax: 'Exhale slowly through your mouth and let your belly rise softly.', seconds: 12 },
  { group: 'Thighs & Calves', tense: 'Press your feet into the floor and gently tighten your leg muscles.', relax: 'Release completely and feel the chair or floor supporting your weight.', seconds: 10 },
  { group: 'Full Body Exhale', tense: 'Scan from crown to toes for any remaining pocket of tension.', relax: 'Take two unhurried breaths and savor the quiet steadiness.', seconds: 12 },
];

export const BURNOUT_QUESTIONS: Array<{ id: string; text: string }> = [
  { id: 'bq-1', text: 'Over the past 2 weeks, I felt emotionally drained or stretched too thin most days.' },
  { id: 'bq-2', text: 'Even after sleeping, I woke up feeling tired or dreading the day’s tasks.' },
  { id: 'bq-3', text: 'I found it hard to concentrate, make small decisions, or feel present with loved ones.' },
  { id: 'bq-4', text: 'I felt more irritable, teary, or detached than is usual for me.' },
  { id: 'bq-5', text: 'I struggled to carve out even 20 minutes just to rest without guilt.' },
];

export const BOUNDARY_SCRIPTS: Array<{ category: string; situation: string; script: string }> = [
  { category: 'Family', situation: 'Unsolicited advice on pregnancy, body, or marriage', script: '“I know you care about me and want the best. I’m working closely with my doctor on this and prefer not to discuss it right now—let’s talk about something lighter.”' },
  { category: 'Family', situation: 'Hosting or chores when exhausted', script: '“I love having everyone over, and I don’t have the energy to host/cook everything this week. Let’s order in, split the dishes, or plan for next Sunday.”' },
  { category: 'Work', situation: 'After-hours messages', script: '“Thanks for sending this over. I’ve stepped away for the evening and will review it first thing at 9:30 AM tomorrow.”' },
  { category: 'Work', situation: 'Taking on extra workload', script: '“I want to do this well, and my plate is full through Thursday. Which of my current priorities would you like me to shift so I can take this on?”' },
  { category: 'Partner', situation: 'Asking for mental-load support', script: '“I’m feeling overwhelmed carrying all the planning this week. Could you fully own bedtime and groceries from Tuesday to Friday—without me reminding you?”' },
  { category: 'Friends', situation: 'Canceling when your battery is low', script: '“I really value our catch-ups, and my social battery is completely empty today. Can we reschedule for a quiet coffee next week?”' },
];

export const MENTAL_LIFE_STAGES: Array<{
  title: string;
  tag: string;
  signs: string[];
  nextStep: string;
}> = [
  {
    title: 'Baby Blues vs Postpartum Depression (PPD)',
    tag: 'Postpartum',
    signs: [
      'Baby blues affect up to 80% of new mothers (tearfulness, mood swings) and usually peak around day 4–5, fading by week 2.',
      'PPD lasts beyond 2 weeks (or starts any time in the first year): persistent emptiness, intense anxiety/intrusive thoughts, guilt, trouble bonding, or inability to sleep even when baby sleeps.',
    ],
    nextStep: 'PPD is treatable and never a personal failure. Tell your OB/GYN, pediatrician, or a trusted family member right away—therapy and breastfeeding-safe medications help quickly.',
  },
  {
    title: 'PMDD (Premenstrual Dysphoric Disorder)',
    tag: 'Cycle-linked',
    signs: [
      'Severe, disruptive depression, rage, panic, or hopelessness appearing 1–2 weeks before your period and lifting sharply within days of bleeding starting.',
      'Often mislabeled as “just bad PMS” or general anxiety until tracked across 2+ cycles.',
    ],
    nextStep: 'Log daily mood alongside cycle days for 2 months and bring the report to a gynecologist or psychiatrist.',
  },
  {
    title: 'Caregiver & Work Burnout',
    tag: 'Invisible Load',
    signs: [
      'Chronic exhaustion from juggling paid work, elder/child care, and household mental load without recovery time.',
      'Physical clues: tension headaches, jaw clenching, stomach upset, or getting sick frequently.',
    ],
    nextStep: 'Lower one non-essential standard this week, delegate a complete task (not just an errand), and protect a non-negotiable sleep window.',
  },
  {
    title: 'Perimenopause Mood & Anxiety Shifts',
    tag: 'Midlife',
    signs: [
      'New-onset anxiety, sudden irritability, brain fog, or 3 AM wakefulness driven by fluctuating estrogen and progesterone—even before periods stop.',
    ],
    nextStep: 'Ask a menopause-informed gynecologist to review thyroid, iron, B12, vitamin D, sleep, and hormone or non-hormone support options.',
  },
];

/* ── 4. Emergency Safety Details ── */

export const LEGAL_RIGHTS_INFO: Array<{ title: string; badge: string; summary: string; keyPoint: string }> = [
  { title: 'Zero FIR', badge: 'Any Police Station', summary: 'You can file an FIR at the nearest police station regardless of where the incident occurred or jurisdiction limits.', keyPoint: 'Police must register it and forward it to the concerned station; ask for a free signed copy.' },
  { title: 'Protection of Women from Domestic Violence Act (2005)', badge: 'Civil & Criminal', summary: 'Covers physical, emotional, verbal, sexual, and economic abuse by partners or family members in a shared household.', keyPoint: 'Provides protection orders, right to reside in the shared home, monetary relief, and custody orders.' },
  { title: 'POSH Act (2013)', badge: 'Workplace Safety', summary: 'Protects women from sexual harassment at every workplace (including interns, domestic workers, and remote/commute settings).', keyPoint: 'Organizations with 10+ staff must maintain an Internal Committee (IC); smaller workplaces route to the District Local Committee.' },
  { title: 'National Cybercrime Helpline (1930)', badge: 'Online Safety', summary: 'For stalking, morphing, non-consensual intimate images, blackmail, or financial fraud.', keyPoint: 'Report immediately at 1930 or cybercrime.gov.in; anonymous reporting is available for women-targeted content.' },
  { title: 'Right to Privacy & Night Arrest Rules', badge: 'Legal Safeguard', summary: 'In India, women cannot normally be arrested between sunset and sunrise without a magistrate’s prior order, and searches must be by a female officer.', keyPoint: 'Statements in sensitive cases may be recorded at your residence or a place of your choice in the presence of a woman officer.' },
  { title: 'Free Legal Aid & One Stop Centres', badge: 'Support', summary: 'Sakhi One Stop Centres (via helpline 181) offer free emergency shelter, medical care, police assistance, counseling, and legal aid under one roof.', keyPoint: 'Women are entitled to free legal representation through NALSA / District Legal Services Authorities (helpline 15100).' },
];

export const SELF_DEFENSE_PRIVACY: Array<{ id: string; group: 'Digital Privacy' | 'Travel & Physical' | 'Evidence'; text: string }> = [
  { id: 'sp-1', group: 'Digital Privacy', text: 'Audit apps with “Always” location access; turn off geotagging on camera photos.' },
  { id: 'sp-2', group: 'Digital Privacy', text: 'Enable 2-factor authentication (app-based) on email, cloud drive, WhatsApp, and banking.' },
  { id: 'sp-3', group: 'Digital Privacy', text: 'Check “Linked Devices” in WhatsApp/Instagram and remove any unfamiliar sessions.' },
  { id: 'sp-4', group: 'Digital Privacy', text: 'Set up phone lock-screen Emergency SOS & Medical ID so responders can reach ICE contacts.' },
  { id: 'sp-5', group: 'Travel & Physical', text: 'Verify cab number plate, driver photo, and child-lock before closing the door.' },
  { id: 'sp-6', group: 'Travel & Physical', text: 'Sit behind the front passenger seat for a clearer view and quick exit on either side.' },
  { id: 'sp-7', group: 'Travel & Physical', text: 'Trust your instinct: exit toward a bright, staffed shop, pharmacy, or hospital—never hesitate to seem “impolite.”' },
  { id: 'sp-8', group: 'Travel & Physical', text: 'If grabbed, aim loudly for attention (“FIRE!” or “HELP, CALL 112!”) and break grip toward the attacker’s thumb.' },
  { id: 'sp-9', group: 'Evidence', text: 'Save screenshots of threatening messages with visible date, time, username, and phone number (do not crop headers).' },
  { id: 'sp-10', group: 'Evidence', text: 'Back up photos of injuries, medical prescriptions, and dated incident notes to a private cloud folder or trusted friend.' },
];

export const FAKE_CALL_SCRIPTS: Array<{ cue: string; line: string }> = [
  { cue: 'Answer warmly', line: '“Hey! Yeah, I just stepped out—I’m two minutes away from the main gate.”' },
  { cue: 'Signal company nearby', line: '“Oh awesome, you and Rajesh are already parked by the corner? Keep the car running.”' },
  { cue: 'Signal live location', line: '“Yep, I shared my live pin with you on WhatsApp—you can see the street I’m on, right?”' },
  { cue: 'Wrap up firmly', line: '“I can see the lights ahead, walking straight over now. Don’t hang up till I get in!”' },
];

/* ── 5. Caretaker Details & 7-Language Phrasebook ── */

export const CARETAKER_VETTING_CHECKLIST: Array<{ id: string; text: string; essential: boolean }> = [
  { id: 'cv-1', text: 'Verified original government photo ID (Aadhaar / Voter ID / Passport) and kept a copy.', essential: true },
  { id: 'cv-2', text: 'Completed police verification (or confirmed agency verification certificate).', essential: true },
  { id: 'cv-3', text: 'Spoke directly with 1–2 previous employers about punctuality, patience, and hygiene.', essential: true },
  { id: 'cv-4', text: 'Confirmed current local address and an emergency contact number for the caretaker.', essential: true },
  { id: 'cv-5', text: 'Asked about relevant certifications (nursing, infant/elder CPR, first aid, postnatal massage).', essential: false },
  { id: 'cv-6', text: 'Reviewed vaccination/basic health fitness (e.g., Tdap/flu for newborn care).', essential: false },
  { id: 'cv-7', text: 'Completed a 2–3 day paid supervised trial shift before independent care.', essential: true },
  { id: 'cv-8', text: 'Agreed in writing on shift hours, weekly off, overtime rate, salary date, and notice period.', essential: true },
];

export const CARETAKER_INTERVIEW_QUESTIONS: Array<{ id: string; category: 'Experience' | 'Safety' | 'Routine' | 'Boundaries'; question: string }> = [
  { id: 'iq-1', category: 'Experience', question: 'Tell me about the family you cared for most recently and what your daily routine looked like.' },
  { id: 'iq-2', category: 'Experience', question: 'How much experience do you have with newborns / postpartum mothers / elderly mobility support?' },
  { id: 'iq-3', category: 'Safety', question: 'If the baby or patient develops a sudden high fever, choking, or a fall, what are the first 3 steps you take?' },
  { id: 'iq-4', category: 'Safety', question: 'What is your approach to handwashing, bottle sterilization, and keeping medicines out of reach?' },
  { id: 'iq-5', category: 'Routine', question: 'How do you soothe a baby who keeps crying, or support an older adult who refuses a meal or medicine?' },
  { id: 'iq-6', category: 'Routine', question: 'Are you comfortable logging feedings, medicines, naps, and vitals in a notebook or app?' },
  { id: 'iq-7', category: 'Boundaries', question: 'How do you handle phone use during active care hours and unexpected leave requests?' },
  { id: 'iq-8', category: 'Boundaries', question: 'Which household tasks (light cooking, baby laundry, room tidying) are you comfortable including?' },
];

export const HOUSE_RULES_TEMPLATE = `CAREGIVER HOUSE GUIDE & AGREEMENT
• Shift hours: [Start] – [End] | Weekly off: [Day]
• Emergency contacts: Primary [Name / Phone] | Doctor [Name / Phone] | Ambulance: 108 / 112
• Hygiene: Wash hands on arrival, before every feed/meal, and after diaper or bathroom care.
• Medicines: Give ONLY the written dose at the scheduled time. Never give extra or home-remedy drops without asking first.
• Safety: Never leave the baby/patient unattended on a bed, changing table, or bathroom. Keep main door latched; do not open for strangers.
• Updates: Share a quick update if there is fever, vomiting, skipped meal, unusual crying, or any fall.
• Respect & Breaks: Clean meals, tea break, and respectful communication are guaranteed for everyone in this home.`;

export type PhraseCategory = 'Baby Care' | 'Mother & Recovery' | 'Meals & Meds' | 'Urgent';

export interface CaregiverPhrase {
  id: string;
  category: PhraseCategory;
  text: Record<LanguageCode, string>;
}

export const CAREGIVER_PHRASEBOOK: CaregiverPhrase[] = [
  {
    id: 'ph-1',
    category: 'Baby Care',
    text: {
      en: 'Please wash your hands with soap before holding the baby.',
      hi: 'कृपया बच्चे को गोद में लेने से पहले साबुन से हाथ धो लें।',
      kn: 'ದಯವಿಟ್ಟು ಮಗುವನ್ನು ಎತ್ತಿಕೊಳ್ಳುವ ಮೊದಲು ಸಾಬೂನಿನಿಂದ ಕೈ ತೊಳೆಯಿರಿ.',
      mr: 'कृपया बाळाला घेण्यापूर्वी साबणाने हात स्वच्छ धुवा.',
      ta: 'குழந்தையைத் தூக்குவதற்கு முன் தயவுசெய்து சோப்பால் கை கழுவுங்கள்.',
      te: 'దయచేసి బిడ్డను ఎత్తుకునే ముందు సబ్బుతో చేతులు కడుక్కోండి.',
      bn: 'দয়া করে শিশুকে কোলে নেওয়ার আগে সাবান দিয়ে হাত ধুয়ে নিন।',
    },
  },
  {
    id: 'ph-2',
    category: 'Baby Care',
    text: {
      en: 'Please burp the baby gently after every feed.',
      hi: 'कृपया हर बार दूध पिलाने के बाद बच्चे को धीरे से डकार दिलाएं।',
      kn: 'ದಯವಿಟ್ಟು ಪ್ರತಿ ಬಾರಿ ಹಾಲು ಕುಡಿಸಿದ ನಂತರ ಮಗುವಿಗೆ ನಿಧಾನವಾಗಿ ತೇಗು ತರಿಸಿ.',
      mr: 'कृपया प्रत्येक वेळेस दूध पाजल्यानंतर बाळाला हळुवार ढेकर काढा.',
      ta: 'ஒவ்வொரு முறை பால் கொடுத்த பிறகும் குழந்தைக்கு மெதுவாக ஏப்பம் விட வையுங்கள்.',
      te: 'దయచేసి ప్రతిసారి పాలు తాగించిన తర్వాత బిడ్డకు నెమ్మదిగా తేన్పు వచ్చేలా చూడండి.',
      bn: 'দয়া করে প্রতিবার খাওয়ানোর পর শিশুকে আলতো করে ঢেকুর তোলান।',
    },
  },
  {
    id: 'ph-3',
    category: 'Baby Care',
    text: {
      en: 'Always place the baby to sleep on their back.',
      hi: 'बच्चे को हमेशा पीठ के बल ही सुलाएं।',
      kn: 'ಮಗುವನ್ನು ಯಾವಾಗಲೂ ಬೆನ್ನಿನ ಮೇಲೆ ಮಲಗಿಸಿ.',
      mr: 'बाळाला नेहमी पाठीवरच झोपवा.',
      ta: 'குழந்தையை எப்போதும் மல்லாக்கப் படுக்க வையுங்கள்.',
      te: 'బిడ్డను ఎల్లప్పుడూ వెల్లకిలా పడుకోబెట్టండి.',
      bn: 'শিশুকে সবসময় চিত করে পিঠের ওপর শোয়ান।',
    },
  },
  {
    id: 'ph-4',
    category: 'Baby Care',
    text: {
      en: 'Please check the water temperature before the bath.',
      hi: 'कृपया नहलाने से पहले पानी का तापमान जांच लें।',
      kn: 'ದಯವಿಟ್ಟು ಸ್ನಾನ ಮಾಡಿಸುವ ಮೊದಲು ನೀರಿನ ಬಿಸಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
      mr: 'कृपया आंघोळीपूर्वी पाण्याचे तापमान तपासा.',
      ta: 'குளிப்பாட்டுவதற்கு முன் நீரின் சூட்டை தயவுசெய்து சரிபாருங்கள்.',
      te: 'దయచేసి స్నానం చేయించే ముందు నీటి వేడిని చూడండి.',
      bn: 'দয়া করে স্নান করানোর আগে জলের উষ্ণতা দেখে নিন।',
    },
  },
  {
    id: 'ph-5',
    category: 'Baby Care',
    text: {
      en: 'Please change the diaper and note the time.',
      hi: 'कृपया डायपर बदल दें और समय लिख लें।',
      kn: 'ದಯವಿಟ್ಟು ಡೈಪರ್ ಬದಲಾಯಿಸಿ ಮತ್ತು ಸಮಯವನ್ನು ಬರೆದಿಡಿ.',
      mr: 'कृपया डायपर बदला आणि वेळ नोंदवा.',
      ta: 'டயப்பரை மாற்றிவிட்டு நேரத்தைக் குறித்து வையுங்கள்.',
      te: 'దయచేసి డైపర్ మార్చి సమయాన్ని నోట్ చేయండి.',
      bn: 'দয়া করে ডায়াপার পাল্টে দিন এবং সময়টি লিখে রাখুন।',
    },
  },
  {
    id: 'ph-6',
    category: 'Mother & Recovery',
    text: {
      en: 'Please bring warm drinking water.',
      hi: 'कृपया पीने के लिए गुनगुना पानी ले आइए।',
      kn: 'ದಯವಿಟ್ಟು ಕುಡಿಯಲು ಉಗುರುಬೆಚ್ಚಗಿನ ನೀರು ತನ್ನಿ.',
      mr: 'कृपया पिण्यासाठी कोमट पाणी आणा.',
      ta: 'குடிக்க வெதுவெதுப்பான தண்ணீர் கொண்டு வாருங்கள்.',
      te: 'దయచేసి తాగడానికి గోరువెచ్చని నీరు తీసుకురండి.',
      bn: 'দয়া করে খাওয়ার জন্য হালকা গরম জল নিয়ে আসুন।',
    },
  },
  {
    id: 'ph-7',
    category: 'Mother & Recovery',
    text: {
      en: 'Please be very gentle near the stitches.',
      hi: 'कृपया टांकों के पास बहुत हल्का हाथ रखें।',
      kn: 'ದಯವಿಟ್ಟು ಹೊಲಿಗೆಗಳ ಬಳಿ ತುಂಬಾ ನಾಜೂಕಾಗಿ ಇರಿ.',
      mr: 'कृपया टाक्यांच्या जवळ खूप काळजीपूर्वक आणि हलक्या हाताने करा.',
      ta: 'தையல் போட்ட இடத்திற்கு அருகில் மிக மெதுவாகக் கையாளுங்கள்.',
      te: 'దయచేసి కుట్లు ఉన్న చోట చాలా జాగ్రత్తగా ఉండండి.',
      bn: 'দয়া করে সেলাইয়ের জায়গায় খুব সাবধানে ও আলতোভাবে ধরুন।',
    },
  },
  {
    id: 'ph-8',
    category: 'Mother & Recovery',
    text: {
      en: 'I need to rest quietly for one hour.',
      hi: 'मुझे एक घंटे शांति से आराम करना है।',
      kn: 'ನನಗೆ ಒಂದು ಗಂಟೆ ಶಾಂತವಾಗಿ ವಿಶ್ರಾಂತಿ ಬೇಕು.',
      mr: 'मला एक तास शांतपणे आराम करायचा आहे.',
      ta: 'எனக்கு ஒரு மணி நேரம் அமைதியாக ஓய்வு தேவை.',
      te: 'నాకు ఒక గంట ప్రశాంతంగా విశ్రాంతి కావాలి.',
      bn: 'আমার এক ঘণ্টা শান্তভাবে বিশ্রাম নেওয়া দরকার।',
    },
  },
  {
    id: 'ph-9',
    category: 'Mother & Recovery',
    text: {
      en: 'Please help me walk slowly to the bathroom.',
      hi: 'कृपया मुझे धीरे-धीरे बाथरूम तक चलने में मदद करें।',
      kn: 'ದಯವಿಟ್ಟು ನನಗೆ ನಿಧಾನವಾಗಿ ಬಾತ್‌ರೂಮ್‌ಗೆ ನಡೆಯಲು ಸಹಾಯ ಮಾಡಿ.',
      mr: 'कृपया मला हळूहळू बाथरूमपर्यंत चालण्यास मदत करा.',
      ta: 'குளியலறைக்கு மெதுவாக நடக்க எனக்கு உதவி செய்யுங்கள்.',
      te: 'దయచేసి నన్ను నెమ్మదిగా బాత్రూమ్ వరకు నడవడానికి సహాయం చేయండి.',
      bn: 'দয়া করে আমাকে ধীরে ধীরে বাথরুমে যেতে সাহায্য করুন।',
    },
  },
  {
    id: 'ph-10',
    category: 'Mother & Recovery',
    text: {
      en: 'I am feeling dizzy or in pain right now.',
      hi: 'मुझे अभी चक्कर आ रहे हैं या दर्द हो रहा है।',
      kn: 'ನನಗೆ ಈಗ ತಲೆತಿರುಗುವಿಕೆ ಅಥವಾ ನೋವು ಅನಿಸುತ್ತಿದೆ.',
      mr: 'मला आत्ता चक्कर येत आहे किंवा दुखत आहे.',
      ta: 'எனக்கு இப்போது தலைசுற்றல் அல்லது வலி இருக்கிறது.',
      te: 'నాకు ఇప్పుడు తల తిరుగుతోంది లేదా నొప్పిగా ఉంది.',
      bn: 'আমার এখন মাথা ঘুরছে বা ব্যথা হচ্ছে।',
    },
  },
  {
    id: 'ph-11',
    category: 'Meals & Meds',
    text: {
      en: 'Please give this medicine after food.',
      hi: 'कृपया यह दवाई खाना खाने के बाद दें।',
      kn: 'ದಯವಿಟ್ಟು ಈ ಔಷಧಿಯನ್ನು ಊಟದ ನಂತರ ಕೊಡಿ.',
      mr: 'कृपया हे औषध जेवणानंतर द्या.',
      ta: 'இந்த மருந்தை சாப்பிட்ட பிறகு கொடுங்கள்.',
      te: 'దయచేసి ఈ మందును భోజనం తర్వాత ఇవ్వండి.',
      bn: 'দয়া করে এই ওষুধটি খাওয়ার পর দিন।',
    },
  },
  {
    id: 'ph-12',
    category: 'Meals & Meds',
    text: {
      en: 'Do not give any extra medicine without asking me first.',
      hi: 'मुझसे पूछे बिना कोई भी अतिरिक्त दवाई या घरेलू चीज़ न दें।',
      kn: 'ನನ್ನನ್ನು ಕೇಳದೆ ಯಾವುದೇ ಹೆಚ್ಚುವರಿ ಔಷಧಿ ನೀಡಬೇಡಿ.',
      mr: 'मला विचारल्याशिवाय कोणतेही अतिरिक्त औषध देऊ नका.',
      ta: 'என்னைக் கேட்காமல் வேறு எந்த மருந்தையும் கொடுக்க வேண்டாம்.',
      te: 'నన్ను అడగకుండా అదనంగా ఏ మందూ ఇవ్వకండి.',
      bn: 'আমাকে জিজ্ঞেস না করে কোনো বাড়তি ওষুধ দেবেন না।',
    },
  },
  {
    id: 'ph-13',
    category: 'Meals & Meds',
    text: {
      en: 'Please use less oil, less salt, and mild spices.',
      hi: 'कृपया खाने में कम तेल, कम नमक और हल्के मसाले डालें।',
      kn: 'ದಯವಿಟ್ಟು ಕಡಿಮೆ ಎಣ್ಣೆ, ಕಡಿಮೆ ಉಪ್ಪು ಮತ್ತು ಕಡಿಮೆ ಖಾರ ಬಳಸಿ.',
      mr: 'कृपया जेवणात कमी तेल, कमी मीठ आणि हलके मसाले वापरा.',
      ta: 'குறைந்த எண்ணெய், குறைந்த உப்பு மற்றும் குறைந்த காரம் சேர்த்து சமையுங்கள்.',
      te: 'దయచేసి తక్కువ నూనె, తక్కువ ఉప్పు, తక్కువ కారం వేయండి.',
      bn: 'দয়া করে কম তেল, কম নুন আর হালকা মশলা ব্যবহার করুন।',
    },
  },
  {
    id: 'ph-14',
    category: 'Meals & Meds',
    text: {
      en: 'Please wash and boil the feeding bottles thoroughly.',
      hi: 'कृपया दूध की बोतलों को अच्छे से धोकर उबाल लें।',
      kn: 'ದಯವಿಟ್ಟು ಹಾಲಿನ ಬಾಟಲಿಗಳನ್ನು ಚೆನ್ನಾಗಿ ತೊಳೆದು ಕುದಿಸಿ.',
      mr: 'कृपया दुधाच्या बाटल्या स्वच्छ धुऊन नीट उकळून घ्या.',
      ta: 'பால் பாட்டில்களை நன்றாகக் கழுவி கொதிக்க வையுங்கள்.',
      te: 'దయచేసి పాల సీసాలను బాగా కడిగి మరిగించండి.',
      bn: 'দয়া করে দুধের বোতলগুলো ভালো করে ধুয়ে ফুটিয়ে নিন।',
    },
  },
  {
    id: 'ph-15',
    category: 'Urgent',
    text: {
      en: 'Please call me or my family member immediately.',
      hi: 'कृपया तुरंत मुझे या परिवार के सदस्य को फोन करें।',
      kn: 'ದಯವಿಟ್ಟು ತಕ್ಷಣ ನನಗೆ ಅಥವಾ ಕುಟುಂಬದವರಿಗೆ ಕರೆ ಮಾಡಿ.',
      mr: 'कृपया लगेच मला किंवा घरच्यांना फोन करा.',
      ta: 'உடனடியாக எனக்கோ அல்லது குடும்பத்தினருக்கோ அழைக்கவும்.',
      te: 'దయచేసి వెంటనే నాకు లేదా కుటుంబ సభ్యులకు ఫోన్ చేయండి.',
      bn: 'দয়া করে এখনই আমাকে বা পরিবারের কাউকে ফোন করুন।',
    },
  },
  {
    id: 'ph-16',
    category: 'Urgent',
    text: {
      en: 'The body feels warm — please check the temperature.',
      hi: 'शरीर गर्म लग रहा है — कृपया तापमान (बुखार) जांचें।',
      kn: 'ದೇಹ ಬಿಸಿಯಾಗಿದೆ — ದಯವಿಟ್ಟು ಜ್ವರವನ್ನು ಪರಿಶೀಲಿಸಿ.',
      mr: 'अंग गरम लागत आहे — कृपया ताप तपासा.',
      ta: 'உடல் சூடாக உள்ளது — தயவுசெய்து காய்ச்சல் உள்ளதா எனப் பாருங்கள்.',
      te: 'శరీరం వేడిగా ఉంది — దయచేసి ఉష్ణోగ్రత చూడండి.',
      bn: 'শরীর গরম লাগছে — দয়া করে জ্বর মেপে দেখুন।',
    },
  },
  {
    id: 'ph-17',
    category: 'Urgent',
    text: {
      en: 'This is an emergency. Please call the doctor or ambulance 108.',
      hi: 'यह आपात स्थिति है। कृपया डॉक्टर या एम्बुलेंस 108 को बुलाएं।',
      kn: 'ಇದು ತುರ್ತು ಪರಿಸ್ಥಿತಿ. ದಯವಿಟ್ಟು ವೈದ್ಯರಿಗೆ ಅಥವಾ 108 ಆಂಬ್ಯುಲೆನ್ಸ್‌ಗೆ ಕರೆ ಮಾಡಿ.',
      mr: 'ही आणीबाणीची परिस्थिती आहे. कृपया डॉक्टर किंवा १०८ रुग्णवाहिकेला बोलवा.',
      ta: 'இது அவசர நிலை. உடனே மருத்துவர் அல்லது 108 ஆம்புலன்ஸை அழையுங்கள்.',
      te: 'ఇది అత్యవసర పరిస్థితి. దయచేసి డాక్టర్‌కు లేదా 108 అంబులెన్స్‌కు కాల్ చేయండి.',
      bn: 'এটি জরুরি অবস্থা। দয়া করে ডাক্তার বা ১০৮ অ্যাম্বুলেন্সে কল করুন।',
    },
  },
  {
    id: 'ph-18',
    category: 'Urgent',
    text: {
      en: 'Please do not open the front door to strangers.',
      hi: 'कृपया किसी अनजान व्यक्ति के लिए मुख्य दरवाजा न खोलें।',
      kn: 'ದಯವಿಟ್ಟು ಅಪರಿಚಿತರಿಗೆ ಮುಖ್ಯ ಬಾಗಿಲು ತೆರೆಯಬೇಡಿ.',
      mr: 'कृपया अनोळखी व्यक्तींसाठी मुख्य दरवाजा उघडू नका.',
      ta: 'அறிமுகமில்லாதவர்களுக்கு முன்பக்கக் கதவைத் திறக்க வேண்டாம்.',
      te: 'దయచేసి అపరిచితులకు ముందు తలుపు తీయకండి.',
      bn: 'দয়া করে অপরিচিত কারও জন্য সদর দরজা খুলবেন না।',
    },
  },
];

/* ── 6. Food Analyzer Details ── */

export interface FoodSafetyEntry {
  name: string;
  category: 'Fruits & Veg' | 'Dairy & Eggs' | 'Proteins' | 'Drinks' | 'Spices & Herbs' | 'Snacks';
  status: 'Safe' | 'Caution' | 'Avoid';
  breastfeeding: string;
  reason: string;
}

export const FOOD_SAFETY_DB: FoodSafetyEntry[] = [
  { name: 'Ripe Papaya (fully orange)', category: 'Fruits & Veg', status: 'Safe', breastfeeding: 'Safe', reason: 'Rich in vitamins A & C. Only unripe/semi-ripe green papaya contains latex.' },
  { name: 'Unripe / Green Papaya', category: 'Fruits & Veg', status: 'Avoid', breastfeeding: 'Caution', reason: 'Contains latex (papain) which can trigger uterine contractions.' },
  { name: 'Pineapple', category: 'Fruits & Veg', status: 'Caution', breastfeeding: 'Safe', reason: 'Normal servings are fine; very large amounts may cause acidity or heartburn.' },
  { name: 'Mango (ripe)', category: 'Fruits & Veg', status: 'Safe', breastfeeding: 'Safe', reason: 'Great source of vitamin C and folate; watch portion size if managing GDM.' },
  { name: 'Pomegranate', category: 'Fruits & Veg', status: 'Safe', breastfeeding: 'Safe', reason: 'Supports hydration, fiber, and vitamin C for iron absorption.' },
  { name: 'Amla (Indian Gooseberry)', category: 'Fruits & Veg', status: 'Safe', breastfeeding: 'Safe', reason: 'Very high vitamin C; boosts immunity and helps absorb plant iron.' },
  { name: 'Raw Sprouts (moong/alfalfa)', category: 'Fruits & Veg', status: 'Avoid', breastfeeding: 'Caution', reason: 'Risk of E. coli or Salmonella. Always steam or stir-fry thoroughly before eating.' },
  { name: 'Spinach & Methi (cooked)', category: 'Fruits & Veg', status: 'Safe', breastfeeding: 'Safe', reason: 'Packed with folate, iron, and fiber. Wash leaves well to remove soil.' },
  { name: 'Dates (Khajoor)', category: 'Fruits & Veg', status: 'Safe', breastfeeding: 'Safe', reason: 'Natural fiber and iron; limit quantity in gestational diabetes.' },
  { name: 'Pasteurized Milk & Curd', category: 'Dairy & Eggs', status: 'Safe', breastfeeding: 'Safe', reason: 'Essential calcium, protein, and gut-friendly probiotics.' },
  { name: 'Paneer (fresh, pasteurized)', category: 'Dairy & Eggs', status: 'Safe', breastfeeding: 'Safe', reason: 'High-protein vegetarian staple; avoid stale or unpasteurized street paneer.' },
  { name: 'Raw / Unpasteurized Milk', category: 'Dairy & Eggs', status: 'Avoid', breastfeeding: 'Avoid', reason: 'High risk of Listeria infection; always boil thoroughly before use.' },
  { name: 'Soft Unpasteurized Cheese (Brie/Feta)', category: 'Dairy & Eggs', status: 'Avoid', breastfeeding: 'Safe', reason: 'Listeria risk unless explicitly labeled pasteurized or cooked steaming hot.' },
  { name: 'Well-Cooked Eggs', category: 'Dairy & Eggs', status: 'Safe', breastfeeding: 'Safe', reason: 'Top source of choline for baby’s brain development; ensure firm yolk.' },
  { name: 'Runny / Raw Eggs & Fresh Mayo', category: 'Dairy & Eggs', status: 'Avoid', breastfeeding: 'Caution', reason: 'Salmonella risk. Stick to commercial pasteurized mayonnaise.' },
  { name: 'Dal, Rajma & Chickpeas', category: 'Proteins', status: 'Safe', breastfeeding: 'Safe', reason: 'Excellent folate, protein, and fiber; soak well to reduce bloating.' },
  { name: 'Well-Cooked Chicken / Mutton', category: 'Proteins', status: 'Safe', breastfeeding: 'Safe', reason: 'Rich in bioavailable heme iron and B12; cook until no pink remains.' },
  { name: 'Salmon / Sardines / Rohu (cooked)', category: 'Proteins', status: 'Safe', breastfeeding: 'Safe', reason: 'Low-mercury omega-3 rich fish; enjoy 2 servings/week.' },
  { name: 'King Mackerel / Swordfish / Shark', category: 'Proteins', status: 'Avoid', breastfeeding: 'Avoid', reason: 'High mercury levels can affect developing nervous system.' },
  { name: 'Sushi (raw fish)', category: 'Proteins', status: 'Avoid', breastfeeding: 'Caution', reason: 'Parasite and bacterial risk; cooked or vegetarian sushi is safe.' },
  { name: 'Liver / Organ Meats', category: 'Proteins', status: 'Avoid', breastfeeding: 'Safe (moderate)', reason: 'Very high preformed vitamin A (retinol), which should be avoided in pregnancy.' },
  { name: 'Masala Chai / Filter Coffee', category: 'Drinks', status: 'Caution', breastfeeding: 'Caution', reason: 'Keep total caffeine under 200 mg/day (~2 cups chai or 1–1.5 cups coffee).' },
  { name: 'Green Tea', category: 'Drinks', status: 'Caution', breastfeeding: 'Safe (1–2 cups)', reason: 'Contains caffeine and can reduce folic acid absorption if drunk right with meals.' },
  { name: 'Coconut Water', category: 'Drinks', status: 'Safe', breastfeeding: 'Safe', reason: 'Natural electrolytes and gentle relief for morning sickness or dehydration.' },
  { name: 'Alcohol (any amount)', category: 'Drinks', status: 'Avoid', breastfeeding: 'Avoid / Limit', reason: 'No known safe amount during pregnancy.' },
  { name: 'Unpasteurized Street Juices', category: 'Drinks', status: 'Avoid', breastfeeding: 'Caution', reason: 'May carry foodborne bacteria; prefer fresh homemade washed fruit juices.' },
  { name: 'Saffron (Kesar)', category: 'Spices & Herbs', status: 'Safe', breastfeeding: 'Safe', reason: '2–3 strands in milk are safe; avoid large medicinal doses.' },
  { name: 'Ginger (Adrak)', category: 'Spices & Herbs', status: 'Safe', breastfeeding: 'Safe', reason: 'Well-studied for easing mild pregnancy nausea in culinary amounts.' },
  { name: 'Sesame Seeds (Til) & Fenugreek', category: 'Spices & Herbs', status: 'Caution', breastfeeding: 'Safe (galactagogue)', reason: 'Normal cooking pinches are safe; avoid large medicinal supplements during pregnancy.' },
  { name: 'Aloe Vera Juice / Ashwagandha', category: 'Spices & Herbs', status: 'Avoid', breastfeeding: 'Caution', reason: 'Insufficient safety data; may stimulate contractions. Confirm herbs with your OB.' },
  { name: 'Soaked Almonds & Walnuts', category: 'Snacks', status: 'Safe', breastfeeding: 'Safe', reason: 'Healthy fats, omega-3 (walnuts), vitamin E, and magnesium.' },
  { name: 'Dark Chocolate (70%+)', category: 'Snacks', status: 'Caution', breastfeeding: 'Safe (moderate)', reason: 'Provides magnesium and antioxidants; count its caffeine toward the 200 mg limit.' },
];

export const CAFFEINE_ITEMS: Array<{ id: string; name: string; serving: string; mg: number }> = [
  { id: 'cf-1', name: 'Masala Chai', serving: '1 cup (180 ml)', mg: 45 },
  { id: 'cf-2', name: 'South Indian Filter Coffee', serving: '1 cup (150 ml)', mg: 95 },
  { id: 'cf-3', name: 'Instant Coffee (1 tsp)', serving: '1 mug', mg: 65 },
  { id: 'cf-4', name: 'Brewed / Drip Coffee', serving: '1 cup (240 ml)', mg: 110 },
  { id: 'cf-5', name: 'Espresso Shot', serving: '1 single shot', mg: 63 },
  { id: 'cf-6', name: 'Green Tea', serving: '1 cup', mg: 30 },
  { id: 'cf-7', name: 'Matcha Latte', serving: '1 cup', mg: 70 },
  { id: 'cf-8', name: 'Dark Chocolate (70%)', serving: '30 g (~3 squares)', mg: 22 },
  { id: 'cf-9', name: 'Cola / Cold Drink', serving: '1 can (330 ml)', mg: 34 },
  { id: 'cf-10', name: 'Energy Drink', serving: '1 can (250 ml)', mg: 80 },
];

export interface MealPlan {
  stage: 'Pregnancy' | 'Menstrual' | 'PCOS' | 'Lactation';
  focus: string;
  meals: Array<{ time: string; slot: string; dish: string; note: string }>;
  ingredients: string[];
}

export const SAMPLE_MEAL_PLANS: MealPlan[] = [
  {
    stage: 'Pregnancy',
    focus: 'Folate, iron, calcium, choline & steady energy',
    meals: [
      { time: '8:00 AM', slot: 'Breakfast', dish: '2 Moong dal chillas with mint chutney + 1 glass warm milk', note: 'High protein + calcium' },
      { time: '11:00 AM', slot: 'Mid-morning', dish: '1 orange or guava + 5 soaked almonds & 2 walnuts', note: 'Vitamin C + omega-3' },
      { time: '1:30 PM', slot: 'Lunch', dish: 'Palak dal, 2 whole-wheat rotis, curd bowl & cucumber salad', note: 'Folate, iron & probiotics' },
      { time: '5:00 PM', slot: 'Snack', dish: 'Roasted makhana + 1 boiled egg (or grilled paneer cubes)', note: 'Choline & satiety' },
      { time: '8:00 PM', slot: 'Dinner', dish: 'Vegetable khichdi with ghee + lightly sautéed bhindi', note: 'Easy to digest, reduces reflux' },
    ],
    ingredients: ['Yellow moong dal', 'Fresh spinach (palak)', 'Whole-wheat flour', 'Pasteurized milk & curd', 'Paneer or eggs', 'Oranges / guava', 'Almonds & walnuts', 'Makhana (fox nuts)'],
  },
  {
    stage: 'Menstrual',
    focus: 'Replenish iron, calm cramps with magnesium & warmth',
    meals: [
      { time: '8:30 AM', slot: 'Breakfast', dish: 'Warm oats porridge with banana, pumpkin seeds & cinnamon', note: 'Magnesium + gentle fiber' },
      { time: '11:30 AM', slot: 'Mid-morning', dish: 'Pomegranate bowl + warm ginger-lemon herbal tea', note: 'Anti-inflammatory' },
      { time: '1:30 PM', slot: 'Lunch', dish: 'Rajma curry, steamed rice, beetroot-carrot salad with lemon', note: 'Iron + vitamin C pairing' },
      { time: '5:00 PM', slot: 'Snack', dish: 'Roasted chana + 2 squares dark chocolate', note: 'Curbs cravings & boosts iron' },
      { time: '8:00 PM', slot: 'Dinner', dish: 'Methi paratha (2) with warm dal soup & sautéed greens', note: 'Comforting & mineral-rich' },
    ],
    ingredients: ['Rolled oats', 'Bananas', 'Pumpkin seeds', 'Pomegranate', 'Fresh ginger', 'Rajma (kidney beans)', 'Beetroot & carrots', 'Fresh methi leaves', 'Dark chocolate (70%)'],
  },
  {
    stage: 'PCOS',
    focus: 'Low-GI balance, protein first, fiber & anti-inflammatory fats',
    meals: [
      { time: '8:30 AM', slot: 'Breakfast', dish: 'Besan-veggie omelette (or 2-egg scramble) + 1 tbsp flaxseed', note: 'Steadies morning insulin' },
      { time: '11:30 AM', slot: 'Mid-morning', dish: '1 small apple + 1 tbsp unsweetened peanut butter', note: 'Fiber + healthy fat' },
      { time: '1:30 PM', slot: 'Lunch', dish: 'Jowar/ragi roti (2), grilled paneer/chicken bhurji & big kachumber', note: 'Slow-release millet carbs' },
      { time: '5:00 PM', slot: 'Snack', dish: 'Steamed sprouts chaat with lemon & roasted cumin + spearmint tea', note: 'Spearmint supports androgen balance' },
      { time: '7:45 PM', slot: 'Dinner', dish: 'Stir-fried tofu/chickpeas with broccoli, bell peppers & quinoa', note: 'High fiber, light evening load' },
    ],
    ingredients: ['Besan (gram flour)', 'Ground flaxseed', 'Jowar or ragi flour', 'Paneer / tofu / chicken', 'Moong sprouts', 'Spearmint tea', 'Broccoli & bell peppers', 'Unsweetened peanut butter'],
  },
  {
    stage: 'Lactation',
    focus: 'Extra hydration, +450 kcal nourishment, calcium & protein',
    meals: [
      { time: '8:00 AM', slot: 'Breakfast', dish: 'Ragi malt with milk + vegetable upma topped with peanuts', note: 'Calcium-dense galactagogue' },
      { time: '11:00 AM', slot: 'Mid-morning', dish: '1 oats-gond-date ladoo + coconut water', note: 'Quick one-handed nursing fuel' },
      { time: '1:30 PM', slot: 'Lunch', dish: 'Masoor dal with garlic tadka, rice/roti, methi sabzi & buttermilk', note: 'Traditional iron + hydration' },
      { time: '5:00 PM', slot: 'Snack', dish: 'Warm suji/dalia kheer or sprouts & roasted sesame chikki', note: 'Steady energy between feeds' },
      { time: '8:00 PM', slot: 'Dinner', dish: 'Chicken/paneer stew with soft rotis + warm turmeric milk at bed', note: 'Tissue recovery & rest' },
    ],
    ingredients: ['Ragi flour', 'Dates & sesame seeds', 'Coconut water', 'Masoor dal', 'Garlic', 'Fresh methi leaves', 'Buttermilk / curd', 'Dalia (broken wheat)'],
  },
];

export const IRON_PAIRINGS_SWAPS: Array<{ pair: string; benefit: string; kind: 'Boost' | 'Block' | 'Swap' }> = [
  { kind: 'Boost', pair: 'Palak / Dal + Lemon Juice or Amla', benefit: 'Vitamin C can boost plant (non-heme) iron absorption by up to 3–4×.' },
  { kind: 'Boost', pair: 'Poha + Peanuts + Fresh Squeeze of Lime', benefit: 'Flattened rice is rich in iron; lime unlocks it while peanuts add protein.' },
  { kind: 'Boost', pair: 'Turmeric + Pinch of Black Pepper', benefit: 'Piperine improves curcumin absorption for calmer inflammation.' },
  { kind: 'Block', pair: 'Chai / Coffee right after meals', benefit: 'Tannins and polyphenols reduce iron absorption—leave a 45–60 min gap.' },
  { kind: 'Block', pair: 'Iron pill + Calcium pill or Milk together', benefit: 'They compete for absorption. Take iron with water/citrus and calcium at another meal.' },
  { kind: 'Swap', pair: 'White rice → Hand-pounded brown rice, millets, or quinoa', benefit: 'More fiber, B-vitamins, and gentler blood-sugar curves.' },
  { kind: 'Swap', pair: 'Sugary biscuits → Roasted makhana, chana, or dates with nuts', benefit: 'Sustained energy without the 4 PM crash.' },
  { kind: 'Swap', pair: 'Packaged juice → Whole fruit + water', benefit: 'Keeps fiber intact to ease constipation and manage glucose.' },
];

export const CRAVING_DECODER: Array<{ craving: string; possibleSignal: string; smarterPick: string; warning?: boolean }> = [
  { craving: 'Chocolate', possibleSignal: 'Often linked to low magnesium, pre-period serotonin dip, or simple stress/fatigue.', smarterPick: '2 squares of 70%+ dark chocolate, pumpkin seeds, or banana with peanut butter.' },
  { craving: 'Sweets & Bakery', possibleSignal: 'Blood-sugar dip from skipped meals, too little protein/fiber, or poor sleep.', smarterPick: '2 dates stuffed with almond butter, curd with berries/apple & cinnamon, or warm ragi malt.' },
  { craving: 'Salty / Crunchy Chips', possibleSignal: 'Mild dehydration, low electrolytes, or stress tension.', smarterPick: 'Lemon-salt water first, then roasted chana, spiced makhana, or salted nuts.' },
  { craving: 'Fried / Heavy Carbs', possibleSignal: 'Fatigue, low omega-3 / healthy fats, or comfort-seeking in the luteal phase.', smarterPick: 'Avocado/paneer toast, warm dal-khichdi with 1 tsp ghee, or air-fried sweet potato wedges.' },
  { craving: 'Ice, Chalk, Clay or Soap (Pica)', possibleSignal: 'Classic sign of iron-deficiency anemia or zinc deficiency—very common in pregnancy.', smarterPick: 'Do not eat non-food items. Ask your doctor for a quick CBC & ferritin blood test.', warning: true },
];

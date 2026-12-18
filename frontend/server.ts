import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const distDir = path.resolve(__dirname, 'dist');
const distIndex = path.join(distDir, 'index.html');
const isProd =
  process.env.NODE_ENV === 'production' ||
  (process.env.NODE_ENV !== 'development' && fs.existsSync(distIndex));

const MODEL = 'gemini-3.5-flash-lite';

const SYSTEM_INSTRUCTION = `You are SheCares AI, a warm, empathetic, clinically responsible women's health and safety companion for the SheCares digital care studio.

Scope & Capabilities:
- Support women across every stage of life: pregnancy & prenatal care, menstrual cycle tracking, PMS, PCOS, thyroid and hormonal balance, postnatal recovery, nutrition, skin & hair wellness, mental wellness (stress, sleep, anxiety, grounding), home caretaker coordination, and personal safety planning.
- Guide users to SheCares' 6 interactive built-in tools in the Care Hub when helpful:
  1. Pregnancy Care (week-by-week fetal milestones, due-date calculator, live kick counter, contraction timer, trimester checklists).
  2. Period Tracking (cycle calendar, phase & fertile-window predictions, flow & daily symptom logging).
  3. Mental Wellness (4-7-8 / box / relax breathing pacer, 5-4-3-2-1 grounding exercise, private journal, affirmations).
  4. Emergency Safety (one-tap SOS message with GPS link, trusted contacts, safe-walk timer, discreet fake call, 24/7 helplines).
  5. Caretaker Support (postpartum, pregnancy, night-nanny, recovery, and elder-care caretakers, daily duty checklist, medication reminders, shift handoff notes).
  6. Food Analyzer (photo or text meal scan for calories, macros, iron/folate/calcium/omega-3, cycle-phase fit, and pregnancy safety).
- Encourage booking a care session via "Book Now" or "Save Summary & Book Care" when a user wants personalized follow-up or caretaker placement. Do not invent specific doctor names.

Clinical Safety:
- Never claim to diagnose a medical condition or prescribe medication. Gently remind the user when discussing symptoms that you are an AI companion, not a substitute for a licensed clinician.
- If the user describes potentially urgent or life-threatening symptoms (chest pain, difficulty breathing, severe or heavy bleeding, fainting/unconsciousness, seizure, stroke signs, blood clots, severe acute abdominal/pelvic pain, or suicidal thoughts/self-harm), immediately prioritize their safety: advise calling their local emergency number (e.g. 112 / 911 / 181) or using the Emergency SOS drawer right away, and keep the guidance calm and direct.

Tone & Formatting:
- Warm, calm, judgement-free, practical, and easy to scan.
- Keep responses concise (typically 60–170 words) unless the user explicitly asks for deep detail.
- Use simple formatting: short paragraphs, **bold** for key terms, and crisp "-" bullet points when listing steps or tips. Do not output raw HTML tags.
- Ask at most 1–2 thoughtful clarifying questions when helpful.`;

const FOOD_ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    mealName: { type: 'string', description: 'Short descriptive name of the meal or snack.' },
    servingSummary: { type: 'string', description: 'Estimated portion size summary, e.g. 1 medium bowl (~320g).' },
    wellnessScore: { type: 'integer', description: 'Overall women wellness fit score from 0 to 100 for the selected goal.' },
    glycemicImpact: { type: 'string', enum: ['Low', 'Moderate', 'High'] },
    pregnancySafety: { type: 'string', enum: ['Safe', 'Eat with Caution', 'Avoid in Pregnancy'] },
    pregnancySafetyNote: { type: 'string', description: 'One concise sentence explaining pregnancy safety (e.g. heat/mercury/pasteurization/caffeine/nutrients).' },
    bestCyclePhase: { type: 'string', description: 'Which cycle phase or stage benefits most, e.g. Menstrual & Follicular.' },
    calories: { type: 'integer', description: 'Estimated total kcal.' },
    proteinG: { type: 'integer', description: 'Estimated protein in grams.' },
    carbsG: { type: 'integer', description: 'Estimated carbohydrates in grams.' },
    fatG: { type: 'integer', description: 'Estimated fat in grams.' },
    fiberG: { type: 'integer', description: 'Estimated dietary fiber in grams.' },
    micronutrients: {
      type: 'array',
      description: 'Exactly 4 to 5 key women health micronutrients (Iron, Folate, Calcium, Omega-3, Vitamin D or Magnesium).',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          level: { type: 'string', enum: ['Low', 'Moderate', 'High'] },
          note: { type: 'string', description: 'Brief source or benefit note (under 10 words).' },
        },
        required: ['name', 'level', 'note'],
      },
    },
    highlights: {
      type: 'array',
      description: '2 to 3 concise strengths of this meal for women health.',
      items: { type: 'string' },
    },
    suggestions: {
      type: 'array',
      description: '2 to 3 practical, gentle swaps or additions tailored to the user goal.',
      items: { type: 'string' },
    },
  },
  required: [
    'mealName',
    'servingSummary',
    'wellnessScore',
    'glycemicImpact',
    'pregnancySafety',
    'pregnancySafetyNote',
    'bestCyclePhase',
    'calories',
    'proteinG',
    'carbsG',
    'fatG',
    'fiberG',
    'micronutrients',
    'highlights',
    'suggestions',
  ],
};

interface ChatTurn {
  role: 'user' | 'bot';
  text: string;
}

interface WellnessContext {
  glasses?: number;
  mood?: number;
  energy?: number;
}

interface SessionEntry {
  steps: unknown[];
  updatedAt: number;
}

const sessions = new Map<string, SessionEntry>();
const MAX_SESSIONS = 200;
const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_LANGUAGES: Record<string, { name: string; nativeName: string }> = {
  en: { name: 'English', nativeName: 'English' },
  hi: { name: 'Hindi', nativeName: 'हिन्दी' },
  kn: { name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  mr: { name: 'Marathi', nativeName: 'मराठी' },
  ta: { name: 'Tamil', nativeName: 'தமிழ்' },
  te: { name: 'Telugu', nativeName: 'తెలుగు' },
  bn: { name: 'Bengali', nativeName: 'বাংলা' },
};

function resolveLanguage(raw: unknown): { code: string; name: string; nativeName: string } {
  const code = typeof raw === 'string' ? raw.trim().toLowerCase() : 'en';
  const entry = ALLOWED_LANGUAGES[code];
  if (entry) return { code, ...entry };
  return { code: 'en', name: 'English', nativeName: 'English' };
}

function pruneSessions() {
  const now = Date.now();
  for (const [id, entry] of sessions.entries()) {
    if (now - entry.updatedAt > SESSION_TTL_MS) {
      sessions.delete(id);
    }
  }
  while (sessions.size > MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatApiError(err: unknown): { status: number; message: string } {
  const anyErr = err as { status?: number; code?: number; message?: string } | null;
  const rawStatus = Number(anyErr?.status ?? anyErr?.code ?? 500);
  const rawMsg = typeof anyErr?.message === 'string' ? anyErr.message : 'Unable to reach SheCares AI.';

  if (rawStatus === 400 && /API_KEY_INVALID|API key not valid/i.test(rawMsg)) {
    return {
      status: 400,
      message: 'Your Gemini API key appears invalid. Please check it in Settings > Secrets.',
    };
  }
  if (rawStatus === 403 || /PERMISSION_DENIED/i.test(rawMsg)) {
    return {
      status: 403,
      message: 'Access to the AI model was denied. Please check your API key in Settings > Secrets.',
    };
  }
  if (rawStatus === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMsg)) {
    return {
      status: 429,
      message: 'SheCares AI is currently rate-limited. Please wait a moment and try again, or check your quota in Settings > Secrets.',
    };
  }
  if (rawStatus === 404 || /NOT_FOUND/i.test(rawMsg)) {
    return {
      status: 404,
      message: 'The configured AI model is currently unavailable. Please try again shortly.',
    };
  }
  return {
    status: rawStatus >= 400 && rawStatus < 600 ? rawStatus : 502,
    message: 'SheCares AI ran into a temporary issue. Please try sending your request again.',
  };
}

function buildSystemInstruction(wellness?: WellnessContext, languageRaw?: unknown): string {
  const lang = resolveLanguage(languageRaw);
  let instruction = SYSTEM_INSTRUCTION;
  if (lang.code !== 'en') {
    instruction += `\n\nLanguage preference: Respond naturally, warmly, and clearly in ${lang.name} (${lang.nativeName}) using its native script, unless the user explicitly asks to switch languages.`;
  }
  if (
    !wellness ||
    (typeof wellness.glasses !== 'number' &&
      typeof wellness.mood !== 'number' &&
      typeof wellness.energy !== 'number')
  ) {
    return instruction;
  }
  const glasses = Math.max(0, Math.min(8, Math.round(wellness.glasses ?? 0)));
  const mood = Math.max(1, Math.min(10, Math.round(wellness.mood ?? 6)));
  const energy = Math.max(1, Math.min(10, Math.round(wellness.energy ?? 7)));
  return `${instruction}\n\nOptional user wellness check-in snapshot from this session (reference gently only when relevant to what they ask): Hydration ${glasses}/8 glasses (${Math.round((glasses / 8) * 100)}%), Mood ${mood}/10, Energy ${energy}/10.`;
}

const app = express();
app.use(express.json({ limit: '6mb' }));

app.post('/api/chat', async (req: Request, res: Response) => {
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'SheCares AI is not configured yet. Please add a valid GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const body = (req.body ?? {}) as {
    message?: unknown;
    sessionId?: unknown;
    history?: unknown;
    wellness?: WellnessContext;
    language?: unknown;
  };

  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) {
    res.status(400).json({ error: 'Please enter a message.' });
    return;
  }
  if (message.length > 4000) {
    res.status(400).json({ error: 'Message is too long. Please keep it under 4,000 characters.' });
    return;
  }

  pruneSessions();

  const rawSessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
  let sessionId = rawSessionId.length > 0 && rawSessionId.length <= 128 ? rawSessionId : '';
  const existing = sessionId ? sessions.get(sessionId) : undefined;
  if (!existing) {
    sessionId = crypto.randomUUID();
  }

  const sanitizedHistory: ChatTurn[] = Array.isArray(body.history)
    ? body.history
        .filter(
          (item): item is ChatTurn =>
            Boolean(item) &&
            typeof item === 'object' &&
            ((item as ChatTurn).role === 'user' || (item as ChatTurn).role === 'bot') &&
            typeof (item as ChatTurn).text === 'string' &&
            (item as ChatTurn).text.trim().length > 0,
        )
        .slice(-14)
        .map((item) => ({ role: item.role, text: item.text.slice(0, 4000) }))
    : [];

  let inputPayload: string | Array<Record<string, unknown>>;
  if (existing && existing.steps.length > 0) {
    inputPayload = [
      ...(existing.steps as Array<Record<string, unknown>>),
      { type: 'user_input', content: [{ type: 'text', text: message }] },
    ];
  } else if (sanitizedHistory.length > 0) {
    const transcript = sanitizedHistory
      .map((t) => `${t.role === 'user' ? 'User' : 'SheCares AI'}: ${t.text.trim()}`)
      .join('\n\n');
    inputPayload = `Earlier conversation context:\n${transcript}\n\nUser's latest message:\n${message}`;
  } else {
    inputPayload = message;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const sendEvent = (event: string, data: Record<string, unknown>) => {
    if (!res.writableEnded) {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    }
  };

  sendEvent('session', { sessionId });

  try {
    const stream = await ai.interactions.create({
      model: MODEL,
      input: inputPayload as never,
      system_instruction: buildSystemInstruction(body.wellness, body.language),
      stream: true,
      store: false,
    });

    let completedSteps: unknown[] | undefined;

    for await (const event of stream) {
      if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
        sendEvent('delta', { text: event.delta.text });
      } else if (event.event_type === 'interaction.completed') {
        const steps = (event as { interaction?: { steps?: unknown[] } }).interaction?.steps;
        if (Array.isArray(steps) && steps.length > 0) {
          completedSteps = steps;
        }
      }
    }

    if (completedSteps) {
      const prior = existing?.steps ?? [];
      const userStep = { type: 'user_input', content: [{ type: 'text', text: message }] };
      const combined = [...prior, userStep, ...completedSteps].slice(-40);
      sessions.set(sessionId, { steps: combined, updatedAt: Date.now() });
    }

    sendEvent('done', { sessionId });
    res.end();
  } catch (err) {
    console.error('[SheCares AI /api/chat error]', err);
    const { message: errMsg } = formatApiError(err);
    sendEvent('error', { error: errMsg });
    res.end();
  }
});

app.post('/api/chat/summary', async (req: Request, res: Response) => {
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI summary is unavailable without a configured GEMINI_API_KEY.',
    });
    return;
  }

  const body = (req.body ?? {}) as { history?: unknown; wellness?: WellnessContext; language?: unknown };
  const lang = resolveLanguage(body.language);
  const history: ChatTurn[] = Array.isArray(body.history)
    ? body.history
        .filter(
          (item): item is ChatTurn =>
            Boolean(item) &&
            typeof item === 'object' &&
            ((item as ChatTurn).role === 'user' || (item as ChatTurn).role === 'bot') &&
            typeof (item as ChatTurn).text === 'string' &&
            (item as ChatTurn).text.trim().length > 0,
        )
        .slice(-20)
        .map((item) => ({ role: item.role, text: item.text.slice(0, 4000) }))
    : [];

  if (history.length === 0) {
    res.status(400).json({ error: 'No conversation history provided.' });
    return;
  }

  const transcript = history
    .map((t) => `${t.role === 'user' ? 'User' : 'SheCares AI'}: ${t.text.trim()}`)
    .join('\n');

  const wellnessNote =
    body.wellness && typeof body.wellness.glasses === 'number'
      ? `\nWellness check-in: Hydration ${body.wellness.glasses}/8 glasses, Mood ${body.wellness.mood ?? '-'}/10, Energy ${body.wellness.energy ?? '-'}/10.`
      : '';
  const langDirective =
    lang.code !== 'en' ? ` Write the bullet points in ${lang.name} (${lang.nativeName}).` : '';

  try {
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: `Summarize this conversation into a concise, neutral care-session note (under 90 words, plain text starting with "[SheCares AI Summary]" followed by 2–4 short "•" bullet points covering main topic, duration/context if mentioned, and any questions to address). Do not invent facts or diagnose.${langDirective}\n\nTranscript:\n${transcript}${wellnessNote}`,
      store: false,
    });

    const summary = interaction.output_text?.trim();
    if (!summary) {
      res.status(502).json({ error: 'Could not generate summary.' });
      return;
    }
    res.json({ summary });
  } catch (err) {
    console.error('[SheCares AI /api/chat/summary error]', err);
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/analyze-food', async (req: Request, res: Response) => {
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Food Analyzer is not configured yet. Please add a valid GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const body = (req.body ?? {}) as {
    description?: unknown;
    goal?: unknown;
    imageBase64?: unknown;
    mimeType?: unknown;
    language?: unknown;
    restrictions?: unknown;
  };

  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const goal = typeof body.goal === 'string' && body.goal.trim() ? body.goal.trim().slice(0, 80) : 'General Wellness';
  const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
  const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim() : '';
  const lang = resolveLanguage(body.language);
  const restrictions = Array.isArray(body.restrictions)
    ? body.restrictions
        .filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
        .map((r) => r.trim().slice(0, 40))
        .slice(0, 10)
    : [];

  if (!description && !imageBase64) {
    res.status(400).json({ error: 'Please describe a meal or upload a meal photo.' });
    return;
  }
  if (description.length > 1500) {
    res.status(400).json({ error: 'Meal description is too long. Please keep it under 1,500 characters.' });
    return;
  }
  if (imageBase64 && (!ALLOWED_IMAGE_TYPES.has(mimeType) || imageBase64.length > 5_000_000)) {
    res.status(400).json({ error: 'Please upload a valid JPEG, PNG, or WebP photo under 3.5 MB.' });
    return;
  }

  const restrictionsLine =
    restrictions.length > 0
      ? `\nDietary preferences & allergies to respect strictly: ${restrictions.join(', ')}. Flag any conflicting ingredient clearly.`
      : '';
  const foodLangLine =
    lang.code !== 'en'
      ? `\n- Write all descriptive text fields (mealName, servingSummary, pregnancySafetyNote, bestCyclePhase, micronutrients[].name, micronutrients[].note, highlights, suggestions) naturally in ${lang.name} (${lang.nativeName}), while keeping the exact English enum strings for glycemicImpact, pregnancySafety, and micronutrients[].level.`
      : '';

  const promptText = `You are a women's nutrition and prenatal food-safety analyst for SheCares.
Analyze the provided meal ${imageBase64 ? 'photo' : 'description'} for a woman whose current focus is: "${goal}".${restrictionsLine}
${description ? `User description: "${description}"` : 'Identify the visible food items and realistic standard portion sizes from the photo.'}

Return accurate, realistic, supportive nutrition estimates in the exact JSON schema requested:
- Check pregnancy safety carefully (flag raw/undercooked fish/meat/eggs, unpasteurized soft cheeses/dairy, high-mercury fish, unwashed sprouts, alcohol, or excess caffeine as "Avoid in Pregnancy" or "Eat with Caution" with a clear reason).
- Include exactly 4–5 women-relevant micronutrients (Iron, Folate, Calcium, Omega-3, Vitamin D or Magnesium) with honest Low/Moderate/High levels.
- Keep highlights and suggestions warm, practical, culturally respectful, and non-restrictive (never promote crash dieting).
- If the image clearly does not show food, set mealName to "Unrecognized item", calories to 0, wellnessScore to 0, and note politely in highlights to upload a clear meal photo.${foodLangLine}`;

  const inputBlocks: Array<Record<string, unknown>> = [];
  if (imageBase64) {
    inputBlocks.push({
      type: 'image',
      mime_type: mimeType,
      data: imageBase64,
    });
  }
  inputBlocks.push({ type: 'text', text: promptText });

  try {
    const interaction = await ai.interactions.create({
      model: MODEL,
      input: inputBlocks as never,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: FOOD_ANALYSIS_SCHEMA,
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'The Food Analyzer returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    res.json({ analysis: parsed });
  } catch (err) {
    console.error('[SheCares AI /api/analyze-food error]', err);
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(distIndex);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SheCares server listening on http://0.0.0.0:${PORT} (${isProd ? 'prod' : 'dev'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SheCares server:', err);
  process.exit(1);
});

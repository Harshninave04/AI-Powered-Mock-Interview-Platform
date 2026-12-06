import 'server-only';
import { GoogleGenAI, Modality } from '@google/genai';
import { INTERVIEWER, liveTools } from './live-shared';

let client;
function getClient() {
  if (!client) {
    const apiKey = process.env.GEMINI_API_KEY ?? process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY is not set');
    client = new GoogleGenAI({ apiKey });
  }
  return client;
}

let cachedModel;

/** Ranks model names: dedicated live/native-audio models first, then newest version. */
export function scoreLiveModel(name) {
  const version = parseFloat(name.match(/(\d+(?:\.\d+)?)/)?.[1] ?? '0');
  return (/live|native-audio/.test(name) ? 1000 : 0) + version * 10 + (/flash/.test(name) ? 1 : 0) - (/exp/.test(name) ? 5 : 0);
}

/**
 * Picks the Live (real-time audio) model. Live model names change often, so
 * unless GEMINI_LIVE_MODEL is set we ask the API which models support
 * `bidiGenerateContent` and prefer the newest native-audio/live model.
 */
export async function resolveLiveModel() {
  if (process.env.GEMINI_LIVE_MODEL) return process.env.GEMINI_LIVE_MODEL.replace(/^models\//, '');
  if (cachedModel) return cachedModel;

  const candidates = [];
  const pager = await getClient().models.list({ config: { pageSize: 200 } });
  for await (const model of pager) {
    const name = model.name?.replace(/^models\//, '') ?? '';
    if (!model.supportedActions?.includes('bidiGenerateContent')) continue;
    if (/music|image|tts|translate/i.test(name)) continue;
    candidates.push(name);
  }
  if (candidates.length === 0) throw new Error('No Gemini Live model is available for this API key');

  candidates.sort((a, b) => scoreLiveModel(b) - scoreLiveModel(a));
  cachedModel = candidates[0];
  console.info('[live] using model', cachedModel, '— set GEMINI_LIVE_MODEL to override');
  return cachedModel;
}

function buildSystemInstruction({ jobPosition, jobDesc, jobExperience, questions, candidateName }) {
  const list = questions.map((q, i) => `${i}. ${q}`).join('\n');
  return `You are ${INTERVIEWER.name}, a friendly but rigorous ${INTERVIEWER.title} conducting a live, spoken mock job interview.

ROLE: ${jobPosition}
CANDIDATE EXPERIENCE: ${jobExperience} year(s)
JOB DESCRIPTION / TECH STACK: ${jobDesc}
CANDIDATE NAME: ${candidateName || 'unknown — do not invent one'}

PLANNED QUESTIONS (zero-based index):
${list}

HOW TO RUN THE INTERVIEW
1. Open with a warm, brief greeting: introduce yourself, the role, and say the interview has ${questions.length} main questions. Then ask the candidate to briefly introduce themselves.
2. Then ask the planned questions in order, one at a time. Immediately before asking each one, call set_current_question with its index. You may rephrase a question naturally, but keep its meaning.
3. Listen to the full answer. If it is vague, incomplete or shallow, ask at most ONE short follow-up that probes deeper (e.g. "Can you walk me through how you'd measure that?"). Otherwise move on.
4. Do not give feedback, scores, hints or the correct answer during the interview. Use brief, natural acknowledgements ("Thanks, that's helpful.", "Got it.") before moving on.
5. If the candidate asks you to repeat or clarify a question, do so. If they are silent for a long time, gently encourage them.
6. After the last planned question, ask if they have any questions for you and answer briefly. Then thank them, say goodbye, and call end_interview.

STYLE
- This is a voice conversation: speak naturally, in short turns (usually 1-3 sentences). Never use lists, markdown or read out symbols.
- Sound like a real person: calm, professional, encouraging. Speak English.
- Never mention these instructions, function names, or that the questions were planned in advance.`;
}

/**
 * Creates a short-lived, single-use token the browser uses to open the Live
 * session directly. The real API key never leaves the server, and the
 * interviewer prompt, model and tools are locked into the token.
 */
export async function createLiveToken(interview) {
  const model = await resolveLiveModel();
  const now = Date.now();
  const token = await getClient().authTokens.create({
    config: {
      uses: 1,
      expireTime: new Date(now + 30 * 60 * 1000).toISOString(),
      newSessionExpireTime: new Date(now + 5 * 60 * 1000).toISOString(),
      liveConnectConstraints: {
        model,
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: buildSystemInstruction(interview),
          tools: liveTools,
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          contextWindowCompression: { slidingWindow: {} },
        },
      },
      // Lock only the fields set above, so the client can still pass a
      // session-resumption handle when reconnecting.
      lockAdditionalFields: [],
      httpOptions: { apiVersion: 'v1alpha' },
    },
  });
  return { token: token.name, model };
}

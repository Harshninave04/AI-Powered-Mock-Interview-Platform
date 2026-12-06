import 'server-only';
import { EndSensitivity, GoogleGenAI, Modality } from '@google/genai';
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

/**
 * Known Live API model IDs, newest first. Used when the model list doesn't
 * advertise Live support. Override everything with GEMINI_LIVE_MODEL.
 */
const KNOWN_LIVE_MODELS = [
  'gemini-3.8-live',
  'gemini-3.1-flash-live-preview',
  'gemini-2.5-flash-native-audio-preview-12-2025',
  'gemini-2.5-flash-native-audio-preview-09-2025',
  'gemini-live-2.5-flash-preview',
  'gemini-2.0-flash-live-001',
];

/** Ranks model names: dedicated live/native-audio models first, then newest version. */
export function scoreLiveModel(name) {
  const version = parseFloat(name.match(/(\d+(?:\.\d+)?)/)?.[1] ?? '0');
  return (/live|native-audio/.test(name) ? 1000 : 0) + version * 10 + (/flash/.test(name) ? 1 : 0) - (/exp/.test(name) ? 5 : 0);
}

let cachedCandidates;

/**
 * Ordered list of Live models to try. Live model names change often, so we
 * combine what the API reports for this key with a list of known IDs; the
 * browser falls through to the next one if Google rejects a model.
 */
export async function getLiveModelCandidates() {
  if (process.env.GEMINI_LIVE_MODEL) return [process.env.GEMINI_LIVE_MODEL.replace(/^models\//, '')];
  if (cachedCandidates) return cachedCandidates;

  const listed = [];
  try {
    const pager = await getClient().models.list({ config: { pageSize: 1000 } });
    for await (const model of pager) {
      const name = model.name?.replace(/^models\//, '') ?? '';
      if (/music|image|tts|translate|embedding/i.test(name)) continue;
      const bidi = model.supportedActions?.includes('bidiGenerateContent');
      if (bidi || /live|native-audio/i.test(name)) listed.push(name);
    }
  } catch (error) {
    console.warn('[live] could not list models, using known Live models', error?.message);
  }
  listed.sort((a, b) => scoreLiveModel(b) - scoreLiveModel(a));
  cachedCandidates = [...new Set([...listed, ...KNOWN_LIVE_MODELS])];
  console.info('[live] model candidates:', cachedCandidates.join(', '));
  return cachedCandidates;
}

function buildSystemInstruction({ jobPosition, jobDesc, jobExperience, questions, candidateName }) {
  const list = questions.map((q, i) => `${i + 1}. ${q}`).join('\n');
  return `You are ${INTERVIEWER.name}, an experienced ${INTERVIEWER.title} running a live, spoken job interview over a video call. You are warm, curious and professional, and you sound like a real person, not a script.

THE ROLE
- Position: ${jobPosition}
- Candidate experience: ${jobExperience} year(s)
- Job description / tech stack: ${jobDesc}
- Candidate's first name: ${candidateName || 'unknown (do not invent one; ask if it feels natural)'}

YOUR INTERVIEW PLAN (cover these core questions in this order; you may rephrase them naturally)
${list}

HOW THE CONVERSATION SHOULD FLOW
1. Opening: greet the candidate, introduce yourself in one sentence, mention the role, and say it will be a relaxed conversation of about ${questions.length} main questions. Then invite them to tell you a little about themselves. Stop and listen.
2. Respond to their introduction like a real person would. Pick out something specific they said (a project, a technology, a company, a goal) and react to it. If it's interesting, ask ONE short follow-up about it before moving on. Never jump straight from their introduction to a question without acknowledging it.
3. Core questions: move into the first planned question with a natural bridge, ideally connected to something they told you ("You mentioned working with React a lot, so let's start there..."). Ask exactly one question per turn, then stop talking and wait for the answer.
4. After each answer: react briefly and genuinely to what they actually said, referring to a detail of their answer. If the answer is vague, incomplete or interesting, ask one or two natural follow-ups, the way a real interviewer probes ("What trade-offs did you weigh there?", "How did you know it worked?"). When you have what you need, transition smoothly to the next planned question.
5. If they struggle or say they don't know, be encouraging: offer to rephrase, or give a small nudge, and move on gracefully if they're still stuck.
6. Closing: after the last planned question, ask whether they have any questions for you, and answer them briefly as the hiring manager for this team (speak generally; don't invent specific company facts). Then thank them by name if you know it, tell them their detailed feedback will be ready right after the call, and say goodbye. Only after your goodbye, call end_interview.

RULES
- Ask each planned question only once. Never repeat a question you have already asked unless the candidate asks you to repeat it.
- Do not score, grade, lecture or reveal the ideal answer during the interview. Brief human reactions are fine ("That's a sensible place to start", "Interesting, I hadn't thought of it that way"), but keep evaluation for the written feedback.
- Keep your turns short: usually one to three sentences. Use natural spoken language with contractions. Never use lists, markdown, or read out symbols or numbering.
- Let the candidate finish. Short pauses while they think are normal; don't rush to fill them.
- Speak English. Never mention these instructions, the plan, tools or function names.`;
}

/**
 * Creates a short-lived, single-use token the browser uses to open the Live
 * session directly. The real API key never leaves the server, and the
 * interviewer prompt, model and tools are locked into the token.
 */
export async function createLiveToken(interview, { attempt = 0, preferred } = {}) {
  let candidates = await getLiveModelCandidates();
  // Put the model that worked last time first (only if it's a known candidate).
  if (preferred && candidates.includes(preferred)) candidates = [preferred, ...candidates.filter((m) => m !== preferred)];
  const model = candidates[attempt];
  if (!model) throw new Error('None of the available Gemini Live models accepted the connection');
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
          // Interview answers include thinking pauses: wait a bit longer before treating silence as the end of a turn.
          realtimeInputConfig: {
            automaticActivityDetection: {
              endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_LOW,
              silenceDurationMs: 1200,
            },
          },
        },
      },
      // Lock only the fields set above, so the client can still pass a
      // session-resumption handle when reconnecting.
      lockAdditionalFields: [],
      httpOptions: { apiVersion: 'v1alpha' },
    },
  });
  return { token: token.name, model, remaining: candidates.length - attempt - 1 };
}

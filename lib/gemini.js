import 'server-only';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

let client;
function getModel(generationConfig = {}) {
  if (!client) {
    // NEXT_PUBLIC_GEMINI_API_KEY is accepted for backwards compatibility only —
    // rename it to GEMINI_API_KEY so it can never be shipped to the browser.
    const key = process.env.GEMINI_API_KEY ?? process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!key) throw new Error('GEMINI_API_KEY is not set');
    client = new GoogleGenerativeAI(key);
  }
  return client.getGenerativeModel({ model: MODEL, generationConfig });
}

const qaListSchema = {
  type: SchemaType.ARRAY,
  items: {
    type: SchemaType.OBJECT,
    properties: {
      Question: { type: SchemaType.STRING },
      Answer: { type: SchemaType.STRING },
    },
    required: ['Question', 'Answer'],
  },
};

const evaluationSchema = {
  type: SchemaType.OBJECT,
  properties: {
    rating: { type: SchemaType.INTEGER, description: 'Score from 1 to 10' },
    feedback: { type: SchemaType.STRING },
  },
  required: ['rating', 'feedback'],
};

/** Structured output: the model is constrained to return JSON matching `schema`. */
async function generateJson(prompt, schema, temperature = 0.7) {
  const model = getModel({
    temperature,
    responseMimeType: 'application/json',
    responseSchema: schema,
  });
  const result = await model.generateContent(prompt);
  return JSON.parse(result.response.text());
}

export async function generateInterviewQuestions({ jobPosition, jobDesc, jobExperience }) {
  return generateJson(
    `You are an experienced hiring manager running a realistic mock interview.
Role: ${jobPosition}
Job description / tech stack: ${jobDesc}
Candidate experience: ${jobExperience} year(s)

Write 5 interview questions suited to this role and seniority: mix technical depth with one
behavioural question. Each question must be answerable verbally in about two minutes.
For each, provide a concise model answer (3-6 sentences) describing what a strong candidate would say.`,
    qaListSchema,
  );
}

export async function generateQuestionBank({ jobPosition, jobDesc, jobExperience, typeQuestion, company }) {
  return generateJson(
    `Create a focused interview preparation set.
Role: ${jobPosition}
Tech stack / description: ${jobDesc}
Experience: ${jobExperience} year(s)
Question type: ${typeQuestion}
Target company: ${company} — reflect the style and topics this company is known to ask about.

Return 8 questions with clear, well-structured model answers.`,
    qaListSchema,
  );
}

export async function evaluateAnswer({ jobPosition, question, idealAnswer, userAnswer }) {
  return generateJson(
    `You are evaluating a candidate's spoken answer in a mock interview for a ${jobPosition} role.

Question: ${question}
Reference answer: ${idealAnswer || 'N/A'}
Candidate's answer (speech transcript, ignore filler words): ${userAnswer}

Rate the answer from 1 to 10 for correctness, depth and clarity. Then give 3-5 sentences of
specific, constructive feedback addressed to the candidate ("you"): what was good and what to improve.`,
    evaluationSchema,
    0.3,
  );
}

export async function transcribeAudio({ base64, mimeType }) {
  const model = getModel({ temperature: 0 });
  const result = await model.generateContent([
    'Transcribe this interview answer verbatim. Return only the transcript text, with no preamble. If there is no speech, return an empty string.',
    { inlineData: { data: base64, mimeType } },
  ]);
  return result.response.text().trim();
}

const transcriptEvaluationSchema = {
  type: SchemaType.ARRAY,
  items: {
    type: SchemaType.OBJECT,
    properties: {
      questionIndex: { type: SchemaType.INTEGER },
      answer: { type: SchemaType.STRING, description: "The candidate's answer, cleaned of filler words" },
      rating: { type: SchemaType.INTEGER, description: 'Score from 1 to 10' },
      feedback: { type: SchemaType.STRING },
    },
    required: ['questionIndex', 'answer', 'rating', 'feedback'],
  },
};

/**
 * Scores a whole live interview in one call: maps the conversation onto the
 * planned questions (follow-ups count towards their question) and evaluates
 * each answer.
 */
export async function evaluateTranscript({ jobPosition, questions, transcript }) {
  const planned = questions.map((q, i) => `${i}. ${q.Question}\n   Reference answer: ${q.Answer || 'N/A'}`).join('\n');
  return generateJson(
    `You are evaluating a live, spoken mock interview for a ${jobPosition} role.

PLANNED QUESTIONS:
${planned}

TRANSCRIPT (speech-to-text, may contain recognition errors; [Q n] marks which planned question the interviewer was on):
${transcript}

For every planned question the candidate actually answered, return one item with:
- questionIndex: the planned question's index
- answer: the candidate's full answer to that question, including answers to its follow-ups, lightly cleaned of filler words but otherwise in their own words
- rating: 1-10 for correctness, depth and clarity
- feedback: 3-5 sentences of specific, constructive feedback addressed to the candidate ("you")
Skip questions that were never asked or not answered. Ignore small talk and the introduction.`,
    transcriptEvaluationSchema,
    0.3,
  );
}

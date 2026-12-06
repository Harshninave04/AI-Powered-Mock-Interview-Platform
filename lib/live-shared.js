// Shared (client + server) configuration for the live voice interview.

export const INTERVIEWER = { name: 'Maya', title: 'Hiring Manager' };

export const INPUT_SAMPLE_RATE = 16000; // Live API expects 16 kHz, 16-bit mono PCM
export const INPUT_MIME = `audio/pcm;rate=${INPUT_SAMPLE_RATE}`;

/**
 * The only tool the interviewer has. The client never sends a function
 * response for it: in the Live API an unanswered call is harmless, while a
 * response would be scheduled "when idle" and make the model speak again.
 */
export const liveTools = [
  {
    functionDeclarations: [
      {
        name: 'end_interview',
        description:
          'Hang up the call. Call this exactly once, only after you have said goodbye to the candidate at the very end of the interview.',
        parametersJsonSchema: { type: 'object', properties: {} },
      },
    ],
  },
];

const STOPWORDS = new Set(
  'a an and are as at be but by can could did do does for from had has have how i if in into is it its me my of on or our should so than that the their them then there these they this to us was we were what when where which while who why will with would you your yourself about tell describe explain walk through give example time'.split(
    ' ',
  ),
);

function contentWords(text) {
  return new Set(
    String(text)
      .toLowerCase()
      .replace(/[^a-z0-9+#.\s-]/g, ' ')
      .split(/\s+/)
      .map((w) => w.replace(/^[.-]+|[.-]+$/g, ''))
      .filter((w) => w.length > 2 && !STOPWORDS.has(w)),
  );
}

/**
 * Works out whether the interviewer just asked one of the next planned
 * questions, by word overlap with what she said (she may rephrase).
 * Only looks ahead (current+1, current+2) so progress never jumps backwards.
 * Returns the matched index, or -1.
 */
export function matchPlannedQuestion(spokenText, questions, currentIndex) {
  const spoken = contentWords(spokenText);
  if (spoken.size === 0) return -1;
  let best = -1;
  let bestScore = 0;
  for (let i = currentIndex + 1; i <= Math.min(currentIndex + 2, questions.length - 1); i++) {
    const words = contentWords(questions[i]);
    if (words.size === 0) continue;
    let hits = 0;
    for (const w of words) if (spoken.has(w)) hits++;
    // Prefer the immediately next question slightly.
    const score = hits / words.size - (i - currentIndex - 1) * 0.1;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return bestScore >= 0.35 ? best : -1;
}

// Shared (client + server) configuration for the live voice interview.

export const INTERVIEWER = { name: 'Maya', title: 'Hiring Manager' };

export const INPUT_SAMPLE_RATE = 16000; // Live API expects 16 kHz, 16-bit mono PCM
export const INPUT_MIME = `audio/pcm;rate=${INPUT_SAMPLE_RATE}`;

/** Functions the interviewer calls so the UI can follow the conversation. */
export const liveTools = [
  {
    functionDeclarations: [
      {
        name: 'set_current_question',
        description:
          'Call this immediately before you ask one of the planned interview questions, so the app can show the candidate their progress.',
        parametersJsonSchema: {
          type: 'object',
          properties: {
            index: { type: 'integer', description: 'Zero-based index of the planned question you are about to ask.' },
          },
          required: ['index'],
        },
      },
      {
        name: 'end_interview',
        description:
          'Call this once, after you have thanked the candidate and said goodbye, to end the interview call.',
        parametersJsonSchema: { type: 'object', properties: {} },
      },
    ],
  },
];

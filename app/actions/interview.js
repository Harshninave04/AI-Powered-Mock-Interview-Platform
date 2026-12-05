'use server';

import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { getInterview } from '@/lib/data';
import { evaluateAnswer, generateInterviewQuestions, transcribeAudio } from '@/lib/gemini';
import { MockInterview, UserAnswer } from '@/lib/schema';
import { normalizeRating, parseQuestions, todayISO } from '@/lib/utils';

const UNAUTHORIZED = { ok: false, error: 'Please sign in again.' };

const interviewInput = z.object({
  jobPosition: z.string().trim().min(2, 'Enter a job position').max(120),
  jobDesc: z.string().trim().min(2, 'Describe the role or tech stack').max(2000),
  jobExperience: z.coerce.number().int().min(0).max(50),
});

export async function createInterview(input) {
  const user = await getSessionUser();
  if (!user) return UNAUTHORIZED;

  const parsed = interviewInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { jobPosition, jobDesc, jobExperience } = parsed.data;

  try {
    const questions = parseQuestions(await generateInterviewQuestions(parsed.data));
    if (questions.length === 0) throw new Error('Model returned no questions');

    const mockId = randomUUID();
    await getDb().insert(MockInterview).values({
      mockId,
      jsonMockResp: JSON.stringify(questions),
      jobPosition,
      jobDesc,
      jobExperience: String(jobExperience),
      createdBy: user.email,
      createdAt: todayISO(),
    });

    revalidatePath('/dashboard');
    return { ok: true, mockId };
  } catch (error) {
    console.error('createInterview failed', error);
    return { ok: false, error: 'Could not generate questions. Please try again.' };
  }
}

const MAX_AUDIO_BYTES = 8 * 1024 * 1024;

export async function transcribeRecording(formData) {
  const user = await getSessionUser();
  if (!user) return UNAUTHORIZED;

  const audio = formData.get('audio');
  if (!audio || typeof audio === 'string' || audio.size === 0) {
    return { ok: false, error: 'No audio was recorded.' };
  }
  if (audio.size > MAX_AUDIO_BYTES) {
    return { ok: false, error: 'Recording is too long. Keep answers under ~5 minutes.' };
  }

  try {
    const base64 = Buffer.from(await audio.arrayBuffer()).toString('base64');
    const mimeType = (audio.type || 'audio/webm').split(';')[0];
    const text = await transcribeAudio({ base64, mimeType });
    return { ok: true, text };
  } catch (error) {
    console.error('transcribeRecording failed', error);
    return { ok: false, error: 'Transcription failed. You can type your answer instead.' };
  }
}

const answerInput = z.object({
  mockId: z.string().uuid(),
  questionIndex: z.number().int().min(0),
  answer: z.string().trim().min(10, 'Your answer is too short to evaluate.').max(8000),
});

export async function submitAnswer(input) {
  const user = await getSessionUser();
  if (!user) return UNAUTHORIZED;

  const parsed = answerInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { mockId, questionIndex, answer } = parsed.data;

  // Questions are read from the database, never trusted from the client.
  const interview = await getInterview(mockId, user.email);
  const question = interview?.questions[questionIndex];
  if (!question) return { ok: false, error: 'Interview not found.' };

  try {
    const result = await evaluateAnswer({
      jobPosition: interview.jobPosition,
      question: question.Question,
      idealAnswer: question.Answer,
      userAnswer: answer,
    });
    const rating = normalizeRating(result?.rating) ?? 0;
    const feedback = String(result?.feedback ?? '').trim();

    const db = getDb();
    // Re-answering a question replaces the previous attempt instead of duplicating it.
    await db
      .delete(UserAnswer)
      .where(
        and(
          eq(UserAnswer.mockIdRef, mockId),
          eq(UserAnswer.question, question.Question),
          eq(UserAnswer.userEmail, user.email),
        ),
      );
    await db.insert(UserAnswer).values({
      mockIdRef: mockId,
      question: question.Question,
      correctAns: question.Answer,
      userAns: answer,
      feedback,
      rating: String(rating),
      userEmail: user.email,
      createdAt: todayISO(),
    });

    revalidatePath('/dashboard');
    revalidatePath(`/dashboard/interview/${mockId}/feedback`);
    return { ok: true, rating, feedback };
  } catch (error) {
    console.error('submitAnswer failed', error);
    return { ok: false, error: 'Could not evaluate your answer. Please try again.' };
  }
}

'use server';

import { and, eq, inArray } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { getInterview } from '@/lib/data';
import { evaluateTranscript } from '@/lib/gemini';
import { createLiveToken } from '@/lib/live';
import { UserAnswer } from '@/lib/schema';
import { normalizeRating, todayISO } from '@/lib/utils';

const UNAUTHORIZED = { ok: false, error: 'Please sign in again.' };

/** Issues a single-use token for a live voice interview the user owns. */
export async function startLiveInterview(mockId, { attempt = 0, preferred } = {}) {
  const user = await getSessionUser();
  if (!user) return UNAUTHORIZED;
  if (!z.string().uuid().safeParse(mockId).success) return { ok: false, error: 'Interview not found.' };

  const interview = await getInterview(mockId, user.email);
  if (!interview || interview.questions.length === 0) return { ok: false, error: 'Interview not found.' };
  if (!Number.isInteger(attempt) || attempt < 0 || attempt > 20) return { ok: false, error: 'Invalid request.' };

  try {
    const { token, model, remaining } = await createLiveToken({
      jobPosition: interview.jobPosition,
      jobDesc: interview.jobDesc,
      jobExperience: interview.jobExperience,
      questions: interview.questions.map((q) => q.Question),
      candidateName: user.firstName,
    }, { attempt, preferred: typeof preferred === 'string' ? preferred : undefined });
    return { ok: true, token, model, remaining };
  } catch (error) {
    console.error('startLiveInterview failed', error);
    const message = 'Could not start the live interviewer. Please try again, or use practice mode.';
    // Show the underlying reason during local development to make setup issues easy to diagnose.
    return { ok: false, error: process.env.NODE_ENV === 'development' ? `${message} (${error?.message ?? error})` : message };
  }
}

const transcriptInput = z.object({
  mockId: z.string().uuid(),
  transcript: z
    .array(
      z.object({
        role: z.enum(['interviewer', 'candidate']),
        text: z.string().max(20000),
        questionIndex: z.number().int().min(-1).max(50),
      }),
    )
    .max(500),
});

/** Scores the conversation and stores one answer per question (replacing earlier attempts). */
export async function finalizeLiveInterview(input) {
  const user = await getSessionUser();
  if (!user) return UNAUTHORIZED;

  const parsed = transcriptInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Invalid transcript.' };
  const { mockId, transcript } = parsed.data;

  const interview = await getInterview(mockId, user.email);
  if (!interview) return { ok: false, error: 'Interview not found.' };

  const candidateWords = transcript.filter((t) => t.role === 'candidate').map((t) => t.text).join(' ').trim();
  if (candidateWords.split(/\s+/).length < 5) {
    return { ok: true, answered: 0 };
  }

  const text = transcript
    .map((t) => `${t.questionIndex >= 0 ? `[Q ${t.questionIndex}] ` : ''}${t.role === 'interviewer' ? 'Interviewer' : 'Candidate'}: ${t.text.trim()}`)
    .join('\n');

  try {
    const results = await evaluateTranscript({ jobPosition: interview.jobPosition, questions: interview.questions, transcript: text });
    const rows = (Array.isArray(results) ? results : [])
      .filter((r) => interview.questions[r?.questionIndex] && String(r.answer ?? '').trim())
      .map((r) => {
        const q = interview.questions[r.questionIndex];
        return {
          mockIdRef: mockId,
          question: q.Question,
          correctAns: q.Answer,
          userAns: String(r.answer).trim(),
          feedback: String(r.feedback ?? '').trim(),
          rating: String(normalizeRating(r.rating) ?? 0),
          userEmail: user.email,
          createdAt: todayISO(),
        };
      });

    if (rows.length > 0) {
      const db = getDb();
      await db.delete(UserAnswer).where(
        and(
          eq(UserAnswer.mockIdRef, mockId),
          eq(UserAnswer.userEmail, user.email),
          inArray(UserAnswer.question, rows.map((r) => r.question)),
        ),
      );
      await db.insert(UserAnswer).values(rows);
    }

    revalidatePath('/dashboard');
    revalidatePath(`/dashboard/interview/${mockId}/feedback`);
    return { ok: true, answered: rows.length };
  } catch (error) {
    console.error('finalizeLiveInterview failed', error);
    const message = 'Could not score your interview. Please try again.';
    return { ok: false, error: process.env.NODE_ENV === 'development' ? `${message} (${error?.message ?? error})` : message };
  }
}

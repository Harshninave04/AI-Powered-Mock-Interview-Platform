'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { generateQuestionBank } from '@/lib/gemini';
import { Question } from '@/lib/schema';
import { parseQuestions, todayISO } from '@/lib/utils';

const questionSetInput = z.object({
  jobPosition: z.string().trim().min(2, 'Enter a job position').max(120),
  jobDesc: z.string().trim().min(2, 'Describe the role or tech stack').max(2000),
  typeQuestion: z.string().trim().min(2, 'Choose a question type').max(120),
  company: z.string().trim().min(1, 'Enter a target company').max(120),
  jobExperience: z.coerce.number().int().min(0).max(50),
});

export async function createQuestionSet(input) {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: 'Please sign in again.' };

  const parsed = questionSetInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const data = parsed.data;

  try {
    const questions = parseQuestions(await generateQuestionBank(data));
    if (questions.length === 0) throw new Error('Model returned no questions');

    const id = randomUUID();
    await getDb().insert(Question).values({
      mockId: id,
      MockQuestionJsonResp: JSON.stringify(questions),
      jobPosition: data.jobPosition,
      jobDesc: data.jobDesc,
      jobExperience: String(data.jobExperience),
      typeQuestion: data.typeQuestion,
      company: data.company,
      createdBy: user.email,
      createdAt: todayISO(),
    });

    revalidatePath('/dashboard/question');
    return { ok: true, id };
  } catch (error) {
    console.error('createQuestionSet failed', error);
    return { ok: false, error: 'Could not generate questions. Please try again.' };
  }
}

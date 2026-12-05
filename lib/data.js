import 'server-only';
import { and, desc, eq } from 'drizzle-orm';
import { getDb } from './db';
import { MockInterview, Question, UserAnswer } from './schema';
import { average, normalizeRating, parseQuestions } from './utils';

/** Keeps only the latest answer per question (older versions created duplicates on re-record). */
function latestPerQuestion(rows) {
  const byQuestion = new Map();
  for (const row of rows) byQuestion.set(row.question, row); // rows are ordered by id asc
  return [...byQuestion.values()];
}

function toInterview(row) {
  return {
    mockId: row.mockId,
    jobPosition: row.jobPosition,
    jobDesc: row.jobDesc,
    jobExperience: row.jobExperience,
    createdAt: row.createdAt,
    questions: parseQuestions(row.jsonMockResp),
  };
}

function toAnswer(row) {
  return {
    question: row.question,
    correctAns: row.correctAns,
    userAns: row.userAns,
    feedback: row.feedback,
    rating: normalizeRating(row.rating),
    createdAt: row.createdAt,
  };
}

export async function getDashboardData(email) {
  const db = getDb();
  const [interviews, answers] = await Promise.all([
    db.select().from(MockInterview).where(eq(MockInterview.createdBy, email)).orderBy(desc(MockInterview.id)),
    db
      .select({ mockIdRef: UserAnswer.mockIdRef, question: UserAnswer.question, rating: UserAnswer.rating })
      .from(UserAnswer)
      .where(eq(UserAnswer.userEmail, email))
      .orderBy(UserAnswer.id),
  ]);

  const answersByInterview = new Map();
  for (const a of answers) {
    const list = answersByInterview.get(a.mockIdRef) ?? [];
    list.push(a);
    answersByInterview.set(a.mockIdRef, list);
  }

  const items = interviews.map((row) => {
    const interview = toInterview(row);
    const answered = latestPerQuestion(answersByInterview.get(row.mockId) ?? []);
    return {
      ...interview,
      questionCount: interview.questions.length,
      answeredCount: answered.length,
      score: average(answered.map((a) => normalizeRating(a.rating))),
      questions: undefined,
    };
  });

  const scored = items.filter((i) => i.score != null);
  return {
    interviews: items,
    stats: {
      total: items.length,
      answered: items.reduce((sum, i) => sum + i.answeredCount, 0),
      averageScore: average(scored.map((i) => i.score)),
      best: scored.length ? Math.max(...scored.map((i) => i.score)) : null,
    },
  };
}

export async function getInterview(mockId, email) {
  const [row] = await getDb()
    .select()
    .from(MockInterview)
    .where(and(eq(MockInterview.mockId, mockId), eq(MockInterview.createdBy, email)))
    .limit(1);
  return row ? toInterview(row) : null;
}

export async function getInterviewAnswers(mockId, email) {
  const rows = await getDb()
    .select()
    .from(UserAnswer)
    .where(and(eq(UserAnswer.mockIdRef, mockId), eq(UserAnswer.userEmail, email)))
    .orderBy(UserAnswer.id);
  return latestPerQuestion(rows).map(toAnswer);
}

export async function getQuestionSets(email) {
  const rows = await getDb()
    .select()
    .from(Question)
    .where(eq(Question.createdBy, email))
    .orderBy(desc(Question.id));
  return rows.map((row) => ({
    id: row.mockId,
    jobPosition: row.jobPosition,
    jobDesc: row.jobDesc,
    jobExperience: row.jobExperience,
    typeQuestion: row.typeQuestion,
    company: row.company,
    createdAt: row.createdAt,
    count: parseQuestions(row.MockQuestionJsonResp).length,
  }));
}

export async function getQuestionSet(id, email) {
  const [row] = await getDb()
    .select()
    .from(Question)
    .where(and(eq(Question.mockId, id), eq(Question.createdBy, email)))
    .limit(1);
  if (!row) return null;
  return {
    id: row.mockId,
    jobPosition: row.jobPosition,
    jobDesc: row.jobDesc,
    jobExperience: row.jobExperience,
    typeQuestion: row.typeQuestion,
    company: row.company,
    createdAt: row.createdAt,
    questions: parseQuestions(row.MockQuestionJsonResp),
  };
}

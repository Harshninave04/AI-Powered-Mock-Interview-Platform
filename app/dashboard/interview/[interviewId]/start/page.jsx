import { notFound } from 'next/navigation';
import { requirePageUser } from '@/lib/auth';
import { getInterview, getInterviewAnswers } from '@/lib/data';
import { InterviewSession } from '../_components/InterviewSession';

export const metadata = { title: 'Interview in progress' };

export default async function StartInterviewPage({ params }) {
  const user = await requirePageUser();
  const [interview, answers] = await Promise.all([
    getInterview(params.interviewId, user.email),
    getInterviewAnswers(params.interviewId, user.email),
  ]);
  if (!interview || interview.questions.length === 0) notFound();

  // Map previously saved answers onto question indexes so progress is restored.
  const initialResults = {};
  interview.questions.forEach((q, i) => {
    const a = answers.find((x) => x.question === q.Question);
    if (a) initialResults[i] = { rating: a.rating, feedback: a.feedback, answer: a.userAns };
  });

  return (
    <InterviewSession
      mockId={interview.mockId}
      jobPosition={interview.jobPosition}
      questions={interview.questions.map((q) => q.Question)}
      initialResults={initialResults}
    />
  );
}

import { notFound } from 'next/navigation';
import { requirePageUser } from '@/lib/auth';
import { getInterview, getInterviewAnswers } from '@/lib/data';
import { InterviewLobby } from './_components/InterviewLobby';

export const metadata = { title: 'Get ready' };

export default async function InterviewPage({ params }) {
  const user = await requirePageUser();
  const [interview, answers] = await Promise.all([
    getInterview(params.interviewId, user.email),
    getInterviewAnswers(params.interviewId, user.email),
  ]);
  if (!interview) notFound();

  return <InterviewLobby interview={interview} answeredCount={answers.length} />;
}
